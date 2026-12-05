import { customEventMap } from "../global.js";
import { getContexters, safeEval } from "../utils.js";

/* ============================================================
 * KEY ALIASES
 * Maps DSL tokens to KeyboardEvent.key values.
 * Arrays mean "any of these keys".
 * ============================================================ */
const KEY_ALIASES = {
    enter: 'Enter',
    tab: 'Tab',
    delete: ['Backspace', 'Delete'],
    backspace: 'Backspace',
    esc: 'Escape',
    escape: 'Escape',
    space: ' ',
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    home: 'Home',
    end: 'End',
    pageup: 'PageUp',
    pagedown: 'PageDown',
    insert: 'Insert',
    capslock: 'CapsLock',
    f1: 'F1', f2: 'F2', f3: 'F3', f4: 'F4',
    f5: 'F5', f6: 'F6', f7: 'F7', f8: 'F8',
    f9: 'F9', f10: 'F10', f11: 'F11', f12: 'F12',
};

const SYSTEM_MODIFIERS = new Set(['ctrl', 'alt', 'shift', 'meta']);

/* ============================================================
 * SHARED MODIFIER CHECKS
 * ============================================================ */

/**
 * Checks mouse-button, system-key, wheel-direction and "exact" modifiers.
 * NOTE: `left`/`middle`/`right` are only treated as MOUSE buttons here.
 *       `key.left` etc. are handled by checkKeyModifiers via KEY_ALIASES.
 */
const checkCommonModifiers = (e, modifiers, eventType) => {
    const isKeyEvent = eventType.startsWith('key');

    // Mouse buttons (only meaningful for events that carry `button`)
    if ('button' in e) {
        // Only treat left/middle/right as buttons when this isn't a key event
        // whose token happens to collide (e.g. key.left).
        if (!isKeyEvent) {
            if (modifiers.has('left') && e.button !== 0) return false;
            if (modifiers.has('middle') && e.button !== 1) return false;
            if (modifiers.has('right') && e.button !== 2) return false;
        }
    }

    // System keys
    if (modifiers.has('ctrl') && !e.ctrlKey) return false;
    if (modifiers.has('alt') && !e.altKey) return false;
    if (modifiers.has('shift') && !e.shiftKey) return false;
    if (modifiers.has('meta') && !e.metaKey) return false;

    // Exact modifier: no *other* system modifier may be pressed
    if (modifiers.has('exact')) {
        if (e.ctrlKey && !modifiers.has('ctrl')) return false;
        if (e.altKey && !modifiers.has('alt')) return false;
        if (e.shiftKey && !modifiers.has('shift')) return false;
        if (e.metaKey && !modifiers.has('meta')) return false;
    }

    // Wheel direction
    if (modifiers.has('wheel-up') && !(e.deltaY < 0)) return false;
    if (modifiers.has('wheel-down') && !(e.deltaY > 0)) return false;
    if (modifiers.has('wheel-left') && !(e.deltaX < 0)) return false;
    if (modifiers.has('wheel-right') && !(e.deltaX > 0)) return false;

    return true;
};

/**
 * Checks the "which key was pressed" part of key events.
 * Only system modifiers (ctrl/alt/shift/meta) and the single key token
 * are consumed; unknown tokens make the handler fail closed (return false)
 * so typos don't silently match everything.
 */
const checkKeyModifiers = (e, modifiers, eventType) => {
    if (!eventType.startsWith('key')) return true;

    // Ignore meta-modifiers for key-token detection
    const ignore = new Set([
        'exact', 'self', 'not-self', 'prevent', 'stop', 'capture',
        'once', 'passive', 'debounce', 'throttle', 'window', 'out',
        'dirty', 'pristine', 'valid', 'invalid',
        'wheel-up', 'wheel-down', 'wheel-left', 'wheel-right',
    ]);

    let targetKey = null;

    for (const mod of modifiers) {
        if (SYSTEM_MODIFIERS.has(mod)) continue;
        if (ignore.has(mod)) continue;
        if (/^\d+$/.test(mod)) continue; // debounce/throttle delay

        if (targetKey !== null) {
            // Two key tokens → ambiguous, fail closed
            return false;
        }

        if (KEY_ALIASES[mod] || mod.length === 1) {
            targetKey = mod;
        } else {
            // Unknown token that is neither a system modifier nor a known key.
            // Fail closed so `key.foo` doesn't match every keypress.
            return false;
        }
    }

    if (targetKey === null) return true; // no specific key required

    const expected = KEY_ALIASES[targetKey] ??
        (targetKey.length === 1 ? targetKey : null);

    if (expected === null) return false; // unreachable, but safe

    if (Array.isArray(expected)) {
        return expected.includes(e.key);
    }
    if (expected.length === 1) {
        // Single character: compare case-insensitively and fall back to code
        return e.key.toLowerCase() === expected.toLowerCase() ||
               e.code === `Key${expected.toUpperCase()}` ||
               e.code === `Digit${expected}`;
    }
    return e.key === expected;
};

