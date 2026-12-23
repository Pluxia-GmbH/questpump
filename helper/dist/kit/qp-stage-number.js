// StageNumber (iOS Kit/StageNumber.swift; docs/design/principles.md, "The axis is one"): the one number of a pump's
// move, in its one place from its Ready view to its saved count: the goal, the countdown's digit, the clock or the reps
// of the running move, the count as the player sets it, the count as it pours out. In numGiant at the font size its
// row gives it (pump.css), smaller only where its room is narrower than its figures (kit.css reads `--qp-number-em`,
// their width at 1 em, two figures' at least, so 9 and 10 stand at one size). `line` is the one line under it, an
// element of its own which the stage places: what the moment asks (`says`), else New record once past the record, or
// what the saved count is once its row is written (`tag`: record, or first with First record), else `facts` (the goal,
// the record), else what the mode is measured against. `done` is the share of the move that is done, which fills the
// line the figure stands on.
//
// `mode` is {kind: countdown {digit} | timed {total, left} | up {total, elapsed} (a timed move run on after Keep going)
// | hold {elapsed, goal?, record?} (a hold's stopwatch, and the time of a set of reps with nothing to reach) | count
// {reps, goal?} (a set of reps the voice counts) | reps {goal} | word {word} (Ready's Max set or One set, one line as
// large as its room lets it be) | set {count, goal?, record?, seconds, clean} (the count between − and +; a counted
// set's `clean` 0 a dash) | pour {landed, best?, seconds} (a saved count landing in its bar, whose posts say what it is
// measured against) | shown {text, won} (what a pump's end says, gold where it was won)}, its seconds from Rust's
// absolute instants each frame; `go` shows Go alone for a move's first second.

import {t} from "../lib/copy.js";
import {pop} from "../lib/carry.js";
import {LOCALE, clock} from "../lib/format.js";
import {KitElement, define, h, styled} from "./element.js";

const NUMBER = new Intl.NumberFormat(LOCALE);

/** No count: a counted set's 0 (read as Not counted). */
const NONE = "–";

/** What numGiant's figures and marks take of the line at 1 em, its tracking included (Barlow Condensed Bold's
 * advances, its figures' tabular). */
const FIGURE_EM = 0.45;
const MARK_EM = 0.26;
/** The same for a word's letters, on the wide side, and for the space between two. */
const LETTER_EM = 0.42;
const SPACE_EM = 0.2;

/** The width of `text` in em, a number's two figures' at least. */
function wide(text) {
	const em = (c) => (/[0-9–]/.test(c) ? FIGURE_EM : /\p{L}/u.test(c) ? LETTER_EM : c === " " ? SPACE_EM : MARK_EM);
	return Math.max(2 * FIGURE_EM, [...text].reduce((sum, c) => sum + em(c), 0));
}

/** A share of `total` from 0 to 1; with nothing to reach, whole once a count is set (while the move runs, none). */
function share(n, total) {
	if (!total || total <= 0) return n > 0 ? 1 : 0;
	return Math.min(1, Math.max(0, n / total));
}

class QpStageNumber extends KitElement {
	build() {
		this.face = h("span", {class: "qp-number-face"});
		this.setAttribute("role", "img");
		this.append(this.face);
		this.modeData ??= {kind: "word", word: ""};
	}

	/** The line under the number, which the stage places. */
	get line() {
		this.under ??= h("p", {class: "qp-number-line", "aria-hidden": "true"});
		return this.under;
	}

	set mode(value) {
		this.modeData = value ?? {kind: "word", word: ""};
		if (this.built) this.update();
	}

	get mode() {
		return this.modeData;
	}

	/** How much of the move is done, for the line the figure stands on. */
	get done() {
		const m = this.mode;
		switch (m?.kind) {
			case "timed": return share(m.total - m.left, m.total);
			case "up": return share(m.elapsed, m.total);
			case "hold": return m.goal == null && m.record == null ? 0 : share(m.elapsed, m.goal ?? m.record);
			case "count": return m.goal == null ? 0 : share(m.reps, m.goal);
			case "set": return share(m.count, m.goal ?? m.record);
			default: return 0;
		}
	}

