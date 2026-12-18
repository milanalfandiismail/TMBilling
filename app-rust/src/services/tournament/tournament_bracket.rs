//! Logika bracket Playoffs (single elimination) dan Swiss matchmaking.

#[path = "tournament_bracket/helpers.rs"]
mod helpers;
#[path = "tournament_bracket/pairing.rs"]
mod pairing;
#[path = "tournament_bracket/playoff.rs"]
mod playoff;
#[path = "tournament_bracket/standings.rs"]
mod standings;

pub(super) use helpers::{acak, advance, now_db, salah};
pub(super) use pairing::pair_swiss;
pub(super) use playoff::generate_bracket;
pub use standings::standings;
