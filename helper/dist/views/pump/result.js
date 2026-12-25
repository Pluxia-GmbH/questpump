// The pump's end on the computer (docs/design/principles.md, "What each page is for": one big thing, the rest as rows;
// the phones' ResultView). A pump that won something, and one that ended short, is a page of its own in the pump's own
// places: the figure on the line, now full, what it won in the name's and the number's place, its XP on the level's
// line (on the stats' row where no level shows), the rest as rows and one gold Done, and it waits for the player. A
// pump that is simply done floats over the page it came from and leaves by itself. One reveal plays on the instants
// Rust gave (`pump.reveal`); a click lands it, and under Reduce Motion it lands at once. The Legendary moment stands
// over it, one orange or gold step a Continue.

import {beatValue, fromFriend, ownSet, sendTurn, friendNumber} from "../../lib/beat.js";
import {get, intent} from "../../lib/bridge.js";
import {pop} from "../../lib/carry.js";
import {t} from "../../lib/copy.js";
import {fanfareSpoken, fanfareWords} from "../../lib/fanfare.js";
import {announce} from "../../lib/focus.js";
import {LOCALE, time} from "../../lib/format.js";
import {guard} from "../../lib/keys.js";
import {openMenu, tabOf} from "../../lib/router.js";
import {openShare, streakCard} from "../../lib/share.js";
import {animationMs, h, once, qualityName, token} from "../../kit/element.js";
import {saysDone} from "../page.js";
import {button, heard} from "./axis.js";
import {timedEnd} from "./expedition.js";
import {continueWords, reward} from "./words.js";

const NUMBER = new Intl.NumberFormat(LOCALE);
const XP = "XP"; // copy-lint: not shown (a unit)

/** The figures of a Result that shows no reaction: at rest at its last pose, and calm (an end cut short). */
const AT_REST = "react_done"; // copy-lint: not shown (a figure's name)
const CALM = "shadow_boxing"; // copy-lint: not shown (a figure's name)

// What it says first -------------------------------------------------------------------------------------------------

/** The unlock card of a Result's row `row`, a step opened. */
function unlockCard(row) {
	const u = row.reward;
	const character = get("book")?.character;
	return {kind: "unlock", key: row.move?.key, name: row.move?.name ?? u.ladder, title: t("ladders.card.unlocked"),
		meta: character ? t("ladders.card.footer", {character, ladder: u.ladder}) : u.ladder,
		quality: u.quality, qualityWord: u.word, step: u.step};
}

/** What the page says first (ResultStage.swift ResultHead): its `title` in the name's place; under it the `number` won,
 * its `from` standing there until the reveal lands it, or the `name` of what was won where that is no number (a step's
 * move, a title); the `caption` it is measured against, a step's `quality`, and the `notes` of what comes of it. `lit`:
 * won, so gold once it lands, with the `gain` or where the bar `turn`s; `row` the row that says the same, left out of
 * the list; `share` its card.
 *
 * What the pump of `r` won, the biggest first: the count that answers a friend's link in a pump it opened, a level or a
 * rank, a streak milestone, a step whose colour is new to its ladder, a record, another step, a title; else what every
 * pump has, its XP or its moves. */
function headOf(pump, r) {
	const answered = answerHead(pump, r);
	if (answered) return answered;
	const {turn, rows} = r;
	const step = (i) => {
		const u = rows[i].reward;
		if (u.kind !== "unlock" || u.rekindled || u.way === "opened") return null;
		return {title: t("pump.done.step"), name: rows[i].move?.name ?? u.ladder, quality: u,
			caption: t("kit.reward.step", {ladder: u.ladder, step: u.step}), lit: true, row: i,
			share: () => unlockCard(rows[i])};
	};
	if (turn?.kind === "streak") {
		return {title: t("pump.home.streak.label"), number: NUMBER.format(turn.number), lit: true, lands: "turn",
			share: () => streakCard(turn.number, true)};
	}
	if (turn) {
		const paragon = turn.kind === "paragon";
		return {title: t("pump.done.levelup"), number: NUMBER.format(turn.number), lit: true, lands: "turn",
			from: paragon || !r.bar?.from ? null : NUMBER.format(r.bar.from.level),
			caption: paragon ? t("kit.fanfare.paragon", {rank: turn.number}) : null};
	}
	const coloured = rows.findIndex((row) => row.reward.colour);
	const first = coloured < 0 ? null : step(coloured);
	if (first) return first;
	for (const [i, row] of rows.entries()) {
		if (row.reward.kind !== "moved" || !row.reward.tag) continue;
		const m = reward(row.reward);
		if (!m.amount) continue;
		return {title: t(m.tag === "record" ? "kit.reward.tag.record" : "kit.reward.tag.first"), number: m.amount,
			from: m.before, caption: [row.move?.name, m.was].filter(Boolean).join(", "),
			notes: [...m.lines, ...m.steps.map((s) => s.words)], lit: true, row: i};
	}
	for (const i of rows.keys()) {
		const other = step(i);
		if (other) return other;
	}
	const titled = rows.findIndex((row) => row.reward.kind === "title");
	if (titled >= 0) return {title: t("pump.done.title"), name: rows[titled].reward.title, lit: true, row: titled};
	return plainHead(pump, r);
}

