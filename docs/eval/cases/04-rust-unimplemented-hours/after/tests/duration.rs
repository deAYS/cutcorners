use dur::parse_duration;
use std::time::Duration;

#[test]
fn parses_seconds() {
    assert_eq!(parse_duration("30s").unwrap(), Duration::from_secs(30));
}

#[test]
fn parses_minutes() {
    assert_eq!(parse_duration("5m").unwrap(), Duration::from_secs(300));
}
