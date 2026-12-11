/**
 * Reading one Linux device's identity out of its uevent text.
 *
 * The cases that matter cannot be produced on a machine without the remote: a
 * HID_UNIQ written without separators, in lower case, with dashes, or a device
 * whose ids belong to something else. They are pure functions over the file's
 * contents, so they are tested here rather than on hardware.
 */
import assert from 'node:assert/strict'
import { identityFrom, HID_ID } from '../dist/host/platform/linux/devices.js'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** One uevent body, with the fields under test overridable. */
function uevent({ id = HID_ID, uniq = '30:A1:81:E1:4D:4E', name = 'Chromecast Remote' } = {}) {
  return [`HID_ID=${id}`, `HID_UNIQ=${uniq}`, `HID_NAME=${name}`].join('\n') + '\n'
}

// 1. The ordinary case: the kernel writes the address the way the profile does.
assert.deepEqual(identityFrom('hidraw3', uevent()), {
  address: '30:A1:81:E1:4D:4E',
  name: 'Chromecast Remote',
  path: '/dev/hidraw3',
})
ok('a canonical address is read as itself')

// 2. The same remote, written by the kernel in any of its styles.
for (const uniq of ['30:a1:81:e1:4d:4e', '30-a1-81-e1-4d-4e', '30A181E14D4E', '30a181e14d4e']) {
  assert.equal(
    identityFrom('hidraw0', uevent({ uniq }))?.address,
    '30:A1:81:E1:4D:4E',
    `the address from ${uniq}`,
  )
}
ok('lower case, dashes and no separators all read as the same remote')

// 3. Another device in the class is not this remote.
assert.equal(identityFrom('hidraw2', uevent({ id: '0005:0000046D:0000C52B' })), null)
ok('a device with other ids is refused')

// 4. A node without an address cannot be matched to the microphone's remote.
assert.equal(identityFrom('hidraw4', uevent({ uniq: '' })), null, 'an empty HID_UNIQ is refused')
assert.equal(
  identityFrom('hidraw4', uevent({ uniq: 'not-an-address' })),
  null,
  'an unusable HID_UNIQ is refused',
)
ok('a node without a usable address is refused')

// 5. The name is cosmetic; a missing one gets the model's name.
assert.equal(identityFrom('hidraw5', uevent({ name: '' }))?.name, 'Chromecast Remote')
ok('a missing name falls back to the model')

// 6. The real regression: this registration reported no PnP id at all, while the
//    address and name were correct. Seen on a Linux machine, node hidraw15.
assert.deepEqual(
  identityFrom('hidraw15', uevent({ id: '0005:00000000:00000000', uniq: '30:a1:81:e1:4d:4e' })),
  { address: '30:A1:81:E1:4D:4E', name: 'Chromecast Remote', path: '/dev/hidraw15' },
)
assert.ok(
  identityFrom('hidraw18', uevent({ id: '0005:0000:0000' })) !== null,
  'a shorter spelling of the same placeholder is the same case',
)
ok('a registration with no PnP id is recognised by its address and name')

// 7. The fallback is not "any zero-id device": another Bluetooth keyboard has a
//    perfectly good address too, and must stay out of the list.
assert.equal(
  identityFrom(
    'hidraw14',
    uevent({ id: '0005:00000000:00000000', uniq: '15:26:11:3e:54:98', name: 'XinYi' }),
  ),
  null,
  'another zero-id device with a different name is not this remote',
)
ok('a zero-id device with a different name is refused')

// 8. The fallback still needs an address it can use.
assert.equal(
  identityFrom(
    'hidraw16',
    uevent({ id: '0005:00000000:00000000', uniq: '', name: 'Chromecast Remote' }),
  ),
  null,
)
ok('a zero-id Chromecast without a usable address is refused')

// 9. A device that declares this model's ids is accepted however it is named.
assert.equal(
  identityFrom('hidraw17', uevent({ id: HID_ID, name: 'whatever' }))?.address,
  '30:A1:81:E1:4D:4E',
)
ok('the model ids still decide on their own')

console.log(`\n${passed} assertions passed`)
