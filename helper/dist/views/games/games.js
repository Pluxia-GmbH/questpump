// The Games tab (docs/plan.md slices 56 and 57; docs/ui.md, "The Games tab"), the desktop app's fifth root, the one
// place for the games on this computer and the offers after a match, in one column from the `games` topic: Now, while
// there is something to do: a match's offer standing that nothing holds (the game's icon, Pump for <game> by the name
// the offer carries, as the tray and Pump home name it, and Start, the view's primary, this window's own click for that
// offer, with no Later) or the pause in words with Resume offers; then the games, each once, a grid of GameTiles with
// the moves done with each (the `home` topic's `recent`, questpump-desk/src/recent.rs) under Moves this week or Moves
// all time, as the label's This week | All time says (`home.span`, kept on this computer): every game running first,
// then the most moves, a game turned off dimmed with Off, World of Warcraft with them once it was played here, a click
// opening a game's window (This computer for World of Warcraft), last the Add a game tile (until 2026-12-22 a row of
// the games played lately stood over Your games, which named the same games again); with no game found, added or played
// the EmptyState No games yet with Add a game in the grid's place; After a match: Moves per match (the body's
// match_pace, shared with Your setup and the phones, `games.pace`), Open the pump after each match
// (`games.open_on_close`), Pause offers (its state as the value, opening its window) and Send a test offer
// (`games.test`; why it waits while it is held); a last card: Notice games I play (`games.notice`), More games while
// one is listed and Hidden while a found game is put away (its count), each opening its window; and Riot's legal line
// while a Riot game is listed. Each time the tab comes to the front, and while it is in front as its dot comes, it says
// so (`games.seen`: the bar's dot goes). A switch asks Rust and shows the answer the topic brings. Rows and tiles stand
// from one change to the next and the tab draws again keeping the focus (`keepFocus`), so the keyboard's place holds
// while a line changes or the tiles' order does; a tile gone gives it to the one after it, else the one before, else
// Add a game.

