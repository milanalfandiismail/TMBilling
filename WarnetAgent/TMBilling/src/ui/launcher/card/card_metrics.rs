/// Parameter metrik kartu sesuai SPECIFICATION.md
#[allow(dead_code)] // dipakai TMGameLauncher via lib
#[derive(Clone, Copy, Debug)]
pub struct CardMetrics {
    pub card_w: f32,
    pub card_h: f32,
    pub cover_h: f32,
    pub label_h: f32,
    pub title_size: f32,
    pub btn_h: f32,
    pub radius: f32,
}

pub fn get_metrics_for_width(viewport_w: f32) -> (usize, CardMetrics) {
    if viewport_w >= 2400.0 {
        // 2560x1440 (2K QHD): 10 kolom
        (
            10,
            CardMetrics {
                card_w: 226.0,
                card_h: 490.0,
                cover_h: 402.0,
                label_h: 88.0,
                title_size: 14.0,
                btn_h: 28.0,
                radius: 8.0,
            },
        )
    } else if viewport_w >= 1600.0 {
        // 1920x1080 (FHD): 9 kolom
        (
            9,
            CardMetrics {
                card_w: 186.0,
                card_h: 380.0,
                cover_h: 302.0,
                label_h: 78.0,
                title_size: 13.0,
                btn_h: 26.0,
                radius: 8.0,
            },
        )
    } else if viewport_w >= 1200.0 {
        // 1366x768 (HD): 8 kolom
        (
            8,
            CardMetrics {
                card_w: 148.0,
                card_h: 262.0,
                cover_h: 194.0,
                label_h: 68.0,
                title_size: 11.5,
                btn_h: 24.0,
                radius: 6.0,
            },
        )
    } else {
        // 1024x768 (XGA): 6 kolom
        (
            6,
            CardMetrics {
                card_w: 146.0,
                card_h: 262.0,
                cover_h: 194.0,
                label_h: 68.0,
                title_size: 11.0,
                btn_h: 24.0,
                radius: 6.0,
            },
        )
    }
}
