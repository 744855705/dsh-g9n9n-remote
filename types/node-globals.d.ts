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
  /** Register a listener that runs when the host is about to exit. */
  once(event: 'exit', listener: () => void): void
  /** Register a listener for a termination signal. */
  once(event: 'SIGTERM' | 'SIGINT' | 'SIGHUP', listener: () => void): void
  /** Remove a listener registered above, so repeated attempts do not accumulate. */
  removeListener(event: 'exit', listener: () => void): void
  /** The calling process's user id. POSIX only, which is where launchctl is. */
  readonly getuid?: () => number
  exit(code?: number): never
}

declare class Buffer extends Uint8Array {
  static from(input: Uint8Array | ArrayBuffer | string, encoding?: string): Buffer
  static alloc(size: number): Buffer
  static concat(list: readonly Uint8Array[]): Buffer
  /**
   * How many bytes a string occupies as UTF-8.
   *
   * Needed where a limit is stated in bytes and the thing being measured is a
   * string: a character is one UTF-16 unit but up to four bytes.
   */
  static byteLength(input: string | Uint8Array, encoding?: string): number
  toString(encoding?: string): string
  subarray(start?: number, end?: number): Buffer
}

// One permission question, asked by the access probe.
declare module 'node:fs/promises' {
  export function access(path: string, mode?: number): Promise<void>
  export const constants: { readonly R_OK: number }
}

// The host lists sysfs to find a remote, and polls a device node to read it.
// Polling, not streaming: a blocking read on a quiet character device holds a
// libuv pool thread — and an outstanding blocking read is also what made
// `process.exit()` hang on Ctrl+C.
declare module 'node:fs' {
  export function existsSync(path: string): boolean
  export function accessSync(path: string, mode?: number): void
  export const constants: {
    readonly X_OK: number
    readonly R_OK: number
    /** Open for reading only. */
    readonly O_RDONLY: number
    /** Return immediately instead of waiting for data. */
    readonly O_NONBLOCK: number
  }
  export function readdirSync(path: string): string[]
  export function readFileSync(path: string, encoding: 'utf8'): string
  export function writeFileSync(path: string, data: string): void
  /** Open a file or device node. @returns the file descriptor. */
  export function openSync(path: string, flags: number | string): number
  /**
   * Read once from an open descriptor.
   * @returns how many bytes were read; a non-blocking descriptor throws `EAGAIN`
   *   when there is nothing yet, which is the ordinary quiet-device case.
   */
  export function readSync(
    fd: number,
    buffer: Buffer,
    offset?: number,
    length?: number,
    position?: number | null,
  ): number
  /** Release a descriptor opened by {@link openSync}. */
  export function closeSync(fd: number): void
}

// The ATVV transport drives a small Python helper: it writes lines to the child
// and reads lines back, so the streams need the line protocol's three calls.
declare module 'node:child_process' {
  export interface WritableEnd {
    readonly writable: boolean
    write(text: string): void
    end(): void
    /**
     * A write to a closed pipe reports itself here rather than throwing.
     *
     * Without a listener the stream raises an unhandled 'error' and takes the
     * host down, which is too high a price for a helper that only went away.
     */
    on(event: 'error', listener: (error: unknown) => void): void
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
    readonly exitCode: number | null
    readonly killed: boolean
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

// One question, asked repeatedly: what the system says about the administrative
// side of Bluetooth — which remotes are connected, whether the logging profile is
// installed. Both commands are slow enough to block the event loop when run
// synchronously, which is why the asynchronous form is what the host uses.
declare module 'node:child_process' {
  export function execFile(
    file: string,
    args: readonly string[],
    // `maxBuffer` is here for the IO registry: its dump runs past a megabyte, and
    // the default would cut it off mid-node instead of answering.
    options: { encoding: 'utf8'; timeout?: number; maxBuffer?: number },
    callback: (error: Error | null, stdout: string) => void,
  ): void
  export function execFileSync(
    file: string,
    args: readonly string[],
    options: { encoding: 'utf8'; timeout?: number; stdio?: readonly string[] },
  ): string
}
// The helper lives beside the package, and the host has to find it by path.
declare module 'node:path' {
  export function dirname(path: string): string
  export function join(...parts: string[]): string
  export function basename(path: string): string
  export function resolve(...parts: string[]): string
}

// The helper is located from this module's own URL.
declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string
  export function pathToFileURL(path: string): URL
}
