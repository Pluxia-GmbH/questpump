// StepsBar: a pump's moves as one line, a bar a move: done text2, the one on screen text, the rest the track; an
// unfinished move riding a match's pump (slice 61) in the Legendary orange, done, now or not yet (Rapha, 2026-11-02).
// On a pump's stage it is the line the figure stands on (docs/design/principles.md), and the bar of the move on screen
// fills with what is `filled` of it (0 to 1), the reps or the clock. Read as "Move 2 of 4", or where riders ride beside
// the pump's own moves as the game's line reads it (Panel.lua `stepsText`): "Move 2 of 6, then 3 banked" on a move of
// its own, "Banked 1 of 3, move 4 of 6" on a rider. `now` counts from 1; `riders` (a property: a boolean a move, in the
// pump's order) marks the riders, and a pump whose every move is one (a catch-up) reads and draws as before.
// `finished`: every move done (a pump's end).

import {t} from "../lib/copy.js";
import {KitElement, define, h, styled} from "./element.js";

class QpStepsBar extends KitElement {
	/** The riders, a boolean a move in the pump's order. */
	set riders(value) {
		this._riders = value;
		if (this.built) this.update();
	}

	get riders() {
		return this._riders ?? [];
	}

	/** What is done of the move on screen, 0 to 1. */
	set filled(value) {
		const share = Math.min(1, Math.max(0, value ?? 0));
		if (share === this.share) return;
		this.share = share;
		styled(this, {"--qp-filled": share});
	}

	get filled() {
		return this.share ?? 0;
	}

	update() {
		const total = Math.max(1, this.total ?? 1);
		const now = Math.max(1, Math.min(total, this.now ?? 1));
		const marks = this.riders.slice(0, total);
		const riders = marks.filter(Boolean).length;
		const mixed = riders > 0 && riders < total;
		const rider = (i) => mixed && marks[i] === true;
		this.setAttribute("role", "img");
		this.setAttribute("aria-label", !mixed ? t("kit.steps.move", {now, total})
			: rider(now - 1) ? t("kit.steps.rider", {at: marks.slice(0, now).filter(Boolean).length, riders, now, total})
				: t("kit.steps.riders", {now, total, riders}));
		this.replaceChildren(...Array.from({length: total}, (_, i) => {
			const state = this.finished || i + 1 < now ? "qp-done" : i + 1 === now ? "qp-now" : null;
			return h("i", {class: [rider(i) ? "qp-rider" : null, state].filter(Boolean).join(" ") || null});
		}));
	}
}

define("qp-steps-bar", QpStepsBar, {total: Number, now: Number, finished: Boolean});
