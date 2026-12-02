/**
 * The handful of Node names the host half uses.
 *
 * The type graph deliberately excludes @types/node: the client bundle shares
 * this config and must not start seeing Node APIs. Only what the host actually
 * calls is declared here, so an accidental new dependency on Node shows up as a
 * compile error instead of a bundle that fails at runtime.
 */

declare const process: {
  readonly platform: string
  readonly env: Record<string, string | undefined>
}

declare class Buffer extends Uint8Array {
  static from(input: Uint8Array | ArrayBuffer | string, encoding?: string): Buffer
  static alloc(size: number): Buffer
  static concat(list: readonly Uint8Array[]): Buffer
  toString(encoding?: string): string
  subarray(start?: number, end?: number): Buffer
}

// One permission question, asked by the access probe.
declare module 'node:fs/promises' {
  export function access(path: string, mode?: number): Promise<void>
  export const constants: { readonly R_OK: number }
}

// The host lists sysfs to find a remote, and streams a device node to read it.
declare module 'node:fs' {
  export function readdirSync(path: string): string[]
  export function readFileSync(path: string, encoding: 'utf8'): string
  export function writeFileSync(path: string, data: string): void
  export interface ReadStream extends AsyncIterable<Buffer> {
    destroy(): void
    on(event: 'error', listener: (error: unknown) => void): void
  }
  export function createReadStream(path: string, options?: { highWaterMark?: number }): ReadStream
}

// The ATVV transport drives a small Python helper: it writes lines to the child
// and reads lines back, so the streams need the line protocol's three calls.
declare module 'node:child_process' {
  export interface WritableEnd {
    readonly writable: boolean
    write(text: string): void
    end(): void
  }
  export interface ReadableLines {
    setEncoding(encoding: 'utf8'): void
    on(event: 'data', listener: (chunk: string) => void): void
    on(event: 'error', listener: (error: unknown) => void): void
  }
  export interface ChildProcess {
    readonly stdout: ReadableLines
    readonly stderr: ReadableLines
    readonly stdin: WritableEnd
    on(event: 'error', listener: (error: unknown) => void): void
    on(event: 'exit', listener: (code: number | null) => void): void
    kill(signal?: string): void
  }
  export function spawn(
    command: string,
    args?: readonly string[],
    options?: { stdio?: readonly string[] },
  ): ChildProcess
}