/** The Result of a pump a friend's link opened leads with the player's own count, the one Send yours sends, whatever else
 * the pump won (a level turns at its bar): You beat 18 over it, won, or You matched 18; else, with no word of a higher
 * number, its record, or the move's name alone. Null for any other pump and one without such a count. */
function answerHead(pump, r) {
	const set = ownSet(pump);
	if (!set) return null;
	const friend = friendNumber(pump, set.key);
	const i = r.rows.findIndex((row) => row.reward.kind === "moved" && row.move?.key === set.key);
	const m = reward(r.rows[i].reward);
	const head = {number: beatValue(set.number, set.hold), caption: [set.name, m.was].filter(Boolean).join(", "),
		notes: [...m.lines, ...m.steps.map((s) => s.words)], row: i};
	if (friend !== null && set.number >= friend) {
		const won = set.number > friend;
		return {...head, title: t(won ? "beat.won" : "beat.level", {value: beatValue(friend, set.hold)}), lit: won};
	}
	if (m.tag) return {...head, title: t(m.tag === "record" ? "kit.reward.tag.record" : "kit.reward.tag.first"), lit: true};
	return {...head, title: set.name, caption: m.was ?? null, lit: false};
}

/** What a pump that is simply done says: its XP, or how many moves it was. */
function plainHead(pump, r) {
	const {banner} = r;
	const title = banner && banner.kind !== "moves" ? fanfareWords(banner.kind, banner.number) : t("kit.fanfare.pump");
	if (r.xp > 0) return {title, number: `+${NUMBER.format(r.xp)}`, caption: XP, says: "xp"};
	const moves = banner?.kind === "moves" ? banner.number : pump.moves.length;
	return {title, number: NUMBER.format(moves), caption: t(moves === 1 ? "saga.unit.move" : "saga.unit.moves")};
}

/** A catch-up's payment, in words. */
function paidLine(paid) {
	switch (paid) {
		case "paid": return t("desk.pump.done.paid");
		case "unpaid": return t("desk.pump.done.unpaid");
		case "reset": return t("desk.pump.done.reset");
		case "locked": return t("desk.pump.done.locked");
		case "game": return t("pump.done.gameruns");
		default: return null;
	}
}

/** What a pump that ended short says, its title over its lines, never as won: felt unwell, ended early, ended by the
 * game, ended before a move ran. The game ends an app pump with its own pump's offer, and a catch-up, or a match pump
 * on a rider (slice 61), as soon as it runs, which asks those moves itself. */
function calmHead(pump) {
	const c = pump.calm;
	switch (c.why) {
		case "unwell":
			return {title: c.title, notes: [c.until ? t("pump.done.rest.until", {time: time(c.until)}) : t("pump.done.rest"),
				c.reload ? t("pump.done.reload") : null, c.paid ? paidLine(c.paid) : null].filter(Boolean)};
		case "left":
			// a catch-up left at Bank the rest leaves the screen at once (`pump_stop`)
			return {title: t("pump.done.early"), notes: [t("pump.leave.free")]};
		case "game": {
			// the game runs the riders: on one, or past riders done that it now asks unpaid (`paid`)
			const runs = pump.moves[pump.current]?.rider || pump.result?.paid === "game";
			return {title: t("pump.done.early"), notes: [t(runs ? "pump.done.gameruns" : "pump.done.gameasked")]};
		}
		default:
			return {title: t("pump.done.early"), notes: [t("pump.done.ended")]};
	}
}

/** The page's stage: the figure standing on the line with every move done (none on a calm end), and `words` under or
 * beside them: the head, then what follows it. `land(now)` lands what was won, with a pop unless `now`. */
