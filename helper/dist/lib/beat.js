// A friend's link (docs/plan.md slice 78; contract/copy/en.json `beat.*`), an invitation and never a
// dare (docs/safety.md, row 12): https://play.questpump.com/turn/<move>#<number>, a move's key and the friend's count
// (reps, or a hold's seconds), which a record's Share window (lib/share.js) and the Result of a pump such a link opened
// (views/pump/result.js) send on, and which opens the browser's page of that move (web/first.js, web/views/beat.js). The
// number stands in the link's fragment alone, which no server receives, and here in memory for the one pump it opened:
// Ready names it in the record's place and the Result says whether it was passed; it is never kept, synced, logged,
// counted or sent. The desktop app opens no such link, so nothing there sets a number.

import {get, subscribe} from "./bridge.js";
import {t} from "./copy.js";
import {LOCALE, clock} from "./format.js";

const PAGE = "https://play.questpump.com/turn/";

const NUMBER = new Intl.NumberFormat(LOCALE);

/** The friend's number: `{move, number, pump}`, a move's key, its count and the pump it opened once that shows. */
let friend = null;

/** A friend's number as every place says it: a hold's seconds as a clock, else the count. */
export function beatValue(number, hold) {
	return hold ? clock(number) : NUMBER.format(number);
}

/** The friend's `number` on the move `move` (its key), for the pump the link starts next. */
export function friendAsks(move, number) {
	friend = {move, number, pump: null};
}

/** Whether a friend's link started `pump` (the topic's `from`), on the friend's move or an easier step. */
export function fromFriend(pump) {
	return pump?.what === "move" && pump.from?.place === "friend";
}

/** The friend's number for `move` (its key) in `pump`; null without one, on another move or in another pump. */
export function friendNumber(pump, move) {
	return friend && fromFriend(pump) && friend.pump === pump.id && friend.move === move ? friend.number : null;
}

// the number belongs to the first pump a friend's link starts after it, and goes with it
subscribe("pump", (topic) => {
	const pump = topic?.pump;
	if (!friend) return;
	if (friend.pump === null) {
		if (fromFriend(pump)) friend.pump = pump.id;
	} else if (friend.pump !== pump?.id) {
		friend = null;
	}
});

/** The set a pump from a friend's link sends back: `{key, name, number, hold}`, its first set with a count, as its
 * Result's rows say it; null for any other pump and one whose only counts are a counted cardio set's, which keeps no
 * record. */
export function ownSet(pump) {
	if (!fromFriend(pump)) return null;
	for (const {reward, move} of pump.result?.rows ?? []) {
		if (reward.kind !== "moved" || !(reward.count > 0)) continue;
		const m = pump.moves.find((one) => one.key === move?.key);
		if (m && !m.counted) return {key: m.key, name: m.name, number: reward.count, hold: m.hold};
	}
	return null;
}

/** Sends the set `{key, name, number, hold}`: through the browser's share sheet where it has one (its words and
 * its link, no picture, beside which a chat drops the words), else onto the clipboard, as the desktop app always does.
 * Resolves true once it is on the clipboard, which its caller says, and false where the sheet took it or was closed. */
export async function sendTurn({key, name, number, hold}) {
	const text = t("beat.text", {move: name, value: beatValue(number, hold)});
	const url = `${PAGE}${key}#${number}`;
	if (get("shell")?.platform === "web" && navigator.share) {
		try {
			await navigator.share({text, url});
			return false;
		} catch (error) {
			if (error.name === "AbortError") return false;
			console.error(error);
		}
	}
	await navigator.clipboard.writeText(`${text} ${url}`);
	return true;
}