import {intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {keepFocus} from "../../lib/focus.js";
import {LOCALE} from "../../lib/format.js";
import {isFront, openMenu, register} from "../../lib/router.js";
import {h} from "../../kit/element.js";
import {gameIcon} from "../../kit/qp-game-tile.js";
import {page, watch, words} from "../page.js";
import {gameName, gameWindow, hiddenWindow, moreWindow, pauseLine, pauseWindow, pickerWindow, place, portWindow,
	statusLine} from "./windows.js";

/** Moves per match's paces, each with its words. */
const PACES = [
	{value: "light", key: "games.pace.light"},
	{value: "balanced", key: "games.pace.balanced"},
	{value: "extreme", key: "games.pace.extreme"},
];

/** What the games' moves count in each span (`home.span`): the label over the grid, what a screen reader hears after a
 * game's name, and the count its tile shows. */
const SPANS = {
	week: {label: "games.recent", count: "games.recent.count", of: (game) => game.moves},
	all: {label: "games.recent.all", count: "games.recent.count.all", of: (game) => game.all},
};

/** Moves per match: its Segmented with the pace chosen (Balanced while no device chose one), which the Games tab and
 * Your setup set at the end of its Row; a choice asks Rust (`games.pace`) and shows the answer the `games` topic brings
 * to `draw`. */
export function paceControl() {
	const control = h("qp-segmented", {small: true, label: t("games.pace"), value: "balanced"});
	control.options = PACES.map((p) => ({value: p.value, label: t(p.key)}));
	control.addEventListener("qp-change", (e) => intent("games.pace", {pace: e.detail}).catch(console.error));
	return {
		control,
		draw(topic) {
			control.value = (PACES.find((p) => p.value === topic.pace) ?? PACES[1]).value;
		},
	};
}

/** The grid's head: Moves this week or Moves all time over the games, with This week | All time at its right; `span`
 * the one chosen, `changed` what a choice draws again at once (Rust keeps it, `home.span`). */
function spanHead(changed) {
	const label = h("qp-section-label");
	const choose = h("qp-segmented", {small: true, label: t("games.recent.span"), "on:qp-change": (e) => {
		head.span = e.detail;
		changed();
		intent("home.span", {span: e.detail}).catch(console.error);
	}});
	choose.options = [{value: "week", label: t("games.recent.span.week")},
		{value: "all", label: t("games.recent.span.all")}];
	const head = {
		el: h("div", {class: "qp-games-head"}, label, choose),
		get span() {
			return choose.value ?? "week";
		},
		set span(value) {
			choose.value = value;
			label.label = t(SPANS[value].label);
		},
	};
	head.span = "week";
	return head;
}

/** A tile's state for its GameTile: running, on, or off. */
function tileState(tile) {
	if (tile.running) return "playing";
	return tile.on ? "on" : "off";
}

/** Now, while a match's offer stands or the offers are paused (what runs and what is watched its tile says): its words,
 * the offer's game's icon beside them, and its way under them: Start while the offer stands, this window's own click
 * for it as Pump home's Start is, never the card's `outside` (DESK-PUMP's `pump.start {kind, offer}`, the pump at Ready
 * at the size the match gave, every game's offer alike since 2026-10-28; no Later, which would leave the offer standing
 * here, on Pump home and in the tray), or Resume offers. The way stands in the card only in its state, so one the state
 * takes away leaves the page at once (a hidden one would keep the focus until the next rendering update) and the tab's
 * redraw gives its focus to the control now in its place (`keepFocus`). */
function nowCard() {
	const icon = h("span", {class: "qp-games-now-icon"});
	const head = h("h2", {class: "qp-type-heading"});
	let offer = null; // the offer the card shows: {id, name, kind}
	const start = h("qp-primary-button", {label: t("pump.questdone.start"), "data-focus-key": "now:start",
		"on:click": () => intent("pump.start", {kind: offer.kind, offer: offer.id}).catch(console.error)});
	const resume = h("qp-secondary-button", {label: t("games.resume"), "data-focus-key": "now:resume",
		"on:click": () => intent("games.pause", {kind: "none"}).catch(console.error)});
	const ways = h("div", {class: "qp-games-now-ways"});
	const el = h("div", {class: "qp-games-now"}, h("div", {class: "qp-games-now-head"}, icon, head), ways);
	let drawnIcon = null;
	return {
		el,
		/** The view's primary: Start while the offer stands, else none. */
		primary: () => (offer ? start : null),
		/** Draws the topic's `now` (and its pause's words while paused); hidden with nothing to do. */
		draw({now, pause}) {
			const paused = now.state === "paused";
			offer = now.state === "ready" ? now.offer : null;
			const way = offer ? start : paused ? resume : null;
			// put there only when it changed, so one that stays keeps its focus
			if (way !== (ways.firstChild ?? null)) ways.replaceChildren(...[way].filter(Boolean));
			el.hidden = !way;
			icon.hidden = !offer || !now.game;
			if (!icon.hidden && drawnIcon !== `${now.game.icon ?? ""}\n${gameName(now.game)}`) {
				drawnIcon = `${now.game.icon ?? ""}\n${gameName(now.game)}`;
				icon.replaceChildren(gameIcon(now.game.icon, gameName(now.game)));
			}
			if (offer) head.textContent = t("games.pump", {game: offer.name});
			else if (paused) head.textContent = pauseLine(pause);
		},
	};
}

register("games", () => {
	const view = page({heading: t("bar.games"), root: true});
	view.el.classList.add("qp-games");
	const tiles = new Map(); // a game's key -> its GameTile
	const grid = h("div", {class: "qp-game-grid"});
	const add = h("qp-game-tile", {add: true, name: t("games.pick"), "on:qp-open": () => picker.open()});
	/** The tile the focus goes to once the tile of `key` is gone (Not a game, Remove): the one after it, else the one
	 * before, else Add a game. */
	const nearTile = (key) => {
		const shown = [...grid.children];
		const at = shown.indexOf(tiles.get(key));
		if (at < 0) return add;
		return (shown[at + 1] !== add && shown[at + 1]) || shown[at - 1] || add;
	};
	const port = portWindow();
	const game = gameWindow(port, nearTile);
	const more = moreWindow((key) => tiles.get(key));
	const picker = pickerWindow(more);
	const hidden = hiddenWindow((key) => tiles.get(key));
	const pause = pauseWindow();
	const windows = [game, port, picker, more, hidden, pause];

	const now = nowCard();
	const head = spanHead(() => redraw());
	const empty = h("qp-empty-state", {glyph: "action_games", heading: t("games.none"), action: t("games.pick"),
		"on:qp-action": () => picker.open()});

	const pace = paceControl();
	const paceRow = h("qp-row", {heading: t("games.pace"), glyph: "link_game", trailing: "shown"});
	paceRow.extra = pace.control;
	const open = h("qp-row", {heading: t("desk.offers.open"), glyph: "action_pump", trailing: "toggle",
		"on:qp-change": (e) => intent("games.open_on_close", {on: e.detail}).catch(console.error)});
	const pauseRow = h("qp-row", {heading: t("games.pause"), glyph: "mark_pause", trailing: "value",
		"on:click": () => pause.open()});
	const test = h("qp-row", {heading: t("games.test"), glyph: "mark_arrow", trailing: "action",
		"on:click": () => intent("games.test").catch(console.error)});

	const notice = h("qp-row", {heading: t("games.notice"), glyph: "action_games", trailing: "toggle",
		"on:qp-change": (e) => intent("games.notice", {on: e.detail}).catch(console.error)});
	const moreRow = h("qp-row", {heading: t("games.more"), glyph: "mark_list", trailing: "nav", hidden: true,
		"on:click": () => more.open()});
	const hiddenRow = h("qp-row", {heading: t("games.hidden"), glyph: "mark_dash", trailing: "value", hidden: true,
		"on:click": () => hidden.open()});
	const riot = words(t("about.riot"), "meta");
	riot.hidden = true;

	view.body.append(now.el, head.el, empty, grid,
		h("qp-section-label", {label: t("games.after")}),
		h("qp-card", {rows: true}, paceRow, open, pauseRow, test),
		h("qp-card", {rows: true, class: "qp-menu-apart"}, notice, moreRow, hiddenRow),
		riot, ...windows.map((w) => w.el));

	// what the grid draws from: the `games` topic, the `home` topic's moves of each game, and what World of Warcraft
	// needs here, This computer's state in words while Pump home's Chip names it (`fix`)
	let topic = null;
	let played = null;
	let fix = null;
	let line = null;

	/** The GameTile of the game `key`, made once and kept while it is listed; `open` what a click on it does. */
	const tileOf = (key, open, props) => {
		let el = tiles.get(key);
		if (!el) {
			el = h("qp-game-tile", {"data-focus-key": `game:${key}`, "on:qp-open": open});
			tiles.set(key, el);
		}
		return Object.assign(el, props);
	};

	/** The games in their order with their moves, each once: the topic's games as `recent.rs` counted and ordered them,
	 * World of Warcraft among them, then one found since that count. */
	const listed = () => {
		const {count, of} = SPANS[head.span];
		const moves = (row) => {
			const n = row ? of(row) : 0;
			return {count: n, counted: t(count, {count: n})};
		};
		const byKey = new Map(topic.tiles.map((tile) => [tile.key, tile]));
		const known = (played?.games ?? []).filter((row) => row.wow || byKey.has(row.key));
		const counted = new Set(known.map((row) => row.key));
		const tile = (own, row) => tileOf(own.key, () => game.open(own.key),
			{name: gameName(own), icon: own.icon, state: tileState(own), owed: statusLine(own), ...moves(row)});
		return [...known.map((row) => (row.wow
			? tileOf(row.key, () => openMenu("desk.menu.computer"), {name: t("menu.yours.game"), icon: row.icon,
				state: row.playing ? "playing" : "on", owed: fix === "computer" ? line : null, ...moves(row)})
			: tile(byKey.get(row.key), row))),
		...topic.tiles.filter((own) => !counted.has(own.key)).map((own) => tile(own, null))];
	};

	/** Draws the tab from the topics. */
	const draw = () => {
		const value = topic;
		now.draw(value);
		const shown = listed();
		for (const [key, el] of tiles) if (!shown.includes(el)) tiles.delete(key);
		place(grid, [...shown, add]);
		// with no game at all the EmptyState's Add a game stands for the grid
		empty.hidden = shown.length > 0 || value.now.state !== "none";
		head.el.hidden = grid.hidden = !empty.hidden;
		pace.draw(value);
		open.checked = value.open_on_close;
		pauseRow.value = pauseLine(value.pause);
		test.disabled = value.held;
		test.meta = value.held ? t("games.test.held") : null;
		notice.checked = value.notice;
		moreRow.hidden = !value.more.length;
		hiddenRow.hidden = !value.hidden.length;
		hiddenRow.value = value.hidden.length ? new Intl.NumberFormat(LOCALE).format(value.hidden.length) : "";
		riot.hidden = !value.riot;
		for (const w of windows) w.draw?.(value);
	};
	/** Draws the tab again, a tile moved or gone keeping the focus: the same tile, else the one now in its place, else
	 * Add a game. */
	const redraw = () => {
		if (topic) keepFocus(view.el, draw, (key, near) => near() ?? add);
	};
	watch(view, "home", (home) => {
		played = home.recent;
		head.span = played.span;
		fix = home.fix ?? null;
		redraw();
	});
	watch(view, "menu.computer", (computer) => {
		line = computer.state_line;
		redraw();
	});
	watch(view, "games", (value) => {
		topic = value;
		redraw();
		// a game found while the tab is in front is seen at once (the bar's dot goes)
		if (value.dot && isFront(view)) intent("games.seen").catch(console.error);
	});
	// the tab in front: what is new on it has been seen (the bar's dot goes)
	view.onShown = () => intent("games.seen").catch(console.error);
	// a match's offer standing: its Start is the tab's one primary; with no game yet, Add a game
	view.primary = () => now.primary() ?? (empty.hidden ? null : empty.querySelector("qp-primary-button"));
	return view;
});
