//! The Saga on the computer (the Log's place under its players' name since 2026-10-15; docs/ui.md, "The Saga"; the
//! phones' `LogTab`), as the `log` topic: today as `desk::saga` makes the day (its rank, strip, kinds, muscles, moves,
//! records and unlocks, its XP and streak, its week and its pumps as the Log lists them, each with where it came from
//! and the XP its sheet paid), before today's first move the last day that has one (the page opens on it), Pro's weeks
//! with Pro (`Desk::pro_on`), the earlier chapters, newest first and paged (`CHAPTERS` more at each `log.more`), the
//! chapter whose page is open (`log.open {day}`, none with `day` null), the best-day moment once a game day on this
//! computer and never under the felt-unwell lock (shown, then `log.best {day}`, kept in the settings' `desk.best_day`,
//! never synced), and whether today's page plays its reveal (until `log.revealed`, once a game day on this computer,
//! kept in the settings' `desk.revealed`). The games' moves come from the same build (`recent_rows`). All of it from
//! the rows the helper holds (`history`: the game's rows and catch-ups, every device's app rows), never a phone's Apple
//! Health or Health Connect minutes. It is due again whenever the stores take rows or a sheet comes, Pro turns on or
//! off, the engine's own XP today moves, and when a new game day begins, and built once at the end of the loop's turn
//! (`Desk::log_flush`: a build over every row takes tens of milliseconds, which the pump's clock never waits on), never
//! while a desktop pump runs (it covers the window) but at its end. A pump's XP is the one the game's sheets name (the
//! sheets the strip brought, then the game's sheet the app shows, `Desk::game_shown`, which without the strip is the
//! engine's fold of the game's save); an app pump's comes from the engine's own fold (its summary's `lx`) while no game
//! sheet shows. A day's XP is contract/fixtures/history.json `saga` rule 15's, read from the game's sheet the app shows
//! (the newest: a strip sheet, or the engine's fold of the save that `GET /v1/sheet` serves): the XP the game's fold
//! counted on that game day, which the sheet carries as `dx` over the game days from its `dxFrom` (the save is the
//! account's, so never one character's sheets less another's; a day before `dxFrom`, or a week reaching before it,
//! unknown: no XP, no week's XP); a sheet without `dx` (an older addon) names no day's XP; with the app's own sheet
//! alone today's XP only (the engine's own `todayXp`), none on an earlier day or a week; a week's XP its days' summed.
//! A day's streak is the one it ended with (rule 16: the newest logged sheet of that day, any character's; today's the
//! streak's board). The chapters and the old best are anchored on the game sheet that knows the most active days (rules
//! 3 and 4: the largest `ad` of the sheets the helper logged and the one it shows, with that sheet's `bd`). The days a
//! rest token kept in today's game week come from the streak's board, by date. Under the felt-unwell lock the page
//! stays still (no reveal).

use std::collections::HashMap;

use questpump_core::app_rows::after_start_over;
use questpump_core::verdict::Verdict;
use serde::Serialize;
use serde_json::Value;

use super::facts::facts;
use super::figures;
use super::hero::{DayXp, Summary};
use super::history::{self, GameDay, Sheet, Week, Xp, civil, date_index};
use super::saga::{ChapterRow, OldBest, Saga, SagaDay, Told};
use crate::{Desk, Intent, Platform};

/// The Log's topic, the Saga's.
const LOG: &str = "log";
/// The earlier chapters one page of the list adds.
const CHAPTERS: usize = 30;

/// The Saga's state in the loop.
#[derive(Default)]
pub struct LogState {
	/// How many earlier chapters the list shows: `CHAPTERS`, and `CHAPTERS` more at each `log.more`.
	chapters: usize,
	/// The game day the Log was last built on (days since 1970-01-01).
	day: i64,
	/// The chapter whose page is open (`log.open`), by its game day.
	open: Option<i64>,
	/// The engine's own fold's XP by pump, while no game sheet came; a summary call on its way, and one more after it.
	app_xp: Option<HashMap<i64, i64>>,
	asking: bool,
	again: bool,
	/// The Log is due: built at the end of the loop's turn once no desktop pump runs.
	due: bool,
}

/// The best-day moment: today's key and moves and the old best they beat.
#[derive(Serialize, Debug, Clone, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
struct BestMoment {
	day: String,
	moves: i64,
	old_best: OldBest,
}