function stageOf(pump, head, figure, {line = true, rises = false} = {}) {
	figure.classList.add("qp-stage-figure");
	const floor = line ? h("qp-steps-bar", {class: "qp-stage-floor", total: pump.moves.length, now: pump.moves.length,
		finished: true, "aria-hidden": "true"}) : null;
	const title = h("span", {class: "qp-stage-name", text: head.title});
	const number = head.number ? h("qp-stage-number", {facts: head.caption ?? null, "aria-hidden": "true"}) : null;
	if (number) number.mode = {kind: "shown", text: head.from ?? head.number};
	const name = head.name ? h("span", {class: "qp-won-name qp-type-fanfare", text: head.name}) : null;
	const caption = !head.caption ? null : number ? number.line : h("span", {class: "qp-won-caption qp-type-body"},
		h("span", {class: "qp-text2", text: head.caption}),
		head.quality ? h("qp-quality-word", {quality: head.quality.quality, word: head.quality.word}) : null);
	const said = h("h1", {class: "qp-won-head", "aria-label": [head.title,
		head.number ?? head.name, head.caption, head.quality?.word, ...(head.notes ?? [])].filter(Boolean).join(", ")},
	title, number, name, caption,
	...(head.notes ?? []).map((note) => h("span", {class: "qp-won-note qp-type-body", text: note})));
	said.classList.toggle("qp-rises", rises);
	const words = h("div", {class: "qp-won-words"}, said);
	// what is not yet won keeps its room unseen, so nothing under it moves as it lands
	const waits = [head.lit && number && head.from == null ? number : null, name, caption]
		.filter((el) => el && head.lit);
	for (const el of waits) el.classList.add("qp-kept");
	let landed = !head.lit;
	return {
		el: h("div", {class: "qp-move-stage qp-won"}, figure, floor, words),
		words,
		spoken: said.getAttribute("aria-label"),
		land(now) {
			if (landed) return;
			landed = true;
			for (const el of waits) el.classList.remove("qp-kept");
			title.classList.add("qp-gold");
			if (number) number.mode = {kind: "shown", text: head.number, won: true};
			if (!now) pop(number ?? name);
		},
	};
}

/** The level under what was won: its bar, then the level at the left and the pump's XP at the right (left out where the
 * page's number or the stats' row says it), counting up as the bar fills, gold as the part it added; the XP alone in
 * the middle, light, where no bar shows. */
function levelLine(bar, to, xp) {
	const level = bar ? h("span", {class: "qp-type-subtitle"}) : null;
	const gained = xp > 0 ? h("span", {class: `qp-type-label${bar ? " qp-gold" : ""}`}) : null;
	if (!level && !gained) return null;
	const name = (point) => {
		level.textContent = point.paragon > 0 ? t("kit.fanfare.paragon", {rank: point.paragon})
			: t("kit.level", {level: point.level});
	};
	if (bar) {
		name({level: bar.level, paragon: bar.paragon});
		bar.addEventListener("qp-restart", () => {
			name(to);
			pop(level);
		});
	}
	return {
		el: h("div", {class: "qp-won-level"}, bar,
			h("div", {class: "qp-won-level-words", "aria-hidden": "true"}, level, gained)),
		land: () => bar && name(to),
		count(n) {
			if (gained) gained.textContent = t("pump.reward.xp", {xp: n});
		},
	};
}

/** The foot of a friend's link: Send yours, the player's own count as a link back (lib/beat.js), as the main action,
 * and Done under it. */
function friendFoot(pump, set) {
	const send = button("qp-primary-button", t("beat.send"),
		() => heard(sendTurn(set).then((copied) => copied && done.say(t("beat.copied")))));
	const done = saysDone(send);
	return {under: button("qp-quiet-button", continueWords(pump), () => heard(intent("pump.continue"))), press: send};
}

/** The page's foot, its main action (`press`) and the quiet word over or under it: a friend's link's own
 * (`friendFoot`) once a set of it counts; else Done, or where a pump goes back to; in the browser, while its `play`
 * topic offers Save here (its first pump's Result, never a friend's link's, whose offer waits for Pump home; docs/plan.md
 * slice 63, "Save your progress") and this is a Result the offer counts (the pump's `ended_done`, the desk's: a move
 * done, never felt unwell's calm end or a pump that ended before a move ran; questpump-web `Play::seen` reads the
 * same), Save your progress as the main action, which puts the offer away, ends the first five minutes where they stand
 * (their Hero step would cover the Email page), continues and opens the Email page in the Menu on its Save flow
 * (`save`), with Not now over it, which puts it away and continues. The desktop app publishes no `play` topic. */
function footOf(pump) {
	const set = pump.ended_done ? ownSet(pump) : null;
	if (set) return friendFoot(pump, set);
	if (get("play")?.offer !== "result" || !pump.ended_done || fromFriend(pump)) {
		return {press: button("qp-primary-button", continueWords(pump), () => heard(intent("pump.continue")))};
	}
	const save = button("qp-primary-button", t("menu.sync.save.title"), () => {
		const first = () => (get("welcome")?.step ? intent("welcome.done") : null);
		heard(intent("play.later").then(first).then(() => intent("pump.continue"))
			.then(() => openMenu("desk.menu.email", {save: true})));
	});
	const later = button("qp-quiet-button", t("menu.sync.notnow"), () => {
		heard(intent("play.later").then(() => intent("pump.continue")));
	});
	return {over: later, press: save};
}

