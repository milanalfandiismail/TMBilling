use super::super::models::WarnetConfig;
use super::types::{qris_source, ApiClient, ApiError};

impl ApiClient {
    pub async fn warnet_config(&self) -> Result<WarnetConfig, ApiError> {
        let mut config: WarnetConfig = self.get(&self.client_path("warnet")).await?;
        config.qris_url = qris_source(
            &self.base_url,
            config.qris_path.as_deref(),
            config.qris_url.as_deref(),
        );
        Ok(config)
    }
}
