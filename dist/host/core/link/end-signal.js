/**
 * A one-shot end signal.
 *
 * Every transport has to answer one question — has this stream finished? — and
 * four of them used to build the answer by hand: a `let fire` assigned inside a
 * Promise constructor, then called from several paths. The pattern is small but
 * it was repeated often enough that one copy quietly stopped firing on close.
 *
 * One implementation, one place to get it right.
 */
/**
 * Build an end signal.
 * @returns the signal.
 */
export function createEndSignal() {
    let fire = () => { };
    const ended = new Promise(resolve => {
        fire = resolve;
    });
    let done = false;
    return {
        ended,
        end() {
            if (done)
                return;
            done = true;
            fire();
        },
    };
}
