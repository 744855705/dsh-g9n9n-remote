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
import { spawn } from 'node:child_process';
import { ATVV } from "../../devices/atvv.js";
/**
 * How long the helper may take before the attempt is called a failure.
 *
 * Generous enough for a cold D-Bus and a slow remote, short enough that a wedged
 * helper is retried instead of being waited on forever.
 */
const READY_TIMEOUT_MS = 15_000;
// The characteristic UUIDs are the protocol's, not this transport's, so they come
// from the module that owns the protocol. A copy here would be a second place to
// change and a second place to forget.
/**
 * The whole conversation, in the language BlueZ documents it.
 *
 * Reads arrive as `event: control|audio <hex>`; commands come from stdin as
 * `open <hex>`, `write <hex>` or `close`. Anything unexpected is reported on
 * stderr and ends the process, so a failure surfaces instead of hanging.
 */
const DRIVER = String.raw `
import sys, json, time, dbus
from dbus.mainloop.glib import DBusGMainLoop
from gi.repository import GLib

ADDRESS = sys.argv[1].upper()
# Substituted below, so the protocol's identifiers have one definition in the
# repository rather than a copy inside this string.
SERVICE, TX, AUDIO, CTL = __UUIDS__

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

# Every notification is forwarded untouched. Audio and control arrive on the
# same object and audio payloads start with arbitrary bytes, so classification
# belongs where it can be tested: the JavaScript side decides by frame size.
# The last value seen, with when it arrived. A BLE stack may deliver one
# notification twice on the same handle; forwarding both would double every
# frame and desynchronise anything downstream. Only an identical value inside a
# few milliseconds is dropped, so genuinely repeated data still passes.
_last = {}

def on_props(_iface, changed, _invalid, path=None):
    if 'Value' not in changed:
        return
    data = bytes(changed['Value'])
    if not data:
        return
    now = time.monotonic()
    key = path or ''
    seen = _last.get(key)
    if seen is not None and seen[0] == data and (now - seen[1]) < 0.02:
        return
    _last[key] = (data, now)
    emit('frame', data)

# Notifications arrive as PropertiesChanged on the characteristic object.
# Deduplication is keyed on that path rather than on the payload alone: the
# audio stream runs at about 62 packets a second and silent ADPCM frames are
# byte-identical, so a global slot would drop every other packet as a
# duplicate. Per-path slots also keep a control frame from evicting an audio
# frame that happened to carry the same bytes.
bus.add_signal_receiver(on_props, dbus_interface='org.freedesktop.DBus.Properties',
                        signal_name='PropertiesChanged',
                        arg0='org.bluez.GattCharacteristic1')
# Both characteristics must be subscribed: the capability reply arrives on
# control, and without it no frame size is ever known, so every audio frame
# would be discarded before decoding. They are separate handles on this
# remote, so subscribing each one delivers each value exactly once.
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
`;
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
export async function openAtvv(address, { onFrame }) {
    // The identifiers are substituted in rather than written into the helper, so
    // the protocol has one definition in this repository instead of a copy that
    // lives inside a string and drifts.
    const uuids = [ATVV.service, ATVV.transmit, ATVV.audio, ATVV.control]
        .map(uuid => `'${uuid}'`)
        .join(', ');
    const source = DRIVER.replace('__UUIDS__', `(${uuids})`);
    const child = spawn('python3', ['-c', source, address], { stdio: ['pipe', 'pipe', 'pipe'] });
    let buffer = '';
    let ready = false;
    const failure = new Error('ATVV transport did not start');
    let ended = () => { };
    const finished = new Promise((resolve) => { ended = resolve; });
    const session = {
        write(data) {
            if (!child.stdin.writable)
                return false;
            child.stdin.write(`write ${Buffer.from(data).toString('hex')}\n`);
            return true;
        },
        ended: finished,
        close() {
            try {
                child.stdin.write('quit\n');
            }
            catch { /* already gone */ }
            child.kill();
            ended();
        },
    };
    return await new Promise((resolve, reject) => {
        // A helper that starts but never reports ready would leave this promise — and
        // with it the whole voice session — pending forever, with no log line to say
        // why. A deadline turns that silence into an ordinary failure the session can
        // retry like any other.
        const deadline = setTimeout(() => {
            settle(new Error(`ATVV transport did not become ready within ${READY_TIMEOUT_MS}ms`));
        }, READY_TIMEOUT_MS);
        const settle = (error) => {
            if (ready)
                return;
            ready = true;
            clearTimeout(deadline);
            child.kill();
            reject(error);
        };
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (chunk) => {
            buffer += chunk;
            let cut = buffer.indexOf('\n');
            while (cut !== -1) {
                const line = buffer.slice(0, cut);
                buffer = buffer.slice(cut + 1);
                cut = buffer.indexOf('\n');
                if (line.trim() === '')
                    continue;
                let frame;
                try {
                    frame = JSON.parse(line);
                }
                catch {
                    continue;
                }
                if (frame.event === 'ready') {
                    if (!ready) {
                        ready = true;
                        clearTimeout(deadline);
                        resolve(session);
                    }
                    continue;
                }
                if (frame.event === 'error') {
                    settle(new Error(frame.reason ?? 'transport error'));
                    continue;
                }
                if (frame.event === 'frame')
                    onFrame?.(new Uint8Array(Buffer.from(frame.data ?? '', 'hex')));
            }
        });
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', (text) => {
            // The last line, not the first: a helper that warns and then fails should
            // report the failure rather than whichever notice it printed first.
            const lines = text.trim().split('\n').filter(line => line !== '');
            const line = lines[lines.length - 1];
            if (line !== undefined)
                failure.message = line;
        });
        child.on('error', (error) => settle(error instanceof Error ? error : failure));
        child.on('exit', () => settle(failure));
    });
}
