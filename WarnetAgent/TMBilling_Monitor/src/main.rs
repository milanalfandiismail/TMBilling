#![windows_subsystem = "windows"]
#![allow(non_snake_case)]
#![allow(unused_imports)]

use des::cipher::{generic_array::GenericArray, BlockEncrypt, KeyInit};
use des::Des;
use once_cell::sync::Lazy;
use once_cell::sync::OnceCell;
use serde::Deserialize;
use serde_json::json;
use sha2::{Digest, Sha256};
use std::fs;
use std::fs::File;
use std::fs::OpenOptions;
use std::os::windows::fs::OpenOptionsExt;
use std::os::windows::process::CommandExt;
use std::path::Path;
use std::process::Command;
use std::sync::{Mutex, RwLock};
use std::thread;
use std::time::Duration;
use std::time::Instant;
use winreg::enums::*;
use winreg::RegKey;
use wmi::{COMLibrary, WMIConnection};

mod telemetry;
use telemetry::*;

#[allow(dead_code)]
mod config_crypto;
use config_crypto::*;

mod vnc;
use vnc::*;

mod monitor;
use monitor::*;

fn main() {
    monitor::run();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_obfuscation() {
        let encrypted = obfuscate_vnc_password("milan");
        println!("ENCRYPTED MILAN: {:?}", encrypted);
        assert_eq!(encrypted, vec![251, 239, 20, 218, 120, 248, 213, 8]);
    }

    #[test]
    fn netstat_matches_exact_port_only() {
        assert!(is_established_for_port(
            "  TCP    0.0.0.0:5900    10.0.0.5:52000    ESTABLISHED    4321",
            5900
        ));
        assert!(!is_established_for_port(
            "  TCP    0.0.0.0:59001   10.0.0.5:52000    ESTABLISHED    4321",
            5900
        ));
        assert!(!is_established_for_port(
            "  TCP    0.0.0.0:5900    127.0.0.1:52000    ESTABLISHED    4321",
            5900
        ));
        assert!(!is_established_for_port(
            "  TCP    0.0.0.0:5900    10.0.0.5:52000    LISTENING    4321",
            5900
        ));
    }

    #[test]
    fn netstat_listener_pid_parsed() {
        let out = "  TCP    0.0.0.0:5900    0.0.0.0:0    LISTENING    7788";
        assert_eq!(
            listening_pid_from_netstat(out, 5900),
            Some("7788".to_string())
        );
        assert_eq!(listening_pid_from_netstat(out, 5901), None);
    }
}
