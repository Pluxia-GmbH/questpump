// The Menu on the computer (docs/ui.md, "The Menu on the computer"): one page of Rows, every setting within two clicks,
// in the iPhone's groups and order (2026-12-22) with what only the computer has in the group it belongs to. Your pumps:
// Your setup with its equipment's count, Your moves, Quick pump length with its Segmented of the `expedition` topic's
// lengths inline (2026-11-03: the timed pump every Quick pump starts, `expedition.length`, its value moving with Rust's
// answer) and Pro (On, or that the paired phone's Pro could not be confirmed here; no price). When a pump comes:
// Reminders and Work mode (slice 67; the games and the offers after them are the Games tab's, slice 56). Sound and
// voice: the switches (`soundSwitches`) and Volume. Devices and backup: This computer, Start with this computer where
// the system can say, Phones (its line the paired phone's), Strap and pad, Backup and sync with the day of its last backup
// file or sync, whichever came later, and Email with the linked address, Email linked where another device linked it,
// or Not linked (slice 60). QuestPump: Safety and about, what QuestPump does on this computer, Send feedback, the
// switches Usage statistics and Send crash reports, each with its disclosure line, Copy a report for help and the
// Acknowledgements. The switches show the `crash` and `usage` topics' `on` and move with Rust's answer to
// `crash.switch` and `usage.switch` (contract/crash-api.yaml, contract/telemetry-api.yaml). A row that opens another
// area's page shows once that page is registered (the router's lookup), a group without a row not at all. Copy a report
// for help puts QuestPump's own report (the `diagnostics` command's) on the clipboard, written inside the click with
// the text still coming (WebKit asks for that), and says for three seconds whether it copied; Pump home and Hero offer
// the same report as a quiet button when pumps could not start. In the browser (its `play` topic, docs/plan.md slice
// 63) Devices and backup starts with Get QuestPump for your computer (the site's /from/play in a new tab) and, while
// the phone apps are in the stores (the topic's `phones`), Get QuestPump for your phone (the site's /get/phone in a new
// tab), and a Menu not yet saved ends on Delete progress in this browser (asked once), which deletes this browser's
// data and starts again ("Leaving"); the desktop app publishes no `play`.

import {call, get, intent} from "../../lib/bridge.js";
import {t} from "../../lib/copy.js";
import {announce} from "../../lib/focus.js";
import {MENU, push, register, registered} from "../../lib/router.js";
import {h} from "../../kit/element.js";
import {confirmWindow} from "../book/common.js";
import {GET_COMPUTER, GET_PHONE, page, watch} from "../page.js";
import {WORK_GLYPH} from "../places/words.js";
import {backupDay} from "./backup.js";
import {clock} from "./reminders.js";
import {soundSwitches} from "./sound.js";

/** How long the report row's line says how it went. */
const SAID_MS = 3000;

/** Copy a report for help: QuestPump's own report (the `diagnostics` command's) on the clipboard, written inside the
 * click with the text still coming (WebKit asks for that); resolves with the key of how it went, which a screen reader
 * hears as it is said. */
function copyReport() {
	const text = call("diagnostics").then((report) => new Blob([report], {type: "text/plain"}));
	return navigator.clipboard.write([new ClipboardItem({"text/plain": text})]).then(
		() => "desk.feedback.diagnostics.copied", () => "desk.feedback.diagnostics.failed").then((key) => {
		announce(t(key));
		return key;
	});
}

/** Copy a report for help as a quiet button (Pump home's and Hero's beside "Pumps on this computer could not start"):
 * its words say for three seconds how the copy went. Returns the button and the way to stop its timer. */
export function reportButton() {
	let reset = null;
	const said = (key) => {
		button.label = t(key);
		clearTimeout(reset);
		reset = setTimeout(() => {
			button.label = t("desk.feedback.diagnostics");
		}, SAID_MS);
	};
	const button = h("qp-quiet-button", {label: t("desk.feedback.diagnostics"),
		"on:click": () => copyReport().then(said)});
	return {el: button, stop: () => clearTimeout(reset)};
}

