/**
 * The Windows backend's pure decisions: which HID interfaces are remotes,
 * how an ETW payload becomes a report the shared decoder reads, and what the
 * settings page should say about the one-time BthPort ETW setting.
 */
import assert from 'node:assert/strict'

const { parseWindowsCandidateLines } = await import('../dist/host/platform/win32/helper-process.js')
const { remotesFromCandidates } = await import('../dist/host/platform/win32/devices.js')
const { reportForDecoder } = await import('../dist/host/platform/win32/keys.js')
const { dwordFromRegQuery, etwSettingsOk, ETW_COMMAND } =
  await import('../dist/host/platform/win32/access.js')
const { AddressBindings } = await import('../dist/host/platform/win32/binding-store.js')
const { keysOf } = await import('../dist/host/devices/g9n9n.js')
const { parseHostEvent } = await import('../dist/shared/protocol.js')

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

// 1. The helper's candidate lines are untrusted text: one malformed line does
// not hide the good ones, and non-candidate events are not devices.
{
  const candidates = parseWindowsCandidateLines(
    [
      '{"event":"listed"}',
      '{not json',
      JSON.stringify({
        event: 'candidate',
        address: '47:54:51:78:71:43',
        path: '\\\\?\\hid#first',
        name: '',
        usagePage: 12,
        usage: 1,
        inputLength: 3,
      }),
      JSON.stringify({ event: 'candidate', address: 12 }),
    ].join('\n'),
  )
  assert.equal(candidates.length, 1)
  assert.equal(candidates[0].address, '47:54:51:78:71:43')
  ok('candidate parsing skips malformed lines and keeps the valid device')
}

// 2. One remote has several HID collections; only the consumer-control one
// counts, and it becomes one entry per Bluetooth address with the fallback name.
{
  const base = {
    name: '',
    usagePage: 0x000c,
    usage: 0x0001,
    inputLength: 3,
  }
  const remotes = remotesFromCandidates([
    { ...base, address: '47:54:51:78:71:43', path: 'p1' },
    { ...base, address: '47:54:51:78:71:43', path: 'duplicate' },
    { ...base, address: '70:4f:08:22:05:30', path: 'p2' },
    { ...base, address: '70:4F:08:22:05:30', path: 'vendor', usagePage: 0xff01 },
    { ...base, address: 'not-an-address', path: 'bad' },
  ])
  assert.equal(remotes.length, 2)
  assert.equal(remotes[0].address, '47:54:51:78:71:43')
  assert.equal(remotes[0].name, 'Chromecast Remote')
  assert.equal(remotes[0].path, 'p1')
  assert.equal(remotes[1].address, '70:4F:08:22:05:30')
  ok('consumer collections collapse to one remote per canonical address')
}

// 3. The 26.2/A0 batch sends eight bytes without a report id; the decoder receives
// the same report-1 snapshot as a normal three-byte report. Two-byte index reports
// and a report that already has its id are also accepted.
{
  const expected = [...keysOf(Uint8Array.from([0x01, 0x05, 0x00]))]
  const eight = Uint8Array.from([0x05, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])
  assert.deepEqual([...reportForDecoder(eight)], [0x01, 0x05, 0x00])
  assert.deepEqual([...keysOf(reportForDecoder(eight))], expected)
  assert.deepEqual([...reportForDecoder(Uint8Array.from([0x05, 0x00]))], [0x01, 0x05, 0x00])
  assert.deepEqual([...reportForDecoder(Uint8Array.from([0x05]))], [0x01, 0x05, 0x00])
  const already = Uint8Array.from([0x01, 0x05, 0x00])
  assert.equal(reportForDecoder(already), already)
  const notIndexed = Uint8Array.from([0x05, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00])
  assert.equal(reportForDecoder(notIndexed), notIndexed)
  ok('ETW reports normalize to the shared key decoder shape')
}

// 4. The permission probe reads three values from the registry, not a single
// flag, and its copyable command names all three plus the adapter restart.
{
  const query = [
    'HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Services\\BthPort\\Parameters',
    '    EtwLogSensitiveData    REG_DWORD    0x1',
    '    MaxEtwBytes    REG_DWORD    0x400',
    '    EtwDropLargeEvents    REG_DWORD    0x0',
  ].join('\r\n')
  assert.equal(dwordFromRegQuery(query, 'MaxEtwBytes'), 1024)
  assert.equal(dwordFromRegQuery(query, 'missing'), null)
  assert.equal(etwSettingsOk(query), true)
  assert.equal(etwSettingsOk(query.replace('0x1\r\n', '0x0\r\n')), false)
  assert.equal(etwSettingsOk(query.replace('0x400', '0x3ff')), false)
  assert.equal(etwSettingsOk(query.replace('0x0', '0x1')), false)
  assert.match(ETW_COMMAND, /EtwLogSensitiveData -Value 1/u)
  assert.match(ETW_COMMAND, /MaxEtwBytes -Value 1024/u)
  assert.match(ETW_COMMAND, /EtwDropLargeEvents -Value 0/u)
  ok('the ETW permission probe requires all three measured registry values')
}

// 5. The protocol carries the new key path end to end, and still rejects an
// invented one from a newer host.
{
  assert.deepEqual(parseHostEvent('{"kind":"status","keys":true,"keyPath":"etw"}'), {
    kind: 'status',
    keys: true,
    keyPath: 'etw',
  })
  assert.deepEqual(parseHostEvent('{"kind":"status","keyPath":"magic"}'), { kind: 'status' })
  ok('the status contract accepts etw and rejects unknown key paths')
}

// 6. Only the current voice connection may publish a handle; an old helper's
// late publish must not overwrite the handle of the reconnected session, and a
// waiter learns the new value once it appears.
{
  const bindings = new AddressBindings()
  const first = bindings.begin('47:54:51:78:71:43')
  const waiting = bindings.wait('47:54:51:78:71:43', 500)
  bindings.publish('47:54:51:78:71:43', 512, first)
  assert.equal(await waiting, 512)
  assert.equal(await bindings.wait('47:54:51:78:71:43', 50), 512)

  const second = bindings.begin('47:54:51:78:71:43')
  let lateSettled = false
  const reconnected = bindings.wait('47:54:51:78:71:43', 500).then(handle => {
    lateSettled = true
    return handle
  })
  bindings.publish('47:54:51:78:71:43', 600, first)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(lateSettled, false, 'a stale helper cannot publish the new generation')
  bindings.publish('47:54:51:78:71:43', 700, second)
  assert.equal(await reconnected, 700)
  bindings.forget('47:54:51:78:71:43', second)
  assert.equal(await bindings.wait('47:54:51:78:71:43', 20), null)
  ok('address bindings reject stale handles and time out after a link ends')
}

console.log(`\n${passed} assertions passed`)
