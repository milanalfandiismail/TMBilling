//! Akses tabel `hardware_monitor` dan `pc_process`.

#[path = "hardware/keamanan.rs"]
mod keamanan;
#[path = "hardware/monitor.rs"]
mod monitor;
#[path = "hardware/process.rs"]
mod process;

pub use keamanan::{delete_by_id, last_update, set_keamanan, Keamanan};
pub use monitor::{get_all, get_by_id, get_by_pc_id, insert_row, pc_meta, update_metrics, Metrik};
pub use process::{process_names, processes, replace_processes};
