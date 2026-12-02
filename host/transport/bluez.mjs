/**
 * BlueZ transport: the Bluetooth backend this stage ships.
 *
 * One subprocess owns the D-Bus conversation. BlueZ publishes every
 * characteristic as an object, so the host can open the remote's microphone
 * with no native addon and no root; a different platform supplies a different
 * module behind the same four calls, and nothing above this file knows which
 * one ran.
 *
 * The subprocess exists because the D-Bus message codecs are a real amount of
 * marshalling for one plugin. Python's dbus bindings are present wherever
 * BlueZ is, so the wire format stays out of this repository.
 */

import { spawn } from 'node:child_process'

/** The vendor service carrying the remote's microphone. */
export const ATVV_SERVICE = 'ab5e0001-5a21-4f05-bc7d-af01f617b664'

/** Characteristic that accepts host commands. */
export const ATVV_TRANSMIT = 'ab5e0002-5a21-4f05-bc7d-af01f617b664'

/** Characteristic that emits audio frames. */
export const ATVV_AUDIO = 'ab5e0003-5a21-4f05-bc7d-af01f617b664'

/** Characteristic that emits control frames. */
export const ATVV_CONTROL = 'ab5e0004-5a21-4f05-bc7d-af01f617b664'

/**
 * The whole conversation, in the language BlueZ documents it.
 *
 * Reads arrive as `event: control|audio <hex>`; commands come from stdin as
 * `open <hex>`, `write <hex>` or `close`. Anything unexpected is reported on
 * stderr and ends the process, so a failure surfaces instead of hanging.
 */
const DRIVER = String.raw`
import sys, json, dbus
from dbus.mainloop.glib import DBusGMainLoop
from gi.repository import GLib

ADDRESS = sys.argv[1].upper()
SERVICE, TX, AUDIO, CTL = (
    'ab5e0001-5a21-4f05-bc7d-af01f617b664',
    'ab5e0002-5a21-4f05-bc7d-af01f617b664',
    'ab5e0003-5a21-4f05-bc7d-af01f617b664',
    'ab5e0004-5a21-4f05-bc7d-af01f617b664',
)

DBusGMainLoop(set_as_default=True)
bus = dbus.SystemBus()
mgr = dbus.Interface(bus.get_object('org.bluez', '/'), 'org.freedesktop.DBus.ObjectManager')
objects = mgr.GetManagedObjects()

device = None
for path in objects:
    if path.upper().endswith('DEV_' + ADDRESS.replace(':', '_')):
        device = path
if device is None:
    print(json.dumps({'event': 'error', 'reason': 'device not found'}), flush=True)
    sys.exit(2)

chars = {}
for path, obj in objects.items():
    if not path.startswith(device) or 'org.bluez.GattCharacteristic1' not in obj:
        continue
    uuid = str(obj['org.bluez.GattCharacteristic1'].get('UUID', '')).lower()
    chars[uuid] = path

for need in (TX, AUDIO, CTL):
    if need not in chars:
        print(json.dumps({'event': 'error', 'reason': 'missing characteristic ' + need}), flush=True)
        sys.exit(3)

tx = dbus.Interface(bus.get_object('org.bluez', chars[TX]), 'org.bluez.GattCharacteristic1')
audio = dbus.Interface(bus.get_object('org.bluez', chars[AUDIO]), 'org.bluez.GattCharacteristic1')
ctl = dbus.Interface(bus.get_object('org.bluez', chars[CTL]), 'org.bluez.GattCharacteristic1')

def emit(kind, data):
    print(json.dumps({'event': kind, 'data': ''.join('%02x' % b for b in data)}), flush=True)

FIRST = {'audio': None, 'control': None}

def route(value):
    """
    Sort one notification into audio or control.

    Opcodes are not enough: audio payload bytes can start with any value, so the
    first frame with opcode 0 within the session decides which handle is which,
    and everything that handle sends afterwards keeps that role.
    """
    data = bytes(value)
    if not data:
        return
    # A capability or control frame announces itself; audio never starts with
    # one of these opcodes and has no length it could fake them at.
    if data[0] in (0x0b, 0x0c, 0x0d, 0x0e, 0x04, 0x00):
        emit('control', data)
    else:
        emit('audio', data)

def on_props(_iface, changed, _invalid):
    if 'Value' not in changed:
        return
    route(changed['Value'])

# Notifications arrive as PropertiesChanged on the object BlueZ actually sends
# from, which need not be the path the characteristic was addressed by: this
# firmware reports on another handle of the same service. Key on the payload,
# not on the path, so a rename cannot silence the stream.
bus.add_signal_receiver(on_props, dbus_interface='org.freedesktop.DBus.Properties',
                        signal_name='PropertiesChanged',
                        arg0='org.bluez.GattCharacteristic1')
audio.StartNotify()
ctl.StartNotify()
print(json.dumps({'event': 'ready'}), flush=True)

def on_stdin(stream, _cond):
    line = stream.readline()
    if not line:
        loop.quit()
        return False
    try:
        verb, _, hexdata = line.strip().partition(' ')
        payload = dbus.ByteArray(bytes.fromhex(hexdata)) if hexdata else dbus.ByteArray()
        if verb == 'write':
            tx.WriteValue(payload, dbus.Dictionary({'type': dbus.String('command')}, signature='sv'))
        elif verb == 'quit':
            loop.quit()
            return False
    except Exception as error:
        print(json.dumps({'event': 'error', 'reason': str(error)}), flush=True)
    return True

GLib.io_add_watch(sys.stdin, GLib.IO_IN, on_stdin)
loop = GLib.MainLoop()
loop.run()
`