/// `log`: Pro's weeks with Pro (none without Pro or before a first pump), whether any pump was ever done, today's
/// chapter, before today's first move the last day that has one (the page opens on it), the open chapter's page, the
/// earlier chapters so far and whether more wait, the best-day moment while it waits to show, and whether today's page
/// plays its reveal.
#[derive(Serialize, Debug, Clone, PartialEq)]
#[expect(clippy::struct_excessive_bools, reason = "the Saga's state: one yes or no of the page a field")]
struct LogTopic {
	pro: bool,
	weeks: Vec<Week>,
	ever: bool,
	today: SagaDay,
	last: Option<SagaDay>,
	open: Option<SagaDay>,
	chapters: Vec<ChapterRow>,
	more: bool,
	best: Option<BestMoment>,
	reveal: bool,
}

/// The engine's summary's `lx`: [pump time, XP] pairs.
#[derive(serde::Deserialize, Default)]
#[serde(default)]
struct Logged {
	lx: Vec<Vec<i64>>,
}

/// What the game's sheet the app shows says of a day's XP (rule 15): the XP its fold counted on each game day it covers
/// (`dx` from `dxFrom`); nothing from an older addon's, without it; or the app's own alone (the XP it counted today).
enum Gains<'a> {
	Game { dx: &'a DayXp },
	Older,
	Own { today_xp: i64 },
}

impl Gains<'_> {
	/// The XP game day `d` gained (`today` today's); none at 0, before `dxFrom` or where the sheet names none.
	fn xp(&self, d: i64, today: i64) -> Option<i64> {
		match self {
			Self::Game { dx } => dx.on(d),
			Self::Older => None,
			Self::Own { today_xp } => (d == today).then_some(*today_xp).filter(|&x| x > 0),
		}
	}

	/// The XP the game week from `start` gained, its days' summed; none with the app's own sheet alone, without `dx`,
	/// for a week reaching before `dxFrom` or at 0.
	fn week(&self, start: i64) -> Option<i64> {
		let Self::Game { dx } = self else { return None };
		(start >= dx.from).then(|| dx.days.range(start..=start + 6).map(|(_, xp)| xp).sum::<i64>()).filter(|&x| x > 0)
	}
}

/// The Saga anchored on the game sheet that knows the most active days (rules 3 and 4), of the game's sheets the helper
/// logged and the one it shows (a strip sheet's `ad` counts the save's baseline, and so does the engine's fold of the
/// save once the helper read that save since it started), the newer of two alike: its count, its two best days and its
/// game day; as it was without an `ad` (an older addon).
fn anchored<'a>(saga: Saga<'a>, logged: &[Sheet], shown: Option<&Summary>, day: &GameDay) -> Saga<'a> {
	let log = logged.iter().filter_map(|s| Some(((s.ad?, s.at), s))).max_by_key(|&(key, _)| key);
	let shown = shown.and_then(|s| Some(((s.active_days?, s.at), s)));
	let ((ad, at), best_days) = match (log, shown) {
		(Some((key, s)), None) => (key, s.best_days()),
		(Some((key, s)), Some((other, _))) if key > other => (key, s.best_days()),
		(_, Some((key, s))) => (key, s.best_days.clone()),
		(None, None) => return saga,
	};
	saga.anchored(ad, &best_days, day.index(at))
}

/// The streak earlier game day `d` ended with (rule 16): its newest logged sheet's, any character's (the save is the
/// account's); none where no sheet of that day came.
fn streak_on(sheets: &[Sheet], day: &GameDay, d: i64) -> Option<i64> {
	sheets.iter().filter(|s| day.index(s.at) == d).max_by_key(|s| s.at).map(|s| s.streak).filter(|&s| s > 0)
}

/// Pro's weeks from the game's rows and the app's rows and pumps (`history::calendar`), the rows read with every
/// store's corrections (`fixes`).
fn pro_weeks(
	game: &[history::Row],
	app: &[history::Row],
	fixes: &history::Fixes,
	app_pumps: &[history::Pump],
	ws: Option<i64>,
	day: &GameDay,
	now: i64,
) -> Vec<Week> {
	let (game, app) = (history::read(game, fixes), history::read(app, fixes));
	history::calendar(&game, app_pumps, &app, ws, day, &facts().constants().map_steps, now)
}

impl<P: Platform> Desk<P> {
	/// The Log again from the rows: with no game sheet shown (`Desk::game_shown`), after the engine's own fold names
	/// the app pumps' XP (once at a time; while it folds, without it, and its landing asks).
	pub fn log_refresh(&mut self) {
		let at = self.p.now_ms().div_euclid(1_000);
		if self.game_shown(&self.session.sheet(at)).is_some() || !self.engine_ready() {
			self.book_log.log.app_xp = None;
			self.log_publish();
			return;
		}
		if self.book_log.log.asking {
			self.book_log.log.again = true;
			return;
		}
		self.book_log.log.asking = true;
		self.engine_call(
			move |engine| engine.summary(at),
			|helper, answer| {
				let log = &mut helper.book_log.log;
				log.asking = false;
				match answer.map(serde_json::from_value::<Logged>) {
					Ok(Ok(logged)) => {
						log.app_xp = Some(logged.lx.iter().filter_map(|p| Some((*p.first()?, *p.get(1)?))).collect());
					}
					Ok(Err(e)) => log::warn!("log: the engine's summary does not read: {e}"),
					Err(e) => log::warn!("log: the engine did not answer: {e}"),
				}
				if std::mem::take(&mut log.again) {
					helper.log_refresh();
				}
				helper.log_publish();
			},
		);
	}

