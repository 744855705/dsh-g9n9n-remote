/**
 * The transcripts waiting for a page.
 *
 * Nothing here involves a promise: the store exists because the words can be
 * ready before the page is, not because anything has to be waited for. The clock
 * is injected, so the age limit is tested by moving time rather than by sleeping.
 */
import assert from 'node:assert/strict'
import { TextBucket } from '../host/text-bucket.ts'

let passed = 0
function ok(name) {
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

/** A clock this file controls. */
let now = 1_000
const bucket = new TextBucket(() => now)

/** One transcript, as the transcriber would publish it. */
const text = (episode, value = `words ${episode}`) => ({
  episode,
  text: value,
  seconds: 1.5,
  reason: 'remote',
})

// A press's words are handed over exactly once. Claiming is what makes
// "two tabs, one sentence" impossible rather than merely unlikely.
{
  bucket.put(text(1))
  const claimed = bucket.take(1)
  assert.equal(claimed?.episode, 1)
  assert.equal(claimed?.text, 'words 1')
  assert.equal(claimed?.seconds, 1.5)
  assert.equal(claimed?.reason, 'remote')
  assert.equal(claimed?.createdAt, now, 'the age is measured from when it arrived')
  assert.equal(bucket.take(1), null, 'the second claim finds nothing')
  ok('a transcript can be claimed once')
}

// A claim that names a press only ever consumes that press: a late page asking
// for the sentence it missed must not take the one spoken now.
{
  bucket.clear()
  bucket.put(text(2))
  bucket.put(text(3, 'newer'))
  assert.equal(bucket.take(3)?.text, 'newer')
  assert.equal(bucket.take(3), null)
  assert.equal(bucket.take(2)?.text, 'words 2')
  ok('claiming by press number does not hand over another press')
}

// No number means "the oldest waiting one", which is what a hand-made probe can
// still do and what a page that lost count falls back to.
{
  bucket.clear()
  bucket.put(text(4))
  bucket.put(text(5))
  assert.equal(bucket.take()?.episode, 4)
  assert.equal(bucket.take()?.episode, 5)
  assert.equal(bucket.take(), null)
  ok('an unnamed claim takes the oldest waiting transcript')
}

// `peek` is how a page that has just connected learns what it missed; reading it
// must not consume anything.
{
  bucket.clear()
  bucket.put(text(6))
  bucket.put(text(7))
  const waiting = bucket.peek()
  assert.deepEqual(
    waiting.map(item => item.episode),
    [6, 7],
    'oldest first',
  )
  assert.equal(bucket.size, 2, 'peeking takes nothing')
  assert.equal(bucket.peek().length, 2)
  ok('peeking lists what is waiting without taking it')
}

// The age limit: five minutes of dictation is no longer where the caret was.
{
  bucket.clear()
  now = 10_000
  bucket.put(text(8))
  now += 5 * 60_000 - 1
  assert.equal(bucket.size, 1, 'just inside the limit it is still claimable')
  now += 1
  assert.equal(bucket.size, 0, 'at five minutes it is dropped')
  assert.equal(bucket.take(8), null)
  assert.deepEqual(bucket.peek(), [])
  ok('a transcript older than five minutes is dropped')
}

// A page that was closed while someone kept dictating: the newest few are kept,
// and the ones a page that far behind would never ask for are dropped.
{
  bucket.clear()
  now = 20_000
  for (let episode = 1; episode <= 16; episode += 1) bucket.put(text(episode))
  assert.equal(bucket.size, 16, 'sixteen fit')
  bucket.put(text(17))
  assert.equal(bucket.size, 16, 'the seventeenth does not grow the bucket')
  assert.deepEqual(
    bucket
      .peek()
      .map(item => item.episode)
      .slice(0, 2),
    [2, 3],
    'the oldest went, not the newest',
  )
  assert.equal(bucket.peek().at(-1)?.episode, 17)
  ok('more than sixteen waiting transcripts drops the oldest')
}

// Expiry is applied when the bucket is read, so a long-idle bucket does not keep
// a transcript claimable just because nobody looked at it.
{
  bucket.clear()
  now = 30_000
  bucket.put(text(20))
  now += 6 * 60_000
  bucket.put(text(21, 'fresh'))
  assert.deepEqual(
    bucket.peek().map(item => item.episode),
    [21],
    'the stale one is gone, the new one stays',
  )
  ok('putting a transcript first drops the expired ones')
}

// The session ends: text numbered for the old remote must never be claimable by
// the new one, whose presses restart at 1.
{
  bucket.clear()
  bucket.put(text(1))
  bucket.clear()
  assert.equal(bucket.size, 0)
  assert.equal(bucket.take(1), null)
  ok('clearing leaves nothing for the next session')
}

console.log(`\n${passed} assertions passed`)
