// The pump's words on the computer (docs/plan.md slice 35): the phones' keys, named here by their literals so the copy's
// lint finds each one, and the values the `pump` topic carries put into them (a hold's count as a clock, a count with
// the computer's digit grouping, a weight in kg from its tenths). The game's own words come from Rust already filled
// in, but for a count typed with a weight, whose amounts these fill in.

import {beatValue} from "../../lib/beat.js";
import {t} from "../../lib/copy.js";
import {kg} from "../../lib/format.js";
import {rewardWords} from "../../kit/qp-reward-row.js";
import {fill} from "../hero/words.js";

/** The answers to "How close to the goal pose?" in the ask's order, each its code (Core.lua ns.Enum.mark) and its
 * word alone (2026-10-22): the pump's ask (each on the key of its code, 4 Perfect to 1 Not yet, as the game's) and
 * Correct a count's pose (slice 44). */
export const ANSWERS = [
	[4, "pump.mark.ask.perfect"],
	[3, "pump.mark.ask.good"],
	[2, "pump.mark.ask.okay"],
	[1, "pump.mark.ask.notyet"],
];

/** Seconds as a clock, m:ss (every hold's time and a timed move's). */
export function clock(seconds) {
	const s = Math.max(0, Math.floor(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A count as the move keeps it: a hold's seconds as a clock, else the number in the computer's digits. */
export function amount(value, hold) {
	return hold ? clock(value) : new Intl.NumberFormat().format(value);
}

/** A set with a weight (tenths of a kg), as every record and set place says it: "11 kg × 16", "6 kg each × 12". */
export function lifted(load, reps, each) {
	return t(each ? "kit.record.load.each" : "kit.record.load", {kg: kg(load), reps});
}

/** The record a pump's move names (its Ready view, its window): a loaded move's weighted record ("10 kg × 20"), else
 * its count (a hold's as a clock, a counted set's best clean count); none without one. */
export function recordWords(m) {
	if (m.load?.top) return lifted(m.load.top.load, m.load.top.reps, m.load.each);
	return m.record == null ? null : amount(m.record, m.hold);
}

/** What the player finished (a key of contract/kinds.json) as Start a pump names it, or the Quick pump; a key this
 * build has no words for shows as it is. */
export function kindName(key) {
	switch (key) {
		case "quest": return t("pump.kind.quest");
		case "match": return t("pump.kind.match");
		case "level": return t("pump.kind.level");
		case "boss": return t("pump.kind.boss");
		case "stream": return t("pump.kind.stream");
		case "work": return t("pump.kind.work");
		case "quick": return t("pump.quick");
		default: return key;
	}
}

/** The sizes of an app pump, Light · Balanced · Extreme, as the Segmented takes them (tiers 1 to 3). */
export function sizes() {
	return [
		{value: "1", label: t("pump.size.small")},
		{value: "2", label: t("pump.size.normal")},
		{value: "3", label: t("pump.size.big")},
	];
}

/** The Result's press: a work pump's Back to work, which brings the app that was in front back (`pump.back`, slice
 * 67: on the computer alone); a move pump returns where it started (the ladder's page, the move's window or page, the
 * list); any other pump's Done. */
export function continueWords(pump) {
	if (pump.back) return t("desk.pump.done.work");
	switch (pump.what === "move" ? pump.from?.place : null) {
		case "ladder": return t("pump.done.back.ladder");
		case "move": return t("pump.done.back.move");
		case "list": return t("pump.done.back.list");
		default: return t("common.done");
	}
}

/** The goal in the number's place (kit/qp-stage-number.js; the iPhone's PumpGoal.number): a count to reach, a time, or
 * the word of a set with no count to reach, Max set or One set. */
export function goalNumber(m) {
	const {kind, value} = m.target;
	switch (kind) {
		case "goal": return {kind: "reps", goal: value ?? 0};
		case "time": case "allout": return {kind: "timed", total: value ?? 0, left: value ?? 0};
		case "max": return {kind: "word", word: t("kit.maxset")};
		default: return {kind: "word", word: t("kit.set")};
	}
}

/** Facts on one line, a middle dot between them; none for none. */
function facts(...parts) {
	return parts.filter(Boolean).join(" · ") || null;
}

/** The record a move's goal is measured against, in the line under its number; none without one. */
function recordFact(m) {
	const record = recordWords(m);
	return record ? t("kit.stage.record", {record}) : null;
}

/** A max set's own words: as many as the form holds, up to the count that is enough where its step has a top. */
function mostFact(m) {
	if (m.top == null) return m.hold ? t("kit.stage.max.hold") : t("kit.stage.max");
	return m.hold ? t("kit.stage.max.hold.top", {time: clock(m.top)}) : t("kit.stage.max.top", {top: m.top});
}

/** The line under the goal before Start (the iPhone's PumpGoal.facts): what the number counts, the weight planned, the
 * record: "reps or more with 11 kg · record 10 kg × 12", "each side · record 0:45", a max set's "up to 25 clean reps",
 * a steady move's pace in words. On the move a friend's link opened, `beat`, the friend's number (lib/beat.js),
 * stands in the record's place: "up to 25 clean reps · Your friend: 18". */
export function goalFacts(m, beat = null) {
	const side = m.sides ? t("kit.stage.side") : null;
	const asked = {
		goal: () => (m.sides ? t("kit.stage.reps.side") : t("kit.stage.reps")),
		time: () => (m.pace != null ? paceLine(m.pace) : side),
		max: () => mostFact(m),
		allout: () => t("pump.phase.count"),
		set: () => side,
	}[m.target.kind]?.();
	const load = m.load?.plan == null ? null
		: t(m.load.each ? "kit.stage.load.each" : "kit.stage.load", {kg: kg(m.load.plan)});
	return facts([asked, load].filter(Boolean).join(" "),
		beat == null ? recordFact(m) : t("beat.ready", {value: beatValue(beat, m.hold)}));
}

/** The line under the number while the move runs, and under its count as it is set (the iPhone's PumpGoal.running): the
 * goal, or on a set of no goal what the count is, and the record; a timed move's as on its Ready view, its pace. A move
 * that `ran` its whole time says no goal, which its number is. */
export function runningFacts(m, ran = false) {
	const {kind, value} = m.target;
	if (kind === "time" && !m.hold) return goalFacts(m);
	if (kind === "time" && ran) return recordFact(m);
	const goal = kind === "goal" ? t("kit.sweep.goal.reps", {count: value})
		: kind === "time" && m.hold ? t("kit.sweep.goal", {time: clock(value)}) : null;
	return facts(goal ?? countWord(m), recordFact(m));
}

/** What a set of no goal counts: a counted set's clean reps, a max set, or one set. */
function countWord(m) {
	if (m.counted) return t("pump.count.clean.label");
	return m.target.kind === "max" ? t("kit.maxset") : t("kit.set");
}

/** A steady move's pace in words by its cadence rung (`pump.pace.rung<n>`, rungs 1 to 6, Rust's `cadence_rung`: from
 * step 7 step 6's since slice 52, a Long Haul step 1's since slice 55; slice 42's fix round, 2026-10-17: the talk
 * test the cadence lines set, so the pace ask's "that pace" is stated without the voice), rung 0 a match pump's warm
 * move's easy cadence (`pump.pace.easy`, the stand-up's: the Rust's `EASY_CADENCE`, slice 48's double-check). */
const PACES = ["pump.pace.rung1", "pump.pace.rung2", "pump.pace.rung3", "pump.pace.rung4", "pump.pace.rung5",
	"pump.pace.rung6"];

export function paceLine(rung) {
	return t(rung === 0 ? "pump.pace.easy" : PACES[Math.min(Math.max(rung, 1), PACES.length) - 1]);
}

/** What a pose family's days toward its step still lack (slice 47, 2026-10-19; Tree.lua Tree.PoseShort, the game's
 * ladders.step.shortMain and .shortPerfect): the days still to come on the step's main pose (`main`), by its name
 * (`pose`), and those still to come answered Perfect (`perfect`), each a sentence; null where neither is short. The
 * Book's pose climb (its `main` and `perfect`) under the step card's climb line, and the Ready view's day note after
 * its days (Rust's `Short`). */
export function poseShort({main, perfect}, pose) {
	const parts = [];
	if (main > 0 && pose) parts.push(t("ladders.step.short.main", {days: main, move: pose}));
	if (perfect > 0) parts.push(t("ladders.step.short.perfect", {days: perfect}));
	return parts.length ? parts.join(" ") : null;
}

/** A pose's day note under its goal pose (slice 47, Panel.lua poseDaysLine): any goal pose of the step counts the
 * family's day (held Perfect where only Perfect counts), the days so far of those the step takes, then what they
 * still lack, one line as the game joins it. */
function poseDays(l) {
	const days = t(l.perfect ? "pump.ready.mark.days.perfect" : "pump.ready.mark.days", {days: l.days, total: l.total});
	const short = poseShort(l.short, l.short.pose);
	return short ? `${days} ${short}` : days;
}

/** A line about the goal of the move up next, its values alone (2026-10-22): what it needs said before Start (Rust's
 * `asks`: a placement's record, an all-out window's build, a carry's seconds with its load) and the reasons its How
 * window adds (`reasons`: the form it comes from, a heavier weight, a pose's family's days, what the next step still
 * needs). */
export function line(l) {
	switch (l.kind) {
		case "words": return l.text;
		case "carry": return t("pump.ready.carry", {seconds: l.seconds});
		case "carry_side": return t("pump.ready.carry.side", {seconds: l.seconds});
		case "form": return t("pump.ready.goal.form",
			{form: l.load == null ? amount(l.form, l.hold) : lifted(l.load, l.form, l.each)});
		case "load_heavier": return t("pump.ready.load.heavier", {reps: l.reps, kg: kg(l.load)});
		case "pose_days": return poseDays(l);
		default: return null;
	}
}

/** The count's question on the pump's stage, under the move's name and its number: a counted set's form step's "All out
 * and clean?" (slice 42). */
export function countAsk(count) {
	switch (count.question) {
		case "form": return t("pump.count.form.ask");
		case "hold_side": return t("pump.count.hold.side.ask");
		case "hold": return t("pump.count.hold.ask");
		case "reps_side": return t("pump.count.reps.side.ask");
		default: return t("pump.count.reps.ask");
	}
}

/** The same question where nothing else names the move (Correct a count, a screen reader on the count). */
export function question(count) {
	switch (count.question) {
		case "hold_side": return t("pump.count.hold.side", {move: count.name});
		case "hold": return t("pump.count.hold", {move: count.name});
		case "reps_side": return t("pump.count.reps.side", {move: count.name});
		default: return t("pump.count.reps", {move: count.name});
	}
}

/** "Is that right?" in the game's words: filled in by Rust, or for a count with a weight filled here with the count at
 * its weight and the record it was checked against (the weighted record, else the count's), or the weight's own
 * question with the weight typed and the one planned ("18 kg is far above the 8 kg planned"). */
export function checkWords(check) {
	if (check.words === "filled") return {line: check.line, yes: check.yes};
	const value = lifted(check.load, check.value, check.each);
	if (check.words === "heavy") {
		return {line: fill(check.line, kg(check.load), kg(check.plan)), yes: fill(check.yes, value)};
	}
	const record = check.record_load == null ? amount(check.record, false)
		: lifted(check.record_load, check.record, check.each);
	return {line: fill(check.line, value, record), yes: fill(check.yes, value)};
}

/** A move done with a weight's next fresh set: "Next time: 11 kg, 15+ reps". */
export function nextTime(n) {
	return t(n.each ? "pump.done.load.next.each" : "pump.done.load.next", {kg: kg(n.load), target: n.target});
}

/** What the running move asks now, under its number: an all-out window's part from its go (its build, then all out; a
 * counted set has no build, all out from its go), a side move's side; none on any other. */
export function phase(move, elapsed, side) {
	if (move.allout) {
		if (elapsed < (move.build ?? 0)) return t("pump.phase.build");
		return move.counted ? t("pump.phase.count") : t("pump.phase.fast");
	}
	if (side === "first") return t("pump.countdown.first");
	return side === "other" ? t("pump.running.other") : null;
}

/** What still holds what a passed stretch check opens, in the wait's own words, as the card says each (slice 42's fix
 * round, 2026-10-17; Rust's `WaitWords`): another check's pose answered Good or better (Perfect) once, a record of
 * another ladder, a step another ladder's climb does, or the stage of a step's path (the move whose top opens it with a
 * loaded move's weight, "20 with 15 kg or more", "a side" for a move done on each side, a pose's first Good or Perfect
 * day). */
function waitWords(w) {
	switch (w.kind) {
		case "check": return t(w.perfect ? "ladders.card.check.need.perfect" : "ladders.card.check.need", {move: w.pose});
		case "record": return t("ladders.step.waits", {move: w.move, count: w.seconds ? clock(w.count) : String(w.count)});
		case "step": return t("ladders.step.waits.step", {move: w.move, ladder: w.ladder});
		default: {
			if (w.pose) {
				return t(w.perfect ? "ladders.card.stage.opens.perfect" : "ladders.card.stage.opens.mark", {move: w.move});
			}
			if (w.top == null) return t("ladders.measure.ahead", {move: w.move});
			// its top in its own unit with a loaded move's weight, as the card's line says it (the game's Sheet.ClimbTop)
			const at = amount(w.top, w.seconds);
			const goal = w.kg ? t(w.each ? "ladders.goal.load.each" : "ladders.goal.load", {goal: at, kg: w.kg}) : at;
			return t("ladders.card.stage.opens", {move: w.move, goal: w.side ? t("ladders.card.stage.side", {goal}) : goal});
		}
	}
}

/** A move's row (Rust's `Reward::Moved`, 2026-10-29) in words: what it did (a set with a weight as "11 kg × 16", a
 * hold's count or a timed move's seconds as a clock; none for one done with neither), its tag with the record it passed
 * (`before`, and as "was 35"), its notes (a first record's next goal, each other note in its row's words), its next
 * weight, and its steps with their days (`brought`: this pump brought the last one in; the days at the top are counted
 * so far). */
function moved(r) {
	const did = r.count == null ? null : r.load != null ? lifted(r.load, r.count, r.each) : amount(r.count, r.clock);
	const before = r.was == null ? null : r.was.load != null ? lifted(r.was.load, r.was.value, r.was.each)
		: amount(r.was.value, r.was.hold);
	const was = before === null ? null : t("kit.reward.was", {value: before});
	const lines = r.notes.map((note) => {
		const n = reward(note);
		return n.kind === "first_record" ? (n.next ? t("kit.reward.next", {goal: n.next}) : null) : rewardWords(n);
	}).filter(Boolean);
	if (r.again) lines.push(nextTime({...r.again, each: r.each}));
	const steps = r.steps.map((step) => ({words: step.kind === "top_day"
		? t("kit.reward.topday", {have: step.have, need: step.need, n: step.step}) : rewardWords(reward(step)),
	have: step.have, need: step.need, brought: step.kind !== "top_day"}));
	return {kind: r.kind, amount: did ?? (r.time != null ? clock(r.time) : null), tag: r.tag, before, was, lines, steps};
}

/** What a saved move's count is once its row is written: "record", "first" (its first record) or null, which its number
 * says (`qp-stage-number` `tag`). */
export function savedTag(e) {
	return e.rows.find((row) => row.reward.kind === "moved")?.reward.tag ?? null;
}

/** The rows of a move's saved view (`pump.saved.earned`), each with its instant: the move's own one says only what the
 * name, the number and the `bar` over it do not, the record it passed where the bar has no post for it, its lines and
 * its steps (none where it has none of them); the stats it raised and its XP are one row. */
export function savedRows(e, bar) {
	const all = e.rows.map((row, i) => ({reward: reward(row.reward), move: row.move, at: e.rows_at[i]}));
	const own = all.find((row) => row.reward.kind === "moved");
	if (own) {
		const {tag, was, lines, steps} = own.reward;
		own.move = null;
		own.reward = {kind: "moved", tag, was: bar.best == null ? was : null, lines, steps, own: true};
	}
	const stats = all.find((row) => row.reward.kind === "stats");
	const xp = all.find((row) => row.reward.kind === "xp");
	if (xp) {
		xp.reward = {kind: "stats", stats: stats?.reward.stats ?? [], xp: xp.reward.xp};
		if (stats) stats.merged = true;
	}
	return all.filter(({reward: r, merged}) => !merged && !(r.own && !r.was && !r.lines.length && !r.steps.length));
}

/** A reward row as RewardRow takes it: its values put in words (a hold's as a clock, a set with a weight as "11 kg ×
 * 16", a placement's record that stays with its weight where it has one), a first record's next goal, a stat's glyph,
 * a day's line, a passed check whose opening still waits, what holds it (slice 42's fix round), a move's row
 * (`moved`) and the stats raised together. */
export function reward(r) {
	const value = () => (r.load != null ? lifted(r.load, r.value, r.each) : amount(r.value, r.hold));
	switch (r.kind) {
		case "moved": return moved(r);
		case "stats": return {kind: r.kind, stats: r.stats.map(reward)};
		case "record": return {kind: r.kind, value: value()};
		case "enough": return {kind: r.kind, value: amount(r.value, r.hold)};
		case "placed": return {kind: r.kind, value: value(),
			record: r.record_load != null ? lifted(r.record_load, r.record, r.each) : amount(r.record, r.hold)};
		case "first_record": return {kind: r.kind, value: value(),
			next: r.next == null ? null : r.hold ? t("ladders.next.time", {time: clock(r.next)})
				: t("kit.goal.value", {goal: r.next})};
		case "stat": return {kind: r.kind, amount: r.amount, stat: r.stat, glyph: `stat_${r.key}`};
		case "day": return {kind: r.kind, line: r.line, xp: r.value, count: r.value};
		case "check_held": return {kind: r.kind, line: waitWords(r.wait)};
		case "haul_day": return {kind: r.kind, time: clock(r.time), have: r.have, need: r.need, next: clock(r.next)};
		default: return r;
	}
}
