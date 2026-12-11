/**
 * Reading the one field the device route accepts.
 *
 * Split out of the route so the ceiling can be tested without a server: the rule
 * that matters is "a body is never read past its limit", and it has to hold for
 * both shapes a client can send — a declared length, and a stream that simply
 * keeps arriving.
 */

/** Largest body the route reads; one Bluetooth address is a few dozen bytes. */
export const BODY_LIMIT = 4 * 1024

/** What reading a body produced. */
export type BodyRead =
  /** The body named an address. */
  | { readonly kind: 'address'; readonly address: string }
  /** The body was readable but named nothing usable. */
  | { readonly kind: 'invalid' }
  /** The body was over the limit; the response has already been answered. */
  | { readonly kind: 'too-large' }
  /** The client went away mid-body; there is nobody left to answer. */
  | { readonly kind: 'aborted' }

/** The part of a request this reader needs. */
export interface SizedRequest {
  readonly headers: Readonly<Record<string, string | string[] | undefined>>
  [Symbol.asyncIterator](): AsyncIterator<string | Buffer>
  destroy(): void
}

/** The part of a response this reader writes to. */
export interface SizedResponse {
  writeHead(status: number, headers?: Record<string, string>): unknown
  end(body?: string): void
}

/**
 * Read the address out of a POST body, refusing anything over {@link BODY_LIMIT}.
 *
 * The route is anonymous, so the sender is untrusted by construction. The limit
 * is applied twice because a length header is a claim, not a fact: an honest one
 * is checked before a byte is read, and the running total is checked while
 * reading for everything else. Both refusals destroy the request — the sender is
 * not someone with anything more to say that this route would accept, and
 * answering without closing the connection invites them to keep sending.
 * @param req - the request.
 * @param res - the response, answered here when the body is too large.
 * @returns what the body produced, including the refusal it caused.
 */
export async function readAddressBody(req: SizedRequest, res: SizedResponse): Promise<BodyRead> {
  /** Answer 413 and cut the connection; one path, so the two cannot diverge. */
  const refuse = (): BodyRead => {
    res.writeHead(413, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error: 'that request body is too large' }))
    try {
      req.destroy()
    } catch {
      /* already gone */
    }
    return { kind: 'too-large' }
  }

  const declared = Number(req.headers['content-length'] ?? Number.NaN)
  if (Number.isFinite(declared) && declared > BODY_LIMIT) return refuse()

  let body = ''
  // Bytes, not characters. The declared length above is bytes, and a multi-byte
  // character is one UTF-16 unit but three or four bytes: measuring the string
  // would let a body three or four times the limit through.
  let bytes = 0
  try {
    for await (const chunk of req) {
      body += chunk
      bytes += Buffer.byteLength(chunk)
      if (bytes > BODY_LIMIT) return refuse()
    }
  } catch {
    // A client that hangs up mid-body rejects the iterator. There is no one left
    // to answer, and turning that into a 500 would put a stack trace in the log
    // for an ordinary disconnect.
    return { kind: 'aborted' }
  }

  try {
    const parsed = JSON.parse(body) as { address?: unknown } | null
    const wanted = parsed?.address
    return typeof wanted === 'string' ? { kind: 'address', address: wanted } : { kind: 'invalid' }
  } catch {
    return { kind: 'invalid' }
  }
}
