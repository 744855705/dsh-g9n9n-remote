/**
 * The Swift helper, driven over one newline-delimited JSON protocol.
 *
 * Both macOS transports need APIs Node cannot call: CoreBluetooth for the
 * remote's microphone, IOHIDManager for its keys. Rather than two child
 * processes with two protocols, one binary serves both modes and this file owns
 * the conversation — the same split the Linux transport uses with its Python
 * helper, so a reader who knows one knows the other.
 *
 * The helper is compiled from `helper/main.swift` by `npm run build:helper`.
 * A missing helper is reported as exactly that, not as a remote that went quiet:
 * the two need different fixes.
 */
import { spawn } from 'node:child_process';
import { accessSync, constants, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseChunk } from "./protocol.js";
/**
 * The package root.
 *
 * This module is compiled into `dist/`, one level deeper than the source it was
 * written in, so counting `..` segments would point at the wrong place in one of
 * the two layouts. Walking up to the manifest is layout-independent and says what
 * it means.
 * @returns the directory holding package.json.
 */
function packageRoot() {
    let directory = dirname(fileURLToPath(import.meta.url));
    for (let depth = 0; depth < 8; depth += 1) {
        if (existsSync(join(directory, 'package.json')))
            return directory;
        const parent = dirname(directory);
        if (parent === directory)
            break;
        directory = parent;
    }
    return directory;
}
/** Where the compiled helper sits, relative to the package root. */
const BUILT_HELPER = join(packageRoot(), 'build', 'darwin', 'g9n9n-helper');
/**
 * The helper to run, overridable for tests.
 *
 * The protocol this module speaks — ready, ended, error, a death after ready — is
 * the part that breaks silently, and it can only be exercised against a process
 * that speaks it. Pointing this at a script is how the framing and the ordering
 * are tested without a Bluetooth remote; the shipped build never sets it.
 */
const HELPER_PATH = process.env.G9N9N_HELPER_PATH ?? BUILT_HELPER;
/** How long a helper may take to report itself ready. */
const READY_TIMEOUT_MS = 20_000;
/** How long an `access` probe may take; it answers immediately when it can. */
const PROBE_TIMEOUT_MS = 5_000;
/**
 * The path this module expects the compiled helper at.
 * @returns the absolute path, whether or not it exists.
 */
export function helperPath() {
    return HELPER_PATH;
}
/**
 * Describe why the helper cannot run, in the user's terms.
 *
 * Existing is not the same as runnable: a copy built for another architecture,
 * or one whose executable bit was lost in a copy, passes an existence check and
 * then fails as "could not start" — which reads as a broken remote. Both are
 * checked here so the message names the real problem.
 * @returns the reason, or null when the helper is present and runnable.
 */
export function helperProblem() {
    if (!existsSync(HELPER_PATH)) {
        return 'the macOS helper is not built; run npm run build:helper (needs the Xcode command line tools)';
    }
    try {
        accessSync(HELPER_PATH, constants.X_OK);
    }
    catch {
        return `${HELPER_PATH} is not executable; run npm run build:helper to rebuild it`;
    }
    return null;
}
/**
 * Ask the helper what the system says about Input Monitoring.
 *
 * The answer is measured rather than assumed: whether keys can be read is a TCC
 * decision only the system can report. The probe also *asks* the system for the
 * grant once, which is what puts this application in the Input Monitoring list
 * in the first place — a settings page that only checked would send the user to
 * a list their app never joined.
 * @returns the state, or `unknown` when the helper could not be asked.
 */
export async function readInputMonitoring() {
    if (helperProblem() !== null)
        return 'unknown';
    let answer = 'unknown';
    const child = spawn(HELPER_PATH, ['access'], { stdio: ['pipe', 'pipe', 'pipe'] });
    await new Promise((resolve) => {
        let done = false;
        const finish = () => {
            if (done)
                return;
            done = true;
            clearTimeout(timer);
            resolve();
        };
        // The deadline is cleared on the normal path: leaving it armed would keep a
        // timer alive for every settings-page open, and five seconds of a pending
        // timer per open is a leak the test process would show.
        const timer = setTimeout(finish, PROBE_TIMEOUT_MS);
        let buffer = '';
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (chunk) => {
            const parsed = parseChunk(buffer + chunk);
            buffer = parsed.rest;
            for (const message of parsed.messages) {
                if (message.inputMonitoring !== undefined)
                    answer = message.inputMonitoring;
                finish();
            }
        });
        child.on('error', finish);
        child.on('exit', finish);
    });
    try {
        child.kill();
    }
    catch { /* already gone */ }
    return answer;
}
/**
 * Start the helper and wait until it says it is ready.
 *
 * A helper that starts but never becomes ready would leave the caller — and with
 * it the whole voice session — pending forever, with no log line to explain why.
 * The deadline turns that silence into an ordinary failure the session retries.
 * @param mode - which link to own: `voice` or `keys`.
 * @param args - address and, for voice, the name the system reports.
 * @param onMessage - receives every line after `ready`.
 * @param onEnd - called once if the helper disappears after becoming ready.
 * @returns the running helper.
 */
