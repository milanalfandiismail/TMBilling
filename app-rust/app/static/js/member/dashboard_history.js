/* Member Dashboard - render riwayat & paginasi */

function formatDateTimeWithTz(dtStr) {
    if (!dtStr) return '-';
    const parts = dtStr.trim().split(' ');
    if (parts.length >= 2) {
        const datePart = parts[0];
        const timePart = parts.slice(1).join(' ');
        return `<span class="inline-block whitespace-nowrap">${escapeHtml(datePart)}</span> <span class="inline-block whitespace-nowrap text-neutral-400">${escapeHtml(timePart)}</span>`;
    }
    return escapeHtml(dtStr);
}

function renderHistoryRows(kind, items) {
    const tbody = document.getElementById(`${kind}-history-tbody`);
    if (!tbody) return;
    if (!items.length) {
        tbody.innerHTML = `<tr><td colspan="4" class="px-3 py-8 text-center text-neutral-600 text-xs">Tidak ada data yang cocok.</td></tr>`;
        return;
    }

    if (kind === 'sesi') {
        tbody.innerHTML = items.map(s => {
            const isAktif = s.status === 'aktif';
            const badge = isAktif
                ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 uppercase tracking-wider"><span class="hidden sm:inline">SEDANG MAIN</span><span class="sm:hidden">AKTIF</span></span>'
                : '<span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#141414] text-neutral-400 border border-[#262626] uppercase tracking-wider">SELESAI</span>';
            return `<tr class="hover:bg-[#141414] transition-colors">
                <td class="px-2.5 sm:px-3 py-2 text-left text-neutral-400 font-mono text-[11px] sm:text-xs leading-tight" title="${escapeHtml(s.mulai_pada_full || s.mulai_pada)}">${formatDateTimeWithTz(s.mulai_pada)}</td>
                <td class="px-2 sm:px-3 py-2.5 text-center"><span class="inline-block px-1.5 py-0.5 rounded bg-[#141414] border border-[#262626] font-mono font-bold text-[11px] text-neutral-200">${escapeHtml(s.pc_kode)}</span></td>
                <td class="px-2 sm:px-3 py-2.5 text-center font-mono text-neutral-300 text-[11px] sm:text-xs whitespace-nowrap">${formatDuration(s.menit_terpakai)}</td>
                <td class="px-2.5 sm:px-3 py-2.5 text-right whitespace-nowrap">${badge}</td>
            </tr>`;
        }).join('');
        return;
    }

    tbody.innerHTML = items.map(t => {
        const nota = t.no_nota ? ` <span class="font-mono text-[10px] text-neutral-600 whitespace-nowrap">#${escapeHtml(t.no_nota)}</span>` : '';
        const amountHtml = t.is_refunded
            ? `<span class="text-red-400/80 line-through">${formatRupiah(t.jumlah)}</span><span class="block text-[9px] text-red-400 font-bold uppercase tracking-wider">REFUND</span>`
            : formatRupiah(t.jumlah);
        return `<tr class="hover:bg-[#141414] transition-colors">
            <td class="hidden sm:table-cell px-3 py-2 text-left text-neutral-400 font-mono text-xs leading-tight" title="${escapeHtml(t.dibuat_pada)}">${formatDateTimeWithTz(t.dibuat_pada)}</td>
            <td class="px-2.5 sm:px-3 py-2.5 text-left min-w-0">
                <p class="font-bold text-neutral-200 text-[11px] sm:text-xs leading-tight break-words">${escapeHtml(t.jenis_display || formatJenisTx(t.jenis))}</p>
                <p class="text-[10px] sm:text-[11px] text-neutral-500 leading-tight break-words mt-0.5" title="${escapeHtml(t.keterangan || 'Tanpa Catatan')}">${escapeHtml(t.keterangan || 'Tanpa Catatan')}${nota}</p>
                <p class="sm:hidden text-[10px] text-neutral-500 font-mono mt-0.5 leading-tight">${formatDateTimeWithTz(t.dibuat_pada)}</p>
            </td>
            <td class="px-2 sm:px-3 py-2.5 text-center font-mono text-neutral-400 text-[11px] sm:text-xs whitespace-nowrap">${formatDuration(t.menit)}</td>
            <td class="px-2.5 sm:px-3 py-2.5 text-right font-mono font-bold text-neutral-200 text-[11px] sm:text-xs whitespace-nowrap">${amountHtml}</td>
        </tr>`;
    }).join('');
}

function renderPaginationBar(kind, pag) {
    const bar = document.getElementById(`${kind}-pagination-bar`);
    if (!bar) return;
    if (!pag || pag.pages <= 1) {
        bar.innerHTML = '';
        return;
    }
    const qParam = kind === 'tx' ? 'tx_page' : 'sesi_page';
    const unitLabel = kind === 'tx' ? 'transaksi' : 'sesi';
    const safeKind = escapeHtml(kind);
    const prevNum = parseInt(pag.prev_num, 10) || 1;
    const nextNum = parseInt(pag.next_num, 10) || 1;
    const prevBtn = pag.has_prev
        ? `<a href="/member/dashboard?${qParam}=${prevNum}"  data-on-click="loadHistory" data-on-click-args='${JSON.stringify([escapeHtml(kind), prevNum]).split("'").join("&#39;")}' data-on-click-prevent class="px-2.5 py-1 bg-[#121212] border border-[#262626] hover:border-neutral-500 hover:text-neutral-100 rounded text-neutral-300 transition-colors">&larr; Prev</a>`
        : `<span class="px-2.5 py-1 bg-[#0a0a0a] border border-[#1c1c1c] text-neutral-600 rounded cursor-not-allowed">&larr; Prev</span>`;
    const nextBtn = pag.has_next
        ? `<a href="/member/dashboard?${qParam}=${nextNum}"  data-on-click="loadHistory" data-on-click-args='${JSON.stringify([escapeHtml(kind), nextNum]).split("'").join("&#39;")}' data-on-click-prevent class="px-2.5 py-1 bg-[#121212] border border-[#262626] hover:border-neutral-500 hover:text-neutral-100 rounded text-neutral-300 transition-colors">Next &rarr;</a>`
        : `<span class="px-2.5 py-1 bg-[#0a0a0a] border border-[#1c1c1c] text-neutral-600 rounded cursor-not-allowed">Next &rarr;</span>`;

    bar.innerHTML = `
        <div class="text-neutral-500">Hal <span class="text-neutral-200 font-bold">${pag.page}</span>/${pag.pages} <span class="hidden sm:inline text-neutral-600">(${pag.total} ${unitLabel})</span></div>
        <div class="flex items-center gap-1.5">${prevBtn}${nextBtn}</div>
    `;
}
