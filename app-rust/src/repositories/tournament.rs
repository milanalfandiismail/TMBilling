//! Query turnamen, tahap, tim, dan match.

mod baca;
mod common;
mod tulis;

pub use self::{
    baca::{
        get_all, get_by_id, get_by_nama, get_match, get_stage, matches_by_turnamen,
        matches_of_stage, nama_tim, stages, stages_all, team_counts, teams, teams_by_ids,
    },
    tulis::{
        delete, insert_match, insert_stage, insert_team, set_slot, set_stage_status, set_status,
        update_skor,
    },
};
