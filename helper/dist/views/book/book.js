// Book (docs/ui.md, "The Book's ladders and paths"; the phones' BookTab): the root's TopBar holds the three tracks as
// words (Strength, Endurance, Flexibility: the first until the player picks another), the search button and the gear,
// over the track's ladders, on the higher rung of the game's sheet and the app's own: those the player can climb in the
// track's order, then those that wait whole in the same order. A ladder's row: the move standing for the player's step
// named over its tile with that step's QualityWord under it, the next step's move named over its tile in its ahead
// face, and between them the ladder's name over the ring's share as a round bar (the one progress mark, none before
// anything is measured) with what the climb still takes under it; a row opens the ladder's page with its path, a family
// not open yet's its card with what opens it. The search button shows Moves in their place and closes them again, as
// Escape does: the search field stands in the tracks' place in the head (Cmd/Ctrl+F, from any other root too; each
// move's terms: its name, muscles, block, group and equipment), then the filters (All, Favourites, Not trained yet, the
// regions, the blocks, "Off: 3" while a move is switched off) and every move the search and the filter leave by family,
// the grid as wide as the window (three to six tiles a row); the pointer resting on a tile shows its tooltip, a click
// opens its window with its Start, grown out of the tile and shrinking back into it as the player closes it (slice 46).
// After the words or the filter rest, a screen reader hears how many moves are left. A redraw keeps the focus on the
// row, the chip or the tile it was on (its window, once closed, gives it back to the tile). A move started from a card
// or a window returns there once its pump has gone (`resume`, the router's at the cover's end). From `book` and
// `book.words` (questpump-desk/src/book.rs) and the `pump` topic.

import {t} from "../../lib/copy.js";
import {announce, keepFocus} from "../../lib/focus.js";
import {covered, push, register} from "../../lib/router.js";
import {h, wordsWhole} from "../../kit/element.js";
import {page, watch} from "../page.js";
import {goLink, openCardWindow, openMoveWindow, startMove} from "./card.js";
import {
	LADDER, climbOf, factsOf, fold, knownWords, lookup, moveName, opensWords, playReturn, progressBar, qualityWord,
	recordWords, returnOf, tile, tileQuality,
} from "./common.js";
import {keyLine, kindOf, ladderOf, stepAt, unplaced} from "./steps.js";

/** How long the words and the filter rest before a screen reader hears the count. */
const SETTLE_MS = 800;

/** The pips a page shows while the engine folds. */
export function loading() {
	return h("div", {class: "qp-book-loading", role: "img", "aria-label": t("kit.button.busy")},
		h("span", {class: "qp-busy"}, h("i"), h("i"), h("i")));
}

/** A move's name over its tile in a ladder's row: a hyphenated word (push-up, One-arm) never breaks at its hyphen. */
function overName(text, at) {
	return h("span", {class: "qp-type-body-strong qp-duo-name", "data-at": at}, wordsWhole(text));
}

/** A ladder's row as one button: the ladder's name, `parts` round it and what the climb still takes (`key`); read as
 * `spoken`. */
function rowButton(lad, spoken, key, act, ...parts) {
	return h("button", {type: "button", class: "qp-reach qp-ladder-duo", "data-focus-key": `ladder:${lad.id}`,
		"aria-label": [lad.words.name, ...spoken].filter(Boolean).join(", "), "on:click": act},
	h("span", {class: "qp-type-label qp-duo-ladder", text: lad.words.name}), ...parts,
	key ? h("span", {class: "qp-type-meta qp-duo-key", text: key}) : "");
}

/** A ladder that waits whole: a family not open yet, or one the setup or the player's own list leaves no move. */
function waitsWhole(row) {
	return Boolean(row.waits || row.opens) || row.rung === 0;
}

