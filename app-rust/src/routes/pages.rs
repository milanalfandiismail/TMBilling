//! Halaman HTML: dashboard kasir, dokumentasi, dan portal publik.
//! Portal publik memakai data server-render minimal (grup, paket, spek) yang
//! memang dipakai template; sisanya diambil JavaScript lewat API.

use std::sync::Arc;

use axum::extract::{Query, State};
use axum::http::HeaderMap;
use std::collections::HashMap;
use axum::response::{Html, IntoResponse, Redirect, Response};
use serde_json::{json, Value};

use crate::services::settings::settings_service as set;
use crate::state::AppState;
use crate::templates;

pub(crate) async fn dasar(st: &AppState) -> Value {
    let ambil = |kunci: &'static str, bawaan: &'static str| set::get_or(st, kunci, bawaan);
    let tz_name = set::active_timezone(st).await;
    let warnet_address = ambil("warnet_address", "").await;
    let warnet_gmaps = ambil("warnet_gmaps", "").await;
    let gmaps_info = crate::utils::helpers::parse_google_maps_info(&warnet_gmaps, &warnet_address);
    json!({
        "warnet_title": ambil("warnet_title", "TMBilling").await,
        "warnet_address": warnet_address,
        "warnet_rules": ambil("warnet_announcement", "").await,
        "footer_label": ambil("warnet_title", "TMBilling").await,
        "gmaps_info": gmaps_info,
        "page_title": "TMBilling",
        "version": st.cfg.version,
        "v_cache": crate::assets::cache_version(),
        "user_timezone": tz_name,
        "timezone_label": crate::utils::time::tz_label(&tz_name),
    })
}

fn gagal_page(pesan: &str) -> Response {
    (
        axum::http::StatusCode::INTERNAL_SERVER_ERROR,
        Html(pesan.to_string()),
    )
        .into_response()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn halaman_memasang_header_csp_ber_nonce() {
        let ctx = json!({"version": "x", "v_cache": "1"});
        let res = halaman("kasir/login.html", ctx, "tok");
        assert_eq!(res.status(), axum::http::StatusCode::OK);
        let h = res.headers();
        let csp = h
            .get("content-security-policy-report-only")
            .or_else(|| h.get("content-security-policy"))
            .expect("header CSP");
        assert!(csp.to_str().unwrap().contains("'nonce-"));
    }
}

pub(crate) fn halaman(nama: &str, mut ctx: Value, csrf: &str) -> Response {
    let nonce = crate::middleware::security::nonce();
    if let Some(peta) = ctx.as_object_mut() {
        peta.insert("csp_nonce".to_string(), json!(nonce));
    }
    match templates::render_with(nama, minijinja::Value::from_serialize(&ctx), csrf) {
        Ok(html) => {
            let mut res = Html(html).into_response();
            crate::middleware::security::pasang_csp(res.headers_mut(), &nonce);
            res
        }
        Err(e) => gagal_page(&format!("Render gagal: {e}")),
    }
}

/// Halaman HTML yang menerbitkan ulang cookie CSRF bila browser sudah membuangnya.
pub(crate) fn halaman_csrf(nama: &str, ctx: Value, headers: &HeaderMap) -> Response {
    let (token, cookie) = crate::middleware::csrf::ensure_cookie(headers);
    let mut res = halaman(nama, ctx, &token);
    if let Some(v) = cookie.and_then(|c| c.parse().ok()) {
        res.headers_mut()
            .append(axum::http::header::SET_COOKIE, v);
    }
    res
}

fn gabung(ctx: &mut Value, tambahan: Value) {
    if let (Some(a), Some(b)) = (ctx.as_object_mut(), tambahan.as_object()) {
        a.extend(b.clone());
    }
}

