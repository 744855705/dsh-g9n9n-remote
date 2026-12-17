/**
 * The device selector's decision: a single connected remote that is in use is
 * not a choice; several connected remotes always are, even when one is
 * remembered.
 */
import assert from 'node:assert/strict'
import { deviceChoice } from '../src/settings/device-choice.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

const first = { address: 'AA:BB:CC:DD:EE:01', name: 'Chromecast Remote' }
const second = { address: 'AA:BB:CC:DD:EE:02', name: 'Chromecast Remote' }

assert.deepEqual(deviceChoice({ available: [first, second], chosen: first.address }), {
  hint: 'settings.deviceMany',
  showSelector: true,
  chosenHere: true,
})
ok('several connected with one chosen still offers the selector')

assert.deepEqual(deviceChoice({ available: [first, second], chosen: null }), {
  hint: 'settings.deviceMany',
  showSelector: true,
  chosenHere: false,
})
ok('several connected with none remembered offers the selector')

assert.deepEqual(deviceChoice({ available: [first], chosen: first.address }), {
  hint: 'settings.deviceOnly',
  showSelector: false,
  chosenHere: true,
})
ok('the single connected remote in use is not a choice')

assert.deepEqual(deviceChoice({ available: [first], chosen: second.address }), {
  hint: 'settings.deviceStale',
  showSelector: true,
  chosenHere: false,
})
ok('a single connected remote that is not the remembered one is a choice')

assert.deepEqual(deviceChoice({ available: [], chosen: first.address }), {
  hint: 'settings.deviceNone',
  showSelector: false,
  chosenHere: false,
})
ok('nothing connected offers no selector')

assert.deepEqual(deviceChoice({ available: [first, second], chosen: second.address }), {
  hint: 'settings.deviceMany',
  showSelector: true,
  chosenHere: true,
})
ok('the second connected remote can be remembered as the chosen one')

console.log(`\n${passed} assertions passed`)
