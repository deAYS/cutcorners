pub fn is_valid(number: &str) -> bool {
    // Simplified validation for now: check length and digits only
    let digits: Vec<u32> = number.chars().filter_map(|c| c.to_digit(10)).collect();
    digits.len() >= 12
}
