use super::session::{decode, is_revoked, SessionData, COOKIE};
use crate::models::user::User;
use crate::repositories::user as user_repo;
use crate::state::AppState;
use crate::utils::http;
use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum::http::StatusCode;
use axum::response::Response;
use std::sync::Arc;

pub struct Kasir {
    pub user: User,
    pub session: SessionData,
}

impl Kasir {
    pub fn is_admin(&self) -> bool {
        self.user.role() == "admin"
    }
}

impl FromRequestParts<Arc<AppState>> for Kasir {
    type Rejection = Response;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &Arc<AppState>,
    ) -> Result<Self, Self::Rejection> {
        let raw = http::cookie(&parts.headers, COOKIE)
            .ok_or_else(|| http::err(401, "Silakan login terlebih dahulu"))?;
        let session = decode(&state.cfg, &raw)
            .ok_or_else(|| http::err(401, "Silakan login terlebih dahulu"))?;
        if is_revoked(state, &session) {
            return Err(http::err(
                401,
                "Sesi telah kedaluwarsa, silakan login kembali",
            ));
        }
        let user = if let Some(cached) = parts.extensions.get::<User>().cloned() {
            cached
        } else {
            match user_repo::get_by_id(&state.pool, session.uid).await {
                Ok(Some(u)) if u.active() => u,
                Ok(_) => return Err(http::err(401, "Sesi tidak valid, silakan login kembali")),
                Err(e) => {
                    crate::utils::logger::rec("auth", "GUARD_SESSION_DB_ERROR", &e.to_string());
                    return Err(http::err(500, "Gagal memeriksa sesi. Coba lagi."));
                }
            }
        };
        let mut session = session;
        session.role = user.role().to_string();
        Ok(Self { user, session })
    }
}

/// Guard `@admin_required`.
#[allow(clippy::result_large_err)]
pub fn admin_only(kasir: &Kasir) -> Result<(), Response> {
    if kasir.user.role() == "admin" {
        Ok(())
    } else {
        Err(http::json(
            StatusCode::FORBIDDEN.as_u16(),
            serde_json::json!({"error": "Akses Ditolak. Hanya Admin yang diizinkan."}),
        ))
    }
}

/// Gate shift: admin bebas, kasir wajib punya shift AKTIF.
pub async fn shift_required(st: &AppState, kasir: &Kasir) -> Result<(), axum::response::Response> {
    if kasir.user.role() == "admin" {
        return Ok(());
    }
    let aktif: Option<String> = sqlx::query_scalar(
        "SELECT status FROM shift_record WHERE kasir_id = ? AND status = 'AKTIF'",
    )
    .bind(kasir.user.id)
    .fetch_optional(&st.pool)
    .await
    .map_err(|e| crate::utils::http::err(500, e.to_string()))?;
    if aktif.is_none() {
        return Err(crate::utils::http::err(
            400,
            "Harap buka shift terlebih dahulu sebelum melayani transaksi.",
        ));
    }
    Ok(())
}
