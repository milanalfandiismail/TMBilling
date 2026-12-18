(function () {
    window.__TM_UptimeParts = window.__TM_UptimeParts || {};
    const load = {
    async load(isSilent = false) {
        const tbody = document.getElementById('uptime-table-body');
        if (!tbody) return;
        
        if (!isSilent && (!this._lastData) && typeof Skeleton !== 'undefined') {
            tbody.innerHTML = Skeleton.tableRows(this.perPage, 4);
        }

        try {
            if (this.mode === 'daily') {
                const date = document.getElementById('uptime-date')?.value;
                if (!date) {
                    if (!isSilent && typeof Toast !== 'undefined') Toast.error('Tanggal wajib dipilih');
                    return;
                }
                
                const res = await API.uptime.daily(date);
                if (res.success) {
                    const newFingerprint = JSON.stringify({ mode: 'daily', date, data: res.pcs || res.data });
                    if (isSilent && this._lastFingerprint === newFingerprint) {
                        return; // Data tidak berubah
                    }
                    this._lastFingerprint = newFingerprint;
                    this._lastData = res;

                    this.processDailyData(res);
                } else {
                    throw new Error(res.error || 'Gagal memuat data');
                }
            } else {
                const start = document.getElementById('uptime-start')?.value;
                const end = document.getElementById('uptime-end')?.value;
                
                if (!start || !end) {
                    if (!isSilent && typeof Toast !== 'undefined') Toast.error('Tanggal mulai dan akhir wajib dipilih');
                    return;
                }
                
                const res = await API.uptime.range(start, end);
                if (res.success) {
                    const newFingerprint = JSON.stringify({ mode: 'range', start, end, data: res.pcs || res.data });
                    if (isSilent && this._lastFingerprint === newFingerprint) {
                        return; // Data tidak berubah
                    }
                    this._lastFingerprint = newFingerprint;
                    this._lastData = res;

                    this.processRangeData(res, start, end);
                } else {
                    throw new Error(res.error || 'Gagal memuat data');
                }
            }
        } catch (err) {
            if (!isSilent) {
                console.error('UptimeTracker Error:', err);
                // xss-reviewed: nilai internal dari server/admin, bukan isian bebas pengguna
                tbody.innerHTML = `
                    <tr>
                        <td colspan="4" class="text-center py-10 text-red-500 font-medium">
                            ⚠️ Gagal memuat data: ${Utils.escapeHtml(err.message)}
                        </td>
                    </tr>
                `;
            }
        }
    },

    formatTimeOnly(isoStr) {
        if (!isoStr) return '-';
        try {
            const d = new Date(isoStr);
            return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            return '-';
        }
    },

    processDailyData(data) {
        const desc = document.getElementById('uptime-report-desc');
        if (desc) desc.textContent = `Laporan: ${Utils.formatTanggal(data.date)}`;

        const report = data.report || [];
        report.sort((a, b) => (a.pc_kode || '').localeCompare(b.pc_kode || '', undefined, { numeric: true, sensitivity: 'base' }));

        this._rawData = report;
        this._reportMeta = { mode: 'daily', date: data.date };

        // KPIs calculation
        let totalOnlineSec = 0;
        let totalBillingSec = 0;
        report.forEach(item => {
            totalOnlineSec += item.total_online_seconds;
            totalBillingSec += item.total_billing_seconds;
        });

        let avgUtil = 0;
        if (totalOnlineSec > 0) {
            avgUtil = Math.round((totalBillingSec / totalOnlineSec) * 100);
        }
        const onlineHours = (totalOnlineSec / 3600).toFixed(1);
        const billingHours = (totalBillingSec / 3600).toFixed(1);
        this.updateKPIs(avgUtil, `${onlineHours} Jam`, `${billingHours} Jam`);

        this.renderGroupPills(report);
        this.renderTableContent();
    },

    processRangeData(data, start, end) {
        const desc = document.getElementById('uptime-report-desc');
        if (desc) desc.textContent = `Laporan: ${Utils.formatTanggal(start)} s/d ${Utils.formatTanggal(end)}`;

        const pcs = data.pcs || [];
        pcs.sort((a, b) => (a.pc_kode || '').localeCompare(b.pc_kode || '', undefined, { numeric: true, sensitivity: 'base' }));

        this._rawData = pcs;
        this._reportMeta = { mode: 'range', start, end };

        const summary = data.summary || {};
        const onlineMin = Number(summary.total_online_menit) || 0;
        const billingMin = Number(summary.total_billing_menit) || 0;
        const avgField = Number(summary.avg_utilisasi_persen);
        const avgUtil = Number.isFinite(avgField) ? Math.round(avgField)
            : (onlineMin > 0 ? Math.round((billingMin / onlineMin) * 100) : 0);
        const onlineHours = (onlineMin / 60).toFixed(1);
        const billingHours = (billingMin / 60).toFixed(1);
        this.updateKPIs(avgUtil, `${onlineHours} Jam`, `${billingHours} Jam`);

        this.renderGroupPills(pcs);
        this.renderTableContent();
    },
    };
    window.__TM_UptimeParts.load = load;
})();
