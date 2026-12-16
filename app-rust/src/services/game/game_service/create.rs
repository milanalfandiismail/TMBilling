use super::helper::{
    nilai_bool, normalize_kategori, sekarang, simpan_icon, teks_opsional, tipe_valid,
};
use crate::models::game::Game;
use crate::repositories::game as game_repo;
use crate::state::AppState;
use crate::utils::{http::Upload, logger, validators};
use serde_json::{json, Value};

pub async fn create(
    st: &AppState,
    data: &Value,
    upload: Option<&Upload>,
    operator: &str,
) -> Result<Game, String> {
    let nama = validators::text(
        data.get("nama").and_then(Value::as_str).unwrap_or(""),
        2,
        100,
        "Nama Game/Aplikasi",
        true,
    )?;
    let icon = match upload {
        Some(u) => Some(simpan_icon(st, u).await?),
        None => None,
    };
    let kategori = normalize_kategori(data.get("kategori"))?;
    let tipe = tipe_valid(data.get("tipe").and_then(Value::as_str))?;
    let exe_path = teks_opsional(data, "exe_path", "Executable Path")?;
    let argumen = teks_opsional(data, "argumen", "Argumen Eksekusi")?;
    let aktif = nilai_bool(data.get("aktif")).unwrap_or(true);

    let game = Game {
        id: 0,
        nama,
        tipe: Some(tipe.clone()),
        kategori,
        exe_path,
        argumen,
        icon,
        aktif: Some(aktif),
        created_at: Some(sekarang()),
        updated_at: Some(sekarang()),
        operator_id: Some(operator.to_string()),
    };
    let _guard = st.write().await;
    let id = game_repo::insert(&st.pool, &game)
        .await
        .map_err(|e| e.to_string())?;
    logger::audit_json(
        operator,
        "GAME_CREATE",
        &format!(
            "Item '{}' ({tipe}) berhasil ditambahkan ke katalog",
            game.nama
        ),
        None,
        "",
        "",
        json!({"nama": game.nama, "tipe": game.tipe, "kategori": game.kategori, "exe_path": game.exe_path, "argumen": game.argumen}),
    );
    game_repo::get_by_id(&st.pool, id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Data game/aplikasi tidak ditemukan".into())
}
