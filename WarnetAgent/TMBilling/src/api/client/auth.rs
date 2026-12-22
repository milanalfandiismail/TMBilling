use super::super::models::{
    AdminLoginResponse, IdentifyResponse, MemberLoginResponse, StatusResponse,
};
use super::types::{ApiClient, ApiError};

impl ApiClient {
    pub async fn identify(&self, ip: &str, mac: &str) -> Result<IdentifyResponse, ApiError> {
        self.identify_with_role(ip, mac, "client").await
    }

    pub async fn identify_with_role(
        &self,
        ip: &str,
        mac: &str,
        role: &str,
    ) -> Result<IdentifyResponse, ApiError> {
        let body = serde_json::json!({ "ip_address": ip, "mac_address": mac, "role": role });
        self.post(&self.client_path("identify"), body).await
    }

    pub async fn status(
        &self,
        ip: &str,
        mac: &str,
        is_admin: bool,
    ) -> Result<StatusResponse, ApiError> {
        let role = if is_admin { "admin" } else { "client" };
        let body = serde_json::json!({ "ip_address": ip, "mac_address": mac, "role": role });
        self.post(&self.client_path("status"), body).await
    }

    /// Background polling observer khusus Game Launcher yang aman dari reset mode admin.
    #[allow(dead_code)] // dipakai TMGameLauncher via lib
    pub async fn status_launcher(&self, ip: &str, mac: &str) -> Result<StatusResponse, ApiError> {
        let body = serde_json::json!({ "ip_address": ip, "mac_address": mac, "role": "launcher" });
        self.post(&self.client_path("status"), body).await
    }

    pub async fn logout(&self, ip: &str, mac: &str) -> Result<(), ApiError> {
        let body = serde_json::json!({ "ip_address": ip, "mac_address": mac });
        let _: serde_json::Value = self.post(&self.client_path("selesai"), body).await?;
        Ok(())
    }

    pub async fn afk_lock(&self, ip: &str, mac: &str, pin: Option<&str>) -> Result<(), ApiError> {
        let body = serde_json::json!({ "ip_address": ip, "mac_address": mac, "pin": pin });
        let _: serde_json::Value = self.post(&self.client_path("afk-lock"), body).await?;
        Ok(())
    }

    pub async fn afk_unlock(&self, ip: &str, mac: &str, credential: &str) -> Result<(), ApiError> {
        let body =
            serde_json::json!({ "ip_address": ip, "mac_address": mac, "credential": credential });
        let _: serde_json::Value = self.post(&self.client_path("afk-unlock"), body).await?;
        Ok(())
    }

    pub async fn member_login(
        &self,
        ip: &str,
        mac: &str,
        username: &str,
        password: &str,
    ) -> Result<MemberLoginResponse, ApiError> {
        let body = serde_json::json!({
            "ip_address": ip,
            "mac_address": mac,
            "username": username,
            "password": password
        });
        self.post("/api/v1/public/auth/login", body).await
    }

    pub async fn admin_login(
        &self,
        ip: &str,
        mac: &str,
        username: &str,
        password: &str,
    ) -> Result<AdminLoginResponse, ApiError> {
        let body = serde_json::json!({
            "ip_address": ip,
            "mac_address": mac,
            "username": username,
            "password": password,
            "role": "admin"
        });
        self.post(&self.client_path("admin-login"), body).await
    }

    /// Best effort: server hanya mencatat siapa yang emergency login.
    pub async fn emergency_login(
        &self,
        ip: &str,
        mac: &str,
        username: &str,
    ) -> Result<(), ApiError> {
        let body =
            serde_json::json!({ "ip_address": ip, "mac_address": mac, "username": username });
        let _: Result<serde_json::Value, _> =
            self.post(&self.client_path("emergency-login"), body).await;
        Ok(())
    }
}
