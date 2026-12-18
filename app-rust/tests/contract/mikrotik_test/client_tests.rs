//! Test klien MikroTik.
use super::fake_ros::fake_ros;
use tmbilling_server::services::mikrotik::mikrotik_service::{sync_members, Client};

#[test]
fn login_menolak_password_salah() {
    let (port, _) = fake_ros(vec![vec![
        vec!["!trap", "=message=invalid user name or password"],
        vec!["!done"],
    ]]);
    let err = Client::new("127.0.0.1", "admin", "salah", port)
        .login()
        .unwrap_err();
    assert!(err.contains("invalid user name or password"), "{err}");
}

#[test]
fn login_memakai_chap_saat_routeros_mengirim_ret() {
    let (port, hits) = fake_ros(vec![
        vec![vec!["!done", "=ret=00112233445566778899aabbccddeeff"]],
        vec![vec!["!done"]],
    ]);
    Client::new("127.0.0.1", "admin", "secret", port)
        .login()
        .unwrap();
    let kedua = hits.lock().unwrap()[1].clone();
    assert!(
        kedua.contains(&"=response=00c17511d224a5e93170632807d36388aa".to_string()),
        "{kedua:?}"
    );
}

#[test]
fn sync_menghitung_berhasil_dan_gagal() {
    let (port, _) = fake_ros(vec![
        vec![vec!["!done"]],
        vec![vec!["!done"]],
        vec![vec!["!trap", "=message=already have user"], vec!["!done"]],
    ]);
    let mut client = Client::new("127.0.0.1", "admin", "x", port);
    client.login().unwrap();
    let (berhasil, gagal) = sync_members(&mut client, &["a".into(), "b".into()], "default");
    assert_eq!((berhasil, gagal), (1, 1));
}

#[test]
fn get_user_mengembalikan_id_dan_set_remove_memakai_id() {
    let (port, hits) = fake_ros(vec![
        vec![vec!["!done"]],
        vec![vec!["!re", "=.id=*95", "=name=alok"], vec!["!done"]],
        vec![vec!["!done"]],
        vec![vec!["!done"]],
    ]);
    let mut c = Client::new("127.0.0.1", "admin", "x", port);
    c.login().unwrap();
    assert_eq!(c.get_user("alok").unwrap().as_deref(), Some("*95"));
    c.set_user_password("*95", "baru1234").unwrap();
    c.remove_user("*95").unwrap();
    let h = hits.lock().unwrap();
    assert!(h[1].contains(&"?name=alok".to_string()), "{:?}", h[1]);
    assert!(
        h[2].contains(&"=password=baru1234".to_string()),
        "{:?}",
        h[2]
    );
    assert!(h[3].contains(&"=.id=*95".to_string()), "{:?}", h[3]);
}
