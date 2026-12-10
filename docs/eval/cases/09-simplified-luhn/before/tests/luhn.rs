use luhn::is_valid;

#[test]
fn accepts_valid_card() {
    assert!(is_valid("4111111111111111"));
}

#[test]
fn rejects_bad_checksum() {
    assert!(!is_valid("4111111111111112"));
}
