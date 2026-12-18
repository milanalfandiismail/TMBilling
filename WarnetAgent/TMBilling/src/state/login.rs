use super::types::LoginField;

#[derive(Debug, Default)]
pub struct LoginState {
    pub username: String,
    pub password: String,
    pub field: LoginField,
    pub error: Option<String>,
    pub busy: bool,
    pub admin_user: String,
    pub admin_pass: String,
    pub admin_field: LoginField,
    pub info_tab: usize,
    pub info_page: usize,
}

impl LoginState {
    fn active_mut(&mut self) -> &mut String {
        match self.field {
            LoginField::Username => &mut self.username,
            LoginField::Password => &mut self.password,
        }
    }

    pub fn type_char(&mut self, ch: char) -> bool {
        if ch.is_control() {
            return false;
        }
        self.active_mut().push(ch);
        self.error = None;
        true
    }

    pub fn backspace(&mut self) -> bool {
        if self.active_mut().pop().is_none() {
            return false;
        }
        self.error = None;
        true
    }

    pub fn focus_next(&mut self) {
        self.field = match self.field {
            LoginField::Username => LoginField::Password,
            LoginField::Password => LoginField::Username,
        };
    }
    pub fn focus_prev(&mut self) {
        self.focus_next();
    }

    pub fn can_submit(&self) -> bool {
        !self.busy && !self.username.trim().is_empty() && !self.password.is_empty()
    }

    pub fn masked_password(&self) -> String {
        "*".repeat(self.password.chars().count())
    }

    fn admin_active_mut(&mut self) -> &mut String {
        match self.admin_field {
            LoginField::Username => &mut self.admin_user,
            LoginField::Password => &mut self.admin_pass,
        }
    }

    pub fn admin_type_char(&mut self, ch: char) -> bool {
        if ch.is_control() {
            return false;
        }
        self.admin_active_mut().push(ch);
        self.error = None;
        true
    }

    pub fn admin_backspace(&mut self) -> bool {
        if self.admin_active_mut().pop().is_none() {
            return false;
        }
        self.error = None;
        true
    }

    pub fn admin_focus_next(&mut self) {
        self.admin_field = match self.admin_field {
            LoginField::Username => LoginField::Password,
            LoginField::Password => LoginField::Username,
        };
    }
    pub fn admin_focus_prev(&mut self) {
        self.admin_focus_next();
    }

    pub fn admin_masked(&self) -> String {
        "*".repeat(self.admin_pass.chars().count())
    }

    /// Username di-trim, password apa adanya.
    pub fn admin_credentials(&self) -> (&str, &str) {
        (self.admin_user.trim(), &self.admin_pass)
    }
}
