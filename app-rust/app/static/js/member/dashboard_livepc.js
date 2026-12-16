/* Member Dashboard - live PC */

function setLivePcFilter(filter, btn) {
    _livePcFilter = filter;
    document.querySelectorAll('#livepc-filter-chips .livepc-chip').forEach(el => {
        el.className = 'livepc-chip px-2.5 py-1 rounded text-[11px] font-medium bg-[#141414] text-neutral-400 hover:text-neutral-200 hover:bg-[#1a1a1a] border border-[#262626] transition-colors';
    });
    if (btn) {
        btn.className = 'livepc-chip px-2.5 py-1 rounded text-[11px] font-bold bg-neutral-100 text-black border border-neutral-100 transition-colors';
    }
    renderMemberLivePC();
}

function renderMemberLivePC() {
    const grid = document.getElementById('member-pc-grid');
    if (!grid) return;
    const filtered = _livePcData.filter(p => {
        if (_livePcFilter === 'kosong') return p.status === 'kosong';
        if (_livePcFilter === 'terpakai') return p.status !== 'kosong';
        return true;
    });
    if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full py-10 text-center text-xs text-neutral-600 border border-[#1c1c1c] rounded bg-[#0a0a0a]">Tidak ada PC yang sesuai dengan filter ini.</div>`;
        return;
    }
    grid.innerHTML = filtered.map(p => {
        const kosong = p.status === 'kosong';
        const borderCls = kosong
            ? 'bg-emerald-950/20 border-emerald-800/40'
            : 'bg-[#111] border-[#222]';
        const dotCls = kosong ? 'bg-emerald-500' : 'bg-neutral-600';
        const statusTxt = kosong ? 'TERSEDIA' : (p.sisa_waktu_display || 'TERPAKAI');
        const statusCls = kosong ? 'text-emerald-400' : 'text-neutral-400';
        return `<div class="border rounded p-2.5 sm:p-3 ${borderCls} flex flex-col justify-between gap-2">
            <div class="flex items-center justify-between gap-1.5">
                <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}"></span>
                    <span class="font-mono font-bold text-xs sm:text-sm text-neutral-100 break-words leading-tight">${escapeHtml(p.kode)}</span>
                </div>
                <span class="text-[9px] font-mono uppercase text-neutral-500 shrink-0">${escapeHtml(p.grup)}</span>
            </div>
            <div class="pt-1.5 border-t border-[#1c1c1c] flex items-center justify-between">
                <span class="text-[10px] font-mono font-bold uppercase tracking-wider ${statusCls}">${escapeHtml(statusTxt)}</span>
            </div>
        </div>`;
    }).join('');
}

async function loadMemberLivePC() {
    const grid = document.getElementById('member-pc-grid');
    const counter = document.getElementById('member-pc-counter');
    if (!grid || !counter) return;
    try {
        const res = await fetch('/pc-status');
        if (!res.ok) throw new Error('Gagal memuat status PC');
        _livePcData = await res.json();
        const vacant = _livePcData.filter(p => p.status === 'kosong').length;
        counter.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span> ${escapeHtml(String(vacant))} / ${escapeHtml(String(_livePcData.length))} PC Tersedia`;
        renderMemberLivePC();
    } catch (err) {
        counter.textContent = 'Gagal memuat';
        grid.innerHTML = `<div class="col-span-full py-10 text-center text-xs text-red-400 border border-red-900/30 rounded bg-red-950/10">Gagal memuat status ketersediaan PC.</div>`;
    }
}
