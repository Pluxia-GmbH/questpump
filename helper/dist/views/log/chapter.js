// A game day as the Saga draws it (docs/ui.md, "The Saga"; docs/design/principles.md; the phones' SagaDayView), one
// builder for the Saga's root and an earlier day's page (desk.log.day), from a day of the `log` topic
// (questpump-desk/src/saga.rs `SagaDay`): the day's name over its number of moves with the XP it earned and its word,
// beside them the figure of the move that stands for it; every move the day did, once, in the one move row, what it won
// first (a record's best in gold); the muscles they trained; its week with Share week; and its pumps, each opening its
// page. A part with nothing to show is left out. The head reads as one line ("Chapter 12, Tuesday 14 October: 59 moves,
// Best day ever"; the phones'), the week a day at a time. `reveal()` plays the first open's motion once: the number
// counts up and pops, the muscles light in turn (none under Reduce Motion, whose tokens are zero).

import {roll} from "../../lib/carry.js";
import {t} from "../../lib/copy.js";
import {LOCALE} from "../../lib/format.js";
import {push} from "../../lib/router.js";
import {dayWord, doneWords, heroSpoken, noon, number, setWords, unit, weekdaySpoken} from "../../lib/saga.js";
import {h, qualityNumber, styled} from "../../kit/element.js";
import {MOVE} from "../book/common.js";
import {PUMP, dayName, pumpRow} from "./log.js";

const WEEKDAY = new Intl.DateTimeFormat(LOCALE, {weekday: "short"});
const DAYS = new Intl.ListFormat(LOCALE, {type: "conjunction"});
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

/** A day's move rows before the button that shows the rest of them (one row more is shown at once). */
const ROWS = 5;

/** The days whose every move shows (their button was pressed), by their keys, while the window lives. */
const whole = new Set();

/** What a day's parts read beside the day (`chapter`'s `ctx`): from `book.words` the moves' words by id, the
 * qualities' words, the muscles' names by id and the felt-unwell word; from `book` the body's figure. */
export function context(words, book) {
	return {
		names: new Map(words.moves.map((m) => [m.move, m])),
		qualities: words.qualities,
		muscles: new Map(words.muscles.map((m) => [m.id, m.name])),
		unwell: words.unwell,
		figure: book?.figure ?? null,
	};
}

/** A move's words from `book.words` (its name, its figure's key, its weight's kind). */
function named(ctx, move) {
	return ctx.names.get(move) ?? {name: "", key: null};
}

/** A day's word with its gem in its tone (Rare day), or Best day ever in gold after the star; none before the gate. */
export function dayWordMark(quality) {
	const word = dayWord(quality);
	if (!word) return "";
	if (quality !== "legendary") return h("qp-quality-word", {quality: qualityNumber(quality), word});
	return h("span", {class: "qp-day-best"}, h("qp-art", {name: "star"}), word);
}

/** The day's head: its name, its number and what it counts, its XP where a sheet knows it and its word, the figure of
 * the move that stands for it beside them. Read as one heading, the drawing hidden from it. */
function hero(day, ctx) {
	const xp = day.xp ? t("saga.xp", {xp: day.xp}) : null;
	const count = h("span", {class: "qp-saga-number", text: number(day.moves)});
	const key = day.hero ? named(ctx, day.hero.move).key : null;
	const el = styled(h("div", {class: "qp-saga-hero"},
		h("h2", {class: "qp-unseen", text: [heroSpoken(day), xp].filter(Boolean).join(", ")}),
		h("div", {class: "qp-saga-told", "aria-hidden": "true"},
			h("span", {class: "qp-type-heading", text: dayName(day.day, day.ago)}), count,
			h("span", {class: "qp-type-heading", text: unit(day.moves, "move")}),
			xp ? h("span", {class: "qp-type-body qp-muted", text: xp}) : "", dayWordMark(day.quality)),
		key ? h("div", {class: "qp-saga-figure", "aria-hidden": "true"},
			h("qp-figure-stage", {move: key, still: true, stands: true, middle: true})) : ""),
	{"--qp-digits": Math.max(2, String(day.moves).length)});
	return {el, count};
}

/** A record's best as the set `doneWords` reads. */
function recordSet({best, hold}) {
	return hold && best.load == null ? {seconds: best.value, hold} : {reps: best.value, load: best.load};
}

/** A move's row: its tile, its name, what the day won with it (New record and what it was, New step) or how often the
 * day did it, and its best set at the end, a record's in gold; it opens the move's page. */
function moveRow(line, day, ctx) {
	const move = named(ctx, line.move);
	const each = move.load === "each";
	const record = day.records.find((r) => r.move === line.move);
	const what = doneWords(record ? recordSet(record) : line, each);
	const meta = record ? [t("saga.record"), record.was ? t("saga.was", {value: setWords(record.was, record.hold, each)})
		: null].filter(Boolean).join(", ")
		: day.unlocks.some((u) => u.move === line.move) ? t("pump.done.step")
			: line.times > 1 ? t("saga.times", {count: line.times}) : null;
	return h("qp-row", {move: move.key ?? "", quality: line.quality ?? null, heading: move.name, meta, trailing: "action",
		value: what?.shown ?? null, "value-spoken": what?.spoken ?? null, number: true, won: Boolean(record),
		"data-focus-key": `move:${line.move}`, "on:click": () => push(MOVE, {move: line.move})});
}

