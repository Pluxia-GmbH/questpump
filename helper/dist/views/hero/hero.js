// Hero on the computer (docs/design/principles.md: see what the training has made of you; the phones' SheetTab), from
// the `hero` topic (helper/crates/questpump-desk/src/hero.rs): the hero's name in the page's head with its title and
// its beast under it (on the app's own sheet with a title earned a button that opens the title window), the level's
// line, which opens the level's page, the suit standing beside its five stats, each opening its page, then the muscles,
// each in its best step's tone (hover or focus shows its Tooltip, a click or Enter opens its page), and the week's
// goals (the weekly vault, 2026-10-09). A wide window stands the muscles and the goals beside the suit (hero.css).
// Before the first pump: QP 1, "Your hero", the suit as large as the page allows and the Quick pump at its foot, where
// Pump home's press stands (`startPump`): no muscles and no week, which have nothing to show yet. The streak is Pump
// home's, the focus Your setup's, whose sheet it is This computer's.

import {intent} from "../../lib/bridge.js";
import {still} from "../../lib/carry.js";
import {t} from "../../lib/copy.js";
import {LOCALE, time} from "../../lib/format.js";
import {isFront, push, register} from "../../lib/router.js";
import {h} from "../../kit/element.js";
import {reportButton} from "../menu/menu.js";
import {page, watch, words} from "../page.js";
import {muscleName, nameParts, recordText} from "./words.js";

/** The suit at rest beside its stats (a reaction's last pose, as the phones' Hero). */
const SUIT = "react_done";
const NUMBER = new Intl.NumberFormat(LOCALE);

/** A level's point on the XP bar. */
function pointOf(level) {
	return {level: level.level, into: level.into, need: level.need, paragon: level.paragon};
}

/** Whether the XP at `now` is past the XP at `was` (a level, a rank or the XP into the same one): a bar is carried
 * home only forward. */
function grew(was, now) {
	if (now.paragon !== was.paragon) return now.paragon > was.paragon;
	if (now.level !== was.level) return now.level > was.level;
	return now.into > was.into;
}

/** The level line: the level, the Paragon rank past the cap, the hero's XP bar and the XP into the level. */
function levelLine() {
	const word = h("span", {class: "qp-type-body-strong", "aria-hidden": "true"});
	const paragon = h("span", {class: "qp-type-label", "aria-hidden": "true"});
	const bar = h("qp-xp-bar", {bare: true, hero: true});
	const numbers = h("span", {class: "qp-type-meta", "aria-hidden": "true"});
	const control = h("button", {type: "button", class: "qp-level-line qp-reach"}, word, paragon, bar, numbers);
	control.addEventListener("click", () => push("desk.hero.stat", {level: true}));
	/** The level beside the bar, as the point `at` names it: the level, the Paragon rank, the XP into it. */
	const name = (at) => {
		word.textContent = t("kit.level", {level: at.level});
		paragon.hidden = !at.paragon;
		paragon.textContent = at.paragon ? t("kit.fanfare.paragon", {rank: at.paragon}) : "";
		numbers.textContent = t("kit.xp.progress", {into: at.into, need: at.need});
	};
	let drawn = null;
	// a bar carried through a level or a rank began the new one: its name turns with it
	bar.addEventListener("qp-restart", () => drawn && name(drawn));
	return {
		el: control,
		draw(level, open) {
			drawn = pointOf(level);
			name(drawn);
			bar.rested = level.rested;
			bar.land(drawn);
			// the level's page reads the summary: nothing to open before the first pump
			control.disabled = !open;
		},
		/** The bar fills once from `from`, the point Hero last showed, to the level drawn (a reward carried home),
		 * through a level or a rank by its flash and its start from empty; until that start the level, the rank and
		 * the numbers stay the old level's, as the phones hold them. */
		carry(from, level) {
			const to = pointOf(level);
			bar.carry(from, to);
			if (!still.matches && (to.level > from.level || to.paragon > from.paragon)) name(from);
		},
	};
}

/** The Quick pump at the foot of a page before the first pump (Hero's and the Saga's), as the pump's gate stands: busy
 * while the engine folds, else disabled with the gate's words over it (the lock's rest line, the game asking the pumps,
 * or pumps that could not start with the Menu's report for help). Its `el`, the page's foot, and `start`, the button a
 * view's keys press. */