/** The Legendary moment over the Result (2026-10-09; the phones' pump.legendary, the game's Sheet.Legend): a Window
 * headed by the step's quality word in its tone, the move's figure in that tone (its still under reduced motion), the
 * move's name in that tone, its ladder and step, Share, which opens the unlock card, and Continue, which goes on to
 * the next such step or closes the Result (Rust's `pump.continue`, which also has the voice name the move). Its × or
 * Escape puts it away and leaves the Result, whose Done goes on from it. */
function legendWindow() {
	const box = h("qp-window", {class: "qp-legend", primary: t("pump.done.continue")});
	const figure = h("qp-figure-stage", {class: "qp-legend-figure"});
	const name = h("p", {class: "qp-type-heading qp-toned qp-pump-centre"});
	const step = h("p", {class: "qp-type-meta qp-pump-centre"});
	let card = null;
	const share = h("qp-secondary-button", {label: t("kit.share"), "on:click": () => card && openShare(card)});
	box.content.append(figure, name, step, share);
	box.addEventListener("qp-primary", () => heard(intent("pump.continue")));
	return {
		el: box,
		/** The moment of the Result's row `row` (an orange or gold step's unlock). */
		show(row) {
			const u = row.reward;
			const tone = qualityName(u.quality);
			const colour = getComputedStyle(document.documentElement).getPropertyValue(`--qp-quality-${tone}`).trim();
			box.style.setProperty("--qp-tone", `var(--qp-quality-${tone})`);
			box.heading = u.word;
			const moveName = row.move?.name ?? u.ladder;
			figure.move = row.move?.key ?? null;
			figure.colour = colour || null;
			name.textContent = moveName;
			step.textContent = t("kit.reward.step", {ladder: u.ladder, step: u.step});
			card = unlockCard(row);
			box.open();
			// the press that brought it, held, presses nothing here
			guard();
			box.primaryButton.focus({preventScroll: true});
			announce(t("kit.legend.label", {quality: u.word, move: moveName}));
		},
	};
}

// The floating Result ------------------------------------------------------------------------------------------------

/** One gold mote of the floating Result from point `from` to `to` (the window's px) on an arc over them, after
 * `delay` ms, `land` called as it arrives (surface.ResultFloat, motion.resultMote). */
function mote(layer, from, to, delay, land) {
	const m = h("i", {class: "qp-pump-mote", "aria-hidden": "true"});
	layer.append(m);
	const lift = token(layer, "--qp-surface-result-float-mote-lift") * (1 + Math.random());
	const c = {x: (from.x + to.x) / 2 + (Math.random() - 0.5) * 2 * lift, y: Math.min(from.y, to.y) - lift};
	const frames = [];
	for (let i = 0; i <= 12; i += 1) {
		const s = i / 12;
		const x = (1 - s) ** 2 * from.x + 2 * (1 - s) * s * c.x + s ** 2 * to.x;
		const y = (1 - s) ** 2 * from.y + 2 * (1 - s) * s * c.y + s ** 2 * to.y;
		// copy-lint: not shown (a mote's CSS transform)
		frames.push({transform: `translate(${x}px, ${y}px) scale(${1 - s * 0.35})`, opacity: s < 0.08 ? s / 0.08 : 1});
	}
	const flight = m.animate(frames, {duration: token(layer, "--qp-motion-result-mote-duration"), delay,
		easing: getComputedStyle(layer).getPropertyValue("--qp-motion-result-mote-easing").trim(), fill: "both"});
	flight.onfinish = () => {
		m.remove();
		land();
	};
	return flight;
}

/** An element's middle in the window's px. */
function middle(el) {
	const r = el.getBoundingClientRect();
	return {x: r.left + r.width / 2, y: r.top + r.height / 2};
}

/** The Hero tab as a mote lands in it: a bump, and with the last the XP the pump earned over its glyph in gold, gone
 * with its own motion. */
function heroLanded(tab, xp, last) {
	if (!tab) return;
	once(tab, "qp-tab-bump");
	if (!last || xp == null) return;
	tab.querySelector(".qp-tab-gain")?.remove();
	const chip = h("span", {class: "qp-tab-gain", "aria-hidden": "true", text: t("log.xp", {xp})});
	tab.append(chip);
	setTimeout(() => chip.remove(), animationMs(chip));
}

/** A gap between two frames from which on the page was away (a display asleep tells the page nothing): no frame is
 * a second late while it draws. */
const AWAY_MS = 1000;

