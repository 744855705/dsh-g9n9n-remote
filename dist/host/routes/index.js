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
 * Register every host route.
 * @param ctx - host plugin context.
 * @param deps - the host state the routes read.
 */
export function registerRoutes(ctx, deps) {
    registerConfigRoute(ctx, deps);
    registerTextRoute(ctx, deps);
    registerFocusRoute(ctx, deps);
    registerAccessRoute(ctx, deps);
    registerMediaKeysRoute(ctx, deps);
    registerDevicesRoute(ctx, deps);
    registerProfileRoute(ctx, deps);
    registerEventsRoute(ctx, deps);
    registerMicRoute(ctx, deps);
}