	/// The pair tick: a new game day moves today's chapter on.
	pub fn log_day(&mut self) {
		let f = facts();
		if f.whole().is_err() {
			return;
		}
		if GameDay::new(f.constants().day_offset_h, self.p.zone()).index(self.p.now_ms().div_euclid(1_000))
			!= self.book_log.log.day
		{
			self.log_publish();
		}
	}

	/// The `log` topic is due again: built at the end of the loop's turn (`log_flush`).
	pub fn log_publish(&mut self) {
		self.book_log.log.due = true;
	}

	/// The end of the loop's turn: the Log, when it is due and no desktop pump covers the window (the turn after the
	/// pump's end builds it).
	pub fn log_flush(&mut self) {
		if !self.book_log.log.due || self.desk_pump_running() {
			return;
		}
		self.book_log.log.due = false;
		self.log_build();
	}

	/// The `log` topic, and Pump home's today's chapter with it, from the rows and the sheets now.
	fn log_build(&mut self) {
		// a contract file that does not read leaves the Saga empty, as the Book (`facts.rs`)
		let f = facts();
		if f.whole().is_err() {
			return;
		}
		let now = self.p.now_ms().div_euclid(1_000);
		let day = GameDay::new(f.constants().day_offset_h, self.p.zone());
		let today = day.index(now);
		let now_sheet = self.session.sheet(now);
		let shown = self.game_shown(&now_sheet);
		self.logged_sheets();
		let logged = self.book_log.sheets.list.as_slice();
		// the sheet shown: the game's, else the app's own fold's
		let summary = shown.as_ref().map(|g| &g.summary).or(self.home.summary.as_ref());
		let gains = match shown.as_ref().map(|g| g.summary.day_xp.as_ref()) {
			Some(Some(dx)) => Gains::Game { dx },
			Some(None) => Gains::Older,
			None => Gains::Own { today_xp: self.home.today_xp },
		};
		let (game, app) = self.log_rows();
		let fixes = history::Fixes::of(&[&game, &app]); // one map over both stores (slice 44)
		let (game_pumps, app_pumps) = (history::group(&game, &fixes), history::app_pumps(&app, &fixes));
		let rows: Vec<history::Row> = game.iter().chain(&app).copied().collect();
		let earned = summary.map_or_default(|s| s.earned.as_slice());
		let saga = Saga::new(f, &day, history::shown(&game_pumps, &app_pumps), &rows, earned);
		let saga = anchored(saga, logged, shown.as_ref().map(|g| &g.summary), &day);
		// before today's first move the page opens on the last day that has one
		let last_day = if saga.moves(today) == 0 { saga.last_before(today) } else { None };
		let open_day = self.book_log.log.open.filter(|&d| d < today);
		// the game's sheet the app shows names the XP last: the engine's fold of the save names pumps no logged sheet has
		let mut game_xp = history::named(logged);
		game_xp.extend(shown.as_ref().map_or_default(|g| g.summary.pump_xp.clone()));
		let xp = Xp { game: game_xp, app: self.book_log.log.app_xp.clone() };
		let ws = history::reset(logged);
		let log_days = history::log_days(&game_pumps, &app_pumps, &xp, &|m| f.hold(m), &day, now);
		let pro = self.pro_on() == Some(true);
		let weeks = if pro { pro_weeks(&game, &app, &fixes, &app_pumps, ws, &day, now) } else { Vec::new() };
		let entries = |d: i64| -> Vec<history::Entry> {
			let key = history::civil(d);
			log_days.iter().find(|x| x.id == key).map_or_default(|x| x.entries.clone())
		};
		let start = saga.week_start(today, ws);
		// the days of today's game week a rest token kept (it may begin before this Monday, at the region's reset)
		let board = self.board_from(&now_sheet, now, start);
		let rested: Vec<i64> = board.rested.iter().copied().collect();
		let told = |d: i64, start: i64| Told {
			xp: gains.xp(d, today),
			streak: if d == today { Some(board.days).filter(|&s| s > 0) } else { streak_on(logged, &day, d) },
			week_xp: gains.week(start),
		};
		// a day's reel films only the moves whose film this computer has, as the Share window's maker reads them
		let films = self.p.films();
		let filmed = |mv: u16| films && figures::has_film(f, mv);
		let tune = self.p.reel_tune();
		let view = |d: i64, start: i64| saga.view(d, today, start, told(d, start), &rested, entries(d), &filmed, tune);
		let today_view = view(today, start);
		let last = last_day.map(|d| view(d, saga.week_start(d, ws)));
		let open = open_day.map(|d| view(d, saga.week_start(d, ws)));
		let shown_chapters = self.book_log.log.chapters.max(CHAPTERS);
		// the earlier game days the Log lists pumps on: a quiet row each for those without a move done
		let listed: Vec<i64> = log_days.iter().filter(|x| x.ago > 0).map(|x| today - x.ago).collect();
		let mut chapters = saga.chapters(today, &listed);
		let more = chapters.len() > shown_chapters;
		chapters.truncate(shown_chapters);
		// shown once a game day on this computer, never under the felt-unwell lock (Pump home's rest card reads it alike)
		let desk = &self.settings.desk;
		let seen = desk.best_day.as_deref() == Some(today_view.day.as_str());
		let locked = now_sheet.locked_until.is_some();
		let best = today_view
			.old_best
			.clone()
			.filter(|_| today_view.best && !seen && !locked)
			.map(|old_best| BestMoment { day: today_view.day.clone(), moves: today_view.moves, old_best });
		// the reveal plays once a game day on this computer, and never under the felt-unwell lock: a still page
		let reveal = today_view.moves > 0 && !locked && desk.revealed.as_deref() != Some(today_view.day.as_str());
		let topic = LogTopic {
			pro,
			weeks,
			ever: !game_pumps.is_empty() || !app_pumps.is_empty(),
			today: today_view,
			last,
			open,
			chapters,
			more,
			best,
			reveal,
		};
		let log = &mut self.book_log.log;
		log.chapters = shown_chapters;
		log.day = today;
		self.publisher.publish(LOG, &topic);
		// the games' tiles take their moves from the same build
		if self.recent_rows(&game_pumps, &app_pumps, now) {
			self.home_publish();
		}
	}

