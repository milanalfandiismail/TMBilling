//! Handler pembaruan profil portal member.

use std::sync::Arc;

use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::Response;
use serde_json::json;

use crate::models::user::{hash_password, verify_password};
use crate::state::AppState;
use crate::utils::http;
use crate::utils::validators;

use super::token::sesi;

pub async fn profile_update(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    body: axum::body::Bytes,
) -> Response {
    let Some(id) = sesi(&st, &headers) else {
        return http::err(401, "Silakan login terlebih dahulu");
    };
    let data = http::parse_json(&body);
    let nama_lengkap = data
        .get("nama_lengkap")
        .and_then(|v| v.as_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    if let Some(n) = &nama_lengkap {
        if n.chars().count() > 100 {
            return http::err(400, "Nama lengkap maksimal 100 karakter");
        }
    }
    let email = data
        .get("email")
        .map(|v| v.as_str().unwrap_or("").to_string());
    let no_hp = data
        .get("no_hp")
        .map(|v| v.as_str().unwrap_or("").to_string());
    let password = data
        .get("password")
        .and_then(|v| v.as_str())
        .filter(|p| !p.is_empty());
    let current_password = data
        .get("current_password")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    if password.is_some() {
        if current_password.is_empty() {
            return http::err(400, "Password saat ini wajib diisi untuk mengubah password");
        }
        let member = match crate::repositories::member::get_by_id(&st.pool, id).await {
            Ok(Some(m)) => m,
            _ => return http::err(404, "Member tidak ditemukan"),
        };
        if !verify_password(&member.password_hash, current_password) {
            return http::err(401, "Password saat ini salah");
        }
    }
    if let Some(e) = &email {
        if let Err(pesan) = validators::email(e) {
            return http::err(400, pesan);
        }
    }
    if let Some(hp) = &no_hp {
        if let Err(pesan) = validators::phone(hp) {
            return http::err(400, pesan);
        }
    }
    let hash = match password {
        Some(p) => match validators::password(p, 4, 16) {
            Ok(_) => Some(hash_password(p)),
            Err(pesan) => return http::err(400, pesan),
        },
        None => None,
    };
    let hasil = {
        let _guard = st.write().await;
        sqlx::query(
            "UPDATE member SET nama_lengkap = COALESCE(?, nama_lengkap), email = COALESCE(?, email),
                no_hp = COALESCE(?, no_hp), password_hash = COALESCE(?, password_hash) WHERE id = ?",
        )
        .bind(nama_lengkap)
        .bind(email)
        .bind(no_hp)
        .bind(hash)
        .bind(id)
        .execute(&st.pool)
        .await
    };
    match hasil {
        Ok(_) => http::json(
            200,
            json!({"success": true, "message": "Profil berhasil diperbarui"}),
        ),
        Err(e) => {
            eprintln!("[member_portal] Gagal update_profile id {id}: {e}");
            http::json(
                500,
                json!({"success": false, "error": "Gagal memperbarui profil"}),
            )
        }
    }
}
