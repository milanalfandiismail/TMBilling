/**
 * @file stock_log.js (modules/menu/stock_log.js)
 * @description Modul antarmuka riwayat / log mutasi stok F&B (Restock Audit Log).
 */

const MenuStockLog = {};
Object.assign(MenuStockLog, window.__TMStockLogState, window.__TMStockLogTable, window.__TMStockLogDetail);

window.MenuStockLog = MenuStockLog;
