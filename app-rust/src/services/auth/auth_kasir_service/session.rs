use crate::models::user::User;
use crate::repositories::user as user_repo;
use crate::services::auth::AuthError;
use crate::utils::logger::audit;
use sqlx::SqlitePool;

pub async fn logout(username: &str, ip: &str, agent: &str) {
    audit(
        username,
        "LOGOUT",
        &format!("Kasir {username} logout"),
        None,
        ip,
        agent,
    );
}

pub async fn check_session(pool: &SqlitePool, user_id: Option<i64>) -> anyhow::Result<Option<User>> {
    let Some(id) = user_id else {
        return Ok(None);
    };
    match user_repo::get_by_id(pool, id).await? {
        Some(u) if u.active() => Ok(Some(u)),
        _ => Ok(None),
    }
}

pub async fn validate_admin(
    pool: &SqlitePool,
    username: &str,
    password: &str,
    ip: &str,
    agent: &str,
) -> Result<User, AuthError> {
    if username.is_empty() || password.is_empty() {
        return Err(AuthError::new(401, "Kredensial wajib diisi"));
    }
    let user = user_repo::find_by_username(pool, username)
        .await
        .ok()
        .flatten();
    let Some(user) = user else {
        audit(
            username,
            "ADMIN_CHECK_FAILED",
            &format!("Username:{username} - Salah password / tidak ditemukan"),
            None,
            ip,
            agent,
        );
        return Err(AuthError::new(401, "Username atau password salah"));
    };
    if !user.active() {
        audit(
            username,
            "ADMIN_CHECK_INACTIVE",
            &format!("User:{username} tidak aktif"),
            None,
            ip,
            agent,
        );
        return Err(AuthError::new(
            403,
            "Akun Anda dinonaktifkan oleh administrator",
        ));
    }
    if !user.check_password(password).await {
        audit(
            username,
            "ADMIN_CHECK_FAILED",
            &format!("Username:{username} - Salah password / tidak ditemukan"),
            None,
            ip,
            agent,
        );
        return Err(AuthError::new(401, "Username atau password salah"));
    }
    if user.role() != "admin" {
        audit(
            username,
            "ADMIN_CHECK_DENIED",
            &format!("User:{username} bukan admin"),
            None,
            ip,
            agent,
        );
        return Err(AuthError::new(403, "Akses ditolak. Perlu hak akses Admin."));
    }
    audit(
        username,
        "ADMIN_CHECK_SUCCESS",
        &format!("User:{username} berhasil verifikasi admin"),
        None,
        ip,
        agent,
    );
    Ok(user)
}
