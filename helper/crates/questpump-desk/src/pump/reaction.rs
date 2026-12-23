//! The armour's reaction to what a pump won, on its Result: one a Result, the highest it earned
//! (`contract/fixtures/reaction.json`, whose cases it follows; the phones' `Reaction`).

use crate::facts::Facts;

/// What the armour does, by its film in `contract/figures/` (`figures.json`'s `extras`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum Reaction {
	/// A level or a Paragon rank: the standard raised.
	Level,
	/// A colour new to the player's ladder: a step forward, the sash and the crest in it.
	Color,
	/// A record: a fist up, every rune flaring.
	Record,
	/// A pump done: the fist to the breastplate, a nod, a breath out.
	Done,
}

/// What a Result that celebrates says the pump won.
#[expect(clippy::struct_excessive_bools, reason = "the case file's four facts, one field each")]
pub(super) struct Won {
	/// The banner turns to a level or a Paragon rank.
	pub turned: bool,
	/// One of its unlocks brings a colour new to its ladder (`new_colour`).
	pub colour: bool,
	/// One of its rows plays the record's event.
	pub record: bool,
	/// A row opens the Legendary moment at Continue, which has its own figure.
	pub legendary: bool,
}

impl Reaction {
	/// The Result's reaction; none beside a Legendary moment to come.
	pub(super) fn of(won: &Won) -> Option<Self> {
		if won.legendary {
			None
		} else if won.turned {
			Some(Self::Level)
		} else if won.colour {
			Some(Self::Color)
		} else if won.record {
			Some(Self::Record)
		} else {
			Some(Self::Done)
		}
	}

	/// Its film's name.
	pub(super) fn figure(self) -> &'static str {
		match self {
			Self::Level => "react_level",
			Self::Color => "react_color",
			Self::Record => "react_record",
			Self::Done => "react_done",
		}
	}
}

/// Whether the step at `rung` brings `ladder` a colour the rung below lacks; a step said `quiet`ly (won back, or an
/// orange or gold one its climb only opened) brings none.
pub(super) fn new_colour(facts: &Facts, ladder: u8, rung: u8, quiet: bool) -> bool {
	let rung = i64::from(rung);
	!quiet && facts.rung_quality(ladder, rung) != facts.rung_quality(ladder, rung - 1)
}