/** A ladder's row (surface.LadderRow): a column at each end, the player's step's move named over its tile in its
 * quality, its QualityWord under it, and the next step's move named over its tile in the ahead face; between them the
 * ladder's name over the one progress mark (`progressBar`) with what the climb still takes under it (the player's
 * step's key line, steps.js `keyLine`; "Max set" on a ladder not placed yet, the whole sentence to a screen reader). No
 * bar where nothing is measured yet, nor at the top step, which has no next: the words stand in its place. A ladder
 * that waits whole (`waitsWhole`) shows its first move in the ahead face and what opens it, and opens its card, which
 * says what to change. */
function ladderRow(w, book, row, openCard) {
	const lad = ladderOf(w, book, row.ladder);
	if (!lad) return null;
	const name = moveName(w, row.move);
	if (waitsWhole(row)) {
		const line = row.opens ? opensWords(w, row.opens) : keyLine(w, lad, null, "waiting").text;
		return rowButton(lad, [line], line, () => openCard(row.ladder), overName(name, "waits"),
			h("span", {class: "qp-duo-tile"}, tile(w, row.move, {size: 64, face: "ahead"})));
	}
	const st = lad.now;
	const kind = st ? kindOf(lad, st) : null;
	const said = st ? keyLine(w, lad, st, kind).text : "";
	const next = kind === "now" ? stepAt(lad, lad.cur + 1) : null;
	const nextName = next?.move ? moveName(w, next.move) : "";
	const quality = qualityWord(w, row.quality);
	const owned = kind === "top" || (kind === "now" && !st.state.earn);
	const fill = nextName ? row.ring?.fill : null;
	return rowButton(lad, [name, quality, nextName, nextName && t("ladders.standing.next"), said],
		st && unplaced(lad) ? t("ladders.start.place") : said, () => push(LADDER, {ladder: row.ladder}),
		overName(name, "now"),
		h("span", {class: "qp-duo-tile"}, tile(w, st?.move ?? row.move, {size: 64, face: "pose",
			quality: owned ? st.quality : null, moving: true, ...(st?.mastered ? {mastered: ""} : {})})),
		h("qp-quality-word", {class: "qp-duo-word", quality: row.quality, word: quality}),
		...(nextName ? [overName(nextName, "next"),
			h("span", {class: "qp-duo-tile", "data-at": "next"}, tile(w, next.move, {size: 42, face: "ahead"}))] : []),
		fill == null ? "" : progressBar(fill));
}

/** The Moves side's filters in their order, Off with its count while a move is off. */
function filters(w, offCount) {
	return [
		{id: "all", label: t("ladders.filter.all")},
		{id: "favourites", label: t("ladders.filter.favourites")},
		{id: "untrained", label: t("character.muscle.untrained")},
		...w.words.regions.map((r) => ({id: `region:${r.key}`, label: r.name})),
		...w.words.blocks.map((b) => ({id: `block:${b.key}`, label: b.name})),
		...(offCount ? [{id: "off", label: t("ladders.moves.off", {count: offCount})}] : []),
	];
}

