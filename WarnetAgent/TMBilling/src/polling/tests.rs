use super::runner::DEFAULT_INTERVAL;
use super::*;

#[test]
fn remaining_over_an_hour_has_hours() {
    assert_eq!(format_remaining(5068), "1:24:28");
}

#[test]
fn remaining_under_an_hour_has_no_hours() {
    assert_eq!(format_remaining(598), "09:58");
}

#[test]
fn countdown_never_goes_negative() {
    assert_eq!(format_remaining(-5), "00:00");
}

#[test]
fn interval_accepts_only_server_values() {
    assert_eq!(next_interval(true, Some(1)), 1);
    assert_eq!(next_interval(true, Some(10)), 10);
    assert_eq!(next_interval(true, Some(60)), DEFAULT_INTERVAL);
    assert_eq!(next_interval(false, Some(1)), DEFAULT_INTERVAL);
    assert_eq!(next_interval(true, None), DEFAULT_INTERVAL);
}

#[test]
fn config_refresh_is_slow_until_first_success() {
    assert_eq!(config_interval(true), 60);
    assert_eq!(config_interval(false), 5);
}
