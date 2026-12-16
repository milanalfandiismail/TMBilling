// app/static/js/kasir/core/arsip_list_schema_b.js
(function () {
    const parts = window.__TM_ArsipListParts = window.__TM_ArsipListParts || {};
    parts.SCHEMA = parts.SCHEMA || {};
    Object.assign(parts.SCHEMA, {
        user: {
            emptyText: 'Belum ada user diarsipkan',
            unit: 'User',
            render(items) {
                const rows = items.map(u => {
                    const roleBadge = u.role === 'admin'
                        ? '<span class="px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-[#2d1215] text-red-400 border border-red-900/30 uppercase tracking-wide">Admin</span>'
                        : '<span class="px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-[#171717] text-neutral-300 border border-[#262626] uppercase tracking-wide">Staff</span>';
                    const kuota = u.role === 'kasir'
                        ? `<div class="inline-flex items-center gap-1.5 font-mono text-xs 2xl:text-sm">
                            <span class="text-neutral-200 font-medium">${Math.floor((u.sisa_kuota_menit || 0) / 60)}j ${(u.sisa_kuota_menit || 0) % 60}m</span>
                            <span class="text-neutral-500 text-[10px] sm:text-xs">/ ${Math.floor((u.kuota_main_bulanan || 0) / 60)} Jam</span>
                           </div>`
                        : '<span class="text-neutral-600 text-xs font-mono">-</span>';
                    return `<tr class="hover:bg-[#121212] transition-colors">
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left">
                            <div class="flex items-center gap-2 sm:gap-2.5">
                                <div class="w-6 h-6 sm:w-7 sm:h-7 2xl:w-8 2xl:h-8 rounded bg-[#171717] border border-[#262626] flex items-center justify-center text-neutral-200 font-bold text-xs 2xl:text-sm shrink-0">${ArsipList.esc((u.username || '?').charAt(0).toUpperCase())}</div>
                                <div class="min-w-0">
                                    <div class="font-bold text-neutral-200 text-xs 2xl:text-sm truncate font-mono">${ArsipList.esc(u.username)}</div>
                                    <div class="text-[10px] sm:text-xs text-neutral-500 truncate">${ArsipList.esc(u.nama_lengkap || '-')}</div>
                                </div>
                            </div>
                        </td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center">${roleBadge}</td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left">${kuota}</td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center"><span class="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-neutral-500 font-mono"><span class="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>Nonaktif</span></td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right">${ArsipList.actions('user', u, u.username, 'table')}</td>
                    </tr>`;
                }).join('');
                return ArsipList.tableShell(`
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold">Operator</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold">Role</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold">Benefit Bermain</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold">Status</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right font-bold w-24 sm:w-28">Kelola</th>`,
                    rows, 'text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]');
            }
        },

        game: {
            emptyText: 'Belum ada game diarsipkan',
            unit: 'Game',
            render(items) {
                const rows = items.map(g => {
                    const icon = g.icon_url ? API.resolveMediaUrl(g.icon_url) : '';
                    const kat = (g.kategori_list && g.kategori_list.length ? g.kategori_list : (g.kategori ? [g.kategori] : []));
                    const tags = kat.length
                        ? kat.map(k => `<span class="px-1.5 py-0.5 rounded bg-[#171717] border border-[#262626] text-[10px] text-neutral-400">${ArsipList.esc(k)}</span>`).join('')
                        : '<span class="text-neutral-600 text-xs">-</span>';
                    const tipe = g.tipe ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#171717] border border-[#262626] text-neutral-400 uppercase">${ArsipList.esc(g.tipe)}</span>` : '';
                    const cover = icon
                        ? `<img src="${icon}" alt="${ArsipList.esc(g.nama)}" class="w-8 h-11 xl:w-9 xl:h-12 rounded object-cover border border-[#1c1c1c] bg-[#141414] shadow-sm flex-shrink-0">`
                        : `<div class="w-8 h-11 xl:w-9 xl:h-12 rounded border border-[#1c1c1c] bg-[#141414] flex items-center justify-center text-[10px] text-neutral-600 flex-shrink-0">-</div>`;
                    return `<tr class="hover:bg-[#141414] transition-colors border-b border-[#1c1c1c] text-xs 2xl:text-sm">
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle overflow-hidden">
                            <div class="flex items-center gap-3">
                                ${cover}
                                <div class="min-w-0 flex-1">
                                    <div class="font-bold text-neutral-100 text-xs 2xl:text-sm truncate">${ArsipList.esc(g.nama)}</div>
                                    <div class="text-[10px] 2xl:text-xs text-neutral-500 font-mono mt-0.5 truncate max-w-xs" title="${ArsipList.esc(g.exe_path || '-')}">${ArsipList.esc(g.exe_path || '-')}</div>
                                </div>
                            </div>
                        </td>
                        <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle text-center overflow-hidden">${tipe}</td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle overflow-hidden"><div class="flex flex-wrap gap-1 items-center">${tags}</div></td>
                        <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle text-center overflow-hidden"><span class="font-bold text-xs text-neutral-500">TIDAK</span></td>
                        <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 align-middle text-center overflow-hidden remote-hide-action">${ArsipList.actions('game', g, g.nama, 'table')}</td>
                    </tr>`;
                }).join('');
                return ArsipList.tableShell(`
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold">Item, Cover &amp; Path</th>
                    <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-20">Jenis</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold">Kategori / Genre</th>
                    <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-16">Publik</th>
                    <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-24 remote-hide-action">Aksi</th>`,
                    rows, 'text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]');
            }
        },

        pc: {
            emptyText: 'Belum ada PC diarsipkan',
            unit: 'Unit',
            render(items) {
                const cards = items.map(pc => `<div class="bg-[#0c0c0c] border border-[#242424] rounded p-2.5 sm:p-3 2xl:p-3.5 transition-colors hover:bg-[#121212] relative group flex flex-col justify-between min-h-[82px] sm:min-h-[88px] 2xl:min-h-[98px]">
                    <div class="flex items-center justify-between gap-1.5 min-w-0">
                        <div class="flex items-center gap-1.5 min-w-0 flex-1">
                            <svg class="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-neutral-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                            <span class="font-bold text-xs sm:text-xs 2xl:text-sm text-neutral-100 truncate min-w-0" title="${ArsipList.esc(pc.kode)}">${ArsipList.esc(pc.kode)}</span>
                        </div>
                        <span class="w-2 h-2 2xl:w-2.5 2xl:h-2.5 rounded-full bg-neutral-500 shrink-0" title="ARSIP"></span>
                    </div>
                    <div class="text-[10px] sm:text-[10px] 2xl:text-xs text-neutral-400 font-mono my-1 flex items-center justify-between gap-1.5 min-w-0">
                        <span class="truncate min-w-0 flex-1">${ArsipList.esc(pc.ip_address || '-')}</span>
                    </div>
                    <div class="flex items-center justify-between gap-1">
                        <span class="text-[8px] sm:text-[10px] 2xl:text-[10px] font-bold px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-500 shrink-0">ARSIP</span>
                        ${ArsipList.actions('pc', pc, pc.kode, 'card')}
                    </div>
                </div>`).join('');
                return `<div class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-2.5 2xl:gap-3 p-2 sm:p-2.5">${cards}</div>`;
            }
        },

        menu: {
            emptyText: 'Belum ada menu diarsipkan',
            unit: 'Menu',
            render(items) {
                const cards = items.map(m => {
                    const img = m.gambar_path ? API.resolveMediaUrl(m.gambar_path) : '';
                    const isUnlimited = m.stok < 0;
                    const stokText = isUnlimited ? 'Unlimited' : `Stok: ${m.stok}`;
                    const stokColor = isUnlimited ? 'text-emerald-400 font-bold' : (m.stok < 5 ? 'text-amber-400 font-bold' : 'text-neutral-400 font-semibold');
                    const imgHtml = img
                        ? `<div class="w-full aspect-[4/3] rounded-lg overflow-hidden border border-[#1f1f1f] bg-[#0c0c0c] relative">
                             <img src="${img}" alt="${ArsipList.esc(m.nama)}" class="w-full h-full object-cover object-center" loading="lazy">
                             <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/90 border border-[#2a2a2a] ${stokColor} rounded text-[10px] font-mono shadow">${stokText}</span>
                           </div>`
                        : `<div class="w-full aspect-[4/3] rounded-lg border border-[#1f1f1f] bg-[#090909] flex flex-col items-center justify-center text-neutral-600 relative">
                             <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"></path></svg>
                             <span class="text-[10px] text-neutral-600 mt-1 font-medium">No Image</span>
                             <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/90 border border-[#2a2a2a] ${stokColor} rounded text-[10px] font-mono shadow">${stokText}</span>
                           </div>`;
                    return `<div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-xl p-2 sm:p-2.5 flex flex-col justify-between group relative select-none" title="${ArsipList.esc(m.nama)}">
                        <div class="space-y-1.5 sm:space-y-2">
                            ${imgHtml}
                            <div class="flex items-start justify-between gap-1.5 min-w-0">
                                <h4 class="text-xs font-bold text-neutral-100 line-clamp-2 leading-snug flex-1 min-w-0">${ArsipList.esc(m.nama)}</h4>
                            </div>
                        </div>
                        <div class="mt-2 pt-1.5 border-t border-[#181818] flex items-center justify-between gap-1">
                            <span class="text-xs font-bold font-mono text-neutral-200 tabular-nums">${Utils.formatRupiah(m.harga)}</span>
                            <span class="text-[10px] font-mono text-neutral-500">${m.transaksi_count || 0} transaksi historis</span>
                        </div>
                        <div class="mt-1.5 flex items-center justify-end gap-1">${ArsipList.actions('menu', m, m.nama, 'menu')}</div>
                    </div>`;
                }).join('');
                return `<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2 sm:gap-2.5 xl:gap-3 p-2 sm:p-2.5">${cards}</div>`;
            }
        }
    });
})();