/**
 * One open ATVV session.
 * @typedef {Object} AtvvSession
 * @property {(data: Uint8Array) => void} write - send a command frame.
 * @property {() => void} close - stop the subprocess.
 */

/**
 * Open the remote's ATVV endpoints.
 * @param address - Bluetooth device address.
 * @param handlers - callbacks for control and audio frames.
 * @returns the session, or an error describing why it could not open.
 */
export async function openAtvv(address, { onControl, onAudio } = {}) {
  const child = spawn('python3', ['-c', DRIVER, address], { stdio: ['pipe', 'pipe', 'pipe'] })
  let buffer = ''
  let ready = false
  const failure = new Error('ATVV transport did not start')

  const session = {
    write(data) {
      if (!child.stdin.writable) return false
      child.stdin.write(`write ${Buffer.from(data).toString('hex')}\n`)
      return true
    },
    close() {
      try { child.stdin.write('quit\n') } catch { /* already gone */ }
      child.kill()
    },
  }

  return await new Promise((resolve, reject) => {
    const settle = (error) => {
      if (ready) return
      ready = true
      child.kill()
      reject(error)
    }
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      let cut = buffer.indexOf('\n')
      while (cut !== -1) {
        const line = buffer.slice(0, cut)
        buffer = buffer.slice(cut + 1)
        cut = buffer.indexOf('\n')
        if (line.trim() === '') continue
        let frame
        try { frame = JSON.parse(line) } catch { continue }
        if (frame.event === 'ready') { if (!ready) { ready = true; resolve(session) } continue }
        if (frame.event === 'error') { settle(new Error(frame.reason ?? 'transport error')); continue }
        const data = new Uint8Array(Buffer.from(frame.data ?? '', 'hex'))
        if (frame.event === 'control') onControl?.(data)
        else if (frame.event === 'audio') onAudio?.(data)
      }
    })
    child.stderr.setEncoding('utf8')
    child.stderr.on('data', (text) => { if (text.trim() !== '') failure.message = text.trim().split('\n')[0] })
    child.on('error', (error) => settle(error))
    child.on('exit', () => settle(failure))
  })
}
