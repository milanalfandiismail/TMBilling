//! Kontrak perangkat: telemetri, screenshot privat, remote action, uptime, VNC.

#[path = "device_test/remote.rs"]
mod remote;
#[path = "device_test/server_monitor.rs"]
mod server_monitor;
#[path = "device_test/support.rs"]
mod support;
#[path = "device_test/telemetri.rs"]
mod telemetri;
#[path = "device_test/vnc_uptime.rs"]
mod vnc_uptime;