export async function startHelper(mode, args, onMessage, onEnd) {
    const missing = helperProblem();
    if (missing !== null)
        throw new Error(missing);
    const child = spawn(HELPER_PATH, [mode, ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stopped = false;
    let settled = false;
    let finished = false;
    let buffer = '';
    let announceEnd = () => { };
    const ended = new Promise((resolve) => { announceEnd = resolve; });
    // A helper must not outlive the process that owns it: the plugin stops it on
    // unload and on every reconnect, but a crash or a supervisor kill would
    // otherwise leave the child holding the remote's link open.
    const guard = () => {
        try {
            child.kill();
        }
        catch { /* already gone */ }
    };
    process.once('exit', guard);
    /** Report the end exactly once, whichever path noticed it. */
    const finish = () => {
        if (finished)
            return;
        finished = true;
        // The listener is removed rather than left behind: a voice link that
        // reconnects every few seconds would otherwise add one per attempt.
        process.removeListener('exit', guard);
        announceEnd();
        if (settled)
            onEnd?.();
    };
    // Registered once, not per stop. `stop` is reachable from the caller, from the
    // error path and from the process guard, so a per-call listener accumulated one
    // per attempt and eventually tripped the max-listeners warning.
    let backstop = null;
    child.on('exit', () => { if (backstop !== null)
        clearTimeout(backstop); });
    const stop = () => {
        stopped = true;
        if (child.exitCode !== null || child.killed)
            return;
        // The polite request first, so the helper can release the Bluetooth link;
        // the signal is only the backstop for one that does not answer.
        try {
            child.stdin.write('quit\n');
        }
        catch { /* already gone */ }
        if (backstop === null) {
            backstop = setTimeout(() => { try {
                child.kill();
            }
            catch { /* gone */ } }, 250);
        }
    };
    const session = {
        send(command) {
            if (stopped || finished || !child.stdin.writable)
                return;
            try {
                child.stdin.write(command + '\n');
            }
            catch { /* the exit handler reports it */ }
        },
        stop,
        ended,
    };
    return await new Promise((resolve, reject) => {
        const deadline = setTimeout(() => {
            settle(new Error(`the macOS helper did not become ready within ${READY_TIMEOUT_MS}ms`));
        }, READY_TIMEOUT_MS);
        const settle = (error) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(deadline);
            child.kill();
            // The rejection comes first on purpose. `finish()` runs the caller's
            // onEnd, and an onEnd that throws would skip everything after it — leaving
            // this promise pending forever and the key loop waiting on an answer that
            // can never arrive. Settling first makes the outcome independent of what
            // the callback does.
            reject(error);
            finish();
        };
        // A write that fails after the helper is gone surfaces as an 'error' event on
        // the stream, not as a throw from write(). Unhandled it takes the whole host
        // down, which is a catastrophic outcome for a link that only went to sleep.
        child.stdin.on('error', () => { });
        // A line past the limit is dropped by the parser, and saying so once keeps the
        // two streams consistent: the log-recovery path warns about exactly the same
        // loss, and silence here would look like a helper that simply stopped talking.
        let overflowReported = false;
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (chunk) => {
            const parsed = parseChunk(buffer + chunk);
            buffer = parsed.rest;
            if (parsed.overflowed && !overflowReported) {
                overflowReported = true;
                console.warn('[g9n9n-remote] the macOS helper produced a line past the limit; it was dropped');
            }
            for (const message of parsed.messages) {
                if (message.event === 'ready') {
                    // The first ready resolves the start; every later one is a recovery the
                    // caller has to hear about. The remote sleeps and the helper reconnects
                    // by itself, and a caller that never learned the link came back would
                    // keep reporting the microphone as gone until the host was restarted.
                    if (!settled) {
                        settled = true;
                        clearTimeout(deadline);
                        resolve(session);
                        continue;
                    }
                    onMessage(message);
                    continue;
                }
                if (message.event === 'error') {
                    // Before ready, an error is why the link cannot open at all.
                    if (!settled) {
                        settle(new Error(message.reason ?? 'the macOS helper failed'));
                        continue;
                    }
                    // After it, a failure means this helper cannot continue: report it and
                    // let the caller reconnect with a fresh process.
                    onMessage(message);
                    finish();
                    stop();
                    continue;
                }
                if (message.event === 'log') {
                    // A note about a recoverable step, not a failure: the helper is
                    // retrying and may still become ready. It is passed on so the reason
                    // survives, and nothing is torn down on its account.
                    onMessage(message);
                    continue;
                }
                if (message.event === 'ended') {
                    // The link finished but the helper is still healthy — it reconnects by
                    // itself. Passing the line on is all that is needed; killing the process
                    // here is what turned a sleeping remote into a dead microphone.
                    if (!settled) {
                        settle(new Error(message.reason ?? 'the macOS helper stopped'));
                        continue;
                    }
                    onMessage(message);
                    continue;
                }
                onMessage(message);
            }
        });
        let lastStderr = '';
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', (text) => {
            // The last line, not the first: a helper that warns and then fails should
            // report the failure. Taking the head surfaced whatever unrelated notice
            // happened to be printed first.
            const lines = text.trim().split('\n').filter(line => line !== '');
            const line = lines[lines.length - 1];
            if (line !== undefined)
                lastStderr = line;
        });
        child.on('error', (error) => {
            const detail = error instanceof Error ? error.message : String(error);
            settle(new Error(`the macOS helper could not start: ${detail}`));
        });
        child.on('exit', () => {
            if (!settled) {
                settle(new Error(lastStderr === '' ? 'the macOS helper exited' : lastStderr));
                return;
            }
            // Ready, then gone: a killed helper or a dropped link. Either way the
            // stream the caller believes it has is over.
            finish();
        });
    });
}
