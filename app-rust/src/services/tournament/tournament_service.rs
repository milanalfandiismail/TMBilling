//! Logika bracket Playoffs (single elimination) dan Swiss matchmaking.

mod create;
mod create_stage;
mod query;
mod skor;
mod stage;
mod swiss;

#[path = "tournament_bracket.rs"]
mod tournament_bracket;
pub use tournament_bracket::standings;

pub type Hasil<T> = Result<T, (u16, String)>;

fn galat(e: sqlx::Error) -> (u16, String) {
    (500, e.to_string())
}

pub use create::create;
pub use query::{detail, list};
pub use skor::update_skor;
pub use stage::{delete, finish_stage};
pub use swiss::next_swiss;
