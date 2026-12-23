// The streak page on the computer (slice 51; docs/ui.md, "Away Mode", the streak page; the phones' pump.streak, in the
// iPhone's order since the design overhaul, 2026-12-22), from Pump home's streak, drawn from the `streak` topic
// (helper/crates/questpump-desk/src/streak.rs): the days as the hero number (text, never gold) over Day streak, the
// standard-bearer at its key pose beside them in the colour the game draws the character in (`book`'s tint); right
// under them what the days run toward, the player's own goal while it is on or ahead of the day (slice 74), else the
// next milestone, in words with the days to go at its end over a bar from the milestone before it (Every milestone
// reached past the last); the Streak goal's choices, None the first, then the steps above the day and the goal that
// stands (a ChoiceGroup, which sends `streak.goal`; Rust writes a None the player says also where nothing was said, and
// nothing for what stands); the month in WeekDots' month state under its name, an earlier and a later month a step each
// on their RoundButtons and the arrow keys (back to the month the streak began in, none past this one); the rest
// tokens, `token_max` slots with the held ones' rest mark, how many are held, how one is earned and the active days to
// the next one while a slot is empty; and the best streak. Share is the bar's quiet button (the Share window on the
// streak card as it stands; none at 0 days). Its words keep `words.json`'s `care` rule: nothing is lost, owed or due.

