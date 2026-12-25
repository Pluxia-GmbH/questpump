// FigureStage (iOS Kit/Figure.swift): the armour figure (lib/figure.js) in its square centred on the stage, or the
// move's glyph where the table has no figure. `move` (a library move's key, or an extra's name: the standard-bearer
// `streak_banner`, its key pose alone, or with `once` a reaction to a win, its film played one time and then its last
// pose), `side` ("other" mirrors a side move's other side), `colour` (#RRGGBB, the crimson without one), `still` (the
// key pose only: nothing invites a pump) and `calm` (the loop at a stroll: a figure standing by) say what it shows.
// `stands` (a pump's stage, a page's figure, a window's, the reveal's) fits the figure's own box, as drawn on its side,
// as large as the stage holds it, its feet on the line under it (kit.css `qp-figure-stage[stands]`, the box's numbers
// set here), its square clipped by the stage, whose edges fade; `middle` with it, where no line is under it (a
// window's, the Saga day's), stands that box in the stage's middle, the foot fading as the other edges do. `pausable`
// adds the round mark at the stage's bottom trailing corner, the top one, clear of the feet, where the figure `stands`:
// the pause mark while the loop plays and the play mark while `paused`, firing qp-pause; under Reduce Motion a looping
// figure stands on its key pose and the mark plays its rep once ("Play the move once"). The figure itself answers a
// click as its mark does; the mark is the keyboard's way. `square` is the figure's container. `beat` and `from` phase a
// set of reps' loop to its go (lib/figure.js).
// `hold(figure)` shows a MoveFigure its owner keeps from page to page, and the stage makes its own only when it holds
// none: a pump's, beside whose playing figure stands the pump's own Pause, so there the pause mark shows only with the
// keyboard's focus on it (`data-quiet`); `release()` lets such a figure go as the stage leaves while its owner shows it
// on (lib/stage.js: the stage's cross-fade), and the stage draws none from then on.

import {t} from "../lib/copy.js";
import {MoveFigure, drawnBox, figureOf} from "../lib/figure.js";
import {subscribe} from "../lib/bridge.js";
import {KitElement, define, emit, h} from "./element.js";

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

class QpFigureStage extends KitElement {
	build() {
		this.box = h("div", {class: "qp-figure-square", "on:click": () => this.press()});
		this.mark = h("button", {type: "button", class: "qp-figure-mark", "on:click": () => this.press()});
		this.append(this.box, this.mark);
		this.redraw = () => this.update();
	}

	connectedCallback() {
		super.connectedCallback();
		this.stopTable = subscribe("figures", this.redraw);
		motion.addEventListener("change", this.redraw);
	}

	disconnectedCallback() {
		this.stopTable?.();
		motion.removeEventListener("change", this.redraw);
		if (!this.held) this.figure?.stop();
	}

	/** Shows `figure`, a MoveFigure its owner keeps from page to page (a pump's: one film from Ready through the
	 * count), in place of its own; the stage going never stops it. */
	hold(figure) {
		this.ensure();
		if (this.figure && !this.held) this.figure.stop();
		this.figure?.el.remove();
		this.box.append(figure.el);
		this.figure = figure;
		this.held = true;
		this.update();
	}

	/** Lets go of a figure it holds for its owner: the stage it stands on leaves and the figure goes on in the next, so
	 * this one shows it no more and draws none of its own. */
	release() {
		if (!this.held) return;
		this.figure = null;
		this.released = true;
	}

	get square() {
		this.ensure();
		return this.box;
	}

	/** Whether a frame of its film shows, no more the still that stands in until then. */
	get films() {
		return Boolean(this.figure?.filmDrawn);
	}

	/** What the mark does now: pause (or play on) a playing loop, play a standing loop's rep once, or nothing. */
	action() {
		// an extra has its still alone (the standard-bearer) or a film that plays by itself, once (a reaction)
		if (this.still || !figureOf(this.move) || figureOf(this.move).extra) return null;
		if (motion.matches) return "once";
		return this.pausable ? "pause" : null;
	}

	press() {
		switch (this.action()) {
			case "once":
				this.figure?.playOnce();
				break;
			case "pause":
				this.paused = !this.paused;
				emit(this, "qp-pause", this.paused);
				break;
			default:
		}
	}

	update() {
		if (this.isConnected && !this.released) {
			if (!this.figure) {
				this.figure = new MoveFigure();
				this.box.append(this.figure.el);
			}
			this.figure.show({move: this.move, side: this.side, colour: this.colour, still: this.still,
				calm: this.calm, paused: this.paused, once: this.once, beat: this.beat, from: this.from});
		}
		const [left, top, right, bottom] = (this.stands && drawnBox(this.move, this.side)) || [0, 0, 1, 1];
		for (const [name, value] of [["l", left], ["t", top], ["w", right - left], ["h", bottom - top]]) {
			this.style.setProperty(`--qp-figure-${name}`, String(value));
		}
		const action = this.action();
		this.mark.hidden = !action;
		this.mark.toggleAttribute("data-quiet", Boolean(this.held) && action === "pause" && !this.paused);
		const icon = action === "pause" && !this.paused ? "mark_pause" : "mark_play";
		this.mark.replaceChildren(h("qp-art", {name: icon}));
		const label = action === "once" ? "pump.figure.action"
			: this.paused ? "kit.figure.play.action" : "kit.figure.pause.action";
		this.mark.setAttribute("aria-label", t(label));
		this.box.classList.toggle("qp-pressable", Boolean(action));
		this.box.setAttribute("aria-label", this.label ?? t("pump.figure.label"));
		this.box.setAttribute("role", "img");
	}
}

define("qp-figure-stage", QpFigureStage, {
	move: String, side: String, colour: String, still: Boolean, calm: Boolean, pausable: Boolean, paused: Boolean,
	once: Boolean, label: String, beat: Number, from: Number, stands: Boolean, middle: Boolean,
});
