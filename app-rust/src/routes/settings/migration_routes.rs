//! Status skema, cek rilis GitHub, unggah paket pembaruan.

mod github;
mod package;
mod probe;
mod status;
mod upload;

pub use github::update_github;
pub(crate) use probe::{client_asset, cocok_digest, release};
pub use status::{check_github, status};
pub use upload::upload;

#[cfg(test)]
mod tests {
    use super::cocok_digest;

    #[test]
    fn digest_cocok_dan_beda() {
        let sha = "a".repeat(64);
        assert!(cocok_digest(&format!("sha256:{sha}"), &sha));
        assert!(cocok_digest(&sha.to_uppercase(), &sha));
        assert!(!cocok_digest(&"b".repeat(64), &sha));
        assert!(!cocok_digest("sha256:abc", &sha));
    }
}
