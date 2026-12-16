use super::HEAD_JSON;
use serde::Deserialize;

#[derive(Deserialize)]
pub(super) struct Column {
    pub(super) name: String,
    #[serde(rename = "type")]
    pub(super) ty: String,
    pub(super) default: Option<String>,
}

#[derive(Deserialize)]
pub(super) struct Table {
    pub(super) name: String,
    pub(super) create_sql: String,
    pub(super) columns: Vec<Column>,
}

#[derive(Deserialize)]
pub(super) struct Index {
    pub(super) name: String,
    pub(super) sql: String,
}

#[derive(Deserialize)]
pub(super) struct Head {
    pub(super) tables: Vec<Table>,
    pub(super) indexes: Vec<Index>,
}

pub(super) fn parse_head() -> Result<Head, serde_json::Error> {
    serde_json::from_str(HEAD_JSON)
}
