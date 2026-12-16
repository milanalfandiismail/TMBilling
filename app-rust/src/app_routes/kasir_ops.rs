//! Route operasional kasir: sesi, blackout, member, shift, dan catatan.

use crate::routes::blackout::blackout_routes;
use crate::routes::member::member_routes;
use crate::routes::notes::note_routes;
use crate::routes::sesi::sesi_routes;
use crate::routes::shift::shift_routes;
use crate::state::AppState;
use axum::routing::{get, post};
use axum::Router;
use std::sync::Arc;

pub(super) fn kasir_ops_routes() -> Router<Arc<AppState>> {
    Router::new()
        .route(
            "/api/v1/kasir/sesi/buka-guest",
            post(sesi_routes::buka_guest),
        )
        .route(
            "/api/v1/kasir/sesi/buka-member",
            post(sesi_routes::buka_member),
        )
        .route(
            "/api/v1/kasir/sesi/buka-guest-batch",
            post(sesi_routes::buka_guest_batch),
        )
        .route(
            "/api/v1/kasir/sesi/tambah-waktu-batch",
            post(sesi_routes::tambah_waktu_batch),
        )
        .route(
            "/api/v1/kasir/sesi/tambah-waktu-sesi/{id}",
            post(sesi_routes::tambah_waktu_sesi),
        )
        .route(
            "/api/v1/kasir/sesi/pindah-pc/{id}",
            post(sesi_routes::pindah_pc),
        )
        .route("/api/v1/kasir/sesi/tutup/{id}", post(sesi_routes::tutup))
        .route(
            "/api/v1/kasir/sesi/tutup-batch",
            post(sesi_routes::tutup_batch),
        )
        .route(
            "/api/v1/kasir/sesi/refund-paket",
            post(sesi_routes::refund_paket),
        )
        .route("/api/v1/kasir/sesi/{id}", get(sesi_routes::detail))
        .route(
            "/api/v1/kasir/sesi/{id}/riwayat-paket",
            get(sesi_routes::riwayat_paket),
        )
        .route(
            "/api/v1/kasir/blackout/deteksi",
            post(blackout_routes::deteksi),
        )
        .route("/api/v1/kasir/blackout/list", get(blackout_routes::list))
        .route("/api/v1/kasir/blackout/dates", get(blackout_routes::dates))
        .route(
            "/api/v1/kasir/blackout/resolve/member/{id}",
            post(blackout_routes::resolve_member),
        )
        .route(
            "/api/v1/kasir/blackout/resolve/guest/sama/{id}",
            post(blackout_routes::resolve_guest_sama),
        )
        .route(
            "/api/v1/kasir/blackout/resolve/guest/lanjut/{id}",
            post(blackout_routes::resolve_guest_lanjut),
        )
        .route(
            "/api/v1/kasir/blackout/resolve/guest/tutup/{id}",
            post(blackout_routes::resolve_tutup),
        )
        .route(
            "/api/v1/kasir/blackout/force-all-and-detect",
            post(blackout_routes::force_all),
        )
        .route("/api/v1/kasir/blackout/clear", post(blackout_routes::clear))
        .route(
            "/api/v1/kasir/member",
            get(member_routes::list).post(member_routes::create),
        )
        .route(
            "/api/v1/kasir/member/",
            get(member_routes::list).post(member_routes::create),
        )
        .route(
            "/api/v1/kasir/member/tambah-waktu",
            post(member_routes::tambah_waktu),
        )
        .route(
            "/api/v1/kasir/member/refund-paket",
            post(member_routes::refund),
        )
        .route(
            "/api/v1/kasir/member/{id}",
            get(member_routes::detail)
                .put(member_routes::update)
                .delete(member_routes::hapus),
        )
        .route(
            "/api/v1/kasir/member/{id}/archive",
            post(member_routes::archive),
        )
        .route(
            "/api/v1/kasir/member/{id}/restore",
            post(member_routes::restore),
        )
        .route(
            "/api/v1/kasir/member/{id}/paket",
            get(member_routes::riwayat),
        )
        .route("/api/v1/kasir/shift/start", post(shift_routes::start))
        .route("/api/v1/kasir/shift/active", get(shift_routes::active))
        .route(
            "/api/v1/kasir/shift/summary",
            get(shift_routes::summary_aktif),
        )
        .route("/api/v1/kasir/shift/end", post(shift_routes::end))
        .route(
            "/api/v1/kasir/shift/force-close",
            post(shift_routes::force_close),
        )
        .route("/api/v1/kasir/shift/history", get(shift_routes::history))
        .route(
            "/api/v1/kasir/shift/kasir-list",
            get(shift_routes::kasir_list),
        )
        .route(
            "/api/v1/kasir/shift/receipt/{id}",
            get(shift_routes::receipt),
        )
        .route(
            "/api/v1/kasir/shift/{id}/summary",
            get(shift_routes::summary),
        )
        .route(
            "/api/v1/kasir/notes",
            get(note_routes::list).post(note_routes::create),
        )
        .route(
            "/api/v1/kasir/notes/",
            get(note_routes::list).post(note_routes::create),
        )
        .route(
            "/api/v1/kasir/notes/{filename}",
            get(note_routes::get)
                .put(note_routes::save)
                .delete(note_routes::hapus),
        )
        .route(
            "/api/v1/kasir/notes/{filename}/download",
            get(note_routes::download),
        )
        .route("/api/v1/kasir/notes/{filename}/pin", post(note_routes::pin))
        .route(
            "/api/v1/kasir/notes/{filename}/duplicate",
            post(note_routes::duplicate),
        )
}
