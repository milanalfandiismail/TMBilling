#[path = "tests/alerts.rs"]
mod alerts;
#[path = "tests/input_modal.rs"]
mod input_modal;
#[path = "tests/lifecycle.rs"]
mod lifecycle;
#[path = "tests/kiosk_restore.rs"]
mod kiosk_restore;
#[path = "tests/status_afk.rs"]
mod status_afk;

use super::super::*;

fn status(kind: &str, sisa: Option<u32>) -> StatusResponse {
    StatusResponse {
        status: kind.to_string(),
        sisa_waktu: sisa,
        nama: Some("budi".into()),
        grup: Some("REGULAR".into()),
        ..Default::default()
    }
}
