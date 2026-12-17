var __rewriteRelativeImportExtension = (this && this.__rewriteRelativeImportExtension) || function (path, preserveJsx) {
    if (typeof path === "string" && /^\.\.?\//.test(path)) {
        return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function (m, tsx, d, ext, cm) {
            return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : (d + ext + "." + cm.toLowerCase() + "js");
        });
    }
    return path;
};
/**
 * Which backend this machine can offer.
 *
 * Everything above this directory is platform-neutral: the protocol work, the
 * session state machine and the key folding are the same on every OS. Only the
 * transports and the permission story differ, and both belong to the platform
 * module that owns them. This file only chooses.
 *
 * The choice is made by looking for a directory named after the platform. There
 * is no list of operating systems here to keep in step, so adding one is adding
 * a directory and nothing else — which is the whole point of the shape.
 */
import { pathToFileURL } from 'node:url';
import { unsupported } from "./backend.js";
/**
 * A platform module to load instead of the discovered one, for tests.
 *
 * The host's behaviour around a backend — which path it records, what it
 * publishes, when it reopens the remote — can only be exercised against a backend
 * that answers. Pointing this at a module is how that becomes a test of behaviour
 * rather than a test of the source text; the shipped build never sets it.
 */
// Read at call time, not at module load: a test sets it after the host has
// already been imported once, and a value captured at import would silently
// point at the discovered platform instead.
const override = () => process.env.G9N9N_PLATFORM_MODULE;
/**
 * Load the backend for this platform.
 * @param platform - defaults to the running one.
 * @returns the backend, or null when this build has none for the platform.
 */
export async function loadBackend(platform = process.platform) {
    const chosen = override();
    // An override is a path or a file URL; the discovered one is a specifier relative
    // to this module. A bare Windows path is not importable — `import('C:\\...')` is
    // read as the URL scheme "c:" — so paths go through pathToFileURL.
    const specifier = chosen === undefined
        ? `./${platform}/index.ts`
        : chosen.startsWith('file:')
            ? chosen
            : pathToFileURL(chosen).href;
    let module;
    try {
        module = (await import(__rewriteRelativeImportExtension(/* @vite-ignore */ specifier)));
    }
    catch (error) {
        // The override exists so a test can supply a backend; a broken one is a mistake
        // worth naming, not a machine that has no backend. Reporting the two the same
        // way is what hid a path that could not be imported at all.
        if (chosen !== undefined) {
            throw new Error(`the platform backend at ${chosen} could not be loaded: ${error instanceof Error ? error.message : String(error)}`);
        }
        return null;
    }
    if (module === null || typeof module.create !== 'function')
        return null;
    const backend = await module.create(platform);
    // The side effect that matters: a platform whose shape has drifted fails here,
    // at the one place that promises the host a backend, rather than at whatever
    // call site happens to run first.
    return assertBackend(backend, platform);
}
/**
 * Reject a backend that does not carry what the host will call.
 *
 * The type already says this, but a platform directory is loaded dynamically and
 * a contributor writing one may not be compiling it. Naming the missing member
 * turns a confusing crash later into a precise complaint now.
 * @param value - what the platform returned.
 * @param platform - its name, for the message.
 * @returns the same value, once it is known to be usable.
 */
function assertBackend(value, platform) {
    const backend = value;
    const missing = ['openVoice', 'openKeys', 'access', 'list', 'choose'].filter(name => typeof backend?.[name] !== 'function');
    if (missing.length > 0) {
        throw new Error(`the ${platform} backend is missing ${missing.join(', ')}`);
    }
    return backend;
}
/**
 * The access state for a platform with no backend.
 * @param platform - the running platform.
 * @returns what the settings page should say.
 */
export function accessFor(platform) {
    return unsupported(platform);
}
