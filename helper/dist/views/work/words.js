// Work mode in words (docs/plan.md slice 67), from the `work` topic (questpump-desk/src/work.rs `WorkView`): what Pump
// home says of it.

import {t} from "../../lib/copy.js";

/** A hold's words, by its name on the topic (questpump-core `work::Hold`; the tray's `hold_words`). */
const HOLDS = {
	call: () => t("work.hold.call"),
	present: () => t("work.hold.present"),
	fullscreen: () => t("work.hold.fullscreen"),
	game: () => t("work.hold.game"),
	pump: () => t("work.hold.pump"),
	quiet: () => t("work.hold.quiet"),
	unwell: () => t("work.hold.unwell"),
};

/** A Later's refusal, by its key (`WorkView.refused`). */
const REFUSED = {
	"work.later.reset": () => t("work.later.reset"),
	"work.later.unwell": () => t("work.later.unwell"),
};

/** Whether a work pump is due on `work` (the topic): its ask stands. */
export function workDue(work) {
	return Boolean(work?.on) && work.phase === "ask";
}

/** Where work mode stands while no pump of its is due: what holds it, else the minutes to its next pump, else its name
 * (a block that came due and is held on); none while it is off. */
export function workLine(work) {
	if (!work?.on || workDue(work)) return null;
	const held = work.hold ? HOLDS[work.hold]?.() : null;
	if (held) return held;
	const left = work.left_min ?? work.every;
	return left > 0 ? t("work.next", {minutes: left}) : t("work.title");
}

/** Why a Later was refused, none while none was. */
export function workRefused(work) {
	return REFUSED[work?.refused]?.() ?? null;
}
