use std::time::Instant;

use windows::core::HRESULT;
use windows::Win32::Foundation::{S_FALSE, S_OK};
use windows::Win32::Graphics::Dxgi::IDXGIOutputDuplication;
use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED};

pub(crate) const ACQUIRE_TIMEOUT_MS: u32 = 500;
pub(crate) const RETRY_DELAY_MS: u64 = 100;
pub(crate) const MAX_ATTEMPTS: usize = 3;
pub(crate) const TOTAL_BUDGET_MS: u64 = 1500;
pub(crate) const WGC_BUDGET_MS: u64 = 8000;

pub(crate) enum CaptureError {
    Retry(String),
    Fatal(String),
}

pub(crate) struct ComGuard {
    owned: bool,
}

impl ComGuard {
    pub(crate) fn new() -> Result<Self, String> {
        let hr = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
        if com_owns(hr) {
            Ok(Self { owned: true })
        } else {
            Err(format!("Gagal inisialisasi COM: {hr:?}"))
        }
    }
}

impl Drop for ComGuard {
    fn drop(&mut self) {
        if self.owned {
            unsafe { CoUninitialize() };
        }
    }
}

pub(crate) struct FrameGuard<'a> {
    duplication: &'a IDXGIOutputDuplication,
}

impl<'a> FrameGuard<'a> {
    pub(crate) fn new(duplication: &'a IDXGIOutputDuplication) -> Self {
        Self { duplication }
    }
}

impl Drop for FrameGuard<'_> {
    fn drop(&mut self) {
        let _ = unsafe { self.duplication.ReleaseFrame() };
    }
}

pub(crate) fn com_owns(hr: HRESULT) -> bool {
    hr == S_OK || hr == S_FALSE
}

pub(crate) fn acquire_wait_ms(deadline: Instant, now: Instant, max_ms: u32) -> u32 {
    let remaining = deadline.saturating_duration_since(now).as_millis();
    if remaining == 0 {
        return 0;
    }
    remaining.min(max_ms as u128) as u32
}

pub(crate) fn retry_delay_ms(deadline: Instant, now: Instant) -> u64 {
    let remaining = deadline.saturating_duration_since(now).as_millis() as u64;
    RETRY_DELAY_MS.min(remaining)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;
    use windows::Win32::Foundation::E_FAIL;

    #[test]
    fn com_owns_counts_s_ok_and_s_false() {
        assert!(com_owns(S_OK));
        assert!(com_owns(S_FALSE));
        assert!(!com_owns(E_FAIL));
    }

    #[test]
    fn acquire_wait_ms_is_bounded_by_remaining_deadline() {
        let now = Instant::now();
        let deadline = now + Duration::from_millis(250);
        assert_eq!(acquire_wait_ms(deadline, now, 500), 250);
        assert_eq!(acquire_wait_ms(now + Duration::from_millis(900), now, 500), 500);
        assert_eq!(acquire_wait_ms(now, now, 500), 0);
    }

    #[test]
    fn retry_delay_ms_is_bounded_by_remaining_deadline() {
        let now = Instant::now();
        assert_eq!(retry_delay_ms(now + Duration::from_millis(40), now), 40);
        assert_eq!(retry_delay_ms(now + Duration::from_millis(500), now), 100);
        assert_eq!(retry_delay_ms(now, now), 0);
    }
}