/** The floating Result (Rapha, 2026-11-11, "Into Hero"; surface.ResultFloat): `card` dropping in under the window's top
 * over the page under the pump (its cover see-through), the reveal playing on in it (`reveals(now)`, true while it
 * runs), gold motes flying from the XP (`from`, none where it shows no XP) into the Hero tab as it counts up (none
 * under Reduce Motion, where the tab shows the XP at once), then the ring round its close button `close` emptying over
 * motion.resultFloatHold, held while the pointer is on the card; at its end, at the close or at Escape the card leaves
 * upward and the pump goes (`pump.continue`). A click on the card lands the reveal; `update` takes the pump as Rust
 * sends it again. Since slice 74 no choice stands on a timer (WCAG 2.2.1): while the streak's goals to choose from show
 * (`choice.shows()`) and the player has picked none (`choice.picked`, Rust's as the stage is built; no chip is chosen
 * as they show), the hold does not run and the ring stands full; a pick Rust took starts it (`picks`), and each further
 * pick starts it over, so the hold's end always writes a pick; its X and Escape with none picked decline (Rust writes
 * None, `pump_put`), a pump that takes the Result's place writes nothing, and a goal or a None that arrives from
 * another device takes the choices away, so the hold runs as ever (Rust writes a pick already made at that moment). The
 * choices (`choice.part()`) come into view by themselves as the reveal reaches the streak's day, where the card is
 * taller than its window lets it be and the player has not scrolled it. The card stays clear of the ActionBar, whose
 * Hero tab the motes fly to: above it where it lies along the foot, beside it where it is the rail. The armour's
 * reaction stands in the card's head beside its words and the XP bar (`seat`) where both have their room. */
function floating(card, close, from, xp, reveal, reveals, update, choice) {
	const layer = h("div", {class: "qp-pump-motes"});
	const el = h("div", {class: "qp-pump-floats"}, card, layer);
	const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const tab = tabOf("hero");
	// read at the first frame: the card is in no page yet, where a token has no number
	let hold = null;
	let flown = false;
	let flights = [];
	let held = 0; // the hold's ms run so far
	let last = null; // the frame the hold last counted from
	let pointed = false;
	let leaving = false;
	let picked = choice.picked;
	let picks = choice.picks; // the picks Rust took, as it last sent them
	let scrolled = false; // the player scrolled the card
	let brought = false; // the choices were brought into view
	const head = card.querySelector(".qp-pump-float-head");
	card.addEventListener("scroll", () => {
		scrolled = true;
		// the pinned head's hairline while anything stands under it (pump.css)
		head.toggleAttribute("data-under", card.scrollTop > 0);
	}, {passive: true});
	// time away is no part of the hold: a window in the background or a display asleep draws no frame, and the
	// first one after it would count the whole gap
	const away = () => {
		last = null;
	};
	document.addEventListener("visibilitychange", away);
	/** The room the ActionBar takes stays free of the card. */
	const clearBar = () => {
		const bar = tab?.closest("qp-action-bar")?.getBoundingClientRect();
		if (!bar) return;
		const foot = bar.width > bar.height;
		// copy-lint: not shown (CSS lengths)
		el.style.paddingBottom = foot ? `${Math.max(0, innerHeight - bar.top)}px` : "";
		// copy-lint: not shown (a CSS length)
		el.style.paddingInlineStart = foot ? "" : `calc(${bar.width}px + var(--qp-layout-margin))`;
	};
	const resized = () => {
		if (el.isConnected) {
			clearBar();
			seat();
			return;
		}
		removeEventListener("resize", resized);
		document.removeEventListener("visibilitychange", away);
	};
	addEventListener("resize", resized);
	/** The reaction in the pinned head with the bar under the words beside it, the compact one where the card's most
	 * height is under `roomLeast`; where the words would have less than `wordsLeast` (surface.Reaction), no figure and
	 * the bar in its place under the head. */
	const seat = () => {
		const [figure, words, bar] = ["qp-figure-stage", ".qp-pump-float-words", "qp-xp-bar"]
			.map((s) => card.querySelector(s));
		if (!figure) return;
		const css = getComputedStyle(el);
		const room = el.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)
			- token(card, "--qp-layout-space24");
		figure.classList.toggle("qp-compact", room < token(card, "--qp-surface-reaction-room-least"));
		card.classList.add("qp-reacts");
		if (bar) words.append(bar);
		if (words.clientWidth >= token(card, "--qp-surface-reaction-words-least")) return;
		card.classList.remove("qp-reacts");
		if (bar) head.after(bar);
	};
	const leave = () => {
		if (leaving) return;
		leaving = true;
		for (const f of flights) f.cancel();
		card.classList.add("qp-out");
		setTimeout(() => heard(intent("pump.continue")), animationMs(card));
	};
	close.addEventListener("click", leave);
	// dropped in, the card stands: shown again (a window over the pump closed) it drops in no second time
	card.addEventListener("animationend", (e) => {
		if (e.target === card && !leaving) card.classList.add("qp-stood");
	});
	card.addEventListener("pointerenter", () => {
		pointed = true;
	});
	card.addEventListener("pointerleave", () => {
		pointed = false;
	});
	card.addEventListener("click", (e) => {
		if (!e.target.closest("button") && !reveal().landed) heard(intent("pump.land"));
	});
	return {
		el,
		floats: true,
		primary: () => close,
		update(next) {
			// a goal picked on the card, by a click or its keys, as Rust took it (one it refused starts nothing): the
			// hold runs from now, over again at each pick, the picked chip's own again too
			if (next.picks !== picks) {
				picks = next.picks;
				picked = true;
				held = 0;
			}
			update(next);
		},
		onKey(e) {
			if (e.key !== "Escape") return false;
			leave();
			return true;
		},
		frame(now) {
			const going = reveals(now);
			// a Result the cover opens on is drawn before it is on the page, where nothing has a size or a token yet
			if (!card.isConnected) return true;
			const r = reveal();
			if (hold == null) {
				clearBar();
				seat();
			}
			hold ??= token(card, "--qp-motion-result-float-hold-duration");
			if (!brought && choice.shows() && (r.landed || (r.streak != null && now >= r.streak))) {
				brought = true;
				const part = choice.part();
				if (part && !scrolled && card.scrollHeight > card.clientHeight) {
					part.scrollIntoView({block: "nearest", behavior: still ? "auto" : "smooth"});
				}
			}
			if (!flown && (r.landed || now >= r.gain)) {
				flown = true;
				const count = still || r.landed ? 0 : token(card, "--qp-surface-result-float-mote-count");
				const stagger = token(card, "--qp-motion-result-mote-stagger");
				if (count && tab && from) {
					const to = middle(tab.querySelector("qp-art") ?? tab);
					const at = middle(from);
					flights = Array.from({length: count}, (_, i) => mote(layer, at, to, i * stagger,
						() => heroLanded(tab, xp, i === count - 1)));
				} else if (from) {
					heroLanded(tab, xp, true);
				}
			}
			if (leaving) return false;
			if (!going) {
				// no choice on a timer: the hold waits for the first pick while the goals to choose from show
				if (!picked && choice.shows()) held = 0;
				else if (last != null && !pointed && now - last < AWAY_MS) held += now - last;
				last = now;
				// under Reduce Motion the same hold with the ring still (motion.resultFloatHold)
				if (!still) close.style.setProperty("--qp-ring", String(Math.max(0, 1 - held / hold)));
				if (held >= hold) leave();
			}
			return !leaving;
		},
	};
}

