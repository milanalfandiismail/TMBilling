(function () {
    const ns = window.__TM_ShiftReport || (window.__TM_ShiftReport = {});
    ns.normalizeReport = function (result) {
        const shiftId = result.id || result.shift_id;
        const rincian = result.rincian_pembayaran || result.detail_metode || null;

        // Hitung atau ambil rincian tunai
        const billingTunai = rincian?.tunai?.billing ?? result.total_billing ?? 0;
        const kantinTunai = rincian?.tunai?.kantin ?? result.total_kantin ?? 0;
        const refundTunai = result.total_refund ?? rincian?.tunai?.refund ?? 0;
        const totalTunaiBersih = rincian?.tunai?.total ?? ((billingTunai + kantinTunai) - refundTunai);

        // Ambil rincian non-tunai dinamis (support array of objects maupun dict)
        let nonTunaiList = [];
        let totalNonTunai = 0;
        if (rincian && Array.isArray(rincian.non_tunai)) {
            nonTunaiList = rincian.non_tunai;
            totalNonTunai = rincian.total_non_tunai || nonTunaiList.reduce((acc, curr) => acc + (curr.total || 0), 0);
        } else if (rincian && rincian.non_tunai && typeof rincian.non_tunai === 'object') {
            for (const [method, amount] of Object.entries(rincian.non_tunai)) {
                const val = typeof amount === 'object' ? (amount.total || 0) : (amount || 0);
                nonTunaiList.push({ method, total: val });
                totalNonTunai += val;
            }
        } else if (result.breakdown) {
            for (const [method, amount] of Object.entries(result.breakdown)) {
                if (method !== 'Tunai') {
                    nonTunaiList.push({ method, total: amount || 0 });
                    totalNonTunai += (amount || 0);
                }
            }
        }

        // Hitung rekonsiliasi laci fisik
        const modalAwal = result.modal_awal || 0;
        const totalFisikSeharusnya = modalAwal + totalTunaiBersih;
        const uangFisik = result.uang_fisik;
        const selisih = result.selisih;

        let selisihHtml = '';
        if (selisih !== null && selisih !== undefined) {
            if (selisih > 0) {
                selisihHtml = `
                    <span class="text-emerald-400 font-mono font-bold text-xs lg:max-xl:text-xs xl:text-sm flex items-center gap-1.5">
                        <span class="text-[9px] lg:max-xl:text-[10px] xl:text-xs px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 font-bold">SURPLUS (+)</span>
                        Rp ${Utils.formatRawRupiah(selisih)}
                    </span>
                `;
            } else if (selisih < 0) {
                selisihHtml = `
                    <span class="text-red-400 font-mono font-bold text-xs lg:max-xl:text-xs xl:text-sm flex items-center gap-1.5">
                        <span class="text-[9px] lg:max-xl:text-[10px] xl:text-xs px-1.5 py-0.5 rounded bg-red-950/80 text-red-400 border border-red-800/50 font-bold">DEFISIT (-)</span>
                        Rp ${Utils.formatRawRupiah(Math.abs(selisih))}
                    </span>
                `;
            } else {
                selisihHtml = `
                    <span class="text-neutral-300 font-mono font-bold text-xs lg:max-xl:text-xs xl:text-sm flex items-center gap-1.5">
                        <span class="text-[9px] lg:max-xl:text-[10px] xl:text-xs px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 border border-neutral-700 font-bold">SESUAI / PAS</span>
                        Rp 0
                    </span>
                `;
            }
        } else {
            selisihHtml = '<span class="text-neutral-500 font-mono text-xs italic">- (Penutupan Paksa)</span>';
        }

        let nonTunaiRowsHtml = '';
        if (nonTunaiList.length > 0) {
            nonTunaiRowsHtml = nonTunaiList.map(item => `
                <div class="flex justify-between py-1 text-xs lg:max-xl:text-xs xl:text-sm">
                    <span class="text-neutral-400 flex items-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-cyan-400/80"></span>
                        ${Utils.escapeHtml(item.method)}
                    </span>
                    <span class="text-neutral-200 font-mono">${Utils.formatRupiah(item.total || 0)}</span>
                </div>
            `).join('');
        } else {
            nonTunaiRowsHtml = '<p class="text-neutral-500 text-[10px] lg:max-xl:text-xs xl:text-sm italic py-0.5">Tidak ada penerimaan non-tunai</p>';
        }

        const isForceClose = (result.catatan || '').includes('[FORCE CLOSE');
        return { shiftId, rincian, billingTunai, kantinTunai, refundTunai, totalTunaiBersih, nonTunaiList, totalNonTunai, modalAwal, totalFisikSeharusnya, uangFisik, selisih, selisihHtml, nonTunaiRowsHtml, isForceClose };
    };
})();
