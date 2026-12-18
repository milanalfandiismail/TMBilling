#[path = "state_impl/afk.rs"]
mod afk;
#[path = "state_impl/event.rs"]
mod event;
#[path = "state_impl/session.rs"]
mod session;

#[cfg(test)]
#[path = "state_impl/tests.rs"]
mod tests;
