#!/usr/bin/env node
/**
 * Prove a change moved text without moving code.
 *
 * Parses every changed TypeScript/JavaScript file twice — once from the given
 * revision, once from the working tree — and compares the syntax trees with
 * positions and comments removed. A lost, added or renamed node, a changed
 * literal or a moved declaration shows up; indentation, line breaks, quote
 * style, trailing commas and added parentheses do not.
 *
 * Two exclusions, both deliberate:
 * - `.tsx` is skipped because JSX text is layout-sensitive (Prettier rewraps
 *   it), and the compiler plus the tests cover the rendered result instead.
 * - built artifacts (`client.js`, `dist/`) are skipped; check-build owns those.
 *
 * Usage: node scripts/same-syntax.mjs [rev]   (default: HEAD)
 * Exit code 1 when a syntax tree differs; the first difference is printed.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const rev = process.argv[2] ?? 'HEAD'
const files = execFileSync('git', ['diff', '--name-only', '--no-renames', rev], {
  encoding: 'utf8',
})
  .split('\n')
  .filter(name => name !== '')
  .filter(name => /\.(ts|mjs|js)$/u.test(name))
  .filter(name => !name.endsWith('.tsx'))
  .filter(
    name =>
      name !== 'client.js' &&
      !name.startsWith('dist/') &&
      !name.startsWith('node_modules/') &&
      !name.startsWith('.dsh'),
  )

/**
 * @param {string} file - path, for choosing the script kind.
 * @returns {ts.ScriptKind} how to parse it.
 */
function kindOf(file) {
  return file.endsWith('.mjs') || file.endsWith('.js') ? ts.ScriptKind.JS : ts.ScriptKind.TS
}

/**
 * @param {string} text - file contents.
 * @param {string} file - its path.
 * @returns {string} the normalized tree, positions and comments removed.
 */
function normalize(text, file) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kindOf(file))
  const out = []
  const visit = node => {
    // Parentheses are syntax sugar: Prettier adds and removes them freely.
    if (ts.isParenthesizedExpression(node)) {
      visit(node.expression)
      return
    }
    // A stray `;` is a no-op statement; Prettier drops it. Everything else
    // must survive as the same node.
    if (ts.isEmptyStatement(node)) return
    out.push(String(node.kind))
    if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) out.push(node.text)
    else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      out.push(JSON.stringify(node.text))
    } else if (ts.isNumericLiteral(node)) out.push(String(Number(node.text)))
    else if (ts.isBigIntLiteral(node)) out.push(node.text)
    else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      out.push(JSON.stringify(node.text))
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return out.join('\u0001')
}

let failed = 0
for (const file of files) {
  let before
  try {
    before = execFileSync('git', ['show', rev + ':' + file], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  } catch {
    // A file that did not exist at the revision has nothing to compare.
    continue
  }
  const after = readFileSync(file, 'utf8')
  const a = normalize(before, file)
  const b = normalize(after, file)
  if (a === b) continue
  failed += 1
  const left = a.split('\u0001')
  const right = b.split('\u0001')
  let at = 0
  while (at < left.length && at < right.length && left[at] === right[at]) at += 1
  console.error('same-syntax: ' + file + ' changed its syntax tree')
  console.error('  before: ' + left.slice(Math.max(0, at - 4), at + 4).join(' '))
  console.error('  after:  ' + right.slice(Math.max(0, at - 4), at + 4).join(' '))
}
if (failed > 0) {
  console.error('same-syntax: ' + failed + ' file(s) changed code, not just text')
  process.exit(1)
}
console.log('same-syntax: ok (' + files.length + ' file(s) identical)')
