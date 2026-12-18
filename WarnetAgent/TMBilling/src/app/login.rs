use crate::api::client::to_sha256_hash;
use crate::polling;
use crate::state::TmApp;
use gpui_kit::prelude::*;

impl TmApp {
    pub(super) fn submit_login(&mut self, cx: &mut Context<Self>) {
        if self.auth_busy {
            return;
        }
        if !self.login.can_submit() {
            self.login.error = Some("Username dan password wajib diisi.".into());
            cx.notify();
            return;
        }
        let Some(client) = self.client.clone() else {
            self.login.error = Some("Belum terhubung ke server.".into());
            cx.notify();
            return;
        };
        self.login.busy = true;
        self.auth_busy = true;
        self.login.error = None;
        let (ip, mac) = polling::local_net().unwrap_or_default();
        let user = self.login.username.trim().to_string();
        let pass = self.login.password.clone();
        cx.notify();
        cx.spawn(async move |this, cx| {
            let res =
                polling::http(async move { client.member_login(&ip, &mac, &user, &pass).await })
                    .await;
            this.update(cx, |app, cx| {
                app.login.busy = false;
                match res {
                    Ok(r) if r.success => {
                        app.login.password.clear();
                        app.apply_login_result(true, None);
                        app.login_pending = true;
                        app.refresh_status(cx);
                    }
                    Ok(r) => {
                        let msg = crate::state::login_error(400, r.error.as_deref());
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(crate::api::client::ApiError::Http { status, message }) => {
                        let msg = crate::state::login_error(status, Some(&message));
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(crate::api::client::ApiError::Network(_)) => {
                        let msg = crate::state::login_error(0, None);
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(crate::api::client::ApiError::Parse) => {
                        app.apply_login_result(
                            false,
                            Some("Server mengirim jawaban tidak dikenal. Coba lagi."),
                        );
                    }
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }

    pub(super) fn submit_admin(&mut self, cx: &mut Context<Self>) {
        if self.auth_busy {
            return;
        }
        let (ip, mac) = crate::polling::local_net().unwrap_or_default();
        let (user, pass) = self.login.admin_credentials();
        let (user, pass) = (user.to_string(), pass.to_string());
        if user.is_empty() || pass.is_empty() {
            self.login.error = Some("Username dan password wajib diisi.".to_string());
            cx.notify();
            return;
        }
        self.login.error = None;
        // 1:1 Tauri: kredensial darurat dicocokkan offline dulu, server boleh mati.
        if crate::state::emergency_credentials_match(
            &to_sha256_hash(&user),
            &to_sha256_hash(&pass),
            &self.emergency_user,
            &self.emergency_token,
        ) {
            self.enter_admin_session("SYSTEM", "SYSTEM", true);
            self.login.admin_pass.clear();
            self.login.busy = false;
            if let Some(client) = self.client.clone() {
                let name = user.clone();
                let (ip, mac) = (ip.clone(), mac.clone());
                cx.spawn(async move |_, _| {
                    let _ = polling::http(
                        async move { client.emergency_login(&ip, &mac, &name).await },
                    )
                    .await;
                })
                .detach();
            }
            cx.notify();
            return;
        }
        self.auth_busy = true;
        let Some(client) = self.client.clone() else {
            self.auth_busy = false;
            self.login.error = Some("Belum terhubung ke server.".into());
            cx.notify();
            return;
        };
        cx.spawn(async move |this, cx| {
            let (ip, mac) = (ip.clone(), mac.clone());
            let result =
                polling::http(async move { client.admin_login(&ip, &mac, &user, &pass).await })
                    .await;
            this.update(cx, |app, cx| {
                match result {
                    Ok(res) if res.success => {
                        let data = res.user.unwrap_or_default();
                        let nama = data
                            .nama_lengkap
                            .filter(|n| !n.is_empty())
                            .or(data.username)
                            .unwrap_or_else(|| "Admin".to_string());
                        app.enter_admin_session(&nama, "ADMIN", false);
                        app.login.admin_pass.clear();
                        app.login.busy = false;
                    }
                    Ok(res) => {
                        let msg = res
                            .error
                            .unwrap_or_else(|| "Gagal masuk. Coba lagi.".to_string());
                        app.apply_login_result(false, Some(&msg));
                    }
                    Err(err) => {
                        let msg = err.to_string();
                        app.apply_login_result(false, Some(&msg));
                    }
                }
                cx.notify();
            })
            .ok();
        })
        .detach();
    }
}
