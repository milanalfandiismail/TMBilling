use axum::extract::State;
use axum::response::Response;
use serde_json::json;
use std::sync::atomic::{AtomicBool, Ordering};

use crate::middleware::auth::{self, Kasir};
use crate::repositories::mikrotik as cfg_repo;
use crate::services::mikrotik::mikrotik_service::{sync_members, Client};
use crate::utils::{http, logger};

use super::common::St;

static SYNC_RUNNING: AtomicBool = AtomicBool::new(false);

pub async fn sync_all(State(state): St, kasir: Kasir) -> Response {
    if let Err(res) = auth::admin_only(&kasir) {
        return res;
    }
    let cfg = match cfg_repo::get_instance(&state.pool).await {
        Ok(c) => c,
        Err(e) => return http::json(500, json!({"error": e.to_string()})),
    };
    if !cfg.enabled {
        return http::json(
            400,
            json!({"error": "Integrasi MikroTik belum diaktifkan."}),
        );
    }
    if SYNC_RUNNING.swap(true, Ordering::SeqCst) {
        return http::json(
            409,
            json!({"error": "Sinkronisasi massal sedang berjalan."}),
        );
    }
    let host = cfg.host.clone().unwrap_or_default();
    let username = cfg.username.clone().unwrap_or_default();
    let password = cfg.password.clone().unwrap_or_default();
    let profile = cfg
        .hotspot_profile
        .clone()
        .unwrap_or_else(|| "default".into());
    let port = cfg.port as u16;
    let mut client = Client::new(&host, &username, &password, port);
    let (ok, msg) = client.test_connection();
    if !ok {
        SYNC_RUNNING.store(false, Ordering::SeqCst);
        return http::json(400, json!({"error": format!("Koneksi gagal: {msg}")}));
    }
    let members: Vec<String> = sqlx::query_scalar("SELECT username FROM member")
        .fetch_all(&state.pool)
        .await
        .unwrap_or_default();
    let jumlah = members.len();
    tokio::spawn(async move {
        // Reset lock juga saat task panik.
        struct Guard;
        impl Drop for Guard {
            fn drop(&mut self) {
                SYNC_RUNNING.store(false, Ordering::SeqCst);
            }
        }
        let _guard = Guard;
        let mut client = Client::new(&host, &username, &password, port);
        match client.login() {
            Ok(()) => {
                let (berhasil, gagal) = sync_members(&mut client, &members, &profile);
                logger::rec(
                    "system",
                    "MIKROTIK_SYNC",
                    &format!(
                        "Sinkronisasi massal selesai. {berhasil} berhasil, {gagal} gagal dari {jumlah} member."
                    ),
                );
            }
            Err(e) => logger::rec(
                "system",
                "MIKROTIK_ERROR",
                &format!("Gagal login saat sinkronisasi massal: {e}"),
            ),
        }
    });
    logger::rec(
        &kasir.user.username,
        "MIKROTIK_SYNC",
        &format!("Sinkronisasi massal {jumlah} member berjalan di latar belakang"),
    );
    http::json(
        200,
        json!({"success": true, "message": format!("Sinkronisasi massal {jumlah} member sedang berjalan di latar belakang.")}),
    )
}
