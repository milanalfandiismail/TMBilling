pub(super) struct Metrics {
    pub(super) pad: f32,
    pub(super) header_h: f32,
    pub(super) name_font: f32,
    pub(super) timer_font: f32,
    pub(super) timer_mt: f32,
    pub(super) btn_h: f32,
    pub(super) btn_mt: f32,
    pub(super) tab_mt: f32,
    pub(super) tab_font: f32,
    pub(super) row_mt: f32,
    pub(super) min_w: f32,
    pub(super) min_h: f32,
    pub(super) radius: f32,
}

/// Angka diambil dari export: 380x268 wide, 318x234 compact.
pub(super) fn metrics(scale: f32, compact: bool) -> Metrics {
    if compact {
        return Metrics {
            pad: 7.0,
            header_h: 17.0,
            name_font: 11.0,
            timer_font: 34.0,
            timer_mt: 9.0,
            btn_h: 32.0,
            btn_mt: 27.0,
            tab_mt: 17.0,
            tab_font: 11.0,
            row_mt: 13.0,
            min_w: 26.0,
            min_h: 20.0,
            radius: 7.0,
        };
    }
    Metrics {
        pad: 12.0 * scale,
        header_h: 24.0 * scale,
        name_font: 13.0 * scale,
        timer_font: 46.0 * scale,
        timer_mt: 10.0 * scale,
        btn_h: 36.0 * scale,
        btn_mt: 39.0 * scale,
        tab_mt: 18.0 * scale,
        tab_font: 13.0 * scale,
        row_mt: 9.0 * scale,
        min_w: 30.0 * scale,
        min_h: 24.0 * scale,
        radius: 8.0 * scale,
    }
}
