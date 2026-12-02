/**
 * The handful of Node globals the host half uses.
 *
 * The type graph deliberately excludes @types/node: the client bundle shares
 * this config and must not start seeing Node APIs. The host files need four
 * names, so they are declared here rather than pulling the full library in.
 */

declare const process: {
  readonly env: Record<string, string | undefined>
}

declare class Buffer extends Uint8Array {
  static from(input: Uint8Array | ArrayBuffer | string, encoding?: string): Buffer
  toString(encoding?: string): string
}