	/// The rows the Saga reads: the game's (each pump row with its heart-rate proof, as `GET /v1/history` serves it)
	/// and every device's app rows from the app's latest Start over on (a phone's, slice 28: the app's history starts
	/// there), with the other computers' game rows beside them as rows of another source (slice 60, `far_records`: as
	/// every mirror carries them to the game, which keeps them past a phone's Start over). The Book's ladder chart reads
	/// them too.
	pub fn log_rows(&self) -> (Vec<history::Row>, Vec<history::Row>) {
		let proof = self.session.book();
		let game = self
			.session
			.store()
			.records()
			.iter()
			.map(|r| {
				let mut row = history::Row::of(r);
				row.proven = row.offered_pump() && proof.proof(r.row_ts).is_some_and(|p| p.verdict == Verdict::Proven);
				row
			})
			.collect();
		let own = self.session.app_rows();
		let start_over = own.start_over();
		let mut app: Vec<history::Row> =
			own.records().iter().filter(|r| after_start_over(&r.row(), start_over)).map(history::Row::of).collect();
		app.extend(self.session.far_records(0).iter().map(history::Row::of));
		(game, app)
	}

	/// The `log` area's intents: `log.more` (the next page of the earlier chapters), `log.open {day}` (the chapter whose
	/// page shows, "yyyy-MM-dd", or null as it closes), `log.best {day}` (the best-day moment showed for that game day)
	/// and `log.revealed` (today's page played its reveal, kept for the game day the Saga was last built on).
	///
	/// # Errors
	/// Why the intent was refused.
	pub fn log_intent(&mut self, intent: &Intent) -> Result<(), String> {
		let log = &mut self.book_log.log;
		match intent.kind() {
			"log.more" => log.chapters = log.chapters.max(CHAPTERS) + CHAPTERS,
			"log.open" => {
				log.open = match intent.arg("day") {
					Some(Value::Null) | None => None,
					Some(day) => Some(day.as_str().and_then(date_index).ok_or("log.open takes a day, yyyy-MM-dd")?),
				};
			}
			"log.best" => {
				let day = intent.arg("day").and_then(Value::as_str).ok_or("log.best takes a day")?.to_owned();
				date_index(&day).ok_or("log.best takes a day, yyyy-MM-dd")?;
				self.settings.desk.best_day = Some(day);
				self.save_settings();
			}
			"log.revealed" => {
				self.settings.desk.revealed = Some(civil(log.day));
				self.save_settings();
			}
			_ => return Err(intent.unknown()),
		}
		self.log_publish();
		Ok(())
	}
}
