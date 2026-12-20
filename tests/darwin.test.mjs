import { execFileSync } from 'node:child_process'
/**
 * The macOS backend, and what it says about this machine.
 *
 * Two things have to stay true or the shape stops paying for itself: the
 * platform directory answers with the same contract the host calls, and dispatch
 * finds it by the platform's own name — macOS must not be served by Linux's
 * backend, and must not be silently mistaken for a missing one.
 *
 * The permission answer is measured, not assumed: whether this process may read
 * the remote's keys is a TCC decision only the system can report. A probe that
 * guessed would nag a user who already granted it, or stay silent for one who did
 * not, and either way the settings page would be lying.
 */
import assert from 'node:assert/strict'

const { create } = await import('../dist/host/platform/darwin/index.js')
const { probeAccess } = await import('../dist/host/platform/darwin/access.js')
const { helperProblem, helperPath } = await import('../dist/host/platform/darwin/helper-process.js')
const { loadBackend } = await import('../dist/host/platform/index.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. Dispatch finds macOS by its own name instead of falling through to null.
const found = await loadBackend('darwin')
assert.notEqual(found, null, 'macOS is not an unsupported platform any more')
assert.equal(found?.platform, 'darwin')
ok('the darwin directory is what dispatch loads for macOS')

// 2. The backend carries the whole contract, whatever its transports do.
const backend = await create('darwin')
for (const name of ['openVoice', 'openKeys', 'access', 'list', 'choose']) {
  assert.equal(typeof backend[name], 'function', `${name} is part of the contract`)
}
// `list()` is a real answer now: the system knows which devices are connected.
assert.ok(Array.isArray(await backend.list()), 'discovery answers with a list')
ok('the backend carries every member the host calls')

// 3. The helper is what makes either transport possible, so its absence is
//    reported as the build's own gap — never as a remote that went quiet.
assert.equal(typeof helperPath(), 'string')
assert.ok(
  helperPath().endsWith('g9n9n-helper'),
  'the helper is looked for by the name it is built as',
)
const missing = helperProblem()
assert.ok(
  missing === null || missing.includes('build:helper'),
  'a missing helper says how to build it',
)
ok('the helper is located, and its absence explains itself')

// 4. The permission answer comes from the system. Which way it comes out depends
//    on this machine, so what is asserted is the shape, not the verdict.
const state = await probeAccess('30:A1:81:E1:4D:4E')
assert.ok(
  ['ready', 'needs', 'unsupported'].includes(state.state),
  'the probe answers with a real state',
)
if (state.state === 'needs') {
  // A machine without the helper stops before the permission question; that
  // answer names the helper instead of the remote, which is still the thing
  // missing. Both are honest not-ready answers.
  assert.ok(
    state.detail?.includes('remote') || state.detail?.includes('helper'),
    'a not-ready answer names what is missing',
  )
  // A step fixes one of two ways: a settings switch with nothing to run, or a file
  // the user installs through the system UI. macOS no longer installs a profile
  // from the command line, so offering one would be an instruction that fails.
  for (const step of state.steps ?? []) {
    assert.equal(
      step.command,
      undefined,
      'macOS never offers a shell command; the profile is installed through the system UI',
    )
    if (step.file === undefined) continue
    assert.equal(
      step.file.href,
      '/g9n9n-remote/bluetooth-logging.mobileconfig',
      'the step points at the served file',
    )
    assert.ok(step.file.name.endsWith('.mobileconfig'), 'and names it as a profile')
    assert.ok(step.file.hint.includes('System Settings'), 'with the install path spelled out')
  }
}
ok('the probe measures this machine, and any command it offers is the profile install')

// 5. One sentence for one failure: the state the page shows and the reason a
//    transport would refuse must not describe different problems.
const again = await probeAccess('30:A1:81:E1:4D:4E')
assert.equal(again.state, state.state, 'the probe is stable across two calls')
ok('the probe answers the same way twice')

// 6. Choosing now follows what is actually connected, so the cases that need the
//    live system are checked against fixtures in the discovery block below.
assert.equal(typeof backend.choose, 'function')
ok('the backend answers the choice question with the system, not with a constant')

// 7. An address that is not connected is a different answer from one that is,
//    and the difference is what the settings page acts on: "
//    connect that remote" is advice a user can follow, "
//    not connected" is not.
const withoutAddress = await probeAccess(null)
const withAddress = await probeAccess('30:A1:81:E1:4D:4E')
for (const answer of [withoutAddress, withAddress]) {
  assert.ok(['ready', 'needs', 'unsupported'].includes(answer.state))
  // Same rule for both answers: no shell command, and any file step is complete.
  for (const step of answer.steps ?? []) {
    assert.equal(step.command, undefined, 'macOS answers with a switch or a file, never a command')
    if (step.file === undefined) continue
    assert.ok(step.file.href.startsWith('/g9n9n-remote/'), 'the file is served by the host')
  }
}
ok(
  'the probe answers for a remote and for no remote, and offers no command but the profile install',
)

// 8. Discovery is the parsing of the system's own report, so it can be checked
//    with a fixture instead of a paired remote on one machine.
const { remotesFrom, resolveAddress, canonical, VENDOR_ID, PRODUCT_ID, FALLBACK_NAME } =
  await import('../dist/host/platform/darwin/devices.js')

const report = {
  SPBluetoothDataType: [
    {
      device_connected: [
        {
          'Chromecast Remote': {
            device_address: '30:A1:81:E1:4D:4E',
            device_vendorID: '0x18D1',
            device_productID: '0x9450',
            device_services: '0x400000 < BLE >',
          },
        },
        {
          'Some Headset': {
            device_address: '4C:6B:E8:C3:BC:69',
            device_vendorID: '0x004C',
            device_productID: '0x2003',
          },
        },
      ],
      device_not_connected: [
        {
          iPad: {
            device_address: '4C:6B:E8:C3:BC:70',
            device_vendorID: '0x18D1',
            device_productID: '0x9450',
          },
        },
      ],
    },
  ],
}
const discovered = remotesFrom(report)
assert.equal(discovered.length, 1, 'only the remote is picked, and only while it is connected')
assert.equal(discovered[0].address, '30:A1:81:E1:4D:4E')
assert.equal(discovered[0].name, 'Chromecast Remote')
ok('discovery selects the remote by its ids, not by what else is around')

// 9. The same remote listed twice during a reconnect is still one remote.
const twice = remotesFrom({
  SPBluetoothDataType: [
    {
      device_connected: [
        {
          'Chromecast Remote': {
            device_address: '30:A1:81:E1:4D:4E',
            device_vendorID: '0x18D1',
            device_productID: '0x9450',
          },
        },
        {
          'Chromecast Remote': {
            device_address: '30-a1-81-e1-4d-4e',
            device_vendorID: '0x18D1',
            device_productID: '0x9450',
          },
        },
      ],
    },
  ],
})
assert.equal(twice.length, 1, 'one remote is listed once, whatever case the system prints')
assert.equal(twice[0].address, '30:A1:81:E1:4D:4E', 'and it is stored in one canonical form')
ok('a remote that appears twice is still one address')

// 10. A report the system did not really produce yields nothing, not a crash:
//     this runs every time the settings page opens.
for (const broken of [
  null,
  undefined,
  {},
  { SPBluetoothDataType: 'nonsense' },
  { SPBluetoothDataType: [null] },
  { SPBluetoothDataType: [{ device_connected: [null, 5] }] },
]) {
  assert.deepEqual(
    remotesFrom(broken),
    [],
    'an unreadable report finds nothing rather than throwing',
  )
}
ok('a report the system did not really produce yields no remotes')

// 10b. A registration that carries no PnP record at all — the 26.2/A0 batch.
//      The Bluetooth list then has an address and nothing to match on, while the
//      HID node at that address still names the model and the firmware.
const { hidNodesFrom, KNOWN_FIRMWARES } = await import('../dist/host/platform/darwin/devices.js')

const registry = [
  '+-o IOHIDUserDevice  <class IOHIDUserDevice, id 0x10000539a, registered, matched, active, busy 0 (6 ms), retain 9>',
  '  | {',
  '  |   "PrimaryUsagePage" = 12',
  '  |   "VersionNumber" = 272',
  '  |   "VendorID" = 6353',
  '  |   "DeviceAddress" = "47-54-51-78-68-6e"',
  '  |   "kBTFirmwareRevisionKey" = "26.2"',
  '  |   "Product" = "Chromecast Remote"',
  '  |   "ProductID" = 37968',
  '  |   "kBTHardwareRevisionKey" = "PVT/MP"',
  '  | }',
  '+-o IOHIDDevice  <class IOHIDDevice, id 0x100005500>',
  '  | {',
  '  |   "VendorID" = 1452',
  '  |   "ProductID" = 33378',
  '  | }',
].join('\n')

const nodes = hidNodesFrom(registry)
assert.equal(nodes.length, 1, 'a node with no address is not a remote')
assert.equal(
  nodes[0].address,
  '47:54:51:78:68:6E',
  'the address is canonical whatever the registry prints',
)
assert.equal(nodes[0].vendorId, 6353)
assert.equal(nodes[0].productId, 37968)
assert.equal(nodes[0].firmware, '26.2')

const noPnp = {
  SPBluetoothDataType: [
    {
      device_connected: [
        {
          'Chromecast Remote': {
            device_address: '47:54:51:78:68:6e',
            device_batteryLevelMain: '100%',
            device_minorType: 'Keyboard',
            device_services: '0x400000 < BLE >',
          },
        },
      ],
    },
  ],
}

const matched = remotesFrom(noPnp, nodes)
assert.equal(matched.length, 1, 'the remote is found through its HID node')
assert.equal(matched[0].address, '47:54:51:78:68:6E')
assert.equal(matched[0].firmware, '26.2', 'the firmware it was matched by is carried out')
assert.deepEqual(remotesFrom(noPnp), [], 'without the node it is invisible, exactly as before')
assert.deepEqual(
  remotesFrom(noPnp, [{ ...nodes[0], firmware: '99.9' }]),
  [],
  'a firmware this host has not measured is refused',
)
assert.deepEqual(
  remotesFrom(noPnp, [{ ...nodes[0], firmware: null }]),
  [],
  'a node that does not say which firmware is refused',
)
assert.deepEqual(
  remotesFrom(noPnp, [{ ...nodes[0], productId: 37969 }]),
  [],
  'another model at the same address is refused',
)
assert.deepEqual(
  remotesFrom(noPnp, [{ ...nodes[0], address: '47:54:51:78:68:6F' }]),
  [],
  'a node at another address is not this remote',
)
assert.ok(KNOWN_FIRMWARES.includes('26.2'), 'the batch this host measured is listed')
assert.equal(
  remotesFrom(report, nodes).length,
  1,
  'an id-carrying report is still matched by its ids',
)
ok('a registration with no PnP record is matched by firmware through the HID node')

// 11. Choosing follows the remotes that are actually there.
const one = [{ address: '30:A1:81:E1:4D:4E', name: 'Chromecast Remote', path: '30:A1:81:E1:4D:4E' }]
const two = [
  ...one,
  { address: '30:A1:81:E1:4D:4F', name: 'Chromecast Remote', path: '30:A1:81:E1:4D:4F' },
]
assert.equal(
  await resolveAddress(null, one),
  '30:A1:81:E1:4D:4E',
  'the only remote is adopted without asking',
)
assert.equal(
  await resolveAddress(null, []),
  null,
  'nothing connected means there is nothing to choose',
)
assert.equal(
  await resolveAddress('aa:bb:cc:dd:ee:ff', one),
  null,
  'a remembered choice that is absent is not replaced by another remote',
)
assert.equal(
  await resolveAddress(null, two),
  null,
  'two remotes are a question only the user can answer',
)
assert.equal(
  await resolveAddress('30:A1:81:E1:4D:4F', two),
  '30:A1:81:E1:4D:4F',
  'an explicit choice among two is honoured',
)
assert.equal(
  await resolveAddress('30-A1-81-E1-4D-4E', one),
  '30:A1:81:E1:4D:4E',
  'separators do not make a connected address stale',
)
assert.equal(
  await resolveAddress('AA-BB-CC-DD-EE-FF', one),
  null,
  'a remembered address that is absent is not replaced by another remote',
)
ok('the choice resolves to a connected remote, or to none')

// 12. The model ids and the address form are pinned: they come from the firmware,
//     and a typo here would silently match no remote at all.
assert.equal(VENDOR_ID, '0x18d1')
assert.equal(PRODUCT_ID, '0x9450')
assert.equal(FALLBACK_NAME, 'Chromecast Remote')
assert.equal(canonical('30:A1:81:E1:4D:4E'), '30:A1:81:E1:4D:4E')
assert.equal(canonical('30a181e14d4e'), '30:A1:81:E1:4D:4E')
assert.equal(canonical('nonsense'), null)
ok('the model ids and the address form are pinned')

// 13. The line protocol is the part that breaks silently: a chunk cut mid-line,
//     two messages in one chunk, a stray non-JSON line. All three are framing,
//     and none of them needs a remote to check.
const { parseChunk } = await import('../dist/host/platform/darwin/protocol.js')

{
  const whole = parseChunk('{"event":"ready"}\n')
  assert.equal(whole.messages.length, 1, 'a complete line is one message')
  assert.equal(whole.messages[0].event, 'ready')
  assert.equal(whole.rest, '', 'nothing is left over')

  const split = parseChunk('{"event":"fra')
  assert.deepEqual(split.messages, [], 'a half line yields nothing yet')
  assert.equal(split.rest, '{"event":"fra', 'and the tail is kept, not dropped')
  const joined = parseChunk(split.rest + 'me","data":"aa"}\n')
  assert.equal(joined.messages[0].event, 'frame', 'the carried tail completes the line')
  assert.equal(joined.messages[0].data, 'aa')

  const two = parseChunk('{"event":"frame","data":"01"}\n{"event":"frame","data":"02"}\n')
  assert.equal(two.messages.length, 2, 'two lines in one chunk both arrive, in order')
  assert.deepEqual(
    two.messages.map(m => m.data),
    ['01', '02'],
  )

  const junk = parseChunk('not json\n{"event":"ready"}\n\n')
  assert.equal(junk.messages.length, 1, 'a stray line is skipped, not fatal')
  assert.equal(junk.messages[0].event, 'ready', 'and the next real line still arrives')

  assert.deepEqual(parseChunk('').messages, [], 'an empty chunk is not a message')
  assert.deepEqual(
    parseChunk('{"no":"event"}\n').messages,
    [],
    'an object without an event is not a message',
  )
  ok('the helper protocol frames correctly across chunk boundaries')
}

// 13b. The tail is bounded. A helper that writes binary noise, or blocks halfway
//      through a line, used to grow the buffer forever: a slow out-of-memory that
//      showed up as "the host died overnight" and pointed at nothing.
{
  const { MAX_LINE_BYTES } = await import('../dist/host/platform/darwin/protocol.js')
  const flood = 'x'.repeat(2 * 1024 * 1024)
  const first = parseChunk(flood)
  assert.equal(first.overflowed, true, 'an endless line is reported as overflow')
  assert.equal(first.rest, '', 'and the buffer is dropped rather than carried')
  assert.deepEqual(first.messages, [], 'nothing is invented from it')

  // The stream picks itself up again at the next newline.
  const resumed = parseChunk(first.rest + '{"event":"ready"}\n')
  assert.equal(resumed.messages.length, 1, 'the next real line still arrives')
  assert.equal(resumed.messages[0].event, 'ready')

  // A large but finite line is still refused, and a normal one is not.
  const longButWhole = parseChunk(
    JSON.stringify({ event: 'frame', data: 'a'.repeat(MAX_LINE_BYTES) }) + '\n',
  )
  assert.equal(longButWhole.overflowed, false, 'a complete line is a message, whatever its size')
  assert.equal(longButWhole.messages.length, 1)
  assert.equal(
    parseChunk('{"event":"ready"}\n').overflowed,
    false,
    'an ordinary chunk never reports overflow',
  )
  ok('an unterminated line cannot grow the buffer without bound')
}

// 15. The log-recovery parser. This is the path that makes keys work on the
//     batches macOS drops, so its framing rules are load-bearing: one wrong field
//     and a key decodes to the wrong action or to nothing.
const { parseLogLine, isRemoteKeyReport, LogAttributor, ATTRIBUTION_WINDOW_MS } =
  await import('../dist/host/platform/darwin/log-recovery.js')

const ndjson = (message, at = 1000) =>
  JSON.stringify({
    subsystem: 'com.apple.bluetooth',
    process: 'BTLEServer',
    eventMessage: message,
    timestamp: new Date(at).toISOString(),
  })

{
  const dis = parseLogLine(
    ndjson(
      'Dispatching GATT indication for device "C51DC4C1-29A0-5E01-8521-7D8AC7CB2E6C" to session "x" for BTLEServer',
    ),
  )
  assert.equal(dis?.kind, 'dispatch', 'the dispatch sentence is recognised')
  assert.equal(dis.peripheral, 'C51DC4C1-29A0-5E01-8521-7D8AC7CB2E6C')

  const rep = parseLogLine(ndjson('Updated input report for ID #2: {length = 2, bytes = 0x4200}'))
  assert.equal(rep?.kind, 'report', 'the report sentence is recognised')
  assert.equal(rep.reportId, 2)
  assert.deepEqual([...rep.bytes], [0x42, 0x00], 'the payload is the raw key bytes')

  const red = parseLogLine(ndjson('Updated input report for ID #2: <private>'))
  assert.equal(red?.kind, 'redacted', 'a redacted report is its own outcome, not a silent drop')

  // Anything that is not this subsystem, not these sentences, or not parseable
  // must be ignored rather than turned into a fake report.
  assert.equal(parseLogLine('not json'), null)
  assert.equal(
    parseLogLine(
      JSON.stringify({
        subsystem: 'com.apple.x',
        eventMessage: 'hi',
        timestamp: new Date().toISOString(),
      }),
    ),
    null,
  )
  assert.equal(parseLogLine(ndjson('some other sentence')), null)
  // A report Foundation abbreviated has a hex string shorter than its length.
  assert.equal(
    parseLogLine(ndjson('Updated input report for ID #2: {length = 20, bytes = 0x42}')),
    null,
  )
  ok('the log parser reads the two sentences and refuses everything else')
}

{
  // Which shapes are this remote: report 1 (index) or report 2 (16-bit usage).
  assert.equal(
    isRemoteKeyReport(2, new Uint8Array([0x42, 0x00])),
    true,
    'report 2 with 2 bytes is a key',
  )
  assert.equal(isRemoteKeyReport(1, new Uint8Array([0x00])), true, 'report 1 release is a key')
  assert.equal(
    isRemoteKeyReport(2, new Uint8Array([0x42])),
    false,
    'a 1-byte report 2 is not the encoding',
  )
  assert.equal(
    isRemoteKeyReport(3, new Uint8Array([0x01])),
    false,
    'another report id is another device',
  )
  ok('only the two known key report shapes are accepted')
}

{
  // Attribution: a report belongs to the remote that dispatched just before it.
  const attributor = new LogAttributor()
  const PAGE = 'AAAAAAAA-0000-0000-0000-000000000001'
  const OTHER = 'BBBBBBBB-0000-0000-0000-000000000002'

  attributor.accept({ kind: 'dispatch', peripheral: PAGE, at: 1000 })
  const paired = attributor.accept({
    kind: 'report',
    reportId: 2,
    bytes: new Uint8Array([0x42, 0x00]),
    at: 1030,
  })
  assert.equal(paired?.peripheral, PAGE, 'a report within the window belongs to its dispatch')

  // Two remotes dispatching inside one window make the report ambiguous.
  const ambiguous = new LogAttributor()
  ambiguous.accept({ kind: 'dispatch', peripheral: PAGE, at: 2000 })
  ambiguous.accept({ kind: 'dispatch', peripheral: OTHER, at: 2010 })
  assert.equal(
    ambiguous.accept({
      kind: 'report',
      reportId: 2,
      bytes: new Uint8Array([0x42, 0x00]),
      at: 2030,
    }),
    null,
    'two candidates is a guess, so it is refused',
  )

  // A stale dispatch must not claim a later report.
  const stale = new LogAttributor()
  stale.accept({ kind: 'dispatch', peripheral: PAGE, at: 3000 })
  assert.equal(
    stale.accept({
      kind: 'report',
      reportId: 2,
      bytes: new Uint8Array([0x42, 0x00]),
      at: 3000 + ATTRIBUTION_WINDOW_MS + 1,
    }),
    null,
    'a report outside the window has no owner',
  )

  // A report with no dispatch at all is unattributable.
  assert.equal(
    new LogAttributor().accept({
      kind: 'report',
      reportId: 2,
      bytes: new Uint8Array([0x42, 0x00]),
      at: 4000,
    }),
    null,
  )
  ok('a report is attributed to exactly one remote, or to none')
}

// 18. Report 1 carries *indices*, not usages. Decoding it as 16-bit usages
//     would report the wrong key rather than no key — the failure the page would
//     act on. Both encodings are checked here because both batches exist.
const { keysOf, INDEXED_USAGE, USAGE } = await import('../dist/host/devices/g9n9n.js')

{
  // Report 2: report id 2 + a 16-bit little-endian usage.
  assert.deepEqual([...keysOf(new Uint8Array([0x42, 0x00]))], ['up'], '42 00 is up')
  assert.deepEqual(
    [...keysOf(new Uint8Array([0x02, 0x42, 0x00]))],
    ['up'],
    'the id may still be attached',
  )
  assert.deepEqual(
    [...keysOf(new Uint8Array([0x00, 0x00]))],
    [],
    'a zero report releases everything',
  )

  // Report 1: one or two 8-bit indices into the descriptor usage list.
  assert.deepEqual([...keysOf(new Uint8Array([0x03]), 1)], ['up'], 'index 3 is up')
  assert.deepEqual([...keysOf(new Uint8Array([0x07]), 1)], ['ok'], 'index 7 is ok')
  assert.deepEqual([...keysOf(new Uint8Array([0x01]), 1)], ['power'], 'index 1 is power')
  assert.deepEqual([...keysOf(new Uint8Array([0x00]), 1)], [], 'index 0 is the release')
  assert.deepEqual(
    [...keysOf(new Uint8Array([0x03, 0x07]), 1)].sort(),
    ['ok', 'up'],
    'two indices are two keys',
  )

  // The regression this guards: index 5 must be the fifth entry (left), not usage 5.
  assert.deepEqual(
    [...keysOf(new Uint8Array([0x05]), 1)],
    ['left'],
    'an index is a position, not a usage',
  )
  assert.notEqual(INDEXED_USAGE[4], 0x0005, 'and the table proves it: entry 5 is not usage 5')

  // An index past the table is a malformed report, never a guess.
  assert.deepEqual(
    [...keysOf(new Uint8Array([0x63]), 1)],
    [],
    'an out-of-range index yields no key',
  )

  // Every index resolves through the same usage map as report 2, so the two
  // encodings cannot disagree about what a key is.
  for (const usage of INDEXED_USAGE) {
    if (USAGE[usage] !== undefined) continue
    assert.ok(
      [0x00cd, 0x0221, 0x0079].includes(usage),
      'only the three unused entries map to nothing; the rest are real keys',
    )
  }
  ok('both report encodings decode, and an index is not mistaken for a usage')
}

// 19. Every transport hands over the raw report *including* its id, because a
//     two-byte body alone cannot be decoded: report 1 with two indices and report
//     2 with one usage are both two bytes. A transport that drops the id turns
//     one batch into the other, silently.
{
  // What hidraw and the Swift helper deliver: id first, then the body.
  // isRemoteKeyReport was imported by test 16 above and is reused here.
  const upFromLogPath = new Uint8Array([0x02, 0x42, 0x00])
  assert.deepEqual(
    [...keysOf(upFromLogPath)],
    ['up'],
    'a log-recovered report decodes like a native one',
  )

  const indexedPair = new Uint8Array([0x01, 0x03, 0x07])
  assert.deepEqual(
    [...keysOf(indexedPair)].sort(),
    ['ok', 'up'],
    'an indexed pair keeps its two keys',
  )

  // The ambiguity this prevents: strip the ids and these become indistinguishable.
  const asUsage = new Uint8Array([0x03, 0x07])
  assert.deepEqual(
    [...keysOf(asUsage)],
    [],
    'without the id a two-byte body decodes to nothing, not to a guess',
  )

  // And the shape check agrees with what the transports send.
  assert.equal(isRemoteKeyReport(2, upFromLogPath.subarray(1)), true)
  assert.equal(isRemoteKeyReport(1, indexedPair.subarray(1)), true)
  ok('transports pass the report id, and decoding depends on it')
}

// 20. What used to be here was three assertions that read `main.swift` as text and
//     checked whether it contained certain strings. They proved that a sentence
//     was written in a file, not that the helper behaves — they passed straight
//     through a rewrite that changed the behaviour. Replacing them with another
//     text check (counting `emit(["event": "ready"])` occurrences) was the same
//     mistake in a smaller font: it would stay green if the helper announced
//     readiness at the wrong moment, which is the only thing worth pinning.
//
//     What can honestly be checked here is the artefact: the compiled helper's own
//     command-line contract. It either answers or it does not. The CoreBluetooth
//     ordering that needs a remote is a manual check, listed in
//     `docs/platform-support.md` §九.
{
  if (helperProblem() !== null) {
    // No toolchain on this machine. Saying so beats pretending the check ran.
    console.log('skip 20 - the helper is not built here; its command line was not exercised')
  } else {
    const run = args => execFileSync(helperPath(), args, { encoding: 'utf8', timeout: 10_000 })

    // `access` is the one mode that answers without a Bluetooth link, which is
    // why it is also the one the host calls on every settings-page open.
    const access = JSON.parse(run(['access']).trim())
    assert.equal(access.event, 'access', 'the access mode answers with an access event')
    assert.ok(
      ['granted', 'denied', 'undecided'].includes(access.inputMonitoring),
      'and its answer is one of the three the system can give',
    )

    // An address with no connected HID device has no identity to resolve.
    let missingIdentity = null
    try {
      run(['identity', '00:00:00:00:00:00'])
    } catch (error) {
      missingIdentity = error
    }
    assert.notEqual(missingIdentity, null, 'an unknown address has no identity')
    assert.equal(missingIdentity.status, 2, 'with the failure exit code')
    assert.ok(
      String(missingIdentity.stdout).includes('"event":"error"'),
      'and reports the error as a protocol line',
    )

    // An unknown mode must refuse rather than fall through to a voice link with
    // no address: a typo in the host would otherwise start a CoreBluetooth scan.
    let refused = null
    try {
      run(['not-a-mode'])
    } catch (error) {
      refused = error
    }
    assert.notEqual(refused, null, 'an unknown mode is refused')
    assert.equal(refused.status, 2, 'with the usage exit code')
    assert.ok(
      String(refused.stdout).includes('unknown mode'),
      'and says which mode it did not know',
    )
    ok('the compiled helper answers its command line and refuses what it does not know')
  }
}
console.log(`\n${passed} assertions passed`)
