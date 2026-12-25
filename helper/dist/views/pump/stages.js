// The pump's stages on the computer (docs/ui.md, "The pump on the computer"; the phones' PumpSession drawn once more):
// Ready with the move up next, the countdown, the running move, "Did you do the whole move?", the count set on the
// move's own number (slice 66; a counted set's form step since slice 42), a hold's "Could you have held longer?" after
// its Save (slice 52), a pose's "How close to the goal pose?", a steady move's "Did you keep that pace to the end?"
// (slice 42), and every move's pour with its rewards (slices 65 and 66), all on the pump's one axis (axis.js), and the
// breather of a timed pump; the pump's end is result.js. Each stage is {el (its head, body and foot), primary, space,
// onKey, frame, update}: the control its keys go to first (Space or Enter presses it; none where no key may answer),
// whether Space presses it with the focus on no control too (session.js `pressPrimary`: Start, Skip rest, Switch
// sides), its own keys (keys.js: Escape is Done on a running move and back to Ready from the countdown; the digits,
// Backspace, the arrows and the wheel edit the count), what it draws each frame from Rust's absolute instants (the
// clock, the line filling, an all-out window's part, the reveal), which decides nothing, and what it takes from the
// topic as it stands (the busy state, the read-aloud button's, the reveal's).

import {friendNumber} from "../../lib/beat.js";
import {intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {announce} from "../../lib/focus.js";
import {over} from "../../lib/router.js";
import {h} from "../../kit/element.js";
import {flyMs, shifted, turned} from "../../kit/qp-count-bar.js";
import {axis, button, guideButton, heard, howKey, settles, swapKey} from "./axis.js";
import {
	ANSWERS, amount, checkWords, countAsk, goalFacts, goalNumber, phase, question, runningFacts, savedRows, savedTag,
} from "./words.js";

/** How long "Go" shows in the number's place once a move runs, as on the phones and the watches (seconds). */
const GO_SHOWN = 1;

/** The padding over and under a saved row's words (pump.css `.qp-saved-rows qp-reward-row`). */
const ROW_PAD_PX = 4;

// Ready -------------------------------------------------------------------------------------------------------------

/** Ready's quiet words (2026-11-05, the game's bar: Panel.lua's Bank all, Skip, Pause and Settings): Bank all on a
 * match's pump while a move of its own is left, Bank the rest on a catch-up and once only a match pump's riders are
 * left (Rust's `bank`, slice 58: one click, no confirm), Close on every other pump, which ends it (`pump.end`: a pump
 * the player started owes nothing, call 4); the game's Skip on a rider (one click, since 2026-10-09); Pause, opening
 * its menu above it (`pauseMenu`); and Settings, Your setup over the pump (lib/router.js `over`), whose back returns to
 * the pump on its Ready view. */
function readyWords(pump, ctx) {
	const quiet = (label, act, props) => button("qp-quiet-button", label, act, props);
	const out = pump.bank
		? quiet(t(pump.bank === "it" ? "pump.ready.bank" : "pump.ready.bank.rest"), () => heard(intent("pump.bank")))
		: quiet(t("common.close"), () => heard(intent("pump.end")));
	const skip = pump.skip ? quiet(t("pump.unfinished.skip"), () => heard(intent("pump.skip")),
		{hint: t("pump.unfinished.skip.hint")}) : null;
	const pause = quiet(t("pump.ready.pause"), () => ctx.open("pause", pause), {menu: true});
	// its focus key brings the focus back to it as Your setup's back returns to a pump drawn again meanwhile
	const settings = quiet(t("pump.ready.settings"), () => over("desk.menu.setup"),
		{"data-focus-key": "pump:settings"});
	return [out, skip, pause, settings].filter(Boolean);
}

/** Ready (2026-10-24, David: "It should be like the addon. Just go right away in and show whats up next."): the move up
 * next, its goal in the number's place over what it counts and the record, How at the number's left and the first swap
 * at its right, under them what the goal needs said, how to stand and when to stop, and Start. How opens the move's
 * window, which holds the rest: both poses large, the steps, the tips, read aloud, why the goal is what it is, what the
 * move pays and the other swaps (windows.js `move`). While felt unwell locks pumps (a lock that came while the pump
 * waited), the rest's line and Close alone. */
export function ready(pump, topic, ctx) {
	const m = pump.moves[pump.current];
	const locked = topic.locked_until;
	const swap = swapKey(pump, topic);
	const primary = locked ? button("qp-primary-button", t("common.close"), () => heard(intent("pump.end")))
		: button("qp-primary-button", t("pump.ready.start"), () => heard(intent("pump.ready.start")),
			{state: pump.busy ? "busy" : "normal"});
	const s = axis(pump, ctx, {before: howKey(pump, ctx), after: swap.el, notes: true, pausable: true, press: primary,
		words: locked ? [h("p", {class: "qp-type-subtitle qp-pump-centre",
			text: t("pump.ready.locked", {time: time(locked)})})] : readyWords(pump, ctx)});
	s.number.mode = goalNumber(m);
	s.number.facts = goalFacts(m, friendNumber(pump, m.key));
	return {
		el: s.el,
		primary: () => primary,
		space: !locked,
		update(next) {
			if (!locked) primary.state = next.busy ? "busy" : "normal";
			swap.busy(next.busy);
		},
	};
}

// A timed pump's breather (slice 51) ----------------------------------------------------------------------------------

/** The breather between two rounds of a timed pump (2026-12-22; desk.expedition.round, the iPhone's BreatherView): the
 * next round's first move on its own stage as its Ready view opens it, so the player gets in place while the rest runs:
 * the figure over the round's line, the name, the seconds left as the number with Rest under it, the setup and the stop
 * line, the round to come in the head (expedition.js `tripLine`). Skip rest is the press (Space or Enter), End the
 * timed pump the quiet word; Escape answers nothing. Rust ends it, and only the number and the keys beside it change.
 * Ready's keys at the number's sides keep their room unseen, and the clock takes the place of Ready's number, smaller
 * where that is a count's (qp-stage-number fits it), so nothing moves as they come. Before the round is composed the
 * clock stands alone. */
export function resting(pump, topic, ctx) {
	const {until, seconds, next} = pump.expedition.rest;
	const skip = button("qp-primary-button", t("expedition.round.start"), () => heard(intent("expedition.next")));
	const kept = (key) => {
		key?.classList.add("qp-kept");
		return key;
	};
	const s = axis(pump, ctx, {before: kept(howKey(pump, ctx)), after: kept(swapKey(pump, topic).el), notes: true,
		pausable: true, press: skip,
		words: [button("qp-quiet-button", t("expedition.stop"), () => heard(intent("expedition.stop")))]});
	s.stage.classList.toggle("qp-stage-coming", next == null);
	s.number.says = t("expedition.rest");
	if (next != null) announce(t("expedition.rest.spoken", {seconds}));
	return {
		el: s.el,
		primary: () => skip,
		space: true,
		frame(now) {
			s.number.mode = {kind: "timed", total: seconds, left: Math.max(0, (until - now) / 1000)};
			return now < until;
		},
	};
}

// The countdown and the running move ---------------------------------------------------------------------------------

/** The countdown: the digit in the number's place (the first until it comes), a side move's side under it, else the
 * goal and the record it goes for; the figure playing where it will run (a set of reps' loop phased to its go from here
 * on, so the voice's count, and the count on the page where the voice counts, come as the figure finishes each rep).
 * Back and Escape are Back. */
export function countdown(pump, topic, ctx) {
	const m = pump.moves[pump.current];
	const guide = guideButton(pump);
	const s = axis(pump, ctx, {words: [guide.el]});
	s.number.says = pump.side === "first" ? t("pump.countdown.first")
		: pump.side === "other" ? t("pump.countdown.switch") : null;
	s.number.facts = runningFacts(m);
	const show = (digit) => (s.number.mode = {kind: "countdown", digit: digit ?? 5});
	show(pump.digit);
	return {
		el: s.el,
		primary: () => null,
		update(next) {
			guide.show(next.guide);
			show(next.digit);
		},
		onKey(e) {
			if (e.key !== "Escape") return false;
			heard(intent("pump.back"));
			return true;
		},
	};
}

/** The reps a set's figure has ended `ms` into its side's run, at most one set's most, by its count's rule (`rule`, the
 * move's `rep_count`: `beat` ms a loop, `ends` the ms in the loop each rep ends, the last the loop's, and `most`), a
 * rep ending at `ms` itself counted: the twin of Rust's `Beats::ended` (questpump-desk/src/pump/run.rs; Speech.lua countsBy), by
 * which the voice counts and the count step starts, kept here so no rep changes the `pump` topic. */
function ended(rule, ms) {
	const elapsed = Math.max(0, ms);
	const loops = Math.floor(elapsed / rule.beat);
	const into = elapsed - loops * rule.beat;
	return Math.min(rule.most, loops * rule.ends.length + rule.ends.filter((e) => e <= into).length);
}

/** The running move: in the number's place a timed side's time left (after Keep going its seconds run, counting up to
 * the full move), a hold's time held, a set of reps the voice counts its reps counted so far, from 0 at each side's go
 * (2026-10-13), any other set of reps its goal, else, with nothing to reach, its time, with "Go" alone for its first
 * second; the line under the figure fills with it where there is something to reach; under the number what the move
 * asks now (an all-out window's part, a side move's side), else its goal (Max set or One set without one) and record.
 * Done (Switch sides on a side move's first side) is the press, with Keep going among the words in a steady move's
 * last keep_going_s (slice 52; Space, which once pressed presses no Done); Escape and Enter are Done. */
export function running(pump, topic, ctx) {
	const m = pump.moves[pump.current];
	const done = button("qp-primary-button", pump.side === "first" ? t("pump.running.switch") : t("pump.running.done"),
		() => heard(intent("pump.done")));
	// a steady move's last keep_going_s while its time is under the full move's (slice 52): the clock runs on to it
	const keep = pump.keep_going ? button("qp-quiet-button", t("pump.running.keepgoing"),
		() => heard(intent("pump.keep"))) : null;
	const guide = guideButton(pump);
	const s = axis(pump, ctx, {words: [keep, guide.el], press: done});
	const goal = m.target.kind === "goal" ? m.target.value : null;
	s.number.facts = runningFacts(m);
	const mode = (ms) => {
		const elapsed = ms / 1000;
		if (pump.limit != null) {
			// after Keep going the seconds run, counting up to the full move (slice 52)
			return pump.kept ? {kind: "up", total: pump.limit, elapsed}
				: {kind: "timed", total: pump.limit, left: Math.max(0, pump.limit - elapsed)};
		}
		if (m.hold) {
			return {kind: "hold", elapsed, goal: m.target.kind === "time" ? m.target.value : null, record: m.record};
		}
		if (m.rep_count) return {kind: "count", reps: ended(m.rep_count, ms), goal};
		return goal == null ? {kind: "hold", elapsed} : {kind: "reps", goal};
	};
	return {
		el: s.el,
		primary: () => done,
		space: pump.side === "first",
		update: (next) => guide.show(next.guide),
		onKey(e) {
			// Keep going is Space, the game's bar's secondary key, while Enter stays Done; once pressed Space presses no
			// Done for the rest of the move, as the game's Space never ends one (Panel.HandleKey)
			if (keep && e.key === " ") {
				heard(intent("pump.keep"));
				return true;
			}
			if (pump.kept && e.key === " " && done.contains(e.target)) return true;
			if (e.key !== "Escape") return false;
			heard(intent("pump.done"));
			return true;
		},
		frame(now) {
			const ms = Math.max(0, now - pump.start);
			const elapsed = ms / 1000;
			s.number.go = elapsed < GO_SHOWN;
			s.number.says = phase(m, elapsed, pump.side);
			s.number.mode = mode(ms);
			s.floor.filled = s.number.done;
			return true;
		},
	};
}

// The asks after a move ----------------------------------------------------------------------------------------------

/** An ask after a move (the iPhone's AskStage): its question over its answers as rows of equal weight, one card in the
 * middle of the figure's room, the figure playing on dimmed behind it; what the move did in the number's place
 * (`mode`); no press. A row answers on a click or its key (`keys`, by the row) once the ask has settled (`settles`),
 * so the press that ended the move, pressed twice, never answers it; no key is a default answer, so Enter and Escape
 * answer nothing, and nothing is written before an answer. Back stands in the head. `facts` is the line under the
 * number, `says` stands in the words' room under it, which the question takes as its description (`described`). */
function ask(pump, ctx, {title, rows, keys = {}, mode, facts = runningFacts(pump.moves[pump.current]), says = null,
	described = null}) {
	const settled = settles();
	const heading = h("h2", {class: "qp-type-heading", tabindex: "-1", text: title, "aria-describedby": described});
	const card = h("div", {class: "qp-pump-ask"}, heading,
		h("qp-card", {rows: true, raised: true}, ...rows.map(([props, act]) => h("qp-row", {...props, trailing: "action",
			"on:click": settled(act)}))));
	const s = axis(pump, ctx, {over: card, middle: true, dim: true, says});
	s.number.mode = mode;
	s.number.facts = facts;
	s.floor.filled = s.number.done;
	return {
		el: s.el,
		primary: () => heading,
		onKey(e) {
			const act = keys[e.key];
			if (!act) return false;
			settled(act)();
			return true;
		},
	};
}

/** The rows of an ask whose answers carry a key: each its number and its words, `send` with its code on a click or
 * that key. */
function keyed(answers, send) {
	return {
		rows: answers.map(([key, code, words]) => [{step: key, heading: t(words)}, () => send(code)]),
		keys: Object.fromEntries(answers.map(([key, code]) => [String(key), () => send(code)])),
	};
}

/** A timed move Done before the ask's share of its time (2026-10-05): "Did you do the whole move?", the time it ran as
 * the number over its goal; no key answers it. */
export function asking(pump, topic, ctx) {
	const {seconds, full} = pump.asked;
	const answer = (whole) => () => heard(intent("pump.timed", {whole}));
	return ask(pump, ctx, {title: t("pump.timed.ask.title"), mode: {kind: "pour", landed: seconds, goal: full,
		seconds: true}, facts: null,
	rows: [[{heading: t("pump.timed.ask.yes")}, answer(true)], [{heading: t("pump.timed.ask.no")}, answer(false)]]});
}

/** The whole time of a move that ran it. */
function whole(m) {
	return {kind: "pour", landed: m.seconds ?? 0, seconds: true};
}

/** The goal pose's sentence, which the question names as its description. */
const GOAL_ID = "qp-pump-goal";

/** A pose whose move asks ran its whole time (2026-10-09, David: "Reached the mark was very unclear. Think through a
 * better ask. Maybe 4 options or so"; 2026-10-14: "whats to achieve, the "mark" (please rename for clarity), is not
 * very clear"): the question over the four answers from Perfect down, each on the key of its code, 4 Perfect to 1 Not
 * yet, so a stray 1 is the lowest answer, and the goal pose's sentence in the words' room under the number. */
export function marking(pump, topic, ctx) {
	const goal = pump.marking.mark;
	const says = goal ? h("p", {class: "qp-stage-says", id: GOAL_ID},
		h("span", {class: "qp-type-small", text: t("ladders.mark")}), h("span", {text: goal})) : null;
	return ask(pump, ctx, {title: t("pump.mark.ask.title"), mode: whole(pump.moves[pump.current]), says,
		facts: runningFacts(pump.moves[pump.current], true),
		described: goal ? GOAL_ID : null,
		...keyed(ANSWERS.map(([code, words]) => [code, code, words]),
			(answer) => heard(intent("pump.mark", {answer})))});
}

/** The pace ask's answers, each its key, its code (Core.lua ns.Enum.pace) and its words (slice 52: Yes, easily, Yes,
 * just, I eased off). */
const PACES = [[1, 3, "pump.pace.easily"], [2, 1, "pump.pace.held"], [3, 2, "pump.pace.eased"]];

/** A steady move whose slot asks its pace ran its whole time (slice 42; since slice 52 where the steady ledger asks,
 * once a pump, and after every Long Haul; the cadence lines set the pace by the talk test); the answer goes in the
 * move's row. */
export function pacing(pump, topic, ctx) {
	return ask(pump, ctx, {title: t("pump.pace.title"), mode: whole(pump.moves[pump.current]), facts: null,
		...keyed(PACES, (answer) => heard(intent("pump.pace", {answer})))});
}

/** The hold ask's answers, each its key, its code (Core.lua ns.Enum.longer) and its words. */
const LONGER = [[1, 1, "pump.hold.ask.no"], [2, 2, "pump.hold.ask.little"], [3, 3, "pump.hold.ask.lot"]];

/** A fresh hold of a Stamina Ledger ladder whose Save the ledger asks about (slice 52, Progress.lua ns.HoldAsk): the
 * seconds set stay in the number's place, and the hold is saved with its answer, nothing before it. */
export function longer(pump, topic, ctx) {
	const c = pump.count;
	return ask(pump, ctx, {title: t("pump.hold.ask.title"),
		mode: {...against(pump.moves[pump.current], c), kind: "set", count: c.from, record: c.chip},
		...keyed(LONGER, (answer) => heard(intent("pump.longer", {answer})))});
}

// A move saved: its pour ---------------------------------------------------------------------------------------------

/** How high a grain's path rises over the straight line from the number to the bar (px). */
const GRAIN_RISE = 40;

/** A grain from the number (`from`) into its unit's place on the bar (`to`), flying `fly` ms from `delay` ms from now
 * (a negative delay starts it part way, as a late frame finds it). */
function grain(layer, from, to, fly, delay) {
	const el = h("i", {class: "qp-pour-grain", "aria-hidden": "true"});
	layer.append(el);
	const mid = {x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - GRAIN_RISE};
	el.animate([{transform: shifted(from.x, from.y, turned(0)), opacity: 0},
		{transform: shifted(from.x, from.y, turned(0)), opacity: 1, offset: 0.1},
		{transform: shifted(mid.x, mid.y, turned(180)), offset: 0.5},
		{transform: shifted(to.x, to.y, turned(360)), opacity: 0.3}],
	{duration: Math.max(1, fly), delay, easing: "cubic-bezier(0.45, 0, 0.7, 1)", fill: "both"})
		.onfinish = () => el.remove();
}

/** Where the nth grain leaves the number: along its figures' top, in the window's px. */
function leaves(number, n) {
	const r = number.getBoundingClientRect();
	return {x: r.left + r.width * (0.35 + 0.3 * ((n * 0.618) % 1)), y: r.top + r.height * 0.15};
}

/** A move saved (slice 65's hold, every move since slice 66, `desk.pump.saved`; the phones' pump.saved), on the count's
 * own stage, whose figure, name and number stand where they stood: the CountBar in the line's place under the figure,
 * dimmed while what the move saved (a set of reps' reps, a hold's seconds, a counted set's clean reps, a timed move's
 * seconds) leaves the number one grain a unit for its place on the bar, the number counting each as it lands, gold
 * with New record once past the record, or with First record once the row is written, and the top's flash and sparks;
 * then, where the save opened a step, the StepReveal alone on the stage, the figure, the bar, the name and the number
 * aside until it folds, its hero flying at once to its unlock row's tile, which pops and shines, the finished move's
 * figure whole again only once it has landed; the bar keeping what the set did, and what the set brought, centred
 * under the number down to the press, laid in its places at once and shown one by one (so no row moves as the next
 * comes; a list longer than its room scrolls in it), the next move coming by itself the game's record_hold_s after
 * them, or after the last window over the stage closed, never under one (Rust's `Pour::goes_on_at`; Rapha,
 * 2026-11-04). `Next: {move}` (Finish on the pump's last move) is the press from the first frame (Enter), filling from
 * its leading edge over the wait before the move goes on by itself (Rust's `goes_on`; Rapha, 2026-11-11); a click on
 * the stage lands one stage (the pour, then the reveal); Back and Escape take the move back to its Ready view, nothing
 * saved, while the pour runs. Rust plans every instant and plays the sounds; under Reduce Motion the end state at
 * once. */
export function saved(pump, topic, ctx) {
	let s = pump.saved;
	const settled = settles();
	const bar = h("qp-count-bar", {class: "qp-saved-bar"});
	bar.bar = s.bar;
	const rows = h("div", {class: "qp-saved-rows"});
	const list = h("div", {class: "qp-saved-list"}, rows);
	const room = h("div", {class: "qp-saved-room"});
	const next = button("qp-primary-button", s.next ? t("pump.saved.next", {move: s.next}) : t("pump.saved.finish"),
		settled(() => heard(intent("pump.saved.next"))));
	const {el, stage, number, back} = axis(pump, ctx, {bar, dim: true, still: true, press: next});
	const layer = h("div", {class: "qp-pour-layer", "aria-hidden": "true"});
	stage.classList.add("qp-saved");
	stage.append(room, list, layer);
	stage.addEventListener("click", settled(() => heard(intent("pump.saved.land"))));
	/** The list fades out toward an edge it runs past, never cut by it; past a row's own padding, which cuts no word. */
	const edges = () => {
		const {scrollTop, scrollHeight, clientHeight} = list;
		list.toggleAttribute("data-above", scrollTop > ROW_PAD_PX);
		list.toggleAttribute("data-below", scrollHeight - clientHeight - scrollTop > ROW_PAD_PX);
	};
	list.addEventListener("scroll", edges, {passive: true});
	const {top, seconds} = s.bar;
	let poured = 0;
	let flashed = false;
	let reveal = null;
	let folded = false; // the reveal has folded, what stood on the stage coming back
	let shownRows = 0;
	let laid = null;
	let rowEls = [];
	let said = false;
	if (matchMedia("(prefers-reduced-motion: reduce)").matches && !s.landed) {
		heard(intent("pump.saved.land", {still: true}));
	}
	const landedCount = (now) => (s.landed ? s.value : s.starts.filter((at) => at + s.fly <= now).length);
	/** Every row laid in its place, unseen, before the first one's turn, so no row moves as the others come in. */
	const layRows = () => {
		if (rowEls.length) return;
		rowEls = laid.map((row) => {
			const r = h("qp-reward-row", {waits: true});
			r.reward = row.reward;
			r.move = row.move;
			return r;
		});
		rows.replaceChildren(...rowEls);
		edges();
	};
	const showRows = (now) => {
		stage.classList.remove("qp-dimmed");
		layRows();
		while (shownRows < rowEls.length && now >= laid[shownRows].at) {
			rowEls[shownRows].waits = false;
			rowEls[shownRows].shown = true;
			// where the room holds fewer rows than came, the newest is in view
			rowEls[shownRows].scrollIntoView({block: "nearest"});
			shownRows += 1;
		}
		if (!said && shownRows >= Math.min(1, laid.length)) {
			said = true;
			announce([number.won() ? number.line.textContent : null, ...rowEls.flatMap((row) => row.spoken())]
				.filter(Boolean).join(". "));
		}
	};
	/** The reveal's own unlock row, whose tile its hero folds into (the first unlock where none names its move). */
	const unlockRow = () => {
		const unlocks = rowEls.filter((row) => row.reward?.kind === "unlock");
		const hero = s.earned?.reveal?.hero?.key;
		return unlocks.find((row) => hero != null && row.move?.key === hero) ?? unlocks[0] ?? null;
	};
	/** The reveal's words leave and its hero flies to its row's tile, whose place is known before its turn (at once
	 * where the reveal landed, or no row is its own); the figure comes back once it has landed. */
	const fold = (landed) => {
		reveal.leave();
		stage.classList.replace("qp-revealing", "qp-revealed");
		const back = () => stage.classList.remove("qp-revealed");
		const row = landed ? null : unlockRow();
		const tile = row?.querySelector("qp-move-tile");
		if (!tile) {
			reveal.fold(null, back);
			return;
		}
		row.scrollIntoView({block: "nearest"});
		const caught = row.catches(flyMs());
		reveal.fold(tile.getBoundingClientRect(), () => {
			caught();
			back();
		});
	};
	return {
		el,
		primary: () => next,
		update(nextPump) {
			s = nextPump.saved ?? s;
			back.hidden = !nextPump.back;
		},
		onKey(e) {
			if (e.key !== "Escape" || s.landed) return false;
			// as Back's click: an Escape right behind the Save never drops the pour
			settled(() => heard(intent("pump.back")))();
			return true;
		},
		frame(now) {
			// Next fills over the wait before the move goes on by itself, empty while that is not known
			const [from, to] = s.goes_on ?? [];
			next.progress = s.goes_on ? Math.min(1, Math.max(0, (now - from) / Math.max(1, to - from))) : null;
			const waits = s.goes_on != null && now < to;
			const started = s.landed ? s.value : s.starts.filter((at) => at <= now).length;
			// the grains that have left and not yet flown, each once
			if (s.landed) layer.replaceChildren();
			else {
				for (; poured < started; poured += 1) {
					grain(layer, leaves(number, poured), bar.slot(poured + 1), s.fly, s.starts[poured] - now);
				}
			}
			const held = landedCount(now);
			number.mode = {kind: "pour", landed: held, best: s.record, seconds};
			bar.held = held;
			if (!flashed && top != null && held >= top) {
				flashed = true;
				if (!s.landed) bar.flash();
			}
			const e = s.earned;
			if (!e) return !s.landed || waits;
			if (!laid) {
				laid = savedRows(e, s.bar);
				number.tag = savedTag(e);
			}
			const r = e.reveal;
			if (r && !reveal && !folded && !r.landed) {
				reveal = h("qp-step-reveal");
				stage.classList.add("qp-revealing");
				room.append(reveal);
				reveal.reveal = r;
				reveal.play();
			}
			if (r && !folded && (r.landed || now >= r.folds)) {
				folded = true;
				layRows();
				if (reveal) fold(r.landed);
			}
			if (!r || folded) showRows(now);
			const last = laid.at(-1)?.at ?? 0;
			return shownRows < rowEls.length || now < last || !s.landed || waits;
		},
	};
}

// The count, set on the number (slice 66)
// ------------------------------------------------------------------------------

/** What the count is measured against: the move's goal (its count or its hold's seconds), and whether it counts
 * seconds. */
function against(m, c) {
	const goal = m.target.kind === "goal" || (m.target.kind === "time" && m.hold) ? m.target.value : null;
	return {goal, seconds: c.hold};
}

/** A loaded move's weight box (the kg mode's stepper: `load_box_step` steps or a kettlebell's sizes, typing "." or
 * ","), under the number in a wide window and over the figure's foot in a narrow one (pump.css), at the weight typed
 * before a check, else the plan or the start range's low end (`first`), empty once the player clears it for no weight;
 * none on any other move. */
function weightBox(c) {
	if (!c.kg) return null;
	const words = t(c.kg.each ? "pump.count.kg.each" : "pump.count.kg");
	const box = h("qp-stepper", {decimal: true, value: c.kg.from, first: c.kg.first, most: c.kg.most,
		stride: c.kg.step, "unit-one": words, "unit-other": words, label: words});
	box.sizes = c.kg.sizes;
	return box;
}

/** The answers of a counted set's form step in their order, each its code (Core.lua ns.Enum.answer: 0 Yes, to the end)
 * and its words (Not all out since slice 53). */
const FORMS = [[0, "pump.count.clean.end"], [1, "pump.count.slipped"], [2, "pump.count.notallout"]];

/** What stands in the words' room while the count is set: its question (`text`, none on the form step, whose card asks
 * it), and while the count stands at its most why it goes no further: half again what the app counted
 * (`pump.count.cap`, slice 66; Rapha, 2026-11-04: "with explanation") or the number a set of reps has to beat
 * (`pump.count.cap.goal`), whichever set it, else one set's most in the game's words; none where the floor of what
 * counts sets the most (Rust's `count_view`). While "Is that right?" asks (`check`, words.js `checkWords`) its line
 * stands there instead, one question at a time, sized by its length so it keeps to two lines (pump.css) and nothing
 * moves as it comes. */
function countSays(c, text) {
	const max = c.cap && amount(c.cap.max, c.hold);
	const capped = c.cap?.goal != null ? t("pump.count.cap.goal", {max, goal: amount(c.cap.goal, c.hold)})
		: c.cap && t("pump.count.cap", {max, counted: amount(c.cap.counted, c.hold)});
	const most = capped || c.max_line;
	const el = h("p", {class: "qp-stage-says"});
	return {el, show(value, check) {
		el.textContent = check?.line ?? (most && value >= c.most ? most : text) ?? "";
		el.classList.toggle("qp-stage-check", Boolean(check));
		el.style.setProperty("--qp-check-length", el.textContent.length);
	}};
}

/** The count on the move's number: the Stepper whose value the StageNumber shows (its `dial`), − and + at its sides,
 * from where the count step starts (the reps the figure ended by Done, a hold's stopwatch, the weaker side's; none on a
 * counted set), at most `most` (half again what the app counted or a set of reps' number to beat where that binds,
 * Rust's `count_cap`), the line under it saying New record past the record. */
function countOf(m, c, number, props) {
	const measured = against(m, c);
	const stepper = h("qp-stepper", {class: "qp-stage-count", value: c.from, least: 0, most: c.most,
		unit: c.hold ? "seconds" : "reps", record: c.chip, ...props});
	stepper.dial = {number, mode: (count) => ({...measured, kind: "set", count, record: stepper.record,
		clean: m.counted})};
	return stepper;
}

/** The two presses that take turns in one place: Save, and "Is that right?"'s Yes. */
function presses(...list) {
	return h("div", {class: "qp-pump-turns"}, ...list.filter(Boolean));
}

/** A counted set's form step (slice 42, 2026-10-16; David: "The count in a time is not accurate enough and individual.
 * It should not actually be used to advance"; the phones' pump.count counted, the game's counted Result): "All out and
 * clean?" (slice 53) over its three answers in the figure's room, Yes, to the end, Form slipped and Not all out, each
 * saving the set with the optional clean count the number holds, from "–" (0: no count, read "Not counted"), on a click
 * once the step has settled (`settles`; the digits and Backspace type the count wherever the focus stands, as the
 * game's do: keys 1-3 took the answers until 2026-11-04, so a typed 24 saved Form slipped). A count far from the best
 * asks "Is that right?" under the number, the answers gone and the figure whole while it asks, its Yes sending the
 * count with the answer it was given, and Change it, Enter pressing that Yes. No press while it does not ask: Enter
 * and Escape answer nothing. No "Done without a count" either (windows.js): only an answer saves a counted set. */
function formStep(pump, topic, ctx) {
	const m = pump.moves[pump.current];
	const c = pump.count;
	const {number, floor} = ctx.parts(pump);
	const stepper = countOf(m, c, number, {label: t("pump.count.clean.label"), none: t("pump.count.none")});
	const check = c.check ? checkWords(c.check) : null;
	const send = (value, answer) => heard(intent("pump.count", {value, answer}));
	const settled = settles();
	const rows = FORMS.map(([answer, words]) => h("qp-row", {heading: t(words), trailing: "action",
		"on:click": settled(() => send(stepper.value ?? 0, answer))}));
	const heading = h("h2", {class: "qp-type-heading", tabindex: "-1", text: countAsk(c)});
	const answers = h("div", {class: "qp-pump-ask"}, heading, h("qp-card", {rows: true, raised: true}, ...rows));
	const says = countSays(c, null);
	const yes = check ? button("qp-primary-button", check.yes, settled(() => send(c.check.value, c.check.answer))) : null;
	const change = c.check ? button("qp-quiet-button", c.change, () => heard(intent("pump.count.clear"))) : null;
	const guide = guideButton(pump);
	const {el, stage} = axis(pump, ctx, {over: h("div", {}, answers), middle: true, dim: true, count: stepper,
		says: says.el, words: [change, guide.el], press: yes});
	number.facts = runningFacts(m);
	let fresh = true; // the count the step started from: the first digit typed replaces it
	let asking = false;
	const settle = () => {
		const value = stepper.value ?? 0;
		floor.filled = number.done;
		const was = asking;
		asking = Boolean(c.check) && value === c.check.value;
		says.show(value, asking ? check : null);
		// the focus on the answers moves to the Yes that takes their place, and back
		const held = [yes, change, ...rows].some((x) => x?.contains(document.activeElement));
		for (const x of [yes, change]) if (x) x.hidden = !asking;
		// the check stands under the number, the figure whole over it
		answers.hidden = asking;
		stage.classList.toggle("qp-dimmed", !asking);
		if (asking !== was && held) (asking ? yes : rows[0]).focus({preventScroll: true});
	};
	stepper.addEventListener("qp-change", settle);
	settle();
	return {
		el,
		primary: () => (asking ? yes : heading),
		update(next) {
			guide.show(next.guide);
			settle();
		},
		onKey(e) {
			const typing = stepper.contains(document.activeElement);
			// while "Is that right?" asks, Enter on the count presses its Yes, as the count's does (on a − or + it
			// steps)
			if (asking && e.key === "Enter" && stepper.control.contains(document.activeElement)) {
				yes.control.click();
				return true;
			}
			const types = typing || !asking;
			if (types && /^[0-9]$/.test(e.key)) {
				if (fresh) stepper.set(Number(e.key));
				else stepper.type(Number(e.key));
				fresh = false;
				return true;
			}
			if (types && e.key === "Backspace") stepper.erase();
			else if (e.key === "ArrowUp" || e.key === "ArrowRight") stepper.step(1);
			else if (e.key === "ArrowDown" || e.key === "ArrowLeft") stepper.step(-1);
			else return false;
			fresh = false;
			return true;
		},
	};
}

/** An app pump's count, and since 2026-10-12 a catch-up's for a move the engine dosed (the game's result view), set on
 * the move's own number since slice 66 (Rapha, 2026-11-04: "maybe just in the circle adjust the times and reps etc.
 * instead of new screen (its bad ux anyways)"): Done keeps the figure on its line and stops the clock, − and + come at
 * the number's sides (the digits, Backspace, the arrows and the wheel step and type it; the first digit replaces the
 * count it started from), the line under it saying New record past the record, the question in the words' room; a
 * counted set's form step (`formStep`, slice 42). On a loaded move the weight box stands under the number in a wide
 * window and over the figure's foot in a narrow one, the figure dimmed behind it there (the keys go to it while it has
 * the focus; "." or "," move it there; "Don't know the weight" beside it while it holds one), with what Save keeps with
 * a weight ("16 reps with 11 kg"). A count (or a weight)
 * far from the record asks "Is that right?": its line in the question's place, its Yes in Save's and Change it in
 * "Could not do one"'s while the number and the box hold the count it asks about, nothing else moving; a new count
 * there takes Save back (the phones' CountStep.changed()), which sends that count to be checked again. Save never takes
 * 0 on a first max set. Enter is the press. New record shows on a count past the reps record, but not with a weight on
 * a move with a weighted record, a score the reps alone cannot tell. */
export function counting(pump, topic, ctx) {
	if (pump.count.question === "form") return formStep(pump, topic, ctx);
	const m = pump.moves[pump.current];
	const c = pump.count;
	const {number, floor} = ctx.parts(pump);
	const stepper = countOf(m, c, number, {label: question(c)});
	const weight = weightBox(c);
	// "Don't know the weight" beside the box while it holds a weight (David, 2026-11-06: "there should be a "dont
	// know weight" option here"): it empties the box, so Save keeps the reps alone; − or + brings the planned weight
	// back
	const unknown = weight ? button("qp-quiet-button", t("pump.count.kg.unknown"), () => {
		weight.clear();
		weight.focus({preventScroll: true});
	}) : null;
	const says = countSays(c, countAsk(c));
	const check = c.check ? checkWords(c.check) : null;
	// the count comes on the press that ended the move (its Done, which Enter is while it runs) and starts at a count of
	// its own (a hold's stopwatch, the voice's reps), and "Is that right?" comes on the press of Save: Save, Yes and
	// Could not do one answer once it has settled, so that press pressed twice never answers them, as the phones' foot
	const settled = settles();
	const count = (value, load) => settled(() => heard(intent("pump.count", {value: value(), load: load() ?? null})));
	const save = button("qp-primary-button", t("pump.count.save"), count(() => stepper.value, () => weight?.value));
	const couldNot = c.could_not
		? button("qp-quiet-button", c.could_not, settled(() => heard(intent("pump.count.couldnot")))) : null;
	const yes = check ? button("qp-primary-button", check.yes, count(() => c.check.value, () => c.check.load)) : null;
	const change = c.check ? button("qp-quiet-button", c.change, () => heard(intent("pump.count.clear"))) : null;
	const guide = guideButton(pump);
	const over = weight ? h("div", {class: "qp-pump-weight"}, h("div", {class: "qp-weight-line"}, weight, unknown))
		: null;
	const {el} = axis(pump, ctx, {over, dim: Boolean(weight), count: stepper, says: says.el,
		words: [change, couldNot, guide.el], press: presses(yes, save)});
	number.facts = runningFacts(m);
	let fresh = true; // the count the step started from: the first digit typed replaces it
	let freshWeight = true; // so the weight planned
	let busy = pump.busy;
	let asking = false;
	const offered = stepper.value ?? 0; // the count the step started from, before the player counts
	const settle = () => {
		const value = stepper.value ?? 0;
		const load = weight?.value ?? null;
		// only while nothing is counted; its room kept, so Save stands still
		couldNot?.classList.toggle("qp-kept", value !== 0 && value !== offered);
		// its room kept, so the box stands still
		unknown?.classList.toggle("qp-kept", load == null);
		stepper.record = load != null && c.kg?.top ? null : c.chip;
		floor.filled = number.done;
		const was = asking;
		asking = Boolean(c.check) && stepper.value === c.check.value && load === (c.check.load ?? null);
		says.show(value, asking ? check : null);
		// the focus on the foot's answers moves to the primary that takes their place, so Enter presses it
		const held = [yes, change, save, couldNot].some((el) => el?.contains(document.activeElement));
		for (const el of [yes, change]) if (el) el.hidden = !asking;
		for (const el of [save, couldNot]) if (el) el.hidden = asking;
		// Save disabled at 0 on a max set would drop its focus to the page: the number keeps it
		if (c.max_set && value === 0 && save.contains(document.activeElement)) stepper.control.focus({preventScroll: true});
		save.state = c.max_set && value === 0 ? "disabled" : busy ? "busy" : "normal";
		if (asking !== was && held) (asking ? yes : save).focus({preventScroll: true});
	};
	stepper.addEventListener("qp-change", settle);
	weight?.addEventListener("qp-change", settle);
	settle();
	/** A key in the weight box: digits and the point type (the first replaces the weight planned), Backspace erases,
	 * the arrows step. */
	const weightKey = (e) => {
		const point = e.key === "." || e.key === ",";
		if (/^[0-9]$/.test(e.key) || point) {
			if (freshWeight) weight.clear();
			if (point) weight.point();
			else weight.type(Number(e.key));
		} else if (e.key === "Backspace") weight.erase();
		else if (e.key === "ArrowUp" || e.key === "ArrowRight") weight.step(1);
		else if (e.key === "ArrowDown" || e.key === "ArrowLeft") weight.step(-1);
		else return false;
		freshWeight = false;
		return true;
	};
	return {
		el,
		primary: () => (asking ? yes : save),
		update(next) {
			busy = next.busy;
			guide.show(next.guide);
			settle();
		},
		onKey(e) {
			// Enter on the count or the weight presses the primary, as it would from it (the game's Enter saves the
			// count in its box); on a − or + it steps, the button's own
			if (e.key === "Enter" && [stepper, weight].some((box) => box?.control.contains(document.activeElement))) {
				(asking ? yes : save).control.click();
				return true;
			}
			// the weight box takes the keys while it has the focus; a decimal point anywhere moves the focus there
			if (weight && (e.key === "." || e.key === ",") && !weight.contains(document.activeElement)) {
				weight.focus({preventScroll: true});
			}
			if (weight?.contains(document.activeElement)) return weightKey(e);
			if (/^[0-9]$/.test(e.key)) {
				if (fresh) stepper.set(Number(e.key));
				else stepper.type(Number(e.key));
				fresh = false;
				return true;
			}
			if (e.key === "Backspace") stepper.erase();
			else if (e.key === "ArrowUp" || e.key === "ArrowRight") stepper.step(1);
			else if (e.key === "ArrowDown" || e.key === "ArrowLeft") stepper.step(-1);
			else return false;
			fresh = false;
			return true;
		},
	};
}
