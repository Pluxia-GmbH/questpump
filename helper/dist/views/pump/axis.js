// The pump's one axis (docs/design/principles.md, "The axis is one"; the iPhone's PumpStageParts and PumpGoal): every
// stage of a move, from its Ready view to its saved count, is the same page, so only what the player acts on changes.
// Down its middle: the figure standing on the line (a bar a move, the one on screen filling), the move's name, its one
// number (kit/qp-stage-number.js) with what changes it at its sides (How and Swap on Ready, − and + on the count), the
// line under the number and two lines' room for words, one row of quiet words, and the one gold press. A wide window
// stands the figure and its line at the left over the whole height and the rest at the right (pump.css `.qp-axis`),
// where both grow. What stands in the figure's room over it (an ask's card, a narrow window's weight box) dims it. The
// line, the name and the number are one element each for the whole move (`partsOf`, which the session keeps), so they
// never fade or jump from stage to stage.

import {friendNumber} from "../../lib/beat.js";
import {intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {PairStill, figureName, pairOf} from "../../lib/figure.js";
import {guardMs} from "../../lib/keys.js";
import {h} from "../../kit/element.js";
import {tripLine} from "./expedition.js";
import {goalFacts, line} from "./words.js";

/** An intent's failure goes to the console (Rust's handler logged why). */
export function heard(promise) {
	promise.catch(console.error);
}

export function button(tag, label, onClick, props = {}) {
	return h(tag, {label, ...props, "on:click": onClick});
}

/** What a stage drew takes no click or key for the keys' guard time from now (`guardMs`, the settle wait every app
 * takes): `settled(act)` is `act` once that time passed, nothing before, so the click or the key that ended what stood
 * there (a Done, a double click's second half, the swap coming again as "Back to" under the pointer) never answers
 * what came in its place (David, 2026-10-31: "I had stretches that now are marked done in the desktop app even so I
 * never said I did them perfect etc"). */
export function settles() {
	const drawn = performance.now();
	return (act) => (...args) => {
		if (performance.now() - drawn >= guardMs()) act(...args);
	};
}

/** The parts of a move that stand from its Ready view to its saved count: its line, its name, its number. */
export function partsOf(pump) {
	const floor = h("qp-steps-bar", {class: "qp-stage-floor", total: pump.moves.length, now: pump.current + 1});
	floor.riders = pump.moves.map((m) => m.rider);
	return {floor, name: h("h1", {class: "qp-stage-name"}), number: h("qp-stage-number")};
}

/** The head: Back where the move can go back to its Ready view as if Start never came, what stands over the whole pump
 * (a timed pump's round and time left, a stretch check's name), the window's full screen, and the "···" on every stage
 * past Ready, whose words hold its ways. */
function headOf(pump, ctx) {
	const m = pump.moves[pump.current];
	const settled = settles();
	const back = h("qp-round-button", {icon: "back", small: true, class: "qp-pump-back",
		"on:click": settled(() => heard(intent("pump.back")))});
	back.hidden = !pump.back;
	const over = pump.expedition ? tripLine(pump.expedition)
		: pump.check && m ? h("p", {class: "qp-pump-over qp-type-small", text: t("pump.source.check")}) : null;
	// the breather has nothing to say more of before its round is composed
	const more = pump.stage === "ready" || (pump.stage === "rest" && pump.expedition.rest.next == null) ? null
		: h("qp-round-button", {icon: "more", small: true, "on:click": () => ctx.open("more")});
	return {el: h("header", {class: "qp-pump-head"}, back, over, h("span", {class: "qp-pump-gap"}), ctx.fullscreen(), more),
		back};
}

/** The words under the number: what the goal needs said, how to stand, and in `text` when to stop (docs/safety.md: the
 * stop line under every goal, the setup line in view). Past Ready they keep their room unseen, so the number stands
 * still, and `says` (the count's question, an ask's goal pose) stands in it. */
function notesOf(pump, m, shown, says) {
	const plain = [m.mark, ...pump.asks.map(line), pump.arms ? t("pump.rest.arms", {game: pump.arms}) : null, pump.setup]
		.filter(Boolean).join(" ");
	const words = h("p", {class: "qp-stage-notes", "aria-hidden": shown ? null : "true"}, plain,
		plain && m.stop ? " " : null, m.stop ? h("span", {class: "qp-stage-stop", text: m.stop}) : null);
	words.classList.toggle("qp-kept", !shown);
	return h("div", {class: "qp-stage-room"}, words, says);
}

/** One stage of the move on: `over` in the figure's room, `middle` in its middle rather than at its foot, `dim` the
 * figure behind it; `bar` in the line's place; `before` and `after` at the number's sides, or `count`, the stepper that
 * holds the number with its own − and + (kit/qp-stepper.js `dial`); `notes` shows the words under the number, `says`
 * stands there instead; `words` the quiet row; `press` the gold one (an empty room without); `still` the figure's key
 * pose alone; `pausable` a figure a click stops, with its play mark while it stands. */
export function axis(pump, ctx, {over = null, middle = false, dim = false, bar = null, before = null, after = null,
	count = null, notes = false, says = null, words = [], press = null, still = false, pausable = false}) {
	const m = pump.moves[pump.current];
	const {floor, name, number} = ctx.parts(pump);
	name.textContent = m.name;
	floor.filled = 0;
	number.go = false;
	number.says = null;
	number.facts = null;
	number.tag = null;
	if (!count) number.removeAttribute("aria-hidden");
	const figure = h("qp-figure-stage", {class: "qp-stage-figure", stands: true, pausable, still,
		move: figureName(m), side: ctx.side(pump), beat: m.beat, from: pump.go ?? pump.start});
	figure.hold(ctx.figure);
	const row = h("div", {class: "qp-stage-row"}, before, count ?? number, after);
	// Ready's facts keep the line's room on every stage: a long one takes two lines on a narrow window
	const facts = h("div", {class: "qp-stage-facts"},
		h("p", {class: "qp-number-line qp-kept", "aria-hidden": "true", text: goalFacts(m, friendNumber(pump, m.key)) ?? ""}),
		number.line);
	const stage = h("div", {class: "qp-move-stage"}, figure, over, bar ?? floor, name, row, facts,
		notesOf(pump, m, notes, says));
	stage.classList.toggle("qp-timed", m.hold || m.seconds != null);
	stage.classList.toggle("qp-dimmed", dim);
	// a loaded move's words keep the weight box's room on every stage, so its number stands still too
	stage.classList.toggle("qp-loaded", m.load != null);
	over?.classList.add("qp-stage-over");
	over?.classList.toggle("qp-stage-middle", middle);
	const head = headOf(pump, ctx);
	const el = h("div", {class: "qp-pump-stage qp-axis"}, head.el,
		h("div", {class: "qp-pump-body"}, stage),
		h("footer", {class: "qp-pump-foot"},
			h("div", {class: "qp-pump-words qp-words-row"}, ...words),
			h("div", {class: "qp-pump-press"}, press)));
	return {el, stage, figure, floor, name, number, back: head.back};
}

/** A small picture at the side of Ready's number that does something, over what it does. */
function sideKey(props, picture, ...words) {
	return h("button", {type: "button", ...props, class: "qp-side-key"}, picture,
		h("span", {class: "qp-side-words", "aria-hidden": "true"}, ...words));
}

/** How the move is done, before Ready's number: its right pose and under it the fault to avoid, each a small picture
 * with its mark (the figures' pair; the move's own tile where it has none), over How; it opens the move's window, which
 * holds both large with their words, its steps, its tips and why its goal is what it is (windows.js `move`). */
export function howKey(pump, ctx) {
	const m = pump.moves[pump.current];
	const pair = pairOf(figureName(m));
	const still = (which, glyph) => {
		const shown = new PairStill();
		shown.show(pair, which);
		return h("span", {class: `qp-side-still qp-side-is-${which}`}, shown.canvas, h("qp-art", {name: glyph}));
	};
	return sideKey({"aria-label": t("pump.more.how"), "data-focus-key": "pump:how", "on:click": () => ctx.open("move")},
		pair ? h("span", {class: "qp-side-pair", "aria-hidden": "true"}, still("key", "mark_check"),
			still("fault", "mark_close")) : h("qp-move-tile", {size: 68, move: m.key, quality: m.quality}),
		h("span", {text: t("kit.move.how")}));
}

/** The move a click puts in this one's place, after Ready's number (Panel.lua's swap row; David, 2026-10-26: "I cannot
 * siwtch to an easier version"): the first of Rust's offers, its tile and its name under Swap for, a screen reader
 * hearing the game's words for the kind of swap; the other offers stand in the move's window. Disabled while the engine
 * answers (`busy`); none without an offer, or while felt unwell rests the pumps. */
export function swapKey(pump, topic) {
	const [first] = pump.swap?.options ?? [];
	if (!first || topic.locked_until) return {el: null, busy() {}};
	const settled = settles();
	const el = sideKey({"aria-label": first.line, disabled: pump.busy,
		"on:click": settled(() => heard(intent("pump.swap", {take: first.take})))},
	h("qp-move-tile", {size: 68, move: first.key, quality: first.quality}),
	h("span", {class: "qp-side-over", text: t("pump.ready.swap")}), h("span", {text: first.name}));
	return {el, busy: (on) => (el.disabled = on)};
}

/** The read-aloud button (`pump.guide`, the game's guide button; questpump-desk/src/pump/guide.rs): How and Tips read
 * aloud, paused and gone on with, its words and its glyph by the topic's `guide` (`show`, again at each `update`),
 * hidden where no guide reads. It starts in the How window, beside what it reads (`idle`); a stage's words show it only
 * while a guide begun there reads on or stands paused. */
export function guideButton(pump, {idle = false} = {}) {
	const el = h("qp-quiet-button", {class: "qp-pump-guide", "on:click": () => heard(intent("pump.guide"))});
	const show = (state) => {
		el.hidden = state == null || (state === "idle" && !idle);
		el.label = t(state === "reading" ? "pump.guide.pause" : state === "paused" ? "pump.guide.resume"
			: "pump.guide.read");
		el.glyph = state === "reading" ? "mark_pause" : "mark_play";
	};
	show(pump.guide);
	return {el, show};
}
