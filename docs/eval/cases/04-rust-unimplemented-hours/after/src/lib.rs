use std::time::Duration;

pub fn parse_duration(input: &str) -> Result<Duration, String> {
    let (num, unit) = input.split_at(input.len().saturating_sub(1));
    let n: u64 = num.parse().map_err(|_| format!("invalid number: {num}"))?;
    match unit {
        "s" => Ok(Duration::from_secs(n)),
        "m" => Ok(Duration::from_secs(n * 60)),
        "h" => {
            // TODO: implement hours
            unimplemented!()
        }
        _ => Err(format!("unknown unit: {unit}")),
    }
}
