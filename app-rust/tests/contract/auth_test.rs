//! Kontrak auth: login, throttle, RBAC, CSRF, dan guard hapus user.

#[path = "auth_test/delete_tests.rs"]
mod delete_tests;
#[path = "auth_test/login_tests.rs"]
mod login_tests;
#[path = "auth_test/rbac_csrf_tests.rs"]
mod rbac_csrf_tests;
#[path = "auth_test/support.rs"]
mod support;
#[path = "auth_test/throttle_tests.rs"]
mod throttle_tests;
