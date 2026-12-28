window.__ModuleLoader__.load({
  id: "dsh-g9n9n-remote",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
    const G9N9N_REMOTE_CSS = ".UOoSYW_trigger {\n  flex: none;\n  width: 28px;\n  padding: 0;\n}\n\n.UOoSYW_triggerAnchor {\n  flex: none;\n  display: inline-flex;\n}\n\n.UOoSYW_captureRow {\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  min-width: 0;\n  min-height: 34px;\n  display: flex;\n}\n\n.UOoSYW_roundButton {\n  corner-shape: round;\n  background: var(--dsw-specific-selector);\n  border-radius: 50%;\n  flex: none;\n  width: 32px;\n  height: 32px;\n  padding: 0;\n}\n\n@media (hover: hover) {\n  .UOoSYW_roundButton:hover:not(:disabled) {\n    background: var(--dsw-alias-interactive-bg-hover-solid);\n  }\n}\n\n.UOoSYW_waveform {\n  width: 0;\n  min-width: 24px;\n  height: 24px;\n  color: var(--dsw-alias-label-secondary);\n  flex: 1;\n  display: block;\n}\n\n.UOoSYW_activityMessage {\n  min-width: 0;\n  color: var(--dsw-alias-label-secondary);\n  white-space: nowrap;\n  text-overflow: ellipsis;\n  flex: 1;\n  align-items: center;\n  gap: 8px;\n  font-size: 12px;\n  display: flex;\n  overflow: hidden;\n}\n\n.UOoSYW_inlineAction {\n  flex: none;\n}\n\n.UOoSYW_preparation {\n  border: .5px solid var(--dsw-alias-border-l1);\n  border-radius: 10px;\n  flex-direction: column;\n  gap: 10px;\n  margin: 12px 0;\n  padding: 14px;\n  font-size: 13px;\n  display: flex;\n}\n\n.UOoSYW_preparation p {\n  margin: 0;\n}\n\n.UOoSYW_preparationActions {\n  gap: 8px;\n  display: flex;\n}\n\n.UOoSYW_preparationActions:empty {\n  display: none;\n}\n\n.UOoSYW_preparationError {\n  color: var(--dsw-alias-state-error-primary);\n  overflow-wrap: anywhere;\n  font-size: 12px;\n}\n\n.UOoSYW_downloadFailure {\n  overflow-wrap: anywhere;\n  gap: 6px;\n  display: grid;\n}\n\n.UOoSYW_summaryRow {\n  flex-wrap: wrap;\n  gap: 4px;\n  height: auto;\n  min-height: 28px;\n}\n\n.UOoSYW_summaryTitle {\n  flex: 1;\n  min-width: 0;\n}\n\n.UOoSYW_metric {\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n}\n\n.UOoSYW_selectionHint {\n  color: var(--dsw-alias-label-secondary);\n  flex-wrap: wrap;\n  gap: 4px 8px;\n  margin: 0;\n  font-size: 12px;\n  display: flex;\n}\n\n.UOoSYW_billing {\n  color: var(--dsw-alias-label-tertiary);\n  gap: 4px;\n  font-size: 12px;\n  display: grid;\n}\n\n.UOoSYW_link {\n  color: var(--dsw-alias-link);\n  justify-self: start;\n  text-decoration: none;\n}\n\n@media (hover: hover) {\n  .UOoSYW_link:hover {\n    text-decoration: underline;\n  }\n}\n\n.UOoSYW_progress {\n  width: 100%;\n  height: 6px;\n  accent-color: var(--dsw-alias-state-business-primary);\n}\n\n.UOoSYW_steps {\n  flex-direction: column;\n  gap: 14px;\n  margin: 0;\n  padding: 16px 0 2px;\n  list-style: none;\n  display: flex;\n}\n\n.UOoSYW_steps li {\n  align-items: flex-start;\n  gap: 10px;\n  line-height: 18px;\n  display: flex;\n}\n\n.UOoSYW_steps li > :first-child {\n  margin-top: 1px;\n}\n\n.UOoSYW_steps li[data-step-state=\"pending\"] {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.UOoSYW_stepBody {\n  flex: 1;\n  min-width: 0;\n}\n\n.UOoSYW_stepProgress {\n  flex-direction: column;\n  gap: 6px;\n  margin-top: 6px;\n  display: flex;\n}\n\n.UOoSYW_stepProgress small {\n  color: var(--dsw-alias-label-tertiary);\n  overflow-wrap: anywhere;\n  font-size: 11px;\n}\n\n.UOoSYW_preferences {\n  gap: 12px;\n  margin: 18px 0;\n  font-size: 13px;\n  display: grid;\n}\n\n.UOoSYW_deviceRow, .UOoSYW_preferences label, .UOoSYW_sourceChoice label {\n  grid-template-columns: 100px minmax(120px, 280px);\n  align-items: center;\n  gap: 12px;\n  display: grid;\n}\n\n.UOoSYW_preferences select, .UOoSYW_sourceChoice select {\n  border: .5px solid var(--dsw-alias-border-l1);\n  color: inherit;\n  font: inherit;\n  background: none;\n  border-radius: 6px;\n  padding: 6px 10px;\n}\n\n.UOoSYW_preferences select:disabled {\n  opacity: .5;\n  cursor: default;\n}\n\n.UOoSYW_sourceChoice {\n  gap: 6px;\n  display: grid;\n}\n\n.UOoSYW_preferences p {\n  margin: 0;\n}\n\n.UOoSYW_settingsCard {\n  border: .5px solid var(--dsw-alias-border-l1);\n  border-radius: 10px;\n  padding: 16px;\n  list-style: none;\n}\n\n.UOoSYW_settingsCard > p {\n  color: var(--dsw-alias-label-secondary);\n  margin: 8px 0 0;\n  font-size: 13px;\n}\n\n.UOoSYW_setupEstimate {\n  background: var(--dsw-alias-interactive-bg-hover);\n  color: var(--dsw-alias-label-secondary);\n  border-radius: 8px;\n  gap: 10px;\n  padding: 12px;\n  line-height: 1.6;\n  display: grid;\n}\n\n.UOoSYW_setupEstimate dl {\n  gap: 6px;\n  margin: 0;\n  display: grid;\n}\n\n.UOoSYW_setupEstimate dl > div {\n  grid-template-columns: 72px minmax(0, 1fr);\n  gap: 10px;\n  display: grid;\n}\n\n.UOoSYW_setupEstimate dt {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.UOoSYW_setupEstimate dd {\n  margin: 0;\n}\n\n.UOoSYW_setupEstimate small {\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n}\n\n.UOoSYW_deviceField {\n  min-width: 0;\n  display: block;\n  position: relative;\n}\n\n.UOoSYW_deviceField select {\n  width: 100%;\n}\n\n.UOoSYW_deviceField select.UOoSYW_deviceSelectMeter {\n  padding-right: 72px;\n}\n\n.UOoSYW_deviceMeter {\n  pointer-events: none;\n  display: inline-flex;\n  position: absolute;\n  top: 50%;\n  right: 24px;\n  transform: translateY(-50%);\n}\n\n.UOoSYW_deviceError {\n  min-width: 0;\n  color: var(--dsw-alias-state-error-primary);\n  overflow-wrap: anywhere;\n  grid-column: 2;\n  font-size: 12px;\n}\n\n.UOoSYW_inputLevel {\n  flex: none;\n  align-items: center;\n  gap: 3px;\n  display: inline-flex;\n}\n\n.UOoSYW_inputLevel > span {\n  background: var(--dsw-alias-border-l1);\n  border-radius: 1px;\n  width: 3px;\n  height: 12px;\n}\n\n.UOoSYW_inputLevel > span[data-active=\"true\"] {\n  background: var(--dsw-alias-state-success-primary);\n}\n\n@media (width <= 480px) {\n  .UOoSYW_deviceRow, .UOoSYW_preferences label, .UOoSYW_sourceChoice label {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 6px;\n  }\n\n  .UOoSYW_deviceError {\n    grid-column: 1;\n  }\n}\n";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let react = require("react");
let _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
let react_dom = require("react-dom");
let react_jsx_runtime = require("react/jsx-runtime");
let _deepseek_ai_dsh_client_ui_primitives_client = require("@deepseek-ai/dsh-client-ui-primitives/client");
let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
//#region \0g9n9n-remote:build
var _g9n9n_remote_build_default = {
	"official": "0.4.0-rc.1",
	"officialHash": "9a79ef952614bf8381d44e6c9b6df120c5629a8b8770b6e235f18d8fb6a7274c",
	"builtAt": "2026-12-27T05:03:41.220Z",
	"engines": null,
	"plugin": "0.4.0-rc.1.0.1",
	"basis": {
		"version": "0.4.0-rc.1",
		"commit": "a27af8b272"
	},
	"srcHash": "2d066c15028d4200"
};
//#endregion
//#region src/input/controls.ts
/** The official microphone occupies this slot inside the composer card. */
const COMPOSER_CONTAINER = "[data-composer-card] [data-slot=\"conversation.input.activity\"]";
/** Our floating instance marks its portal root. */
const FLOATING_ROOT = "[data-g9n9n-remote-root]";
/** Both instances render the capture row with this phase attribute. */
const ACTIVITY = "[data-voice-activity]";
/**
* Read the phase of one microphone container.
* @param container - slot anchor or portal root.
* @returns the press-relevant state.
*/
function stateOf(container) {
	if (container === null) return "none";
	const row = container.querySelector(ACTIVITY);
	if (row === null) return container.querySelector("button") === null ? "none" : "idle";
	const phase = row.getAttribute("data-voice-activity");
	if (phase === "recording") return "recording";
	if (phase === "feedback") return "feedback";
	return "busy";
}
/**
* Detect a capture already running somewhere other than `container`.
* @param container - the container a press would act on, or null when it does not exist yet.
* @returns whether another entry holds the microphone.
*/
function hasForeignRecording(container) {
	for (const row of document.querySelectorAll("[data-voice-activity=\"recording\"]")) if (container === null || !container.contains(row)) return true;
	return false;
}
/**
* Build a control over one container.
* @param find - locates the current container.
* @returns the press contract.
*/
function controlOver(find) {
	const state = () => stateOf(find());
	const canPress = () => {
		const container = find();
		const phase = stateOf(container);
		if (container === null || phase === "none" || phase === "busy") return false;
		if (phase === "feedback") return true;
		return phase === "recording" || !hasForeignRecording(container);
	};
	return {
		state,
		canPress,
		press: () => {
			if (!canPress()) return false;
			const container = find();
			if (container === null) return false;
			const buttons = (container.querySelector(ACTIVITY) ?? container).querySelectorAll("button");
			if (buttons.length === 0) return false;
			const phase = stateOf(container);
			(phase === "recording" || phase === "feedback" ? buttons[buttons.length - 1] : buttons[0]).click();
			return true;
		}
	};
}
/** The microphone inside the conversation composer. */
const composerControl = controlOver(() => document.querySelector(COMPOSER_CONTAINER));
/** The microphone this plugin floats next to the focused field. */
const floatingControl = controlOver(() => document.querySelector(FLOATING_ROOT));
/**
* Read the floating control's own phase.
* @returns `none` while it is not rendered, otherwise its row phase.
*/
function floatingPhase() {
	return stateOf(document.querySelector(FLOATING_ROOT));
}
//#endregion
//#region src/core/stale.ts
let verdict = null;
let blocked = false;
/**
* Store the current verdict.
* @param next - the verdict to publish.
*/
function setVerdict(next) {
	verdict = next;
}
/** @returns the current verdict, or null before the configuration arrives. */
function verdictOf() {
	return verdict;
}
/**
* Record that the control failed to render, which means the copy is not merely
* newer or older but incompatible.
*/
function markBlocked() {
	blocked = true;
}
/** @returns whether the control had to be taken down. */
function isBlocked() {
	return blocked;
}
//#endregion
//#region src/core/diagnostics.ts
/**
* The single writer of `window.__g9n9nRemote`.
*
* Every module that wants to leave a trace goes through here: one shape, one
* retention bound, one place to look when a build misbehaves in the field.
* Diagnostics never affect behaviour — a failed publish is swallowed on purpose.
*/
const MAX_EVENTS = 50;
let facts = {};
let events$1 = [];
/** Publish the current snapshot, ignoring a window that cannot hold it. */
function publish() {
	try {
		window.__g9n9nRemote = withStale({
			...facts,
			events: [...events$1]
		});
	} catch {}
}
/**
* Replace the published surface.
* @param initial - build metadata and any facts known at start-up.
*/
function installDiagnostics(initial) {
	facts = { ...initial };
	events$1 = [];
	publish();
}
/**
* Record a handled failure and report it once on the console.
* @param kind - short tag naming the failing step.
* @param error - the thrown value.
*/
function report(kind, error) {
	const message = error instanceof Error ? error.message : String(error);
	events$1.push({
		kind,
		message,
		at: (/* @__PURE__ */ new Date()).toISOString()
	});
	if (events$1.length > MAX_EVENTS) events$1.shift();
	publish();
	console.warn(`[g9n9n-remote] ${kind}: ${message}`);
}
/**
* Attach one fact to the published surface.
* @param patch - fields to merge.
*/
function note(patch) {
	facts = {
		...facts,
		...patch
	};
	publish();
}
/**
* Attach the official-code verdict to the published surface.
* @param value - current snapshot facts.
* @returns the facts plus the stale state.
*/
function withStale(value) {
	return {
		...value,
		stale: verdictOf()
	};
}
//#endregion
//#region src/input/selectors.ts
/**
* The DOM markers this plugin keys on.
*
* One definition each: the official `Modal` writes `data-shortcut-modal`, the
* question card writes `data-question-key`, and the opt-in marker is ours. A
* copy of any of these literals elsewhere is a bug waiting for a rename.
*/
const SELECTORS = {
	/** The composer card; it owns its own microphone and is never ours. */
	composer: "[data-composer-card]",
	/** The composer's editable root; the composer's own Enter handler lives on it. */
	composerInput: "[data-composer-card] [data-composer-input]",
	questionCard: "[data-question-key]",
	dialog: "[role=\"dialog\"][aria-modal=\"true\"]",
	shortcuts: "[data-shortcut-modal=\"shortcuts\"]",
	settings: "[data-shortcut-modal=\"settings\"]",
	platform: "[data-shortcut-modal=\"platform\"]",
	marker: "[data-voice-input]"
};
//#endregion
//#region src/core/config.ts
/** Configuration used when the file is missing, unreadable, or invalid. */
const DEFAULT_CONFIG = {
	allow: [],
	disable: [],
	triggers: [],
	submit: [],
	settingsPage: true,
	micMode: "remote",
	revision: "",
	profile: ""
};
/** Where the host half publishes the profile's configuration. */
const CONFIG_URL = "/g9n9n-remote/config.json";
const TARGETS = new Set([
	"question-card",
	"dialog",
	"shortcuts"
]);
let current = DEFAULT_CONFIG;
/** @returns the configuration in force right now. */
function currentConfig() {
	return current;
}
/** Replace the configuration in force (loader and tests). */
function setConfig(next) {
	current = next;
}
/**
* Parse an unknown payload into a configuration, dropping anything off-schema.
* @param raw - parsed JSON body.
* @returns a configuration that is always safe to use.
*/
function normalizeConfig(raw) {
	if (typeof raw !== "object" || raw === null) return DEFAULT_CONFIG;
	return {
		allow: Array.isArray(raw.allow) ? raw.allow.filter((entry) => typeof entry === "string" && entry.trim() !== "") : [],
		disable: Array.isArray(raw.disable) ? raw.disable.filter((entry) => typeof entry === "string" && TARGETS.has(entry)) : [],
		triggers: stringList(raw.triggers),
		submit: stringList(raw.submit),
		settingsPage: raw.settingsPage !== false,
		micMode: raw.micMode === "system" ? "system" : "remote",
		revision: typeof raw.revision === "string" ? raw.revision : "",
		profile: typeof raw.profile === "string" ? raw.profile : ""
	};
}
/**
* Keep the string entries of one list field.
* @param value - raw field value.
* @returns the usable expressions.
*/
function stringList(value) {
	return Array.isArray(value) ? value.filter((entry) => typeof entry === "string" && entry.trim() !== "") : [];
}
/**
* Load the profile configuration once.
*
* A transport or parse failure rejects, so the caller can report it; the
* configuration in force is left untouched, which means a broken host can never
* widen what the plugin attaches to.
* @param fetchImpl - fetch implementation, injectable for tests.
* @returns the configuration now in force.
* @throws when the route is unreachable or the body is not JSON.
*/
async function loadConfig(fetchImpl = fetch) {
	const response = await fetchImpl(CONFIG_URL, { credentials: "same-origin" });
	if (!response.ok) throw new Error(`configuration route answered ${response.status}`);
	setConfig(normalizeConfig(await response.json()));
	return current;
}
//#endregion
//#region src/input/policy.ts
/**
* Whether a selector matches the element or one of its ancestors.
* @param element - candidate editable.
* @param selector - user-supplied selector.
* @returns whether it matches; an invalid selector matches nothing.
*/
function matchesScope(element, selector) {
	try {
		return element.closest(selector) !== null;
	} catch {
		return false;
	}
}
/**
* Decide whether the control may appear for one surface.
* @param element - the editable in question.
* @param kind - surface family resolved by `surfaces.ts`.
* @param config - configuration in force.
* @returns whether the surface is visible to the plugin.
*/
function isSurfaceVisible(element, kind, config) {
	if (element.closest(SELECTORS.settings) !== null || element.closest(SELECTORS.platform) !== null) return false;
	if (kind === "shortcuts") return !config.disable.includes("shortcuts");
	if (kind === "dialog" && document.querySelector(SELECTORS.settings) !== null) return false;
	if (kind === "question-card") return !config.disable.includes("question-card");
	if (kind === "dialog") return !config.disable.includes("dialog");
	if (element.closest(SELECTORS.marker) !== null) return true;
	return config.allow.some((selector) => matchesScope(element, selector));
}
//#endregion
//#region src/input/targets.ts
/** Input types that hold free text; numbers, dates, files and passwords are excluded on purpose. */
const TEXT_INPUTS = new Set([
	"text",
	"search",
	"url",
	"tel",
	"email"
]);
/** The composer owns its own microphone, so nothing inside it is ours. */
/**
* Ignore controls that are present but unusable: hidden inputs, zero-size
* terminal and editor textareas, and anything the composer owns.
* @param element - candidate control.
* @returns whether the control can receive dictated text.
*/
function usable(element) {
	const rect = element.getBoundingClientRect();
	return rect.width >= 60 && rect.height >= 16 && element.getClientRects().length > 0;
}
/**
* Classify the element that just received focus.
* @param node - focus target, possibly a descendant of an editor.
* @returns the editable to dictate into, or null when this element is not ours.
*/
function classify(node) {
	if (!(node instanceof HTMLElement)) return null;
	if (node.closest(SELECTORS.composer)) return null;
	if (node instanceof HTMLInputElement) {
		if (!TEXT_INPUTS.has(node.type) || node.disabled || node.readOnly || !usable(node)) return null;
		return {
			element: node,
			kind: "field"
		};
	}
	if (node instanceof HTMLTextAreaElement) {
		if (node.disabled || node.readOnly || !usable(node)) return null;
		return {
			element: node,
			kind: "field"
		};
	}
	const editor = node.closest("[contenteditable=\"true\"], [contenteditable=\"\"]");
	if (editor instanceof HTMLElement && !editor.closest(SELECTORS.composer) && usable(editor)) return {
		element: editor,
		kind: "editor"
	};
	return null;
}
/**
* Resolve the composer's input as a target.
*
* The composer is excluded from {@link classify} because its microphone is the
* official one and this plugin must not place a second control there. That is a
* rule about where the controller may appear, not about where dictated words
* belong: a transcript from the remote is the user's speech and the composer is
* where the user was typing. Resolving it separately keeps both true.
* @returns the composer's editable, or null when it is not mounted.
*/
function composerField() {
	const element = document.querySelector(SELECTORS.composerInput);
	if (!(element instanceof HTMLElement)) return null;
	return {
		element,
		kind: element.isContentEditable || element.closest("[contenteditable=\"true\"], [contenteditable=\"\"]") !== null ? "editor" : "field"
	};
}
/**
* Write dictated text into a target at its caret.
* @param target - editable captured when recording started.
* @param text - transcript.
* @returns whether the text landed in the target.
*/
function insertText(target, text, caret = null) {
	if (!target.element.isConnected) return false;
	return target.kind === "field" ? insertField(target.element, text, caret) : insertEditor(target.element, text, caret);
}
/**
* Write a text control's value through its own setter.
*
* Assigning `.value` bypasses React's value tracker, so the component would
* keep showing the old text; the prototype setter plus one bubbling `input`
* event is what keeps the DOM and the component's own state in step. Shared by
* the transcript insert and the delete key, so the two cannot write the DOM
* differently.
* @param element - input or textarea.
* @param next - the value to write.
* @returns whether the control accepted the write.
*/
function writeFieldValue(element, next) {
	const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
	const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
	if (setter === void 0) return false;
	setter.call(element, next);
	return true;
}
/**
* Tell a text control that its value changed, the way its framework listens.
* @param element - input or textarea.
*/
function notifyFieldValue(element) {
	element.dispatchEvent(new Event("input", { bubbles: true }));
}
/**
* React controls read their value back from the DOM on the native `input`
* event, so the prototype setter (which bypasses React's value tracker) plus
* one bubbling event is the path that keeps the component's own state in sync.
* @param element - input or textarea.
* @param text - transcript.
* @returns true after the event is dispatched.
*/
function insertField(element, text, caret = null) {
	const current = element.value;
	const captured = caret !== null && caret.kind === "field" ? caret : null;
	const start = captured === null ? element.selectionStart : captured.start;
	const end = captured === null ? element.selectionEnd : captured.end;
	const hasCaret = typeof start === "number" && typeof end === "number";
	const at = hasCaret ? Math.max(0, Math.min(hasCaret && start !== end ? end : start, current.length)) : current.length;
	const before = current.slice(0, at);
	const after = current.slice(at);
	const lead = before.length > 0 && !/\s$/u.test(before) ? " " : "";
	const trail = after.length > 0 && !/^\s/u.test(after) ? " " : "";
	const inserted = lead + text + trail;
	if (!writeFieldValue(element, before + inserted + after)) return false;
	element.focus({ preventScroll: true });
	const afterCaret = before.length + inserted.length;
	try {
		element.setSelectionRange(afterCaret, afterCaret);
	} catch {}
	notifyFieldValue(element);
	return true;
}
/**
* Rich editors (Lexical among them) commit a `beforeinput` insertion in a
* microtask, so a synchronous "unchanged" reading proves nothing: insert once,
* and only a still-unchanged editor after three macrotasks gets one plain DOM
* insert, which must not dispatch `input` or the text lands twice.
* @param element - contenteditable host.
* @param text - transcript.
* @returns true after the first insertion attempt.
*/
function insertEditor(element, text, caret = null) {
	if (document.activeElement !== element) element.focus({ preventScroll: true });
	restoreEditorCaret(element, caret);
	const selection = document.getSelection();
	const inside = selection !== null && selection.rangeCount > 0 && element.contains(selection.getRangeAt(0).endContainer);
	if (selection !== null && !inside) {
		const range = document.createRange();
		range.selectNodeContents(element);
		range.collapse(false);
		selection.removeAllRanges();
		selection.addRange(range);
	}
	const before = readEditor(element);
	let executed = false;
	try {
		executed = document.execCommand("insertText", false, text);
	} catch {
		executed = false;
	}
	if (!executed) {
		appendPlain(element, text);
		return true;
	}
	setTimeout(() => setTimeout(() => setTimeout(() => {
		if (element.isConnected && readEditor(element) === before) appendPlain(element, text);
	}, 0), 0), 0);
	return true;
}
/**
* Put a caret captured at recording start back into an editor.
*
* A selection is collapsed to its end first, for the same reason the field path
* does: appending never deletes what the user wrote.
* @param element - the editor root.
* @param caret - the snapshot, when one was captured.
*/
function restoreEditorCaret(element, caret) {
	if (caret === null || caret.kind !== "editor") return;
	if (typeof document.getSelection !== "function" || typeof document.createRange !== "function") return;
	const selection = document.getSelection();
	if (selection === null) return;
	if (!element.contains(caret.startContainer) || !element.contains(caret.endContainer)) return;
	try {
		const range = document.createRange();
		range.setStart(caret.startContainer, caret.startOffset);
		range.setEnd(caret.endContainer, caret.endOffset);
		if (range.collapsed === false) range.collapse(false);
		selection.removeAllRanges();
		selection.addRange(range);
	} catch {}
}
/**
* Read editor text without relying on layout.
* @param element - contenteditable host.
* @returns its current text.
*/
function readEditor(element) {
	return element.innerText ?? element.textContent ?? "";
}
/**
* Insert at the caret without touching the editor's event pipeline.
* @param element - contenteditable host.
* @param text - transcript.
*/
function appendPlain(element, text) {
	const selection = document.getSelection();
	const range = document.createRange();
	const current = selection !== null && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
	if (current !== null && element.contains(current.endContainer)) {
		range.setStart(current.endContainer, current.endOffset);
		range.collapse(true);
	} else {
		range.selectNodeContents(element);
		range.collapse(false);
	}
	range.insertNode(document.createTextNode(text));
	const caret = document.createRange();
	caret.selectNodeContents(element);
	caret.collapse(false);
	selection?.removeAllRanges();
	selection?.addRange(caret);
}
//#endregion
//#region src/input/surfaces.ts
/**
* Which surface the current focus belongs to.
*
* A surface is the smallest thing that decides both whether the microphone may
* appear and where it goes: the official composer (never ours), the question
* card, a dialog, the shortcut reference, or a plain field.
*/
/** Hosts worth scanning when nothing has focus; the card, every dialog, the reference. */
const DOCK_HOSTS = `${SELECTORS.questionCard}, ${SELECTORS.dialog}, ${SELECTORS.shortcuts}`;
/**
* Find the first editable inside a host.
* @param host - question card, dialog, or shortcut reference.
* @returns the editable, or null when the host offers none.
*/
function fieldWithin(host) {
	for (const element of host.querySelectorAll("textarea, input, [contenteditable=\"true\"], [contenteditable=\"\"]")) {
		const found = classify(element);
		if (found !== null) return {
			element: found.element,
			kind: found.kind
		};
	}
	return null;
}
/**
* Name the surface an editable belongs to.
* @param element - the editable.
* @param fieldKind - its classification.
* @param focused - whether it holds focus.
* @returns the resolved surface.
*/
function surfaceOf(element, fieldKind, focused) {
	const card = element.closest(SELECTORS.questionCard);
	if (card instanceof HTMLElement) return {
		kind: "question-card",
		focused,
		host: card,
		field: element,
		fieldKind
	};
	const shortcuts = element.closest(SELECTORS.shortcuts);
	if (shortcuts instanceof HTMLElement) return {
		kind: "shortcuts",
		focused,
		host: shortcuts,
		field: element,
		fieldKind
	};
	const dialog = element.closest(SELECTORS.dialog);
	if (dialog instanceof HTMLElement) return {
		kind: "dialog",
		focused,
		host: dialog,
		field: element,
		fieldKind
	};
	return {
		kind: "plain",
		focused,
		host: null,
		field: element,
		fieldKind
	};
}
/**
* Name a host scanned by selector, without asking the field for its ancestry.
* @param host - element matched by `DOCK_HOSTS`.
* @returns its surface kind.
*/
function kindOfHost(host) {
	if (host.matches(SELECTORS.questionCard)) return "question-card";
	if (host.matches(SELECTORS.shortcuts)) return "shortcuts";
	if (host.matches(SELECTORS.dialog)) return "dialog";
	return "plain";
}
/**
* Resolve the surface that owns the control right now.
*
* Focus decides first. Without focus, only a host can carry the control, so the
* highest host with an editable is considered — newest first, because dialogs
* are appended to the body.
* @param config - configuration in force.
* @returns the visible surface, or null when nothing may show the control.
*/
function findSurface(config = currentConfig()) {
	const focused = classify(document.activeElement);
	if (focused !== null) {
		const surface = surfaceOf(focused.element, focused.kind, true);
		return isSurfaceVisible(surface.field, surface.kind, config) ? surface : null;
	}
	const hosts = document.querySelectorAll(DOCK_HOSTS);
	for (let index = hosts.length - 1; index >= 0; index -= 1) {
		const host = hosts[index];
		const field = fieldWithin(host);
		if (field === null) continue;
		const surface = {
			kind: kindOfHost(host),
			focused: false,
			host,
			field: field.element,
			fieldKind: field.kind
		};
		if (isSurfaceVisible(surface.field, surface.kind, config)) return surface;
	}
	return null;
}
//#endregion
//#region src/dsh/activate.ts
/**
* The one activation both triggers share.
*
* A key, a mouse button and the official shortcut must agree on what "toggle
* the microphone" means, so all three plan the same action here: stop whatever
* is capturing, otherwise press whichever control the current focus owns.
*/
/** The composer card owns its own microphone; ancestry decides which one to press. */
/** Frames to wait for the floating control to mount after we move focus. */
const FOCUS_ATTEMPTS = 8;
/**
* Dictate into a field that does not have focus yet: move focus there, wait for
* the floating control to mount, then press it exactly as a click would.
* @param element - editable inside a visible host.
*/
function focusAndPress(element) {
	element.focus({ preventScroll: true });
	let attempts = 0;
	const step = () => {
		if (floatingControl.press()) return;
		if (attempts < FOCUS_ATTEMPTS) {
			attempts += 1;
			requestAnimationFrame(step);
		}
	};
	requestAnimationFrame(step);
}
/**
* Plan the activation for this keypress or click.
* @param target - the event target, when a shortcut supplies one.
* @returns the action to run, or null when nothing should happen.
*/
function planActivation(target) {
	const focused = target ?? document.activeElement;
	const inComposer = focused instanceof Element && focused.closest(SELECTORS.composer) !== null;
	const composerState = composerControl.state();
	const floatingState = floatingControl.state();
	const states = {
		focused: focused instanceof Element ? focused.tagName : String(focused),
		inComposer,
		composerState,
		floatingState,
		field: classify(focused) !== null
	};
	if (composerState === "recording") {
		note({
			...states,
			branch: "composer-recording"
		});
		return () => {
			composerControl.press();
		};
	}
	if (floatingState === "recording") {
		note({
			...states,
			branch: "floating-recording"
		});
		return () => {
			floatingControl.press();
		};
	}
	if (composerState === "feedback") {
		note({
			...states,
			branch: "composer-feedback"
		});
		return () => {
			composerControl.press();
		};
	}
	if (floatingState === "feedback") {
		note({
			...states,
			branch: "floating-feedback"
		});
		return () => {
			floatingControl.press();
		};
	}
	if (inComposer && composerState === "idle") {
		note({
			...states,
			branch: "composer-idle"
		});
		return () => {
			composerControl.press();
		};
	}
	if (!inComposer && floatingState === "idle") {
		note({
			...states,
			branch: "floating-idle"
		});
		return () => {
			floatingControl.press();
		};
	}
	if (floatingState === "none") {
		if (classify(focused) !== null) {
			note({
				...states,
				branch: "denied-field"
			});
			return null;
		}
		const surface = findSurface();
		if (surface !== null) {
			note({
				...states,
				branch: `surface:${surface.kind}`
			});
			return () => focusAndPress(surface.field);
		}
		note({
			...states,
			branch: "no-surface"
		});
	}
	if (focused instanceof Element && (focused.closest(SELECTORS.settings) !== null || focused.closest(SELECTORS.platform) !== null)) {
		note({
			...states,
			branch: "settings-context"
		});
		return null;
	}
	if (floatingState === "none" && composerState === "idle") {
		note({
			...states,
			branch: "composer-fallback"
		});
		return () => {
			composerControl.press();
		};
	}
	note({
		...states,
		branch: "nothing"
	});
	return null;
}
//#endregion
//#region src/core/capture-state.ts
/**
* Whether the settings page is recording a trigger.
*
* The engine must go quiet while a trigger is being recorded, otherwise the
* very combination the user is adding would fire dictation on the way in.
*/
let capturing = false;
/** @returns whether a trigger is being recorded right now. */
function isCapturing() {
	return capturing;
}
/**
* Mark the recorder as active or idle.
* @param value - whether the page is capturing.
*/
function setCapturing(value) {
	capturing = value;
}
//#endregion
//#region src/core/guard.ts
/**
* Compare the running official client with this build.
* @param signals - revision, release version, build version and the baseline.
* @returns the verdict.
*/
function evaluateOfficial(signals) {
	const { rev, releaseVersion, builtVersion, baseline } = signals;
	const base = {
		rev,
		baselineRev: baseline?.rev ?? null
	};
	if (rev === null) return {
		...base,
		state: "unknown",
		reason: "official entry missing",
		adopt: false
	};
	if (baseline !== null && baseline.built === builtVersion) return baseline.rev === rev ? {
		...base,
		state: "match",
		reason: null,
		adopt: false
	} : {
		...base,
		state: "changed",
		reason: null,
		adopt: true
	};
	if (releaseVersion !== null && releaseVersion !== builtVersion) return {
		...base,
		state: "unknown",
		reason: `host ${releaseVersion} != built ${builtVersion}`,
		adopt: true
	};
	return {
		...base,
		state: "match",
		reason: null,
		adopt: true
	};
}
//#endregion
//#region src/core/official-baseline.ts
/**
* Where the official client's identity comes from, and where the baseline lives.
*
* The page already carries a revision for every client entry: the boot graph's
* `rev`. DSH derives it from the packaged artifact's filesystem metadata, so it
* is stable while one host process is alive but changes when a packaged app is
* relaunched. The baseline therefore lives in `sessionStorage`: a fresh DSH
* launch (or fresh tab) adopts the revision it finds instead of reporting a
* false "official component changed" warning; a live rebuild within the same
* tab still differs from the baseline and is reported.
*/
/** Storage key for the recorded official revision. */
const BASELINE_KEY = "dsh.g9n9n-remote.official-rev";
/**
* Read the official entry's revision and the host release from the boot graph.
* @returns both values, each null when the page does not expose it.
*/
function readBootSignals() {
	const boot = window.__DSH_BOOT__;
	const entry = (boot?.entries ?? []).find((item) => typeof item.id === "string" && item.id.includes("voice-input"));
	return {
		rev: typeof entry?.rev === "string" ? entry.rev : null,
		releaseVersion: typeof boot?.release?.version === "string" ? boot.release.version : null
	};
}
/**
* Read the recorded baseline.
* @returns the baseline, or null when this tab has none or it is unreadable.
*/
function readBaseline() {
	try {
		const parsed = JSON.parse(sessionStorage.getItem(BASELINE_KEY) ?? "null");
		if (parsed === null || typeof parsed !== "object") return null;
		const built = parsed.built;
		const rev = parsed.rev;
		return typeof built === "string" && typeof rev === "string" ? {
			built,
			rev
		} : null;
	} catch {
		return null;
	}
}
/**
* Record a baseline, ignoring storage that refuses to keep it.
* @param baseline - the pair to remember.
*/
function writeBaseline(baseline) {
	try {
		sessionStorage.setItem(BASELINE_KEY, JSON.stringify(baseline));
	} catch {}
}
//#endregion
//#region src/dsh/face.ts
/** The bundle whose detail page hosts the setup guidance. */
const VOICE_BUNDLE = "@deepseek-ai/dsh-experimental-voice-input-bundle";
/**
* Build the injected face.
* @param sources - context, speech, recorder and the navigation mirror.
* @returns the object the slot injects.
*/
function createFace({ ctx, speech, recorder, navigation, signIn }) {
	return {
		hooks: {
			speechReadiness: speech.store,
			microphoneDevice: recorder.devices,
			pluginNavigation: navigation,
			accountSignIn: signIn
		},
		createRecording: () => recorder.createRecording(),
		transcribe: (request, signal) => speech.transcribe(request, signal),
		signIn: () => {
			try {
				ctx.get("accountSignIn")?.open();
			} catch (error) {
				report("sign-in", error);
			}
		},
		openSettings: () => {
			try {
				ctx.get("pluginNavigation")?.openBundle(VOICE_BUNDLE);
			} catch (error) {
				report("open-settings", error);
			}
		},
		prepare: (providerId, options) => speech.prepare(providerId, options),
		cancelPreparation: (providerId) => speech.cancelPreparation(providerId),
		configure: (patch) => speech.configure(patch),
		selectMicrophone: (device) => {
			recorder.devices.set(device);
		},
		refreshReadiness: () => speech.refresh()
	};
}
//#endregion
//#region src/vendor/voice-input/audio.ts
/** Browser-owned microphone capture and native Web Audio resampling. */
/** Capture failure whose message is localized by the caller. */
var RecordingError = class extends Error {
	kind;
	constructor(kind) {
		super(kind);
		this.kind = kind;
		this.name = "RecordingError";
	}
};
/**
* Encode mono floating-point samples as the canonical PCM16 WAV accepted by the Host.
* @param samples - native-resampled 16 kHz mono samples.
* @returns complete little-endian WAV bytes.
*/
function encodeWave(samples) {
	const bytes = new Uint8Array(44 + samples.length * 2);
	const view = new DataView(bytes.buffer);
	const text = (at, value) => {
		for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i);
	};
	text(0, "RIFF");
	view.setUint32(4, bytes.length - 8, true);
	text(8, "WAVE");
	text(12, "fmt ");
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, 16e3, true);
	view.setUint32(28, 32e3, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	text(36, "data");
	view.setUint32(40, samples.length * 2, true);
	for (const [i, sample] of samples.entries()) {
		const value = Math.max(-1, Math.min(1, sample));
		view.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true);
	}
	return bytes;
}
/**
* Encode the binary recording for the existing JSON Remote carrier.
* @param bytes - complete recording.
* @returns base64 with no data URL prefix.
*/
function audioBase64(bytes) {
	let text = "";
	for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
	return btoa(text);
}
/** One microphone acquisition, including a permission prompt that may settle after cancellation. */
var Recording = class {
	onDispose;
	deviceId;
	stream;
	recorder;
	context;
	analyser;
	samples = new Float32Array(256);
	chunks = [];
	lifetime = new AbortController();
	disposal;
	constructor(onDispose, deviceId = "") {
		this.onDispose = onDispose;
		this.deviceId = deviceId;
	}
	/**
	* Acquire the selected microphone without recording or playing audio.
	* @param onError - receives device interruptions before resource release completes.
	* @returns after the level analyser starts; cancelled grants release their tracks immediately.
	*/
	async preview(onError) {
		const devices = navigator.mediaDevices;
		if (!devices) throw new RecordingError("unavailable");
		let stream;
		try {
			stream = await devices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					...this.deviceId === "" ? {} : { deviceId: { exact: this.deviceId } }
				},
				video: false
			});
		} catch (error) {
			if (error instanceof DOMException) {
				if (error.name === "NotAllowedError") throw new RecordingError("permission");
				if (error.name === "NotFoundError" || error.name === "OverconstrainedError") throw new RecordingError("deviceMissing");
			}
			throw error;
		}
		if (this.lifetime.signal.aborted) {
			stream.getTracks().forEach((track) => {
				track.stop();
			});
			throw new RecordingError("cancelled");
		}
		this.stream = stream;
		try {
			this.context = new AudioContext();
			this.analyser = this.context.createAnalyser();
			this.analyser.fftSize = this.samples.length;
			this.context.createMediaStreamSource(stream).connect(this.analyser);
			for (const track of stream.getTracks()) track.addEventListener("ended", () => {
				this.interrupted(onError);
			}, { signal: this.lifetime.signal });
		} catch (error) {
			await this.dispose();
			throw error;
		}
	}
	/**
	* Acquire the selected microphone and record audio for transcription.
	* @param onError - receives failures during capture, before asynchronous resource release finishes.
	* @returns after capture starts; a cancelled permission grant immediately releases its tracks.
	*/
	async start(onError) {
		if (typeof MediaRecorder === "undefined") throw new RecordingError("unavailable");
		await this.preview(onError);
		if (this.lifetime.signal.aborted) throw new RecordingError("cancelled");
		try {
			this.recorder = new MediaRecorder(this.stream);
			this.recorder.ondataavailable = (event) => {
				if (!this.lifetime.signal.aborted && event.data.size > 0) this.chunks.push(event.data);
			};
			this.recorder.onerror = () => {
				this.interrupted(onError);
			};
			this.recorder.start();
		} catch (error) {
			await this.dispose();
			throw error;
		}
	}
	interrupted(onError) {
		if (this.lifetime.signal.aborted) return;
		this.dispose().catch(() => void 0);
		try {
			onError?.(new RecordingError("interrupted"));
		} catch (error) {
			console.error("Speech recording error handler failed", error);
		}
	}
	/**
	* Read the live microphone signal.
	* @returns the measured RMS level, or zero outside capture.
	*/
	amplitude() {
		if (!this.analyser) return 0;
		this.analyser.getFloatTimeDomainData(this.samples);
		let sum = 0;
		for (const sample of this.samples) sum += sample * sample;
		return Math.sqrt(sum / this.samples.length);
	}
	/**
	* Identify the input actually acquired by this operation.
	* @returns the audio track's name and device group, or undefined outside capture.
	*/
	deviceInfo() {
		const track = this.stream?.getAudioTracks()[0];
		return track ? {
			label: track.label,
			groupId: track.getSettings().groupId ?? ""
		} : void 0;
	}
	/**
	* Finish capture and resample the recording.
	* @param maxDurationSeconds - truncate timer overshoot to the Host limit.
	* @returns one recording after the final MediaRecorder chunk arrives.
	*/
	async stop(maxDurationSeconds) {
		const recorder = this.recorder;
		const context = this.context;
		if (!recorder || !context || recorder.state !== "recording") {
			await this.dispose();
			throw new RecordingError("empty");
		}
		try {
			await new Promise((resolve, reject) => {
				recorder.onstop = () => {
					resolve();
				};
				recorder.onerror = () => {
					reject(new RecordingError("empty"));
				};
				recorder.stop();
			});
			this.stream?.getTracks().forEach((track) => {
				track.stop();
			});
			this.lifetime.signal.throwIfAborted();
			const blob = new Blob(this.chunks, { type: recorder.mimeType });
			if (blob.size === 0) throw new RecordingError("empty");
			const decoded = await context.decodeAudioData(await blob.arrayBuffer());
			this.lifetime.signal.throwIfAborted();
			const offline = new OfflineAudioContext(1, Math.max(1, Math.floor(Math.min(decoded.duration, maxDurationSeconds) * 16e3)), 16e3);
			const source = offline.createBufferSource();
			source.buffer = decoded;
			source.connect(offline.destination);
			source.start();
			const resampled = await offline.startRendering();
			this.lifetime.signal.throwIfAborted();
			return encodeWave(resampled.getChannelData(0));
		} finally {
			await this.dispose();
		}
	}
	/**
	* Release this recording and invalidate pending permission grants.
	* @returns the shared release promise, including any AudioContext close failure.
	*/
	dispose() {
		if (!this.disposal) {
			const closing = Promise.withResolvers();
			this.disposal = closing.promise;
			this.release().then(closing.resolve, closing.reject);
		}
		return this.disposal;
	}
	async release() {
		this.lifetime.abort(new RecordingError("cancelled"));
		if (this.recorder?.state === "recording") this.recorder.stop();
		this.stream?.getTracks().forEach((track) => {
			track.stop();
		});
		this.stream = void 0;
		const context = this.context;
		this.context = void 0;
		this.analyser = void 0;
		this.chunks = [];
		try {
			if (context && context.state !== "closed") await context.close();
		} finally {
			this.onDispose();
		}
	}
};
//#endregion
//#region src/vendor/voice-input/failure-text.ts
/**
* Translate a capture or transcription failure.
* @param failure - the rejected value.
* @param t - the active voice-input translator.
* @returns localized failure text.
*/
function failureText(failure, t) {
	return failure instanceof RecordingError ? t(failure.kind) : t("failed", { message: failure instanceof Error ? failure.message : String(failure) });
}
//#endregion
//#region src/vendor/voice-input/guidance.ts
/**
* Find the provider the saved selection resolves to.
* @param catalog - latest Host catalog.
* @returns the provider a recording started now would use.
*/
function selectedProvider(catalog) {
	return catalog?.providers.find((provider) => provider.id === catalog.selection.providerId);
}
/**
* Find the provider that “use local recognition” selects.
* @param catalog - latest Host catalog.
* @returns the first Host-local provider.
*/
function localProvider(catalog) {
	return catalog?.providers.find((provider) => provider.location === "host-local");
}
/**
* Decide whether the microphone records on click.
* @param provider - one provider view.
* @returns whether a recording can start without preparation.
*/
function canRecord(provider) {
	const phase = provider?.preparation.phase;
	return phase === "ready" || phase === "standby" || phase === "waking";
}
/** `sign-in-required` is the only reason a provider is `unavailable`. */
const needsSignIn = (provider) => provider.preparation.phase === "unavailable";
/**
* Choose the guidance a microphone click shows instead of recording.
* @param catalog - latest Host catalog.
* @param connected - whether the readiness stream is live.
* @returns guidance for a microphone click, or null when recording can start.
*/
function voiceGuidance(catalog, connected) {
	const provider = selectedProvider(catalog);
	if (!connected || catalog === null || provider === void 0) return "unavailable";
	if (canRecord(provider)) return null;
	if (provider.location === "cloud" && needsSignIn(provider)) return "sign-in";
	if (provider.location !== "host-local" || provider.preparation.phase !== "unprepared") return "unavailable";
	return catalog.selection.mode === "auto" && catalog.providers.some((row) => row.location === "cloud" && needsSignIn(row)) ? "install-or-sign-in" : "install";
}
//#endregion
//#region \0g9n9n-remote-css:/home/yanhongbin/dsh-plugin/dsh-g9n9n-remote/src/vendor/voice-input/VoiceInput.module.css?va-module
var VoiceInput_module_default = {
	"deviceField": "UOoSYW_deviceField",
	"preparationActions": "UOoSYW_preparationActions",
	"preparation": "UOoSYW_preparation",
	"triggerAnchor": "UOoSYW_triggerAnchor",
	"deviceRow": "UOoSYW_deviceRow",
	"inlineAction": "UOoSYW_inlineAction",
	"downloadFailure": "UOoSYW_downloadFailure",
	"preferences": "UOoSYW_preferences",
	"activityMessage": "UOoSYW_activityMessage",
	"sourceChoice": "UOoSYW_sourceChoice",
	"deviceMeter": "UOoSYW_deviceMeter",
	"deviceError": "UOoSYW_deviceError",
	"billing": "UOoSYW_billing",
	"deviceSelectMeter": "UOoSYW_deviceSelectMeter",
	"steps": "UOoSYW_steps",
	"summaryTitle": "UOoSYW_summaryTitle",
	"summaryRow": "UOoSYW_summaryRow",
	"trigger": "UOoSYW_trigger",
	"selectionHint": "UOoSYW_selectionHint",
	"link": "UOoSYW_link",
	"settingsCard": "UOoSYW_settingsCard",
	"preparationError": "UOoSYW_preparationError",
	"stepBody": "UOoSYW_stepBody",
	"progress": "UOoSYW_progress",
	"waveform": "UOoSYW_waveform",
	"roundButton": "UOoSYW_roundButton",
	"captureRow": "UOoSYW_captureRow",
	"inputLevel": "UOoSYW_inputLevel",
	"stepProgress": "UOoSYW_stepProgress",
	"metric": "UOoSYW_metric",
	"setupEstimate": "UOoSYW_setupEstimate"
};
//#endregion
//#region src/vendor/voice-input/Waveform.tsx
/** Live microphone amplitude history; animation updates SVG geometry without React state churn. */
/** Render recent measured microphone levels; silent audio remains a dotted baseline. */
function Waveform({ recording, label }) {
	const svg = (0, react.useRef)(null);
	(0, react.useEffect)(() => {
		const bars = Array.from(svg.current.querySelectorAll("line")).reverse().map((element) => ({
			element,
			level: 0
		}));
		let frame, previous = -Infinity;
		const draw = (now) => {
			if (now - previous >= 50) {
				previous = now;
				let next = recording?.amplitude() ?? 0;
				for (const bar of bars) {
					const previousLevel = bar.level;
					bar.level = next;
					next = previousLevel;
					const height = 1 + Math.min(1, bar.level * 5) * 17;
					bar.element.setAttribute("y1", String(20 - height));
					bar.element.setAttribute("y2", String(20 + height));
				}
			}
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => {
			cancelAnimationFrame(frame);
		};
	}, [recording]);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
		ref: svg,
		className: VoiceInput_module_default.waveform,
		viewBox: "0 0 640 40",
		preserveAspectRatio: "none",
		role: "img",
		"aria-label": label,
		children: Array.from({ length: 80 }, (_, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
			x1: index * 8 + 4,
			x2: index * 8 + 4,
			y1: "19",
			y2: "21",
			stroke: "currentColor",
			strokeWidth: "3",
			strokeLinecap: "round",
			opacity: .25 + index / 120
		}, index))
	});
}
//#endregion
//#region src/vendor/voice-input/VoiceSetupDialog.tsx
/** Shared modal for voice activation and unavailable recognition. */
const TITLE = {
	install: "setupPrompt.title",
	"install-or-sign-in": "choicePrompt.title",
	"sign-in": "signInPrompt.title",
	unavailable: "setupPrompt.unavailableTitle"
};
const BODY$1 = {
	install: "setupPrompt.body",
	"install-or-sign-in": "choicePrompt.body",
	"sign-in": "signInPrompt.body",
	unavailable: "setupPrompt.unavailableBody"
};
/**
* Guide activation or microphone clicks to sign-in or the existing plugin details.
* @param props - visibility, guidance kind and navigation callbacks.
* @returns a dismissible prompt that never starts preparation or recording.
*/
function VoiceSetupDialog({ open, kind, onDismiss, onOpenDetails, onSignIn, onUseLocal, t }) {
	const signIn = (kind === "sign-in" || kind === "install-or-sign-in") && onSignIn !== void 0;
	const details = onOpenDetails !== void 0 && kind !== "sign-in";
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Modal, {
		open,
		title: t(TITLE[kind]),
		closeLabel: t("cancel"),
		onClose: onDismiss,
		description: t(BODY$1[kind]),
		footer: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
			kind === "sign-in" && onUseLocal !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				variant: "ghost",
				onClick: onUseLocal,
				children: t("useLocal")
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				variant: "ghost",
				onClick: onDismiss,
				children: t("setupPrompt.later")
			}),
			details && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				variant: signIn ? "outline" : "primary",
				"data-modal-autofocus": signIn ? void 0 : true,
				onClick: onOpenDetails,
				children: t(kind === "install" ? "setupPrompt.open" : kind === "install-or-sign-in" ? "choicePrompt.download" : "setupPrompt.details")
			}),
			signIn && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				variant: "primary",
				"data-modal-autofocus": true,
				onClick: onSignIn,
				children: t("signIn")
			})
		] })
	});
}
//#endregion
//#region src/vendor/voice-input/VoiceInput.tsx
/** Click-to-record toolbar activity; transcripts remain in the original Session draft. */
async function disposeRecording(capture) {
	try {
		await capture.dispose();
	} catch (_error) {}
}
/** Render a compact microphone or an expanded capture, transcription, or retry row. */
function VoiceInput({ sessionId, inputActions, locked, onActiveChange, createRecording, transcribe, openSettings, configure, signIn, useSpeechReadiness, usePluginNavigation, useAccountSignIn, t }) {
	const readiness = useSpeechReadiness((value) => value), catalog = readiness.catalog;
	const navigable = usePluginNavigation((present) => present);
	const signInPresent = useAccountSignIn((present) => present);
	const provider = selectedProvider(catalog), local = localProvider(catalog);
	const [switching, setSwitching] = (0, react.useState)();
	(0, react.useEffect)(() => {
		if (switching !== void 0 && catalog?.selection.providerId === switching) setSwitching(void 0);
	}, [switching, catalog]);
	const usable = readiness.connected && canRecord(provider) && switching === void 0;
	const cloud = provider?.location === "cloud";
	const [phase, setPhase] = (0, react.useState)("idle"), [message, setMessage] = (0, react.useState)(""), [pending, setPending] = (0, react.useState)("");
	const [action, setAction] = (0, react.useState)();
	const [setupOpen, setSetupOpen] = (0, react.useState)(false);
	(0, react.useEffect)(() => {
		if (usable) setSetupOpen(false);
	}, [usable]);
	const current = (0, react.useRef)(void 0), generation = (0, react.useRef)(0);
	const expanded = phase !== "idle";
	(0, react.useLayoutEffect)(() => {
		onActiveChange(expanded);
		return () => {
			onActiveChange(false);
		};
	}, [expanded, onActiveChange]);
	const cancel = (0, react.useCallback)(() => {
		generation.current++;
		const active = current.current;
		current.current = void 0;
		if (active) {
			clearTimeout(active.timer);
			active.abort.abort();
			disposeRecording(active.capture);
		}
		setPending("");
		setMessage("");
		setAction(void 0);
		setPhase("idle");
		setSetupOpen(false);
	}, []);
	(0, react.useEffect)(() => {
		setPending("");
		setMessage("");
		setAction(void 0);
		setPhase("idle");
		setSetupOpen(false);
		const blur = () => {
			if (current.current?.phase === "recording") cancel();
		};
		const visibility = () => {
			if (document.hidden && current.current && current.current.phase !== "transcribing") cancel();
		};
		const escape = (event) => {
			if (event.key === "Escape" && current.current) {
				event.preventDefault();
				cancel();
			}
		};
		window.addEventListener("blur", blur);
		document.addEventListener("visibilitychange", visibility);
		document.addEventListener("keydown", escape);
		return () => {
			window.removeEventListener("blur", blur);
			document.removeEventListener("visibilitychange", visibility);
			document.removeEventListener("keydown", escape);
			generation.current++;
			const active = current.current;
			current.current = void 0;
			if (active) {
				clearTimeout(active.timer);
				active.abort.abort();
				disposeRecording(active.capture);
			}
		};
	}, [cancel, sessionId]);
	const feedback = (0, react.useCallback)((text, recovery) => {
		setMessage(text);
		setAction(recovery);
		setPhase("feedback");
	}, []);
	const finish = (0, react.useCallback)(async () => {
		const active = current.current;
		if (!active || active.phase !== "recording") return;
		active.phase = "transcribing";
		const run = generation.current;
		clearTimeout(active.timer);
		setPhase("transcribing");
		try {
			const audio = await active.capture.stop(active.maxDurationSeconds);
			if (run !== generation.current) return;
			if (audio.byteLength > active.maxAudioBytes) {
				feedback(t("tooLarge"));
				return;
			}
			const result = await transcribe({
				audioBase64: audioBase64(audio),
				providerId: active.selection.providerId,
				language: active.selection.language
			}, active.abort.signal);
			if (run !== generation.current) return;
			if (!result.ok) {
				const code = result.error.code === "speech/transcription-failed" ? result.error.details.code : void 0;
				if (code === void 0) {
					feedback(t("failed", { message: result.error.message }));
					return;
				}
				feedback(t(`failure.${code}`), code === "sign-in-required" && signInPresent ? { kind: "sign-in" } : (code === "service-unavailable" || code === "quota-exceeded") && local !== void 0 ? {
					kind: "use-local",
					provider: local
				} : void 0);
				return;
			}
			if (result.value.text === "") {
				feedback(t("empty"));
				return;
			}
			if (!inputActions.insertText(result.value.text, active.span)) {
				setPending(result.value.text);
				feedback(t("conflict"));
				return;
			}
			setPhase("idle");
		} catch (failure) {
			await disposeRecording(active.capture);
			if (run === generation.current) feedback(failureText(failure, t));
		} finally {
			if (run === generation.current) current.current = void 0;
		}
	}, [
		feedback,
		inputActions,
		local,
		signInPresent,
		t,
		transcribe
	]);
	const start = (0, react.useCallback)(async () => {
		if (!catalog || !usable || locked || current.current) return;
		const run = ++generation.current;
		const active = {
			capture: createRecording(),
			abort: new AbortController(),
			span: inputActions.captureInsertion(),
			selection: catalog.selection,
			cloud,
			maxDurationSeconds: catalog.maxDurationSeconds,
			maxAudioBytes: catalog.maxAudioBytes,
			phase: "requesting"
		};
		current.current = active;
		setMessage("");
		setPending("");
		setAction(void 0);
		setPhase("requesting");
		try {
			await active.capture.start((failure) => {
				if (run !== generation.current || current.current !== active || active.phase === "transcribing") return;
				current.current = void 0;
				clearTimeout(active.timer);
				active.abort.abort();
				feedback(failureText(failure, t));
			});
			if (run !== generation.current || current.current !== active) return;
			active.phase = "recording";
			setPhase("recording");
			active.timer = setTimeout(() => {
				finish();
			}, active.maxDurationSeconds * 1e3);
		} catch (failure) {
			await disposeRecording(active.capture);
			if (run === generation.current) {
				current.current = void 0;
				feedback(failureText(failure, t));
			}
		}
	}, [
		catalog,
		cloud,
		createRecording,
		feedback,
		finish,
		inputActions,
		locked,
		t,
		usable
	]);
	const guidance = voiceGuidance(catalog, readiness.connected);
	const applyLocalProvider = (0, react.useCallback)((target) => {
		setSetupOpen(false);
		setAction(void 0);
		setPhase("idle");
		setSwitching(target.id);
		configure({ providerId: target.id }).then(() => {
			if (target.preparation.phase === "unprepared" && navigable) openSettings();
		}, (failure) => {
			setSwitching(void 0);
			feedback(failureText(failure, t));
		});
	}, [
		configure,
		feedback,
		navigable,
		openSettings,
		t
	]);
	const requestSignIn = () => {
		setSetupOpen(false);
		setAction(void 0);
		setPhase("idle");
		signIn();
	};
	const preventTriggerMouseDown = (0, react.useCallback)((event) => {
		event.preventDefault();
	}, []);
	const startOrSetup = (0, react.useCallback)(() => {
		if (usable) start();
		else setSetupOpen(true);
	}, [start, usable]);
	const dismissSetup = (0, react.useCallback)(() => {
		setSetupOpen(false);
	}, []);
	const openSetupDetails = (0, react.useCallback)(() => {
		setSetupOpen(false);
		openSettings();
	}, [openSettings]);
	const stopRecording = (0, react.useCallback)(() => {
		finish();
	}, [finish]);
	const insertPending = (0, react.useCallback)(() => {
		if (inputActions.insertText(pending, inputActions.captureInsertion())) {
			setPending("");
			setPhase("idle");
		}
	}, [inputActions, pending]);
	const retryRecording = (0, react.useCallback)(() => {
		start();
	}, [start]);
	const applyLocal = (0, react.useCallback)(() => {
		/* v8 ignore next -- the setup dialog offers this only while a local provider is installed */
		if (local === void 0) return;
		applyLocalProvider(local);
	}, [applyLocalProvider, local]);
	const applyActionProvider = (0, react.useCallback)(() => {
		/* v8 ignore next -- the button renders only for a feedback action that names a local provider */
		if (action === void 0 || action.kind === "sign-in") return;
		applyLocalProvider(action.provider);
	}, [action, applyLocalProvider]);
	if (!expanded) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Tooltip, {
		label: t(cloud ? "dictateCloud" : "dictate"),
		disabled: !usable,
		side: "top",
		portal: true,
		children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
			className: VoiceInput_module_default.triggerAnchor,
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				className: VoiceInput_module_default.trigger,
				size: "sm",
				disabled: locked,
				"aria-label": t(usable ? "start" : "setupPrompt.trigger"),
				"aria-haspopup": usable ? void 0 : "dialog",
				onMouseDown: preventTriggerMouseDown,
				onClick: startOrSetup,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.IconMicrophoneOutlineRegular, { size: 18 })
			})
		})
	}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(VoiceSetupDialog, {
		open: setupOpen && guidance !== null,
		kind: guidance ?? "unavailable",
		onDismiss: dismissSetup,
		onOpenDetails: navigable ? openSetupDetails : void 0,
		onSignIn: signInPresent ? requestSignIn : void 0,
		onUseLocal: local === void 0 ? void 0 : applyLocal,
		t
	})] });
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: VoiceInput_module_default.captureRow,
		"data-voice-activity": phase,
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				type: "button",
				className: VoiceInput_module_default.roundButton,
				size: "sm",
				"aria-label": t(pending ? "discard" : "cancel"),
				onClick: cancel,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.IconCloseOutlineRegular, { size: 14 })
			}),
			phase === "recording" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Waveform, {
				recording: current.current?.capture,
				label: t("recording")
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: VoiceInput_module_default.activityMessage,
				role: "status",
				title: pending || message,
				children: [(phase === "requesting" || phase === "transcribing") && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.StateDot, { state: "ongoing" }), phase === "feedback" ? message : t(phase === "requesting" ? "requesting" : provider?.preparation.phase === "waking" ? "wakingShort" : current.current?.cloud === true ? "transcribingCloud" : "transcribingShort")]
			}),
			phase === "recording" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				type: "button",
				className: VoiceInput_module_default.roundButton,
				size: "sm",
				"aria-label": t("stop"),
				onClick: stopRecording,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.IconStopFillRegular, { size: 14 })
			}),
			phase === "feedback" && action !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				className: VoiceInput_module_default.inlineAction,
				size: "sm",
				type: "button",
				onClick: action.kind === "sign-in" ? requestSignIn : applyActionProvider,
				children: t(action.kind === "sign-in" ? "signIn" : "useLocal")
			}),
			phase === "feedback" && (pending ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				className: VoiceInput_module_default.inlineAction,
				size: "sm",
				type: "button",
				onClick: insertPending,
				children: t("insert")
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Button, {
				className: VoiceInput_module_default.roundButton,
				size: "sm",
				type: "button",
				"aria-label": t("retryRecording"),
				disabled: !usable || locked,
				onClick: retryRecording,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.IconMicrophoneOutlineRegular, { size: 18 })
			}))
		]
	});
}
//#endregion
//#region src/vendor/voice-input/microphone-device.ts
/** Browser-local microphone preference shared by settings previews and dictation. */
/**
* Restore the browser preference independently of Host recognition settings.
* @returns validated device selection, persisted through the shared Client store.
*/
function createMicrophoneDeviceStore() {
	const store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({
		id: "",
		label: ""
	}, { persist: { name: "dsh.voice-input.microphone" } });
	const saved = store.getSnapshot();
	if (!saved || typeof saved !== "object" || !("id" in saved) || typeof saved.id !== "string" || !("label" in saved) || typeof saved.label !== "string") store.set({
		id: "",
		label: ""
	});
	return store;
}
//#endregion
//#region src/components/error-boundary.ts
/**
* Take the floating control down when the vendored UI cannot render.
*
* The only caller is the control itself: if the official component changed
* shape, the plugin should lose its button, not the page its overlay.
*/
var ErrorBoundary = class extends react.Component {
	constructor(props) {
		super(props);
		this.state = { failed: false };
	}
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch(error) {
		this.props.onError(error);
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
};
//#endregion
//#region src/input/caret.ts
/** Selector for a rich text host; the editor root survives its own re-renders. */
const EDITOR = "[contenteditable=\"true\"], [contenteditable=\"\"]";
/** The newest caret seen, with the editable it was in. */
let latest = null;
/** @returns whether a value is a usable element in this page. */
function isElement(value) {
	return typeof HTMLElement !== "undefined" && value instanceof HTMLElement;
}
/** @returns how one element edits text, or null when it is not an editable. */
function kindOf(element) {
	if (typeof HTMLInputElement !== "undefined" && element instanceof HTMLInputElement) return "field";
	if (typeof HTMLTextAreaElement !== "undefined" && element instanceof HTMLTextAreaElement) return "field";
	return typeof element.closest === "function" && isElement(element.closest(EDITOR)) ? "editor" : null;
}
/**
* Read a text control's own selection.
* @param element - input or textarea.
* @returns its caret, or null when the control reports none.
*/
function fieldCaret(element) {
	const start = element.selectionStart;
	const end = element.selectionEnd;
	if (typeof start !== "number" || typeof end !== "number") return null;
	return {
		kind: "field",
		start,
		end
	};
}
/**
* Read the document selection as a caret inside one editor.
* @param element - the editor root.
* @returns the caret, or null when the selection is elsewhere.
*/
function editorCaret(element) {
	if (typeof document === "undefined" || typeof document.getSelection !== "function") return null;
	const selection = document.getSelection();
	if (selection === null || selection.rangeCount === 0) return null;
	const range = selection.getRangeAt(0);
	if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return null;
	return {
		kind: "editor",
		startContainer: range.startContainer,
		startOffset: range.startOffset,
		endContainer: range.endContainer,
		endOffset: range.endOffset
	};
}
/** @returns the editable a node belongs to, or null when it is not one. */
function editableAt(node) {
	if (node === null) return null;
	const element = isElement(node) ? node : isElement(node.parentElement) ? node.parentElement : null;
	if (element === null) return null;
	const kind = kindOf(element);
	if (kind !== null) return {
		element,
		kind
	};
	const editor = typeof element.closest === "function" ? element.closest(EDITOR) : null;
	return isElement(editor) ? {
		element: editor,
		kind: "editor"
	} : null;
}
/** @returns whether one element still holds the caret. */
function holdsFocus(element) {
	if (typeof document === "undefined") return false;
	const active = document.activeElement;
	if (active === element) return true;
	return isElement(active) && typeof element.contains === "function" && element.contains(active);
}
/**
* Record the caret the DOM reports right now.
*
* Called from the events that move a caret. Cheap by construction: it reads the
* selection, never layout, and keeps one entry rather than a map — only the
* newest caret is ever restored.
* @param element - the editable that changed, when the caller already knows it.
* @param kind - its classification.
* @returns whether a caret was recorded.
*/
function rememberCaret(element, kind) {
	const target = element !== void 0 && kind !== void 0 ? {
		element,
		kind
	} : editableAt(activeNode());
	if (target === null) return false;
	const caret = target.kind === "field" ? fieldCaret(target.element) : editorCaret(target.element);
	if (caret === null) return false;
	latest = {
		element: target.element,
		kind: target.kind,
		caret
	};
	return true;
}
/**
* The node the caret is in.
*
* A text control's caret is not part of the document selection, so the focused
* element answers first when it is one.
* @returns the node, or null when nothing is being edited.
*/
function activeNode() {
	if (typeof document === "undefined") return null;
	const active = isElement(document.activeElement) ? document.activeElement : null;
	if (active !== null && kindOf(active) === "field") return active;
	if (typeof document.getSelection === "function") {
		const selection = document.getSelection();
		if (selection !== null && selection.rangeCount > 0) return selection.getRangeAt(0).endContainer;
	}
	return active;
}
/**
* Resolve the caret that belongs to one editable.
*
* While the editable holds the caret the live one wins. Once focus has moved to
* a microphone it does not: the caret remembered on the way out is what the
* person was looking at, and a re-render may already have moved the control's
* own answer to the end.
* @param element - the editable.
* @param kind - its classification.
* @returns the caret to insert at, or null when none is known.
*/
function caretFor(element, kind) {
	const read = () => kind === "field" ? fieldCaret(element) : editorCaret(element);
	if (holdsFocus(element)) {
		const live = read();
		if (live !== null) return live;
	}
	if (latest !== null && latest.element === element) return latest.caret;
	return read();
}
/**
* The editable the newest caret belonged to.
* @returns the host, or null when nothing has been typed in, or it is gone.
*/
function lastEditable() {
	if (latest === null || !latest.element.isConnected) return null;
	return {
		element: latest.element,
		kind: latest.kind
	};
}
/** Start observing caret movement once per page. */
function install() {
	if (typeof document === "undefined" || typeof document.addEventListener !== "function") return;
	document.addEventListener("selectionchange", () => {
		rememberCaret();
	}, true);
	document.addEventListener("focusin", () => {
		rememberCaret();
	}, true);
	document.addEventListener("focusout", (event) => {
		const previous = event.target;
		if (!isElement(previous)) return;
		const kind = kindOf(previous);
		if (kind !== null) rememberCaret(previous, kind);
	}, true);
}
install();
//#endregion
//#region src/input/insertion.ts
/**
* Where a transcript lands, and what to do when the original target is gone.
*
* The rule is append, never lose: the captured element first, then whatever can
* take text right now, and only when nothing can does the caller report failure
* so the official component keeps the transcript pending instead of dropping it.
*/
/**
* Take the insertion snapshot a recording needs.
*
* The caret is part of the snapshot for the same reason the element is: it
* describes where the words belong, and by the time the words exist the
* microphone has taken focus away from the field.
* @param target - the editable to capture.
* @returns the snapshot.
*/
function captureSpan(target) {
	return {
		element: target.element,
		kind: target.kind,
		caret: caretFor(target.element, target.kind)
	};
}
/**
* Resolve a target that exists right now.
*
* The caret is only one of four places words can belong, and the weakest of
* them is the composer: the remote is used while the user is looking at the
* conversation, not necessarily while they are typing in it. So the order is
* focus, then the editable the caret was last in, then whatever surface is on
* screen, then the composer itself — which is always mounted and is where a
* reply goes. The second step is what a popup needs: pressing its microphone
* takes focus from the field, and the field the person was typing in is still
* where their words belong.
* @returns the focused editable, the last edited one, the visible surface's field, or the composer.
*/
function liveTarget() {
	const focused = classify(document.activeElement);
	if (focused !== null) return focused;
	const last = lastEditable();
	if (last !== null && classify(last.element) !== null) return last;
	const surface = findSurface();
	if (surface !== null) return {
		element: surface.field,
		kind: surface.fieldKind
	};
	return composerField();
}
/**
* Append a transcript, falling back to a live target.
* @param text - transcript.
* @param span - element captured at recording start, or null when it had none.
* @returns whether the text was written somewhere.
*/
function insertTranscript(text, span) {
	if (span !== null && span.element.isConnected && insertText({
		element: span.element,
		kind: span.kind
	}, text, span.caret ?? null)) return true;
	const target = liveTarget();
	return target !== null && insertText(target, text);
}
//#endregion
//#region src/surface/placement.ts
const BUTTON_SIZE = 30;
const ACTION_GAP = 8;
const MIN_ROW_WIDTH = 120;
/** Buttons within this vertical distance belong to one visual row. */
const CELL_TOLERANCE = 6;
/** Buttons closer than this horizontally belong to one cluster. */
const CLUSTER_GAP = 24;
/** An action row has at least this many buttons. */
const MIN_ACTION_BUTTONS = 2;
/**
* Group the host's visible buttons into rows and return the rightmost cluster
* of its lowest row. The question pager's chevrons sit far from the footer
* actions, so the cluster split keeps them out automatically.
* @param host - question card or dialog.
* @returns the cluster, or null when the host has no action row.
*/
function actionCluster(host) {
	const items = [...host.querySelectorAll("button")].map((element) => ({
		element,
		rect: element.getBoundingClientRect()
	})).filter((item) => item.rect.width > 0 && item.rect.height > 0);
	if (items.length === 0) return null;
	const rows = [];
	for (const item of [...items].sort((left, right) => left.rect.top - right.rect.top)) {
		const row = rows.find((candidate) => Math.abs(candidate.top - item.rect.top) <= CELL_TOLERANCE);
		if (row !== void 0) row.items.push(item);
		else rows.push({
			top: item.rect.top,
			items: [item]
		});
	}
	const lowest = rows[rows.length - 1];
	const clusters = [];
	for (const item of [...lowest.items].sort((left, right) => left.rect.left - right.rect.left)) {
		const current = clusters[clusters.length - 1];
		const last = current?.[current.length - 1];
		if (current !== void 0 && last !== void 0 && item.rect.left - last.rect.right <= CLUSTER_GAP) current.push(item);
		else clusters.push([item]);
	}
	const cluster = clusters[clusters.length - 1];
	const first = cluster?.[0];
	const parent = first?.element.parentElement;
	if (cluster === void 0 || cluster.length < MIN_ACTION_BUTTONS || first === void 0 || parent === null || parent === void 0) return null;
	const top = Math.min(...cluster.map((item) => item.rect.top));
	const bottom = Math.max(...cluster.map((item) => item.rect.bottom));
	return {
		left: Math.min(...cluster.map((item) => item.rect.left)),
		top,
		height: bottom - top,
		parent
	};
}
/**
* Bound the docked row on the left by what the row already shows.
* @param rowElement - the action cluster's grandparent row (holds the pager).
* @param band - the action row's vertical band.
* @param right - the row's right edge.
* @returns the leftmost usable x.
*/
function leftBoundary(rowElement, band, right) {
	const rowRect = rowElement.getBoundingClientRect();
	let left = rowRect.left + ACTION_GAP;
	for (const child of [...rowElement.children]) {
		if (!(child instanceof HTMLElement)) continue;
		const rect = child.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0 || rect.right > right) continue;
		if (rect.width > rowRect.width * .5) continue;
		if (rect.bottom < band.top - 10 || rect.top > band.bottom + 10) continue;
		left = Math.max(left, rect.right + ACTION_GAP);
	}
	return left;
}
/**
* Dock the control into a host's action row.
* @param host - question card or dialog.
* @param expanded - whether the capture row is showing.
* @returns the box, or null when the host has no usable action row.
*/
function dockBox(host, expanded) {
	const cluster = actionCluster(host);
	if (cluster === null) return null;
	const right = cluster.left - ACTION_GAP;
	const left = leftBoundary(cluster.parent.parentElement ?? cluster.parent, {
		top: cluster.top,
		bottom: cluster.top + cluster.height
	}, right);
	const top = cluster.top + cluster.height / 2;
	if (expanded) {
		if (right - left < MIN_ROW_WIDTH) return null;
		return {
			left,
			top,
			width: right - left
		};
	}
	return {
		left: right - BUTTON_SIZE,
		top,
		width: BUTTON_SIZE
	};
}
/**
* Follow the field itself.
* @param element - the focused editable.
* @param expanded - whether the capture row is showing.
* @returns the box, or null when the field has no usable geometry.
*/
function fieldBox(element, expanded) {
	const rect = element.getBoundingClientRect();
	if (rect.width < 60 || rect.height < 16) return null;
	if (!expanded) return {
		left: Math.max(8, Math.min(rect.right - BUTTON_SIZE - 4, window.innerWidth - BUTTON_SIZE - 6)),
		top: rect.top + rect.height / 2,
		width: BUTTON_SIZE
	};
	const width = Math.max(160, Math.min(rect.width, window.innerWidth - 16));
	return {
		left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
		top: rect.top + rect.height / 2,
		width
	};
}
function placementFor(surface, expanded) {
	if (surface.kind === "plain") {
		const box = fieldBox(surface.field, expanded);
		return box === null ? null : {
			box,
			mode: "field"
		};
	}
	const docked = surface.host === null ? null : dockBox(surface.host, expanded);
	if (docked !== null) return {
		box: docked,
		mode: "dock"
	};
	if (!surface.focused) return null;
	const box = fieldBox(surface.field, expanded);
	return box === null ? null : {
		box,
		mode: "field"
	};
}
/**
* Report the numbers behind a dock decision, for diagnostics.
* @param host - question card or dialog.
* @returns cluster geometry and the resulting band.
*/
function dockProbe(host) {
	const cluster = actionCluster(host);
	if (cluster === null) return { host: "no-action-row" };
	const right = cluster.left - ACTION_GAP;
	const rowElement = cluster.parent.parentElement ?? cluster.parent;
	const left = leftBoundary(rowElement, {
		top: cluster.top,
		bottom: cluster.top + cluster.height
	}, right);
	return {
		actionLeft: Math.round(cluster.left),
		right: Math.round(right),
		left: Math.round(left),
		width: Math.round(right - left),
		band: Math.round(cluster.top),
		children: [...rowElement.children].map((child) => ({
			right: Math.round(child.getBoundingClientRect().right),
			width: Math.round(child.getBoundingClientRect().width)
		}))
	};
}
//#endregion
//#region src/floating/surface-lifecycle.ts
/**
* Decide whether the control drops its target on this sweep.
* @param liveness - the surface facts gathered by the sweep.
* @returns true when the control must stop rendering or move to the new surface.
*/
function shouldReleaseSurface(liveness) {
	if (liveness.expanded && liveness.ownRecording) return false;
	return !liveness.hasSurface || !liveness.elementConnected;
}
//#endregion
//#region src/floating/use-surface-control.ts
/**
* The control's state: which editable it serves, where it sits, and whether the
* capture row is open.
*
* Kept out of the component so the rendering file stays a description of the
* portal, and so this state machine can be reasoned about (and later tested)
* without a renderer.
*/
/** How often the surface is re-resolved when no event fires. */
const SYNC_MS = 300;
/**
* Track the surface the control belongs to.
* @param refreshReadiness - speech readiness refresh, run once on mount.
* @returns the state the view renders from.
*/
function useSurfaceControl(refreshReadiness) {
	const [target, setTarget] = (0, react.useState)(null);
	const [box, setBox] = (0, react.useState)(null);
	const [expanded, setExpanded] = (0, react.useState)(false);
	const [locked, setLocked] = (0, react.useState)(false);
	const [mode, setMode] = (0, react.useState)("field");
	const expandedRef = (0, react.useRef)(false);
	const rootRef = (0, react.useRef)(null);
	const signature = (0, react.useRef)("");
	const syncRef = (0, react.useRef)(() => {});
	const identity = (0, react.useRef)(/* @__PURE__ */ new WeakMap());
	const identities = (0, react.useRef)(0);
	const identityOf = (element) => {
		const known = identity.current.get(element);
		if (known !== void 0) return known;
		identities.current += 1;
		identity.current.set(element, identities.current);
		return identities.current;
	};
	expandedRef.current = expanded;
	(0, react.useEffect)(() => {
		const sync = () => {
			const surface = findSurface();
			let next = null;
			let placement = null;
			let resolvedMode = "field";
			if (surface !== null) {
				next = {
					element: surface.field,
					kind: surface.fieldKind
				};
				const resolved = placementFor(surface, expandedRef.current);
				placement = resolved?.box ?? null;
				resolvedMode = resolved?.mode ?? "field";
				if (surface.host !== null) note({ dock: {
					kind: surface.kind,
					focused: surface.focused,
					...dockProbe(surface.host)
				} });
				note({ last: {
					expanded: expandedRef.current,
					kind: surface.kind,
					focused: surface.focused,
					box: placement === null ? null : {
						left: Math.round(placement.left),
						top: Math.round(placement.top),
						width: Math.round(placement.width)
					}
				} });
			}
			const ownRecording = expandedRef.current && floatingPhase() === "recording";
			if (next !== null && !next.element.isConnected) {
				next = null;
				placement = null;
			}
			if (shouldReleaseSurface({
				expanded: expandedRef.current,
				ownRecording,
				hasSurface: next !== null && placement !== null,
				elementConnected: next?.element.isConnected ?? false
			})) {
				next = null;
				placement = null;
			}
			const key = next === null || placement === null ? "" : `${resolvedMode}|${placement.left}|${placement.top}|${placement.width}|${identityOf(next.element)}`;
			if (key !== signature.current) {
				signature.current = key;
				setTarget(next);
				setBox(placement);
				setMode(resolvedMode);
			}
			setLocked(hasForeignRecording(rootRef.current));
		};
		syncRef.current = sync;
		sync();
		refreshReadiness();
		document.addEventListener("focusin", sync, true);
		document.addEventListener("focusout", sync, true);
		window.addEventListener("scroll", sync, true);
		window.addEventListener("resize", sync);
		const timer = window.setInterval(sync, SYNC_MS);
		return () => {
			document.removeEventListener("focusin", sync, true);
			document.removeEventListener("focusout", sync, true);
			window.removeEventListener("scroll", sync, true);
			window.removeEventListener("resize", sync);
			window.clearInterval(timer);
			syncRef.current = () => {};
		};
	}, [refreshReadiness]);
	(0, react.useEffect)(() => {
		const element = target?.element ?? null;
		if (element === null) return void 0;
		if (expanded && mode === "field") element.setAttribute("data-g9n9n-remote-capturing", "");
		else element.removeAttribute("data-g9n9n-remote-capturing");
		return () => {
			element.removeAttribute("data-g9n9n-remote-capturing");
		};
	}, [
		target,
		expanded,
		mode
	]);
	(0, react.useLayoutEffect)(() => {
		syncRef.current();
	}, [expanded]);
	return {
		target,
		box,
		expanded,
		mode,
		locked,
		setExpanded,
		rootRef
	};
}
//#endregion
//#region src/floating/view.ts
/**
* The floating control's rendering: the official microphone in a portal, sized
* and positioned by `use-surface-control`.
*
* Nothing about the button, its capture row or its feedback is reimplemented.
*/
/** The component only uses the id to reset its capture state. */
const FIXED_SESSION = "g9n9n-remote";
/**
* Render the official microphone where the current editable needs it.
* @param props - injected speech face, synthesized readiness hooks, translator.
* @returns the portal, or null while no editable is available.
*/
function FloatingMic(props) {
	const { createRecording, transcribe, openSettings, prepare, cancelPreparation, configure, selectMicrophone, signIn, refreshReadiness, useSpeechReadiness, useMicrophoneDevice, usePluginNavigation, useAccountSignIn, t } = props;
	const { target, box, locked, setExpanded, rootRef } = useSurfaceControl(refreshReadiness);
	if (target === null || box === null) return null;
	const inputActions = {
		captureInsertion: () => target.element.isConnected ? captureSpan({
			element: target.element,
			kind: target.kind
		}) : null,
		insertText: (text, span) => insertTranscript(text, span)
	};
	const state = isBlocked() ? "broken" : verdictOf()?.state ?? "unknown";
	const badge = state === "match" ? null : (0, react.createElement)("span", {
		title: t(`badge.${state}`),
		style: {
			position: "absolute",
			top: "-2px",
			right: "-4px",
			width: "6px",
			height: "6px",
			borderRadius: "50%",
			background: state === "unknown" ? "#ffbb00" : "#e5484d",
			pointerEvents: "none"
		}
	});
	return (0, react_dom.createPortal)((0, react.createElement)("div", {
		"data-g9n9n-remote-root": "",
		ref: rootRef,
		style: {
			position: "fixed",
			left: `${box.left}px`,
			top: `${box.top}px`,
			width: `${box.width}px`,
			transform: "translateY(-50%)",
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			zIndex: 1050,
			pointerEvents: "none"
		}
	}, (0, react.createElement)("div", { style: {
		position: "relative",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		width: "100%"
	} }, [(0, react.createElement)(ErrorBoundary, {
		key: "control",
		onError: (error) => {
			markBlocked();
			report("render", error);
		}
	}, (0, react.createElement)("div", { style: {
		pointerEvents: "auto",
		width: "100%",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		boxSizing: "border-box"
	} }, (0, react.createElement)(VoiceInput, {
		sessionId: FIXED_SESSION,
		inputActions,
		locked,
		onActiveChange: setExpanded,
		createRecording,
		transcribe,
		openSettings,
		prepare,
		cancelPreparation,
		configure,
		selectMicrophone,
		useSpeechReadiness,
		useMicrophoneDevice,
		usePluginNavigation,
		useAccountSignIn,
		signIn,
		t
	}))), badge])), document.body);
}
//#endregion
//#region shared/protocol.ts
/** The failure values a page accepts; the parser rebuilds the event from this. */
const FAILURES = [
	"unavailable",
	"not-ready",
	"empty",
	"timeout",
	"failed"
];
/**
* Read a press number.
*
* Every press event carries one. A host that does not number its presses is an
* older host; 0 is what the page treats as "unpaired" rather than inventing one.
* @param value - the field as it arrived.
* @returns the number, or 0 when it is not a press number.
*/
function pressOf(value) {
	return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 0;
}
/**
* Read one event off the wire.
*
* Both halves use this: the host to check what it publishes, the page to trust
* what it receives. Unknown shapes are dropped rather than guessed at, so a host
* from a newer version cannot make an older page misbehave.
* @param line - the `data:` payload.
* @returns the event, or null when the line is not one this contract defines.
*/
function parseHostEvent(line) {
	let value;
	try {
		value = JSON.parse(line);
	} catch {
		return null;
	}
	if (value === null || typeof value !== "object") return null;
	const record = value;
	switch (record.kind) {
		case "voice": return {
			kind: "voice",
			episode: pressOf(record.episode)
		};
		case "voiceEmpty": return {
			kind: "voiceEmpty",
			episode: pressOf(record.episode)
		};
		case "transcribing": {
			const episode = pressOf(record.episode);
			if (episode === 0) return null;
			const phase = record.phase === "waking" || record.phase === "recognizing" ? record.phase : void 0;
			return {
				kind: "transcribing",
				episode,
				...phase === void 0 ? {} : { phase }
			};
		}
		case "textReady": {
			const episode = pressOf(record.episode);
			const seconds = record.seconds;
			if (episode === 0) return null;
			if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return null;
			return {
				kind: "textReady",
				episode,
				seconds
			};
		}
		case "textFailed": {
			const episode = pressOf(record.episode);
			const reason = record.reason;
			if (episode === 0) return null;
			if (typeof reason !== "string" || !FAILURES.includes(reason)) return null;
			return {
				kind: "textFailed",
				episode,
				reason
			};
		}
		case "key": {
			const key = record.key;
			const edge = record.edge;
			if (typeof key !== "string" || edge !== "down" && edge !== "up") return null;
			return {
				kind: "key",
				key,
				edge
			};
		}
		case "ping": return { kind: "ping" };
		case "voiceKey": return { kind: "voiceKey" };
		case "status": {
			const connected = typeof record.connected === "boolean" ? record.connected : void 0;
			const keys = typeof record.keys === "boolean" ? record.keys : void 0;
			const reason = typeof record.reason === "string" ? record.reason : void 0;
			const keyPath = record.keyPath === "hid" || record.keyPath === "log" || record.keyPath === "etw" ? record.keyPath : void 0;
			return {
				kind: "status",
				...connected === void 0 ? {} : { connected },
				...keys === void 0 ? {} : { keys },
				...reason === void 0 ? {} : { reason },
				...keyPath === void 0 ? {} : { keyPath }
			};
		}
		default: return null;
	}
}
//#endregion
//#region src/remote/remote-keys.ts
/**
* The event shape and its reader come from the shared contract.
*
* Defined once because the two halves have to agree: a field the host sends and
* the page rebuilds by hand is a field that silently disappears the day one side
* changes. `reason` was lost that way — the host explained every disconnect and
* the page threw the explanation away.
*/
/**
* Listening for the remote's keys in the page.
*
* The host owns the Bluetooth link and streams what it decodes; the page only
* subscribes. One long-lived connection rather than polling, because a key
* press that arrives a second late is worse than one that never arrives.
*
* A connection can also die without saying so: after a host restart the socket
* may stay half-open, the browser never fires `error`, and the page sits on a
* subscription the host has already forgotten. The host heartbeats, and silence
* is treated here as a dead stream.
*/
/** Where the host streams decoded key events. */
const KEY_EVENTS_URL = "/g9n9n-remote/events";
/**
* The same stream, addressed to one page.
*
* The host sends a press's words to one page only, so it has to know which
* connection belongs to which page. The id is the page's own, generated when the
* plugin mounts; two tabs are two pages, and that is the point.
* @param pageId - the page's id.
* @returns the stream URL.
*/
function eventsUrl(pageId) {
	return `${KEY_EVENTS_URL}?page=${encodeURIComponent(pageId)}`;
}
/** Production timings. */
const DEFAULT_LIMITS = {
	retryMs: 3e3,
	silenceMs: 45e3,
	checkMs: 1e4
};
const parseEvent = parseHostEvent;
/**
* Subscribe to the host's key stream.
*
* Every reason to lose the stream — an error, a silence, a teardown — goes
* through one path, so none of them can leak a socket or an interval.
* @param onEvent - receives every decoded event.
* @param onStatus - receives connection changes, including failed attempts.
* @param pageId - this page's id, so the host can address it alone.
* @param limits - timings; the defaults are the production ones.
* @returns the unsubscribe function.
*/
function watchRemoteKeys(onEvent, onStatus, pageId, limits = DEFAULT_LIMITS) {
	let source = null;
	let retry = null;
	let watchdog = null;
	/** When the stream last said anything, heartbeat included. */
	let lastSeen = 0;
	let closed = false;
	const stopWatchdog = () => {
		if (watchdog !== null) clearInterval(watchdog);
		watchdog = null;
	};
	const schedule = () => {
		if (closed) return;
		if (retry !== null) clearTimeout(retry);
		retry = setTimeout(connect, limits.retryMs);
	};
	/**
	* Drop the current stream and arrange another.
	*/
	const drop = () => {
		stopWatchdog();
		const dead = source;
		source = null;
		try {
			dead?.close();
		} catch {}
		onStatus(false);
		schedule();
	};
	const connect = () => {
		if (closed) return;
		let opened;
		try {
			opened = new EventSource(eventsUrl(pageId));
		} catch {
			onStatus(false);
			return;
		}
		source = opened;
		lastSeen = Date.now();
		opened.onopen = () => {
			lastSeen = Date.now();
			onStatus(true);
		};
		opened.onmessage = (message) => {
			lastSeen = Date.now();
			const event = parseEvent(message.data);
			if (event !== null) onEvent(event);
		};
		opened.onerror = () => {
			if (source === opened) drop();
		};
		watchdog = setInterval(() => {
			if (closed || source !== opened) return;
			if (Date.now() - lastSeen < limits.silenceMs) return;
			drop();
		}, limits.checkMs);
	};
	connect();
	return () => {
		closed = true;
		if (retry !== null) clearTimeout(retry);
		retry = null;
		stopWatchdog();
		const open = source;
		source = null;
		try {
			open?.close();
		} catch {}
	};
}
//#endregion
//#region src/remote/remote-page.ts
/**
* This page's identity, and whether it is the one in front.
*
* A press's words go to one window, because two tabs writing the same sentence
* into two different fields is not twice as useful. The host cannot see the
* window's focus — that is a fact only the page has — so the page reports it,
* under an id it makes up for itself. The id is the page's own and is dropped
* when the page stops: two tabs are two pages, and a reload is a third.
*
* Reporting is best effort by design. The host may not be mounted yet, the route
* may be about to disappear, and a failure here must never affect dictation: the
* host falls back to the page that connected last, which is still usable.
*/
/** Where the host records which page is in front. */
const FOCUS_URL = "/g9n9n-remote/focus";
/**
* Make up an id for this page.
*
* `randomUUID` needs a secure context, which `ws://` and plain `http://` on a
* non-localhost origin do not provide, so the fallback matters in a real install
* rather than only in old browsers.
* @returns an id the host's route accepts.
*/
function pageId() {
	try {
		const uuid = crypto.randomUUID();
		if (typeof uuid === "string" && uuid.length > 0) return uuid;
	} catch {}
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
/**
* Observe this page.
* @returns the id to address the page by, and how to start and stop reporting.
*/
function createPage() {
	const id = pageId();
	let attached = false;
	/**
	* Report the current focus, ignoring a host that is not there.
	* @param focused - whether this page is the one in front.
	*/
	const report = (focused) => {
		try {
			fetch(`${FOCUS_URL}?page=${encodeURIComponent(id)}&focused=${focused ? "1" : "0"}`, { method: "POST" }).catch(() => {});
		} catch {}
	};
	/** @returns whether this page is in front right now. */
	const hasFocus = () => {
		try {
			return document.hasFocus();
		} catch {
			return false;
		}
	};
	const onFocus = () => {
		report(true);
	};
	const onBlur = () => {
		report(false);
	};
	const onVisibility = () => {
		if (document.visibilityState === "hidden") {
			report(false);
			return;
		}
		if (hasFocus()) report(true);
	};
	return {
		id,
		/**
		* Start observing, and report where this page stands.
		*
		* Safe to call again: the listeners are attached once, and the report is
		* repeated. That is how a reconnected stream recovers a focus report the
		* host never saw — after it was reloaded, or before its route existed.
		*/
		start() {
			if (!attached) {
				attached = true;
				window.addEventListener("focus", onFocus);
				window.addEventListener("blur", onBlur);
				document.addEventListener("visibilitychange", onVisibility);
			}
			report(hasFocus());
		},
		/** Stop observing, and tell the host this page is no longer in front. */
		stop() {
			if (attached) {
				attached = false;
				window.removeEventListener("focus", onFocus);
				window.removeEventListener("blur", onBlur);
				document.removeEventListener("visibilitychange", onVisibility);
			}
			report(false);
		}
	};
}
//#endregion
//#region src/remote/remote-status.ts
/** How many events are kept; older ones say nothing new. */
const LIMIT = 8;
/** The recent outcomes, newest first. */
const events = [];
/**
* Record one event.
* @param level - how much it matters.
* @param key - locale key describing what happened.
*/
function recordRemoteEvent(level, key) {
	events.unshift({
		at: Date.now(),
		level,
		key
	});
	if (events.length > LIMIT) events.length = LIMIT;
}
//#endregion
//#region src/components/pill.ts
/**
* Find the pill with one id, or create it.
*
* A node may outlive the module variable after a reload, so the DOM is asked
* first; a node with the id but not this shape is a leftover worth replacing
* rather than reusing.
* @param id - the element id.
* @param style - the inline style the pill carries.
* @returns the pill, whether adopted or created.
*/
function ensurePill(id, style) {
	const existing = document.getElementById(id);
	if (existing !== null) {
		const dot = existing.firstElementChild;
		const text = existing.lastElementChild;
		if (dot instanceof HTMLElement && text instanceof HTMLElement && dot !== text) return {
			node: existing,
			dot,
			text
		};
		existing.remove();
	}
	const node = document.createElement("div");
	node.id = id;
	node.setAttribute("role", "status");
	node.setAttribute("aria-live", "polite");
	node.setAttribute("style", style);
	const dot = document.createElement("span");
	const text = document.createElement("span");
	node.append(dot, text);
	document.body.appendChild(node);
	return {
		node,
		dot,
		text
	};
}
/**
* Remove one pill.
*
* The pill is the dot's parent; removing one level further would take the body
* with it, so the parent is named rather than walked to.
* @param pill - the pill to take down.
*/
function removePill(pill) {
	pill.dot.parentElement?.remove();
}
//#endregion
//#region src/remote/remote-indicator.ts
/**
* The remote's recording badge.
*
* The page cannot see the remote's microphone: its audio never enters the
* browser, so the official capture row — which is driven by a MediaRecorder —
* has nothing to show. This is the one piece of feedback that tells the user
* the remote is listening; it draws nothing and captures nothing, so it cannot
* touch the system microphone the other path owns.
*
* The badge is owned here rather than by each caller. A badge that a caller had
* to remember to remove would eventually be left behind by a caller that was
* itself torn down mid-recording, and a leftover node would then make every later
* attempt believe a recording was already showing.
*/
/** Where the badge is placed: fixed, bottom centre, above the composer. */
const STYLE$1 = [
	"position:fixed",
	"left:50%",
	"bottom:96px",
	"transform:translateX(-50%)",
	"z-index:2147483000",
	"display:flex",
	"align-items:center",
	"gap:8px",
	"padding:8px 14px",
	"border-radius:999px",
	"background:rgba(24,24,27,0.92)",
	"color:#fff",
	"font:500 13px/1.2 system-ui,sans-serif",
	"box-shadow:0 6px 20px rgba(0,0,0,0.28)",
	"pointer-events:none",
	"user-select:none"
].join(";");
/** The pulsing dot, keyed on its own animation so a second mount cannot stack. */
const KEYFRAMES = "g9n9n-remote-recording";
/** The element id, which is also what makes a second mount findable. */
const ID = "g9n9n-remote-recording";
/** Colour of the dot: red while listening, amber while recognising. */
const DOT_COLOUR = {
	recording: "#ef4444",
	transcribing: "#d29922"
};
/** The badge currently on screen, if any. */
let mounted = null;
/**
* Write the identity out once.
*/
function ensureStyle() {
	if (document.getElementById("g9n9n-remote-recording-style") !== null) return;
	const style = document.createElement("style");
	style.id = "g9n9n-remote-recording-style";
	style.textContent = `@keyframes ${KEYFRAMES}{0%,100%{opacity:1}50%{opacity:.25}}`;
	document.head.appendChild(style);
}
/**
* Show the badge, or update the one already showing.
*
* Calling this twice is not an error and does not stack: the second call changes
* the label and colour of the badge that exists, which is exactly what the
* transition from listening to recognising is. That idempotence is the point —
* the previous version returned a do-nothing remover when a badge was already
* mounted, so one that outlived its owner made the badge permanent.
* @param label - text to display, already translated.
* @param phase - whether the remote is still listening or the words are being
*   recognised; only the dot changes, so the two read as one continuous state.
* @returns a function that clears the badge; safe to call more than once.
*/
function showRecording(label, phase = "recording") {
	if (typeof document === "undefined") return () => {};
	ensureStyle();
	mounted ??= ensurePill(ID, STYLE$1);
	const { dot, text } = mounted;
	dot.setAttribute("style", [
		"width:8px",
		"height:8px",
		"border-radius:50%",
		`background:${DOT_COLOUR[phase]}`,
		`animation:${KEYFRAMES} 1.1s ease-in-out infinite`
	].join(";"));
	text.textContent = label;
	const own = mounted;
	let removed = false;
	return () => {
		if (removed) return;
		removed = true;
		removePill(own);
		if (mounted === own) mounted = null;
	};
}
/**
* Clear the badge without being handed a remover.
*
* Teardown paths need this: an effect being disposed knows a badge may be up but
* no longer holds the handle that was returned when it was shown.
*/
function clearRecording() {
	if (mounted === null) return;
	const own = mounted;
	mounted = null;
	removePill(own);
}
/**
* The one-line message a dictation owes the user when it produced no words.
*
* It is drawn as the same pill as the badge — same shape, size, colours and
* place, one step higher so the two never overlap — because it is the same kind
* of statement: what the remote is doing with this press. A bordered box of its
* own read as a different feature, and a message that looks like another feature
* is one people learn to ignore.
*/
/** The notice's element id, separate from the badge so both can exist. */
const NOTICE_ID = "g9n9n-remote-notice";
/** Same pill, lifted clear of the badge. */
const NOTICE_STYLE = STYLE$1.replace("bottom:96px", "bottom:148px");
/** How long a message stays before it takes itself down. */
const NOTICE_MS = 4e3;
const NOTICE_DOT = {
	info: "#a1a1aa",
	error: "#ef4444"
};
/** The message currently on screen, if any. */
let notice = null;
/** The pending removal, so a second message restarts the clock instead of stacking. */
let noticeTimer = null;
/**
* Remove the message, if one is showing.
*
* Safe from any teardown path: an effect being disposed knows a message may be
* up but no longer holds anything that owns it.
*/
function clearNotice() {
	if (noticeTimer !== null) {
		clearTimeout(noticeTimer);
		noticeTimer = null;
	}
	const own = notice;
	notice = null;
	if (own !== null) removePill(own);
}
/**
* Show one sentence, replacing whatever was there.
* @param label - the sentence, already translated.
* @param level - a failure is drawn differently from a remark.
*/
function showNotice(label, level = "info") {
	if (typeof document === "undefined" || typeof document.getElementById !== "function") return;
	notice ??= ensurePill(NOTICE_ID, NOTICE_STYLE);
	const { dot, text } = notice;
	dot.setAttribute("style", `width:8px;height:8px;border-radius:50%;background:${NOTICE_DOT[level]}`);
	text.textContent = label;
	if (noticeTimer !== null) clearTimeout(noticeTimer);
	noticeTimer = setTimeout(() => {
		clearNotice();
	}, NOTICE_MS);
}
//#endregion
//#region src/remote/remote-text.ts
/**
* Claiming the words the host produced for one press.
*
* The audio never reaches the page any more: the host records and recognizes it,
* and what is left is a sentence waiting to be taken. Taking is atomic on the
* host — the text is removed when it is read — so "exactly once" is decided
* there rather than by making the page careful. What this file adds is the two
* answers a caller must tell apart: nothing there yet (probably already taken,
* or older than the age limit), and the host could not be asked at all.
*/
/** Where the host hands over one finished transcript. */
const TEXT_URL = "/g9n9n-remote/text";
/**
* Claim the text of one press.
* @param episode - the press to claim, as the host numbered it.
* @param signal - cancellation; an aborted claim is reported as unreachable.
* @returns the transcript, or why there is none.
*/
async function claimText(episode, signal) {
	let response;
	try {
		response = await fetch(`${TEXT_URL}?episode=${episode}`, {
			method: "POST",
			signal
		});
	} catch {
		return "unavailable";
	}
	if (!response.ok) return "unavailable";
	let reply;
	try {
		reply = await response.json();
	} catch {
		return "unavailable";
	}
	if (reply === null || typeof reply !== "object") return "unavailable";
	const record = reply;
	if (record.ok !== true) return "not-ready";
	if (typeof record.text !== "string") return "not-ready";
	const claimed = typeof record.episode === "number" && Number.isInteger(record.episode) && record.episode > 0 ? record.episode : episode;
	const seconds = typeof record.seconds === "number" && Number.isFinite(record.seconds) ? record.seconds : 0;
	const reason = typeof record.reason === "string" ? record.reason : "remote";
	return {
		episode: claimed,
		text: record.text,
		seconds,
		reason
	};
}
//#endregion
//#region src/remote/dictation.ts
/**
* How long one claim may take.
*
* Claiming is a local request for data that already exists, so this only ever
* fires when the host is gone. It exists because claims are serialized: a claim
* that never settled would hold every later sentence behind it.
*/
const CLAIM_TIMEOUT_MS = 1e4;
/**
* The locale key for one failure.
* @param reason - what the host reported.
* @returns the key of a sentence to show.
*/
function keyOf(reason) {
	switch (reason) {
		case "unavailable": return "speech_missing";
		case "not-ready": return "speech_not_ready";
		case "empty": return "remote_mic_empty";
		case "timeout": return "remote_mic_timeout";
		case "failed": return "speech_failed";
	}
}
/**
* A deadline for one claim, when the runtime can make one.
* @returns a signal that aborts after {@link CLAIM_TIMEOUT_MS}, or undefined.
*/
function claimDeadline() {
	try {
		return typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(CLAIM_TIMEOUT_MS) : void 0;
	} catch {
		return;
	}
}
/**
* Start receiving the remote's dictation.
* @param deps - what the page supplies.
* @returns how to report each step of a press, and how to tear down.
*/
function createDictation(deps) {
	const { t, span, record, notify } = deps;
	/** The caret each press belongs to, captured when the key went down. */
	const spans = /* @__PURE__ */ new Map();
	/** Presses whose claim is queued or running, so a repeated notice is harmless. */
	const inFlight = /* @__PURE__ */ new Set();
	/** The newest press this page has heard about. */
	let latest = 0;
	/** Whether the owner has gone away; an answer after that is nobody's. */
	let stopped = false;
	/** Claims, in press order: each waits for the one before it. */
	let chain = Promise.resolve();
	/**
	* Say something once, to diagnostics and to the user.
	* @param level - whether it is a failure.
	* @param key - the locale key of the sentence.
	*/
	const say = (level, key) => {
		record(level, key);
		notify(level, key);
	};
	/**
	* Claim one press's text and insert it.
	* @param episode - the press to claim.
	* @param replayed - whether this page never saw the press itself.
	*/
	const deliver = async (episode, replayed) => {
		try {
			if (stopped) return;
			const claimed = await claimText(episode, claimDeadline());
			if (stopped) return;
			if (claimed === "not-ready") return;
			if (claimed === "unavailable") {
				say("error", "remote_dictation_failed");
				return;
			}
			const target = spans.get(episode) ?? null;
			let inserted = false;
			try {
				inserted = insertTranscript(claimed.text, target);
			} catch {
				inserted = false;
			}
			if (!inserted) {
				say("error", "remote_insert_failed");
				return;
			}
			if (claimed.reason === "ended") say("info", "remote_link_lost");
			if (replayed) say("info", "remote_replay");
		} finally {
			spans.delete(episode);
			inFlight.delete(episode);
		}
	};
	return {
		/**
		* The remote started recording this press.
		* @param episode - the press's number.
		*/
		voice(episode) {
			latest = episode;
			spans.set(episode, span());
			showRecording(t("remote_recording"), "recording");
		},
		/**
		* The recording ended and the host is recognizing it.
		* @param episode - the press's number.
		* @param phase - whether the recognizer is still loading or working.
		*/
		transcribing(episode, phase) {
			if (episode !== latest) return;
			showRecording(t(phase === "waking" ? "remote_waking" : "remote_transcribing"), "transcribing");
		},
		/**
		* The press carried no audio.
		* @param episode - the press's number.
		*/
		empty(episode) {
			if (episode === latest) clearRecording();
			spans.delete(episode);
			record("info", "remote_mic_empty");
		},
		/**
		* The host produced no words, and said why.
		* @param episode - the press's number.
		* @param reason - why it produced none.
		*/
		failed(episode, reason) {
			if (episode === latest) clearRecording();
			spans.delete(episode);
			say(reason === "empty" ? "info" : "error", keyOf(reason));
		},
		/**
		* The words are ready to be claimed.
		* @param episode - the press whose text is waiting.
		*/
		ready(episode) {
			if (inFlight.has(episode)) return;
			const replayed = !spans.has(episode);
			inFlight.add(episode);
			if (episode === latest) clearRecording();
			chain = chain.then(() => deliver(episode, replayed)).catch(() => {});
		},
		/** Abandon everything: the owner is going away. */
		stop() {
			stopped = true;
			clearRecording();
			spans.clear();
			inFlight.clear();
		}
	};
}
//#endregion
//#region src/remote/caret-ops.ts
/**
* The editing primitives the remote's keys drive.
*
* A remote is a pointing device for a text conversation: it moves the caret,
* deletes a character, scrolls the message list. Everything here touches the
* document; nothing here decides which key means what — key-actions.ts does.
*
* Two rules keep this honest. First, the caret is moved through
* `Selection.modify` rather than by dispatching arrow keys: a synthetic key
* would bubble to the page, where the trigger engine would treat it as a
* shortcut and start a whole dictation — repeated presses then stack captures
* until the tab dies. Second, nothing here walks the editor's text: a range
* comparison answers "at an end?" in constant time, while serialising the
* contents grows with the conversation.
*/
/**
* Delete one character before the caret.
*
* Not a synthetic Backspace: a rich editor decides for itself whether to honour
* an untrusted key event, and the ones here do not — the key silently did
* nothing. `execCommand('delete')` is the same primitive the transcript path
* already uses to write text, so it reaches the editor's own model instead of
* guessing at it. The event the command fires keeps the current key marking,
* so it still cannot be mistaken for the user typing.
*/
function deleteBackward() {
	const active = document.activeElement;
	if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
		const start = active.selectionStart ?? active.value.length;
		const end = active.selectionEnd ?? start;
		if (start === 0 && end === 0) return;
		const from = start === end ? start - 1 : start;
		if (!writeFieldValue(active, active.value.slice(0, from) + active.value.slice(end))) return;
		try {
			active.setSelectionRange(from, from);
		} catch {}
		notifyFieldValue(active);
		return;
	}
	const target = (active instanceof Element ? active.closest("[contenteditable=\"true\"], [contenteditable=\"\"]") : null) ?? active;
	if (!(target instanceof HTMLElement)) return;
	const before = target.innerText ?? target.textContent ?? "";
	const event = new InputEvent("beforeinput", {
		inputType: "deleteContentBackward",
		bubbles: true,
		cancelable: true,
		composed: true
	});
	Object.defineProperty(event, "g9n9nSynthetic", { value: true });
	target.dispatchEvent(event);
	if ((target.innerText ?? target.textContent ?? "") === before) try {
		document.execCommand("delete", false);
	} catch {}
}
/**
* Focus a target so caret operations have somewhere to land.
*
* Focus is not enough for a rich editor: Lexical reconciles its selection on the
* frame after it gains focus, and a caret move issued before that is discarded.
* @returns the focused element, or null when there is nothing to focus.
*/
function focusTarget() {
	const focused = classify(document.activeElement);
	if (focused !== null) return focused.element;
	const target = liveTarget();
	if (target === null) return null;
	try {
		target.element.focus({ preventScroll: true });
	} catch {
		return null;
	}
	return target.element;
}
/**
* Move the caret with the selection API.
*
* `modify` is what a caret is for: it moves without producing any event, so the
* page can never react to its own movement. Boundaries are handled by the caller,
* because the browser clamps at the ends instead of wrapping.
* @param direction - which way the caret should travel.
* @param unit - `character` for left and right, `line` for up and down.
* @param extend - whether to extend the selection instead of moving it.
* @returns whether the selection was moved.
*/
function moveCaret(direction, unit, extend = false) {
	const selection = document.getSelection();
	if (selection === null) return false;
	const modify = selection.modify;
	if (typeof modify !== "function") return false;
	try {
		modify.call(selection, extend ? "extend" : "move", direction, unit);
		return true;
	} catch {
		return false;
	}
}
/**
* The editor the caret is inside, if any.
* @returns the contenteditable root, or null.
*/
function caretEditor() {
	const selection = document.getSelection();
	if (selection === null || selection.rangeCount === 0) return null;
	const node = selection.getRangeAt(0).startContainer;
	return (node instanceof Element ? node : node.parentElement)?.closest("[contenteditable=\"true\"], [contenteditable=\"\"]") ?? null;
}
/**
* Whether the caret sits at one end of its editor.
*
* A range comparison answers this without touching the text, so the cost does not
* grow with the length of the conversation.
* @param where - which end to test.
* @returns whether the caret is there, or null when there is no caret to test.
*/
function atEdge(where) {
	const selection = document.getSelection();
	if (selection === null || selection.rangeCount === 0) return null;
	const editor = caretEditor();
	if (editor === null) return null;
	const caret = selection.getRangeAt(0);
	const edge = document.createRange();
	edge.selectNodeContents(editor);
	if (where === "start") {
		edge.setEnd(caret.startContainer, caret.startOffset);
		return edge.toString().length === 0;
	}
	edge.setStart(caret.endContainer, caret.endOffset);
	return edge.toString().length === 0;
}
/**
* Put the caret at one end of an editor.
* @param atEnd - true for the end, false for the start.
*/
function caretToEdge(atEnd) {
	const editor = caretEditor();
	const selection = document.getSelection();
	if (editor === null || selection === null) return;
	const range = document.createRange();
	range.selectNodeContents(editor);
	range.collapse(!atEnd);
	selection.removeAllRanges();
	selection.addRange(range);
}
/**
* Scroll the nearest scrollable ancestor, or the window.
*
* The message list is its own scroll container, so `window.scrollBy` alone would
* move the wrong thing whenever the list has focus.
* @param delta - pixels to move; negative goes up.
*/
function scrollBy(delta) {
	let node = document.activeElement instanceof Element ? document.activeElement : null;
	while (node !== null && node !== document.body && node !== document.documentElement) {
		const style = getComputedStyle(node);
		if ((style.overflowY === "auto" || style.overflowY === "scroll") && node.scrollHeight > node.clientHeight) {
			node.scrollBy({
				top: delta,
				behavior: "auto"
			});
			return;
		}
		node = node.parentElement;
	}
	window.scrollBy({
		top: delta,
		behavior: "auto"
	});
}
/**
* Delete one character before the caret, in whatever is being edited.
*
* Focus first: a remote press arrives while the eye is on the conversation, and
* a caret operation with nothing focused would land nowhere. The frame of grace
* is for rich editors, which install their own selection after gaining focus.
*/
function deleteOneCharacter() {
	if (focusTarget() === null) return;
	requestAnimationFrame(() => {
		deleteBackward();
	});
}
//#endregion
//#region src/input/synthetic.ts
/**
* The one way this plugin fakes a key press.
*
* Three places dispatch a key the user did not type: a recorded binding, a
* fixed key's fallback when the selection API cannot move, and OK on a card's
* field. Every one of them has to carry the same marker, because the trigger
* engine ignores marked events — without it the page would treat the plugin's
* own output as user input and fire the shortcut that produced it.
*/
/** The property the trigger engine checks. */
const SYNTHETIC = "g9n9nSynthetic";
/**
* Dispatch one synthetic key event.
* @param target - the element to dispatch on.
* @param type - keydown or keyup.
* @param init - the KeyboardEvent init; `key` and `code` travel here.
*/
function syntheticKeyEvent(target, type, init) {
	const event = new KeyboardEvent(type, init);
	Object.defineProperty(event, SYNTHETIC, { value: true });
	target.dispatchEvent(event);
}
/**
* Press and release one synthetic key.
* @param target - the element to dispatch on.
* @param init - the KeyboardEvent init; `key` and `code` travel here.
*/
function dispatchSyntheticKey(target, init) {
	syntheticKeyEvent(target, "keydown", init);
	syntheticKeyEvent(target, "keyup", init);
}
//#endregion
//#region src/input/submit.ts
/**
* Submit, exactly as pressing Enter would.
*
* The trigger exists so a remote or a mouse can finish what dictation started;
* it therefore reproduces the key rather than guessing which button the user
* meant. A synthetic Enter reaches the same handlers a real one does, including
* React's delegated listeners.
*/
/** The key sequence a submit reproduces. */
const ENTER = {
	key: "Enter",
	code: "Enter",
	bubbles: true,
	cancelable: true,
	composed: true
};
/**
* Resolve the editable that should receive Enter.
*
* The focused field wins because that is where a real Enter would land; the
* visible surface's field is the fallback for the case where focus wandered to
* a button after dictation inserted its text.
* @returns the editable, or null when there is nothing to submit into.
*/
function submitTarget() {
	const focused = classify(document.activeElement);
	if (focused !== null) return focused.element;
	const active = document.activeElement;
	if (active instanceof Element && active.closest(SELECTORS.composer) !== null) {
		const input = composerEditable(active.closest(SELECTORS.composer));
		if (input !== null) return input;
	}
	const surface = findSurface();
	if (surface !== null) return surface.field;
	if (document.querySelector(SELECTORS.settings) !== null || document.querySelector(SELECTORS.platform) !== null) return null;
	return composerEditable(document.querySelector(SELECTORS.composer));
}
/**
* Find the node the composer's key handler listens on.
*
* Lexical attaches its root listener to the contenteditable it creates, which
* can sit inside the marked wrapper; dispatching on the wrapper would never
* reach it, because the event only bubbles upwards.
* @param card - the composer card, or null when it is not rendered.
* @returns the editable root, or null.
*/
function composerEditable(card) {
	if (card === null) return null;
	const editable = card.querySelector("[contenteditable=\"true\"], [contenteditable=\"\"]");
	if (editable instanceof HTMLElement) return editable;
	const marked = card.querySelector(SELECTORS.composerInput);
	return marked instanceof HTMLElement ? marked : null;
}
/**
* Send one Enter key sequence to an element.
* @param element - the editable that receives it.
*/
function dispatchEnter(element) {
	for (const type of ["keydown", "keyup"]) {
		const event = new KeyboardEvent(type, ENTER);
		Object.defineProperty(event, "keyCode", { get: () => 13 });
		Object.defineProperty(event, "which", { get: () => 13 });
		element.dispatchEvent(event);
	}
}
/**
* Plan the submit action.
* @returns the action to run, or null while a capture is in progress or when no
* editable can take the key.
*/
function planSubmit() {
	if (composerControl.state() === "recording" || floatingControl.state() === "recording") return null;
	const target = submitTarget();
	note({ submit: {
		target: target === null ? null : target.tagName + (target.closest(SELECTORS.composer) === null ? ":field" : ":composer"),
		recording: composerControl.state() === "recording" || floatingControl.state() === "recording"
	} });
	return target === null ? null : () => dispatchEnter(target);
}
//#endregion
//#region src/trigger/expression.ts
const MODIFIER_NAMES = {
	ctrl: "ctrl",
	control: "ctrl",
	alt: "alt",
	option: "alt",
	shift: "shift",
	meta: "meta",
	cmd: "meta",
	command: "meta",
	super: "meta",
	win: "meta"
};
const MOUSE_BUTTONS = {
	back: 3,
	forward: 4,
	middle: 1,
	"3": 3,
	"4": 4
};
/** Key names whose browser spelling is not the single character the user typed. */
const NAMED_CODES = {
	space: "Space",
	enter: "Enter",
	esc: "Escape",
	escape: "Escape",
	tab: "Tab",
	backspace: "Backspace",
	delete: "Delete",
	insert: "Insert",
	home: "Home",
	end: "End",
	pageup: "PageUp",
	pagedown: "PageDown",
	arrowup: "ArrowUp",
	arrowdown: "ArrowDown",
	arrowleft: "ArrowLeft",
	arrowright: "ArrowRight",
	slash: "Slash",
	comma: "Comma",
	period: "Period",
	backslash: "Backslash",
	backquote: "Backquote",
	minus: "Minus",
	equal: "Equal",
	semicolon: "Semicolon",
	quote: "Quote",
	bracketleft: "BracketLeft",
	bracketright: "BracketRight"
};
/** Punctuation the user types as itself rather than by name. */
const PUNCTUATION = {
	",": "Comma",
	".": "Period",
	"/": "Slash",
	"\\": "Backslash",
	"`": "Backquote",
	"-": "Minus",
	"=": "Equal",
	";": "Semicolon",
	"'": "Quote",
	"[": "BracketLeft",
	"]": "BracketRight"
};
/**
* Normalize one key token to `KeyboardEvent.code`.
* @param token - token from the configuration.
* @returns the code, or null when the token is not a key this plugin knows.
*/
function codeOf(token) {
	const lower = token.toLowerCase();
	const named = NAMED_CODES[lower] ?? PUNCTUATION[token];
	if (named !== void 0) return named;
	if (/^f([1-9]|1[0-9]|2[0-4])$/u.test(lower)) return token.toUpperCase();
	if (/^[a-z]$/u.test(lower)) return `Key${lower.toUpperCase()}`;
	if (/^numpad[a-z0-9]+$/u.test(lower)) return token;
	if (/^[0-9]$/u.test(lower)) return `Digit${lower}`;
	if (lower.startsWith("media")) return token;
	return null;
}
/**
* Parse one trigger expression.
* @param text - e.g. `Ctrl+Shift+Space`, `Mouse:Back`, `MediaPlayPause`.
* @returns the trigger, or null when the expression is not usable.
*/
function parseTrigger(text) {
	const trimmed = text.trim();
	if (trimmed === "") return null;
	const mouse = /^mouse:(.+)$/iu.exec(trimmed);
	if (mouse !== null) {
		const button = MOUSE_BUTTONS[mouse[1].trim().toLowerCase()];
		return button === void 0 ? null : {
			kind: "mouse",
			button
		};
	}
	const parts = trimmed.split("+").map((part) => part.trim()).filter((part) => part !== "");
	const keyPart = parts[parts.length - 1];
	if (keyPart === void 0) return null;
	const code = codeOf(keyPart);
	if (code === null) return null;
	const modifiers = {
		ctrl: false,
		alt: false,
		shift: false,
		meta: false
	};
	for (const part of parts.slice(0, -1)) {
		const modifier = MODIFIER_NAMES[part.toLowerCase()];
		if (modifier === void 0) return null;
		modifiers[modifier] = true;
	}
	if (!/^(Media|F\d)/iu.test(code) && !modifiers.ctrl && !modifiers.alt && !modifiers.shift && !modifiers.meta) return null;
	return {
		kind: "key",
		code,
		...modifiers
	};
}
/**
* Parse a configured list, dropping unusable entries.
* @param values - trigger expressions.
* @returns the parsed triggers.
*/
function parseTriggers(values) {
	const parsed = [];
	for (const value of values) {
		const trigger = parseTrigger(value);
		if (trigger !== null) parsed.push(trigger);
	}
	return parsed;
}
/**
* Whether a keyboard event matches one trigger.
* @param trigger - parsed trigger.
* @param event - the keydown.
* @returns whether it matches on code and modifiers.
*/
function matchesKey(trigger, event) {
	if (trigger.kind !== "key") return false;
	const key = event.key ?? "";
	if (!(event.code !== "" ? event.code === trigger.code : key !== "" && key === trigger.code)) return false;
	return event.ctrlKey === trigger.ctrl && event.altKey === trigger.alt && event.shiftKey === trigger.shift && event.metaKey === trigger.meta;
}
/**
* Whether a mouse event matches one trigger.
* @param trigger - parsed trigger.
* @param event - the mousedown.
* @returns whether it matches the configured button.
*/
function matchesMouse(trigger, event) {
	return trigger.kind === "mouse" && event.button === trigger.button;
}
/** Modifier keys produce no expression of their own. */
const MODIFIER_CODES = new Set([
	"ShiftLeft",
	"ShiftRight",
	"ControlLeft",
	"ControlRight",
	"AltLeft",
	"AltRight",
	"MetaLeft",
	"MetaRight"
]);
/**
* Describe a captured event as a configuration expression.
* @param event - the keydown or mousedown that was captured.
* @returns the expression, or null for a bare modifier or an unusable event.
*/
function expressionOf(event) {
	if ("button" in event) {
		if (event.button === 3) return "Mouse:Back";
		if (event.button === 4) return "Mouse:Forward";
		return null;
	}
	if (MODIFIER_CODES.has(event.code)) return null;
	const tokens = [];
	if (event.ctrlKey) tokens.push("Ctrl");
	if (event.altKey) tokens.push("Alt");
	if (event.shiftKey) tokens.push("Shift");
	if (event.metaKey) tokens.push("Meta");
	const code = event.code;
	if (code === "") return null;
	const token = code.startsWith("Key") ? code.slice(3) : code.startsWith("Digit") ? code.slice(5) : code;
	tokens.push(token);
	const expression = tokens.join("+");
	return parseTrigger(expression) === null ? null : expression;
}
//#endregion
//#region src/remote/key-bindings.ts
/**
* Which keys the user has bound, and to what.
*
* Six keys carry no fixed meaning, so the page lets the user record a
* combination for each and stores it beside the trigger lists. The text form is
* the same one `trigger/expression.ts` parses, so there is one vocabulary for
* "a key combination" in this plugin rather than two that drift apart.
*/
const BINDINGS_KEY = "dsh.g9n9n-remote.key-bindings";
/** Keys the plugin leaves alone, stored beside the bindings. */
const IGNORED_KEY = "dsh.g9n9n-remote.key-ignored";
/** Keys with no fixed behaviour; the user decides what each does. */
const BINDABLE_KEYS = [
	"home",
	"mute",
	"youtube",
	"netflix",
	"input",
	"power"
];
/**
* Every key the kernel reports over HID.
*
* The voice key is deliberately absent: it travels over ATVV rather than HID,
* and which microphone it drives is the microphone switch's decision.
*/
const HID_KEYS = [
	"up",
	"down",
	"left",
	"right",
	"ok",
	"back",
	"volume_up",
	"volume_down",
	...BINDABLE_KEYS
];
/** The defaults the bindable keys fall back to. */
const KEY_DEFAULTS = {
	youtube: {
		kind: "action",
		action: "backspace"
	},
	netflix: {
		kind: "expression",
		expression: "Shift+Enter"
	}
};
/**
* Read the default for one key.
* @param key - the remote key.
* @returns its default, or undefined when a key without one is cleared.
*/
function defaultOf(key) {
	return KEY_DEFAULTS[key];
}
/**
* Read the stored bindings.
* @returns key to expression, or an empty map when nothing is stored.
*/
function loadKeyBindings() {
	try {
		const raw = JSON.parse(localStorage.getItem(BINDINGS_KEY) ?? "{}");
		if (raw === null || typeof raw !== "object") return {};
		const out = {};
		for (const [key, value] of Object.entries(raw)) if (typeof value === "string" && value.trim() !== "") out[key] = value;
		return out;
	} catch {
		return {};
	}
}
/**
* Persist the bindings.
* @param bindings - key to expression.
*/
function saveKeyBindings(bindings) {
	try {
		localStorage.setItem(BINDINGS_KEY, JSON.stringify(bindings));
	} catch {}
}
/**
* Set one key's binding, or clear it when the expression is empty.
* @param key - the remote key.
* @param expression - the combination, or an empty string to unbind.
* @returns the new bindings.
*/
function withBinding(bindings, key, expression) {
	const next = { ...bindings };
	if (expression.trim() === "") delete next[key];
	else next[key] = expression;
	return next;
}
/**
* Read the keys the user left to the system.
* @returns the key ids, or an empty list when nothing is stored.
*/
function loadIgnoredKeys() {
	try {
		const raw = JSON.parse(localStorage.getItem(IGNORED_KEY) ?? "[]");
		if (!Array.isArray(raw)) return [];
		return raw.filter((entry) => typeof entry === "string" && entry.trim() !== "");
	} catch {
		return [];
	}
}
/**
* Persist the keys the plugin should leave alone.
* @param keys - key ids.
*/
function saveIgnoredKeys(keys) {
	try {
		localStorage.setItem(IGNORED_KEY, JSON.stringify([...keys]));
	} catch {}
}
/**
* Set one key's pass-through state.
* @param keys - the current list.
* @param key - the remote key.
* @param ignored - whether the plugin should stop handling it.
* @returns the new list, without duplicates.
*/
function withIgnored(keys, key, ignored) {
	const rest = keys.filter((entry) => entry !== key);
	return ignored ? [...rest, key] : rest;
}
/**
* Whether the plugin should leave one key alone.
* @param key - the remote key that went down.
* @param keys - the stored list.
* @returns whether the key is the system's.
*/
function isIgnored(key, keys) {
	return keys.includes(key);
}
/**
* Parse a binding into the trigger it describes.
* @param expression - the stored text.
* @returns the trigger, or null when it cannot be parsed.
*/
function triggerOf(expression) {
	return parseTrigger(expression);
}
/**
* Run the binding for one key, if it has one.
*
* The combination is delivered as a synthetic key event to the focused
* element, which is what makes a remote key able to stand in for any shortcut
* the page already understands.
* @param key - the remote key that went down.
* @param bindings - what the user stored.
* @returns whether a binding ran.
*/
function runBinding(key, bindings) {
	const expression = bindings[key];
	if (expression === void 0) return false;
	return dispatchExpression(expression);
}
/**
* Deliver one key combination to the focused element.
*
* Shared by a recorded binding and by an expression default, so the two can
* never disagree about what "run this combination" means.
* @param expression - the text form, e.g. `Ctrl+Shift+Space`.
* @returns whether an event was dispatched.
*/
function dispatchExpression(expression) {
	const trigger = triggerOf(expression);
	if (trigger === null || trigger.kind !== "key") return false;
	const target = document.activeElement;
	if (!(target instanceof HTMLElement)) return false;
	dispatchSyntheticKey(target, {
		key: trigger.code,
		code: trigger.code,
		ctrlKey: trigger.ctrl,
		altKey: trigger.alt,
		shiftKey: trigger.shift,
		metaKey: trigger.meta,
		bubbles: true,
		cancelable: true,
		composed: true
	});
	return true;
}
//#endregion
//#region src/remote/popup-navigation.ts
/**
* Moving through a question card with the remote.
*
* A card is the one surface where the vertical keys do not mean "move the
* caret": it offers options, buttons and a field, and the remote has no pointer.
* So the card is walked as a grid — up and down change row, left and right
* change column within a row — and OK presses whatever is highlighted.
*
* Nothing here reimplements the card's rules. OK presses the highlighted
* element, which is exactly what a mouse does; the field is the exception only
* because typing is not clicking, so it receives Return instead. Every
* consequence — a single choice advancing, a multi choice toggling, an empty
* answer being refused — stays in the component that already decides it.
*/
/** How a highlighted element is marked. */
const HIGHLIGHT = "g9n9n-highlight";
const cursors = /* @__PURE__ */ new WeakMap();
/**
* The cursor for one card, created on first use.
* @param card - the open card.
* @returns its cursor, which the caller may mutate.
*/
function cursorOf(card) {
	const found = cursors.get(card);
	if (found !== void 0) return found;
	const fresh = {
		row: -1,
		column: 0
	};
	cursors.set(card, fresh);
	return fresh;
}
/**
* The question card on screen, if any.
* @returns the card, or null when no question is being asked.
*/
function openCard() {
	const card = document.querySelector(SELECTORS.questionCard);
	return card !== null && card.isConnected ? card : null;
}
/**
* The buttons that belong to the card's own furniture rather than to an option.
*
* Every button is taken and the option rows are then filtered out, because the
* card gives its controls no stable names: two of them are icon-only and
* labelled in the page's language. Position inside their bars is what the walk
* uses, so a bar can gain a button without breaking this.
* @param card - the open card.
* @returns the bars, in reading order.
*/
function barsOf(card) {
	const bars = [];
	for (const bar of card.querySelectorAll("div, footer")) {
		const direct = Array.from(bar.children).filter((child) => child instanceof HTMLElement && child.tagName === "BUTTON");
		if (direct.length === 0) continue;
		if (direct.some((button) => button.closest("[role=\"radio\"], [role=\"checkbox\"]") !== null)) continue;
		bars.push(direct);
	}
	return bars;
}
/**
* The rows the vertical keys walk, in the order a person reads them.
* @param card - the open card.
* @returns one row per option, then the field, then each bar of buttons.
*/
function rowsOf(card) {
	const rows = [];
	for (const option of card.querySelectorAll("[role=\"radio\"], [role=\"checkbox\"]")) rows.push({
		kind: "single",
		elements: [option]
	});
	const field = card.querySelector("textarea, input[type=\"text\"], [contenteditable=\"true\"]");
	if (field !== null) rows.push({
		kind: "single",
		elements: [field]
	});
	for (const bar of barsOf(card)) if (bar.length > 0) rows.push({
		kind: "bar",
		elements: bar
	});
	return rows;
}
/**
* Take the highlight off one element, restoring what it looked like before.
* @param element - the element to clean.
*/
function undecorate(element) {
	element.removeAttribute(HIGHLIGHT);
	element.style.outline = "";
	element.style.outlineOffset = "";
	element.style.borderRadius = "";
}
/**
* Mark one element and clear every other mark.
*
* The whole card is scanned rather than a remembered list: a row that kept its
* outline would stay ringed after the highlight moved on.
* @param card - the open card.
* @param element - the element to mark.
*/
function paint(card, element) {
	for (const marked of card.querySelectorAll(`[${HIGHLIGHT}]`)) undecorate(marked);
	for (const marked of document.querySelectorAll(`[${HIGHLIGHT}]`)) undecorate(marked);
	element.setAttribute(HIGHLIGHT, "");
	element.style.outline = "2px solid #3b82f6";
	element.style.outlineOffset = "2px";
	element.style.borderRadius = "6px";
}
/**
* The element the highlight is on.
* @param card - the open card.
* @returns the element, or null when nothing is highlighted.
*/
function highlighted(card) {
	const rows = rowsOf(card);
	const cursor = cursorOf(card);
	return rows[cursor.row]?.elements[cursor.column] ?? null;
}
/**
* Move the highlight one row, keeping the column when the row is wide enough.
* @param card - the open card.
* @param step - +1 for down, -1 for up.
* @returns whether something is highlighted afterwards.
*/
function moveRow(card, step) {
	const rows = rowsOf(card);
	if (rows.length === 0) return false;
	const cursor = cursorOf(card);
	if (cursor.row >= rows.length) {
		cursor.row = -1;
		cursor.column = 0;
	}
	cursor.row = cursor.row === -1 ? step === 1 ? 0 : rows.length - 1 : (cursor.row + step + rows.length) % rows.length;
	const row = rows[cursor.row];
	cursor.column = Math.min(cursor.column, row.elements.length - 1);
	if (cursor.column < 0) cursor.column = 0;
	const element = row.elements[cursor.column];
	if (element === void 0) return false;
	paint(card, element);
	try {
		element.focus({ preventScroll: true });
	} catch {}
	return true;
}
/**
* Move the highlight within the current bar.
*
* Only a bar has columns. An option and the field are single, so the horizontal
* keys mean nothing there — the caller moves the caret instead.
* @param card - the open card.
* @param step - +1 for right, -1 for left.
* @returns whether the highlight moved.
*/
function moveColumn(card, step) {
	const rows = rowsOf(card);
	const cursor = cursorOf(card);
	const row = rows[cursor.row];
	if (row === void 0 || row.kind !== "bar") return false;
	const next = (cursor.column + step + row.elements.length) % row.elements.length;
	cursor.column = next;
	const element = row.elements[next];
	if (element === void 0) return false;
	paint(card, element);
	try {
		element.focus({ preventScroll: true });
	} catch {}
	return true;
}
/**
* Whether the highlight is on a bar of buttons.
* @param card - the open card.
* @returns whether the current row is a bar.
*/
function onBar(card) {
	return rowsOf(card)[cursorOf(card).row]?.kind === "bar";
}
/**
* Whether the highlight is on the card's custom field.
* @param card - the open card.
* @returns whether the current row is the field.
*/
function onField(card) {
	const element = rowsOf(card)[cursorOf(card).row]?.elements[0];
	return element !== void 0 && !element.hasAttribute("role") && element.tagName !== "BUTTON";
}
/**
* Act on the highlighted element, the way the user would.
*
* A button is pressed and so is an option; the field is given Return, because
* typing is not clicking. Whatever the card does next is its own business.
* @param card - the open card.
* @returns whether anything was activated.
*/
function activate(card) {
	const element = highlighted(card);
	if (element === null) return false;
	if (onField(card)) {
		syntheticKeyEvent(element, "keydown", {
			key: "Enter",
			code: "Enter",
			bubbles: true,
			cancelable: true,
			composed: true
		});
		return true;
	}
	element.click();
	return true;
}
//#endregion
//#region src/remote/key-actions.ts
/**
* What each ordinary key does when pressed.
*
* The remote is a pointing device for a text conversation, so its keys drive the
* editing primitives the browser already has rather than new behaviour: arrows
* move the caret, the back arrow deletes one character, OK sends, and the volume
* pair scrolls. Everything else is bound by the user.
*
* The DOM work lives in caret-ops.ts; this file only decides which primitive a
* key runs.
*/
/**
* Shortest gap between two actions of the same key.
*
* A remote is not a keyboard: a held or bouncing key can repeat faster than a
* person can read the result, and every repeat that starts work is wasted.
*/
const REPEAT_MS$1 = 100;
/** When each key last acted, used to fold an accidental repeat. */
const lastRun = /* @__PURE__ */ new Map();
/**
* Dispatch one synthetic key with the marker that keeps it out of the trigger
* engine.
*
* Without the marker the page sees its own output as user input, and a key bound
* to the same combination would fire again — the loop that made repeated presses
* unresponsive.
* @param key - the `key` value to send.
* @param code - the matching `code` value.
*/
function sendKey(key, code) {
	const target = document.activeElement;
	if (!(target instanceof HTMLElement)) return;
	dispatchSyntheticKey(target, {
		key,
		code,
		bubbles: true,
		cancelable: true,
		composed: true
	});
}
/**
* Run the action for one fixed key.
*
* @param key - the key that went down.
* @param source - a real press or the repeat timer, which skips the debounce.
* @returns whether the key did anything.
*/
function runFixedKey(key, source = "down") {
	if (source === "down") {
		const now = Date.now();
		if (now - (lastRun.get(key) ?? 0) < REPEAT_MS$1) return true;
		lastRun.set(key, now);
	}
	switch (key) {
		case "left":
		case "right": {
			const card = openCard();
			if (card !== null) {
				if (onBar(card)) {
					moveColumn(card, key === "right" ? 1 : -1);
					return true;
				}
				if (!onField(card)) return true;
			}
			if (focusTarget() === null) return true;
			requestAnimationFrame(() => {
				if (!moveCaret(key === "left" ? "backward" : "forward", "character")) sendKey(key === "left" ? "ArrowLeft" : "ArrowRight", key === "left" ? "ArrowLeft" : "ArrowRight");
			});
			return true;
		}
		case "up":
		case "down": {
			const card = openCard();
			if (card !== null) {
				moveRow(card, key === "down" ? 1 : -1);
				return true;
			}
			if (focusTarget() === null) return true;
			requestAnimationFrame(() => {
				if (atEdge(key === "up" ? "start" : "end") === true) {
					caretToEdge(key === "down");
					return;
				}
				if (!moveCaret(key === "up" ? "backward" : "forward", "line")) sendKey(key === "up" ? "ArrowUp" : "ArrowDown", key === "up" ? "ArrowUp" : "ArrowDown");
			});
			return true;
		}
		case "back":
			deleteOneCharacter();
			return true;
		case "ok": {
			const card = openCard();
			if (card !== null && activate(card)) return true;
			const run = planSubmit();
			if (run === null) return true;
			run();
			return true;
		}
		case "volume_up":
		case "volume_down":
			if (openCard() !== null) return false;
			scrollBy(key === "volume_up" ? -120 : 120);
			return true;
		default:
			lastRun.delete(key);
			return false;
	}
}
/**
* Run a bindable key's default.
*
* Called only after the key has no usable recorded binding, which is what makes
* clearing a binding restore the key's own meaning instead of leaving it dead.
* An action default goes through the same primitive the fixed keys use, so the
* back key and the YouTube key cannot behave differently.
* @param fallback - the default to run.
* @returns whether it acted.
*/
function runKeyDefault(fallback) {
	if (fallback.kind === "action") {
		if (fallback.action !== "backspace") return false;
		deleteOneCharacter();
		return true;
	}
	return dispatchExpression(fallback.expression);
}
//#endregion
//#region src/remote/key-repeat.ts
/**
* Holding a key to repeat it.
*
* The remote reports a press and a release and nothing in between, so a held
* key arrives once. A caret that has to be nudged across a line, a sentence
* that has to be erased a character at a time, or a bound shortcut the user
* wants to fire repeatedly would then need a press per step — which is not how
* a remote is used.
*
* Every key the plugin handles repeats; the voice key does not, because it is
* not a HID key at all (it travels over ATVV and drives the microphone). The
* repeat is driven here, at the input edge, rather than inside each action: one
* timer per held key means every repeating key behaves the same way, and an
* action stays a single step that the caller may call again.
*/
/** Keys that repeat while held: every HID key; the voice key is not one. */
const REPEATING = new Set(HID_KEYS);
/** How long a key must be held before it starts repeating. */
const HOLD_MS = 500;
/** Delay between repeated actions once the hold has started. */
const REPEAT_MS = 80;
/** The one hold in progress, if any. */
let timer = null;
/** The interval between repeats, once the delay has elapsed. */
let interval = null;
/** The hold currently running, so a release can tell whether it owns it. */
let heldKey = null;
/**
* Stop repeating, whatever is repeating.
*/
function stop() {
	if (timer !== null) clearTimeout(timer);
	if (interval !== null) clearInterval(interval);
	timer = null;
	interval = null;
	heldKey = null;
}
/**
* Schedule repeats while the key stays down.
*
* The press itself is the caller's to perform: it has already happened by the
* time this is called, and running it here as well would act twice on one
* press — a delete that removes two characters, a walk that skips every other
* row.
* @param key - the key that went down.
* @param run - what one further step does.
*/
function pressAndHold(key, run) {
	stop();
	if (!REPEATING.has(key)) return;
	heldKey = key;
	timer = setTimeout(() => {
		timer = null;
		interval = setInterval(run, REPEAT_MS);
	}, HOLD_MS);
}
/**
* Stop repeating when the key comes up.
* @param key - the key that went up.
*/
function release(key) {
	if (heldKey !== null && heldKey !== key) return;
	stop();
}
/**
* Stop any hold; used when the link drops or the page unloads.
*/
function releaseAll() {
	stop();
}
//#endregion
//#region src/vendor/voice-input/locales.ts
/** Chinese dictionary and key source. */
const zh = {
	dictate: "听写",
	"setupPrompt.title": "使用语音输入前需要安装",
	"setupPrompt.body": "语音输入插件已开启。首次使用需要在本机下载并准备识别模型，请前往插件详情页查看空间、内存和时间说明，再开始安装。",
	"setupPrompt.later": "稍后",
	"setupPrompt.open": "前往安装",
	"setupPrompt.trigger": "打开语音输入引导",
	"setupPrompt.details": "前往语音插件设置",
	"setupPrompt.unavailableTitle": "语音识别尚未就绪",
	"setupPrompt.unavailableBody": "请前往语音插件详情页查看识别服务状态、准备进度或错误信息",
	"setup.local": "将在运行 DSH 的机器上下载本地模型，无需安装 Python 或编译工具。",
	"setup.disk": "硬盘空间",
	"setup.diskValue": "建议预留约 {gb} GB，包含模型、运行时和下载缓存",
	"setup.memory": "运行内存",
	"setup.memoryValue": "模型加载后约 {gb} GB，识别时可能更高",
	"setup.time": "首次准备",
	"setup.timeValue": "参考 {min}–{max} 分钟，取决于网络和机器性能",
	"setup.estimateNote": "以上为估算；网络较慢时可能更久。已下载的资源会复用，默认在闲置后释放模型内存。",
	"step.check": "检查本地资源",
	"step.model": "准备语音识别模型",
	"step.vad": "准备语音检测模型",
	"step.verify": "校验模型文件",
	"step.load": "加载 {name}",
	"stepStatus.pending": "未开始",
	"stepStatus.running": "进行中",
	"stepStatus.complete": "已完成",
	"stepStatus.failed": "失败",
	"stepStatus.cancelled": "已取消",
	"short.downloading": "下载中",
	"short.failed": "准备失败",
	retryRecording: "重新录音",
	preparationSteps: "准备步骤",
	"prepare": "下载并准备",
	"retryPrepare": "重试准备",
	"cancelPrepare": "取消准备",
	"downloadProgress": "下载进度",
	"downloadBytes": "下载：{completed} / {total} MB，{percent}%",
	"downloadUnknown": "已下载 {completed} MB",
	"elapsed": "已等待 {seconds} 秒",
	"preparationFailed": "准备失败：{message}",
	"download.network": "无法下载 {resource}：连接下载服务失败。",
	"download.dns": "无法下载 {resource}：无法解析下载地址。",
	"download.timeout": "下载 {resource} 超时。",
	"download.certificate": "无法下载 {resource}：安全连接的证书校验失败。",
	"download.http": "无法下载 {resource}：下载服务返回 HTTP {status}。",
	"download.integrity": "{resource} 下载不完整或文件校验失败。",
	"download.storage": "无法保存 {resource}：磁盘空间不足或没有写入权限。",
	"download.unknown": "准备 {resource} 失败。",
	"downloadAdvice.network": "请检查运行 DSH 的机器能否访问下载来源及其模型下载服务；如需代理，请在该机器上配置后重试。",
	"downloadAdvice.dns": "请检查运行 DSH 的机器的 DNS 和代理设置，确认可以解析下载来源的域名后重试。",
	"downloadAdvice.timeout": "请检查运行 DSH 的机器的网络或代理连接，稍后重试。已下载并通过校验的文件会保留。",
	"downloadAdvice.certificate": "请检查运行 DSH 的机器的系统时间、受信任证书和代理设置后重试。",
	"downloadAdvice.http": "请确认下载地址可用、代理可正常连接下载服务，或稍后重试。",
	"downloadAdvice.integrity": "请重试下载。已完成并通过校验的其他文件会保留。",
	"downloadAdvice.storage": "请检查运行 DSH 的机器的剩余磁盘空间，以及模型目录的写入权限后重试。",
	"downloadAdvice.unknown": "请检查运行 DSH 的机器的网络、磁盘空间和模型目录权限后重试。",
	downloadSource: "下载来源：{source}",
	sourceChoice: "模型下载源",
	sourceAuto: "自动选择（推荐）",
	sourceHuggingFace: "Hugging Face",
	sourceMirror: "HF-Mirror（国内镜像）",
	sourceAutoHelp: "优先使用响应较快的源，下载失败时自动尝试其他源。",
	sourceManualHelp: "仅从所选源下载；已下载并通过校验的文件会复用。",
	downloadCode: "错误码：{code}",
	"reconnecting": "正在连接语音服务…",
	"preparation.unprepared": "首次使用需要下载本地识别模型。",
	"preparation.checking": "正在检查本地资源…",
	"preparation.loading": "正在加载 {name}…",
	"preparation.waking": "正在唤醒本地语音…",
	"preparation.ready": "本地语音已就绪。",
	"preparation.standby": "本地资源已准备，录音时自动唤醒。",
	"preparation.cancelled": "准备已取消，已完成的下载会保留。",
	"preparation.cancelling": "正在取消准备…",
	cloudReady: "云端语音识别已就绪。",
	discard: "丢弃识别文字",
	transcribingShort: "识别中…",
	wakingShort: "唤醒中…",
	provider: "识别服务",
	language: "识别语言",
	inputDevice: "输入设备",
	systemMicrophone: "系统默认",
	systemMicrophoneNamed: "系统默认（{name}）",
	unnamedSelectedMicrophone: "麦克风",
	unnamedMicrophone: "麦克风 {number}",
	inputLevel: "麦克风输入电平",
	deviceUnavailable: "不可用",
	deviceMissing: "麦克风不可用，请选择其他输入设备",
	auto: "自动识别",
	zh: "中文",
	en: "英语",
	yue: "粤语",
	ja: "日语",
	es: "西班牙语",
	fr: "法语",
	de: "德语",
	ru: "俄语",
	pt: "葡萄牙语",
	ko: "韩语",
	start: "开始录音",
	stop: "停止并识别",
	cancel: "取消",
	insert: "插入文字",
	loading: "正在读取识别服务…",
	requesting: "请允许使用麦克风…",
	recording: "正在录音…",
	interrupted: "录音中断，请重试。",
	local: "音频在运行 DSH 的机器上识别。需要下载模型时，请确保该机器能访问所选下载源及其文件服务。如需代理，请在该机器上配置。",
	cloud: "音频将发送至所选云端服务。",
	empty: "未识别到语音",
	cancelled: "已取消语音输入。",
	conflict: "草稿已被修改。识别文字已保留，可在当前光标位置插入。",
	failed: "语音识别失败：{message}",
	unavailable: "当前浏览器不支持录音，请使用支持麦克风的浏览器。",
	permission: "麦克风权限未开启，请在浏览器和系统设置中允许访问。",
	tooLarge: "录音超过服务限制，请缩短录音后重试。",
	"dictateCloud": "听写 · 云端识别",
	"transcribingCloud": "云端识别中…",
	"providerAuto": "自动（推荐）",
	"providerCloud": "{name} 云端识别",
	"providerLocal": "{name} 本地识别",
	"selection.current": "当前使用：{name}",
	"selection.autoHelp": "自动：已登录 DeepSeek 或配置了 API Key 时使用云端识别，否则使用本地识别",
	"languageFallback.host-local": "本地识别不支持{language}，将自动识别",
	"languageFallback.cloud": "云端识别会自动判断语言",
	"unavailable.sign-in-required": "登录 DeepSeek 账号或配置 API Key 后即可使用，无需下载模型",
	"signIn": "登录 DeepSeek",
	"useLocal": "改用本地识别",
	"signInPrompt.title": "云端识别需要 DeepSeek 账号或 API Key",
	"signInPrompt.body": "当前使用 DeepSeek 云端识别。登录 DeepSeek 账号，或在模型设置中配置 API Key 后即可使用，无需下载模型",
	"choicePrompt.title": "准备语音识别",
	"choicePrompt.body": "登录 DeepSeek 账号或配置 API Key 即可使用云端识别，无需下载模型。也可以下载本地模型，录音只在运行 DSH 的机器上识别。",
	"choicePrompt.download": "下载本地模型",
	"failure.sign-in-required": "DeepSeek 登录已失效，请重新登录",
	"failure.rate-limited": "请求过于频繁，请稍后再试",
	"failure.quota-exceeded": "DeepSeek 余额不足，可改用本地识别，或充值后重试",
	"failure.service-unavailable": "云端识别暂不可用",
	"failure.invalid-audio": "录音格式不受支持或超过服务时长限制",
	"failure.timeout": "识别超时，请重试",
	"failure.service-error": "识别失败，请重试",
	"failure.api-key-invalid": "DeepSeek API Key 无效，请在模型设置中检查",
	"cloudBilling": "使用云端识别会产生费用，由 DeepSeek 账号或 API Key 支付。",
	"cloudGuide": "语音识别指南",
	"cloudGuideUrl": "https://api-docs.deepseek.com/zh-cn/guides/asr"
};
/** English dictionary with the same complete key set. */
const en = {
	dictate: "Dictate",
	"setupPrompt.title": "Set up voice input before recording",
	"setupPrompt.body": "Voice input is enabled. First use requires downloading and preparing local recognition models. Open the plugin details to review disk space, memory and time estimates before starting setup.",
	"setupPrompt.later": "Later",
	"setupPrompt.open": "Go to setup",
	"setupPrompt.trigger": "Open voice input setup",
	"setupPrompt.details": "Open voice plugin settings",
	"setupPrompt.unavailableTitle": "Speech recognition is not ready",
	"setupPrompt.unavailableBody": "Open the voice plugin details to check recognition status, preparation progress, or errors.",
	"setup.local": "Local models will be downloaded to the machine running DSH. No Python or compiler is required.",
	"setup.disk": "Disk space",
	"setup.diskValue": "Allow about {gb} GB for models, runtime, and download caches",
	"setup.memory": "Memory",
	"setup.memoryValue": "About {gb} GB with the model loaded; recognition may use more",
	"setup.time": "First setup",
	"setup.timeValue": "Allow roughly {min}–{max} minutes, depending on the network and machine",
	"setup.estimateNote": "These are estimates; slow networks may take longer. Downloads are reused; idle models release memory by default.",
	"step.check": "Check local resources",
	"step.model": "Prepare recognition model",
	"step.vad": "Prepare voice detection model",
	"step.verify": "Verify model files",
	"step.load": "Load {name}",
	"stepStatus.pending": "Not started",
	"stepStatus.running": "In progress",
	"stepStatus.complete": "Completed",
	"stepStatus.failed": "Failed",
	"stepStatus.cancelled": "Cancelled",
	"short.downloading": "Downloading",
	"short.failed": "Setup failed",
	retryRecording: "Record again",
	preparationSteps: "Preparation steps",
	"prepare": "Download and prepare",
	"retryPrepare": "Retry preparation",
	"cancelPrepare": "Cancel preparation",
	"downloadProgress": "Download progress",
	"downloadBytes": "Download: {completed} / {total} MB, {percent}%",
	"downloadUnknown": "Downloaded {completed} MB",
	"elapsed": "Waiting {seconds} seconds",
	"preparationFailed": "Preparation failed: {message}",
	"download.network": "Cannot download {resource}: connection to the download service failed.",
	"download.dns": "Cannot download {resource}: the download address could not be resolved.",
	"download.timeout": "The download of {resource} timed out.",
	"download.certificate": "Cannot download {resource}: certificate verification failed.",
	"download.http": "Cannot download {resource}: the download service returned HTTP {status}.",
	"download.integrity": "The download of {resource} is incomplete or failed verification.",
	"download.storage": "Cannot save {resource}: insufficient disk space or write permission.",
	"download.unknown": "Could not prepare {resource}.",
	"downloadAdvice.network": "Check that the machine running DSH can reach the download source and its model download services. Configure a proxy on that machine if needed, then retry.",
	"downloadAdvice.dns": "Check DNS and proxy settings on the machine running DSH. Confirm that it can resolve the download source domain, then retry.",
	"downloadAdvice.timeout": "Check the network or proxy connection on the machine running DSH, then retry later. Verified downloaded files are retained.",
	"downloadAdvice.certificate": "Check the system clock, trusted certificates and proxy settings on the machine running DSH, then retry.",
	"downloadAdvice.http": "Confirm that the download address is available and the proxy can reach the download service, or retry later.",
	"downloadAdvice.integrity": "Retry the download. Other completed and verified files are retained.",
	"downloadAdvice.storage": "Check available disk space and write permission for the model directory on the machine running DSH, then retry.",
	"downloadAdvice.unknown": "Check the network, disk space and model directory permissions on the machine running DSH, then retry.",
	downloadSource: "Download source: {source}",
	sourceChoice: "Model download source",
	sourceAuto: "Automatic (recommended)",
	sourceHuggingFace: "Hugging Face",
	sourceMirror: "HF-Mirror (China mirror)",
	sourceAutoHelp: "Prefer the first responding source and try another if a download fails.",
	sourceManualHelp: "Download only from the selected source. Verified downloaded files are reused.",
	downloadCode: "Error code: {code}",
	"reconnecting": "Connecting to speech recognition…",
	"preparation.unprepared": "First use downloads the local recognition models.",
	"preparation.checking": "Checking local resources…",
	"preparation.loading": "Loading {name}…",
	"preparation.waking": "Waking local speech recognition…",
	"preparation.ready": "Local speech recognition is ready.",
	"preparation.standby": "Local resources are prepared. Recording wakes the recognizer.",
	"preparation.cancelled": "Preparation cancelled. Completed downloads are retained.",
	"preparation.cancelling": "Cancelling preparation…",
	cloudReady: "Cloud speech recognition is ready.",
	discard: "Discard transcript",
	transcribingShort: "Transcribing…",
	wakingShort: "Waking…",
	provider: "Recognition service",
	language: "Recognition language",
	inputDevice: "Input device",
	systemMicrophone: "System default",
	systemMicrophoneNamed: "System default ({name})",
	unnamedSelectedMicrophone: "Microphone",
	unnamedMicrophone: "Microphone {number}",
	inputLevel: "Microphone input level",
	deviceUnavailable: "Unavailable",
	deviceMissing: "Microphone unavailable. Choose another input device.",
	auto: "Detect automatically",
	zh: "Chinese",
	en: "English",
	yue: "Cantonese",
	ja: "Japanese",
	es: "Spanish",
	fr: "French",
	de: "German",
	ru: "Russian",
	pt: "Portuguese",
	ko: "Korean",
	start: "Start recording",
	stop: "Stop and transcribe",
	cancel: "Cancel",
	insert: "Insert text",
	loading: "Loading recognition services…",
	requesting: "Allow microphone access to continue…",
	recording: "Recording…",
	interrupted: "Recording was interrupted. Please try again.",
	local: "Audio is recognized on the machine running DSH. If models need downloading, that machine must be able to reach the selected source and its file services. Configure a proxy on that machine if needed.",
	cloud: "Audio will be sent to the selected cloud service.",
	empty: "No speech recognized",
	cancelled: "Voice input cancelled.",
	conflict: "Your draft changed. The transcript is preserved and can be inserted at the current cursor.",
	failed: "Speech recognition failed: {message}",
	unavailable: "This browser cannot record audio. Use a browser with microphone support.",
	permission: "Microphone access is disabled. Allow it in browser and system settings.",
	tooLarge: "The recording exceeds the service limit. Try a shorter recording.",
	"dictateCloud": "Dictate · cloud recognition",
	"transcribingCloud": "Recognizing in the cloud…",
	"providerAuto": "Automatic (recommended)",
	"providerCloud": "{name} cloud recognition",
	"providerLocal": "{name} local recognition",
	"selection.current": "Currently using: {name}",
	"selection.autoHelp": "Automatic uses cloud recognition while you are signed in to DeepSeek or have an API key configured, and local recognition otherwise.",
	"languageFallback.host-local": "Local recognition does not support {language}; the language will be detected automatically.",
	"languageFallback.cloud": "Cloud recognition detects the language automatically.",
	"unavailable.sign-in-required": "Sign in to DeepSeek or configure an API key to use it. No model download is needed.",
	"signIn": "Sign in to DeepSeek",
	"useLocal": "Use local recognition",
	"signInPrompt.title": "Cloud recognition requires a DeepSeek account or API key",
	"signInPrompt.body": "DeepSeek cloud recognition is selected. Sign in to DeepSeek, or configure an API key in model settings, to use it without downloading models.",
	"choicePrompt.title": "Prepare speech recognition",
	"choicePrompt.body": "Sign in to DeepSeek or configure an API key to use cloud recognition without downloading models. You can also download a local model so recordings stay on the machine running DSH.",
	"choicePrompt.download": "Download local model",
	"failure.sign-in-required": "Your DeepSeek sign-in has expired. Sign in again.",
	"failure.rate-limited": "Too many requests. Try again later.",
	"failure.quota-exceeded": "Your DeepSeek balance is insufficient for cloud recognition. Use local recognition, or top up and try again.",
	"failure.service-unavailable": "Cloud recognition is temporarily unavailable.",
	"failure.invalid-audio": "The recording format is unsupported or exceeds the service duration limit.",
	"failure.timeout": "Recognition timed out. Try again.",
	"failure.service-error": "Recognition failed. Try again.",
	"failure.api-key-invalid": "The DeepSeek API key is invalid. Check it in model settings.",
	"cloudBilling": "Cloud recognition is billed to your DeepSeek account or API key.",
	"cloudGuide": "Speech recognition guide",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
/** Japanese copy, checked against the English keys. */
const ja = {
	"dictate": "ディクテーション",
	"setupPrompt.title": "録音前に音声入力を設定してください",
	"setupPrompt.body": "音声入力が有効です。初回利用時はローカル認識モデルのダウンロードと準備が必要です。プラグインの詳細を開き、セットアップを開始する前にディスク容量、メモリ、所要時間の目安を確認してください。",
	"setupPrompt.later": "後で",
	"setupPrompt.open": "セットアップへ",
	"setupPrompt.trigger": "音声入力のセットアップを開く",
	"setupPrompt.details": "音声プラグイン設定を開く",
	"setupPrompt.unavailableTitle": "音声認識の準備ができていません",
	"setupPrompt.unavailableBody": "音声プラグインの詳細を開き、認識状態、準備の進捗、エラーを確認してください。",
	"setup.local": "ローカルモデルはDSHを実行しているマシンにダウンロードされます。Pythonやコンパイラは不要です。",
	"setup.disk": "ディスク容量",
	"setup.diskValue": "モデル、ランタイム、ダウンロードキャッシュに約{gb} GBを確保してください",
	"setup.memory": "メモリ",
	"setup.memoryValue": "モデル読み込み時で約{gb} GB。認識処理ではさらに使用する場合があります",
	"setup.time": "初回セットアップ",
	"setup.timeValue": "ネットワークとマシンに応じて、おおよそ{min}〜{max}分かかります",
	"setup.estimateNote": "これらは目安です。ネットワークが遅い場合はさらに時間がかかることがあります。ダウンロード済みデータは再利用され、アイドル状態のモデルはデフォルトでメモリを解放します。",
	"step.check": "ローカルリソースを確認",
	"step.model": "認識モデルを準備",
	"step.vad": "音声検出モデルを準備",
	"step.verify": "モデルファイルを検証",
	"step.load": "{name}を読み込み",
	"stepStatus.pending": "未開始",
	"stepStatus.running": "進行中",
	"stepStatus.complete": "完了",
	"stepStatus.failed": "失敗",
	"stepStatus.cancelled": "キャンセル済み",
	"short.downloading": "ダウンロード中",
	"short.failed": "セットアップに失敗しました",
	"retryRecording": "もう一度録音",
	"preparationSteps": "準備手順",
	"prepare": "ダウンロードして準備",
	"retryPrepare": "準備を再試行",
	"cancelPrepare": "準備をキャンセル",
	"downloadProgress": "ダウンロード進捗",
	"downloadBytes": "ダウンロード: {completed} / {total} MB、{percent}%",
	"downloadUnknown": "{completed} MBダウンロード済み",
	"elapsed": "{seconds}秒待機中",
	"preparationFailed": "準備に失敗しました: {message}",
	"download.network": "{resource}をダウンロードできません: ダウンロードサービスへの接続に失敗しました。",
	"download.dns": "{resource}をダウンロードできません: ダウンロード先のアドレスを解決できませんでした。",
	"download.timeout": "{resource}のダウンロードがタイムアウトしました。",
	"download.certificate": "{resource}をダウンロードできません: 証明書の検証に失敗しました。",
	"download.http": "{resource}をダウンロードできません: ダウンロードサービスがHTTP {status}を返しました。",
	"download.integrity": "{resource}のダウンロードが不完全か、検証に失敗しました。",
	"download.storage": "{resource}を保存できません: ディスク容量不足または書き込み権限がありません。",
	"download.unknown": "{resource}を準備できませんでした。",
	"downloadAdvice.network": "DSHを実行しているマシンがダウンロード元とそのモデルダウンロードサービスに到達できることを確認してください。必要に応じてそのマシンでプロキシを設定してから再試行してください。",
	"downloadAdvice.dns": "DSHを実行しているマシンのDNSとプロキシ設定を確認してください。ダウンロード元ドメインを解決できることを確認してから再試行してください。",
	"downloadAdvice.timeout": "DSHを実行しているマシンのネットワークまたはプロキシ接続を確認してから、後で再試行してください。検証済みのダウンロード済みファイルは保持されます。",
	"downloadAdvice.certificate": "DSHを実行しているマシンのシステム時計、信頼された証明書、プロキシ設定を確認してから再試行してください。",
	"downloadAdvice.http": "ダウンロード先のアドレスが利用可能で、プロキシがダウンロードサービスに到達できることを確認するか、後で再試行してください。",
	"downloadAdvice.integrity": "ダウンロードを再試行してください。完了かつ検証済みの他のファイルは保持されます。",
	"downloadAdvice.storage": "DSHを実行しているマシンのモデルディレクトリの空き容量と書き込み権限を確認してから再試行してください。",
	"downloadAdvice.unknown": "DSHを実行しているマシンのネットワーク、ディスク容量、モデルディレクトリの権限を確認してから再試行してください。",
	"downloadSource": "ダウンロード元: {source}",
	"sourceChoice": "モデルのダウンロード元",
	"sourceAuto": "自動（推奨）",
	"sourceHuggingFace": "Hugging Face",
	"sourceMirror": "HF-Mirror（中国ミラー）",
	"sourceAutoHelp": "最初に応答したダウンロード元を優先し、ダウンロードに失敗した場合は別のダウンロード元を試します。",
	"sourceManualHelp": "選択したダウンロード元からのみダウンロードします。検証済みのダウンロード済みファイルは再利用されます。",
	"downloadCode": "エラーコード: {code}",
	"reconnecting": "音声認識に接続しています…",
	"preparation.unprepared": "初回利用時にローカル認識モデルをダウンロードします。",
	"preparation.checking": "ローカルリソースを確認しています…",
	"preparation.loading": "{name}を読み込んでいます…",
	"preparation.waking": "ローカル音声認識を起動中…",
	"preparation.ready": "ローカル音声認識の準備ができました。",
	"preparation.standby": "ローカルリソースの準備が完了しました。録音を開始すると認識エンジンが起動します。",
	"preparation.cancelled": "準備をキャンセルしました。完了済みのダウンロードは保持されます。",
	"preparation.cancelling": "準備をキャンセル中…",
	"cloudReady": "クラウド音声認識の準備ができました。",
	"discard": "文字起こしを破棄",
	"transcribingShort": "文字起こし中…",
	"wakingShort": "起動中…",
	"provider": "認識サービス",
	"language": "認識言語",
	"inputDevice": "入力デバイス",
	"systemMicrophone": "システムデフォルト",
	"systemMicrophoneNamed": "システムデフォルト（{name}）",
	"unnamedSelectedMicrophone": "マイク",
	"unnamedMicrophone": "マイク {number}",
	"inputLevel": "マイク入力レベル",
	"deviceUnavailable": "利用不可",
	"deviceMissing": "マイクを利用できません。別の入力デバイスを選択してください。",
	"auto": "自動検出",
	"zh": "中国語",
	"en": "英語",
	"yue": "広東語",
	"ja": "日本語",
	es: "スペイン語",
	fr: "フランス語",
	de: "ドイツ語",
	ru: "ロシア語",
	pt: "ポルトガル語",
	"ko": "韓国語",
	"start": "録音を開始",
	"stop": "停止して文字起こし",
	"cancel": "キャンセル",
	"insert": "テキストを挿入",
	"loading": "認識サービスを読み込み中…",
	"requesting": "続行するにはマイクへのアクセスを許可してください…",
	"recording": "録音中…",
	"interrupted": "録音が中断されました。もう一度お試しください。",
	"local": "音声はDSHを実行しているマシン上で認識されます。モデルのダウンロードが必要な場合、そのマシンは選択したソースとそのファイルサービスに接続できる必要があります。必要に応じてそのマシンでプロキシを設定してください。",
	"cloud": "音声は選択したクラウドサービスに送信されます。",
	"empty": "音声が認識されませんでした",
	"cancelled": "音声入力をキャンセルしました。",
	"conflict": "下書きが変更されました。文字起こしは保持されており、現在のカーソル位置に挿入できます。",
	"failed": "音声認識に失敗しました: {message}",
	"unavailable": "このブラウザは音声を録音できません。マイクに対応したブラウザを使用してください。",
	"permission": "マイクへのアクセスが無効になっています。ブラウザとシステムの設定で許可してください。",
	"tooLarge": "録音がサービスの上限を超えています。短い録音をお試しください。",
	"dictateCloud": "ディクテーション · クラウド認識",
	"transcribingCloud": "クラウドで認識中…",
	"providerAuto": "自動（推奨）",
	"providerCloud": "{name} クラウド認識",
	"providerLocal": "{name} ローカル認識",
	"selection.current": "現在の認識：{name}",
	"selection.autoHelp": "自動：DeepSeek にログインしているか API キーが設定されている間はクラウド認識、それ以外はローカル認識を使います。",
	"languageFallback.host-local": "ローカル認識は{language}に対応していないため、言語を自動で検出します。",
	"languageFallback.cloud": "クラウド認識は言語を自動で判別します。",
	"unavailable.sign-in-required": "DeepSeek にログインするか API キーを設定すると利用できます。モデルのダウンロードは不要です。",
	"signIn": "DeepSeek にログイン",
	"useLocal": "ローカル認識を使う",
	"signInPrompt.title": "クラウド認識には DeepSeek アカウントまたは API キーが必要です",
	"signInPrompt.body": "DeepSeek クラウド認識が選択されています。DeepSeek にログインするか、モデル設定で API キーを設定すると、モデルをダウンロードせずに利用できます。",
	"choicePrompt.title": "音声認識を準備",
	"choicePrompt.body": "DeepSeek にログインするか API キーを設定すると、モデルをダウンロードせずにクラウド認識を使えます。ローカルモデルをダウンロードして、DSH を実行しているマシン上だけで認識することもできます。",
	"choicePrompt.download": "ローカルモデルをダウンロード",
	"failure.sign-in-required": "DeepSeek のログインが期限切れです。もう一度ログインしてください。",
	"failure.rate-limited": "リクエストが多すぎます。しばらくしてから再試行してください。",
	"failure.quota-exceeded": "DeepSeek の残高が不足しているため、クラウド認識を使えません。ローカル認識を使うか、チャージしてから再試行してください。",
	"failure.service-unavailable": "クラウド認識は一時的に利用できません。",
	"failure.invalid-audio": "録音形式に対応していないか、サービスの時間制限を超えています。",
	"failure.timeout": "認識がタイムアウトしました。再試行してください。",
	"failure.service-error": "認識に失敗しました。再試行してください。",
	"failure.api-key-invalid": "DeepSeek API キーが無効です。モデル設定で確認してください。",
	"cloudBilling": "クラウド認識には料金が発生し、DeepSeek アカウントまたは API キーに請求されます。",
	"cloudGuide": "音声認識ガイド",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
/** Spanish dictionary, checked against the English keys. */
const es = {
	dictate: "Dictar",
	"setupPrompt.title": "Configurar la entrada de voz antes de grabar",
	"setupPrompt.body": "La entrada de voz está habilitada. El primer uso requiere descargar y preparar modelos de reconocimiento local. Abra los detalles del complemento para revisar las estimaciones de espacio en disco, memoria y tiempo antes de comenzar la configuración.",
	"setupPrompt.later": "Más tarde",
	"setupPrompt.open": "Ir a configuración",
	"setupPrompt.trigger": "Abrir configuración de entrada de voz",
	"setupPrompt.details": "Abrir la configuración del complemento de voz",
	"setupPrompt.unavailableTitle": "El reconocimiento de voz no está listo",
	"setupPrompt.unavailableBody": "Abra los detalles del complemento de voz para verificar el estado del reconocimiento, el progreso de la preparación o los errores.",
	"setup.local": "Los modelos locales se descargarán en la máquina que ejecuta DSH. No se requiere Python ni compilador.",
	"setup.disk": "Espacio en disco",
	"setup.diskValue": "Permitir aproximadamente {gb} GB para modelos, tiempo de ejecución y cachés de descarga",
	"setup.memory": "Memoria",
	"setup.memoryValue": "Aproximadamente {gb} GB con el modelo cargado; el reconocimiento puede utilizar más",
	"setup.time": "Primera configuración",
	"setup.timeValue": "Espere aproximadamente {min}–{max} minutos, dependiendo de la red y la máquina",
	"setup.estimateNote": "Éstas son estimaciones; las redes lentas pueden tardar más. Las descargas se reutilizan; Los modelos inactivos liberan memoria de forma predeterminada.",
	"step.check": "Consulta los recursos locales",
	"step.model": "Preparar modelo de reconocimiento.",
	"step.vad": "Preparar modelo de detección de voz.",
	"step.verify": "Verificar archivos de modelo",
	"step.load": "Cargar {name}",
	"stepStatus.pending": "No iniciado",
	"stepStatus.running": "En progreso",
	"stepStatus.complete": "Completado",
	"stepStatus.failed": "Fallido",
	"stepStatus.cancelled": "Cancelado",
	"short.downloading": "Descargando",
	"short.failed": "Error de configuración",
	retryRecording: "Grabar de nuevo",
	preparationSteps: "Pasos de preparación",
	"prepare": "Descargar y preparar",
	"retryPrepare": "Reintentar la preparación",
	"cancelPrepare": "Cancelar preparación",
	"downloadProgress": "Descargar progreso",
	"downloadBytes": "Descargar: {completed} / {total} MB, {percent}%",
	"downloadUnknown": "Descargado {completed} MB",
	"elapsed": "Esperando {seconds} segundos",
	"preparationFailed": "Error de preparación: {message}",
	"download.network": "No se puede descargar {resource}: falló la conexión al servicio de descarga.",
	"download.dns": "No se puede descargar {resource}: no se pudo resolver la dirección de descarga.",
	"download.timeout": "Se agotó el tiempo de descarga de {resource}.",
	"download.certificate": "No se puede descargar {resource}: falló la verificación del certificado.",
	"download.http": "No se puede descargar {resource}: el servicio de descarga devolvió HTTP {status}.",
	"download.integrity": "La descarga de {resource} está incompleta o falló la verificación.",
	"download.storage": "No se puede guardar {resource}: espacio en disco insuficiente o permiso de escritura.",
	"download.unknown": "No se pudo preparar {resource}.",
	"downloadAdvice.network": "Verifique que la máquina que ejecuta DSH pueda acceder a la fuente de descarga y sus servicios de descarga de modelos. Configure un proxy en esa máquina si es necesario y luego vuelva a intentarlo.",
	"downloadAdvice.dns": "Verifique la configuración de DNS y proxy en la máquina que ejecuta DSH. Confirme que puede resolver el dominio de origen de la descarga y luego vuelva a intentarlo.",
	"downloadAdvice.timeout": "Verifique la conexión de red o proxy en la máquina que ejecuta DSH y vuelva a intentarlo más tarde. Los archivos descargados verificados se conservan.",
	"downloadAdvice.certificate": "Verifique el reloj del sistema, los certificados confiables y la configuración del proxy en la máquina que ejecuta DSH, luego vuelva a intentarlo.",
	"downloadAdvice.http": "Confirme que la dirección de descarga esté disponible y que el proxy pueda comunicarse con el servicio de descarga, o vuelva a intentarlo más tarde.",
	"downloadAdvice.integrity": "Vuelva a intentar la descarga. Se conservan otros archivos completos y verificados.",
	"downloadAdvice.storage": "Verifique el espacio disponible en disco y el permiso de escritura para el directorio del modelo en la máquina que ejecuta DSH, luego vuelva a intentarlo.",
	"downloadAdvice.unknown": "Verifique los permisos de red, espacio en disco y directorio de modelos en la máquina que ejecuta DSH, luego vuelva a intentarlo.",
	downloadSource: "Fuente de descarga: {source}",
	sourceChoice: "Fuente de descarga del modelo",
	sourceAuto: "Automático (recomendado)",
	sourceHuggingFace: "abrazando la cara",
	sourceMirror: "Espejo HF (espejo chino)",
	sourceAutoHelp: "Prefiere la primera fuente que respondió y prueba con otra si falla la descarga.",
	sourceManualHelp: "Descargue solo desde la fuente seleccionada. Los archivos descargados verificados se reutilizan.",
	downloadCode: "Código de error: {code}",
	"reconnecting": "Conectándose al reconocimiento de voz...",
	"preparation.unprepared": "El primer uso descarga los modelos de reconocimiento local.",
	"preparation.checking": "Comprobando los recursos locales...",
	"preparation.loading": "Cargando {name}…",
	"preparation.waking": "Activando el reconocimiento de voz local...",
	"preparation.ready": "El reconocimiento de voz local está listo.",
	"preparation.standby": "Los recursos locales están preparados. La grabación despierta el reconocedor.",
	"preparation.cancelled": "Preparación cancelada. Las descargas completadas se conservan.",
	"preparation.cancelling": "Cancelando preparación…",
	cloudReady: "El reconocimiento de voz en la nube está listo.",
	discard: "Descartar transcripción",
	transcribingShort: "Transcribiendo…",
	wakingShort: "Despertando…",
	provider: "Servicio de reconocimiento",
	language: "Idioma de reconocimiento",
	inputDevice: "Dispositivo de entrada",
	systemMicrophone: "Valor predeterminado del sistema",
	systemMicrophoneNamed: "Valor predeterminado del sistema ({name})",
	unnamedSelectedMicrophone: "micrófono",
	unnamedMicrophone: "Micrófono {number}",
	inputLevel: "Nivel de entrada del micrófono",
	deviceUnavailable: "No disponible",
	deviceMissing: "Micrófono no disponible. Elija otro dispositivo de entrada.",
	auto: "Detectar automáticamente",
	zh: "chino",
	en: "ingles",
	yue: "cantonés",
	ja: "japonés",
	es: "español",
	fr: "francés",
	de: "alemán",
	ru: "ruso",
	pt: "portugués",
	ko: "coreano",
	start: "Empezar a grabar",
	stop: "Detener y transcribir",
	cancel: "Cancelar",
	insert: "Insertar texto",
	loading: "Cargando servicios de reconocimiento…",
	requesting: "Permitir el acceso al micrófono para continuar...",
	recording: "Grabando…",
	interrupted: "La grabación fue interrumpida. Por favor inténtalo de nuevo.",
	local: "El audio se reconoce en la máquina que ejecuta DSH. Si es necesario descargar modelos, esa máquina debe poder acceder a la fuente seleccionada y sus servicios de archivos. Configure un proxy en esa máquina si es necesario.",
	cloud: "El audio se enviará al servicio en la nube seleccionado.",
	empty: "No se reconoce ningún discurso",
	cancelled: "Entrada de voz cancelada.",
	conflict: "Tu borrador cambió. La transcripción se conserva y se puede insertar en el cursor actual.",
	failed: "Error en el reconocimiento de voz: {message}",
	unavailable: "Este navegador no puede grabar audio. Utilice un navegador compatible con micrófono.",
	permission: "El acceso al micrófono está deshabilitado. Permitirlo en la configuración del navegador y del sistema.",
	tooLarge: "La grabación excede el límite del servicio. Pruebe con una grabación más corta.",
	"dictateCloud": "Dictar · reconocimiento en la nube",
	"transcribingCloud": "Reconociendo en la nube…",
	"providerAuto": "Automático (recomendado)",
	"providerCloud": "Reconocimiento en la nube de {name}",
	"providerLocal": "Reconocimiento local con {name}",
	"selection.current": "En uso: {name}",
	"selection.autoHelp": "Automático usa el reconocimiento en la nube mientras tienes sesión iniciada en DeepSeek o una clave de API configurada, y el local en caso contrario.",
	"languageFallback.host-local": "El reconocimiento local no admite {language}; el idioma se detectará automáticamente.",
	"languageFallback.cloud": "El reconocimiento en la nube detecta el idioma automáticamente.",
	"unavailable.sign-in-required": "Inicia sesión en DeepSeek o configura una clave de API para usarlo. No hace falta descargar modelos.",
	"signIn": "Iniciar sesión en DeepSeek",
	"useLocal": "Usar reconocimiento local",
	"signInPrompt.title": "El reconocimiento en la nube requiere una cuenta o una clave de API de DeepSeek",
	"signInPrompt.body": "El reconocimiento en la nube de DeepSeek está seleccionado. Inicia sesión en DeepSeek, o configura una clave de API en los ajustes de modelos, para usarlo sin descargar modelos.",
	"choicePrompt.title": "Preparar el reconocimiento de voz",
	"choicePrompt.body": "Inicia sesión en DeepSeek o configura una clave de API para usar el reconocimiento en la nube sin descargar modelos. También puedes descargar un modelo local para que las grabaciones se reconozcan solo en la máquina que ejecuta DSH.",
	"choicePrompt.download": "Descargar modelo local",
	"failure.sign-in-required": "Tu sesión de DeepSeek ha caducado. Vuelve a iniciar sesión.",
	"failure.rate-limited": "Demasiadas solicitudes. Inténtalo más tarde.",
	"failure.quota-exceeded": "Tu saldo de DeepSeek no es suficiente para el reconocimiento en la nube. Usa el reconocimiento local, o recarga y vuelve a intentarlo.",
	"failure.service-unavailable": "El reconocimiento en la nube no está disponible temporalmente.",
	"failure.invalid-audio": "El formato de la grabación no es compatible o supera el límite de duración del servicio.",
	"failure.timeout": "El reconocimiento agotó el tiempo de espera. Inténtalo de nuevo.",
	"failure.service-error": "El reconocimiento falló. Inténtalo de nuevo.",
	"failure.api-key-invalid": "La clave de API de DeepSeek no es válida. Revísala en los ajustes de modelos.",
	"cloudBilling": "El reconocimiento en la nube tiene coste y se cobra a tu cuenta o clave de API de DeepSeek.",
	"cloudGuide": "Guía de reconocimiento de voz",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
/** French dictionary, checked against the English keys. */
const fr = {
	dictate: "Dicter",
	"setupPrompt.title": "Configurer la saisie vocale avant l'enregistrement",
	"setupPrompt.body": "La saisie vocale est activée. La première utilisation nécessite le téléchargement et la préparation de modèles de reconnaissance locaux. Ouvrez les détails du plugin pour consulter les estimations d'espace disque, de mémoire et de temps avant de démarrer l'installation.",
	"setupPrompt.later": "Plus tard",
	"setupPrompt.open": "Aller à la configuration",
	"setupPrompt.trigger": "Ouvrir la configuration de la saisie vocale",
	"setupPrompt.details": "Ouvrir les paramètres du plugin vocal",
	"setupPrompt.unavailableTitle": "La reconnaissance vocale n'est pas prête",
	"setupPrompt.unavailableBody": "Ouvrez les détails du plug-in vocal pour vérifier l'état de reconnaissance, la progression de la préparation ou les erreurs.",
	"setup.local": "Les modèles locaux seront téléchargés sur la machine exécutant DSH. Aucun Python ou compilateur n'est requis.",
	"setup.disk": "Espace disque",
	"setup.diskValue": "Autoriser environ {gb}\xA0Go pour les modèles, l'environnement d'exécution et les caches de téléchargement",
	"setup.memory": "Mémoire",
	"setup.memoryValue": "À propos de {gb} GB avec le modèle chargé\xA0; la reconnaissance peut utiliser plus",
	"setup.time": "Première configuration",
	"setup.timeValue": "Prévoyez environ des minutes {min} à {max}, en fonction du réseau et de la machine.",
	"setup.estimateNote": "Ce sont des estimations\xA0; les réseaux lents peuvent prendre plus de temps. Les téléchargements sont réutilisés\xA0; les modèles inactifs libèrent de la mémoire par défaut.",
	"step.check": "Vérifiez les ressources locales",
	"step.model": "Préparer le modèle de reconnaissance",
	"step.vad": "Préparer le modèle de détection vocale",
	"step.verify": "Vérifier les fichiers de modèle",
	"step.load": "Charger {name}",
	"stepStatus.pending": "Pas démarré",
	"stepStatus.running": "En cours",
	"stepStatus.complete": "Terminé",
	"stepStatus.failed": "Échec",
	"stepStatus.cancelled": "Annulé",
	"short.downloading": "Téléchargement",
	"short.failed": "Échec de l'installation",
	retryRecording: "Enregistrer à nouveau",
	preparationSteps: "Étapes de préparation",
	"prepare": "Téléchargez et préparez",
	"retryPrepare": "Réessayer la préparation",
	"cancelPrepare": "Annuler la préparation",
	"downloadProgress": "Progression du téléchargement",
	"downloadBytes": "Télécharger : {completed} / {total} MB, {percent}%",
	"downloadUnknown": "Téléchargé {completed} MB",
	"elapsed": "En attente de {seconds} secondes",
	"preparationFailed": "Échec de la préparation\xA0: {message}",
	"download.network": "Impossible de télécharger {resource}\xA0: la connexion au service de téléchargement a échoué.",
	"download.dns": "Impossible de télécharger {resource}\xA0: l'adresse de téléchargement n'a pas pu être résolue.",
	"download.timeout": "Le téléchargement de {resource} a expiré.",
	"download.certificate": "Impossible de télécharger {resource}\xA0: la vérification du certificat a échoué.",
	"download.http": "Impossible de télécharger {resource}\xA0: le service de téléchargement a renvoyé HTTP {status}.",
	"download.integrity": "Le téléchargement de {resource} est incomplet ou la vérification a échoué.",
	"download.storage": "Impossible d'enregistrer {resource}\xA0: espace disque ou autorisation d'écriture insuffisante.",
	"download.unknown": "Impossible de préparer {resource}.",
	"downloadAdvice.network": "Vérifiez que la machine exécutant DSH peut accéder à la source de téléchargement et à ses services de téléchargement de modèles. Configurez un proxy sur cette machine si nécessaire, puis réessayez.",
	"downloadAdvice.dns": "Vérifiez les paramètres DNS et proxy sur la machine exécutant DSH. Confirmez qu'il peut résoudre le domaine source de téléchargement, puis réessayez.",
	"downloadAdvice.timeout": "Vérifiez la connexion réseau ou proxy sur la machine exécutant DSH, puis réessayez plus tard. Les fichiers téléchargés vérifiés sont conservés.",
	"downloadAdvice.certificate": "Vérifiez l'horloge système, les certificats de confiance et les paramètres de proxy sur la machine exécutant DSH, puis réessayez.",
	"downloadAdvice.http": "Confirmez que l'adresse de téléchargement est disponible et que le proxy peut accéder au service de téléchargement, ou réessayez plus tard.",
	"downloadAdvice.integrity": "Réessayez le téléchargement. Les autres dossiers complétés et vérifiés sont conservés.",
	"downloadAdvice.storage": "Vérifiez l'espace disque disponible et les autorisations d'écriture pour le répertoire modèle sur la machine exécutant DSH, puis réessayez.",
	"downloadAdvice.unknown": "Vérifiez les autorisations du réseau, de l'espace disque et du répertoire modèle sur la machine exécutant DSH, puis réessayez.",
	downloadSource: "Source du téléchargement\xA0: {source}",
	sourceChoice: "Source de téléchargement du modèle",
	sourceAuto: "Automatique (recommandé)",
	sourceHuggingFace: "Visage câlin",
	sourceMirror: "Miroir HF (miroir chinois)",
	sourceAutoHelp: "Préférez la première source qui répond et essayez-en une autre si un téléchargement échoue.",
	sourceManualHelp: "Téléchargez uniquement à partir de la source sélectionnée. Les fichiers téléchargés vérifiés sont réutilisés.",
	downloadCode: "Code d'erreur\xA0: {code}",
	"reconnecting": "Connexion à la reconnaissance vocale…",
	"preparation.unprepared": "La première utilisation télécharge les modèles de reconnaissance locaux.",
	"preparation.checking": "Vérification des ressources locales…",
	"preparation.loading": "Chargement de {name}…",
	"preparation.waking": "Réveiller la reconnaissance vocale locale…",
	"preparation.ready": "La reconnaissance vocale locale est prête.",
	"preparation.standby": "Des ressources locales sont préparées. L'enregistrement réveille le module de reconnaissance.",
	"preparation.cancelled": "Préparation annulée. Les téléchargements terminés sont conservés.",
	"preparation.cancelling": "Annulation de la préparation…",
	cloudReady: "La reconnaissance vocale dans le cloud est prête.",
	discard: "Supprimer la transcription",
	transcribingShort: "Transcription…",
	wakingShort: "Le réveil…",
	provider: "Service de reconnaissance",
	language: "Langue de reconnaissance",
	inputDevice: "Périphérique d'entrée",
	systemMicrophone: "Valeur par défaut du système",
	systemMicrophoneNamed: "Valeur par défaut du système ({name})",
	unnamedSelectedMicrophone: "Micro",
	unnamedMicrophone: "Micro {number}",
	inputLevel: "Niveau d'entrée du microphone",
	deviceUnavailable: "Indisponible",
	deviceMissing: "Micro indisponible. Choisissez un autre périphérique d'entrée.",
	auto: "Détecter automatiquement",
	zh: "Chinois",
	en: "Anglais",
	yue: "Cantonais",
	ja: "Japonais",
	es: "Espagnol",
	fr: "Français",
	de: "Allemand",
	ru: "Russe",
	pt: "Portugais",
	ko: "Coréen",
	start: "Commencer l'enregistrement",
	stop: "Arrêtez et transcrivez",
	cancel: "Annuler",
	insert: "Insérer du texte",
	loading: "Chargement des services de reconnaissance…",
	requesting: "Autoriser l’accès au microphone pour continuer…",
	recording: "Enregistrement…",
	interrupted: "L'enregistrement a été interrompu. Veuillez réessayer.",
	local: "L'audio est reconnu sur la machine exécutant DSH. Si les modèles doivent être téléchargés, cette machine doit pouvoir accéder à la source sélectionnée et à ses services de fichiers. Configurez un proxy sur cette machine si nécessaire.",
	cloud: "L'audio sera envoyé au service cloud sélectionné.",
	empty: "Aucun discours reconnu",
	cancelled: "Saisie vocale annulée.",
	conflict: "Votre brouillon a changé. La transcription est conservée et peut être insérée au niveau du curseur actuel.",
	failed: "Échec de la reconnaissance vocale\xA0: {message}",
	unavailable: "Ce navigateur ne peut pas enregistrer de son. Utilisez un navigateur prenant en charge le microphone.",
	permission: "L'accès au microphone est désactivé. Autorisez-le dans les paramètres du navigateur et du système.",
	tooLarge: "L'enregistrement dépasse la limite du service. Essayez un enregistrement plus court.",
	"dictateCloud": "Dicter · reconnaissance cloud",
	"transcribingCloud": "Reconnaissance dans le cloud…",
	"providerAuto": "Automatique (recommandé)",
	"providerCloud": "Reconnaissance cloud {name}",
	"providerLocal": "Reconnaissance locale {name}",
	"selection.current": "Utilisé actuellement : {name}",
	"selection.autoHelp": "Automatique utilise la reconnaissance cloud lorsque vous êtes connecté à DeepSeek ou qu'une clé API est configurée, et la reconnaissance locale sinon.",
	"languageFallback.host-local": "La reconnaissance locale ne prend pas en charge {language} ; la langue sera détectée automatiquement.",
	"languageFallback.cloud": "La reconnaissance cloud détecte la langue automatiquement.",
	"unavailable.sign-in-required": "Connectez-vous à DeepSeek ou configurez une clé API pour l'utiliser. Aucun téléchargement de modèle n'est nécessaire.",
	"signIn": "Se connecter à DeepSeek",
	"useLocal": "Utiliser la reconnaissance locale",
	"signInPrompt.title": "La reconnaissance cloud nécessite un compte ou une clé API DeepSeek",
	"signInPrompt.body": "La reconnaissance cloud DeepSeek est sélectionnée. Connectez-vous à DeepSeek, ou configurez une clé API dans les réglages des modèles, pour l'utiliser sans télécharger de modèle.",
	"choicePrompt.title": "Préparer la reconnaissance vocale",
	"choicePrompt.body": "Connectez-vous à DeepSeek ou configurez une clé API pour utiliser la reconnaissance cloud sans télécharger de modèle. Vous pouvez aussi télécharger un modèle local afin que les enregistrements soient reconnus uniquement sur la machine qui exécute DSH.",
	"choicePrompt.download": "Télécharger le modèle local",
	"failure.sign-in-required": "Votre connexion DeepSeek a expiré. Reconnectez-vous.",
	"failure.rate-limited": "Trop de requêtes. Réessayez plus tard.",
	"failure.quota-exceeded": "Votre solde DeepSeek est insuffisant pour la reconnaissance cloud. Utilisez la reconnaissance locale, ou rechargez et réessayez.",
	"failure.service-unavailable": "La reconnaissance cloud est temporairement indisponible.",
	"failure.invalid-audio": "Le format de l'enregistrement n'est pas pris en charge ou dépasse la durée maximale du service.",
	"failure.timeout": "La reconnaissance a expiré. Réessayez.",
	"failure.service-error": "La reconnaissance a échoué. Réessayez.",
	"failure.api-key-invalid": "La clé API DeepSeek n'est pas valide. Vérifiez-la dans les réglages des modèles.",
	"cloudBilling": "La reconnaissance cloud est payante et facturée à votre compte ou à votre clé API DeepSeek.",
	"cloudGuide": "Guide de reconnaissance vocale",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
/** German dictionary, checked against the English keys. */
const de = {
	dictate: "Diktieren",
	"setupPrompt.title": "Richten Sie vor der Aufnahme die Spracheingabe ein",
	"setupPrompt.body": "Die Spracheingabe ist aktiviert. Für die erste Verwendung müssen lokale Erkennungsmodelle heruntergeladen und vorbereitet werden. Öffnen Sie die Plugin-Details, um die Schätzungen zu Speicherplatz, Speicher und Zeit zu überprüfen, bevor Sie mit der Einrichtung beginnen.",
	"setupPrompt.later": "Später",
	"setupPrompt.open": "Gehen Sie zum Setup",
	"setupPrompt.trigger": "Öffnen Sie die Einrichtung der Spracheingabe",
	"setupPrompt.details": "Öffnen Sie die Sprach-Plugin-Einstellungen",
	"setupPrompt.unavailableTitle": "Die Spracherkennung ist noch nicht bereit",
	"setupPrompt.unavailableBody": "Öffnen Sie die Details des Sprach-Plugins, um den Erkennungsstatus, den Vorbereitungsfortschritt oder Fehler zu überprüfen.",
	"setup.local": "Lokale Modelle werden auf den Computer heruntergeladen, auf dem DSH ausgeführt wird. Es ist kein Python oder Compiler erforderlich.",
	"setup.disk": "Speicherplatz",
	"setup.diskValue": "Planen Sie etwa {gb} GB für Modelle, Laufzeit und Download-Caches ein",
	"setup.memory": "Erinnerung",
	"setup.memoryValue": "Über {gb} GB mit geladenem Modell; Anerkennung kann mehr gebrauchen",
	"setup.time": "Erste Einrichtung",
	"setup.timeValue": "Planen Sie je nach Netzwerk und Maschine etwa {min}–{max} Minuten ein",
	"setup.estimateNote": "Es handelt sich hierbei um Schätzungen; Bei langsamen Netzwerken kann es länger dauern. Downloads werden wiederverwendet; Leerlaufmodelle geben standardmäßig Speicher frei.",
	"step.check": "Überprüfen Sie lokale Ressourcen",
	"step.model": "Erkennungsmodell vorbereiten",
	"step.vad": "Bereiten Sie ein Spracherkennungsmodell vor",
	"step.verify": "Modelldateien überprüfen",
	"step.load": "Laden Sie {name}",
	"stepStatus.pending": "Nicht gestartet",
	"stepStatus.running": "In Bearbeitung",
	"stepStatus.complete": "Abgeschlossen",
	"stepStatus.failed": "Fehlgeschlagen",
	"stepStatus.cancelled": "Abgesagt",
	"short.downloading": "Herunterladen",
	"short.failed": "Die Einrichtung ist fehlgeschlagen",
	retryRecording: "Nochmals aufnehmen",
	preparationSteps: "Vorbereitungsschritte",
	"prepare": "Herunterladen und vorbereiten",
	"retryPrepare": "Wiederholen Sie die Vorbereitung",
	"cancelPrepare": "Vorbereitung abbrechen",
	"downloadProgress": "Download-Fortschritt",
	"downloadBytes": "Herunterladen: {completed} / {total} MB, {percent}%",
	"downloadUnknown": "{completed} MB heruntergeladen",
	"elapsed": "Warten {seconds} Sekunden",
	"preparationFailed": "Vorbereitung fehlgeschlagen: {message}",
	"download.network": "{resource} kann nicht heruntergeladen werden: Die Verbindung zum Download-Dienst ist fehlgeschlagen.",
	"download.dns": "{resource} kann nicht heruntergeladen werden: Die Download-Adresse konnte nicht aufgelöst werden.",
	"download.timeout": "Beim Herunterladen von {resource} ist eine Zeitüberschreitung aufgetreten.",
	"download.certificate": "{resource} kann nicht heruntergeladen werden: Zertifikatüberprüfung fehlgeschlagen.",
	"download.http": "{resource} kann nicht heruntergeladen werden: Der Download-Dienst hat HTTP {status} zurückgegeben.",
	"download.integrity": "Der Download von {resource} ist unvollständig oder die Überprüfung ist fehlgeschlagen.",
	"download.storage": "{resource} kann nicht gespeichert werden: nicht genügend Speicherplatz oder Schreibberechtigung.",
	"download.unknown": "{resource} konnte nicht vorbereitet werden.",
	"downloadAdvice.network": "Überprüfen Sie, ob der Computer, auf dem DSH ausgeführt wird, die Download-Quelle und ihre Modell-Download-Dienste erreichen kann. Konfigurieren Sie bei Bedarf einen Proxy auf diesem Computer und versuchen Sie es dann erneut.",
	"downloadAdvice.dns": "Überprüfen Sie die DNS- und Proxy-Einstellungen auf dem Computer, auf dem DSH ausgeführt wird. Bestätigen Sie, dass die Download-Quelldomäne aufgelöst werden kann, und versuchen Sie es dann erneut.",
	"downloadAdvice.timeout": "Überprüfen Sie die Netzwerk- oder Proxy-Verbindung auf dem Computer, auf dem DSH ausgeführt wird, und versuchen Sie es später erneut. Verifizierte heruntergeladene Dateien bleiben erhalten.",
	"downloadAdvice.certificate": "Überprüfen Sie die Systemuhr, vertrauenswürdige Zertifikate und Proxy-Einstellungen auf dem Computer, auf dem DSH ausgeführt wird, und versuchen Sie es dann erneut.",
	"downloadAdvice.http": "Bestätigen Sie, dass die Download-Adresse verfügbar ist und der Proxy den Download-Dienst erreichen kann, oder versuchen Sie es später noch einmal.",
	"downloadAdvice.integrity": "Versuchen Sie den Download erneut. Andere abgeschlossene und überprüfte Dateien bleiben erhalten.",
	"downloadAdvice.storage": "Überprüfen Sie den verfügbaren Speicherplatz und die Schreibberechtigung für das Modellverzeichnis auf dem Computer, auf dem DSH ausgeführt wird, und versuchen Sie es dann erneut.",
	"downloadAdvice.unknown": "Überprüfen Sie die Netzwerk-, Festplattenspeicher- und Modellverzeichnisberechtigungen auf dem Computer, auf dem DSH ausgeführt wird, und versuchen Sie es dann erneut.",
	downloadSource: "Download-Quelle: {source}",
	sourceChoice: "Modell-Downloadquelle",
	sourceAuto: "Automatisch (empfohlen)",
	sourceHuggingFace: "Umarmendes Gesicht",
	sourceMirror: "HF-Spiegel (China-Spiegel)",
	sourceAutoHelp: "Bevorzugen Sie die erste antwortende Quelle und versuchen Sie es mit einer anderen, wenn ein Download fehlschlägt.",
	sourceManualHelp: "Nur von der ausgewählten Quelle herunterladen. Verifizierte heruntergeladene Dateien werden wiederverwendet.",
	downloadCode: "Fehlercode: {code}",
	"reconnecting": "Verbindung zur Spracherkennung herstellen…",
	"preparation.unprepared": "Bei der ersten Verwendung werden die lokalen Erkennungsmodelle heruntergeladen.",
	"preparation.checking": "Lokale Ressourcen prüfen…",
	"preparation.loading": "Laden {name}…",
	"preparation.waking": "Lokale Spracherkennung aktivieren…",
	"preparation.ready": "Die lokale Spracherkennung ist bereit.",
	"preparation.standby": "Lokale Ressourcen werden vorbereitet. Durch die Aufnahme wird der Erkenner aktiviert.",
	"preparation.cancelled": "Vorbereitung abgebrochen. Abgeschlossene Downloads bleiben erhalten.",
	"preparation.cancelling": "Vorbereitung abbrechen…",
	cloudReady: "Die Cloud-Spracherkennung ist fertig.",
	discard: "Transkript verwerfen",
	transcribingShort: "Transkribieren…",
	wakingShort: "Aufwachen…",
	provider: "Anerkennungsdienst",
	language: "Erkennungssprache",
	inputDevice: "Eingabegerät",
	systemMicrophone: "Systemstandard",
	systemMicrophoneNamed: "Systemstandard ({name})",
	unnamedSelectedMicrophone: "Mikrofon",
	unnamedMicrophone: "Mikrofon {number}",
	inputLevel: "Mikrofoneingangspegel",
	deviceUnavailable: "Nicht verfügbar",
	deviceMissing: "Mikrofon nicht verfügbar. Wählen Sie ein anderes Eingabegerät.",
	auto: "Automatisch erkennen",
	zh: "Chinesisch",
	en: "Englisch",
	yue: "Kantonesisch",
	ja: "Japanisch",
	es: "Spanisch",
	fr: "Französisch",
	de: "Deutsch",
	ru: "Russisch",
	pt: "Portugiesisch",
	ko: "Koreanisch",
	start: "Starten Sie die Aufnahme",
	stop: "Stoppen Sie und transkribieren Sie",
	cancel: "Abbrechen",
	insert: "Text einfügen",
	loading: "Erkennungsdienste werden geladen…",
	requesting: "Mikrofonzugriff erlauben, um fortzufahren…",
	recording: "Aufnahme…",
	interrupted: "Die Aufnahme wurde unterbrochen. Bitte versuchen Sie es erneut.",
	local: "Audio wird auf dem Computer erkannt, auf dem DSH ausgeführt wird. Wenn Modelle heruntergeladen werden müssen, muss dieser Computer in der Lage sein, die ausgewählte Quelle und ihre Dateidienste zu erreichen. Konfigurieren Sie bei Bedarf einen Proxy auf diesem Computer.",
	cloud: "Audio wird an den ausgewählten Cloud-Dienst gesendet.",
	empty: "Keine Sprache erkannt",
	cancelled: "Spracheingabe abgebrochen.",
	conflict: "Ihr Entwurf wurde geändert. Das Transkript bleibt erhalten und kann am aktuellen Cursor eingefügt werden.",
	failed: "Spracherkennung fehlgeschlagen: {message}",
	unavailable: "Dieser Browser kann keine Audiodaten aufzeichnen. Verwenden Sie einen Browser mit Mikrofonunterstützung.",
	permission: "Der Mikrofonzugriff ist deaktiviert. Erlauben Sie es in den Browser- und Systemeinstellungen.",
	tooLarge: "Die Aufnahme überschreitet das Dienstlimit. Versuchen Sie es mit einer kürzeren Aufnahme.",
	"dictateCloud": "Diktieren · Cloud-Erkennung",
	"transcribingCloud": "Erkennung in der Cloud…",
	"providerAuto": "Automatisch (empfohlen)",
	"providerCloud": "{name}-Cloud-Erkennung",
	"providerLocal": "Lokale Erkennung mit {name}",
	"selection.current": "Aktuell verwendet: {name}",
	"selection.autoHelp": "Automatisch verwendet die Cloud-Erkennung, solange Sie bei DeepSeek angemeldet sind oder ein API-Schlüssel konfiguriert ist, andernfalls die lokale Erkennung.",
	"languageFallback.host-local": "Die lokale Erkennung unterstützt {language} nicht; die Sprache wird automatisch erkannt.",
	"languageFallback.cloud": "Die Cloud-Erkennung erkennt die Sprache automatisch.",
	"unavailable.sign-in-required": "Melden Sie sich bei DeepSeek an oder konfigurieren Sie einen API-Schlüssel, um sie zu verwenden. Es muss kein Modell heruntergeladen werden.",
	"signIn": "Bei DeepSeek anmelden",
	"useLocal": "Lokale Erkennung verwenden",
	"signInPrompt.title": "Die Cloud-Erkennung erfordert ein DeepSeek-Konto oder einen API-Schlüssel",
	"signInPrompt.body": "Die DeepSeek-Cloud-Erkennung ist ausgewählt. Melden Sie sich bei DeepSeek an oder konfigurieren Sie in den Modelleinstellungen einen API-Schlüssel, um sie ohne Modell-Download zu verwenden.",
	"choicePrompt.title": "Spracherkennung vorbereiten",
	"choicePrompt.body": "Melden Sie sich bei DeepSeek an oder konfigurieren Sie einen API-Schlüssel, um die Cloud-Erkennung ohne Modell-Download zu verwenden. Sie können auch ein lokales Modell herunterladen, damit Aufnahmen nur auf dem Rechner erkannt werden, auf dem DSH läuft.",
	"choicePrompt.download": "Lokales Modell herunterladen",
	"failure.sign-in-required": "Ihre DeepSeek-Anmeldung ist abgelaufen. Melden Sie sich erneut an.",
	"failure.rate-limited": "Zu viele Anfragen. Versuchen Sie es später erneut.",
	"failure.quota-exceeded": "Ihr DeepSeek-Guthaben reicht für die Cloud-Erkennung nicht aus. Verwenden Sie die lokale Erkennung oder laden Sie Guthaben auf und versuchen Sie es erneut.",
	"failure.service-unavailable": "Die Cloud-Erkennung ist vorübergehend nicht verfügbar.",
	"failure.invalid-audio": "Das Aufnahmeformat wird nicht unterstützt oder überschreitet die Höchstdauer des Dienstes.",
	"failure.timeout": "Zeitüberschreitung bei der Erkennung. Versuchen Sie es erneut.",
	"failure.service-error": "Die Erkennung ist fehlgeschlagen. Versuchen Sie es erneut.",
	"failure.api-key-invalid": "Der DeepSeek-API-Schlüssel ist ungültig. Prüfen Sie ihn in den Modelleinstellungen.",
	"cloudBilling": "Die Cloud-Erkennung ist kostenpflichtig und wird Ihrem DeepSeek-Konto oder API-Schlüssel berechnet.",
	"cloudGuide": "Leitfaden zur Spracherkennung",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
/** Russian dictionary, checked against the English keys. */
const ru = {
	dictate: "Диктовать",
	"setupPrompt.title": "Настройте голосовой ввод перед записью",
	"setupPrompt.body": "Голосовой ввод включен. Для первого использования требуется загрузка и подготовка моделей локального распознавания. Откройте подробности плагина, чтобы перед началом настройки посмотреть, сколько примерно нужно места на диске, памяти и времени.",
	"setupPrompt.later": "Позже",
	"setupPrompt.open": "Перейти к настройке",
	"setupPrompt.trigger": "Открыть настройку голосового ввода",
	"setupPrompt.details": "Открыть настройки голосового плагина",
	"setupPrompt.unavailableTitle": "Распознавание речи не готово",
	"setupPrompt.unavailableBody": "Откройте подробности голосового плагина, чтобы проверить статус распознавания, ход подготовки или наличие ошибок.",
	"setup.local": "Локальные модели будут скачаны на компьютер, на котором работает DSH. Не требуется ни Python, ни компилятор.",
	"setup.disk": "Дисковое пространство",
	"setup.diskValue": "Потребуется около {gb} ГБ для моделей, среды выполнения и кэша загрузок",
	"setup.memory": "Память",
	"setup.memoryValue": "Около {gb} ГБ с загруженной моделью; распознавание может использовать больше",
	"setup.time": "Первая настройка",
	"setup.timeValue": "Потребуется примерно {min}–{max} мин в зависимости от сети и компьютера",
	"setup.estimateNote": "Это приблизительные значения; при медленной сети может потребоваться больше времени. Загруженные файлы используются повторно; бездействующие модели по умолчанию освобождают память.",
	"step.check": "Проверка локальных ресурсов",
	"step.model": "Подготовка модели распознавания",
	"step.vad": "Подготовка модели обнаружения голоса",
	"step.verify": "Проверка файлов модели",
	"step.load": "Загрузка {name}",
	"stepStatus.pending": "Не запущено",
	"stepStatus.running": "В процессе",
	"stepStatus.complete": "Завершено",
	"stepStatus.failed": "Ошибка",
	"stepStatus.cancelled": "Отменено",
	"short.downloading": "Загрузка",
	"short.failed": "Настройка не удалась",
	retryRecording: "Записать еще раз",
	preparationSteps: "Этапы подготовки",
	"prepare": "Скачать и подготовить",
	"retryPrepare": "Повторить подготовку",
	"cancelPrepare": "Отменить подготовку",
	"downloadProgress": "Прогресс загрузки",
	"downloadBytes": "Скачано: {completed} / {total} МБ, {percent}%",
	"downloadUnknown": "Скачано {completed} МБ",
	"elapsed": "Ожидание: {seconds} с",
	"preparationFailed": "Подготовка не удалась: {message}",
	"download.network": "Невозможно загрузить {resource}: не удалось подключиться к службе загрузки.",
	"download.dns": "Невозможно загрузить {resource}: не удалось определить адрес загрузки.",
	"download.timeout": "Время ожидания загрузки {resource} истекло.",
	"download.certificate": "Невозможно загрузить {resource}: проверка сертификата не удалась.",
	"download.http": "Невозможно загрузить {resource}: служба загрузки вернула HTTP {status}.",
	"download.integrity": "Загрузка {resource} не завершена или не прошла проверку.",
	"download.storage": "Невозможно сохранить {resource}: недостаточно места на диске или нет разрешения на запись.",
	"download.unknown": "Не удалось подготовить {resource}.",
	"downloadAdvice.network": "Убедитесь, что компьютер, на котором работает DSH, может подключиться к источнику загрузки и его службам загрузки моделей. При необходимости настройте прокси-сервер на этом компьютере, а затем повторите попытку.",
	"downloadAdvice.dns": "Проверьте настройки DNS и прокси на компьютере, на котором работает DSH. Убедитесь, что он может разрешить доменное имя источника загрузки, затем повторите попытку.",
	"downloadAdvice.timeout": "Проверьте сетевое или прокси-соединение на компьютере, на котором работает DSH, затем повторите попытку позже. Проверенные загруженные файлы сохраняются.",
	"downloadAdvice.certificate": "Проверьте системные часы, доверенные сертификаты и настройки прокси-сервера на компьютере, на котором работает DSH, затем повторите попытку.",
	"downloadAdvice.http": "Убедитесь, что адрес загрузки доступен и прокси-сервер может связаться со службой загрузки, или повторите попытку позже.",
	"downloadAdvice.integrity": "Повторите загрузку. Остальные полностью загруженные и проверенные файлы сохраняются.",
	"downloadAdvice.storage": "Проверьте доступное дисковое пространство и разрешение на запись для каталога модели на компьютере, на котором работает DSH, затем повторите попытку.",
	"downloadAdvice.unknown": "Проверьте сеть, дисковое пространство и права доступа к каталогу модели на компьютере, на котором работает DSH, затем повторите попытку.",
	downloadSource: "Источник загрузки: {source}",
	sourceChoice: "Источник загрузки модели",
	sourceAuto: "Автоматически (рекомендуется)",
	sourceHuggingFace: "Hugging Face",
	sourceMirror: "HF-Mirror (китайское зеркало)",
	sourceAutoHelp: "Предпочтение отдается источнику, ответившему первым; при сбое загрузки используется другой.",
	sourceManualHelp: "Загрузка выполняется только из выбранного источника. Проверенные загруженные файлы используются повторно.",
	downloadCode: "Код ошибки: {code}",
	"reconnecting": "Подключение к распознаванию речи…",
	"preparation.unprepared": "Для первого использования нужно скачать модели локального распознавания.",
	"preparation.checking": "Проверка локальных ресурсов…",
	"preparation.loading": "Загрузка {name}…",
	"preparation.waking": "Пробуждение локального распознавания речи…",
	"preparation.ready": "Локальное распознавание речи готово.",
	"preparation.standby": "Локальные ресурсы подготовлены. Распознаватель пробуждается при записи.",
	"preparation.cancelled": "Подготовка отменена. Завершенные загрузки сохраняются.",
	"preparation.cancelling": "Отмена подготовки…",
	cloudReady: "Облачное распознавание речи готово.",
	discard: "Удалить расшифровку",
	transcribingShort: "Расшифровка…",
	wakingShort: "Пробуждение…",
	provider: "Служба распознавания",
	language: "Язык распознавания",
	inputDevice: "Устройство ввода",
	systemMicrophone: "Системное значение по умолчанию",
	systemMicrophoneNamed: "Системное значение по умолчанию ({name})",
	unnamedSelectedMicrophone: "Микрофон",
	unnamedMicrophone: "Микрофон {number}",
	inputLevel: "Входной уровень микрофона",
	deviceUnavailable: "Недоступно",
	deviceMissing: "Микрофон недоступен. Выберите другое устройство ввода.",
	auto: "Определять автоматически",
	zh: "Китайский",
	en: "Английский",
	yue: "Кантонский",
	ja: "Японский",
	es: "Испанский",
	fr: "Французский",
	de: "Немецкий",
	ru: "Русский",
	pt: "Португальский",
	ko: "Корейский",
	start: "Начать запись",
	stop: "Остановить и расшифровать",
	cancel: "Отмена",
	insert: "Вставить текст",
	loading: "Загрузка служб распознавания…",
	requesting: "Разрешите доступ к микрофону, чтобы продолжить…",
	recording: "Запись…",
	interrupted: "Запись была прервана. Пожалуйста, попробуйте еще раз.",
	local: "Аудио распознается на компьютере, на котором работает DSH. Если модели необходимо загрузить, этот компьютер должен иметь доступ к выбранному источнику и его файловым службам. При необходимости настройте прокси-сервер на этом компьютере.",
	cloud: "Аудио будет отправлено в выбранный облачный сервис.",
	empty: "Речь не распознана",
	cancelled: "Голосовой ввод отменен.",
	conflict: "Ваш черновик изменился. Расшифровка сохранена, и ее можно вставить в текущую позицию курсора.",
	failed: "Не удалось распознать речь: {message}",
	unavailable: "Этот браузер не может записывать звук. Используйте браузер с поддержкой микрофона.",
	permission: "Доступ к микрофону отключен. Разрешите его в настройках браузера и системы.",
	tooLarge: "Запись превышает лимит службы распознавания. Попробуйте более короткую запись.",
	"dictateCloud": "Диктовать · облачное распознавание",
	"transcribingCloud": "Распознавание в облаке…",
	"providerAuto": "Автоматически (рекомендуется)",
	"providerCloud": "Облачное распознавание {name}",
	"providerLocal": "Локальное распознавание {name}",
	"selection.current": "Сейчас используется: {name}",
	"selection.autoHelp": "Автоматический режим использует облачное распознавание, пока выполнен вход в DeepSeek или настроен ключ API, и локальное в остальных случаях.",
	"languageFallback.host-local": "Локальное распознавание не поддерживает язык «{language}»; язык будет определён автоматически.",
	"languageFallback.cloud": "Облачное распознавание определяет язык автоматически.",
	"unavailable.sign-in-required": "Войдите в DeepSeek или настройте ключ API, чтобы пользоваться им. Скачивать модели не нужно.",
	"signIn": "Войти в DeepSeek",
	"useLocal": "Использовать локальное распознавание",
	"signInPrompt.title": "Для облачного распознавания нужен аккаунт или ключ API DeepSeek",
	"signInPrompt.body": "Выбрано облачное распознавание DeepSeek. Войдите в DeepSeek или настройте ключ API в настройках моделей, чтобы пользоваться им без загрузки моделей.",
	"choicePrompt.title": "Подготовка распознавания речи",
	"choicePrompt.body": "Войдите в DeepSeek или настройте ключ API, чтобы пользоваться облачным распознаванием без загрузки моделей. Можно также скачать локальную модель, чтобы записи распознавались только на компьютере, где запущен DSH.",
	"choicePrompt.download": "Скачать локальную модель",
	"failure.sign-in-required": "Срок действия входа в DeepSeek истёк. Войдите снова.",
	"failure.rate-limited": "Слишком много запросов. Повторите попытку позже.",
	"failure.quota-exceeded": "На балансе DeepSeek недостаточно средств для облачного распознавания. Используйте локальное распознавание или пополните баланс и повторите попытку.",
	"failure.service-unavailable": "Облачное распознавание временно недоступно.",
	"failure.invalid-audio": "Формат записи не поддерживается, или ее длительность превышает лимит службы распознавания.",
	"failure.timeout": "Время ожидания распознавания истекло. Повторите попытку.",
	"failure.service-error": "Не удалось распознать речь. Повторите попытку.",
	"failure.api-key-invalid": "Ключ API DeepSeek недействителен. Проверьте его в настройках моделей.",
	"cloudBilling": "Облачное распознавание платное и оплачивается с аккаунта DeepSeek или по ключу API.",
	"cloudGuide": "Руководство по распознаванию речи",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
/** Portuguese dictionary, checked against the English keys. */
const pt = {
	dictate: "Ditar",
	"setupPrompt.title": "Configure a entrada de voz antes de gravar",
	"setupPrompt.body": "A entrada de voz está habilitada. A primeira utilização requer o download e a preparação de modelos de reconhecimento local. Abra os detalhes do plug-in para revisar as estimativas de espaço em disco, memória e tempo antes de iniciar a configuração.",
	"setupPrompt.later": "Mais tarde",
	"setupPrompt.open": "Vá para configuração",
	"setupPrompt.trigger": "Abra a configuração de entrada de voz",
	"setupPrompt.details": "Abra as configurações do plugin de voz",
	"setupPrompt.unavailableTitle": "O reconhecimento de fala não está pronto",
	"setupPrompt.unavailableBody": "Abra os detalhes do plugin de voz para verificar o status do reconhecimento, o progresso da preparação ou erros.",
	"setup.local": "Os modelos locais serão baixados para a máquina que executa DSH. Nenhum Python ou compilador é necessário.",
	"setup.disk": "Espaço em disco",
	"setup.diskValue": "Permitir cerca de {gb} GB para modelos, tempo de execução e caches de download",
	"setup.memory": "Memória",
	"setup.memoryValue": "Cerca de {gb} GB com o modelo carregado; o reconhecimento pode usar mais",
	"setup.time": "Primeira configuração",
	"setup.timeValue": "Aguarde aproximadamente {min}–{max} minutos, dependendo da rede e da máquina",
	"setup.estimateNote": "Estas são estimativas; redes lentas podem demorar mais. Os downloads são reutilizados; modelos inativos liberam memória por padrão.",
	"step.check": "Verifique os recursos locais",
	"step.model": "Preparar modelo de reconhecimento",
	"step.vad": "Preparar modelo de detecção de voz",
	"step.verify": "Verifique os arquivos do modelo",
	"step.load": "Carregar {name}",
	"stepStatus.pending": "Não iniciado",
	"stepStatus.running": "Em andamento",
	"stepStatus.complete": "Concluído",
	"stepStatus.failed": "Falha",
	"stepStatus.cancelled": "Cancelado",
	"short.downloading": "Baixando",
	"short.failed": "Falha na configuração",
	retryRecording: "Grave novamente",
	preparationSteps: "Etapas de preparação",
	"prepare": "Baixe e prepare",
	"retryPrepare": "Tentar novamente a preparação",
	"cancelPrepare": "Cancelar preparação",
	"downloadProgress": "Progresso do download",
	"downloadBytes": "Baixar: {completed} / {total} MB, {percent}%",
	"downloadUnknown": "Download de {completed} MB",
	"elapsed": "Aguardando {seconds} segundos",
	"preparationFailed": "Falha na preparação: {message}",
	"download.network": "Não é possível fazer download de {resource}: falha na conexão com o serviço de download.",
	"download.dns": "Não é possível fazer download de {resource}: o endereço de download não pôde ser resolvido.",
	"download.timeout": "O download de {resource} expirou.",
	"download.certificate": "Não é possível fazer download de {resource}: falha na verificação do certificado.",
	"download.http": "Não é possível fazer download de {resource}: o serviço de download retornou HTTP {status}.",
	"download.integrity": "O download de {resource} está incompleto ou falhou na verificação.",
	"download.storage": "Não é possível salvar {resource}: espaço em disco ou permissão de gravação insuficientes.",
	"download.unknown": "Não foi possível preparar {resource}.",
	"downloadAdvice.network": "Verifique se a máquina que executa DSH pode acessar a origem de download e seus serviços de download de modelo. Configure um proxy nessa máquina, se necessário, e tente novamente.",
	"downloadAdvice.dns": "Verifique as configurações de DNS e proxy na máquina que executa DSH. Confirme se ele pode resolver o domínio de origem do download e tente novamente.",
	"downloadAdvice.timeout": "Verifique a conexão de rede ou proxy na máquina que executa DSH e tente novamente mais tarde. Os arquivos baixados verificados são retidos.",
	"downloadAdvice.certificate": "Verifique o relógio do sistema, os certificados confiáveis e as configurações de proxy na máquina que executa DSH e tente novamente.",
	"downloadAdvice.http": "Confirme se o endereço de download está disponível e se o proxy pode acessar o serviço de download ou tente novamente mais tarde.",
	"downloadAdvice.integrity": "Tente novamente o download. Outros arquivos concluídos e verificados são retidos.",
	"downloadAdvice.storage": "Verifique o espaço em disco disponível e a permissão de gravação para o diretório de modelo na máquina que executa DSH e tente novamente.",
	"downloadAdvice.unknown": "Verifique as permissões de rede, espaço em disco e diretório de modelo na máquina que executa DSH e tente novamente.",
	downloadSource: "Fonte de download: {source}",
	sourceChoice: "Fonte de download do modelo",
	sourceAuto: "Automático (recomendado)",
	sourceHuggingFace: "Abraçando o rosto",
	sourceMirror: "Espelho HF (espelho da China)",
	sourceAutoHelp: "Prefira a primeira fonte de resposta e tente outra se o download falhar.",
	sourceManualHelp: "Baixe apenas da fonte selecionada. Os arquivos baixados verificados são reutilizados.",
	downloadCode: "Código de erro: {code}",
	"reconnecting": "Conectando ao reconhecimento de fala…",
	"preparation.unprepared": "O primeiro uso baixa os modelos de reconhecimento local.",
	"preparation.checking": "Verificando recursos locais…",
	"preparation.loading": "Carregando {name}…",
	"preparation.waking": "Ativando o reconhecimento de fala local…",
	"preparation.ready": "O reconhecimento de fala local está pronto.",
	"preparation.standby": "Os recursos locais estão preparados. A gravação desperta o reconhecedor.",
	"preparation.cancelled": "Preparação cancelada. Os downloads concluídos são retidos.",
	"preparation.cancelling": "Cancelando a preparação…",
	cloudReady: "O reconhecimento de fala na nuvem está pronto.",
	discard: "Descartar transcrição",
	transcribingShort: "Transcrevendo…",
	wakingShort: "Acordando…",
	provider: "Serviço de reconhecimento",
	language: "Linguagem de reconhecimento",
	inputDevice: "Dispositivo de entrada",
	systemMicrophone: "Padrão do sistema",
	systemMicrophoneNamed: "Padrão do sistema ({name})",
	unnamedSelectedMicrophone: "Microfone",
	unnamedMicrophone: "Microfone {number}",
	inputLevel: "Nível de entrada do microfone",
	deviceUnavailable: "Indisponível",
	deviceMissing: "Microfone indisponível. Escolha outro dispositivo de entrada.",
	auto: "Detectar automaticamente",
	zh: "Chinês",
	en: "Inglês",
	yue: "cantonês",
	ja: "Japonês",
	es: "espanhol",
	fr: "francês",
	de: "alemão",
	ru: "russo",
	pt: "português",
	ko: "Coreano",
	start: "Comece a gravar",
	stop: "Pare e transcreva",
	cancel: "Cancelar",
	insert: "Inserir texto",
	loading: "Carregando serviços de reconhecimento…",
	requesting: "Permitir que o acesso ao microfone continue…",
	recording: "Gravando…",
	interrupted: "A gravação foi interrompida. Por favor, tente novamente.",
	local: "O áudio é reconhecido na máquina que executa DSH. Se os modelos precisarem ser baixados, essa máquina deverá ser capaz de acessar a fonte selecionada e seus serviços de arquivo. Configure um proxy nessa máquina, se necessário.",
	cloud: "O áudio será enviado para o serviço de nuvem selecionado.",
	empty: "Nenhuma fala reconhecida",
	cancelled: "Entrada de voz cancelada.",
	conflict: "Seu rascunho foi alterado. A transcrição é preservada e pode ser inserida no cursor atual.",
	failed: "Falha no reconhecimento de fala: {message}",
	unavailable: "Este navegador não pode gravar áudio. Use um navegador com suporte para microfone.",
	permission: "O acesso ao microfone está desativado. Permita nas configurações do navegador e do sistema.",
	tooLarge: "A gravação excede o limite de serviço. Experimente uma gravação mais curta.",
	"dictateCloud": "Ditar · reconhecimento na nuvem",
	"transcribingCloud": "A reconhecer na nuvem…",
	"providerAuto": "Automático (recomendado)",
	"providerCloud": "Reconhecimento na nuvem da {name}",
	"providerLocal": "Reconhecimento local com {name}",
	"selection.current": "Em uso: {name}",
	"selection.autoHelp": "O modo automático usa o reconhecimento na nuvem enquanto tem sessão iniciada na DeepSeek ou uma chave de API configurada, e o local nos restantes casos.",
	"languageFallback.host-local": "O reconhecimento local não suporta {language}; o idioma será detetado automaticamente.",
	"languageFallback.cloud": "O reconhecimento na nuvem deteta o idioma automaticamente.",
	"unavailable.sign-in-required": "Inicie sessão na DeepSeek ou configure uma chave de API para o utilizar. Não é necessário transferir modelos.",
	"signIn": "Iniciar sessão na DeepSeek",
	"useLocal": "Usar reconhecimento local",
	"signInPrompt.title": "O reconhecimento na nuvem requer uma conta ou uma chave de API da DeepSeek",
	"signInPrompt.body": "O reconhecimento na nuvem da DeepSeek está selecionado. Inicie sessão na DeepSeek, ou configure uma chave de API nas definições de modelos, para o utilizar sem transferir modelos.",
	"choicePrompt.title": "Preparar o reconhecimento de voz",
	"choicePrompt.body": "Inicie sessão na DeepSeek ou configure uma chave de API para usar o reconhecimento na nuvem sem transferir modelos. Também pode transferir um modelo local para que as gravações sejam reconhecidas apenas na máquina que executa o DSH.",
	"choicePrompt.download": "Transferir modelo local",
	"failure.sign-in-required": "A sua sessão na DeepSeek expirou. Inicie sessão novamente.",
	"failure.rate-limited": "Demasiados pedidos. Tente novamente mais tarde.",
	"failure.quota-exceeded": "O seu saldo DeepSeek é insuficiente para o reconhecimento na nuvem. Use o reconhecimento local, ou carregue o saldo e tente novamente.",
	"failure.service-unavailable": "O reconhecimento na nuvem está temporariamente indisponível.",
	"failure.invalid-audio": "O formato da gravação não é suportado ou excede o limite de duração do serviço.",
	"failure.timeout": "O reconhecimento excedeu o tempo limite. Tente novamente.",
	"failure.service-error": "O reconhecimento falhou. Tente novamente.",
	"failure.api-key-invalid": "A chave de API da DeepSeek não é válida. Verifique-a nas definições de modelos.",
	"cloudBilling": "O reconhecimento na nuvem tem custos, cobrados à sua conta ou chave de API da DeepSeek.",
	"cloudGuide": "Guia de reconhecimento de voz",
	"cloudGuideUrl": "https://api-docs.deepseek.com/guides/asr"
};
//#endregion
//#region src/core/locales.ts
/**
* Every string this plugin adds to the locale service.
*
* The official voice component ships its own dictionaries; these overlay the
* command label and the settings page's copy. Keys are flat: the locale service
* indexes dictionaries literally, so `'settings.label'` is the key, not a path.
*/
/** The plugin's locale namespace. */
const NAMESPACE = "g9n9n-remote";
const COMMAND_LABEL = {
	zh: "任意输入框语音输入",
	en: "Voice input in any text field",
	ja: "任意の入力欄で音声入力",
	es: "Dictado en cualquier campo de texto",
	fr: "Dictée dans n’importe quel champ",
	de: "Spracheingabe in jedem Textfeld",
	ru: "Голосовой ввод в любом поле",
	pt: "Ditado em qualquer campo de texto"
};
/** The settings page's own copy; English carries every language written by hand here. */
const SETTINGS_TEXT = {
	zh: {
		"settings.label": "G9N9N 遥控器",
		"settings.voice": "语音输入",
		"settings.voiceHint": "按下它开始录音，再按一次停止并转写。",
		"settings.submit": "提交",
		"settings.submitHint": "按下它等同按回车：把当前输入框的内容提交出去。",
		"settings.empty": "还没有自定义触发键。",
		"settings.capture": "录制按键",
		"settings.capturing": "请按下按键或鼠标键…",
		"settings.captured": "已添加：",
		"settings.rejected": "这个组合无法用作触发键：",
		"settings.remove": "删除",
		"settings.close": "隐藏此设置页",
		"settings.stale": "官方语音组件已更新（基线 {baseline} → 当前 {current}），当前仍在使用旧副本，建议更新插件。",
		"settings.staleUnknown": "无法确认官方语音组件是否同步（{reason}），当前按原样运行。",
		"settings.staleBroken": "官方组件与当前副本不兼容，浮动麦克风已停用，请更新插件。",
		"settings.remote": "遥控器",
		"settings.remoteHint": "语音键使用遥控器自己的麦克风；键盘快捷键和浮动按钮使用系统麦克风。",
		"settings.remoteRecent": "最近活动",
		"settings.device": "遥控器",
		"settings.deviceNone": "未连接",
		"settings.deviceOnly": "已连接（唯一）",
		"settings.deviceMany": "有多只，请选择",
		"settings.deviceStale": "已记住的那只不在线，请选择",
		"settings.deviceGone": "不在线",
		"settings.access": "权限",
		"settings.accessGranted": "已授权",
		"settings.accessMissing": "未授权",
		"settings.accessUnsupported": "不支持",
		"settings.accessCopy": "复制命令",
		"settings.accessCopied": "已复制",
		"settings.accessRecheck": "重新检测",
		"settings.accessProfileDownload": "下载按键兼容性描述文件（.mobileconfig）",
		"settings.mediaKeys": "媒体键",
		"settings.mediaKeysOn": "系统仍在把媒体键交给播放器",
		"settings.mediaKeysOff": "已停用",
		"settings.mic": "遥控器麦克风",
		"settings.micOn": "开启（按住说话）",
		"settings.micOff": "关闭（用系统麦克风）",
		"settings.micDisable": "关闭遥控器麦克风",
		"settings.micEnable": "恢复遥控器麦克风",
		"settings.micHint": "关闭后，遥控器的语音键等同于插件快捷键：按一下开始系统录音，再按一下结束。这条设置跨平台通用。",
		"settings.micFailed": "保存失败，请重试。",
		"settings.micUnsupported": "本机没有遥控器链路，这条设置暂时不会生效。",
		"settings.mediaKeysHint": "停用后：本机所有媒体键（播放/暂停、上一首/下一首）失效，不只是这只遥控器；音量与静音不受影响；重启后仍保持，需用下面的命令恢复。",
		"settings.mediaKeysDisable": "停用媒体键服务（复制到终端执行）",
		"settings.mediaKeysRestore": "恢复媒体键服务（复制到终端执行）",
		"settings.mediaKeysCheck": "重新检查",
		"settings.keyPath": "按键通道",
		"settings.keyPathHid": "原生 HID（未使用描述文件）",
		"settings.keyPathLog": "蓝牙日志恢复（描述文件生效中）",
		"settings.keyPathEtw": "BthPort ETW（Windows 蓝牙跟踪）",
		"settings.remoteKeys": "遥控器按键",
		"settings.remoteKeysReady": "已就绪",
		"settings.remoteKeysAttention": "需要配置",
		"settings.remoteKeysCopy": "复制命令",
		"settings.remoteKeysCopied": "已复制",
		"settings.remoteKeysRecheck": "重新检测",
		"settings.remoteKeysUnsupported": "当前平台尚未实现按键支持。",
		"settings.keys": "按键映射",
		"settings.keysHint": "按下即触发。方向键移动光标，返回键删除一个字符，OK 提交，音量键滚动页面。下列按键可以绑定任意快捷键。",
		"settings.keyVoice": "语音键",
		"settings.keyRing": "方向环",
		"settings.keyVoiceHint": "按住说话，松开结束。文字落在光标处或对话输入框。",
		"settings.keyRingHint": "方向环本身不是按键，它的四个方向各自绑定。",
		"settings.keyUpHint": "光标上移一行；已在首行则跳到开头。",
		"settings.keyDownHint": "光标下移一行；已在末行则跳到结尾。",
		"settings.keyLeftHint": "光标左移一个字符。",
		"settings.keyRightHint": "光标右移一个字符。",
		"settings.keyOkHint": "提交当前输入。",
		"settings.keyBackHint": "删除光标前的一个字符。",
		"settings.keyVolumeUpHint": "向上滚动页面。",
		"settings.keyVolumeDownHint": "向下滚动页面。",
		"settings.keysBindable": "可绑定",
		"settings.keysFixed": "固定",
		"settings.keysUnbound": "未绑定",
		"settings.keysBind": "绑定",
		"settings.keysDefault": "默认",
		"settings.keyDefaultBackspace": "删除光标前的一个字符",
		"settings.keysRestoreDefault": "恢复默认",
		"settings.keysState": "状态",
		"settings.keysHandled": "插件接管",
		"settings.keysHandedOver": "插件不接管",
		"settings.keysTakeOver": "改为插件不接管",
		"settings.keysTakeBack": "恢复插件接管",
		"settings.keysIgnoredHint": "插件不处理这个键：固定动作、绑定和默认值都不执行，按键只交给系统。",
		"settings.keyUp": "上",
		"settings.keyDown": "下",
		"settings.keyLeft": "左",
		"settings.keyRight": "右",
		"settings.keyOk": "OK（提交）",
		"settings.keyBack": "返回（删除一个字符）",
		"settings.keyVolumeUp": "音量＋（向上滚动）",
		"settings.keyVolumeDown": "音量－（向下滚动）",
		"settings.key.home": "主页",
		"settings.key.mute": "静音",
		"settings.key.youtube": "YouTube",
		"settings.key.netflix": "Netflix",
		"settings.key.input": "输入源",
		"settings.key.power": "电源",
		"settings.remoteNone": "还没有触发记录。",
		"remote_mic_timeout": "没有收到声音。",
		"remote_mic_empty": "没有识别到语音。",
		"remote_link_lost": "遥控器连接中断，末尾的话可能缺失。",
		"remote_insert_failed": "已经识别，但没有可写入的输入框。",
		"remote_dictation_failed": "遥控器语音输入失败。",
		"remote_recording": "遥控器录音中…",
		"remote_transcribing": "识别中…",
		"remote_waking": "唤醒语音模型…",
		"remote_replay": "这次录音是在页面断开期间完成的，文字已插入。",
		"speech_not_ready": "语音识别服务尚未就绪。",
		"speech_missing": "没有可用的语音识别服务。",
		"speech_failed": "语音识别失败。",
		"settings.version": "插件版本",
		"settings.versionBuilt": "构建基准",
		"settings.versionRunning": "当前 DSH",
		"settings.versionMatch": "一致",
		"settings.versionDiffers": "不一致，插件通常仍可用",
		"settings.versionUnknown": "无法读取当前 DSH 版本",
		"badge.changed": "官方语音组件已更新，建议更新插件",
		"badge.unknown": "无法核对官方语音组件版本",
		"badge.broken": "官方组件与当前副本不兼容，浮动麦克风已停用"
	},
	en: {
		"settings.label": "G9N9N Remote",
		"settings.voice": "Voice input",
		"settings.voiceHint": "Press it to start recording, press it again to stop and transcribe.",
		"settings.submit": "Submit",
		"settings.submitHint": "Press it to send what a plain Enter would send from the current field.",
		"settings.empty": "No custom trigger yet.",
		"settings.capture": "Record a trigger",
		"settings.capturing": "Press a key or a mouse button…",
		"settings.captured": "Added:",
		"settings.rejected": "That combination cannot be a trigger:",
		"settings.remove": "Remove",
		"settings.close": "Hide this page",
		"settings.stale": "The official voice UI changed ({baseline} -> {current}). This copy still runs; update the plugin when you can.",
		"settings.staleUnknown": "Could not confirm the official voice UI is in sync ({reason}); running this copy as-is.",
		"settings.staleBroken": "The official UI and this copy disagree; the floating microphone is disabled. Please update the plugin.",
		"settings.remote": "Remote",
		"settings.remoteHint": "The voice key records from the remote microphone; shortcuts and the floating button use the system microphone.",
		"settings.remoteRecent": "Recent activity",
		"settings.device": "Remote",
		"settings.deviceNone": "Not connected",
		"settings.deviceOnly": "Connected (the only one)",
		"settings.deviceMany": "Several connected; choose one",
		"settings.deviceStale": "The remembered one is not connected; choose one",
		"settings.deviceGone": "not connected",
		"settings.access": "Permission",
		"settings.accessGranted": "Granted",
		"settings.accessMissing": "Not granted",
		"settings.accessUnsupported": "Not supported",
		"settings.accessCopy": "Copy command",
		"settings.accessCopied": "Copied",
		"settings.accessRecheck": "Check again",
		"settings.accessProfileDownload": "Download the key compatibility profile (.mobileconfig)",
		"settings.mediaKeys": "Media keys",
		"settings.mediaKeysOn": "the system still hands media keys to a player",
		"settings.mediaKeysOff": "disabled",
		"settings.mic": "Remote microphone",
		"settings.micOn": "on (hold to talk)",
		"settings.micOff": "off (system microphone)",
		"settings.micDisable": "Turn the remote microphone off",
		"settings.micEnable": "Use the remote microphone again",
		"settings.micHint": "When off, the remote's voice key does what the plugin's shortcut does: press once to start the system recording, press again to stop. Shared by every platform.",
		"settings.micFailed": "Could not save; please try again.",
		"settings.micUnsupported": "This machine has no remote link, so this setting has no effect here.",
		"settings.mediaKeysHint": "While disabled, every media key on this Mac (play/pause, previous/next) stops working — not just this remote. Volume and mute are unaffected. The setting survives a restart; the command below restores it.",
		"settings.mediaKeysDisable": "Disable the media-key agent (copy into a terminal)",
		"settings.mediaKeysRestore": "Restore the media-key agent (copy into a terminal)",
		"settings.mediaKeysCheck": "Check again",
		"settings.keyPath": "Key path",
		"settings.keyPathHid": "native HID (the profile is not in use)",
		"settings.keyPathLog": "Bluetooth log recovery (the profile is doing the work)",
		"settings.keyPathEtw": "BthPort ETW (Windows Bluetooth trace)",
		"settings.remoteKeys": "Remote keys",
		"settings.remoteKeysReady": "Ready",
		"settings.remoteKeysAttention": "Setup required",
		"settings.remoteKeysCopy": "Copy command",
		"settings.remoteKeysCopied": "Copied",
		"settings.remoteKeysRecheck": "Check again",
		"settings.remoteKeysUnsupported": "Key support is not implemented on this platform yet.",
		"settings.keys": "Key map",
		"settings.keysHint": "A press acts immediately. Arrows move the caret, the back key deletes one character, OK sends, and the volume pair scrolls. The keys below can be bound to any shortcut.",
		"settings.keyVoice": "Voice key",
		"settings.keyRing": "Direction ring",
		"settings.keyVoiceHint": "Hold to speak, release to stop. The words land at the caret or in the composer.",
		"settings.keyRingHint": "The ring itself is not a key; its four directions are bound separately.",
		"settings.keyUpHint": "Moves the caret up a line; on the first line it jumps to the start.",
		"settings.keyDownHint": "Moves the caret down a line; on the last line it jumps to the end.",
		"settings.keyLeftHint": "Moves the caret one character left.",
		"settings.keyRightHint": "Moves the caret one character right.",
		"settings.keyOkHint": "Sends the current input.",
		"settings.keyBackHint": "Deletes one character before the caret.",
		"settings.keyVolumeUpHint": "Scrolls the page up.",
		"settings.keyVolumeDownHint": "Scrolls the page down.",
		"settings.keysBindable": "Bindable",
		"settings.keysFixed": "Fixed",
		"settings.keysUnbound": "Not bound",
		"settings.keysBind": "Bind",
		"settings.keysDefault": "default",
		"settings.keyDefaultBackspace": "delete the character before the caret",
		"settings.keysRestoreDefault": "Restore default",
		"settings.keysState": "State",
		"settings.keysHandled": "the plugin handles it",
		"settings.keysHandedOver": "the plugin leaves it alone",
		"settings.keysTakeOver": "Leave it to the system",
		"settings.keysTakeBack": "Handle it again",
		"settings.keysIgnoredHint": "The plugin does nothing with this key: no fixed action, no binding, no default. The system keeps whatever it makes of it.",
		"settings.keyUp": "Up",
		"settings.keyDown": "Down",
		"settings.keyLeft": "Left",
		"settings.keyRight": "Right",
		"settings.keyOk": "OK (send)",
		"settings.keyBack": "Back (delete one character)",
		"settings.keyVolumeUp": "Volume up (scroll up)",
		"settings.keyVolumeDown": "Volume down (scroll down)",
		"settings.key.home": "Home",
		"settings.key.mute": "Mute",
		"settings.key.youtube": "YouTube",
		"settings.key.netflix": "Netflix",
		"settings.key.input": "Input",
		"settings.key.power": "Power",
		"settings.remoteNone": "Nothing triggered yet.",
		"remote_mic_timeout": "No audio arrived.",
		"remote_mic_empty": "No speech was recognised.",
		"remote_link_lost": "The remote link dropped; the end of what you said may be missing.",
		"remote_insert_failed": "Recognised, but there was no field to write into.",
		"remote_dictation_failed": "Remote dictation failed.",
		"remote_recording": "Listening through the remote…",
		"remote_transcribing": "Recognising…",
		"remote_waking": "Waking the speech model…",
		"remote_replay": "That recording finished while this page was disconnected; its words were inserted.",
		"speech_not_ready": "Speech recognition is not ready yet.",
		"speech_missing": "No speech recognition service is available.",
		"speech_failed": "Speech recognition failed.",
		"settings.version": "Plugin version",
		"settings.versionBuilt": "Built against",
		"settings.versionRunning": "Current DSH",
		"settings.versionMatch": "matches",
		"settings.versionDiffers": "differs; the plugin usually still works",
		"settings.versionUnknown": "cannot read the current DSH release",
		"badge.changed": "The official voice UI changed; consider updating the plugin",
		"badge.unknown": "Could not verify the official voice UI",
		"badge.broken": "Incompatible with the official UI; the floating microphone is disabled"
	}
};
/**
* Substitute `{name}` placeholders in one message.
* @param template - localized text.
* @param values - replacement values by placeholder name.
* @returns the filled text.
*/
function format(template, values) {
	return template.replace(/\{(\w+)\}/gu, (match, key) => values[key] ?? match);
}
/** Locale dictionaries installed for every shipped language. */
const DICTS = {
	zh: {
		...zh,
		command: COMMAND_LABEL.zh,
		...SETTINGS_TEXT.zh
	},
	en: {
		...en,
		command: COMMAND_LABEL.en,
		...SETTINGS_TEXT.en
	},
	ja: {
		...ja,
		command: COMMAND_LABEL.ja,
		...SETTINGS_TEXT.en
	},
	es: {
		...es,
		command: COMMAND_LABEL.es,
		...SETTINGS_TEXT.en
	},
	fr: {
		...fr,
		command: COMMAND_LABEL.fr,
		...SETTINGS_TEXT.en
	},
	de: {
		...de,
		command: COMMAND_LABEL.de,
		...SETTINGS_TEXT.en
	},
	ru: {
		...ru,
		command: COMMAND_LABEL.ru,
		...SETTINGS_TEXT.en
	},
	pt: {
		...pt,
		command: COMMAND_LABEL.pt,
		...SETTINGS_TEXT.en
	}
};
//#endregion
//#region src/dsh/recording.ts
/**
* Microphone capture, reused from the official client source.
*
* `Recording` owns permission, MediaRecorder and the 16 kHz mono WAV encoding
* the Host validates, so duplicating it would only add a way to drift from the
* official button. The device preference is the one the official picker saved:
* it is re-read on every capture because that picker writes the same key.
*/
/** Persistence key owned by the official microphone picker. */
const DEVICE_KEY = "dsh.voice-input.microphone";
function createRecorder() {
	const devices = createMicrophoneDeviceStore();
	const live = /* @__PURE__ */ new Set();
	/**
	* Read the currently chosen microphone; the store is only a fallback because
	* another plugin instance may have written the key after we mounted.
	* @returns a device id, or an empty string for the system default.
	*/
	const currentDeviceId = () => {
		try {
			const saved = JSON.parse(localStorage.getItem(DEVICE_KEY) ?? "null");
			if (saved !== null && typeof saved === "object" && "id" in saved) {
				const id = saved.id;
				if (typeof id === "string") return id;
			}
		} catch {}
		return devices.getSnapshot().id;
	};
	return {
		devices,
		/** @returns one capture owned by this plugin's lifetime. */
		createRecording: () => {
			let recording;
			recording = new Recording(() => {
				live.delete(recording);
			}, currentDeviceId());
			live.add(recording);
			return recording;
		},
		/** Release every capture still open when the plugin unloads. */
		dispose: () => {
			for (const recording of live) recording.dispose();
			live.clear();
		}
	};
}
//#endregion
//#region src/core/storage.ts
/**
* What the settings page owns in the browser.
*
* The configuration file decides whether the page exists at all; the chosen
* triggers are per client, so a profile edit cannot silently overwrite them.
*/
const TRIGGERS_KEY = "dsh.g9n9n-remote.triggers";
const SUBMIT_KEY = "dsh.g9n9n-remote.submit";
/** Shape version of the stored value; a legacy bare array is migrated on read. */
const STORAGE_VERSION = 1;
const CLOSED_KEY = "dsh.g9n9n-remote.settings-closed";
/**
* Key for one profile's close mark; a shared origin must not let one profile
* hide another's page.
* @param profile - profile name from the configuration.
* @returns the storage key.
*/
function closedKey(profile) {
	return `${CLOSED_KEY}:${profile}`;
}
/**
* Parse a stored value, accepting both the versioned envelope and the legacy
* bare array written before 0.1.2.
* @param raw - raw storage text, or null when nothing was stored.
* @returns the list, or null when the value is absent or unusable.
*/
function parseStored(raw) {
	if (raw === null) return null;
	const parsed = JSON.parse(raw);
	const list = Array.isArray(parsed) ? parsed : parsed !== null && typeof parsed === "object" && Array.isArray(parsed.triggers) ? parsed.triggers : null;
	return list === null ? null : list.filter((entry) => typeof entry === "string");
}
/**
* Build the reader and writer for one list key.
* @param key - storage key.
* @returns the two accessors.
*/
function listStore(key) {
	return {
		load(fallback) {
			try {
				return parseStored(localStorage.getItem(key)) ?? [...fallback];
			} catch {
				return [...fallback];
			}
		},
		save(values) {
			try {
				localStorage.setItem(key, JSON.stringify({
					v: STORAGE_VERSION,
					triggers: [...values]
				}));
			} catch {}
		}
	};
}
const triggers = listStore(TRIGGERS_KEY);
const submits = listStore(SUBMIT_KEY);
/** Read the dictation triggers. */
const loadTriggerText = triggers.load;
/** Persist the dictation triggers. */
const saveTriggerText = triggers.save;
/** Read the submit triggers. */
const loadSubmitText = submits.load;
/** Persist the submit triggers. */
const saveSubmitText = submits.save;
/**
* Whether the page was closed from inside for this exact configuration version.
* @param revision - host revision of the file.
* @returns whether the page should stay hidden.
*/
function isPageClosed(revision, profile) {
	try {
		return localStorage.getItem(closedKey(profile)) === revision;
	} catch {
		return false;
	}
}
//#endregion
//#region src/components/notice.ts
/**
* One line of status the user must see (not a toast: it stays until the state
* it describes changes).
*/
const TONE = {
	warn: {
		color: "#7a4b00",
		background: "rgba(255, 187, 0, 0.12)"
	},
	danger: {
		color: "#8b1d1d",
		background: "rgba(229, 72, 77, 0.12)"
	},
	muted: {
		color: "inherit",
		background: "rgba(128, 128, 128, 0.12)"
	}
};
/**
* Render the notice.
* @param props - tone and text.
* @returns the notice element.
*/
function Notice(props) {
	const tone = TONE[props.tone];
	return (0, react.createElement)("p", {
		role: "status",
		style: {
			margin: 0,
			padding: "8px 10px",
			borderRadius: "8px",
			fontSize: "12px",
			lineHeight: 1.5,
			color: tone.color,
			background: tone.background
		}
	}, props.text);
}
//#endregion
//#region src/settings/capture.ts
/**
* Listen for the next key or mouse press.
* @param handler - receives every candidate event, in the capture phase.
* @returns the unsubscribe function.
*/
function listenForCapture(handler) {
	window.addEventListener("keydown", handler, true);
	window.addEventListener("mousedown", handler, true);
	return () => {
		window.removeEventListener("keydown", handler, true);
		window.removeEventListener("mousedown", handler, true);
	};
}
//#endregion
//#region src/settings/styles.ts
/**
* Inline spacing for the settings page.
*
* The component describes behaviour; the numbers live here so the layout can be
* read (and changed) without scanning the render tree.
*/
const STYLE = {
	page: {
		display: "flex",
		flexDirection: "column",
		gap: "14px",
		padding: "4px 0"
	},
	hint: {
		margin: 0,
		opacity: .72
	},
	list: {
		display: "flex",
		flexDirection: "column",
		gap: "8px"
	},
	row: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: "12px"
	},
	actions: {
		display: "flex",
		gap: "8px",
		flexWrap: "wrap"
	}
};
//#endregion
//#region src/settings/access-block.ts
/**
* The platform's permission state, as the settings page reports it.
*
* The page names the platform first and then says whether it is ready, because
* "not ready" means something different on each one and a user reading a Linux
* instruction on a Mac would have no way to notice the mismatch. Only when the
* platform wants a shell command does a copyable block appear, and it appears
* directly under the line that announced the problem.
*/
/** Where the host reports what the platform needs. */
const ACCESS_URL$1 = "/g9n9n-remote/access";
/** Display names, so the page never shows a Node identifier. */
const PLATFORM_NAME = {
	linux: "Linux",
	darwin: "macOS",
	win32: "Windows"
};
/**
* Read the current access state.
* @returns the reply, or null when the host route is not mounted.
*/
async function readAccess(options = {}) {
	try {
		const url = options.fresh === true ? `${ACCESS_URL$1}?fresh=1` : ACCESS_URL$1;
		const response = await fetch(url, { cache: "no-store" });
		if (!response.ok) return null;
		return await response.json();
	} catch {
		return null;
	}
}
/**
* Render the access block.
* @param props - translator.
* @returns the block, or null before the host answers.
*/
function AccessBlock(props) {
	const { t } = props;
	const [state, setState] = (0, react.useState)(null);
	const [copied, setCopied] = (0, react.useState)(-1);
	const refresh = (options = {}) => {
		readAccess(options).then(setState);
	};
	(0, react.useEffect)(() => {
		refresh();
	}, []);
	if (state === null) return null;
	const platform = PLATFORM_NAME[state.platform] ?? state.platform;
	const ready = state.state === "ready";
	const verdict = ready ? t("settings.accessGranted") : state.state === "unsupported" ? t("settings.accessUnsupported") : t("settings.accessMissing");
	const tone = ready ? "#3fb950" : state.state === "unsupported" ? "#8b949e" : "#d29922";
	return (0, react.createElement)("section", { style: STYLE.list }, (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("strong", null, t("settings.access")), (0, react.createElement)("span", { style: {
		...STYLE.hint,
		color: tone
	} }, `${platform} · ${verdict}`)), state.detail === void 0 ? null : (0, react.createElement)("p", { style: STYLE.hint }, state.detail), state.keyPath === void 0 ? null : (0, react.createElement)("p", { style: STYLE.hint }, `${t("settings.keyPath")}: ${state.keyPath === "log" ? t("settings.keyPathLog") : state.keyPath === "etw" ? t("settings.keyPathEtw") : t("settings.keyPathHid")}`), ...(state.steps ?? []).map((step, index) => (0, react.createElement)("div", {
		key: step.label + String(index),
		style: STYLE.list
	}, (0, react.createElement)("p", { style: STYLE.hint }, step.label), step.file === void 0 ? null : (0, react.createElement)("div", { style: STYLE.actions }, (0, react.createElement)("a", {
		href: step.file.href,
		download: step.file.name,
		style: {
			...STYLE.hint,
			textDecoration: "underline"
		}
	}, t("settings.accessProfileDownload"))), step.file === void 0 ? null : (0, react.createElement)("p", { style: STYLE.hint }, step.file.hint), step.command === void 0 ? null : (0, react.createElement)("pre", { style: {
		margin: 0,
		padding: "8px 10px",
		borderRadius: "6px",
		background: "rgba(128,128,128,0.12)",
		overflowX: "auto",
		font: "12px/1.5 ui-monospace,monospace",
		whiteSpace: "pre"
	} }, step.command), step.command === void 0 ? null : (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "primary",
		onClick: () => {
			navigator.clipboard?.writeText(step.command ?? "").then(() => {
				setCopied(index);
				setTimeout(() => {
					setCopied(-1);
				}, 2e3);
			});
		}
	}, copied === index ? t("settings.accessCopied") : t("settings.accessCopy")))), ready || (state.steps ?? []).length === 0 ? null : (0, react.createElement)("div", { style: STYLE.actions }, (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "outline",
		onClick: () => {
			refresh({ fresh: true });
		}
	}, t("settings.accessRecheck"))));
}
//#endregion
//#region src/settings/device-choice.ts
/**
* Decide whether a selector is needed and which sentence introduces it.
* @param reply - the host's devices reply.
* @returns the hint key, whether to show a selector, and whether the choice is present.
*/
function deviceChoice(reply) {
	const none = reply.available.length === 0;
	const single = reply.available.length === 1;
	const chosenHere = reply.chosen !== null && reply.available.some((found) => found.address === reply.chosen);
	const showSelector = !none && (!single || !chosenHere);
	return {
		hint: none ? "settings.deviceNone" : showSelector ? single ? "settings.deviceStale" : "settings.deviceMany" : "settings.deviceOnly",
		showSelector,
		chosenHere
	};
}
//#endregion
//#region src/settings/device-block.ts
/**
* Which remote this profile uses.
*
* One remote is the normal case, and the host adopts it without asking — a
* question with one possible answer is not worth a control. Two remotes of the
* same model are indistinguishable by anything but their address, so a list is
* the only honest way to pick one, and it appears only when there is a choice.
*/
/** Where the host lists and accepts the choice. */
const DEVICES_URL = "/g9n9n-remote/devices";
/**
* Read the connected remotes and the current choice.
* @returns the reply, or null when the host route is not mounted.
*/
async function readDevices() {
	try {
		const response = await fetch(DEVICES_URL, { cache: "no-store" });
		if (!response.ok) return null;
		return await response.json();
	} catch {
		return null;
	}
}
/**
* Render the remote selector.
* @param props - translator.
* @returns the block, or null when the host has no answer.
*/
function DeviceBlock(props) {
	const { t } = props;
	const [state, setState] = (0, react.useState)(null);
	const [busy, setBusy] = (0, react.useState)(false);
	const refresh = () => {
		readDevices().then(setState);
	};
	(0, react.useEffect)(() => {
		refresh();
		if (typeof window === "undefined") return;
		const again = () => {
			refresh();
		};
		window.addEventListener("focus", again);
		document.addEventListener("visibilitychange", again);
		return () => {
			window.removeEventListener("focus", again);
			document.removeEventListener("visibilitychange", again);
		};
	}, []);
	if (state === null) return null;
	const choose = (address) => {
		setBusy(true);
		fetch(DEVICES_URL, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ address })
		}).then(async (response) => {
			if (response.ok) setState(await response.json());
		}).finally(() => {
			setBusy(false);
		});
	};
	const single = state.available.length === 1;
	const choice = deviceChoice(state);
	return (0, react.createElement)("section", { style: STYLE.list }, (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("strong", null, t("settings.device")), (0, react.createElement)("span", { style: STYLE.hint }, t(choice.hint))), !choice.showSelector ? null : (0, react.createElement)("select", {
		value: state.chosen ?? "",
		disabled: busy,
		onChange: (event) => {
			choose(event.target.value);
		},
		style: {
			padding: "6px 8px",
			borderRadius: "6px",
			font: "inherit",
			background: "transparent",
			color: "inherit",
			border: "1px solid rgba(128,128,128,0.4)"
		}
	}, state.chosen === null || choice.chosenHere ? null : (0, react.createElement)("option", {
		key: state.chosen,
		value: state.chosen,
		disabled: true
	}, `${state.chosen} · ${t("settings.deviceGone")}`), ...state.available.map((found) => (0, react.createElement)("option", {
		key: found.address,
		value: found.address
	}, `${found.name} · ${found.address}`))), single && !choice.showSelector ? (0, react.createElement)("p", { style: STYLE.hint }, `${state.available[0].name} · ${state.available[0].address}`) : null);
}
//#endregion
//#region src/settings/media-key-block.ts
/**
* The system switch that decides whether a media key launches a player.
*
* The command is the whole control: a terminal, an SSH session and a script all
* understand one, and a command that needs a password asks for it in the user's
* own shell instead of through this process. Only the direction that applies is
* shown — the command that disables while the system still hands media keys to a
* player, and the command that restores once it does not.
*
* The block renders nothing when the host has no route for it. That is the
* isolation: the switch affects every media key of the session, not just this
* remote, so a machine whose device and system profile was never measured is
* never offered it.
*/
/** Where the host reports the switch, when this machine has one. */
const MEDIA_KEYS_URL = "/g9n9n-remote/media-keys";
/**
* Read the switch.
* @returns the reply, or null when this machine has none.
*/
async function readMediaKeys() {
	try {
		const response = await fetch(MEDIA_KEYS_URL, { cache: "no-store" });
		if (!response.ok) return null;
		return await response.json();
	} catch {
		return null;
	}
}
/**
* Render the media-key switch.
* @param props - translator.
* @returns the block, or null when this machine has no switch.
*/
function MediaKeyBlock(props) {
	const { t } = props;
	const [state, setState] = (0, react.useState)(null);
	const [copied, setCopied] = (0, react.useState)(false);
	const refresh = () => {
		readMediaKeys().then(setState);
	};
	(0, react.useEffect)(() => {
		refresh();
	}, []);
	if (state === null) return null;
	const disabled = state.state === "off";
	return (0, react.createElement)("section", { style: STYLE.list }, (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("strong", null, t("settings.mediaKeys")), (0, react.createElement)("span", { style: {
		...STYLE.hint,
		color: disabled ? "#3fb950" : "#d29922"
	} }, disabled ? t("settings.mediaKeysOff") : t("settings.mediaKeysOn"))), (0, react.createElement)("p", { style: STYLE.hint }, t("settings.mediaKeysHint")), (0, react.createElement)("p", { style: STYLE.hint }, disabled ? t("settings.mediaKeysRestore") : t("settings.mediaKeysDisable")), (0, react.createElement)("pre", { style: {
		margin: 0,
		padding: "8px 10px",
		borderRadius: "6px",
		background: "rgba(128,128,128,0.12)",
		overflowX: "auto",
		font: "12px/1.5 ui-monospace,monospace",
		whiteSpace: "pre"
	} }, state.command), (0, react.createElement)("div", { style: STYLE.actions }, (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "primary",
		onClick: () => {
			navigator.clipboard?.writeText(state.command).then(() => {
				setCopied(true);
				setTimeout(() => {
					setCopied(false);
				}, 2e3);
			});
		}
	}, copied ? t("settings.accessCopied") : t("settings.accessCopy")), (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "outline",
		onClick: () => {
			refresh();
		}
	}, t("settings.mediaKeysCheck"))));
}
//#endregion
//#region src/settings/mic-mode-block.ts
/**
* Which microphone the remote's voice key drives.
*
* The choice belongs to the profile, not to the operating system: the same
* setting is stored in the profile's configuration and applied by the
* cross-platform host core, so the switch is offered wherever the plugin runs.
* When this machine has no remote link at all, the block says so instead of
* pretending the switch will do something here.
*/
/** Where the host reports and accepts the microphone mode. */
const MIC_URL = "/g9n9n-remote/mic";
/** Where the host reports whether this platform can reach a remote at all. */
const ACCESS_URL = "/g9n9n-remote/access";
/**
* Read the mode the host is using.
* @returns the mode; the loaded configuration when the route cannot answer.
*/
async function readMode() {
	try {
		const response = await fetch(MIC_URL, { cache: "no-store" });
		if (!response.ok) return currentConfig().micMode;
		return (await response.json()).mode === "system" ? "system" : "remote";
	} catch {
		return currentConfig().micMode;
	}
}
/**
* Ask the host to switch microphones.
* @param mode - the mode to use from now on.
* @returns the mode in force, or null when the host refused.
*/
async function writeMode(mode) {
	try {
		const response = await fetch(`${MIC_URL}?mode=${mode}`, { method: "POST" });
		if (!response.ok) return null;
		return (await response.json()).mode === "system" ? "system" : "remote";
	} catch {
		return null;
	}
}
/**
* Whether this platform has a remote link for the sound key to arrive over.
* @returns false only when the host says the platform is unsupported.
*/
async function hasRemoteLink() {
	try {
		const response = await fetch(ACCESS_URL, { cache: "no-store" });
		if (!response.ok) return true;
		return (await response.json()).state !== "unsupported";
	} catch {
		return true;
	}
}
/**
* Render the microphone switch.
* @param props - translator.
* @returns the block.
*/
function MicModeBlock(props) {
	const { t } = props;
	const [mode, setMode] = (0, react.useState)(currentConfig().micMode);
	const [saving, setSaving] = (0, react.useState)(false);
	const [failed, setFailed] = (0, react.useState)(false);
	const [supported, setSupported] = (0, react.useState)(true);
	(0, react.useEffect)(() => {
		let cancelled = false;
		readMode().then((next) => {
			if (!cancelled) setMode(next);
		});
		hasRemoteLink().then((ok) => {
			if (!cancelled) setSupported(ok);
		});
		return () => {
			cancelled = true;
		};
	}, []);
	const choose = (next) => {
		if (next === mode || saving) return;
		setSaving(true);
		setFailed(false);
		writeMode(next).then((saved) => {
			setSaving(false);
			if (saved === null) {
				setFailed(true);
				return;
			}
			setMode(saved);
		});
	};
	return (0, react.createElement)("section", { style: STYLE.list }, (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("strong", null, t("settings.mic")), (0, react.createElement)("span", { style: STYLE.hint }, `${t("settings.keysState")}: ${mode === "remote" ? t("settings.micOn") : t("settings.micOff")}`)), (0, react.createElement)("div", { style: STYLE.actions }, (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "outline",
		onClick: () => {
			choose(mode === "remote" ? "system" : "remote");
		}
	}, mode === "remote" ? t("settings.micDisable") : t("settings.micEnable"))), (0, react.createElement)("p", { style: STYLE.hint }, t("settings.micHint")), supported ? null : (0, react.createElement)("p", { style: STYLE.hint }, t("settings.micUnsupported")), failed ? (0, react.createElement)("p", { style: STYLE.hint }, t("settings.micFailed")) : null);
}
//#endregion
//#region src/settings/key-inspector.ts
/**
* What one selected key does, and — when it is bindable — how to change it.
*
* Selecting a key on the drawing lands here, so the page has one inspector
* instead of a drawing plus a parallel list of identical rows. Fixed keys explain
* themselves and offer nothing to edit; bindable keys record a combination exactly
* the way a trigger does.
*/
/** The fixed keys and the sentence that explains each. */
const FIXED_DESCRIPTION = {
	up: "settings.keyUpHint",
	down: "settings.keyDownHint",
	left: "settings.keyLeftHint",
	right: "settings.keyRightHint",
	ok: "settings.keyOkHint",
	back: "settings.keyBackHint",
	volume_up: "settings.keyVolumeUpHint",
	volume_down: "settings.keyVolumeDownHint",
	voice: "settings.keyVoiceHint",
	ring: "settings.keyRingHint"
};
/**
* Render the inspector for one key.
* @param props - translator, the selected key, and the key's display name.
* @returns the panel.
*/
function KeyInspector(props) {
	const { t, selected, name } = props;
	const [bindings, setBindings] = (0, react.useState)(() => loadKeyBindings());
	const [recording, setRecording] = (0, react.useState)(false);
	const [message, setMessage] = (0, react.useState)("");
	const [ignored, setIgnored] = (0, react.useState)(() => [...loadIgnoredKeys()]);
	(0, react.useEffect)(() => {
		setRecording(false);
		setMessage("");
	}, [selected]);
	(0, react.useEffect)(() => {
		if (!recording) return void 0;
		const capture = (event) => {
			const expression = expressionOf(event);
			if (expression === null) return;
			event.preventDefault();
			event.stopPropagation();
			const next = withBinding(bindings, selected, expression);
			setBindings(next);
			saveKeyBindings(next);
			setMessage(`${t("settings.captured")} ${expression}`);
			setRecording(false);
		};
		return listenForCapture(capture);
	}, [
		recording,
		bindings,
		selected,
		t
	]);
	const bindable = BINDABLE_KEYS.includes(selected);
	const fixedHint = FIXED_DESCRIPTION[selected];
	const bound = bindings[selected];
	const controllable = HID_KEYS.includes(selected);
	const ignoring = ignored.includes(selected);
	const fallback = bindable ? defaultOf(selected) : void 0;
	const fallbackText = fallback === void 0 ? null : fallback.kind === "action" ? t("settings.keyDefaultBackspace") : fallback.expression;
	const clear = () => {
		const next = withBinding(bindings, selected, "");
		setBindings(next);
		saveKeyBindings(next);
	};
	/**
	* Hand one key to the system, or take it back.
	*
	* The binding is kept rather than deleted: passing the key through is a
	* pause, and taking it back should restore what was there.
	* @param next - whether the plugin should stop handling the key.
	*/
	const setIgnoring = (next) => {
		const list = withIgnored(ignored, selected, next);
		setIgnored([...list]);
		saveIgnoredKeys(list);
		setRecording(false);
		setMessage("");
	};
	return (0, react.createElement)("section", { style: STYLE.list }, (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("strong", null, name), (0, react.createElement)("code", { style: STYLE.hint }, bindable ? t("settings.keysBindable") : t("settings.keysFixed"))), fixedHint === void 0 ? null : (0, react.createElement)("p", { style: STYLE.hint }, t(fixedHint)), controllable ? (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("span", { style: STYLE.hint }, t("settings.keysState")), (0, react.createElement)("strong", null, ignoring ? t("settings.keysHandedOver") : t("settings.keysHandled"))) : null, controllable ? (0, react.createElement)("div", { style: STYLE.actions }, (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "outline",
		onClick: () => {
			setIgnoring(!ignoring);
		}
	}, ignoring ? t("settings.keysTakeBack") : t("settings.keysTakeOver"))) : null, ignoring ? (0, react.createElement)("p", { style: STYLE.hint }, t("settings.keysIgnoredHint")) : null, bindable && !ignoring ? (0, react.createElement)("div", { style: STYLE.actions }, bound !== void 0 ? (0, react.createElement)("code", null, bound) : fallbackText === null ? (0, react.createElement)("span", { style: STYLE.hint }, t("settings.keysUnbound")) : (0, react.createElement)("span", { style: STYLE.hint }, `${t("settings.keysDefault")}: ${fallbackText}`), (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: recording ? "primary" : "outline",
		onClick: () => {
			setMessage("");
			setRecording((current) => !current);
		}
	}, recording ? t("settings.capturing") : t("settings.keysBind")), bound === void 0 ? null : (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "outline",
		onClick: clear
	}, fallbackText === null ? t("settings.remove") : t("settings.keysRestoreDefault"))) : null, message === "" ? null : (0, react.createElement)("p", { style: STYLE.hint }, message));
}
//#endregion
//#region src/settings/remote-shape.ts
/** The drawing's own coordinate space; the SVG scales to its container. */
const VIEW = {
	width: 220,
	height: 520
};
/** Ring geometry: the outer disc, the ring itself, and the centre button. */
const RING = {
	cx: 110,
	cy: 108,
	outer: 88,
	inner: 52,
	centre: 26
};
/** Buttons arranged in the four-by-two grid below the ring. */
const BUTTONS = [
	{
		key: "back",
		cx: 66,
		cy: 238,
		r: 25
	},
	{
		key: "voice",
		cx: 154,
		cy: 238,
		r: 25
	},
	{
		key: "home",
		cx: 66,
		cy: 300,
		r: 25
	},
	{
		key: "mute",
		cx: 154,
		cy: 300,
		r: 25
	},
	{
		key: "youtube",
		cx: 66,
		cy: 362,
		r: 25,
		label: "YouTube"
	},
	{
		key: "netflix",
		cx: 154,
		cy: 362,
		r: 25,
		label: "NETFLIX"
	}
];
/** The plain bottom row: power, the microphone slit, and the input source key. */
const BOTTOM = {
	cy: 428,
	r: 20,
	left: 62,
	right: 158
};
/** The volume rocker on the right edge, shown as a side annotation. */
const ROCKER = {
	x: 210,
	top: 214,
	width: 9,
	height: 76
};
/** The four ring directions, as arrow glyphs rather than keys of their own. */
const ARROWS = [
	[
		"up",
		110,
		34,
		"M110 26 L122 44 L98 44 Z"
	],
	[
		"down",
		110,
		182,
		"M110 190 L122 172 L98 172 Z"
	],
	[
		"left",
		36,
		108,
		"M28 108 L46 96 L46 120 Z"
	],
	[
		"right",
		184,
		108,
		"M192 108 L174 96 L174 120 Z"
	]
];
//#endregion
//#region src/settings/remote-map.ts
/**
* The remote as a clickable map.
*
* Every shape that stands for a key is a button, so selecting a key is the same
* gesture as reading the remote. Fixed keys and bindable keys differ only in
* what the selected panel below says about them.
*/
/** Colours, kept together so the drawing reads as one object. */
const BODY = "#e8e6e1";
const BODY_EDGE = "#cfccc5";
const BUTTON_FILL = "#f7f5f1";
const BUTTON_EDGE = "#d6d2ca";
const INK = "#2b2b2b";
const DARK = "#1f1f1f";
const SELECTED = "#3b82f6";
/**
* One circular key.
* @param props - position, label, and whether it is selected.
* @returns the key as an SVG group.
*/
function Circle(props) {
	const { cx, cy, r, selected, onSelect, fill, stroke, children } = props;
	return (0, react.createElement)("g", {
		key: `${cx}-${cy}`,
		onClick: onSelect,
		style: { cursor: "pointer" }
	}, (0, react.createElement)("circle", {
		cx,
		cy,
		r,
		fill: fill ?? BUTTON_FILL,
		stroke: selected ? SELECTED : stroke ?? BUTTON_EDGE,
		strokeWidth: selected ? 3 : 1.5
	}), children);
}
/**
* Draw the remote.
* @param props - translator, selected key, and the selection callback.
* @returns the svg element.
*/
function RemoteMap(props) {
	const { selected, onSelect, t } = props;
	const pick = (key) => () => {
		onSelect(key);
	};
	return (0, react.createElement)("svg", {
		viewBox: `0 0 ${VIEW.width} ${VIEW.height}`,
		width: "100%",
		style: {
			maxWidth: "260px",
			display: "block",
			margin: "0 auto"
		},
		role: "group",
		"aria-label": t("settings.keys")
	}, (0, react.createElement)("rect", {
		x: 8,
		y: 8,
		width: 204,
		height: 504,
		rx: 102,
		fill: BODY,
		stroke: BODY_EDGE,
		strokeWidth: 2
	}), (0, react.createElement)("circle", {
		cx: RING.cx,
		cy: RING.cy,
		r: RING.outer,
		fill: BUTTON_FILL,
		stroke: BODY_EDGE,
		strokeWidth: 2
	}), (0, react.createElement)("circle", {
		cx: RING.cx,
		cy: RING.cy,
		r: RING.inner,
		fill: "none",
		stroke: selected === "ring" ? SELECTED : BUTTON_EDGE,
		strokeWidth: selected === "ring" ? 3 : 1.5,
		style: { cursor: "pointer" },
		onClick: pick("ring")
	}), ...ARROWS.map(([key, , , path]) => (0, react.createElement)("path", {
		key,
		d: path,
		fill: selected === key ? SELECTED : INK,
		style: { cursor: "pointer" },
		onClick: pick(key)
	})), (0, react.createElement)("circle", {
		cx: RING.cx,
		cy: RING.cy,
		r: RING.centre,
		fill: BUTTON_FILL,
		stroke: selected === "ok" ? SELECTED : BUTTON_EDGE,
		strokeWidth: selected === "ok" ? 3 : 1.5,
		style: { cursor: "pointer" },
		onClick: pick("ok")
	}), ...BUTTONS.map((box) => (0, react.createElement)(Circle, {
		key: box.key,
		cx: box.cx,
		cy: box.cy,
		r: box.r,
		selected: selected === box.key,
		onSelect: pick(box.key),
		fill: box.key === "voice" ? DARK : void 0
	}, (0, react.createElement)(ButtonGlyph, {
		which: box.key,
		cx: box.cx,
		cy: box.cy,
		label: box.label
	}))), (0, react.createElement)(Circle, {
		cx: BOTTOM.left,
		cy: BOTTOM.cy,
		r: BOTTOM.r,
		selected: selected === "power",
		onSelect: pick("power")
	}, (0, react.createElement)(ButtonGlyph, {
		which: "power",
		cx: BOTTOM.left,
		cy: BOTTOM.cy
	})), (0, react.createElement)("rect", {
		x: BOTTOM.left + 26,
		y: BOTTOM.cy - 2,
		width: 44,
		height: 4,
		rx: 2,
		fill: BODY_EDGE
	}), (0, react.createElement)(Circle, {
		cx: BOTTOM.right,
		cy: BOTTOM.cy,
		r: BOTTOM.r,
		selected: selected === "input",
		onSelect: pick("input")
	}, (0, react.createElement)(ButtonGlyph, {
		which: "input",
		cx: BOTTOM.right,
		cy: BOTTOM.cy
	})), (0, react.createElement)("rect", {
		x: ROCKER.x,
		y: ROCKER.top,
		width: ROCKER.width,
		height: ROCKER.height,
		rx: 4.5,
		fill: selected === "volume_up" || selected === "volume_down" ? SELECTED : BUTTON_FILL,
		stroke: BUTTON_EDGE,
		strokeWidth: 1.5,
		style: { cursor: "pointer" },
		onClick: pick("volume_up")
	}), (0, react.createElement)("rect", {
		x: ROCKER.x,
		y: ROCKER.top + ROCKER.height / 2,
		width: ROCKER.width,
		height: ROCKER.height / 2,
		rx: 4.5,
		fill: selected === "volume_down" ? SELECTED : BUTTON_FILL,
		stroke: BUTTON_EDGE,
		strokeWidth: 1.5,
		style: { cursor: "pointer" },
		onClick: pick("volume_down")
	}), (0, react.createElement)("text", {
		x: ROCKER.x + 4,
		y: ROCKER.top - 6,
		fontSize: 9,
		fill: BODY_EDGE,
		textAnchor: "middle"
	}, "VOL"));
}
/**
* The glyph inside one round key.
* @param props - which key, its centre, and a text label when it has one.
* @returns the glyph.
*/
function ButtonGlyph(props) {
	const { which, cx, cy, label } = props;
	const ink = which === "voice" ? "#ffffff" : INK;
	if (label !== void 0) return (0, react.createElement)("text", {
		x: cx,
		y: cy + 3,
		fontSize: label.length > 4 ? 7 : 9,
		fontWeight: 700,
		fill: ink,
		textAnchor: "middle",
		style: {
			pointerEvents: "none",
			userSelect: "none"
		}
	}, label);
	const d = {
		back: "M9 -6 L0 0 L9 6 Z",
		home: "M-8 1 L0 -7 L8 1 L8 7 L-8 7 Z",
		mute: "M-8 -3 L-3 -3 L2 -7 L2 7 L-3 3 L-8 3 Z M4 -4 L9 4 M9 -4 L4 4",
		voice: "M0 -6 A3 3 0 0 1 3 -3 L3 2 A3 3 0 0 1 -3 2 L-3 -3 A3 3 0 0 1 0 -6 Z M-6 2 A6 6 0 0 0 6 2",
		power: "M0 -7 L0 -2 M-5 -4 A6 6 0 1 0 5 -4",
		input: "M-7 -6 L-7 6 L7 6 L7 -6 L-7 -6 M-8 0 L2 0 M-1 -3 L2 0 L-1 3"
	}[which];
	if (d === void 0) return null;
	return (0, react.createElement)("path", {
		d,
		transform: `translate(${cx} ${cy})`,
		fill: "none",
		stroke: ink,
		strokeWidth: 1.8,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		style: { pointerEvents: "none" }
	});
}
//#endregion
//#region src/core/version-status.ts
/**
* Compare this build's basis with the running host.
* @param basis - the DSH release and commit recorded at build time.
* @param plugin - this package's version.
* @param running - the release the page reports, or null when it reports none.
* @returns the verdict.
*/
function evaluateVersion(basis, plugin, running) {
	const base = {
		plugin,
		built: basis.version,
		builtCommit: basis.commit,
		running
	};
	if (running === null || running === "") return {
		...base,
		state: "unknown",
		reason: "host publishes no release"
	};
	return running === basis.version ? {
		...base,
		state: "match",
		reason: null
	} : {
		...base,
		state: "differs",
		reason: `host ${running} != built ${basis.version}`
	};
}
//#endregion
//#region src/settings/version-rows.ts
/**
* The settings page's build-identity block.
*
* Three rows answer one question: is this build meant for the DSH I am
* running? Rendering-free so the wording is testable apart from the page.
*/
/**
* Build the three rows for the settings page.
* @param t - translator bound to this plugin's namespace.
* @returns the rows, in display order.
*/
function versionRows(t) {
	const running = readBootSignals().releaseVersion;
	const basis = _g9n9n_remote_build_default.basis;
	const commit = basis?.commit === void 0 || basis?.commit === null ? "" : ` (${basis.commit})`;
	const built = basis === null ? t("settings.versionUnknown") : `${basis.version}${commit}`;
	const verdict = evaluateVersion({
		version: basis?.version ?? "",
		commit: basis?.commit ?? null
	}, _g9n9n_remote_build_default.plugin, running);
	const described = verdict.state === "match" ? t("settings.versionMatch") : verdict.state === "differs" ? t("settings.versionDiffers") : t("settings.versionUnknown");
	return [
		{
			label: t("settings.version"),
			value: _g9n9n_remote_build_default.plugin
		},
		{
			label: t("settings.versionBuilt"),
			value: built
		},
		{
			label: t("settings.versionRunning"),
			value: `${running ?? "?"} — ${described}`
		}
	];
}
//#endregion
//#region src/settings/stale-notice.ts
/**
* Describe the official-code state, when it is worth mentioning.
* @param t - translator bound to this plugin's namespace.
* @returns tone and text, or null when the copy matches.
*/
function staleNotice(t) {
	if (isBlocked()) return {
		tone: "danger",
		text: t("settings.staleBroken")
	};
	const verdict = verdictOf();
	if (verdict === null || verdict.state === "match") return null;
	if (verdict.state === "unknown") return {
		tone: "warn",
		text: format(t("settings.staleUnknown"), { reason: verdict.reason ?? "unknown" })
	};
	return {
		tone: "danger",
		text: format(t("settings.stale"), {
			baseline: verdict.baselineRev?.slice(0, 8) ?? "?",
			current: verdict.rev?.slice(0, 8) ?? "?"
		})
	};
}
//#endregion
//#region src/settings/section.ts
/**
* The plugin's own settings page.
*
* The page is the remote: a drawing whose keys are the controls, an inspector
* that explains whichever key is selected, the one permission the platform may
* need, and the two trigger lists. Nothing here decides behaviour — the drawing
* selects, the inspector edits, and the host owns the rest.
*/
/** Same-tab signal: `storage` only reaches other tabs, so the engine needs this. */
const TRIGGERS_CHANGED = "g9n9n-remote:triggers";
/** Locale key naming each key the drawing can select. */
const KEY_NAME = {
	up: "settings.keyUp",
	down: "settings.keyDown",
	left: "settings.keyLeft",
	right: "settings.keyRight",
	ok: "settings.keyOk",
	back: "settings.keyBack",
	voice: "settings.keyVoice",
	ring: "settings.keyRing",
	home: "settings.key.home",
	mute: "settings.key.mute",
	youtube: "settings.key.youtube",
	netflix: "settings.key.netflix",
	power: "settings.key.power",
	input: "settings.key.input",
	volume_up: "settings.keyVolumeUp",
	volume_down: "settings.keyVolumeDown"
};
/**
* Tell the running engine that a list changed.
*/
function announceChange() {
	try {
		window.dispatchEvent(new Event(TRIGGERS_CHANGED));
	} catch {}
}
/**
* Render one editable trigger list.
* @param props - translator, copy, values and callbacks.
* @returns the column.
*/
function TriggerColumn(props) {
	const { t, title, hint, values, capturing, onToggle, onRemove } = props;
	return (0, react.createElement)("section", { style: STYLE.list }, (0, react.createElement)("div", { style: STYLE.row }, (0, react.createElement)("strong", null, title), (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: capturing ? "primary" : "outline",
		onClick: onToggle
	}, capturing ? t("settings.capturing") : t("settings.capture"))), (0, react.createElement)("p", { style: STYLE.hint }, hint), values.length === 0 ? (0, react.createElement)("p", { style: STYLE.hint }, t("settings.empty")) : (0, react.createElement)("div", { style: STYLE.list }, values.map((value) => (0, react.createElement)("div", {
		key: value,
		style: STYLE.row
	}, (0, react.createElement)("code", null, value), (0, react.createElement)(_deepseek_ai_dsh_client_ui_primitives.Button, {
		variant: "outline",
		onClick: () => onRemove(value)
	}, t("settings.remove"))))));
}
/**
* Render the settings page.
* @param props - translator, profile name.
* @returns the section body.
*/
function SettingsSection(props) {
	const { t } = props;
	const [voice, setVoice] = (0, react.useState)(() => loadTriggerText(currentConfig().triggers));
	const [submit, setSubmit] = (0, react.useState)(() => loadSubmitText(currentConfig().submit));
	const [capturing, setCapturing$1] = (0, react.useState)(null);
	const [message, setMessage] = (0, react.useState)("");
	const [selected, setSelected] = (0, react.useState)("ok");
	(0, react.useEffect)(() => {
		if (capturing === null) return void 0;
		setCapturing(true);
		const capture = (event) => {
			const expression = expressionOf(event);
			if (expression === null) {
				if ("button" in event || !event.code) return;
				setMessage(`${t("settings.rejected")} ${event.code}`);
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			if (capturing === "voice") {
				const next = [...voice.filter((entry) => entry !== expression), expression];
				setVoice(next);
				saveTriggerText(next);
				announceChange();
			} else {
				const next = [...submit.filter((entry) => entry !== expression), expression];
				setSubmit(next);
				saveSubmitText(next);
				announceChange();
			}
			setMessage(`${t("settings.captured")} ${expression}`);
			setCapturing$1(null);
		};
		const stopListening = listenForCapture(capture);
		return () => {
			stopListening();
			setCapturing(false);
		};
	}, [
		capturing,
		voice,
		submit,
		t
	]);
	const remove = (column, value) => {
		if (column === "voice") {
			const next = voice.filter((entry) => entry !== value);
			setVoice(next);
			saveTriggerText(next);
			announceChange();
		} else {
			const next = submit.filter((entry) => entry !== value);
			setSubmit(next);
			saveSubmitText(next);
			announceChange();
		}
	};
	const toggle = (column) => {
		setMessage("");
		setCapturing$1((current) => current === column ? null : column);
	};
	const notice = staleNotice(t);
	const nameKey = KEY_NAME[selected];
	return (0, react.createElement)("div", { style: STYLE.page }, notice === null ? null : (0, react.createElement)(Notice, notice), (0, react.createElement)(RemoteMap, {
		selected,
		onSelect: setSelected,
		t
	}), (0, react.createElement)(KeyInspector, {
		t,
		selected,
		name: nameKey === void 0 ? selected : t(nameKey)
	}), (0, react.createElement)(DeviceBlock, { t }), (0, react.createElement)(AccessBlock, { t }), (0, react.createElement)(MediaKeyBlock, { t }), (0, react.createElement)(MicModeBlock, { t }), (0, react.createElement)(TriggerColumn, {
		t,
		title: t("settings.voice"),
		hint: t("settings.voiceHint"),
		values: voice,
		capturing: capturing === "voice",
		onToggle: () => toggle("voice"),
		onRemove: (value) => remove("voice", value)
	}), (0, react.createElement)(TriggerColumn, {
		t,
		title: t("settings.submit"),
		hint: t("settings.submitHint"),
		values: submit,
		capturing: capturing === "submit",
		onToggle: () => toggle("submit"),
		onRemove: (value) => remove("submit", value)
	}), (0, react.createElement)("div", { style: STYLE.list }, versionRows(t).map((row) => (0, react.createElement)("div", {
		key: row.label,
		style: STYLE.row
	}, (0, react.createElement)("span", { style: STYLE.hint }, row.label), (0, react.createElement)("code", null, row.value)))), message === "" ? null : (0, react.createElement)("p", { style: STYLE.hint }, message));
}
//#endregion
//#region src/dsh/speech.ts
/**
* Access to the official speech capability.
*
* The voice package mounts its Remote namespace under its own plugin scope, so
* a sibling plugin reads it by service name (`ctx.get`) and may find nothing
* until that plugin has mounted. Nothing here is a hard dependency: a missing
* service leaves the readiness snapshot unavailable, and the reused component
* then shows its own setup affordance instead of failing.
*/
/** How often the catalog is re-read when the live stream is unavailable. */
const POLL_MS = 2e4;
/** The namespace the official voice plugin mounts at startup. */
const SPEECH_SERVICE = "remote:speech";
/**
* Pick the catalog out of either shape the namespace uses: a `RemoteResult`
* envelope from `catalog()`, or the catalog itself as `follow()` yields it.
* @param raw - method result or stream item.
* @returns the catalog, or null when the value is not one.
*/
function catalogOf(raw) {
	if (raw === null || typeof raw !== "object") return null;
	if ("ok" in raw) return raw.ok === true ? raw.value ?? null : null;
	const value = raw.value;
	if (value !== void 0) return value;
	return Array.isArray(raw.providers) ? raw : null;
}
/**
* Describe a failed Remote result without leaking its shape into callers.
* @param result - Remote result or transport error.
* @returns a short reason for the readiness snapshot.
*/
function reasonOf(result) {
	if (result !== null && typeof result === "object" && "error" in result) return result.error?.message ?? "speech request failed";
	return "speech request failed";
}
/**
* Bind the speech Remote namespace lazily.
* @param ctx - plugin context used for service lookup.
* @returns readiness snapshot plus the calls the button needs.
*/
function createSpeech(ctx) {
	const store = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({
		catalog: null,
		connected: false,
		error: null
	});
	const service = () => {
		try {
			return ctx.get("remote:speech") ?? null;
		} catch {
			return null;
		}
	};
	const requireService = () => {
		const speech = service();
		if (speech === null) throw new Error(`speech service unavailable (${SPEECH_SERVICE})`);
		return speech;
	};
	/**
	* Publish one snapshot and leave the numbers where a field report can find
	* them: "not ready" has three very different causes.
	* @param next - the snapshot to publish.
	*/
	const publish = (next) => {
		store.set(next);
		note({ readiness: {
			connected: next.connected,
			catalog: next.catalog !== null,
			error: next.error
		} });
	};
	/**
	* Read one catalog snapshot: the same provider selection and limits the
	* official button uses, which is why no preference logic lives here.
	* @returns after the snapshot settles.
	*/
	const refresh = async () => {
		const speech = service();
		if (speech === null) {
			publish({
				catalog: null,
				connected: false,
				error: "unavailable"
			});
			return;
		}
		try {
			const result = await speech.catalog();
			const catalog = catalogOf(result);
			if (catalog !== null) {
				publish({
					catalog,
					connected: true,
					error: null
				});
				return;
			}
			publish({
				...store.getSnapshot(),
				connected: false,
				error: reasonOf(result)
			});
		} catch (error) {
			publish({
				...store.getSnapshot(),
				connected: false,
				error: String(error)
			});
		}
	};
	let disposed = false;
	const timers = /* @__PURE__ */ new Set();
	/**
	* Re-read the catalog on a fixed cadence.
	*
	* Polling is the fallback for a namespace without `follow`, and the path taken
	* after a stream ends. It owns connectivity: only a catalog answer can declare
	* the feature unavailable.
	* @param delay - milliseconds before the next read.
	*/
	const poll = (delay = POLL_MS) => {
		if (disposed) return;
		const id = setTimeout(() => {
			timers.delete(id);
			refresh().then(() => poll(delay));
		}, delay);
		timers.add(id);
	};
	/**
	* Keep readiness live instead of reading one snapshot.
	*
	* The official namespace exposes `follow`; its items carry the same catalog.
	* A stream that ends or fails says nothing about host readiness, so the last
	* snapshot is kept and polling takes over — never a fabricated "not ready".
	*/
	const observe = async () => {
		await refresh();
		const speech = service();
		if (disposed) return;
		if (speech === null || typeof speech.follow !== "function") {
			poll();
			return;
		}
		const controller = new AbortController();
		try {
			for await (const item of speech.follow(controller.signal)) {
				if (disposed) {
					controller.abort();
					return;
				}
				const catalog = catalogOf(item);
				if (catalog !== null) {
					publish({
						catalog,
						connected: true,
						error: null
					});
					item.accept?.();
				}
			}
		} catch (error) {
			note({ readinessStream: String(error) });
		}
		if (!disposed) poll();
	};
	/**
	* Stop observing and cancel every pending read.
	*/
	const dispose = () => {
		disposed = true;
		for (const id of timers) clearTimeout(id);
		timers.clear();
	};
	return {
		store,
		refresh,
		observe,
		dispose,
		transcribe: (request, signal) => requireService().transcribe(request, signal),
		configure: async (patch) => {
			const result = await requireService().configure(patch);
			if (result?.ok === false) throw result.error;
		},
		prepare: async (providerId, options) => {
			const result = await requireService().prepare(providerId, options);
			if (result?.ok === false) throw result.error;
		},
		cancelPreparation: async (providerId) => {
			const result = await requireService().cancelPreparation(providerId);
			if (result?.ok === false) throw result.error;
		}
	};
}
//#endregion
//#region src/dsh/shortcut.ts
/**
* The one shortcut, registered in the official shortcut catalog.
*
* It owns no recording logic: pressing the shortcut resolves the same control
* the mouse would press — the composer's official microphone or our floating
* instance — so "one key" and "one click" can never diverge.
*
* The command is registered **unbound** on purpose: the key is the user's
* choice, made once in Settings → Shortcuts. Declaring a default here would
* both decide for them and risk the host rejecting the whole command because
* one platform profile reserves the combination.
*/
/** Modal identifiers our command may run inside; unlabelled dialogs report `other`. */
const MODALS = [
	"settings",
	"shortcuts",
	"platform",
	"sidebar",
	"other"
];
/**
* Register the toggle command without a binding.
* @param ctx - client context carrying the shortcuts service.
* @param t - translator for this plugin's namespace.
* @param report - diagnostic sink for a rejected registration.
* @returns the registration disposer.
*/
function registerShortcut(ctx, t, report) {
	const command = {
		id: "g9n9n.remote.toggle",
		label: () => t("command"),
		aliases: [
			"语音",
			"听写",
			"voice",
			"dictate",
			"speech"
		],
		defaults: {},
		regions: ["page", "editable"],
		modals: MODALS,
		resolve: (context) => {
			const activation = planActivation(context.target);
			return activation === null ? { status: "pass" } : {
				status: "handled",
				run: activation
			};
		}
	};
	try {
		return ctx.shortcuts.register(command);
	} catch (error) {
		report("shortcut-register", error);
		return () => {};
	}
}
//#endregion
//#region src/trigger/engine.ts
/**
* The trigger engine: the one place that subscribes to keyboard and mouse
* events, and hands a match to the shared activation.
*/
/**
* Listen for every configured binding.
*
* One listener pair serves all bindings: two independent engines would race on
* the same event and could fire twice.
* @param bindings - groups in priority order; the first match wins.
* @returns the removal function.
*/
function startTriggers(bindings) {
	/**
	* Record a side-button event.
	*
	* Browsers deliver these as `mousedown` with button 3/4, but a desktop shell
	* may consume them first; without a trace there is no way to tell "nothing
	* arrived" from "it arrived and did not match".
	* @param type - the event type that was seen.
	* @param event - the mouse event.
	*/
	const observeSideButton = (type, event) => {
		if (event.button !== 3 && event.button !== 4) return;
		note({ sideButton: {
			type,
			button: event.button
		} });
	};
	/**
	* Dispatch one event to the first matching binding.
	* @param event - the captured event.
	* @param matches - matcher for this event kind.
	* @returns whether something matched.
	*/
	const dispatch = (event, matches) => {
		for (const binding of bindings) for (const trigger of binding.triggers()) {
			if (!matches(trigger)) continue;
			event.preventDefault();
			event.stopPropagation();
			binding.fire();
			return true;
		}
		return false;
	};
	const onKeyDown = (event) => {
		if (event.repeat || event.isComposing) return;
		if (event.g9n9nSynthetic === true) return;
		if (event.getModifierState?.("AltGraph") === true) return;
		dispatch(event, (trigger) => matchesKey(trigger, event));
	};
	const onMouseDown = (event) => {
		observeSideButton("mousedown", event);
		dispatch(event, (trigger) => matchesMouse(trigger, event));
	};
	const onAuxClick = (event) => {
		observeSideButton("auxclick", event);
		for (const binding of bindings) {
			if (!binding.triggers().some((trigger) => matchesMouse(trigger, event))) continue;
			event.preventDefault();
			event.stopPropagation();
			return;
		}
	};
	window.addEventListener("keydown", onKeyDown, true);
	window.addEventListener("mousedown", onMouseDown, true);
	window.addEventListener("auxclick", onAuxClick, true);
	return () => {
		window.removeEventListener("keydown", onKeyDown, true);
		window.removeEventListener("mousedown", onMouseDown, true);
		window.removeEventListener("auxclick", onAuxClick, true);
	};
}
//#endregion
//#region src/core/client.ts
/**
* Composition root.
*
* The plugin owns three things and nothing else: the readiness mirror of the
* official speech service, the floating instance of the official microphone,
* and the triggers that press whichever microphone the focus points at. It
* declares no runtime dependency on any official package: the button and the
* capture pipeline are compiled into this artifact by `build.mjs`.
*/
/**
* Rules that must beat the platform's control styles regardless of load order.
*
* The official component sizes its icon buttons to 28/32px with `padding: 0`,
* but the platform's `.sm` rule also sets `padding: 0 10px` at the same
* specificity. Whichever stylesheet lands last wins, and when the platform wins
* the icons are squeezed into a few pixels. A descendant selector raises the
* specificity above `.sm`, so the outcome no longer depends on ordering.
*/
const PORTAL_CSS = [`[data-g9n9n-remote-root] .${VoiceInput_module_default.trigger}`, `[data-g9n9n-remote-root] .${VoiceInput_module_default.roundButton}`].join(", ") + " { padding: 0; }\n";
/** Rules this plugin adds on top of the reused stylesheet. */
const EXTRA_CSS = `
/* While a plain field is being recorded, the row replaces its text. */
[data-g9n9n-remote-capturing] { color: transparent !important; caret-color: transparent !important; }
[data-g9n9n-remote-capturing]::placeholder { color: transparent !important; }
`;
/** Services the plugin cannot work without; Cordis parks it until they exist. */
const inject = [
	"slots",
	"locale",
	"shortcuts"
];
/**
* Report one failure through the shared diagnostics surface.
* @param kind - failing step.
* @param error - thrown value.
*/
function fail(kind, error) {
	report(kind, error);
}
/**
* Run one press of a remote key: its fixed action, its recorded binding, or
* its default.
*
* One function for all three paths is what lets a held key repeat whatever a
* press did; the voice key never reaches here because it is not a HID key.
* @param key - the key that went down.
* @param source - a real press or the repeat timer.
* @returns whether the key did anything.
*/
function runRemoteKey(key, source) {
	if (runFixedKey(key, source)) return true;
	if (runBinding(key, loadKeyBindings())) return true;
	const fallback = defaultOf(key);
	return fallback !== void 0 && runKeyDefault(fallback);
}
/**
* Mount the floating microphone, its triggers and its settings page.
* @param ctx - client plugin context.
*/
function apply(ctx) {
	installDiagnostics({ build: _g9n9n_remote_build_default });
	const signals = readBootSignals();
	const official = evaluateOfficial({
		rev: signals.rev,
		releaseVersion: signals.releaseVersion,
		builtVersion: _g9n9n_remote_build_default.official,
		baseline: readBaseline()
	});
	setVerdict(official);
	if (official.adopt && signals.rev !== null) writeBaseline({
		built: _g9n9n_remote_build_default.official,
		rev: signals.rev
	});
	if (official.state === "changed") console.warn(`[g9n9n-remote] 官方语音组件已更新（基线 ${official.baselineRev?.slice(0, 8)} → 当前 ${official.rev?.slice(0, 8)}），建议更新插件。`);
	note({ official });
	try {
		const t = ctx.locale.bind(NAMESPACE);
		ctx.effect(() => ctx.locale.register(NAMESPACE, DICTS));
		ctx.effect(() => {
			const style = document.createElement("style");
			style.setAttribute("data-g9n9n-remote-style", "");
			style.textContent = `${G9N9N_REMOTE_CSS}${PORTAL_CSS}${EXTRA_CSS}`;
			document.head.appendChild(style);
			return () => {
				style.remove();
			};
		});
		const speech = createSpeech(ctx);
		const recorder = createRecorder();
		ctx.effect(() => recorder.dispose);
		const navigation = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(false);
		ctx.inject(["pluginNavigation"], (scope) => {
			navigation.set(true);
			scope.effect(() => () => {
				navigation.set(false);
			});
		});
		const signIn = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(false);
		ctx.inject(["accountSignIn"], (scope) => {
			signIn.set(true);
			scope.effect(() => () => {
				signIn.set(false);
			});
		});
		const face = createFace({
			ctx,
			speech,
			recorder,
			navigation,
			signIn
		});
		ctx.slots.inject("shell.overlay", () => ctx.slots.register({
			name: "shell.overlay",
			id: "g9n9n-remote.button",
			locale: NAMESPACE,
			inject: () => face
		}, FloatingMic));
		ctx.effect(() => registerShortcut(ctx, t, fail));
		ctx.effect(() => {
			speech.observe();
			return () => speech.dispose();
		});
		let voiceTriggers = parseTriggers(loadTriggerText(currentConfig().triggers));
		let submitTriggers = parseTriggers(loadSubmitText(currentConfig().submit));
		const refreshTriggers = () => {
			voiceTriggers = parseTriggers(loadTriggerText(currentConfig().triggers));
			submitTriggers = parseTriggers(loadSubmitText(currentConfig().submit));
		};
		window.addEventListener("storage", refreshTriggers);
		window.addEventListener("g9n9n-remote:triggers", refreshTriggers);
		ctx.effect(() => {
			const stop = startTriggers([{
				triggers: () => isCapturing() ? [] : voiceTriggers,
				fire: () => {
					planActivation()?.();
				}
			}, {
				triggers: () => isCapturing() ? [] : submitTriggers,
				fire: () => {
					planSubmit()?.();
				}
			}]);
			return () => {
				stop();
				window.removeEventListener("storage", refreshTriggers);
				window.removeEventListener("g9n9n-remote:triggers", refreshTriggers);
			};
		});
		ctx.effect(() => {
			const page = createPage();
			const dictation = createDictation({
				t,
				span: () => {
					const target = liveTarget();
					return target === null ? null : captureSpan(target);
				},
				record: recordRemoteEvent,
				notify: (level, key) => {
					note({ remoteNotice: key });
					showNotice(t(key), level);
				}
			});
			page.start();
			const stopWatching = watchRemoteKeys((event) => {
				if (event.kind === "voice") {
					dictation.voice(event.episode);
					return;
				}
				if (event.kind === "transcribing") {
					dictation.transcribing(event.episode);
					return;
				}
				if (event.kind === "voiceEmpty") {
					dictation.empty(event.episode);
					return;
				}
				if (event.kind === "textReady") {
					dictation.ready(event.episode);
					return;
				}
				if (event.kind === "textFailed") {
					dictation.failed(event.episode, event.reason);
					return;
				}
				if (event.kind === "voiceKey") {
					planActivation()?.();
					return;
				}
				if (event.kind === "key" && event.edge === "down") {
					if (isIgnored(event.key, loadIgnoredKeys())) return;
					if (runRemoteKey(event.key, "down")) {
						pressAndHold(event.key, () => {
							runRemoteKey(event.key, "repeat");
						});
						return;
					}
					note({ keyUnbound: event.key });
					return;
				}
				if (event.kind === "key" && event.edge === "up") {
					release(event.key);
					return;
				}
				if (event.kind === "status") note({
					remoteLink: event.connected,
					remoteKeys: event.keys
				});
			}, (connected) => {
				note({ remoteLink: connected });
				if (connected) page.start();
			}, page.id);
			return () => {
				page.stop();
				dictation.stop();
				stopWatching();
				clearNotice();
				releaseAll();
				clearRecording();
			};
		});
		ctx.effect(() => {
			let section = null;
			let cancelled = false;
			loadConfig().then((config) => {
				if (cancelled || !config.settingsPage || isPageClosed(config.revision, config.profile)) return;
				section = ctx.slots.inject("settings.section", () => ctx.slots.register({
					name: "settings.section",
					id: "g9n9n-remote",
					order: 70,
					locale: NAMESPACE,
					label: () => t("settings.label")
				}, () => (0, react.createElement)(SettingsSection, {
					t,
					profile: config.profile,
					onClose: () => {
						section?.();
						section = null;
					}
				})));
				note({ section: "registered" });
			}).catch((error) => fail("config", error));
			return () => {
				cancelled = true;
				section?.();
			};
		});
	} catch (error) {
		fail("activate", error);
	}
}
//#endregion
exports.apply = apply;
exports.inject = inject;

    return module.exports;
  },
});
