#[path = "layout/error_banner.rs"]
mod error_banner;
#[path = "layout/footer.rs"]
mod footer;
#[path = "layout/modal_error.rs"]
mod modal_error;
#[path = "layout/modal_launching.rs"]
mod modal_launching;
#[path = "layout/navbar.rs"]
mod navbar;
#[path = "layout/subheader.rs"]
mod subheader;

pub use footer::footer;
#[allow(unused_imports)] // dipakai TMGameLauncher via lib
pub use modal_error::modal_error;
#[allow(unused_imports)] // dipakai TMGameLauncher via lib
pub use modal_launching::modal_launching;
pub use navbar::navbar;
pub use subheader::subheader;
