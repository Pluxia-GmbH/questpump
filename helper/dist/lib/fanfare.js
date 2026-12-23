// The words of what a pump ended or reached (the phones' Fanfare.Kind), by the desk's banner: `quest` (Quest complete,
// Start a pump's A quest), `pump` (Pump complete, any other app pump; 2026-10-21), `level` (QP 13), `paragon`
// (Paragon 3), `moves` (a catch-up's 3 moves done), `streak` (a 30-day streak, from 730 days on a whole year a 2-year
// streak), `expedition` (Timed pump complete, its number the minutes it took; slice 51).

import {t} from "./copy.js";

/**
 * The whole years a streak of `days` is, from two (730, 1,095 …: "2-year streak"; the cores' `StreakBoard.years`,
 * 2026-10-09; the streak card's count, slice 45); null for one said in days ("1,000-day streak", and 365's).
 */
export function streakYears(days) {
	return days >= 730 && days % 365 === 0 ? days / 365 : null;
}

/** A streak milestone's words: "30-day streak", "1,000-day streak", "2-year streak". */
export function milestoneWords(days) {
	const y = streakYears(days);
	return y === null ? t("kit.fanfare.streak", {days}) : t("kit.fanfare.streak.years", {years: y});
}

/** What ended or was reached, of a Result's banner (`pump.result`'s `banner` and `turn`), with its number. */
export function fanfareWords(kind, number) {
	switch (kind) {
		case "level": return t("kit.level", {level: number});
		case "paragon": return t("kit.fanfare.paragon", {rank: number});
		case "moves": return t("kit.fanfare.moves", {count: number});
		case "streak": return milestoneWords(number);
		case "expedition": return t("expedition.done.title");
		case "pump": return t("kit.fanfare.pump");
		default: return t("kit.fanfare.quest");
	}
}

/** What a screen reader hears of it ("You reached QP 13"). */
export function fanfareSpoken(kind, number) {
	switch (kind) {
		case "level": return t("kit.fanfare.spoken", {level: number});
		case "paragon": return t("kit.fanfare.paragon.spoken", {rank: number});
		case "expedition": return t("expedition.done.spoken", {minutes: number});
		case "streak": {
			const y = streakYears(number);
			return y === null ? t("kit.fanfare.streak.spoken", {days: number})
				: t("kit.fanfare.streak.years.spoken", {years: y});
		}
		default: return fanfareWords(kind, number);
	}
}
