// The pump on the computer (docs/ui.md, "The pump on the computer"; the phones' PumpSession): while the `pump` topic
// holds a pump it covers the whole window, the rail with it, one stage at a time (stages.js, its end result.js), drawn
// from Rust's state and instants; the stage a change brings takes the keys and the focus (its primary), with the keys'
// half-second guard again, Enter (and Space where the game's presses it) pressing its primary also where a click left
// the focus on no control (`pressPrimary`), and a window a stage opened closes as the stage moves on. Every stage has
// the window's own full screen in its head, its toggle showing the window as it is now (`shell`'s `fullscreen_now`) and
// sent through the pump (`pump.fullscreen`), so the pump's end leaves a full screen it put on. The stages of a move are
// one page (axis.js): its figure plays from its Ready view through the countdown, the run and its count (one film, a
// set of reps' loop phased to its go from the countdown on), stopped once no stage holds it, and its line, its name and
// its number are the same elements throughout (`parts`). One stage changes into the next with the stage's cross-fade
// (lib/stage.js, slice 72) around those parts, which stand still: what leaves fades out behind what comes. Where the
// next stage gives the figure another room or dims it, it goes there in the fade's time (`glide`). While the window has
// lost the focus mid-pump (the `shell` topic's `focused`, Rust's), a veil says to click to control the pump, since the
// keys would reach the game; the clock and the voice run on under it.

import {get, intent, subscribe} from "../../lib/bridge.js";
import {still} from "../../lib/carry.js";
import {t} from "../../lib/copy.js";
import {MoveFigure, prepareOnce, releaseOnce} from "../../lib/figure.js";
import {focusView, pressesNothing} from "../../lib/focus.js";
import {mounted} from "../../lib/keys.js";
import {cover, isFront, register, toCover, uncover, whenStarted} from "../../lib/router.js";
import {change} from "../../lib/stage.js";
import {h, styled} from "../../kit/element.js";
import {partsOf} from "./axis.js";
import {done} from "./result.js";
import {asking, countdown, counting, longer, marking, pacing, ready, resting, running, saved} from "./stages.js";
import {more, move, pauseMenu} from "./windows.js";

const STAGES = {ready, countdown, running, asking, counting, longer, saved, marking, pacing, done, rest: resting};

/** The armour's reactions to what a pump won, by their films' names (the desk's `Reaction::figure`): which one the
 * Result shows (`pump.reaction`) is only known with it, so its last move's count readies them all. */
const REACTIONS = ["react_level", "react_color", "react_record", "react_done"]; // copy-lint: not shown (figures' names)

/** The parts of a pump no stage's fade cuts in two: the countdown and the run, whose figure is one film, and the count
 * and its pour, whose grains leave the number the count was set on. */
const PARTS = {countdown: "run", running: "run", counting: "count", saved: "count"};

/** A stage as its fade reads it: the pump, the part of it the stage belongs to and the move it is on. */
function shotOf(pump) {
	return {id: pump.id, part: PARTS[pump.stage] ?? pump.stage, move: pump.current};
}

/** Where a stage's figure stands on the window, and how clear it is: its square's box and its stage's opacity; none for
 * a stage with no figure. */
function standsAt(stageEl) {
	const holder = stageEl?.querySelector(".qp-stage-figure");
	if (!holder?.isConnected) return null;
	return {box: holder.square.getBoundingClientRect(), opacity: getComputedStyle(holder).opacity};
}

/** The stage's change (`motion.stage`) as a Web Animation's timing. */
function timing(el) {
	const css = getComputedStyle(el);
	return {duration: parseFloat(css.getPropertyValue("--qp-motion-stage-duration")) || 0,
		easing: css.getPropertyValue("--qp-motion-stage-easing").trim() || "ease"};
}

/** `el` comes from the box `from` to where it stands now, about its middle and to its height's scale; at once where it
 * stands as it stood. */
function travel(el, from) {
	const to = el.getBoundingClientRect();
	if (!from?.height || !to.height) return;
	const [dx, dy] = [from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2];
	const scale = from.height / to.height;
	if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01) return;
	// copy-lint: not shown (a CSS transform)
	el.animate([{transform: `translate(${dx}px, ${dy}px) scale(${scale})`}, {transform: "none"}], timing(el));
}

/** The figure in `holder` comes from where and how it stood (`from`, the leaving stage's `standsAt`) to its room here
 * over the stage's time on its curve; at once where it stands as it stood and under Reduce Motion. */
function glide(holder, from) {
	if (!holder || !from?.box.width || still.matches) return;
	const {opacity} = getComputedStyle(holder);
	if (opacity !== from.opacity) holder.animate([{opacity: from.opacity}, {opacity}], timing(holder));
	travel(holder.square, from.box);
}

/** The parts of a move that go on into the next stage leave their room behind them in the one that fades out, so
 * nothing in it moves as it goes. */