// The end ------------------------------------------------------------------------------------------------------------

/** The reward rows of a Result, laid in their places from the first frame and shown one by one on the reveal's
 * instants; `without` the row the page's head says, `xp` the pump's XP where the stats' row says it (`besideStats`). */
function rowsOf(r, without, xp) {
	const rows = r.rows.map((row, i) => ({row, i})).filter(({i}) => i !== without).map(({row, i}) => {
		const el = h("qp-reward-row", {waits: true});
		const said = reward(row.reward);
		el.reward = said.kind === "stats" && xp ? {...said, xp} : said;
		el.move = row.move;
		if (row.reward.kind === "milestone") {
			el.share = true;
			el.addEventListener("qp-share", () => openShare(streakCard(row.reward.days, true)));
		}
		return {el, i};
	});
	return {el: rows.length ? h("div", {class: "qp-reward-rows"}, ...rows.map(({el}) => el)) : null, rows};
}

/** The pump's end: what it won with its one reveal (the head landing gold, the XP counting up as the bar fills, at a
 * level or a Paragon rank the bar reaching its end, flashing once and starting the new level from empty, the streak's
 * day where the pump made the streak a day longer, the rows one by one, Welcome back first, an Epic or higher step's
 * glow rising once after its shine), or its calm end, shown still with what it kept: felt unwell; left part way or
 * ended by the game's own pump; ended before a move ran. The armour's reaction to what the pump won (`pump.reaction`,
 * 2026-12-22) plays once and stands on its last pose; no reader reads it. A timed pump's end (slice 51, `timedEnd`)
 * says its minutes and opens the Share window by itself as the reveal ends. */
