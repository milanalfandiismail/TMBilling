//! Halaman HTML: dashboard kasir, dokumentasi, dan portal publik.
//! Portal publik memakai data server-render minimal (grup, paket, spek) yang
//! memang dipakai template; sisanya diambil JavaScript lewat API.

mod kasir;
mod member;
mod portal;
mod shared;
mod specs;

pub use self::kasir::kasir_index;
pub use self::member::{member_dashboard, member_login};
pub use self::portal::{games, landing, livepc, paket, pc_status, tv, tv_static};
pub(crate) use self::shared::{dasar, halaman_csrf};
pub use self::specs::specs;

#[cfg(test)]
mod tests {
    use super::shared::halaman;
    use serde_json::json;

    #[test]
    fn halaman_memasang_header_csp_ber_nonce() {
        let ctx = json!({"version": "x", "v_cache": "1"});
        let res = halaman("kasir/login.html", ctx, "tok");
        assert_eq!(res.status(), axum::http::StatusCode::OK);
        let h = res.headers();
        let csp = h.get("content-security-policy").expect("header CSP");
        assert!(csp.to_str().unwrap().contains("'nonce-"));
    }
}
