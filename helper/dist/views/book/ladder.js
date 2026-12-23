// A ladder's page (docs/ui.md, "The Book's ladders and paths"; the phones' LadderDetail), pushed from its row in Book:
// the DetailBar with the family's name and, once a rep or hold ladder has a record, Share the record; the next step
// large (its loop, pausable, on the climb's one bar, its name, its quality, the line that opens it), or the player's
// own on an empty line where there is none to climb to (its record, a pose family its hold and its goal pose), what
// refuses the Start with the rows that open what to change, and the page's one press, the Start of the player's step
// (card.js `startBlock`), at the foot; under it the path, every step from the first a row: its tier named where the
// colour turns, how it was reached, the player's record with what their step still takes, what opens a step ahead; from
// the second step done on, those under the player's fold into one row that opens in place. A step's row opens its card
// (card.js, the kit's Window from the foot), which grows out of the row's tile and shrinks back into it. The page opens
// at its top, or on the step it was asked for, and stays where the player leaves it. A wide window stands the move
// still at the left over its press, and the path at the right (common.js `moveFrame`). Under the path, with Pro the
// climb's pace, without it one row that offers it and opens Pro's page in the Menu; Start this ladder over behind its
// confirmation on a strength ladder; with Pro the rung as a stair and the record over time (`book.chart`, which
// `book.ladder` asks for while the page stands). A ladder no longer open shows its bar alone, to go back. A Book that
// leaves the move as it was keeps it, its figure playing on, and draws the rest again.

