use axum::response::Response;
use serde_json::json;

use crate::utils::http;

pub(super) async fn verify_github_digest(
    tmp_path: &std::path::Path,
    sha256: &str,
) -> Result<(), Response> {
    // Verifikasi silang dengan digest sha256 paket di GitHub release.
    let data = match crate::routes::settings::migration_routes::release().await {
        Ok(d) => d,
        Err(e) => {
            let _ = tokio::fs::remove_file(tmp_path).await;
            return Err(http::json(
                400,
                json!({"success": false, "error": format!("Gagal memverifikasi SHA-256 ke GitHub: {e}")}),
            ));
        }
    };
    let digest = crate::routes::settings::migration_routes::client_asset(&data).and_then(|a| {
        a.get("digest")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string())
    });
    let Some(digest) = digest else {
        let _ = tokio::fs::remove_file(tmp_path).await;
        return Err(http::json(
            400,
            json!({"success": false, "error": "GitHub release tidak menyediakan digest sha256 untuk TMBilling.exe"}),
        ));
    };
    if !crate::routes::settings::migration_routes::cocok_digest(&digest, sha256) {
        let _ = tokio::fs::remove_file(tmp_path).await;
        return Err(http::json(
            400,
            json!({"success": false, "error": format!("SHA-256 paket tidak sama dengan GitHub release ({digest} vs {sha256})")}),
        ));
    }
    Ok(())
}
