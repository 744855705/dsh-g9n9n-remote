import { registerAccessRoute } from "./access.js";
import { registerConfigRoute } from "./config.js";
import { registerDevicesRoute } from "./devices.js";
import { registerEventsRoute } from "./events.js";
import { registerFocusRoute } from "./focus.js";
import { registerMediaKeysRoute } from "./media-keys.js";
import { registerMicRoute } from "./mic.js";
import { registerProfileRoute } from "./profile.js";
import { registerTextRoute } from "./text.js";
/**
 * Register every route that follows the remote mount.
 *
 * The configuration route is not here: the entry registers it before the remote
 * is mounted, which is the position it has always had.
 * @param ctx - host plugin context.
 * @param deps - the host state the routes read.
 */
export function registerRoutes(ctx, deps) {
    registerTextRoute(ctx, deps);
    registerFocusRoute(ctx, deps);
    registerAccessRoute(ctx, deps);
    registerMediaKeysRoute(ctx, deps);
    registerDevicesRoute(ctx, deps);
    registerProfileRoute(ctx, deps);
    registerEventsRoute(ctx, deps);
    registerMicRoute(ctx, deps);
}
/**
 * Register the configuration route.
 *
 * It is separate because the entry registers it before the remote mount, where
 * the page's first request already expects an answer.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerConfigRouteBeforeMount(ctx, deps) {
    registerConfigRoute(ctx, deps);
}
