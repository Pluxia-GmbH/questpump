// Pump home on the computer (docs/design/decisions.md; iOS PumpTab, Android's twin), from the `home` topic
// (helper/crates/questpump-desk/src/home.rs) and the `work` topic: the one next thing a pump can be started from, and
// everything on the page changes with it (`nextOf`): the head (the streak, which opens its page; the place in use or
// work mode, which opens theirs; the Menu), the figure (the first banked move's, else shadow boxing), one headline, one
// row of quiet words for what else can be done, one gold press. In this order: the rest after feeling unwell (no
// press); pumps that could not start; a setup step the player started on this computer, its headline what it mends; the
// game asking the pumps while World of Warcraft runs with QuestPump (no press); a match's offer, its game and its
// minutes; work mode's due pump; the banked moves, each a tile, the headline opening the window of every one with its
// Skip; else the Quick pump, its length or where work mode stands. Over the figure at most one notice, and only where
// something needs the player (`noticeOf`): this computer's status Chip while something needs fixing (the topic's `fix`:
// This computer's state words as the tray says them, the `menu.computer` topic's `state_line`, beside the tray icon's
// colour, `tone`; a save that failed; the firewall between this PC and the paired phone), opening This computer or
// Phones; and while no ask is next the day-2 check-in, the browser's Save your progress, or the one card Rust chose
// that offers the next part (pairing a phone, the addon while the game is here without it). The pumps are DESK-PUMP's
// intents: `pump.quick`, `pump.catchup` and `pump.start {kind, offer}` (an offer's Start: Ready at the offer's size),
// this window's own click, never the card's `outside`; a banked move's Skip is `home.skip`. A reward is carried home
// (slice 72, motion.carry): the page remembers what it last showed while it was in front, and the next time it shows (a
// pump's cover gone, the Menu closed, a tab chosen) the streak's count rolls once from there and the banked moves a
// pump here paid stand once more, first, with their checks and the `paid` event before they go. Never replayed, never
// for a value that fell (no word and no motion about a streak that ended), and at once under Reduce Motion; the memory
// is the page's own and goes with the window.

import {call, get, intent} from "../../lib/bridge.js";
import {roll, settle} from "../../lib/carry.js";
import {t} from "../../lib/copy.js";
import {keepFocus} from "../../lib/focus.js";
import {time} from "../../lib/format.js";
import {isFront, openMenu, push, register} from "../../lib/router.js";
import {number} from "../../lib/saga.js";
import {feedback} from "../../lib/sound.js";
import {h} from "../../kit/element.js";
import {addonLine} from "../menu/computer.js";
import {reportButton} from "../menu/menu.js";
import {pairWindow} from "../menu/phones.js";
import {page, watch, words} from "../page.js";
import {openPlaces} from "../places/places.js";
import {placeName, placeShown} from "../places/words.js";
import {lookup} from "../book/common.js";
import {workDue, workLine, workRefused} from "../work/words.js";
import {checkinCard} from "./checkin.js";

/** The standing figure on the root: shadow boxing, its loop at the calm pace (still on the rest after feeling unwell,
 * as the phones' PumpTab, and on its key pose under Reduce Motion: the figure element's own rule). */
const STANDING = "shadow_boxing";
/** The figure's least and most heights. */
const STAGE_LEAST = 88;
const STAGE_MOST = 640;

/** The banked moves' tiles under the headline; more are a count after them. */
const TILES = 5;

/** The status Chip for what needs fixing (`home.fix`, Rust's `Fix`): its words, its dot and the Menu page it opens;
 * none while all is well. This computer's state takes the tray's words and the tray icon's colour at the same moment
 * (the `menu.computer` topic's `state_line` and `tone`, helper/src-tauri/src/desk/tray.rs `Tone`, named as the Chip
 * names its dots); a save that failed and the firewall take the stop's red dot. */
function chip(fix, computer) {
	switch (fix) {
		case "computer":
			return computer && {label: computer.state_line, dot: computer.tone, to: "desk.menu.computer"};
		case "save":
			return {label: t("desk.home.fix.save"), dot: "stopped", to: "desk.menu.computer"};
		case "firewall":
			return {label: t("desk.home.fix.firewall"), dot: "stopped", to: "desk.menu.phones"};
		default:
			return null;
	}
}

/** A card that offers the next part with its heading (its question), its way there and Not now, which puts it away
 * for a week (`home.later`): the card, its heading and its way there. */
