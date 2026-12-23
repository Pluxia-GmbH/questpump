// A timed pump's parts of the pump on the computer (docs/plan.md slice 51, there an expedition; the phones'
// expedition.done): its round and the time left in the head of each round's stages and of the breather between two
// (`tripLine`; the breather itself is stages.js `resting`), and what its Result says first with its Share, whose window
// opens by itself as the reveal ends (desk.expedition.done, `timedEnd`). The `pump` topic's `expedition`
// (questpump-desk/src/pump/expedition.rs `TripView`) holds what they draw.

import {get, intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {expeditionCard, openShare} from "../../lib/share.js";
import {goTop} from "../../lib/router.js";
import {clock} from "../../lib/format.js";
import {h} from "../../kit/element.js";
import {placeName} from "../places/words.js";

/** The expeditions whose Share window opened by itself, once each (a stage drawn again never opens it twice). */
const shared = new Set();

/** An intent's failure goes to the console (Rust's handler logged why). */
function heard(promise) {
	promise.catch(console.error);
}

/** The stage's words: the warm-up, a round of the rounds planned (its number alone where one is), the cool-down; on
 * the breather the round it leads to, none before that round is composed. */
function stageWords(trip) {
	if (trip.rest) {
		if (trip.rest.next === "cooldown") return t("expedition.next.cooldown");
		return trip.rest.next === "round" ? t("expedition.next.round", {round: trip.rest.round ?? 1}) : null;
	}
	switch (trip.stage) {
		case "warmup": return t("expedition.stage.warmup");
		case "cooldown": return t("expedition.stage.cooldown");
		default: {
			const round = trip.round ?? 1;
			const count = Math.max(trip.count, round);
			return count > 1 ? t("expedition.bar.round", {round, count}) : t("expedition.stage.round", {round});
		}
	}
}

/** The timed pump in the head of its stages: "Round 3 of 5 · 12:40", on the breather "Round 3 next · 12:40", the length less the time since it began,
 * each second while it stands on the page, no time once none is left; read "Round 3 of 5, 12 minutes left". */
export function tripLine(trip) {
	const stage = stageWords(trip);
	const el = h("p", {class: "qp-pump-over qp-type-small", role: "img"});
	const say = () => {
		const left = Math.max(0, (trip.ends - Date.now()) / 1000);
		el.textContent = [stage, left >= 1 ? clock(left) : null].filter(Boolean).join(" · ");
		el.setAttribute("aria-label", [stage, left >= 60
			? t("expedition.bar.spoken", {minutes: Math.floor(left / 60)}) : null].filter(Boolean).join(", "));
	};
	say();
	const timer = setInterval(() => (el.isConnected ? say() : clearInterval(timer)), 1000);
	return el;
}

/** The timed pump card of the Result's expedition: its place's words and template (its scene's key; Home's id is its
 * template's, and work mode's none, so its card takes the fallback scene), and the headline's facts. */
function card(done) {
	return expeditionCard({minutes: done.minutes, place: placeName(done.place), scene: done.place.template ?? done.place.id,
		moves: done.moves, records: done.records, colour: done.colour, record: done.record, longest: done.longest});
}

/** The timed pump's own parts of its Result (`pump.expedition.done`; result.js draws the rest as any pump's): what its
 * page says first, the minutes it took at its place, or how many rounds were done on one ended part way (never as won);
 * its figure's pose; `share`, the Share window on the timed pump card, whose close lands on Pump home; and `press`,
 * Done. `opened()` opens that window by itself once, as the reveal ends or at once on one ended part way. */
export function timedEnd(pump) {
	const done = pump.expedition.done;
	const place = placeName(done.place);
	// both land on Pump home, past the setup page the timed pump started from
	const leave = () => heard(intent("pump.continue").then(() => goTop("pump")));
	const share = () => {
		shared.add(pump.id);
		// closing it is one tap
		openShare(card(done)).addEventListener("qp-closed", leave, {once: true});
	};
	return {
		whole: !done.early,
		head: done.early ? {title: t("expedition.done.early", {count: done.rounds}),
			notes: [t("expedition.done.line", {minutes: done.minutes, place})]}
			: {title: t("expedition.done.title"), number: t("pump.length.minutes", {minutes: done.minutes}),
				caption: place, lit: true},
		figure: done.early ? "shadow_boxing" : "react_level", // copy-lint: not shown (figures' names)
		share,
		press: h("qp-primary-button", {label: t("common.done"), "on:click": leave}),
		opened() {
			if (!shared.has(pump.id) && get("pump")?.pump?.id === pump.id) share();
		},
	};
}
