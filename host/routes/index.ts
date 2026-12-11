/**
 * The host's routes, one file each.
 *
 * index.js owns the session machine and the state the routes read; this file
 * only registers them, in the order the page expects (the event stream last but
 * one, the microphone switch after it). The configuration route is registered
 * by the entry before the remote mount; ordering is deliberate and host-apply
 * pins it.
 */
import type { RouteContext, RouteDeps } from './deps.ts'
import { registerAccessRoute } from './access.ts'
import { registerConfigRoute } from './config.ts'
import { registerDevicesRoute } from './devices.ts'
import { registerEventsRoute } from './events.ts'
import { registerFocusRoute } from './focus.ts'
import { registerMediaKeysRoute } from './media-keys.ts'
import { registerMicRoute } from './mic.ts'
import { registerProfileRoute } from './profile.ts'
import { registerTextRoute } from './text.ts'

/**
 * Register every route that follows the remote mount.
 *
 * The configuration route is not here: the entry registers it before the remote
 * is mounted, which is the position it has always had.
 * @param ctx - host plugin context.
 * @param deps - the host state the routes read.
 */
export function registerRoutes(ctx: RouteContext, deps: RouteDeps): void {
  registerTextRoute(ctx, deps)
  registerFocusRoute(ctx, deps)
  registerAccessRoute(ctx, deps)
  registerMediaKeysRoute(ctx, deps)
  registerDevicesRoute(ctx, deps)
  registerProfileRoute(ctx, deps)
  registerEventsRoute(ctx, deps)
  registerMicRoute(ctx, deps)
}

/**
 * Register the configuration route.
 *
 * It is separate because the entry registers it before the remote mount, where
 * the page's first request already expects an answer.
 * @param ctx - host plugin context.
 * @param deps - the host state the route reads.
 */
export function registerConfigRouteBeforeMount(ctx: RouteContext, deps: RouteDeps): void {
  registerConfigRoute(ctx, deps)
}