/* ============================================================
 * EXECUTION WRAPPER (debounce / throttle / immediate)
 * ============================================================ */
const processEventExecution = (el, attrName, modifiers, callback) => {
    if (!el._eventTimers) el._eventTimers = {};

    const delayToken = [...modifiers].find((m) => /^\d+$/.test(m));
    const delay = delayToken !== undefined ? parseInt(delayToken, 10) : 300;

    if (modifiers.has('debounce')) {
        const key = `${attrName}_debounce`;
        clearTimeout(el._eventTimers[key]);
        el._eventTimers[key] = setTimeout(callback, delay);
        return;
    }

    if (modifiers.has('throttle')) {
        const key = `${attrName}_throttle_last`;
        const now = Date.now();
        const last = el._eventTimers[key];
        if (last === undefined || now - last >= delay) {
            el._eventTimers[key] = now;
            callback();
        }
        return;
    }

    callback();
};

/* ============================================================
 * UNIFIED "SHOULD RUN" CHECK
 * Used by both native handlers and custom-event wrappers.
 * ============================================================ */
const shouldRun = (e, modifiers, eventType, el) => {
    if (!checkCommonModifiers(e, modifiers, eventType)) return false;
    if (!checkKeyModifiers(e, modifiers, eventType)) return false;

    // Target modifiers
    if (modifiers.has('self') && e.target !== el) return false;
    if (modifiers.has('not-self') && e.target === el) return false;

    // Form modifiers — only when the target looks like a form control
    const t = e.target;
    if (t && 'value' in t) {
        if (modifiers.has('dirty') && !t.value) return false;
        if (modifiers.has('pristine') && t.value) return false;
        if (modifiers.has('valid') && !t.checkValidity?.()) return false;
        if (modifiers.has('invalid') && t.checkValidity?.()) return false;
    } else {
        // These modifiers are meaningless without a form control target;
        // fail closed so they don't accidentally match.
        if (modifiers.has('dirty') || modifiers.has('pristine') ||
            modifiers.has('valid') || modifiers.has('invalid')) {
            return false;
        }
    }

    return true;
};

/* ============================================================
 * PUBLIC DIRECTIVE
 * ============================================================ */
export const event = (el, attr, context, graph) => {
    // 'on-click.prevent' → 'click.prevent'
    const directive = attr.name.substring(3);
    const parts = directive.split('.');
    const eventType = parts[0];
    const modifiers = new Set(parts.slice(1));

    // Compile the handler once, against a context that exposes `el`.
    // At call time we rebind `e` to the real event via getContexters.
    let caller;
    try {
        caller = safeEval(attr.value, { ...context, e: el, el });
    } catch (err) {
        el.removeAttribute(attr.name);
        console.error(`[pawa] failed to compile "${attr.name}":`, err);
        return;
    }

    el.removeAttribute(attr.name);

    const executeEvent = (e) => {
        try {
            const { values } = getContexters({ ...context, e, el });
            caller(...values);
        } catch (err) {
            if (globalThis.__pawaDev?.setError) {
                globalThis.__pawaDev.setError({
                    el,
                    msg: err?.message ?? String(err),
                    stack: err?.stack,
                    directives: 'on-event',
                });
            } else {
                console.error(`[pawa] error in "${attr.name}":`, err);
            }
        }
    };

    const runHandler = (e) => {
        if (!shouldRun(e, modifiers, eventType, el)) return;

        // Guard against passive+prevent (browser would throw)
        if (modifiers.has('prevent')) {
            if (modifiers.has('passive')) {
                console.warn(
                    `[pawa] "${attr.name}": .prevent cannot be used with .passive; ` +
                    `preventDefault will be ignored by the browser.`
                );
            }
            e.preventDefault?.();
        }
        if (modifiers.has('stop')) e.stopPropagation?.();

        processEventExecution(el, attr.name, modifiers, () => executeEvent(e));
    };

    const options = {
        capture: modifiers.has('capture'),
        once: modifiers.has('once'),
        passive: modifiers.has('passive'),
    };

    /* ---------- Resolve target element ---------- */
    let target = el;
    if (modifiers.has('window')) target = window;
    else if (modifiers.has('out')) target = document;

    /* ---------- Custom events ---------- */
    if (customEventMap.has(eventType)) {
        const custom = customEventMap.get(eventType);
        const cleanup = custom(el, modifiers, options, runHandler);
        // Allow the custom handler to return a cleanup function
        if (typeof cleanup === 'function') {
            graph.unMount.push(cleanup);
        } else if (target?.removeEventListener) {
            // Best-effort: custom handlers usually register on `el`
            graph.unMount.push(() => {
                try {
                    target.removeEventListener(eventType, runHandler, options);
                } catch { /* noop */ }
            });
        }
        return;
    }

    /* ---------- Native events ---------- */
    target.addEventListener(eventType, runHandler, options);
    graph.unMount.push(() => {
        target.removeEventListener(eventType, runHandler, options);
    });
};