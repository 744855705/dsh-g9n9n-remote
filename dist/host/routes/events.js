/**
 * The page's long-lived event stream.
 */
import { unrefInterval } from "../core/timers.js";
import { sseMessage } from "../events.js";
import { pageOf } from "./query.js";
/** The path the page subscribes to for what the remote did. */
const EVENTS_PATH = '/g9n9n-remote/events';
/**
 * How often an idle event stream is told it is still alive.
 *
 * A page cannot see a comment line, and a half-open socket never raises an
 * error, so liveness has to travel as an event the page can timestamp.
 */
const HEARTBEAT_MS = 15_000;
/**
 * Register the event-stream route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerEventsRoute(ctx, deps) {
    // One long-lived stream rather than polling: a key press acted on a second
    // late is worse than one that never arrives.
    ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: EVENTS_PATH,
        auth: 'anonymous',
        handler: (req, res) => {
            if (req.method !== 'GET') {
                res.writeHead(405).end();
                return;
            }
            res.writeHead(200, {
                'content-type': 'text/event-stream; charset=utf-8',
                'cache-control': 'no-store',
                connection: 'keep-alive',
            });
            // A comment line opens the stream immediately; without it a proxy may
            // hold the response until the first real event, which breaks the
            // reconnect timing the page relies on.
            res.write(': open\n\n');
            const page = pageOf(req.url);
            // One path decides whether this connection is still there: the page's
            // watchdog treats a long silence as death, so a stream that stops
            // heartbeat is a stream the page will replace.
            const heartbeat = unrefInterval(() => {
                try {
                    if (!res.writableEnded)
                        res.write(sseMessage({ kind: 'ping' }));
                }
                catch {
                    // The close handler below owns the cleanup.
                }
            }, HEARTBEAT_MS);
            const unsubscribe = deps.hub.subscribe((event) => {
                // Throwing rather than returning is deliberate: the hub drops a
                // subscriber that throws, and `publishTo` can then answer false for a
                // page it could not reach. A silent return would count as a delivery and
                // leave the words in the bucket forever.
                if (res.writableEnded)
                    throw new Error('the page stream has ended');
                res.write(sseMessage(event));
            }, page);
            // The page may have reported its focus before this stream existed: it
            // starts reporting as soon as the plugin mounts, and it reopens the stream
            // after the host has forgotten. Handing it what is waiting here is the one
            // chance those words have to arrive.
            if (page !== null)
                deps.delivery.connected(page);
            const close = () => {
                clearInterval(heartbeat);
                unsubscribe();
                // Both records describe a connection that is now gone; a page that
                // reconnects reports its focus again.
                deps.delivery.disconnected(page);
                if (!res.writableEnded)
                    res.end();
            };
            req.on('close', close);
            res.on('close', close);
        },
    }), 'g9n9n-remote: event stream');
}
