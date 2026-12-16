//! Monitor hardware: telemetri client, daftar kasir, baseline, proses.

#[path = "monitor_routes/afk.rs"]
mod afk;
#[path = "monitor_routes/common.rs"]
mod common;
#[path = "monitor_routes/process.rs"]
mod process;
#[path = "monitor_routes/remote.rs"]
mod remote;
#[path = "monitor_routes/screenshot.rs"]
mod screenshot;
#[path = "monitor_routes/screenshot_query.rs"]
mod screenshot_query;
#[path = "monitor_routes/telemetry.rs"]
mod telemetry;

pub use self::{
    afk::{remote_afk_lock, remote_afk_unlock},
    common::_METHODS,
    process::{baseline, kill_proses, trigger_proses},
    remote::{remote_action, remote_batch},
    screenshot::{screenshot_trigger, screenshot_upload},
    screenshot_query::{screenshot_all, screenshot_image, screenshot_status},
    telemetry::{all, hapus, one, proses, receive},
};