/** The Row that opens the page `to`, none while that page is not registered. */
function open(to, heading, glyph) {
	return registered(to) ? h("qp-row", {heading, glyph, "on:click": () => push(to)}) : null;
}

/** A group: its label over its rows; none when no row stands. */
function group(label, ...rows) {
	const kept = rows.filter(Boolean);
	return kept.length ? [h("qp-section-label", {label}), h("qp-card", {rows: true}, ...kept)] : [];
}

register(MENU, () => {
	const view = page({heading: t("bar.menu")});
	const setup = open("desk.menu.setup", t("menu.setup"), "action_character");
	const moves = open("desk.menu.moves", t("menu.moves"), "star");
	// Quick pump length: the lengths inline, the one set chosen once Rust's answer holds
	const lengths = h("qp-segmented", {small: true, label: t("menu.quick.length"),
		"on:qp-change": (e) => intent("expedition.length", {minutes: Number(e.detail)}).catch(console.error)});
	const quick = h("qp-row", {heading: t("menu.quick.length"), glyph: "place_peak", trailing: "shown"});
	quick.extra = lengths;
	const pro = open("desk.menu.pro", t("pro.title"), "helm");
	const reminders = open("desk.reminders", t("menu.reminders"), "mark_clock");
	const work = open("desk.menu.work", t("work.title"), WORK_GLYPH);
	const sound = soundSwitches();
	const volume = open("desk.menu.sound", t("desk.sound.volume"), "rating_crit");
	const getComputer = get("play") ? h("qp-row", {heading: t("setup.add.get"), glyph: "device_computer",
		trailing: "external", "on:click": () => window.open(GET_COMPUTER, "_blank", "noopener")}) : null;
	const getPhone = get("play") ? h("qp-row", {heading: t("play.phoneapp"), glyph: "device_phone", trailing: "external",
		hidden: !get("play").phones, "on:click": () => window.open(GET_PHONE, "_blank", "noopener")}) : null;
	const computer = open("desk.menu.computer", t("desk.menu.computer.title"), "device_computer");
	// the switch moves when the topic says the system took the change (Toggle's contract), never before
	const autostart = computer && h("qp-row", {heading: t("desk.menu.computer.autostart"), glyph: "action_pump",
		trailing: "toggle", hidden: true,
		"on:qp-change": (e) => call("set_autostart", {on: e.detail}).catch(console.error)});
	const phones = open("desk.menu.phones", t("desk.menu.phones.title"), "device_phone");
	const devices = open("desk.menu.devices", t("desk.menu.devices.title"), "mark_heart");
	const backup = open("desk.menu.backup", t("menu.backup.header.sync"), "mark_share");
	const email = open("desk.menu.email", t("menu.email.title"), "mark_cloud");
	const about = open("desk.menu.about", t("menu.about.row"), "action_book");
	const does = open("desk.menu.does", t("desk.menu.does"), "mark_lock");
	const feedback = open("desk.feedback", t("menu.feedback.row"), "mark_report");
	const acknowledgements = open("desk.menu.acknowledgements", t("menu.acknowledgements.row"), "reward_title");
	const wipe = get("play") ? h("qp-row", {heading: t("play.wipe"), glyph: "mark_close", trailing: "action",
		destructive: true, hidden: true, "data-focus-key": "wipe",
		"on:click": () => confirmWindow(t("play.wipe.title"), null, t("places.delete"),
			() => intent("play.wipe").catch(console.error))}) : null;
	// the switch moves when the topic brings Rust's answer (Toggle's contract), never before; each shows once its topic
	// stands (the browser sends nothing, slice 63, and publishes neither)
	const crash = h("qp-row", {heading: t("menu.crash"), meta: t("menu.crash.note"), glyph: "mark_report",
		trailing: "toggle", hidden: true});
	crash.addEventListener("qp-change", (e) => intent("crash.switch", {on: e.detail}).catch(console.error));
	const usage = h("qp-row", {heading: t("menu.usage"), meta: t("menu.usage.note"), glyph: "action_log",
		trailing: "toggle", hidden: true});
	usage.addEventListener("qp-change", (e) => intent("usage.switch", {on: e.detail}).catch(console.error));
	const diagnostics = h("qp-row", {heading: t("desk.feedback.diagnostics"), glyph: "mark_list", trailing: "action"});
	let reset = null;
	diagnostics.addEventListener("click", () => copyReport().then((key) => {
		diagnostics.meta = t(key);
		clearTimeout(reset);
		reset = setTimeout(() => {
			diagnostics.meta = null;
		}, SAID_MS);
	}));
	view.body.append(
		...group(t("desk.menu.section.pumps"), setup, moves, quick, pro),
		...group(t("menu.section.when"), reminders, work),
		...group(t("desk.menu.sound"), ...sound.rows, volume),
		...group(t("menu.section.devices"), getComputer, getPhone, computer, autostart, phones, devices, backup, email),
		...group(t("menu.questpump"), about, does, feedback, usage, crash, diagnostics, acknowledgements, wipe));
	watch(view, "menu.sound", sound.draw);
	watch(view, "menu.computer", (c) => {
		if (!autostart) return;
		autostart.hidden = c.autostart === null;
		autostart.checked = c.autostart === true;
	});
	watch(view, "menu.phones", (phonesTopic) => {
		if (phones) phones.meta = phonesTopic.phone_line;
	});
	watch(view, "menu.setup", (s) => {
		const count = s.place.gear.length;
		if (setup) setup.value = count ? t("menu.setup.gear", {count}) : t("menu.setup.nogear");
		if (moves) moves.value = s.moves.count ? t("menu.moves.count", {count: s.moves.count}) : null;
	});
	watch(view, "expedition", (e) => {
		lengths.options = e.lengths.map((m) => ({value: String(m), label: t("pump.length.minutes", {minutes: m})}));
		lengths.value = String(e.length);
	});
	watch(view, "menu.reminders", (r) => {
		// the phones' Reminders value: the streak reminder's time (In quiet hours where it lies there), else the sitting
		// cue where it alone is on, else Off
		if (!reminders) return;
		reminders.value = r.streak_on ? (r.streak_quiet ? t("reminders.quiet.inside") : clock(r.streak_at))
			: r.sitting_on ? t("reminders.sitting") : t("menu.reminders.off");
	});
	watch(view, "work", (w) => {
		if (work) work.value = t(w.on ? "menu.on" : "menu.off");
	});
	watch(view, "crash", (c) => {
		crash.hidden = false;
		crash.checked = c.on;
	});
	watch(view, "usage", (u) => {
		usage.hidden = false;
		usage.checked = u.on;
	});
	// the later of the last backup file and the last sync (none while Sync is off)
	const last = {backup: null, sync: null};
	const lastDay = () => {
		if (backup) backup.value = backupDay(Math.max(last.backup ?? 0, last.sync ?? 0) || null);
	};
	watch(view, "menu.backup", (b) => {
		last.backup = b.last;
		lastDay();
	});
	watch(view, "menu.sync", (s) => {
		last.sync = s.on ? s.last : null;
		lastDay();
	});
	watch(view, "menu.email", (e) => {
		if (email) email.value = e.linked ? e.address ?? t("menu.email.linked") : t("menu.email.notlinked");
	});
	watch(view, "menu.about", (a) => {
		if (!pro) return;
		// On while Pro holds (a paired phone's or the account's), or that the phone's could not be confirmed
		pro.value = a.pro === "on" ? t("menu.on") : null;
		pro.meta = a.pro === "refused" ? t("desk.menu.pro.refused") : null;
	});
	watch(view, "play", (p) => {
		if (wipe) wipe.hidden = p.saved;
		if (getPhone) getPhone.hidden = !p.phones;
	});
	view.stops.push(() => clearTimeout(reset));
	view.primary = () => setup;
	return view;
});