	/** The count is past the record before it, or its row says it is one. */
	won() {
		if (this.tag) return true;
		const m = this.mode;
		if (m.kind === "set") return m.record != null && m.count > m.record;
		if (m.kind === "shown") return Boolean(m.won);
		return m.kind === "pour" && m.best != null && m.landed > m.best;
	}

	/** What the number is measured against where its stage says no facts. */
	against() {
		const m = this.mode;
		const seconds = m.kind === "hold" || m.seconds;
		if (m.goal != null && m.kind !== "reps") {
			return seconds ? t("kit.sweep.goal", {time: clock(m.goal)}) : t("kit.sweep.goal.reps", {count: m.goal});
		}
		return seconds && m.record != null ? t("kit.sweep.record", {count: m.record}) : null;
	}

	/** The number or the word shown. */
	shown() {
		const m = this.mode;
		switch (m.kind) {
			case "countdown": return m.digit > 0 ? {text: String(m.digit)} : {text: t("kit.sweep.go"), word: true};
			case "timed": return {text: clock(Math.ceil(m.left))};
			case "up": return {text: clock(Math.floor(Math.min(m.total, m.elapsed)))};
			case "hold": return {text: clock(Math.floor(m.elapsed))};
			case "count": return {text: NUMBER.format(m.reps)};
			case "reps": return {text: NUMBER.format(m.goal)};
			case "set":
				if (m.clean && m.count === 0) return {text: NONE};
				return {text: m.seconds ? clock(m.count) : NUMBER.format(m.count)};
			case "pour": return {text: m.seconds ? clock(m.landed) : NUMBER.format(m.landed)};
			case "shown": return {text: m.text};
			default: return {text: m.word ?? "", word: true};
		}
	}

	/** What a screen reader hears: the number, "29 seconds" or "12 reps", and the line under it. */
	spoken(line) {
		const m = this.mode;
		if (this.go) return t("kit.sweep.go");
		const seconds = (n) => t("kit.objective.spoken.time", {seconds: n});
		const reps = (n) => t("log.reps", {count: n});
		let number;
		switch (m.kind) {
			case "timed": number = seconds(Math.ceil(m.left)); break;
			case "up": number = seconds(Math.floor(Math.min(m.total, m.elapsed))); break;
			case "hold": number = seconds(Math.floor(m.elapsed)); break;
			case "count": number = reps(m.reps); break;
			case "set":
				if (m.clean && m.count === 0) return t("pump.count.none");
				number = m.seconds ? seconds(m.count) : reps(m.count);
				break;
			case "pour": number = m.seconds ? seconds(m.landed) : reps(m.landed); break;
			default: number = this.shown().text;
		}
		return line ? `${number}, ${line}` : number;
	}

	update() {
		const m = this.mode;
		const {text, word = false} = this.go ? {text: t("kit.sweep.go"), word: true} : this.shown();
		const won = this.won();
		if (this.face.textContent !== text) {
			this.face.textContent = text;
			// each digit of the countdown and its Go pop as they come
			if (m.kind === "countdown" || (this.go && !this.went)) pop(this.face);
		}
		this.went = this.go;
		const em = wide(text);
		if (this.em !== em) {
			this.em = em;
			styled(this, {"--qp-number-em": em});
		}
		this.face.classList.toggle("qp-number-word", word);
		// a stopwatch alone in its row takes the whole of it (pump.css): its figures are wider than a count's place
		this.toggleAttribute("data-clock", m.kind === "hold");
		this.face.classList.toggle("qp-number-won", won && (m.kind === "pour" || m.kind === "shown"));
		const passed = won && m.kind !== "shown";
		const line = this.says || (passed ? t(this.tag === "first" ? "kit.reward.tag.first" : "kit.reward.tag.record")
			: this.facts || this.against()) || "";
		if (this.line.textContent !== line) this.line.textContent = line;
		this.line.classList.toggle("qp-number-says", Boolean(this.says));
		this.line.classList.toggle("qp-number-won", passed && !this.says);
		const said = this.spoken(line);
		if (this.getAttribute("aria-label") !== said) this.setAttribute("aria-label", said);
	}
}

define("qp-stage-number", QpStageNumber, {go: Boolean, says: String, facts: String, tag: String});
