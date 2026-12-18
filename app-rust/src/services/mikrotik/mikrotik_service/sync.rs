use super::Client;

/// Sinkronkan member satu per satu; kegagalan tidak menghentikan loop.
pub fn sync_members(client: &mut Client, members: &[String], profile: &str) -> (usize, usize) {
    let mut berhasil = 0;
    let mut gagal = 0;
    for nama in members {
        match client.add_user(nama, nama, profile) {
            Ok(()) => berhasil += 1,
            Err(e) => {
                gagal += 1;
                crate::utils::logger::rec(
                    "system",
                    "MIKROTIK_SYNC_FAIL",
                    &format!("Gagal menambah member {nama}: {e}"),
                );
            }
        }
    }
    (berhasil, gagal)
}

/// Padanan `_sync_mikrotik` Python: sinkronkan satu user hotspot di latar belakang.
pub async fn sync_member(
    st: &crate::state::AppState,
    aksi: &'static str,
    username: String,
    password: Option<String>,
) {
    let Ok(cfg) = crate::repositories::mikrotik::get_instance(&st.pool).await else {
        return;
    };
    if !cfg.enabled {
        return;
    }
    let (Some(host), Some(user)) = (
        cfg.host.clone().filter(|h| !h.is_empty()),
        cfg.username.clone().filter(|u| !u.is_empty()),
    ) else {
        return;
    };
    let pass = cfg.password.clone().unwrap_or_default();
    let profile = cfg
        .hotspot_profile
        .clone()
        .unwrap_or_else(|| "default".into());
    let port = cfg.port as u16;
    tokio::task::spawn_blocking(move || {
        let mut c = Client::new(&host, &user, &pass, port);
        if let Err(e) = c.login() {
            crate::utils::logger::rec(
                "system",
                "MIKROTIK_ERROR",
                &format!("Gagal login MikroTik: {e}"),
            );
            return;
        }
        let hasil = match aksi {
            "add" => c.add_user(
                &username,
                password.as_deref().unwrap_or(&username),
                &profile,
            ),
            "update" => match password.as_deref() {
                Some(p) => c.get_user(&username).and_then(|u| match u {
                    Some(id) => c.set_user_password(&id, p),
                    None => Ok(()),
                }),
                None => Ok(()),
            },
            _ => c.get_user(&username).and_then(|u| match u {
                Some(id) => c.remove_user(&id),
                None => Ok(()),
            }),
        };
        if let Err(e) = hasil {
            crate::utils::logger::rec(
                "system",
                "MIKROTIK_ERROR",
                &format!("Gagal {aksi} user {username}: {e}"),
            );
        }
    });
}