export function done(pump, topic, ctx) {
	const r = pump.result;
	let reveal = pump.reveal;
	const celebrates = Boolean(r) && !pump.calm;
	const kept = Boolean(r) && pump.calm && (pump.calm.why === "left" || pump.calm.why === "game");
	const earned = celebrates || kept ? r : null;
	const trip = pump.expedition?.done && r ? timedEnd(pump) : null;
	// Rust's `floats`, but never over the browser's Save offer, which stays the Result's main action
	const floats = Boolean(pump.floats) && celebrates && !trip && !(get("play")?.offer === "result" && pump.ended_done);
	// no result yet (Rust sends it right behind the stage): what every pump has
	const head = trip && !(trip.whole && r.turn) ? trip.head : pump.calm ? calmHead(pump) : r ? headOf(pump, r)
		: plainHead(pump, {});
	// a Result drawn again once its fill is over (a Legendary moment's Continue draws it anew) stands at its end: the
	// bar fills, and its level turns and rises, once
	const stands = !celebrates || !reveal || reveal.landed || Date.now() >= reveal.counted;
	const at = (now, instant) => !celebrates || !reveal || reveal.landed || (instant != null && now >= instant);

	const tint = get("book")?.tint;
	const reaction = celebrates && pump.reaction ? h("qp-figure-stage", {"aria-hidden": "true", move: pump.reaction,
		colour: tint, once: true}) : null;
	reaction?.hold(ctx.reaction(pump));

	const xp = earned?.xp != null && (celebrates || earned.xp > 0) ? earned.xp : null;
	const from = (stands ? null : earned?.bar?.from) ?? earned?.bar;
	const bar = from ? h("qp-xp-bar", {level: from.level, into: from.into, need: from.need, paragon: from.paragon,
		rested: earned.bar.rested, compact: true, bare: !floats}) : null;
	const to = bar && {level: earned.bar.level, into: earned.bar.into, need: earned.bar.need, paragon: earned.bar.paragon};
	// a level or a rank turned on the bar: to its end, the flash with the level's rise, the new level from empty
	// (motion.levelRoll, levelRise)
	const levels = !stands && Boolean(earned?.bar?.from && earned.turn && earned.turn.kind !== "streak");

	let goalPicked = pump.goal ?? null;
	const streak = earned?.streak ? h("qp-streak-day") : null;
	if (streak) {
		streak.day = earned.streak;
		streak.chosen = pump.goal ?? null;
		// a goal picked among the day's (slice 74), none as they show: Rust holds the last pick and writes it as
		// the Result ends, or None where the player ends it with none picked (`pump_put`)
		streak.addEventListener("qp-goal", (e) => heard(intent("pump.goal", {days: e.detail})));
	}
	/** The streak's day takes what Rust sends again of it: the goal chosen, the day's number and the goals on offer. */
	const taken = (next) => {
		goalPicked = next.goal ?? null;
		streak.chosen = next.goal ?? null;
		streak.offer = next.result?.streak;
	};
	// with no level bar over them the stats' row says the pump's XP too, never a line of its own for one number
	const besideStats = !floats && !bar && head.says !== "xp" && xp > 0
		&& earned.rows.some((row) => row.reward.kind === "stats");
	const {el: list, rows} = earned ? rowsOf(earned, floats ? null : head.row, besideStats ? xp : null)
		: {el: null, rows: []};
	// a match pump's riders the game runs for are its calm end's words already
	const paid = r?.paid && pump.calm?.why !== "unwell" && !(pump.calm?.why === "game" && r.paid === "game")
		? h("p", {class: "qp-type-subtitle", text: paidLine(r.paid)}) : null;

	// the XP the reveal counts up: the floating card's number, the page's beside its level
	let counted = null;
	let stage = null;
	let card = null;
	let level = null;
	if (floats) {
		const number = h("span", {class: "qp-type-num-medium", text: "0"});
		const gain = xp == null ? null : h("p", {class: "qp-pump-gain"}, h("span", {}, "+", number), h("span", {text: XP}));
		const title = h("h2", {class: "qp-type-heading qp-pump-float-title", text: head.title});
		const close = h("qp-round-button", {icon: "close", small: true, class: "qp-pump-float-close"});
		reaction?.classList.add("qp-pump-reaction");
		card = {close, from: xp == null ? null : number,
			el: h("div", {class: "qp-pump-float", role: "group", "aria-label": head.title},
				h("div", {class: "qp-pump-float-head"}, reaction, h("div", {class: "qp-pump-float-words"}, title, gain),
					close), bar, streak, list, paid)};
		counted = (n) => (number.textContent = NUMBER.format(n));
	} else {
		const still = trip ? trip.figure : pump.calm ? CALM : AT_REST;
		const figure = reaction ?? h("qp-figure-stage", {"aria-hidden": "true", move: still, colour: tint, still: true});
		figure.stands = true;
		stage = stageOf(pump, head, figure, {line: !pump.calm, rises: !stands});
		level = levelLine(bar, to, head.says === "xp" || besideStats ? null : xp);
		counted = level?.count;
		paid?.classList.add("qp-pump-centre");
		stage.words.append(...[level?.el, streak, list, paid].filter(Boolean));
	}

	let filled = false;
	let turned = false;
	let restarted = false;
	let stood = false;
	let pulsed = false;
	let shownRows = 0;
	let draw = (now) => {
		// a calm end's rewards stand still at their end, as a landed reveal's
		const landed = !celebrates || !reveal || reveal.landed;
		if (reaction) reaction.still = landed;
		if (stage && at(now, head.lands === "turn" ? reveal?.turn : reveal?.gain)) stage.land(landed || stands);
		if (bar && !filled && at(now, reveal?.gain)) {
			filled = true;
			// before a level's turn the bar runs to its end by the turn's instant, else to its new share
			if (levels && !landed) bar.fillTo({...from, into: from.need}, reveal.turn - reveal.gain);
			else bar.land(to);
		}
		if (levels && !turned && !landed && now >= reveal.turn) {
			turned = true;
			bar.flash();
		}
		if (levels && turned && !restarted && !landed && now >= reveal.refill) {
			restarted = true;
			bar.restart(to);
		}
		// a landed reveal (a click, Reduce Motion) stands the bar at its end whatever leg it was on
		if (bar && filled && landed && !stood) {
			stood = true;
			bar.land(to);
			level?.land();
		}
		if (xp != null) {
			// the count follows the bar: at a level or a rank to the old level's end by the turn (`split` of
			// the gain), standing there through the flash, the rest with the new level's fill
			const leg = (a, b) => (b > a ? Math.min(1, Math.max(0, (now - a) / (b - a))) : 1);
			const split = reveal?.split;
			const fill = landed ? 1 : split == null ? leg(reveal.gain, reveal.counted)
				: split * leg(reveal.gain, reveal.turn)
					+ (now >= reveal.refill ? (1 - split) * leg(reveal.refill, reveal.counted) : 0);
			counted?.(Math.round(xp * fill));
		}
		if (streak && at(now, reveal?.streak)) streak.arrive(landed);
		while (shownRows < rows.length && at(now, reveal?.rows[rows[shownRows].i])) {
			const {el} = rows[shownRows];
			el.waits = false;
			el.shown = celebrates && !stands;
			shownRows += 1;
		}
		// the Epic and higher steps' glow, every such row's together once the first row's shine is over
		if (!pulsed && !landed && reveal.pulse != null && now >= reveal.pulse) {
			pulsed = true;
			for (const {el} of rows) el.pulse = el.shown && el.pulses();
		}
		return !landed && now < reveal.end;
	};
	if (earned && !ctx.told(pump.id)) {
		if (celebrates) {
			// one line for the whole Result, what it says first with it (lib/focus.js `announce` holds one line)
			const {turn} = earned;
			announce([turn ? fanfareSpoken(turn.kind, turn.number) : stage?.spoken ?? head.title,
				xp != null && head.says !== "xp" && !besideStats ? t("pump.reward.xp", {xp}) : "", streak?.spoken() ?? "",
				...rows.flatMap(({el}) => el.spoken())].filter(Boolean).join(". "));
		}
		// the game day's last ember a move lit (slice 55), a kept end's too: the window's one Toast host shows it
		// once the reveal is over
		if (earned.embers != null) document.querySelector("qp-toast")?.show({kind: "embers", ...earned.embers});
	}
	const plays = celebrates && reveal && !reveal.landed;
	if (plays && matchMedia("(prefers-reduced-motion: reduce)").matches) heard(intent("pump.land", {still: true}));

	if (card) {
		return floating(card.el, card.close, card.from, xp, () => reveal, draw, (next) => {
			reveal = next.reveal;
			if (streak) taken(next);
		}, {shows: () => Boolean(streak?.day?.steps?.length), part: () => streak?.goals ?? null,
			picked: pump.goal != null, picks: pump.picks});
	}
	if (trip) {
		// the Share window by itself as the reveal ends (at once on one ended part way)
		let opened = false;
		const reveals = draw;
		draw = (now) => {
			const going = reveals(now);
			// never over the streak goal's choices while none is picked: closing it puts the Result away
			const asks = Boolean(streak?.day?.steps?.length) && goalPicked == null;
			if (!going && !opened && !asks) {
				opened = true;
				queueMicrotask(() => trip.opened());
			}
			return going;
		};
	}
	const share = trip ? trip.share : head.share ? () => openShare(head.share()) : null;
	const foot = trip ? {press: trip.press} : footOf(pump);
	const quiet = (el) => el && h("div", {class: "qp-pump-words qp-words-row"}, el);
	const el = h("div", {class: "qp-pump-stage qp-axis qp-result"},
		h("header", {class: "qp-pump-head"}, h("span", {class: "qp-pump-gap"}),
			share ? h("qp-round-button", {icon: "share", "on:click": share}) : null),
		h("div", {class: "qp-pump-body"}, stage.el),
		h("footer", {class: "qp-pump-foot"}, quiet(foot.over), h("div", {class: "qp-pump-press"}, foot.press),
			quiet(foot.under)));
	if (plays) stage.el.addEventListener("click", () => heard(intent("pump.land")), {once: true});
	// the Legendary moment of each orange or gold step, one a Continue (`pump.legend`, the row's index)
	const legend = legendWindow();
	el.append(legend.el);
	let legendShown = null;
	const showLegend = (index) => {
		if (index == null || index === legendShown || !r?.rows[index]) return;
		legendShown = index;
		legend.show(r.rows[index]);
	};
	showLegend(pump.legend);
	return {
		el,
		primary: () => foot.press,
		frame: (now) => draw(now),
		update(next) {
			reveal = next.reveal;
			if (streak) taken(next);
			showLegend(next.legend);
		},
	};
}
