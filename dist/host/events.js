/**
 * Fan host events out to the open pages.
 *
 * Subscribers are held in a map so a page that closed mid-write cannot break
 * the loop for the others, which is the failure mode of writing straight to
 * response objects. The value is the page's id, or null for a subscriber that
 * only wants the broadcast — which keeps the single-argument subscription the
 * tests and any older caller use working unchanged.
 */
export class EventHub {
    subscribers = new Map();
    /**
     * Add a page.
     * @param subscriber - where its events go.
     * @param page - the page's id, when it can be addressed on its own.
     * @returns the removal function.
     */
    subscribe(subscriber, page = null) {
        this.subscribers.set(subscriber, page);
        return () => {
            this.subscribers.delete(subscriber);
        };
    }
    /**
     * Send one event to every page.
     *
     * A subscriber that throws is dropped rather than allowed to stop the rest: a
     * page whose stream has closed is expected, not exceptional. The list is
     * iterated as a copy because dropping a subscriber during the loop would
     * otherwise skip the one after it.
     * @param event - what the host learned.
     */
    publish(event) {
        for (const subscriber of [...this.subscribers.keys()]) {
            try {
                subscriber(event);
            }
            catch {
                this.subscribers.delete(subscriber);
            }
        }
    }
    /**
     * Send one event to one page.
     *
     * `false` is the answer the caller acts on: it means this page is not here —
     * never connected, or its stream has already ended — so the event has to go
     * somewhere else or wait in the text bucket.
     * @param page - the page to address.
     * @param event - what the host learned.
     * @returns whether the page took it.
     */
    publishTo(page, event) {
        for (const [subscriber, own] of [...this.subscribers]) {
            if (own !== page)
                continue;
            try {
                subscriber(event);
                return true;
            }
            catch {
                // A page whose write failed is gone; keeping it would make every later
                // attempt look delivered.
                this.subscribers.delete(subscriber);
                return false;
            }
        }
        return false;
    }
    /**
     * The page ids that are connected right now, in connection order.
     * @returns the ids; subscribers without one are omitted.
     */
    pages() {
        return [...this.subscribers.values()].filter((page) => page !== null);
    }
    /** How many pages are listening. */
    get size() {
        return this.subscribers.size;
    }
}
/**
 * Wrap one event as a server-sent message.
 * @param event - what the host learned.
 * @returns the text to write, terminator included.
 */
export function sseMessage(event) {
    return `data: ${JSON.stringify(event)}\n\n`;
}
