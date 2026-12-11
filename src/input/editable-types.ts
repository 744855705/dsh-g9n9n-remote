/**
 * The two words the editable modules share.
 *
 * The caret measured where a field was; the target said how that field edits.
 * Each lived in the other's file, so the two imports circled — type-only, and
 * therefore erased at build time, but a shape owned by two files that import
 * each other cannot be moved without touching both ends. It lives here now.
 */

/** How one element edits text. */
export type EditableKind = 'field' | 'editor'

/** A caret inside one editable. */
export type Caret =
  | { readonly kind: 'field'; readonly start: number; readonly end: number }
  | {
      readonly kind: 'editor'
      readonly startContainer: Node
      readonly startOffset: number
      readonly endContainer: Node
      readonly endOffset: number
    }
