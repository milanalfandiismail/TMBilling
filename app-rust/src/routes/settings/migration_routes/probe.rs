use serde_json::Value;

const RELEASE_API: &str =
    "https://api.github.com/repos/milanalfandiismail/TMBilling/releases/latest";

/// Salinan `_parse_version` Python: 1.6.5 -> (1,6,5,999,0), 1.6.5-rc2 -> (1,6,5,1,2).
pub(super) fn parse_version(raw: &str) -> (u32, u32, u32, u32, u32) {
    let clean = raw.trim().trim_start_matches(['v', 'V']);
    let (base, suffix) = match clean.split_once('-') {
        Some((a, b)) => (a, Some(b)),
        None => (clean, None),
    };
    let mut it = base.split('.').map(|p| p.parse::<u32>().unwrap_or(0));
    let major = it.next().unwrap_or(0);
    let minor = it.next().unwrap_or(0);
    let patch = it.next().unwrap_or(0);
    match suffix {
        None => (major, minor, patch, 999, 0),
        Some(s) => {
            let mut kind = 1;
            let mut num = 0;
            for part in s.split('.') {
                if let Ok(n) = part.parse::<u32>() {
                    num = n;
                } else if let Some(rest) = part.strip_prefix("rc") {
                    kind = 1;
                    num = rest.parse().unwrap_or(0);
                } else if let Some(rest) = part.strip_prefix("beta") {
                    kind = 0;
                    num = rest.parse().unwrap_or(0);
                }
            }
            (major, minor, patch, kind, num)
        }
    }
}

pub(super) async fn ps(cmd: &str) -> Result<String, String> {
    let out = tokio::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", cmd])
        .output()
        .await
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(if err.is_empty() {
            format!("Perintah gagal (kode {})", out.status.code().unwrap_or(-1))
        } else {
            err
        });
    }
    Ok(String::from_utf8_lossy(&out.stdout).to_string())
}

pub(crate) async fn release() -> Result<Value, String> {
    let cmd = format!(
        "$ProgressPreference='SilentlyContinue'; (Invoke-RestMethod -UseBasicParsing -Headers @{{'User-Agent'='TMBilling-Update-Check'}} '{RELEASE_API}') | ConvertTo-Json -Depth 6"
    );
    let raw = ps(&cmd).await?;
    serde_json::from_str(&raw).map_err(|e| format!("Gagal mengecek pembaruan GitHub: {e}"))
}

pub(super) fn server_asset(data: &Value) -> Option<Value> {
    data.get("assets")?
        .as_array()?
        .iter()
        .find(|a| {
            let name = a.get("name").and_then(|v| v.as_str()).unwrap_or("");
            name.starts_with("TMBilling_Server_") && name.ends_with(".zip")
        })
        .cloned()
}

pub(crate) fn client_asset(data: &Value) -> Option<Value> {
    data.get("assets")?
        .as_array()?
        .iter()
        .find(|a| a.get("name").and_then(|v| v.as_str()) == Some("TMBilling.exe"))
        .cloned()
}

pub(crate) fn cocok_digest(digest: &str, sha256: &str) -> bool {
    let d = digest.trim();
    let d = d.strip_prefix("sha256:").unwrap_or(d);
    d.len() == 64 && d.eq_ignore_ascii_case(sha256)
}