function leaveRooms(stageEl, parts) {
	for (const part of parts) {
		if (!stageEl?.contains(part)) continue;
		const {width, height} = part.getBoundingClientRect();
		part.replaceWith(styled(h("div", {class: part.className}), {"min-width": `${width}px`, height: `${height}px`}));
	}
}
// copy-lint: not shown (the cover's view id)
const COVER = "desk.pump";

/** Enter, or Space where the game's Space presses it (the stage's `space`: Start, and Switch sides on a side move's
 * first side; the game's Space never ends a move), on nothing a key presses (a click on the page's ground, its words or
 * its figure leaves the focus there, since a mouse click focuses no button in WebKit): the stage's primary, as with the
 * focus on it, as the game's keys need no focus (Panel.HandleKey; 2026-10-25, David: "also make start button like in
 * the addon startable (space or enter dont remember)"); nothing with Cmd, Ctrl or Alt, nor where the stage's primary is
 * its heading, which no key answers. Whether it took the key. */
function pressPrimary(stage, e) {
	if (e.metaKey || e.ctrlKey || e.altKey || !pressesNothing(e.target)) return false;
	if (e.key !== "Enter" && !(e.key === " " && stage?.space)) return false;
	const control = stage?.primary?.()?.control;
	if (!(control instanceof HTMLButtonElement)) return false;
	control.click();
	return true;
}

/** What makes a stage new: everything Rust sent of the pump but its busy state, the read-aloud button's state, the
 * countdown's digit, whether its reveal landed, the streak goal chosen on its Result and a move's pour as it goes on
 * (its landing, its rewards, its Back), which the stage on screen takes as it stands (so the countdown's Back and
 * read-aloud button keep the focus through its digits, and the pour plays on through its write). */
function keyOf(topic) {
	const pump = topic.pump;
	// a move's saved stage is one pour from its plan to Next: its own row's write changes the moves under it, its
	// earned summary, landing and Back follow through `update`
	if (pump.stage === "saved") {
		return JSON.stringify({pump: {id: pump.id, stage: pump.stage, current: pump.current, at: pump.saved?.at},
			locked: topic.locked_until});
	}
	// a reveal landed is the stage's own to take (`update`): Rust lands it by `landed` and by its `end`, brought to now
	// the streak day's number and the goals on offer are read live in Rust and taken by the stage as it stands too
	const day = pump.result?.streak;
	const result = day ? {...pump.result, streak: {...day, goal: null, steps: null}} : pump.result;
	return JSON.stringify({pump: {...pump, busy: false, guide: null, digit: null, goal: null, picks: 0, result,
		reveal: pump.reveal && {...pump.reveal, landed: false, end: null}}, locked: topic.locked_until});
}

