// A pump's page in the Log (the phones' LogPumpPage), pushed from its row: its title in the DetailBar; when it was and
// where it came from ("Today · 14:32 · on a computer"), how a game pump with no move done ended, how long it took and
// the XP it paid, its marks as chips (the heart-rate check, a record, the game's felt-unwell word on an app pump
// stopped for feeling unwell); How the heart-rate check works under it while it shows the check; then each move in the
// one move row with what was done (`doneWords`), a record's in gold. The page shows the Saga's newest version of the
// pump by its id (the days `log` holds), and the last one it showed once none holds it (the game day turned at 04:00
// under it), until Back.

import {t} from "../../lib/copy.js";
import {LOCALE} from "../../lib/format.js";
import {push, register} from "../../lib/router.js";
import {doneWords} from "../../lib/saga.js";
import {h} from "../../kit/element.js";
import {page, watch} from "../page.js";
import {HEART} from "../menu/about.js";
import {PUMP, dayName, length, source, title, undone} from "./log.js";

const TIME = new Intl.DateTimeFormat(LOCALE, {timeStyle: "short"});

register(PUMP, ({id}) => {
	const view = page({heading: ""});
	let names = new Map();
	let unwell = "";
	let log = null;
	let last = null;
	const draw = () => {
		const e = [log?.today, log?.last, log?.open].filter(Boolean).flatMap((d) => d.entries).find((x) => x.id === id) ?? last;
		if (!e) return;
		last = e;
		view.bar.heading = title(e);
		// the game day it began on: a pump across the day's turn is listed under each day it holds a move on
		const when = [dayName(e.day, e.ago), TIME.format(new Date(e.at * 1000)), source(e).join(" · ")].filter(Boolean)
			.join(" · ");
		const facts = [undone(e), e.seconds > 0 ? length(e.seconds) : null,
			e.xp ? t("pump.reward.xp", {xp: e.xp}) : null].filter(Boolean).join(" · ");
		const chips = [];
		if (e.proven) chips.push(h("qp-chip", {label: t("log.proven"), state: "ok"}));
		if (e.moves.some((m) => m.record)) chips.push(h("qp-chip", {label: t("log.pump.record"), state: "record"}));
		if (e.unwell) chips.push(h("qp-chip", {label: unwell, state: "off"}));
		const parts = [h("div", {class: "qp-pump-when"}, h("p", {class: "qp-type-body-strong", text: when}),
			facts ? h("p", {class: "qp-type-meta", text: facts}) : ""),
		chips.length ? h("div", {class: "qp-chips"}, ...chips) : ""];
		if (e.proven) {
			parts.push(h("qp-quiet-button", {label: t("menu.heart.row"), "data-focus-key": "heart",
				"on:click": () => push(HEART)}));
		}
		if (e.moves.length) {
			parts.push(h("qp-section-label", {label: t("log.pump.moves")}), h("qp-card", {rows: true},
				...e.moves.map((m) => {
					const move = names.get(m.move);
					const what = doneWords(m, move?.load === "each");
					return h("qp-row", {move: move?.key ?? "", heading: move?.name ?? "",
						meta: m.record ? t("log.record") : null, trailing: "shown", value: what?.shown ?? null,
						"value-spoken": what?.spoken ?? null, number: true, won: m.record});
				})));
		}
		view.body.replaceChildren(...parts);
	};
	watch(view, "book.words", (words) => {
		names = new Map(words.moves.map((m) => [m.move, m]));
		unwell = words.unwell;
		draw();
	});
	watch(view, "log", (l) => {
		log = l;
		draw();
	});
	return view;
});