function laterCard(card, title, label, go) {
	const later = h("qp-quiet-button", {label: t("desk.home.later"),
		"on:click": () => intent("home.later", {card}).catch(console.error)});
	const head = h("h2", {class: "qp-type-body-strong", text: title});
	const way = h("qp-secondary-button", {label, "on:click": go});
	return {el: h("qp-card", {class: "qp-home-notice", raised: true}, head, way, later), head, way};
}

/** A banked move's tile key: the move it rides as (`shown`), none before the Book's words came. */
function bankedKey(w, m) {
	return w?.moves.get(m.shown)?.key ?? null;
}

/** A move in the banked window: its tile, its name, and with `skip` the game's Skip beside it (one click, no confirm;
 * David, 2026-10-04: "the skip should be per unfinished move without a confirm"), which `home.skip` writes. */
function bankedMove(w, m, skip) {
	const lead = h("span", {class: "qp-banked-name"}, h("qp-move-tile", {size: 44, move: bankedKey(w, m),
		"aria-hidden": "true"}), h("span", {class: "qp-type-body-strong", text: m.name}));
	if (!skip) return h("div", {class: "qp-waiting-move"}, lead);
	return h("div", {class: "qp-waiting-move"}, lead, h("qp-quiet-button", {label: t("pump.unfinished.skip"),
		spoken: t("pump.unfinished.skip.named", {move: m.name}), hint: t("pump.unfinished.skip.hint"),
		"on:click": () => intent("home.skip", {move: m.move, ...(m.ts == null ? {} : {ts: m.ts})}).catch(console.error)}));
}

/** Every banked move in a Window from the bottom (2026-11-03, Rapha: the Skip left Pump home's card), each with its
 * Skip while no game client holds them, and Catch up while one can be paid here; it closes once none is left. */
function bankedWindow() {
	const box = h("qp-window", {placement: "bottom"});
	const list = h("div", {class: "qp-waiting-moves"});
	const rested = words(t("pump.unfinished.held"), "body");
	box.content.append(list, rested);
	let shown = false;
	let drawn = "";
	box.addEventListener("qp-closed", () => {
		shown = false;
	});
	box.addEventListener("qp-primary", () => {
		box.close();
		intent("pump.catchup").catch(console.error);
	});
	const win = {
		/** Draws it on `home`'s banked moves (`w` the Book's words for the tiles); closes it once none is left or
		 * felt unwell rests the pumps. */
		draw(home, w) {
			const wait = home.waiting;
			if (!wait?.moves.length || home.locked_until != null) {
				if (shown) box.close();
				return;
			}
			box.heading = t("pump.waiting.title", {count: wait.moves.length});
			box.primary = catchUp(home) ? t("pump.waiting.catchup") : null;
			rested.hidden = !wait.rested;
			// made again only when the moves, their Skip or the tiles' words changed, so a focused Skip stays put
			const listed = JSON.stringify([wait.moves, wait.skip, Boolean(w)]);
			if (listed === drawn) return;
			drawn = listed;
			keepFocus(list, () => list.replaceChildren(...wait.moves.map((m) => bankedMove(w, m, wait.skip))));
		},
		open(home, w) {
			shown = true;
			drawn = "";
			win.draw(home, w);
			if (shown) box.open();
		},
		get shown() {
			return shown;
		},
	};
	return win;
}

/** A catch-up starts here: moves wait, no game client holds them (their Skip shows) and one no pain flag rests. */
function catchUp(home) {
	return Boolean(home.waiting?.skip && !home.waiting.rested);
}

/** The one next thing Pump home offers, by its kind, on the `home` topic, work mode (`work`) and the paid moves still
 * leaving (`paid`). */
function nextOf(home, work, paid) {
	const step = home.primary?.kind;
	if (home.locked_until != null) return "rest";
	if (home.engine === "failed" && !home.pump) return "failed";
	if (step === "grant" || step === "firewall") return "step";
	if (home.offer) return "offer";
	if (!home.game && workDue(work)) return "work";
	if (home.waiting?.moves.length || paid.length) return "banked";
	return home.game ? "game" : "quick";
}

/** A quiet word in the row over the press. */
function word(label, go, disabled = false) {
	return h("qp-quiet-button", {label, disabled, "data-focus-key": `word:${label}`, "on:click": go});
}

const quickPump = () => intent("pump.quick").catch(console.error);
const catchUpNow = () => intent("pump.catchup").catch(console.error);

