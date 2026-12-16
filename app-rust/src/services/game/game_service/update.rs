use super::helper::{
    hapus_icon, nilai_bool, normalize_kategori, sekarang, simpan_icon, teks_opsional, tipe_valid,
};
use crate::models::game::Game;
use crate::repositories::game as game_repo;
use crate::state::AppState;
use crate::utils::{http::Upload, logger, validators};
use serde_json::{json, Value};

pub async fn update(
    st: &AppState,
    game_id: i64,
    data: &Value,
    upload: Option<&Upload>,
    operator: &str,
) -> Result<Game, String> {
    let mut game = game_repo::get_by_id(&st.pool, game_id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Data game/aplikasi tidak ditemukan")?;
    let nama_sebelum = game.nama.clone();
    let tipe_sebelum = game.tipe();
    let kategori_sebelum = game.kategori.clone();

    if let Some(raw) = data.get("nama").and_then(Value::as_str) {
        game.nama = validators::text(raw, 2, 100, "Nama Game/Aplikasi", true)?;
    }
    if let Some(raw) = data.get("tipe").and_then(Value::as_str) {
        game.tipe = Some(tipe_valid(Some(raw))?);
    }
    if data.get("kategori").is_some() {
        game.kategori = normalize_kategori(data.get("kategori"))?;
    }
    if data.get("exe_path").is_some() {
        game.exe_path = teks_opsional(data, "exe_path", "Executable Path")?;
    }
    if data.get("argumen").is_some() {
        game.argumen = teks_opsional(data, "argumen", "Argumen Eksekusi")?;
    }
    if data.get("aktif").is_some() {
        game.aktif = Some(nilai_bool(data.get("aktif")).unwrap_or(true));
    }

    let hapus = data
        .get("hapus_icon")
        .map(|v| match v {
            Value::Bool(b) => *b,
            Value::String(s) => s.trim().eq_ignore_ascii_case("true"),
            _ => false,
        })
        .unwrap_or(false);
    if hapus {
        if let Some(old) = game.icon.clone() {
            hapus_icon(st, &old).await;
            game.icon = None;
        }
    } else if let Some(u) = upload {
        if let Some(old) = game.icon.clone() {
            hapus_icon(st, &old).await;
        }
        game.icon = Some(simpan_icon(st, u).await?);
    }

    game.updated_at = Some(sekarang());
    game.operator_id = Some(operator.to_string());
    let _guard = st.write().await;
    game_repo::update(&st.pool, &game)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "GAME_UPDATE",
        &format!("Item '{nama_sebelum}' berhasil diperbarui"),
        None,
        "",
        "",
        json!({
            "nama_sebelum": nama_sebelum,
            "nama_baru": game.nama,
            "tipe_sebelum": tipe_sebelum,
            "tipe_baru": game.tipe(),
            "kategori_sebelum": kategori_sebelum,
            "kategori_baru": game.kategori,
            "exe_path": game.exe_path,
        }),
    );
    Ok(game)
}
