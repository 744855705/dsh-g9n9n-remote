/**
 * Device assignment is one shared rule, whatever platform produced the data.
 *
 * Voice frames and key reports attributed to another remote must not start a
 * session or publish an edge; the selected remote's data passes normally.
 */
import assert from 'node:assert/strict'
import { frameBelongsTo } from '../dist/host/core/device-assignment.js'
import { VoiceSession } from '../dist/host/core/voice-session.js'
import { REFERENCE_FIRMWARE } from '../dist/host/core/voice-firmware.js'
import { watchKeys } from '../dist/host/core/keys/key-session.js'
import { BLUEZ_DRIVER } from '../dist/host/platform/linux/bluez-driver.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const SELECTED = '70:4F:08:22:05:30'
const FOREIGN = '47:54:51:78:71:43'
const CAPS = Uint8Array.from([0x0b, 0x01, 0x00, 0x02, 0x03, 0x00, 0x78])
const START = Uint8Array.from([0x04, 0x00, 0x00, 0x01])
const STOP = Uint8Array.from([0x00])
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// 1. The assignment rule normalizes addresses and rejects invalid sources.
{
  assert.equal(frameBelongsTo(SELECTED, undefined), true)
  assert.equal(frameBelongsTo(SELECTED, { address: '70-4f-08-22-05-30' }), true)
  assert.equal(frameBelongsTo(SELECTED, { address: FOREIGN }), false)
  assert.equal(frameBelongsTo(SELECTED, { address: '' }), false)
  assert.equal(frameBelongsTo(SELECTED, { address: 'not-an-address' }), false)
  ok('the shared rule matches normalized addresses and drops invalid sources')
}

// 2. Foreign voice frames never become an episode or a capture.
{
  let push = () => {}
  const seen = { starts: [], captures: [] }
  const session = new VoiceSession(
    async handlers => {
      push = handlers.onFrame
      return { write: () => true, ended: new Promise(() => {}), close: () => {} }
    },
    {
      onStart: id => {
        seen.starts.push(id)
      },
      onCapture: capture => {
        seen.captures.push(capture)
      },
      onEmpty: () => {},
      onLink: () => {},
    },
    REFERENCE_FIRMWARE,
    'remote',
    REFERENCE_FIRMWARE.keepAliveMs,
    SELECTED,
  )
  session.start()
  await sleep(10)
  const foreign = {
    address: FOREIGN,
    channel: '/org/bluez/hci0/dev_47_54_51_78_71_43/service0010/char0011',
  }
  push(CAPS, foreign)
  push(START, foreign)
  for (let index = 0; index < 20; index += 1) push(new Uint8Array(120), foreign)
  push(STOP, foreign)
  await sleep(10)
  assert.deepEqual(seen.starts, [])
  assert.deepEqual(seen.captures, [])

  const selected = {
    address: SELECTED,
    channel: '/org/bluez/hci0/dev_70_4F_08_22_05_30/service0010/char0011',
  }
  push(CAPS, selected)
  push(START, selected)
  for (let index = 0; index < 20; index += 1) push(new Uint8Array(120), selected)
  push(STOP, selected)
  await sleep(10)
  assert.deepEqual(seen.starts, [1])
  assert.equal(seen.captures.length, 1)
  session.stop()
  ok('foreign voice frames are dropped and the selected remote reaches episodes')
}

// 3. Foreign key reports never become key edges.
{
  let push = () => {}
  let end = () => {}
  const events = []
  const backend = {
    openKeys: async (_address, handlers) => {
      push = handlers.onReport
      const ended = new Promise(resolve => {
        end = resolve
      })
      return { path: '/dev/hidraw-test', ended, close: () => end() }
    },
  }
  const session = watchKeys(backend, SELECTED, {
    publish: event => events.push(event),
    isStopped: () => false,
  })
  await sleep(10)
  push(Uint8Array.from([0x02, 0x41, 0x00]), { address: FOREIGN, channel: '/dev/hidraw-a' })
  assert.deepEqual(
    events.filter(event => event.kind === 'key'),
    [],
  )
  push(Uint8Array.from([0x02, 0x41, 0x00]), { address: SELECTED, channel: '/dev/hidraw-b' })
  push(Uint8Array.from([0x02, 0x00, 0x00]), { address: SELECTED, channel: '/dev/hidraw-b' })
  assert.deepEqual(
    events.filter(event => event.kind === 'key'),
    [
      { kind: 'key', key: 'ok', edge: 'down' },
      { kind: 'key', key: 'ok', edge: 'up' },
    ],
  )
  session.stop()
  end()
  await session.done
  ok('foreign key reports are dropped and the selected remote reaches key folding')
}

// 4. The BlueZ driver reports the source address parsed from the D-Bus path.
{
  assert.ok(BLUEZ_DRIVER.includes('def address_from_path(path):'))
  assert.ok(BLUEZ_DRIVER.includes("path_keyword='path'"))
  assert.ok(BLUEZ_DRIVER.includes("emit('frame', data, path, address)"))
  assert.ok(BLUEZ_DRIVER.includes("message['address'] = address"))
  ok('the BlueZ driver supplies the D-Bus path and its device address')
}

console.log(`\n${passed} assertions passed`)