register("pump", () => {
	const view = page({heading: t("bar.pump"), root: true});
	view.el.classList.add("qp-home", "qp-footed");
	const streak = h("qp-head-button", {glyph: "mark_flame", number: true, hint: t("pump.streak.open"), hidden: true,
		"on:click": () => push("desk.streak")});
	view.bar.lead = streak;
	// the place in use, opening the places window (Work mode's while it runs, opening its page)
	const placeButton = h("qp-head-button", {glyph: "place_home", menu: true,
		"on:click": () => (placeShown(get("places"))?.work ? openMenu("desk.menu.work") : openPlaces())});
	view.bar.action = placeButton;

	let home = null; // the `home` shown
	let work = null;
	let w = null; // the Book's words, for the tiles
	let computer = null;
	let play = null; // the browser's `play` topic
	let paid = []; // the moves a pump here paid, while they leave
	let quick = null; // the Quick pump's length in minutes

	// the one notice over the figure
	let chipTo = "desk.menu.computer";
	let chipParams;
	const status = h("qp-chip", {button: true, "on:click": () => openMenu(chipTo, chipParams)});
	const checkin = checkinCard();
	const pair = laterCard("pair", t("desk.home.pair.title"), t("desk.menu.phones.pair"), pairWindow);
	const addon = laterCard("addon", t("desk.addon.missing"), t("desk.addon.add"),
		() => call("addon_install").catch(console.error));
	const save = h("qp-card", {class: "qp-home-notice", raised: true},
		h("h2", {class: "qp-type-body-strong", text: t("menu.sync.save.title")}),
		h("qp-secondary-button", {label: t("menu.sync.save.action"),
			"on:click": () => openMenu("desk.menu.email", {save: true})}),
		h("qp-quiet-button", {label: t("menu.sync.notnow"),
			"on:click": () => intent("play.later").catch(console.error)}));
	const notices = [status, checkin.el, save, pair.el, addon.el];

	const figure = h("qp-figure-stage", {move: STANDING, calm: true, stands: true, "data-hero": ""});
	const headline = h("div", {class: "qp-home-next"});
	view.body.append(h("qp-hero-column", {least: STAGE_LEAST, most: STAGE_MOST}, ...notices, figure, headline));

	const row = h("div", {class: "qp-words-row"});
	const press = h("div", {class: "qp-home-press"});
	view.el.append(h("div", {class: "qp-page-foot"}, row, press));
	const report = reportButton();
	view.stops.push(report.stop);

	const banked = bankedWindow();
	const openBanked = () => banked.open(home, w);

	/** What needs fixing, as its chip's words: on this computer, else the browser's progress not saved. */
	const fixing = () => chip(home.fix, computer) || (play?.unsaved
		? {label: t("play.unsaved"), dot: "reaching", to: "desk.menu.email", params: {save: true}} : null);

	/** The one notice for `next`: what needs fixing, unless the headline says it, or the browser's Save card while it is
	 * offered, which asks for what the progress chip only says; else, while no ask is next, the check-in or the card
	 * Rust chose; none for most players on most days. */
	const noticeOf = (next) => {
		const idle = next === "quick" || next === "banked";
		const offered = idle && play?.offer === "home";
		const fix = next === "step" || (offered && !home.fix) ? null : fixing();
		if (fix) {
			status.label = fix.label;
			status.state = fix.dot;
			chipTo = fix.to;
			chipParams = fix.params;
			return status;
		}
		if (!idle) return null;
		if (home.checkin && !home.pump) return checkin.el;
		if (offered) return save;
		if (home.card?.kind === "pair") return pair.el;
		if (home.card?.kind === "addon") return addon.el;
		return null;
	};

	const title = (text) => h("h2", {class: "qp-type-display", text});
	const line = (text) => (text ? words(text, "body") : null);

	/** The banked moves' tiles, those just paid first with their checks. */
	const tiles = () => {
		const moves = home.waiting?.moves ?? [];
		const tile = (m, done) => h("qp-move-tile", {size: 44, move: bankedKey(w, m), topped: done,
			class: done ? "qp-paid" : null});
		const shown = [...paid.map((m) => tile(m, true)), ...moves.map((m) => tile(m, false))];
		const more = shown.length - TILES;
		return h("span", {class: "qp-home-tiles", "aria-hidden": "true"}, ...shown.slice(0, TILES),
			more > 0 ? h("span", {class: "qp-type-num-row", text: `+${number(more)}`}) : null);
	};

	/** The headline of `next`, and what belongs to it: the banked moves' tiles, a rest's reason, what holds a move
	 * back. */
	const headlineOf = (next) => {
		const wait = home.waiting;
		switch (next) {
			case "rest":
				return [title(t("pump.rest.title")), line(t("pump.rest.line", {time: time(home.locked_until)}))];
			case "failed":
				return [h("h2", {class: "qp-type-heading", text: t("desk.home.failed")})];
			case "step":
				return [title(fixing()?.label ?? t("pump.quick"))];
			case "offer":
				return [title(t("pump.matches.played", {game: home.offer.name, minutes: home.offer.minutes}))];
			case "work":
				return [title(t("work.due")), line(workRefused(work))];
			case "banked": {
				if (!wait?.moves.length) return [tiles()];
				const count = t("pump.waiting.title", {count: wait.moves.length});
				return [
					h("h2", {}, h("button", {type: "button", class: "qp-home-banked", "data-focus-key": "banked",
						"aria-label": count, "aria-description": wait.moves.map((m) => m.name).join(", "),
						"on:click": openBanked},
					h("span", {class: "qp-type-display"}, count, h("i", {class: "qp-chevron", "aria-hidden": "true"})),
					tiles())),
					line(home.game ? t("pump.waiting.game") : wait.rested ? t("pump.unfinished.held") : null),
					line(wait.held ? t("pump.waiting.held", {count: wait.held}) : null),
					line(workRefused(work)),
				];
			}
			case "game":
				return [title(t("games.now.playing", {game: t("menu.yours.game")})),
					line(home.held ? t("pump.held", {count: home.held}) : null)];
			default:
				return [title(workLine(work) ?? (quick ? t("pump.length.minutes", {minutes: quick}) : t("pump.quick"))),
					line(home.held ? t("pump.held", {count: home.held}) : null), line(workRefused(work))];
		}
	};

	/** What else can be done: the Quick pump by its length while something else is next, or the catch-up while the
	 * Quick pump is; Not now or Later on an ask; work mode's start (while the Work mode page shows it) or stop. */
	const wordsOf = (next) => {
		const busy = home.engine === "busy";
		const quickWord = () => word(quick ? t("pump.quick.minutes", {minutes: quick}) : t("pump.quick"), quickPump, busy);
		const catchWord = () => (catchUp(home) ? word(t("pump.waiting.catchup"), catchUpNow, busy) : null);
		const stop = () => (work?.on ? word(t("work.stop.mode"), () => intent("work.stop").catch(console.error)) : null);
		const mode = () => stop() ?? (work?.button
			? word(t("work.start.mode"), () => intent("work.start").catch(console.error)) : null);
		switch (next) {
			case "rest":
			case "game":
				return [stop()];
			case "failed":
				return [report.el, stop()];
			case "step":
				return home.game ? [stop()] : [quickWord(), catchWord(), mode()];
			case "offer":
				return [word(t("offers.later"), () => intent("home.offer", {offer: home.offer.id}).catch(console.error)),
					quickWord()];
			case "work":
				return [word(t("work.later"), () => intent("work.later", {ask: work.ask}).catch(console.error)), quickWord(),
					stop()];
			case "banked":
				if (home.game) return [stop()];
				return [home.primary?.kind === "catchup" ? quickWord() : catchWord(), mode()];
			default:
				return [mode()];
		}
	};

	/** The one press of `next`, none while no pump starts here; busy while the engine folds the rows. */
	const pressOf = (next) => {
		const p = home.primary;
		const busy = home.engine === "busy" ? "busy" : "normal";
		const button = (label, go, state = busy) => h("qp-primary-button", {label, state, "data-focus-key": "press",
			"on:click": go});
		if (next === "work") {
			return button(t("work.pumpnow"), () => intent("work.now", {ask: work.ask}).catch(console.error));
		}
		switch (p?.kind) {
			case "grant":
				return button(t(p.asked ? "desk.menu.computer.screen.settings" : "desk.menu.computer.screen.allow"),
					() => call("allow_screen").catch(console.error), "normal");
			case "firewall":
				return button(t("desk.menu.phones.firewall.allow"), () => call("allow_network").catch(console.error),
					"normal");
			case "offer":
				return button(t("games.pump", {game: home.offer.name}),
					() => intent("pump.start", {kind: home.offer.kind, offer: home.offer.id}).catch(console.error));
			case "catchup":
				return button(t("pump.waiting.catchup"), catchUpNow, busy === "normal" && !p.payable ? "disabled" : busy);
			case "quick":
				return button(t("pump.quick"), quickPump);
			default:
				return null;
		}
	};

	let drawn = "";
	const draw = () => {
		if (!home) return;
		const next = nextOf(home, work, paid);
		const notice = noticeOf(next);
		const locked = next === "rest";
		const first = home.waiting?.moves[0] ?? paid[0];
		const move = (next === "banked" && first && bankedKey(w, first)) || STANDING;
		// made again only when what it says changed, so a hover, a press or the focus stays
		const said = JSON.stringify([next, home.locked_until, home.primary, home.game, home.engine, home.offer,
			home.waiting, home.held, paid, work, quick, Boolean(w), next === "step" ? fixing() : null]);
		keepFocus(view.el, () => {
			for (const el of notices) el.hidden = el !== notice;
			if (said === drawn) return;
			drawn = said;
			headline.replaceChildren(...headlineOf(next).filter(Boolean));
			row.replaceChildren(...wordsOf(next).filter(Boolean));
			press.replaceChildren(...[pressOf(next)].filter(Boolean));
		});
		figure.move = move;
		figure.toggleAttribute("still", locked);
		if (banked.shown) banked.draw(home, w);
	};
	// a paid move's tile has left: the list goes on without the paid ones
	headline.addEventListener("animationend", (e) => {
		if (!e.target.classList.contains("qp-paid") || !paid.length) return;
		paid = [];
		draw();
	});

	// what Pump home showed while it was last in front, from which a reward is carried home (the page's own memory)
	let seen = null;
	// the `home` it last drew in front and the latest: while the page is not in front (a pump's cover over it, whose
	// floating Result leaves it showing) what a pump carries home, the streak and the banked moves, stays as it last
	// showed, so each moves once as the page is in front again and never before
	let fronted = null;
	let latest = null;
	let paidShown = null;
	const shownOf = (value) => (fronted && !isFront(view)
		? {...value, streak: fronted.streak, waiting: fronted.waiting} : value);
	const drawStreak = () => {
		const {days, today, week, today_index: at} = home.streak;
		streak.hidden = days <= 0;
		streak.lit = today;
		streak.label = number(days);
		const resting = home.locked_until != null && !today;
		streak.spoken = `${t("character.streak", {days})}, ${resting ? t("pump.home.streak.resting")
			: week[at] === "done" || today ? t("pump.home.streak.today.done") : t("pump.home.streak.today.open")}`;
	};
	const drawHome = (value) => {
		if (!fronted || isFront(view)) fronted = value;
		home = value;
		drawStreak();
		checkin.draw(home.pump ? null : home.checkin, home.engine !== "ready");
		checkin.failed(home.pump ? null : home.pain_failed);
		draw();
	};
	const carry = () => {
		if (!latest) return;
		const now = latest.streak.days;
		const was = seen;
		seen = now;
		const p = latest.paid;
		if (isFront(view) && p.moves.length && p.seq !== paidShown) {
			paidShown = p.seq;
			intent("home.paid", {seq: p.seq}).catch(console.error);
			paid = p.moves;
			draw();
			feedback("paid");
		}
		if (was !== null && now > was && now > 0) roll(streak.words, was, now, "carry");
	};
	// in front again (a pump's cover gone, the Menu closed, the tab chosen): what changed meanwhile moves once
	view.onShown = () => {
		if (latest) drawHome(latest);
		carry();
	};
	// a count still on its way as Pump home leaves the front (another tab, a new pump's cover) stands at its end
	view.onLeft = () => settle(streak.words);

	watch(view, "menu.computer", (value) => {
		computer = value;
		// the addon's card says where adding QuestPump to the game stands, busy while it is added
		const at = value.addon.line;
		addon.head.textContent = at.state === "adding" || at.state === "add_failed" ? addonLine(at)
			: t("desk.addon.missing");
		addon.way.busy = at.state === "adding";
		draw();
	});
	watch(view, "book.words", (value) => {
		w = lookup(value);
		draw();
	});
	watch(view, "play", (value) => {
		play = value;
		draw();
	});
	watch(view, "work", (value) => {
		work = value;
		draw();
	});
	watch(view, "expedition", (value) => {
		quick = value.length;
		draw();
	});
	watch(view, "home", (value) => {
		latest = value;
		drawHome(shownOf(value));
		// the first values are what the page starts from; later ones move only while it is in front
		if (seen === null || isFront(view)) carry();
	});
	watch(view, "places", (value) => {
		const shown = placeShown(value);
		placeButton.glyph = value.glyphs.includes(shown?.glyph) ? shown.glyph : "place_home";
		placeButton.label = placeName(shown);
		placeButton.spoken = t("places.button", {place: placeName(shown)});
	});
	view.primary = () => press.querySelector("qp-primary-button") ?? (status.hidden ? null : status);
	return view;
});
