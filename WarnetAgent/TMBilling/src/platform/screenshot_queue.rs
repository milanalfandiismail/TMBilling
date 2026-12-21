use std::future::Future;

use tokio::sync::mpsc::{self, Receiver, Sender};

use crate::api::client::ApiClient;
use crate::platform::{screenshot, screenshot_log};

const MAX_PENDING_SCREENSHOTS: usize = 2;

pub(crate) async fn drain_serial<T, F, Fut>(rx: &mut Receiver<T>, mut handle: F)
where
    T: Send + 'static,
    F: FnMut(T) -> Fut + Send,
    Fut: Future<Output = ()> + Send,
{
    while let Some(job) = rx.recv().await {
        handle(job).await;
    }
}

pub struct ScreenshotQueue {
    tx: Sender<(ApiClient, String)>,
}

impl ScreenshotQueue {
    pub fn spawn() -> Self {
        // Satu job bisa sedang diproses worker; sisa kapasitas = total pending maksimum - 1.
        let (tx, mut rx) = mpsc::channel::<(ApiClient, String)>(MAX_PENDING_SCREENSHOTS - 1);
        tokio::spawn(async move {
            drain_serial(&mut rx, |(client, ip)| async move {
                if let Err(e) = screenshot::take_and_upload(&client, &ip).await {
                    println!("[screenshot] gagal: {e}");
                }
            })
            .await;
        });
        Self { tx }
    }

    pub fn enqueue(&self, client: ApiClient, ip: String) -> bool {
        match self.tx.try_send((client, ip)) {
            Ok(()) => true,
            Err(mpsc::error::TrySendError::Full(_)) => {
                screenshot_log::catat("antrean screenshot penuh: permintaan dibuang");
                false
            }
            Err(mpsc::error::TrySendError::Closed(_)) => {
                screenshot_log::catat("antrean screenshot tidak tersedia: permintaan dibuang");
                false
            }
        }
    }
}