import {intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {keepFocus} from "../../lib/focus.js";
import {clock} from "../../lib/format.js";
import {covered, openMenu, push, register} from "../../lib/router.js";
import {openShare} from "../../lib/share.js";
import {h} from "../../kit/element.js";
import {page, watch} from "../page.js";
import {loading} from "./book.js";
import {goLink, openCardWindow, startBlock, startMove} from "./card.js";
import {chartCard, recordChart, stairChart} from "./charts.js";
import {
	LADDER, climbOf, confirmWindow, ladderValue, lookup, moveFrame, moveName, number, pageHero, playReturn, qualityWord,
	returnOf, spanWords, tile, valueCell,
} from "./common.js";
import {keyLine, kindOf, ladderOf, stepTip, unplaced} from "./steps.js";

/** Pro's page in the Menu, which the pace's row opens without Pro. */
const PRO = "desk.menu.pro"; // copy-lint: not shown (Pro's page's view id, the Menu's Pro row)
/** The key of the expander over the steps done. */
const DONE = "path:done";

/** The share card's meta line: the character and the family, or the family. */
function footer(book, ladder) {
	return book.character ? t("ladders.card.footer", {character: book.character, ladder: ladder.name}) : ladder.name;
}

/** The ladder's steps from the first up, each that holds a move. */
function stepsUp(row) {
	return row.steps.filter((s) => s.rung && s.move).reverse();
}

/** The step after the player's, which the page leads with (`goalOf`); none at the top. */
function stepAfter(lad) {
	return stepsUp(lad.row).find((s) => s.rung > lad.cur) ?? null;
}

/** A step's row on the path: its tile (its move in its quality where the player has it, an orange or gold step its
 * climb only opened once a set earns it, the ahead face on the next step and above it, a mastered step's seal), its
 * move, its key line (steps.js `stepTip`), none on the step after the player's (`next`), whose line stands where the
 * page leads with it; at its end a check on a step the player has below theirs, or Share its unlock card from Rare up
 * where it was unlocked on a day or kept; a step ahead dimmed. Read as the trees read a step ("Push-up, Uncommon, step
 * 5, your step, record 27 of 30"); the row opens the step's card (`openStep`). */
function pathStep(w, book, ladder, lad, st, next, openStep) {
	const kind = kindOf(lad, st);
	const tip = stepTip(w, lad, st, kind);
	const own = kind === "now" || kind === "top";
	const owned = kind === "yours" || kind === "kept" || kind === "top" || (kind === "now" && !st.state.earn);
	const shares = st.quality >= 4 && (st.reached?.kind === "day" || st.reached?.kind === "kept")
		&& (kind === "yours" || own);
	const shell = h("button", {type: "button", class: `qp-reach qp-step-row${kind === "ahead" ? " qp-dim" : ""}`,
		"aria-label": tip.spoken, ...(own ? {"aria-current": "step"} : {}),
		"on:click": () => openStep(st.step, `step:${st.step}`), "data-focus-key": `step:${st.step}`},
	tile(w, st.move, {size: 44, face: kind === "next" || kind === "ahead" ? "ahead" : "pose",
		quality: owned ? st.quality : null, moving: own, ...(st.mastered ? {mastered: ""} : {})}),
	h("span", {class: "qp-step-words"}, h("span", {class: "qp-type-body-strong", text: tip.name}),
		tip.key && !next ? h("span", {class: "qp-type-meta", text: tip.key}) : ""),
	kind === "yours" && !shares ? h("qp-art", {class: "qp-path-check", name: "mark_check", "aria-hidden": "true"}) : "");
	if (!shares) return shell;
	const share = h("qp-round-button", {icon: "share", small: true, class: "qp-step-share",
		"data-focus-key": `share:${st.step}`, "on:click": () => openShare({
			kind: "unlock", key: w.moves.get(st.move)?.key, name: tip.name, title: t("ladders.card.unlocked"),
			meta: footer(book, ladder), quality: st.quality, qualityWord: qualityWord(w, st.quality), step: st.step,
		})});
	return h("div", {class: "qp-step-shared"}, shell, share);
}

/** The ladder's path (docs/ui.md "The Book's ladders and paths"): every step from its first up, a QualityWord over each
 * tier (Starter … Artifact, a heading), a row a step; the steps under the player's, from the
 * second on, folded into one row that opens and closes them (`fold`: {open, toggle}). A ladder that waits whole: its one
 * row of what opens it, its card. */
function pathOf(w, book, ladder, row, openStep, fold) {
	const lad = ladderOf(w, book, row.ladder);
	if (!lad) return [];
	if (row.waits) {
		const tip = stepTip(w, lad, null, "waiting");
		return [h("qp-row", {heading: tip.key, glyph: "mark_link", trailing: "nav", "aria-label": tip.spoken,
			"data-focus-key": "waits", "on:click": () => openStep(null, "waits")})];
	}
	const steps = stepsUp(row);
	const done = steps.filter((s) => kindOf(lad, s) === "yours").length;
	const parts = [];
	if (done > 1) {
		parts.push(h("qp-row", {heading: t("ladders.path.done", {count: done}), glyph: "mark_check", trailing: "expander",
			expanded: fold.open, "data-focus-key": DONE, "on:click": fold.toggle}));
	}
	const next = stepAfter(lad);
	let tier = null;
	let last = null;
	for (const st of done > 1 && !fold.open ? steps.slice(done) : steps) {
		if (st.quality !== last) {
			tier = h("qp-card", {rows: true});
			parts.push(h("qp-quality-word", {class: "qp-path-tier", role: "heading", "aria-level": "2",
				quality: st.quality, word: qualityWord(w, st.quality)}), tier);
			last = st.quality;
		}
		tier.append(h("div", {}, pathStep(w, book, ladder, lad, st, st === next, openStep)));
	}
	return parts;
}

/** The pace of the climb to the ladder's orange and gold steps, once the engine has one (`path.pace`): with Pro its
 * span, without it the row that offers it and opens Pro's page in the Menu. */
function paceRow(w, row, pro) {
	const target = row.path?.steps.find((st) => st.rung === row.path.target);
	if (!target || !row.path.pace) return [];
	return [pro ? h("qp-row", {heading: t("ladders.path.pace", {span: spanWords(row.path.pace)}), glyph: "mark_clock",
		trailing: "shown"})
		: h("qp-row", {heading: t("ladders.path.pro", {quality: qualityWord(w, target.quality)}), glyph: "helm",
			trailing: "nav", "data-focus-key": "path:pro", "on:click": () => openMenu(PRO)})];
}

/** The step the page leads with (docs/design/principles.md: "the next move, and what opens it"): the one after the
 * player's, what opens it in its row's own words, and how far the climb is (`fill`, null before anything is measured).
 * None while the player has no place on the ladder (its first max set finds it, the first set after a break finds it
 * again), where the ladder waits whole, nor at the top: the page then leads with the player's own step. */
function goalOf(w, lad) {
	const st = lad && !lad.row.waits && !lad.row.placing && !unplaced(lad) ? stepAfter(lad) : null;
	return st && {move: st.move, quality: st.quality, line: keyLine(w, lad, st, kindOf(lad, st)),
		fill: lad.row.ring?.fill ?? null};
}

/** What stands under the page's figure: the step it leads with (`goal`) by its name, its quality and what opens it, or
 * the player's own by its name and its record (a pose its hold; none before the first) with a pose's goal pose. */
function heroWords(w, ladder, row, goal) {
	const name = h("h2", {class: "qp-type-display-small", text: moveName(w, goal?.move ?? row.move)});
	if (goal) {
		return [name, h("qp-quality-word", {quality: goal.quality, word: qualityWord(w, goal.quality)}),
			goal.line.text ? h("p", {class: "qp-type-body", text: goal.line.text}) : null];
	}
	const value = ladderValue(row, ladder);
	return [name, value ? valueCell(value) : null,
		row.mark ? h("div", {class: "qp-mark", role: "group"},
			h("span", {class: "qp-type-small", text: t("ladders.mark")}),
			h("p", {class: "qp-type-body", text: row.mark})) : null];
}

/** Pro's charts: the rung as a stair, and the record of the move standing for the rung with its counts. */
function charts(w, ladder, row, chart) {
	const points = chart.points;
	const rungs = points.filter((p, i) => i === 0 || points[i - 1].rung !== p.rung).map((p) => ({at: p.at,
		value: p.rung}));
	const levels = ladder.qualities.map((quality, i) => ({value: i + 1, quality,
		word: t("ladders.chart.rung.word", {rung: i + 1, quality: qualityWord(w, quality)}),
		label: t("ladders.chart.rung.label", {rung: i + 1, quality: qualityWord(w, quality)})}));
	const parts = [h("qp-section-label", {label: t("pro.title")}),
		h("qp-card", {class: "qp-charts"},
			chartCard(t("ladders.chart.rung.title"),
				stairChart(rungs, levels, chart.now, t("ladders.chart.rung", {ladder: ladder.name}))))];
	if (row.move && ladder.dose !== "cardio") {
		const record = points.filter((p) => p.move === row.move && p.record > 0).map((p) => ({at: p.at, value: p.record}));
		const counts = chart.counts.map(([at, value]) => ({at, value}));
		const title = t("ladders.chart.record.title", {move: moveName(w, row.move)});
		const plot = recordChart(record, counts, chart.rises, row.seconds, chart.now, title,
			(v) => (row.seconds ? clock(v) : number(v)));
		parts[1].append(chartCard(title, plot, [{label: t("ladders.record.label"), colour: "var(--qp-surface-chart-mark)"},
			{label: t("ladders.chart.counts"), colour: "var(--qp-color-text)"}, ...(chart.rises.length ? [{star: true}] : [])]));
	}
	return parts;
}

/** Start this ladder over, behind its confirmation (Rust refuses it while a pump runs). */
function restartRow(ladder) {
	return h("qp-row", {heading: t("ladders.detail.restart"), glyph: "mark_close", trailing: "action", destructive: true,
		"data-focus-key": "restart", "on:click": () => confirmWindow(
			t("ladders.detail.restart.title", {ladder: ladder.name}), t("ladders.detail.restart.body"),
			t("ladders.detail.restart.confirm"), () => intent("book.restart", {ladder: ladder.id}).catch(console.error))});
}

register(LADDER, ({ladder: id, step: asked = null}) => {
	const view = page({heading: ""});
	const frame = moveFrame(view);
	const {way} = frame;
	let w = null;
	let book = null;
	let pump = null;
	let returning = null; // the control whose Start started a move here (its key), until its pump has gone
	let before = null; // the ladder's climb as that move started (common.js `climbOf`), for the return's motion
	// a draw held back while that move's pump covers the page (a floating Result leaves it showing): the climb's bar
	// stays as the move found it, so the return plays once, after the pump has gone, never the new share first
	let stale = false;
	let shown = null; // the move the page leads with, kept while it stays so its figure plays on
	let wanted = asked; // the step asked for (a branch row), brought into view once
	const fold = {open: false, toggle: () => {
		fold.open = !fold.open;
		keepFocus(view.el, draw);
	}};
	/** Starts `target` from this page (`key` the control its focus comes back to, `step` the step it returns to). */
	const begin = (target, from, key, nowhere = null) => {
		returning = key;
		before = climbOf(book, id);
		startMove(target, from, () => {
			if (returning !== key) return;
			returning = null;
			nowhere?.();
		});
	};
	/** A step's card over the page (of this ladder, or of `ladder` a branch row names), its Start returning to this
	 * page's row `row`; a start that goes nowhere opens the card again. A card the player opened by its row (`counted`)
	 * grows out of the row's tile and shrinks back into it (slice 46); one a start that went nowhere opens never grows. */
	const openStep = (step, row, counted = true, ladder = id) => {
		if (!w) return;
		const origin = counted ? () => view.body.querySelector(`[data-focus-key="${row}"]`) : null;
		openCardWindow({w, place: "ladder", ladder, step, go: goLink, counted, origin,
			start: (target, from) => begin(target, from, row, () => openStep(step, row, false, ladder))});
	};
	intent("book.ladder", {ladder: id}).catch(console.error);
	// the trees in use today (`feature_day`'s `tree`), as a phone counts its paths
	intent("usage.seen", {feature: "tree"}).catch(console.error);
	view.stops.push(() => intent("book.ladder", {ladder: null}).catch(console.error));
	/** The Start of the player's step, a refused one with its lines (what else a Start says is its step's card's); none
	 * on a ladder that waits whole. */
	const startOf = (lad) => {
		const st = lad?.row.waits ? null : lad?.now;
		if (!st?.start) return null;
		const block = startBlock({w, book, pump, go: goLink, start: (start, opens) => begin(
			{ladder: id, rung: st.rung}, {place: "ladder", ladder: id, step: st.step, ...(opens ? {opens} : {})},
			"card:start")}, st.start, lad, lad.row.move, false, true);
		if (block.label) block.lines = [];
		return block;
	};
	const draw = () => {
		if (!w || !book) return;
		stale = returning !== null && covered();
		if (stale) return;
		const ladder = w.ladders.get(id);
		const row = book.ladders.find((l) => l.ladder === id && !l.opens);
		view.bar.heading = ladder?.name ?? "";
		if (!book.ready || !ladder || !row) {
			view.bar.action = null;
			view.body.replaceChildren(...(book.ready ? [] : [loading()]));
			shown = null;
			return;
		}
		const lad = ladderOf(w, book, id);
		const goal = goalOf(w, lad);
		const move = goal?.move ?? row.move;
		if (shown?.move !== move) shown = {move, hero: pageHero(w.moves.get(move))};
		shown.hero.draw(goal?.fill, ...heroWords(w, ladder, row, goal));
		frame.show(shown.hero.el);
		frame.start(startOf(lad));
		if (wanted != null && row.steps.some((s) => s.step === wanted && s.rung < row.rung)) fold.open = true;
		const parts = [...pathOf(w, book, ladder, row, openStep, fold), ...paceRow(w, row, book.pro)];
		// a strength or hold ladder starts over (its dose is reps or seconds); never cardio or a pose family
		if (ladder.dose === "rep" || ladder.dose === "hold") parts.push(restartRow(ladder));
		if (book.pro && book.chart?.ladder === id) parts.push(...charts(w, ladder, row, book.chart));
		way.replaceChildren(...parts);
		const shares = row.record > 0 && (ladder.dose === "rep" || ladder.dose === "hold");
		view.bar.action = !shares ? null : h("qp-round-button", {icon: "share", spoken: t("ladders.share"),
			"data-focus-key": "share:record",
			"on:click": () => openShare({kind: "record", key: w.moves.get(row.move)?.key, name: moveName(w, row.move),
				title: moveName(w, row.move), meta: footer(book, ladder), quality: row.quality,
				qualityWord: qualityWord(w, row.quality), step: row.step, record: row.record, seconds: row.seconds})});
		land();
	};
	/** Brings the step asked for into view once its row stands on the page in front. */
	const land = () => {
		if (wanted == null || !view.el.isConnected) return;
		const step = way.querySelector(`[data-focus-key="step:${wanted}"]`);
		if (!step) return;
		step.scrollIntoView({block: "center"});
		wanted = null;
	};
	view.onShown = land;
	watch(view, "book.words", (words) => {
		w = lookup(words);
		keepFocus(view.el, draw);
	});
	watch(view, "book", (b) => {
		book = b;
		keepFocus(view.el, draw);
	});
	// a pump on screen that is no move started from this page (one the engine refused composed none) keeps no return
	watch(view, "pump", (p) => {
		const from = p.pump?.what === "move" ? p.pump.from : null;
		const gate = [p.gate, p.locked_until].join() !== [pump?.gate, pump?.locked_until].join();
		pump = p;
		if (p.pump && (from?.place !== "ladder" || from.ladder !== id)) returning = null;
		if (stale || gate) keepFocus(view.el, draw);
	});
	// the cover gone with no return of this page's (`resume` is the page in front's alone): what was held back
	const caughtUp = () => stale && keepFocus(view.el, draw);
	document.addEventListener("qp-uncovered", caughtUp);
	view.stops.push(() => document.removeEventListener("qp-uncovered", caughtUp));
	// the pump's cover has gone: a move started here comes back to the control it started from, and the climb's bar
	// moves once from where it stood as it started
	view.resume = () => {
		const back = returning;
		const was = before;
		returning = null;
		before = null;
		if (stale) keepFocus(view.el, draw);
		const row = way.querySelector('.qp-step-row[aria-current="step"]');
		if (back && was && row) requestAnimationFrame(() => playReturn(row, returnOf(was, climbOf(book, id)),
			shown?.hero.el.querySelector(".qp-fill-bar")));
		return back ? view.body.querySelector(`[data-focus-key="${back}"]`) : null;
	};
	return view;
});