async fn grup_json(st: &AppState) -> Value {
    let baris: Vec<(String, String, String)> = sqlx::query_as(
        "SELECT nama, COALESCE(warna,'#888888'), COALESCE(keterangan,'') FROM grup WHERE aktif = 1 ORDER BY nama",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    Value::Array(
        baris
            .into_iter()
            .map(|(nama, warna, keterangan)| json!({"nama": nama, "warna": warna, "keterangan": keterangan}))
            .collect(),
    )
}

pub async fn landing(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/landing/index.html", ctx, "")
}

pub async fn paket(State(st): State<Arc<AppState>>) -> Response {
    let mut ctx = dasar(&st).await;
    let grup = grup_json(&st).await;
    let paket: Vec<(String, i64, i64, i64, String)> = sqlx::query_as(
        "SELECT p.nama, p.durasi_menit, p.harga, p.kadaluarsa_hari, COALESCE(g.nama,'reguler')
         FROM paket p LEFT JOIN grup g ON g.id = p.grup_id
         WHERE p.aktif = 1 ORDER BY g.nama, p.harga",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    let groups: Vec<Value> = grup
        .as_array()
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .map(|g| {
            let nama = g["nama"].as_str().unwrap_or("").to_string();
            let daftar: Vec<Value> = paket
                .iter()
                .filter(|p| p.4 == nama)
                .map(|p| {
                    json!({"nama": p.0, "durasi_menit": p.1, "harga": p.2, "kadaluarsa_hari": p.3})
                })
                .collect();
            let mut g = g;
            g["active_paket_list"] = Value::Array(daftar);
            g
        })
        .collect();
    gabung(&mut ctx, json!({"groups": groups}));
    halaman("public/paket/index.html", ctx, "")
}

pub async fn livepc(State(st): State<Arc<AppState>>) -> Response {
    let mut ctx = dasar(&st).await;
    gabung(&mut ctx, json!({"groups": grup_json(&st).await}));
    halaman("public/livepc/index.html", ctx, "")
}

fn parse_hw_json(baseline: &str, current: &str) -> Value {
    serde_json::from_str::<Value>(baseline)
        .ok()
        .filter(|v| v.is_object())
        .or_else(|| serde_json::from_str::<Value>(current).ok().filter(|v| v.is_object()))
        .unwrap_or_else(|| json!({}))
}

fn hw_cpu_cores(hw: &Value) -> Value {
    hw.get("cpu")
        .and_then(|c| c.get("cores"))
        .or_else(|| hw.get("CpuCores"))
        .or_else(|| hw.get("cpu_cores"))
        .cloned()
        .filter(|v| !v.is_null())
        .unwrap_or(Value::Null)
}

fn hw_ram_sticks(hw: &Value) -> Vec<String> {
    let arr = hw
        .get("ram_sticks")
        .or_else(|| hw.get("RamSticks"))
        .and_then(Value::as_array);
    let Some(items) = arr else { return Vec::new() };
    items
        .iter()
        .filter_map(|v| {
            if let Some(s) = v.as_str() {
                Some(s.to_string())
            } else if v.is_object() {
                let cap = v.get("capacity").or_else(|| v.get("Capacity")).and_then(Value::as_str).unwrap_or("");
                let mhz = v.get("speed").or_else(|| v.get("Speed")).and_then(Value::as_str).unwrap_or("");
                let txt = format!("{cap} {mhz}").trim().to_string();
                if txt.is_empty() { None } else { Some(txt) }
            } else {
                None
            }
        })
        .collect()
}

fn teks_atau_belum(raw: &str) -> &str {
    let t = raw.trim();
    if t.is_empty() || t == "-" { "Belum Terkumpul" } else { t }
}

pub async fn specs(State(st): State<Arc<AppState>>) -> Response {
    let mut ctx = dasar(&st).await;
    let grup = grup_json(&st).await;
    type PcSpecRow = (i64, String, String, String, String, String, String, String, String);
    let mut pc: Vec<PcSpecRow> = sqlx::query_as(
        "SELECT pc.id, pc.kode, COALESCE(g.nama,'reguler'), COALESCE(g.warna,'#3b82f6'),
                COALESCE(h.cpu_name,''), COALESCE(h.gpu_name,''), COALESCE(h.total_ram,''),
                COALESCE(h.hardware_baseline,''), COALESCE(h.hardware_current_specs,'')
         FROM pc LEFT JOIN grup g ON g.id = pc.grup_id
         LEFT JOIN hardware_monitor h ON h.pc_id = pc.id
         WHERE pc.aktif = 1",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    pc.sort_by_key(|p| crate::utils::helpers::natural_sort_key(&p.1));

    let groups: Vec<Value> = grup
        .as_array()
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .filter_map(|mut g| {
            let nama = g["nama"].as_str().unwrap_or("").to_string();
            let daftar: Vec<Value> = pc
                .iter()
                .filter(|p| p.2 == nama)
                .map(|p| {
                    json!({
                        "kode": p.1,
                        "aktif": true,
                        "hardware": {
                            "cpu_name": teks_atau_belum(&p.4),
                            "gpu_name": teks_atau_belum(&p.5),
                            "total_ram": teks_atau_belum(&p.6),
                        },
                    })
                })
                .collect();
            if daftar.is_empty() {
                return None;
            }
            g["pc_list"] = Value::Array(daftar.clone());
            g["sorted_pc_list"] = Value::Array(daftar);
            Some(g)
        })
        .collect();

    let mut katalog = serde_json::Map::new();
    for (id, kode, grup_nama, warna, cpu, gpu, ram, baseline, current) in &pc {
        let hw = parse_hw_json(baseline, current);
        katalog.insert(
            kode.clone(),
            json!({
                "kode": kode,
                "grup": {"nama": grup_nama, "warna": warna},
                "online": st.online.is_online(*id),
                "cpu": {"name": teks_atau_belum(cpu), "cores": hw_cpu_cores(&hw)},
                "gpu": {"name": teks_atau_belum(gpu)},
                "ram": {"total": teks_atau_belum(ram), "sticks": hw_ram_sticks(&hw)},
            }),
        );
    }
    let katalog = serde_json::to_string(&katalog).unwrap_or_else(|_| "{}".into());
    gabung(
        &mut ctx,
        json!({"groups": groups, "specs_catalog_json": katalog}),
    );
    halaman("public/specs/index.html", ctx, "")
}

pub async fn games(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/game/index.html", ctx, "")
}

pub async fn tv(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/tv/index.html", ctx, "")
}

pub async fn tv_static(State(st): State<Arc<AppState>>) -> Response {
    let ctx = dasar(&st).await;
    halaman("public/tv/static.html", ctx, "")
}

pub async fn member_login(
    State(st): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
) -> Response {
    let ctx = dasar(&st).await;
    halaman(
        "public/member/login.html",
        ctx,
        &crate::utils::http::cookie(&headers, "csrf_token").unwrap_or_default(),
    )
}

pub async fn member_dashboard(
    State(st): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let Some(mid) = crate::routes::public::member_portal::sesi(&st, &headers) else {
        return Redirect::to("/member/login").into_response();
    };
    type MemberPageRow = (String, String, Option<String>, Option<String>, i64, Option<String>, String, Option<String>, bool);
    let member: Option<MemberPageRow> =
        sqlx::query_as(
            "SELECT m.username, m.nama_lengkap, m.email, m.no_hp, COALESCE(m.waktu_tersimpan,0),
                    m.kadaluarsa_pada, COALESCE(g.nama,'reguler'), m.dibuat_pada, COALESCE(m.aktif, 1)
             FROM member m LEFT JOIN grup g ON g.id = m.grup_id WHERE m.id = ?",
        )
        .bind(mid)
        .fetch_optional(&st.pool)
        .await
        .unwrap_or(None);
    let Some((username, nama, email, no_hp, menit, kadaluarsa, grup, dibuat_pada, aktif)) = member else {
        return Redirect::to("/member/login").into_response();
    };
    let halaman_ini = q.get("tx_page").and_then(|v| v.parse::<i64>().ok()).unwrap_or(1).max(1);
    let sesi_page_req = q.get("sesi_page").and_then(|v| v.parse::<i64>().ok()).unwrap_or(1).max(1);
    let sql_total_menit = format!(
        "SELECT COALESCE(SUM({}),0) FROM sesi s WHERE s.member_id = ?",
        crate::repositories::sql_fragments::MENIT_TERPAKAI_SQL
    );
    let total_menit: i64 = sqlx::query_scalar(&sql_total_menit)
    .bind(mid)
    .fetch_one(&st.pool)
    .await
    .unwrap_or(0);
    let total_spent: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(jumlah),0) FROM transaksi WHERE member_id = ? AND jumlah > 0 AND COALESCE(is_refunded,0) = 0",
    )
    .bind(mid)
    .fetch_one(&st.pool)
    .await
    .unwrap_or(0);
    let total_sesi: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM sesi WHERE member_id = ?")
        .bind(mid)
        .fetch_one(&st.pool)
        .await
        .unwrap_or(0);
    let sesi_pages = ((total_sesi + 9) / 10).max(1);
    let sesi_page = sesi_page_req.min(sesi_pages);
    type MemberSesiRow = (Option<String>, String, Option<String>, String, i64);
    let sql_sesi_member = format!(
        "SELECT p.kode, s.mulai_pada, s.selesai_pada, s.status,
                CAST({} AS INTEGER)
         FROM sesi s LEFT JOIN pc p ON p.id = s.pc_id
         WHERE s.member_id = ? ORDER BY s.mulai_pada DESC LIMIT 10 OFFSET ?",
        crate::repositories::sql_fragments::MENIT_TERPAKAI_SQL
    );
    let sesi: Vec<MemberSesiRow> = sqlx::query_as(&sql_sesi_member)
    .bind(mid)
    .bind((sesi_page - 1) * 10)
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    let tx_filter = crate::routes::public::member_portal::member_tx_filter_clause("all");
    let count_tx_sql = format!("SELECT COUNT(*) FROM transaksi WHERE member_id = ? AND {tx_filter}");
    let total_tx: i64 = sqlx::query_scalar(&count_tx_sql)
        .bind(mid)
        .fetch_one(&st.pool)
        .await
        .unwrap_or(0);
    let pages = ((total_tx + 9) / 10).max(1);
    let page = halaman_ini.min(pages);
    let txs_sql = format!(
        "SELECT jenis, jumlah, keterangan, COALESCE(dibuat_pada,''), COALESCE(is_refunded,0), COALESCE(menit,0), no_nota
         FROM transaksi WHERE member_id = ? AND {tx_filter} ORDER BY dibuat_pada DESC, id DESC LIMIT 10 OFFSET ?"
    );
    type MemberTxRow = (String, i64, Option<String>, String, i64, i64, Option<String>);
    let txs: Vec<MemberTxRow> = sqlx::query_as(&txs_sql)
    .bind(mid)
    .bind((page - 1) * 10)
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    let mut ctx = dasar(&st).await;
    gabung(&mut ctx, json!({
        "member": {
            "username": username, "nama_lengkap": nama, "email": email, "no_hp": no_hp,
            "waktu_tersimpan": menit, "kadaluarsa_pada": kadaluarsa, "dibuat_pada": dibuat_pada,
            "aktif": aktif, "grup": {"nama": grup}
        },
        "total_play_hours": (total_menit as f64 / 60.0 * 10.0).round() / 10.0,
        "total_spent": total_spent,
        "sesi_history": sesi.into_iter().map(|(kode, mulai, selesai, status, m)| json!({
            "menit_terpakai": m, "pc": {"kode": kode.unwrap_or_else(|| "-".into())},
            "mulai_pada": mulai, "selesai_pada": selesai, "status": status
        })).collect::<Vec<_>>(),
        "sesi_pagination": {
            "page": sesi_page, "pages": sesi_pages, "total": total_sesi,
            "has_prev": sesi_page > 1, "prev_num": sesi_page - 1,
            "has_next": sesi_page < sesi_pages, "next_num": sesi_page + 1
        },
        "transaksi_history": txs.into_iter().map(|(jenis, jumlah, ket, dibuat, refund, m, no_nota)| json!({
            "jenis": jenis, "jumlah": jumlah, "keterangan": ket, "dibuat_pada": dibuat,
            "is_refunded": refund == 1, "menit": m, "no_nota": no_nota,
            "jenis_display": crate::routes::public::member_portal::member_tx_jenis_display(&jenis)
        })).collect::<Vec<_>>(),
        "tx_pagination": {
            "page": page, "pages": pages, "total": total_tx,
            "has_prev": page > 1, "prev_num": page - 1,
            "has_next": page < pages, "next_num": page + 1
        }
    }));
    halaman(
        "public/member/dashboard.html",
        ctx,
        &crate::utils::http::cookie(&headers, "csrf_token").unwrap_or_default(),
    )
}

/// `/pc-status` publik: status meja tanpa membocorkan nama member.
pub async fn pc_status(State(st): State<Arc<AppState>>) -> Response {
    let mut baris: Vec<(i64, String, String, bool)> = sqlx::query_as(
        "SELECT pc.id, pc.kode, COALESCE(g.nama,'reguler'), pc.is_admin_mode
         FROM pc LEFT JOIN grup g ON g.id = pc.grup_id
         WHERE pc.aktif = 1",
    )
    .fetch_all(&st.pool)
    .await
    .unwrap_or_default();
    baris.sort_by_key(|r| crate::utils::helpers::natural_sort_key(&r.1));

    let sesi_aktif = crate::repositories::sesi::get_all_aktif(&st.pool)
        .await
        .unwrap_or_default();
    let mut by_pc: HashMap<i64, crate::models::sesi::Sesi> = HashMap::new();
    for s in sesi_aktif {
        if let Some(pc_id) = s.pc_id {
            by_pc.insert(pc_id, s);
        }
    }

    let now = crate::utils::time::now_db();
    let pcs: Vec<Value> = baris
        .into_iter()
        .map(|(pc_id, kode, grup, admin)| {
            let sesi = by_pc.get(&pc_id);
            let terpakai = sesi.is_some() || admin;
            let nama = if admin {
                "Admin / Teknisi"
            } else if let Some(s) = sesi {
                if s.tipe == "member" {
                    "Member"
                } else {
                    s.nama_guest.as_deref().unwrap_or("Guest")
                }
            } else {
                ""
            };
            let sisa_tampil = if admin {
                Some("ADMIN".to_string())
            } else {
                sesi.map(|s| {
                    let m = s.sisa_menit(now);
                    if m >= 60 {
                        format!("{}j {}m", m / 60, m % 60)
                    } else {
                        format!("{m}m")
                    }
                })
            };
            json!({
                "kode": kode,
                "grup": grup,
                "status": if terpakai { "terpakai" } else { "kosong" },
                "nama": nama,
                "sisa_waktu_display": sisa_tampil,
            })
        })
        .collect();
    crate::utils::http::json(200, json!(pcs))
}

fn sesi_kasir(
    st: &AppState,
    headers: &axum::http::HeaderMap,
) -> Option<crate::middleware::auth::SessionData> {
    let raw = crate::utils::http::cookie(headers, "tm_session")?;
    crate::middleware::auth::decode(&st.cfg, &raw)
}

pub async fn kasir_index(
    State(st): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
) -> Response {
    let Some(sesi) = sesi_kasir(&st, &headers) else {
        return Redirect::to("/kasir/login").into_response();
    };
    let mut ctx = dasar(&st).await;
    let tz_label = ctx["timezone_label"].as_str().unwrap_or("WITA").to_string();
    gabung(
        &mut ctx,
        json!({
            "user_timezone_label": tz_label,
            "username": sesi.uname,
            "session": {
                "username": sesi.uname,
                "kasir_role": sesi.role,
                "user_id": sesi.uid,
            },
        }),
    );
    halaman_csrf("kasir/index.html", ctx, &headers)
}

pub async fn documentation(
    State(st): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
) -> Response {
    let Some(sesi) = sesi_kasir(&st, &headers) else {
        return Redirect::to("/kasir/login").into_response();
    };
    let mut ctx = dasar(&st).await;
    gabung(&mut ctx, json!({"session": {"username": sesi.uname}}));
    halaman_csrf("kasir/documentation.html", ctx, &headers)
}
