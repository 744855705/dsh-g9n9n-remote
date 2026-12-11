/** The path the settings page reads the device list from and writes a choice to. */
const DEVICES_PATH = '/g9n9n-remote/devices';
/**
 * Register the device list route.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerDevicesRoute(ctx, deps) {
    // Reading lists, writing selects: a remote is chosen once and remembered, so
    // the settings page can offer the list and the host can keep using the answer
    // after the page closes.
    ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: DEVICES_PATH,
        auth: 'anonymous',
        handler: async (req, res) => {
            const backend = await deps.loadBackend().catch(() => null);
            const send = (body) => {
                res.writeHead(200, {
                    'content-type': 'application/json; charset=utf-8',
                    'cache-control': 'no-store',
                });
                res.end(JSON.stringify(body));
            };
            if (backend === null) {
                send({ available: [], chosen: null });
                return;
            }
            if (req.method === 'POST') {
                // The body names an address; validate it against what is actually here
                // so a stale page cannot bind the profile to a remote that went away.
                //
                // The route is anonymous, so any process on this machine can reach it.
                // Without a ceiling the body was concatenated until the allocator gave
                // up, which is a one-line memory exhaustion for a request that can never
                // legitimately be more than an address. The limit is checked both before
                // reading (a declared length that is already too big) and while reading
                // (a body that lies about its length, or sends none at all).
                const read = await deps.readAddressBody(req, res);
                // The reader has already answered 413 for a body that was too large, and
                // there is nobody left to answer a client that hung up mid-body.
                if (read.kind === 'too-large' || read.kind === 'aborted')
                    return;
                const known = read.kind === 'address' ? await backend.choose(read.address) : null;
                if (known === null) {
                    res.writeHead(409, { 'content-type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ error: 'that remote is not connected' }));
                    return;
                }
                deps.writeRemoteAddress(deps.profileDir, known);
                const changed = known !== deps.address();
                deps.setAddress(known);
                // The page said the choice changed, so the streams have to change too:
                // leaving them on the old device would make the confirmation a lie.
                if (changed)
                    deps.connectRemote();
                send({ available: await backend.list(), chosen: known });
                return;
            }
            send({ available: await backend.list(), chosen: deps.address() });
        },
    }), 'g9n9n-remote: device list');
}
