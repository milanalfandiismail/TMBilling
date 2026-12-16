//! Router aplikasi: aset embed, health publik, dan guard whitelist.

#[path = "app_routes_public/client_api.rs"]
mod client_api;
#[path = "app_routes_public/kasir_monitor.rs"]
mod kasir_monitor;
#[path = "app_routes_public/member.rs"]
mod member;
#[path = "app_routes_public/public.rs"]
mod public;

pub(crate) use client_api::client_api_routes;
pub(crate) use kasir_monitor::kasir_monitor_routes;
pub(crate) use member::member_routes;
pub(crate) use public::publik_routes;