export function startPump(view) {
	const start = h("qp-primary-button", {label: t("pump.quick"),
		"on:click": () => intent("pump.quick").catch(console.error)});
	const held = words("", "meta");
	const report = reportButton();
	let gate = null;
	let lockedUntil = null;
	let engine = "busy";
	const draw = () => {
		const failed = gate === "engine" && engine === "failed";
		const folding = gate === "engine" && !failed;
		start.state = !gate ? "normal" : folding ? "busy" : "disabled";
		held.hidden = !gate || folding;
		held.textContent = gate === "game" ? t("pump.waiting.game")
			: gate === "lock" ? t("pump.rest.line", {time: time(lockedUntil)}) : failed ? t("desk.home.failed") : "";
		report.el.hidden = !failed;
	};
	watch(view, "pump", (pump) => {
		gate = pump.gate ?? null;
		lockedUntil = pump.locked_until ?? null;
		draw();
	});
	watch(view, "shell", (shell) => {
		engine = shell.engine;
		draw();
	});
	view.stops.push(report.stop);
	return {el: h("div", {class: "qp-page-foot"}, held, report.el, start), start};
}

/** The title window (iOS TitleWindow), on the app's own sheet alone: "Your title", then No title and every
 * title the app's own fold holds earned, in the deeds' order, each led by the title reward's glyph, the one shown
 * checked; a click keeps the choice on this computer (`hero.title`), whose summary then names it beside the hero's
 * name, and closes; the close keeps nothing. A game sheet's title is the game's choice. */
function titleWindow() {
	const box = h("qp-window", {heading: t("character.title.title")});
	const rows = h("qp-card", {rows: true});
	box.content.append(rows);
	const row = (name, key, checked) => {
		const choice = h("qp-row", {heading: name, glyph: "reward_title", trailing: "checked", checked});
		choice.addEventListener("click", () => {
			intent("hero.title", {key}).catch(console.error);
			box.close();
		});
		return choice;
	};
	return {
		open(hero) {
			rows.replaceChildren(row(t("character.title.none"), null, !hero.title_key),
				...hero.titles.map((title) => row(title.name, title.key, title.key === hero.title_key)));
			box.open();
		},
	};
}

/** The five stats beside the suit, each its number over its glyph and its name, a button to its page. The buttons stay
 * while the values change, so a focused one keeps the focus. */
function statColumn() {
	const el = h("div", {class: "qp-hero-stats"});
	let cells = [];
	return {
		el,
		draw(stats) {
			if (cells.length !== stats.length) {
				cells = stats.map((stat, i) => {
					const value = h("span", {class: "qp-hero-stat-number"});
					const name = h("span", {class: "qp-type-label"});
					const glyph = h("qp-art", {name: `stat_${stat.key}`, "aria-hidden": "true"});
					return {value, name, el: h("button", {type: "button", class: "qp-hero-stat",
						"on:click": () => push("desk.hero.stat", {stat: i})}, value,
					h("span", {class: "qp-hero-stat-name"}, glyph, name))};
				});
				el.replaceChildren(...cells.map((cell) => cell.el));
			}
			stats.forEach((stat, i) => {
				cells[i].value.textContent = NUMBER.format(stat.value);
				cells[i].name.textContent = stat.name;
				cells[i].el.setAttribute("aria-label", `${stat.name}, ${NUMBER.format(stat.value)}`);
			});
		},
	};
}

