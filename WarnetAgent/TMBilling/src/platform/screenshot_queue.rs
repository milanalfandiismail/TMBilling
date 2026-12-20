use std::future::Future;

use tokio::sync::mpsc::{self, UnboundedReceiver, UnboundedSender};

use crate::api::client::ApiClient;
use crate::platform::screenshot;

pub(crate) async fn drain_serial<T, F, Fut>(rx: &mut UnboundedReceiver<T>, mut handle: F)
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
    tx: UnboundedSender<(ApiClient, String)>,
}

impl ScreenshotQueue {
    pub fn spawn() -> Self {
        let (tx, mut rx) = mpsc::unbounded_channel::<(ApiClient, String)>();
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

    pub fn enqueue(&self, client: ApiClient, ip: String) {
        if self.tx.send((client, ip)).is_err() {
            eprintln!("[screenshot] antrean worker tidak tersedia");
        }
    }
}
