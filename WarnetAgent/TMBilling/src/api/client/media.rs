use super::super::models::GameItem;
use super::types::{ApiClient, ApiError};

impl ApiClient {
    /// Raw PNG body, no multipart and nothing written to disk.
    pub async fn upload_screenshot(&self, ip: &str, png: Vec<u8>) -> Result<(), ApiError> {
        let req = self
            .http
            .post(self.url("/api/v1/public/monitor/screenshot/upload"))
            .header("X-Client-Key", &self.api_key)
            .header("X-IP-Address", ip)
            .header(reqwest::header::CONTENT_TYPE, "image/png")
            .body(png);
        self.send(req).await.map(|_| ())
    }

    /// Mengambil daftar game & aplikasi dari `/api/v1/public/game`.
    #[allow(dead_code)] // dipakai TMGameLauncher via lib
    pub async fn games(&self) -> Result<Vec<GameItem>, ApiError> {
        #[derive(serde::Deserialize)]
        struct GameListResp {
            success: bool,
            data: Vec<GameItem>,
        }
        let req = self.http.get(self.url("/api/v1/public/game/all"));
        let body = self.send(req).await?;
        let res: GameListResp = serde_json::from_str(&body).map_err(|_| ApiError::Parse)?;
        if res.success {
            Ok(res.data)
        } else {
            Ok(Vec::new())
        }
    }

    /// Mengambil byte gambar dari URL (poster/cover) dengan timeout aman.
    #[allow(dead_code)] // dipakai TMGameLauncher via lib
    pub async fn fetch_image_bytes(&self, url: &str) -> Option<Vec<u8>> {
        let full_url = if url.starts_with("http://") || url.starts_with("https://") {
            url.to_string()
        } else {
            self.url(url)
        };
        let resp = self
            .http
            .get(&full_url)
            .timeout(std::time::Duration::from_secs(10))
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let bytes = resp.bytes().await.ok()?.to_vec();
        if bytes.is_empty() {
            None
        } else {
            Some(bytes)
        }
    }

    /// Bytes of the QRIS image, reused from RAM while the source URL is unchanged.
    pub async fn qris_bytes(&self, url: &str) -> Option<Vec<u8>> {
        if let Some(hit) = crate::qris_cache::last_for(url) {
            return Some(hit);
        }
        let resp = self
            .http
            .get(url)
            .timeout(std::time::Duration::from_secs(10))
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let bytes = resp.bytes().await.ok()?.to_vec();
        if bytes.is_empty() {
            return None;
        }
        crate::qris_cache::remember(url, &bytes);
        Some(bytes)
    }

    /// Paket exe klien terbaru dari server; `None` bila server belum menyediakan.
    pub async fn update_bytes(&self) -> Option<Vec<u8>> {
        let resp = self
            .http
            .get(self.url(&self.client_path("update.exe")))
            .header("X-Client-Key", &self.api_key)
            .timeout(std::time::Duration::from_secs(120))
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let bytes = resp.bytes().await.ok()?.to_vec();
        if bytes.is_empty() {
            None
        } else {
            Some(bytes)
        }
    }
}