register("hero", () => {
	const view = page({heading: t("bar.hero"), root: true});
	view.el.classList.add("qp-hero");
	const name = h("h2", {class: "qp-hero-name"});
	const nameButton = h("button", {type: "button", class: "qp-hero-lines qp-reach",
		"on:click": () => hero && titles.open(hero)});
	view.bar.lead = name;
	const level = levelLine();
	const suit = h("qp-figure-stage", {move: SUIT, still: true, stands: true, "aria-hidden": "true"});
	const stats = statColumn();
	const map = h("qp-muscle-map", {mode: "hero", label: t("character.map.label")});
	const tooltip = h("qp-tooltip");
	const vault = h("qp-vault-card");
	const rest = h("div", {class: "qp-hero-rest"}, h("section", {class: "qp-hero-map"},
		h("h2", {class: "qp-type-body-strong", text: t("character.map.title")}), map), vault);
	const begin = startPump(view);
	view.body.append(h("div", {class: "qp-hero-stage"}, level.el,
		h("div", {class: "qp-hero-stands"}, suit, stats.el)), rest, tooltip);
	view.el.append(begin.el);
	const titles = titleWindow();
	let hero = null;

	map.addEventListener("qp-muscle", (e) => push("desk.hero.muscle", {id: e.detail.id}));
	map.addEventListener("qp-muscle-hover", (e) => {
		const muscle = hero?.muscles.find((m) => m.id === e.detail.id);
		if (!muscle) return;
		Object.assign(tooltip, {name: muscleName(muscle), quality: muscle.quality, qualityWord: muscle.word ?? "",
			untrained: !muscle.quality});
		tooltip.meta = muscle.move ? (muscle.record > 0 ? t("character.tooltip.record",
			{move: muscle.move.name, record: recordText(muscle.record, muscle.seconds)}) : muscle.move.name)
			: muscle.quality && muscle.week !== null ? t("character.muscle.week", {count: muscle.week}) : null;
		tooltip.showAt(e.detail.el);
	});
	// the pointer may cross onto the Tooltip (WCAG 1.4.13); the focus leaving takes it at once
	map.addEventListener("pointerleave", () => tooltip.leave());
	map.addEventListener("focusout", () => tooltip.hide());
	// Escape hides it too while it shows, the focus kept on its muscle
	view.onKey = (e) => tooltip.escape(e);

	// what Hero showed while it was last in front (slice 72, a reward carried home): the next time it shows, its XP bar
	// fills once from there and the muscles whose tone changed since fade up; the page's own memory, never replayed
	let seen = null;
	// the `hero` it last drew in front: while Hero is not in front (a pump's cover over it, whose floating Result leaves
	// it showing) the level and the muscles' tones stay as it last showed, so each moves once as Hero is in front again
	// and never before
	let fronted = null;
	const tonesOf = (from) => Object.fromEntries(from.muscles.filter((m) => m.quality > 0)
		.map((m) => [m.id, m.quality]));
	const drawCarried = () => {
		if (!fronted || isFront(view)) fronted = hero;
		level.draw(fronted.level, hero.summary);
		map.tones = tonesOf(fronted);
	};
	const carry = () => {
		if (!hero) return;
		const now = {level: pointOf(hero.level), tones: tonesOf(hero)};
		const was = seen;
		seen = now;
		if (!was) return;
		if (grew(was.level, now.level)) level.carry(was.level, hero.level);
		const lit = Object.keys(now.tones).map(Number).filter((id) => now.tones[id] !== was.tones[id]);
		if (lit.length) map.fade(lit);
	};
	view.onShown = () => {
		if (hero) drawCarried();
		carry();
	};
	// a bar still on its way as Hero leaves the front stands at its end
	view.onLeft = () => fronted && level.draw(fronted.level, hero.summary);

	watch(view, "hero", (value) => {
		hero = value;
		const parts = nameParts(hero.name, hero.title, hero.grammar);
		const choosable = hero.own && hero.summary && hero.titles.length > 0;
		const under = [parts.title, hero.beast].filter(Boolean).join(", ");
		const lines = [h("span", {class: "qp-type-title", text: parts.who})];
		if (under || choosable) {
			lines.push(h("span", {class: "qp-hero-under qp-type-subtitle"},
				h("span", {text: under || t("character.title.none")}),
				choosable ? h("span", {class: "qp-end-nav", "aria-hidden": "true"}) : ""));
		}
		const whole = [parts.whole, hero.beast].filter(Boolean).join(", ");
		if (choosable) {
			nameButton.replaceChildren(...lines);
			nameButton.setAttribute("aria-label", whole);
			if (nameButton.parentNode !== name) name.replaceChildren(nameButton);
			name.removeAttribute("aria-label");
		} else {
			name.replaceChildren(h("span", {class: "qp-hero-lines"}, ...lines));
			name.setAttribute("aria-label", whole);
		}
		drawCarried();
		map.figure = hero.figure;
		map.names = Object.fromEntries(hero.muscles.map((m) => [m.id, muscleName(m)]));
		// a tooltip of colours that changed (a sync, a pump) never waits there
		tooltip.hide();
		stats.el.hidden = !hero.summary;
		stats.draw(hero.stats);
		vault.vault = hero.summary ? hero.vault ?? null : null;
		// nothing trained yet, nothing to show
		rest.hidden = !hero.summary;
		begin.el.hidden = hero.summary;
		view.el.classList.toggle("qp-footed", !hero.summary);
		// the first values are what the page starts from; later ones move only while it is in front
		if (!seen || isFront(view)) carry();
	});
	view.primary = () => (hero?.summary ? null : begin.start);
	return view;
});