/** Every move the day did (`day.done`, what it won first), the first of them, then all behind one button that says how
 * many; none on a day without one. */
function moves(day, ctx) {
	const lines = day.done;
	if (!lines.length) return [];
	const first = whole.has(day.day) || lines.length <= ROWS + 1 ? lines : lines.slice(0, ROWS);
	const list = h("qp-card", {rows: true}, ...first.map((line) => moveRow(line, day, ctx)));
	if (first.length === lines.length) return [list];
	const more = h("qp-quiet-button", {label: t("saga.moves.all", {count: lines.length}), "data-focus-key": "moves",
		"on:click": () => {
			whole.add(day.day);
			const rest = lines.slice(ROWS).map((line) => moveRow(line, day, ctx));
			list.append(...rest);
			more.remove();
			rest[0].focus();
		}});
	return [list, more];
}

/** The muscles the day trained: Most in gold, Some at its share, with their legend; none on a day that trained none. */
function muscles(day, ctx) {
	if (!day.most.length && !day.some.length) return null;
	const words = (ids) => ids.map((id) => ctx.muscles.get(id)).filter(Boolean).join(", ");
	const said = [[day.most, t("saga.muscles.most")], [day.some, t("saga.muscles.some")]].filter(([ids]) => ids.length)
		.map(([ids, name]) => `${name}: ${words(ids)}`).join(". ");
	const map = h("qp-muscle-map", {mode: "day", figure: ctx.figure ?? "male", label: said});
	map.most = day.most;
	map.some = day.some;
	const legend = h("div", {class: "qp-saga-legend qp-type-meta", "aria-hidden": "true"},
		day.most.length ? h("span", {}, h("i", {class: "qp-swatch-most"}), t("saga.muscles.most")) : "",
		day.some.length ? h("span", {}, h("i", {class: "qp-swatch-some"}), t("saga.muscles.some")) : "");
	return {parts: [h("qp-section-label", {label: t("saga.muscles")}), h("div", {class: "qp-saga-muscles"}, map, legend)],
		map};
}

/** A section's name with what stands at its end (a legend, a button). */
function headed(label, ...end) {
	return h("div", {class: "qp-saga-label"}, h("qp-section-label", {label}), ...end);
}

/** The week holding the day: its seven bars, the day ringed, the old best's line named beside its name with Share week;
 * each day read with its moves ("Tuesday: 12 moves"). */
function week(day, ctx) {
	const w = day.week;
	const share = w.moves > 0 ? h("qp-round-button", {icon: "share", small: true, spoken: t("saga.share.week"),
		"data-focus-key": "share-week", "on:click": () => ctx.share("week")}) : "";
	const best = w.oldBest ? h("span", {class: "qp-saga-key qp-type-meta"}, h("i", {class: "qp-saga-dash"}),
		t("saga.week.best"), h("b", {class: "qp-saga-count", text: number(w.oldBest)})) : "";
	// the days a rest token kept, as the week's dots read them
	const kept = w.days.filter((d, i) => d.moves === 0 && w.rested.includes(i)).map((d) => WEEKDAY.format(noon(d.day)));
	const said = [...w.days.map((d) => weekdaySpoken(d.day, d.moves)),
		w.oldBest ? `${t("saga.week.best")} ${number(w.oldBest)}` : "",
		kept.length ? t("kit.weekdots.rested", {days: DAYS.format(kept)}) : ""].filter(Boolean).join(", ");
	const strip = h("qp-week-strip", {label: said, ringed: w.ringed, best: w.oldBest ?? null});
	strip.rested = w.rested;
	strip.days = w.days;
	return [headed(t("saga.week"), best, share), strip];
}

/** The day's pumps, as the Log listed them, each opening its page (a no-move day's page lists them alone). */
export function pumps(day, ctx) {
	if (!day.entries.length) return [];
	return [h("qp-section-label", {label: t("saga.pumps")}), h("qp-card", {rows: true},
		...day.entries.map((e) => pumpRow(e, ctx.unwell, () => push(PUMP, {id: e.id}))))];
}

/** A day's parts and `reveal()`, its first open's motion. `ctx`: `context`'s words with `share(kind)` ("day" or
 * "week"). */
export function chapter(day, ctx) {
	const top = hero(day, ctx);
	const trained = muscles(day, ctx);
	return {
		parts: [top.el, ...moves(day, ctx), ...trained?.parts ?? [], ...week(day, ctx), ...pumps(day, ctx)],
		reveal() {
			if (motion.matches) return;
			trained?.map.light();
			// the number counts up from 0 over the reveal's time and pops at its end (lib/carry.js)
			roll(top.count, 0, day.moves, "saga-reveal");
		},
	};
}
