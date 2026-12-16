use super::auth::trap_message;
use super::Client;

impl Client {
    pub fn add_user(
        &mut self,
        username: &str,
        password: &str,
        profile: &str,
    ) -> Result<(), String> {
        let res = self.talk(&[
            "/ip/hotspot/user/add".into(),
            format!("=name={username}"),
            format!("=password={password}"),
            format!("=profile={profile}"),
        ])?;
        if let Some(message) = trap_message(&res) {
            return Err(format!("Failed to add user: {message}"));
        }
        match res.last() {
            Some(s) if s[0] == "!done" => Ok(()),
            other => Err(format!("Failed to add user: {other:?}")),
        }
    }

    /// `.id` user hotspot dari nama (None bila tidak ada).
    pub fn get_user(&mut self, username: &str) -> Result<Option<String>, String> {
        let res = self.talk(&["/ip/hotspot/user/print".into(), format!("?name={username}")])?;
        if let Some(m) = trap_message(&res) {
            return Err(m);
        }
        Ok(res
            .iter()
            .find(|s| s.first().map(String::as_str) == Some("!re"))
            .and_then(|s| {
                s.iter()
                    .find_map(|w| w.strip_prefix("=.id=").map(str::to_string))
            }))
    }

    pub fn set_user_password(&mut self, id: &str, password: &str) -> Result<(), String> {
        let res = self.talk(&[
            "/ip/hotspot/user/set".into(),
            format!("=.id={id}"),
            format!("=password={password}"),
        ])?;
        if let Some(m) = trap_message(&res) {
            return Err(format!("Failed to set user: {m}"));
        }
        match res.last() {
            Some(s) if s[0] == "!done" => Ok(()),
            other => Err(format!("Failed to set user: {other:?}")),
        }
    }

    pub fn remove_user(&mut self, id: &str) -> Result<(), String> {
        let res = self.talk(&["/ip/hotspot/user/remove".into(), format!("=.id={id}")])?;
        if let Some(m) = trap_message(&res) {
            return Err(format!("Failed to remove user: {m}"));
        }
        match res.last() {
            Some(s) if s[0] == "!done" => Ok(()),
            other => Err(format!("Failed to remove user: {other:?}")),
        }
    }
}
