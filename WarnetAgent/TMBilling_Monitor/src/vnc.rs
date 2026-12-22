mod debug;
mod net;
mod registry;
mod start;

pub(super) use debug::log_debug;
#[cfg(test)]
pub(super) use debug::obfuscate_vnc_password;
pub(super) use net::{
    find_tvnserver_path, get_process_listening_on_port, has_active_vnc_connections,
    is_port_open_local,
};
#[cfg(test)]
pub(super) use net::{is_established_for_port, listening_pid_from_netstat};
pub(super) use registry::{stop_tightvnc_portable, write_vnc_password_to_registry};
pub(super) use start::start_tightvnc_portable;

#[derive(serde::Deserialize)]
pub(super) struct TelemetryResponse {
    #[serde(default)]
    pub(super) polling_interval: Option<u64>,
}
