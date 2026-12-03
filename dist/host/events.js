/**
 * Fan one host event out to every open page.
 *
 * Subscribers are held in a set so a page that closed mid-write cannot break
 * the loop for the others, which is the failure mode of writing straight to
 * response objects.
 */
export class EventHub {
    subscribers = new Set();
    /**
     * Add a page.
     * @param subscriber - where its events go.
     * @returns the removal function.
     */
    subscribe(subscriber) {
        this.subscribers.add(subscriber);
        return () => { this.subscribers.delete(subscriber); };
    }
    /**
     * Send one event to every page.
     *
     * A subscriber that throws is dropped rather than allowed to stop the rest: a
     * page whose stream has closed is expected, not exceptional.
     * @param event - what the host learned.
     */
    publish(event) {
        for (const subscriber of this.subscribers) {
            try {
                subscriber(event);
            }
            catch {
                this.subscribers.delete(subscriber);
            }
        }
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
