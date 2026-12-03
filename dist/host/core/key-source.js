/**
 * Turning the remote's raw reports into the events a page can act on.
 *
 * The hardware sends level snapshots, not events: a report says which keys are
 * down now, and the release of the last key is a report of zeroes. Everything
 * here exists to turn that into the edges the mapping table needs, and to fold
 * repeated snapshots so a held key does not fire on every notification.
 *
 * Deliberately transport-free and DOM-free: a platform backend feeds bytes, and
 * what to do with an edge is decided elsewhere, so this can be tested without a
 * device or a browser. Nothing here knows which OS produced the report.
 */
import { edgesOf, keysOf } from "../devices/g9n9n.js";
/**
 * Fold report snapshots into edges.
 *
 * State lives here rather than in the caller so a reconnect that starts from a
 * clean slate cannot fire a release for every key the user was holding.
 */
export class KeySource {
    held = new Set();
    /**
     * Feed one report.
     * @param data - the report body, with or without a report id.
     * @returns the edges this report produced, releases first.
     */
    accept(data) {
        const next = keysOf(data);
        const edges = edgesOf(this.held, next);
        this.held = next;
        return edges.map(edge => ({ kind: 'key', key: edge.key, edge: edge.kind }));
    }
    /** @returns the keys currently held, as far as this source knows. */
    get heldKeys() {
        return this.held;
    }
    /**
     * Forget what is held, without reporting releases.
     *
     * Used when the link drops: the keys were not released by the user, and
     * inventing a release would fire an action they never asked for.
     */
    reset() {
        this.held = new Set();
    }
}