register(COVER, () => {
	const page = h("qp-page", {class: "qp-pump"});
	const veil = h("qp-focus-veil", {message: t("desk.pump.focus"), hidden: true});
	let stage = null;
	let key = null;
	let shot = null;
	// the stage on the page is its pump's first here: the one a pump that opened itself came with (`typedOver`)
	let first = false;
	// the parts of the move on screen that stand through its stages (axis.js `partsOf`), by the move they are of
	let parts = null;
	let win = null;
	let raf = 0;
	let topic = get("pump");
	const told = new Set();
	const fullscreens = new Set();
	const figure = new MoveFigure();
	// the Result's reaction, one figure for the pump it is of
	let reaction = null;
	// the side the move on screen last ran on: Rust's `side` ends with the run, and its count, ask and pour keep it
	let ranOn = null;
	const view = {
		el: page,
		stops: [],
		primary: () => stage?.primary?.() ?? null,
		onKey: (e) => stage?.onKey?.(e) || pressPrimary(stage, e),
		// a pump that opened itself came in front of whatever the player was typing (the topic's `unasked`, on its
		// first Ready view): the stage it came with takes no key until the typing pauses (lib/keys.js `mounted`); a
		// stage the player's own step brought (a swap, Back) takes its keys as any does
		typedOver: () => first && Boolean(topic?.pump?.unasked),
	};

	const fullscreenWords = (on) => (on ? t("desk.pump.fullscreen.off") : t("desk.pump.fullscreen.on"));
	const ctx = {
		/** The move's one figure, which its stages hold from Ready through its count (qp-figure-stage `hold`). */
		figure,
		/** The line, the name and the number of the move on, one of each from its Ready view to its saved count. */
		parts(pump) {
			const m = pump.moves[pump.current];
			const of = [pump.id, pump.current, m.slot, m.move, pump.moves.length].join("/"); // copy-lint: not shown
			if (parts?.of !== of) parts = {of, ...partsOf(pump)};
			return parts;
		},
		/** The side the move's figure stands on: the running side, else the side the same move last ran on, so a side
		 * move's other side stays mirrored through its count and pour (Rapha, 2026-11-23). */
		side: (pump) => pump.side ?? (ranOn?.id === pump.id && ranOn.move === pump.current ? ranOn.side : null),
		/** The figure of pump `pump`'s reaction, one for its Result however often that is drawn, so its film plays once: a
		 * Result this page first draws once its reveal's gain is over (the window closed and opened again) finds it
		 * standing. */
		reaction(pump) {
			if (reaction?.id !== pump.id) {
				reaction?.figure.stop();
				reaction = {id: pump.id, figure: new MoveFigure()};
				if (!pump.reveal || pump.reveal.landed || Date.now() >= pump.reveal.counted) reaction.figure.stand();
			}
			return reaction.figure;
		},
		/** Opens a stage's window: the "···", How to do it, Pause's menu from its button `from`. */
		open(kind, from) {
			win?.close?.();
			if (kind === "more") win = more(topic.pump, ctx.open);
			else if (kind === "pause") win = pauseMenu(topic, from);
			else win = move(topic);
		},
		/** The full-screen toggle: the window's own as it is now, the choice remembered (`pump.fullscreen`). */
		fullscreen() {
			const on = Boolean(get("shell")?.fullscreen_now);
			const toggle = h("qp-quiet-button", {class: "qp-pump-full", label: fullscreenWords(on), "on:click": () => {
				intent("pump.fullscreen", {on: !get("shell")?.fullscreen_now}).catch(console.error);
			}});
			fullscreens.add(toggle);
			return toggle;
		},
		/** Whether the Result of pump `id` was said already (once each). */
		told(id) {
			if (told.has(id)) return true;
			told.add(id);
			return false;
		},
	};

	const draw = () => {
		raf = 0;
		if (stage?.frame?.(Date.now())) raf = requestAnimationFrame(draw);
	};

	const veiled = () => {
		const shell = get("shell");
		veil.hidden = !(topic?.pump && topic.pump.stage !== "done" && shell && !shell.focused);
	};

	const render = (next) => {
		topic = next;
		if (!topic.pump) return;
		if (topic.pump.side) ranOn = {id: topic.pump.id, move: topic.pump.current, side: topic.pump.side};
		const now = keyOf(topic);
		if (now === key && stage) {
			stage.update?.(topic.pump);
			if (!raf) draw();
			return;
		}
		key = now;
		win?.close?.();
		win = null;
		// Your setup over the pump stands only over its Ready view
		if (topic.pump.stage !== "ready") toCover();
		fullscreens.clear();
		const stood = standsAt(stage?.el);
		if (parts) leaveRooms(stage?.el, [parts.floor, parts.name, parts.number, parts.number.line]);
		stage = STAGES[topic.pump.stage](topic.pump, topic, ctx);
		if (!stage.el.contains(figure.el)) figure.stop();
		// the floating Result: the cover see-through, the page under the pump showing round its card
		page.classList.toggle("qp-pump-floating", Boolean(stage.floats));
		// the stage's change (slice 72, the phones' StageFade): within one part of a move (the countdown into its run,
		// the count into its pour) the next moment comes at once; another stage fades in, over the one that leaves
		// only where that one's words stay true, the same move's Ready view, its breather or its countdown and run,
		// around the parts that stand; any other stage leaves at once. The floating Result comes by its card's own
		// motion (resultFloatIn), with no fade of the stage over it
		const was = shot;
		shot = shotOf(topic.pump);
		first = !was || was.id !== shot.id;
		const same = Boolean(was) && was.id === shot.id && was.move === shot.move;
		const holder = same && stage.el.contains(figure.el) ? figure.el.closest("qp-figure-stage") : null;
		if (stage.floats || (same && was.part === shot.part)) {
			page.replaceChildren(stage.el, veil);
		} else {
			const under = same && (was.part === "ready" || was.part === "run" || was.part === "rest");
			const stays = same && parts ? [parts.floor, parts.name, parts.number, parts.number.line] : [];
			change(page, [stage.el, veil], [holder, ...stays.filter((part) => stage.el.contains(part)), veil], {under});
		}
		glide(holder, stood);
		// the last move's count readies the reactions' films; the Result on the page has taken its own by now, and an
		// expedition's rounds show none
		const last = topic.pump.current >= topic.pump.moves.length - 1;
		if (last && !topic.pump.expedition && !["ready", "countdown", "running", "done"].includes(topic.pump.stage)) {
			prepareOnce(REACTIONS, get("book")?.tint);
		} else {
			releaseOnce();
		}
		veiled();
		cancelAnimationFrame(raf);
		draw();
		// the keys and the focus only while the pump is in front: not before its cover placed it, nor under Your setup
		// its Settings opened over it (lib/router.js `over`), which keeps them
		if (isFront(view)) {
			mounted(view);
			focusView(view);
		}
	};

	view.stops.push(subscribe("pump", render), subscribe("shell", (shell) => {
		for (const toggle of fullscreens) toggle.label = fullscreenWords(shell.fullscreen_now);
		veiled();
	}), () => {
		cancelAnimationFrame(raf);
		win?.close?.();
		figure.stop();
		reaction?.figure.stop();
		releaseOnce();
	});
	return view;
});

whenStarted(() => {
	let covered = false;
	subscribe("pump", (topic) => {
		if (topic.pump && !covered) {
			covered = true;
			cover(COVER);
		} else if (!topic.pump && covered) {
			covered = false;
			uncover();
		}
	});
});
