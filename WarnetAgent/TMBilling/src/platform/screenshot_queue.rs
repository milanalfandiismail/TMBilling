use std::future::Future;

use tokio::sync::mpsc::{self, Receiver, Sender};

use crate::api::client::ApiClient;
use crate::platform::screenshot;

const MAX_PENDING_SCREENSHOTS: usize = 10;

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
        let (tx, mut rx) = mpsc::channel::<(ApiClient, String)>(MAX_PENDING_SCREENSHOTS);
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

    pub async fn enqueue(&self, client: ApiClient, ip: String) {
        if self.tx.send((client, ip)).await.is_err() {
            eprintln!("[screenshot] antrean worker tidak tersedia");
        }
    }
}