register("book", () => {
	const view = page({heading: t("bar.book"), root: true});
	// the wide column, its TopBar as wide
	view.el.classList.add("qp-wide");
	view.body.classList.add("qp-wide");
	// Moves behind the TopBar's search button, which closes it again while it shows
	const find = h("qp-round-button", {icon: "search"});
	view.bar.action = find;
	// the three tracks, the search field in their place while Moves show
	const tracks = h("qp-segmented", {words: true, label: t("bar.book"), hidden: true});
	const ladders = h("div", {class: "qp-book-side qp-ladders"});
	const moves = h("div", {class: "qp-book-side qp-book-moves", hidden: true});
	const search = h("qp-text-input", {mode: "search", hidden: true, label: t("ladders.search"), prompt: t("ladders.search"),
		"clear-label": t("ladders.search.clear")});
	const chips = h("div", {class: "qp-filter-row", role: "group", "aria-label": t("ladders.segment.moves")});
	const grid = h("div", {class: "qp-book-families"});
	const tooltip = h("qp-tooltip");
	view.bar.lead = h("div", {class: "qp-book-head"}, tracks, search);
	moves.append(chips, grid);
	view.body.append(ladders, moves);
	document.body.append(tooltip);
	view.stops.push(() => tooltip.remove());

	let w = null;
	let book = null;
	let tree = null; // the tree the player picked, by its key (the first until then)
	let filter = "all";
	let terms = null; // each move's terms, folded
	let settle = null;
	let returning = null; // a move started from the list or a move's window, until its pump has gone
	let before = null; // that move's ladder's climb as it started (common.js `climbOf`), for the list's return
	// a draw held back while that move's pump covers the page (a floating Result leaves it showing): the list's marks
	// stay as the move found them, so the return plays once, after the pump has gone, never the new mark first
	let stale = false;

	/** A ladder's card from the list (at `step`, else the ladder's own), its Start returning to its row; a start that
	 * goes nowhere opens it again. */
	const listCard = (ladder, step = null, counted = true) => {
		openCardWindow({w, place: "list", ladder, step, go: goLink, counted,
			start: (target, from) => {
				returning = from;
				before = climbOf(book, ladder);
				startMove(target, from, () => {
					if (returning !== from) return;
					returning = null;
					listCard(ladder, step, false);
				});
			}});
	};
	/** A move's window from Moves, its Start returning to it; a start that goes nowhere opens it again. Opened by a tap
	 * on its tile (`tapped`), it grows out of that tile (never on a return or a start that went nowhere). */
	const moveWindow = (move, tapped = false) => {
		const origin = tapped ? () => grid.querySelector(`[data-focus-key="move:${move}"]`) : null;
		openMoveWindow(w, book, move, {origin, start: (target, from) => {
			const back = {...from, move};
			returning = back;
			startMove(target, from, () => {
				if (returning !== back) return;
				returning = null;
				if (w && book?.ready) moveWindow(move);
			});
		}});
	};

	/** One side in the other's place, from its top. */
	const choose = (side) => {
		const shown = side === "moves";
		if (moves.hidden === !shown) return;
		ladders.hidden = shown;
		tracks.hidden = shown || tracks.options.length < 2;
		moves.hidden = !shown;
		search.hidden = !shown;
		find.icon = shown ? "close" : "search";
		tooltip.hide();
		view.el.scrollTop = 0;
	};
	find.addEventListener("click", () => {
		if (moves.hidden) view.findMove();
		else choose("ladders");
	});
	tracks.addEventListener("qp-change", (e) => {
		tree = e.detail;
		drawLadders();
		view.el.scrollTop = 0;
	});

	const drawLadders = () => keepFocus(view.el, () => {
		if (!book.ready) {
			tracks.hidden = true;
			ladders.replaceChildren(loading());
			return;
		}
		const sheet = w.words.trees;
		const shown = sheet.find((tr) => tr.key === tree) ?? sheet[0] ?? null;
		tracks.options = sheet.map((tr) => ({value: tr.key, label: tr.name}));
		tracks.value = shown?.key ?? null;
		tracks.hidden = !moves.hidden || sheet.length < 2;
		const ids = shown ? shown.branches.flatMap((b) => b.ladders) : book.ladders.map((l) => l.ladder);
		const rows = ids.map((id) => book.ladders.find((l) => l.ladder === id)).filter(Boolean);
		ladders.replaceChildren(...[...rows.filter((row) => !waitsWhole(row)), ...rows.filter(waitsWhole)]
			.map((row) => ladderRow(w, book, row, (ladder) => listCard(ladder))).filter(Boolean));
	});

	/** Whether the search and the filter leave a move. */
	const keeps = (move, facts, query) => {
		const m = w.moves.get(move);
		if (query && !terms.get(move)?.some((term) => term.includes(query))) return false;
		const fact = facts.get(move);
		switch (true) {
			case filter === "all": return true;
			case filter === "favourites": return book.favourites.includes(move);
			case filter === "untrained": return !fact?.trained;
			case filter === "off": return Boolean(fact?.off);
			case filter.startsWith("region:"): return m?.region === filter.slice(7);
			case filter.startsWith("block:"): return m?.block === filter.slice(6);
			default: return true;
		}
	};

	/** A move's tooltip line: its record (a loaded move's with its weight), else how well the player knows it, else Not
	 * trained yet. */
	const tipLine = (move, facts) => {
		const fact = facts.get(move);
		const record = recordWords(w, book, facts, move);
		if (record) return t("kit.record.yours", {record});
		if (fact?.trained) return knownWords(fact, w.words.learnedDays);
		return t("character.muscle.untrained");
	};

	const cell = (move, facts) => {
		const m = w.moves.get(move);
		const fact = facts.get(move);
		const quality = tileQuality(fact);
		const record = recordWords(w, book, facts, move);
		const known = knownWords(fact, w.words.learnedDays);
		const el = tile(w, move, {size: 60, quality, off: Boolean(fact?.off),
			favourite: book.favourites.includes(move), action: true, name: m.name,
			word: quality ? qualityWord(w, quality) : null, step: fact?.step ?? 0, "data-focus-key": `move:${move}`});
		el.addEventListener("click", () => {
			tooltip.hide();
			moveWindow(move, true);
		});
		const show = () => {
			const shownQuality = fact?.quality ?? (fact?.trained ? 1 : null);
			Object.assign(tooltip, {name: m.name,
				quality: shownQuality, qualityWord: shownQuality ? qualityWord(w, shownQuality) : null,
				meta: tipLine(move, facts) ?? ""});
			tooltip.showAt(el);
		};
		el.addEventListener("pointerenter", show);
		el.addEventListener("pointerleave", () => tooltip.leave());
		const lines = [h("span", {class: `qp-type-meta${quality ? "" : " qp-dim"}`}, wordsWhole(m.name))];
		if (quality) lines.push(h("qp-quality-word", {quality, word: qualityWord(w, quality)}));
		// what the tooltip says, for a screen reader after the tile's own words
		const more = record ? t("kit.record.yours", {record}) : known;
		if (more) lines.push(h("span", {class: "qp-unseen", text: more}));
		return h("div", {class: "qp-move-cell"}, el, ...lines);
	};

	const drawMoves = () => keepFocus(moves, () => {
		if (!book.ready) {
			grid.replaceChildren(loading());
			return;
		}
		const facts = factsOf(book);
		const offCount = book.moves.filter((m) => m.off).length;
		if (filter === "off" && !offCount) filter = "all";
		chips.replaceChildren(...filters(w, offCount).map((f) => h("qp-choice-chip", {label: f.label,
			selected: f.id === filter, "data-focus-key": `filter:${f.id}`, "on:click": () => {
				filter = f.id;
				tooltip.hide();
				drawMoves();
				said();
			}})));
		const query = fold(search.value);
		const shown = w.words.families.map((f) => ({ladder: f.ladder, moves: f.moves.filter((m) => keeps(m, facts, query))}))
			.filter((f) => f.moves.length);
		if (!shown.length) {
			const words = empty(query);
			const state = h("qp-empty-state", {glyph: "action_book", heading: words.title, "on:qp-action": () => {
				if (query) {
					search.value = "";
					search.control.dispatchEvent(new Event("input", {bubbles: true}));
				} else {
					filter = "all";
					drawMoves();
				}
			}});
			state.action = words.button;
			grid.replaceChildren(state);
			return;
		}
		grid.replaceChildren(...shown.flatMap((f) => [
			h("qp-section-label", {label: f.ladder ? w.ladders.get(f.ladder)?.name ?? "" : t("ladders.moves.other")}),
			h("div", {class: "qp-move-grid"}, ...f.moves.map((m) => cell(m, facts))),
		]));
	});

	/** The empty grid's heading and its one button by its cause: words typed, Favourites with none, Not trained yet
	 * with none. */
	const empty = (query) => {
		if (query) return {title: t("ladders.search.none"), button: t("ladders.search.clear")};
		if (filter === "favourites") return {title: t("ladders.favourites.none"), button: t("ladders.filter.showall")};
		if (filter === "untrained") return {title: t("ladders.untrained.none"), button: t("ladders.filter.showall")};
		return {title: t("ladders.search.none"), button: t("ladders.filter.showall")};
	};

	/** Once the words and the filter rest, a screen reader hears how many moves are left, or the empty state. */
	const said = () => {
		clearTimeout(settle);
		settle = setTimeout(() => {
			const count = grid.querySelectorAll(".qp-move-cell").length;
			announce(count ? t("ladders.moves.count", {count}) : empty(fold(search.value)).title);
		}, SETTLE_MS);
	};
	view.stops.push(() => clearTimeout(settle));

	search.addEventListener("input", () => {
		tooltip.hide();
		drawMoves();
		said();
	});
	moves.addEventListener("scroll", () => tooltip.hide(), true);
	view.el.addEventListener("scroll", () => tooltip.hide(), true);

	const draw = () => {
		if (!w || !book) return;
		stale = returning !== null && covered();
		if (stale) return;
		drawLadders();
		drawMoves();
	};
	watch(view, "book.words", (words) => {
		w = lookup(words);
		terms = new Map(words.moves.map((m) => [m.move, m.terms.map(fold).filter(Boolean)]));
		draw();
	});
	watch(view, "book", (b) => {
		book = b;
		draw();
	});
	watch(view, "pump", (p) => {
		// a pump on screen keeps only its own return: none for a pump that is no move started here (one the engine
		// refused composed none), the list's or the move window's else
		if (p.pump) {
			const place = p.pump.what === "move" ? p.pump.from?.place : null;
			if (place !== "list" && place !== "move") returning = null;
		}
		if (stale) draw();
	});
	// the cover gone with no return of this page's (`resume` is the page in front's alone): what was held back
	const caughtUp = () => stale && draw();
	document.addEventListener("qp-uncovered", caughtUp);
	view.stops.push(() => document.removeEventListener("qp-uncovered", caughtUp));
	view.primary = () => (moves.hidden && !tracks.hidden ? tracks : find);
	// Moves with its search's keyboard: Cmd/Ctrl+F here, from another root, a page on one or the Menu (the router's
	// `find`)
	view.findMove = () => {
		choose("moves");
		search.focus();
	};
	view.onFind = () => view.findMove();
	// Escape: the Tooltip, else Moves back to the ladders
	view.onKey = (e) => {
		if (tooltip.escape(e)) return true;
		if (e.key !== "Escape" || moves.hidden) return false;
		choose("ladders");
		find.focus();
		return true;
	};
	/** The pump's cover has gone (the router's `uncover`): a move started here comes back where it started, the list's
	 * row or the move's window again. */
	view.resume = () => {
		const from = returning;
		const was = before;
		returning = null;
		before = null;
		if (stale) draw();
		if (from?.place === "move" && from.move != null && w && book?.ready) {
			moveWindow(from.move);
			return null;
		}
		if (from?.place !== "list") return null;
		const row = ladders.querySelector(`[data-focus-key="ladder:${from.ladder}"]`);
		if (was && row) requestAnimationFrame(() => playReturn(row, returnOf(was, climbOf(book, from.ladder))));
		return row;
	};
	// another root or the Menu takes the tooltip with the Book
	const hide = () => tooltip.hide();
	for (const type of ["qp-tab", "qp-menu"]) {
		document.addEventListener(type, hide, true);
		view.stops.push(() => document.removeEventListener(type, hide, true));
	}
	return view;
});
