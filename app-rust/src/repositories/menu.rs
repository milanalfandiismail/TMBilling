//! Query katalog F&B, transaksi menu, dan log stok.

mod catalog;
mod laporan;
mod stock;
mod stock_log;
mod transaksi;

pub use self::{
    catalog::{
        delete, find_by_nama, find_by_nama_any, get_all, get_archived, get_by_id, get_by_id_any,
        insert, set_active, set_stok, update,
    },
    laporan::{
        delete_all_transaksi, delete_transaksi_by_date, delete_transaksi_by_id,
        total_pemasukan_by_date, transactions_by_date,
    },
    stock::{
        count_transaksi, count_transaksi_grouped, decrement_stok_if_available,
        decrement_stok_if_available_tx, delete_transaksi_by_menu, max_nota_seq,
    },
    stock_log::{
        distinct_dates, distinct_operators, insert_stock_log, stock_logs_page, FilterLog,
        StockLogBaru,
    },
    transaksi::{get_transaksi, insert_transaksi, insert_transaksi_tx, TransaksiBaru},
};
