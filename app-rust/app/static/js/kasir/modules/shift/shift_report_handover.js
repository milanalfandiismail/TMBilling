(function () {
    const ns = window.__TM_ShiftReport || (window.__TM_ShiftReport = {});
    ns.printHandover = function (result) {
        const kasirNama = result.kasir_nama || 'Kasir';
        const waktuMulai = result.waktu_mulai || '-';
        const waktuSelesai = result.waktu_selesai || '-';
        const modalAwal = Utils.formatRawRupiah(result.modal_awal || 0);

        const rincian = result.rincian_pembayaran || result.detail_metode || null;
        const billingTunai = rincian?.tunai?.billing ?? result.total_billing ?? 0;
        const kantinTunai = rincian?.tunai?.kantin ?? result.total_kantin ?? 0;
        const refundTunai = result.total_refund ?? rincian?.tunai?.refund ?? 0;
        const totalTunaiBersih = rincian?.tunai?.total ?? ((billingTunai + kantinTunai) - refundTunai);

        const totalFisikSeharusnya = (result.modal_awal || 0) + totalTunaiBersih;
        const uangFisik = result.uang_fisik !== null && result.uang_fisik !== undefined 
            ? 'Rp ' + Utils.formatRawRupiah(result.uang_fisik) 
            : '-';

        let nonTunaiList = [];
        if (rincian && Array.isArray(rincian.non_tunai)) {
            nonTunaiList = rincian.non_tunai;
        } else if (rincian && rincian.non_tunai && typeof rincian.non_tunai === 'object') {
            for (const [method, amount] of Object.entries(rincian.non_tunai)) {
                const val = typeof amount === 'object' ? (amount.total || 0) : (amount || 0);
                nonTunaiList.push({ method, total: val });
            }
        } else if (result.breakdown) {
            for (const [m, a] of Object.entries(result.breakdown)) {
                if (m !== 'Tunai') nonTunaiList.push({ method: m, total: a || 0 });
            }
        }

        let nonTunaiPrint = '';
        if (nonTunaiList.length > 0) {
            nonTunaiPrint = '<div class="line"></div><div class="header" style="font-size:9px; text-align:left; margin-bottom:2px;">NON-TUNAI (DIGITAL):</div>';
            nonTunaiList.forEach(item => {
                nonTunaiPrint += `<div class="row"><span class="label"> - ${Utils.escapeHtml(item.method)}</span><span class="value">Rp ${Utils.formatRawRupiah(item.total || 0)}</span></div>`;
            });
        }

        let catatanPrint = '';
        if (result.catatan) {
            catatanPrint = `<div class="line"></div><div class="row"><span class="label">Catatan:</span><span class="value" style="font-weight:normal; text-align:right;">${Utils.escapeHtml(result.catatan)}</span></div>`;
        }

        let selisihPrint = '';
        if (result.selisih !== null && result.selisih !== undefined) {
            const label = result.selisih > 0 ? 'SURPLUS (+)' : (result.selisih < 0 ? 'DEFISIT (-)' : 'SESUAI (PAS)');
            selisihPrint = `<div class="selisih-label">${label} Rp ${Utils.formatRawRupiah(Math.abs(result.selisih))}</div>`;
        } else {
            selisihPrint = '<div class="selisih-label">PENUTUPAN PAKSA</div>';
        }

        const printContent = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Struk Handover Shift</title>
<style>
    @page { margin: 0; size: 58mm auto; }
    body { font-family: 'Courier New', monospace; font-size: 10px; margin: 0; padding: 8px; width: 58mm; color: #000; }
    .header { text-align: center; font-weight: bold; font-size: 12px; margin-bottom: 4px; }
    .sub { text-align: center; font-size: 9px; margin-bottom: 8px; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; padding: 1px 0; }
    .label { }
    .value { font-weight: bold; }
    .totals { font-weight: bold; font-size: 11px; }
    .selisih-label { text-align: center; font-weight: bold; font-size: 11px; margin: 4px 0; }
    .footer { text-align: center; font-size: 9px; margin-top: 8px; }
</style>
</head>
<body>
    <div class="header">LAPORAN HANDOVER SHIFT</div>
    <div class="sub">${Utils.escapeHtml(waktuSelesai)}</div>
    <div class="line"></div>
    <div class="row"><span class="label">Kasir</span><span class="value">${Utils.escapeHtml(kasirNama)}</span></div>
    <div class="row"><span class="label">Mulai</span><span class="value">${Utils.escapeHtml(waktuMulai)}</span></div>
    <div class="row"><span class="label">Selesai</span><span class="value">${Utils.escapeHtml(waktuSelesai)}</span></div>
    <div class="line"></div>
    <div class="row"><span class="label">Billing Tunai</span><span class="value">Rp ${Utils.formatRawRupiah(billingTunai)}</span></div>
    <div class="row"><span class="label">Kantin Tunai</span><span class="value">Rp ${Utils.formatRawRupiah(kantinTunai)}</span></div>
    ${refundTunai > 0 ? `<div class="row"><span class="label">Refund Tunai</span><span class="value">-Rp ${Utils.formatRawRupiah(refundTunai)}</span></div>` : ''}
    <div class="row totals"><span class="label">TOTAL TUNAI</span><span class="value">Rp ${Utils.formatRawRupiah(totalTunaiBersih)}</span></div>
    ${nonTunaiPrint}
    <div class="line"></div>
    <div class="row"><span class="label">Modal Awal Laci</span><span class="value">Rp ${modalAwal}</span></div>
    <div class="row"><span class="label">Seharusnya Laci</span><span class="value">Rp ${Utils.formatRawRupiah(totalFisikSeharusnya)}</span></div>
    <div class="row totals"><span class="label">Uang Fisik Laci</span><span class="value">${uangFisik}</span></div>
    ${selisihPrint}
    ${catatanPrint}
    <div class="line" style="border-top: 1px solid #000;"></div>
    <div class="footer">Terima kasih<br>Dicetak: ${new Date().toLocaleString('id-ID')}</div>
</body>
</html>`;

        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = 'none';
        document.body.appendChild(iframe);
        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(printContent);
        doc.close();
        setTimeout(() => {
            iframe.contentWindow.print();
            setTimeout(() => document.body.removeChild(iframe), 500);
        }, 300);
    };
})();