import {get, intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {register} from "../../lib/router.js";
import {openShare, streakCard} from "../../lib/share.js";
import {h, styled} from "../../kit/element.js";
import {milestoneWords} from "../../lib/fanfare.js";
import {page, watch} from "../page.js";

/** The standard-bearer (contract/figures/figures.json `extras`). */
const BANNER = "streak_banner"; // copy-lint: not shown (a figure's name in figures.json)
/** Monday to Sunday's initials in the player's language (2026-10-05 is a Monday). */
const INITIALS = Array.from({length: 7}, (_, i) =>
	new Intl.DateTimeFormat(undefined, {weekday: "narrow", timeZone: "UTC"}).format(Date.UTC(2026, 9, 5 + i)));
const DAYS = new Intl.ListFormat(undefined, {type: "conjunction"});
const count = (n) => new Intl.NumberFormat().format(n);

/** A game month's name ("October", "October 2025" in another year). */
function monthName(m) {
	const year = m.year === new Date().getFullYear() ? undefined : "numeric";
	return new Intl.DateTimeFormat(undefined, {month: "long", year, timeZone: "UTC"})
		.format(Date.UTC(m.year, m.month - 1, 1));
}

/** A month's WeekDots cells: blank before its first, then each day's mark with its date. */
function cells(m) {
	const days = m.days.map((mark, i) => ({done: mark === "done", rested: mark === "rested",
		resting: mark === "resting", today: i + 1 === m.today, future: m.today !== null && i + 1 > m.today}));
	return [...Array.from({length: m.lead}, () => null), ...days];
}

/** A month as a screen reader hears it: its name, the days pumped, then those a rest token kept and the resting. */
function monthSaid(m) {
	const date = (i) => new Intl.DateTimeFormat(undefined, {day: "numeric", month: "long", timeZone: "UTC"})
		.format(Date.UTC(m.year, m.month - 1, i + 1));
	const marked = (mark) => m.days.flatMap((d, i) => (d === mark ? [date(i)] : []));
	const [pumped, rested, resting] = ["done", "rested", "resting"].map(marked);
	const said = [monthName(m)];
	if (pumped.length) said.push(DAYS.format(pumped));
	if (rested.length) said.push(t("kit.weekdots.rested", {days: DAYS.format(rested)}));
	if (resting.length) said.push(t("kit.weekdots.resting", {days: DAYS.format(resting)}));
	return said.join(". ");
}

register("desk.streak", () => {
	const view = page({heading: t("pump.streak.title")});
	const share = h("qp-round-button", {icon: "share", spoken: t("pump.streak.share"),
		"on:click": () => openShare(streakCard(get("streak")?.days ?? 0))});
	const number = h("p", {class: "qp-type-num-hero"});
	const figure = h("qp-figure-stage", {move: BANNER, still: true, label: t("pump.home.streak.label")});
	const hero = h("div", {class: "qp-streak-hero"},
		h("div", {class: "qp-streak-hero-words"}, number,
			h("p", {class: "qp-type-body-strong", text: t("pump.home.streak.label")})),
		figure);

	// what the days run toward
	const against = h("p", {class: "qp-type-body"});
	const togo = h("p", {class: "qp-type-meta"});
	const fill = h("i");
	const bar = h("div", {class: "qp-streak-bar", "aria-hidden": "true"}, fill);
	const milestone = h("div", {class: "qp-streak-next"}, h("div", {class: "qp-streak-next-words"}, against, togo), bar);

	// the goals to choose from under the label that names the group; the goal that stands is chosen (None while none is
	// on or ahead of the day), and what a click says is Rust's to weigh (`set_streak_goal`: None on a profile that said
	// nothing is the player's None, what stands again is nothing)
	const goalLabel = h("p", {class: "qp-type-body-strong", id: "qp-streak-goal-row",
		text: t("pump.streak.goal.pick")});
	const goals = h("qp-choice-group", {named: goalLabel.id,
		"on:qp-change": (e) => intent("streak.goal", {days: Number(e.detail)}).catch(console.error)});

	// the months, the earliest first, and how many before the last (this month) the one shown is
	let months = [];
	let back = 0;
	const earlier = h("qp-round-button", {icon: "earlier", "on:click": () => step(-1)});
	const later = h("qp-round-button", {icon: "later", "on:click": () => step(1)});
	const name = h("h2", {class: "qp-type-body-strong", "aria-live": "polite"});
	const dots = h("qp-week-dots", {month: true});
	dots.initials = INITIALS;
	const month = h("section", {class: "qp-streak-month"},
		h("div", {class: "qp-streak-month-head"}, name, earlier, later), dots);
	const drawMonth = () => {
		const m = months.at(-1 - back);
		if (!m) return;
		name.textContent = monthName(m);
		dots.label = monthSaid(m);
		dots.days = cells(m);
		earlier.inert = back === months.length - 1;
		later.inert = back === 0;
	};
	const step = (by) => {
		const next = Math.max(0, Math.min(months.length - 1, back - by));
		if (next === back) return;
		back = next;
		drawMonth();
	};
	// the arrow keys step the month as its buttons do
	view.onKey = (e) => {
		// the goal's choices keep their own arrow keys
		if (e.target instanceof Element && e.target.closest("qp-choice-group")) return false;
		if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false;
		step(e.key === "ArrowLeft" ? -1 : 1);
		return true;
	};

	const slots = h("div", {class: "qp-streak-slots", "aria-hidden": "true"});
	const held = h("p", {class: "qp-type-body-strong"});
	const earn = h("p", {class: "qp-type-meta"});
	const nextToken = h("p", {class: "qp-type-meta"});
	const tokens = h("div", {class: "qp-streak-tokens"},
		h("div", {class: "qp-streak-tokens-row"}, slots, held), earn, nextToken);

	const best = h("qp-row", {heading: t("pump.streak.best"), trailing: "shown"});
	view.body.append(hero, milestone, goalLabel, goals, month,
		h("qp-section-label", {label: t("pump.streak.tokens")}), tokens, h("div", {class: "qp-streak-best"}, best));

	watch(view, "streak", (s) => {
		view.bar.action = s.days > 0 ? share : null;
		number.textContent = count(s.days);

		const m = s.milestone;
		against.textContent = m ? milestoneWords(m.next) : t("pump.streak.next.none");
		bar.hidden = !m;
		togo.hidden = !m;
		if (m) {
			styled(fill, {"--qp-share": Math.max(0, Math.min(1, (s.days - m.from) / (m.next - m.from)))});
			togo.textContent = m.next > s.days ? t("pump.streak.next.togo", {count: m.next - s.days})
				: t("pump.streak.goal.reached");
		}
		goals.options = [{value: "0", label: t("pump.streak.goal.none")},
			...s.steps.map((days) => ({value: String(days), label: t("pump.streak.goal.days", {days})}))];
		goals.value = String(s.goal);

		// a new month shows it; another draw keeps the month the player stepped to
		const latest = s.months.at(-1);
		if (latest?.year !== months.at(-1)?.year || latest?.month !== months.at(-1)?.month) back = 0;
		months = s.months;
		back = Math.min(back, Math.max(0, months.length - 1));
		drawMonth();

		slots.replaceChildren(...Array.from({length: s.token_max}, (_, i) => h("span",
			{class: i < s.tokens ? "qp-streak-slot qp-streak-held" : "qp-streak-slot"},
			i < s.tokens ? h("qp-art", {name: "mark_rest"}) : "")));
		held.textContent = t("pump.streak.tokens.held", {count: s.tokens, max: s.token_max});
		earn.textContent = t("pump.streak.tokens.earn", {days: s.token_days, max: s.token_max});
		nextToken.hidden = s.next_token === null;
		if (s.next_token !== null) nextToken.textContent = t("pump.streak.tokens.next", {count: s.next_token});

		best.value = t("pump.streak.best.days", {count: s.best});
	});
	watch(view, "book", (b) => {
		figure.colour = b?.tint ?? null;
	});
	view.primary = () => (share.isConnected ? share : null);
	return view;
});
