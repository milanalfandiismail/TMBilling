use super::support::*;
use axum::http::StatusCode;

#[tokio::test]
async fn lima_password_salah_berujung_429() {
    let (_dir, st) = state("throttle").await;
    // Username unik: login sukses pada test lain membersihkan kunci IP yang sama.
    add_user(&st, "throttle1", "kasir").await;
    for i in 1..=5 {
        let reply = login(st.clone(), "throttle1", "salah").await;
        assert_eq!(
            reply.status,
            StatusCode::UNAUTHORIZED,
            "percobaan {i}: {}",
            reply.body
        );
    }
    let reply = login(st.clone(), "throttle1", "salah").await;
    assert_eq!(
        reply.status,
        StatusCode::TOO_MANY_REQUESTS,
        "{}",
        reply.body
    );
}
