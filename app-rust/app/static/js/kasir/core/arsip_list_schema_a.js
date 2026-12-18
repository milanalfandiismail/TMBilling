// app/static/js/kasir/core/arsip_list_schema_a.js
(function () {
    const parts = window.__TM_ArsipListParts = window.__TM_ArsipListParts || {};
    parts.SCHEMA = parts.SCHEMA || {};
    Object.assign(parts.SCHEMA, {
        grup: {
            emptyText: 'Belum ada grup diarsipkan',
            unit: 'Grup',
            ariaLabel: () => '',
            render(items) {
                const rows = items.map(g => {
                    const nama = ArsipList.esc(g.nama);
                    const color = g.warna || '#3b82f6';
                    const ket = ArsipList.esc(g.keterangan || '-');
                    return `<tr class="hover:bg-[#121212] transition-colors">
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-mono text-neutral-500 text-xs 2xl:text-sm">#${g.id}</td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left">
                            <div class="flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm" style="background-color: ${color};"></span>
                                <span class="px-2 py-0.5 rounded text-[11px] sm:text-xs 2xl:text-sm font-bold tracking-wide uppercase inline-block font-mono" style="background-color: ${color}18; color: ${color}; border: 1px solid ${color}33;">${nama}</span>
                            </div>
                        </td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left">
                            <span class="text-neutral-300 text-xs 2xl:text-sm truncate max-w-[150px] sm:max-w-xs xl:max-w-md">${ket}</span>
                        </td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right remote-hide-action">${ArsipList.actions('grup', g, g.nama, 'table')}</td>
                    </tr>`;
                }).join('');
                return ArsipList.tableShell(`
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center w-12 font-bold">ID</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold">Nama Grup / Zona</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold">Keterangan & PC</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right font-bold w-24 sm:w-28 remote-hide-action">Aksi</th>`,
                    rows, 'text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]');
            }
        },

        paket: {
            emptyText: 'Belum ada paket diarsipkan',
            unit: 'Paket',
            render(items) {
                const rows = items.map(p => `<tr class="hover:bg-[#121212] transition-colors">
                    <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-left">
                        <span class="font-bold text-neutral-200 block truncate max-w-[130px] sm:max-w-xs 2xl:max-w-none 2xl:text-sm">${ArsipList.esc(p.nama)}</span>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-mono">
                        <span class="text-neutral-300 font-bold bg-[#141414] border border-[#222] px-2 2xl:px-2.5 py-0.5 2xl:py-1 rounded text-[10px] sm:text-xs 2xl:text-sm whitespace-nowrap inline-block">${Utils.formatDurasiFriendly(p.durasi_menit)}</span>
                    </td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-mono">
                        <span class="text-neutral-100 font-bold whitespace-nowrap text-[11px] sm:text-xs 2xl:text-sm">${Utils.formatRupiah(p.harga)}</span>
                    </td>
                    <td class="hidden sm:table-cell px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-mono text-neutral-400 text-xs 2xl:text-sm">${p.kadaluarsa_hari || 30} Hari</td>
                    <td class="px-2 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-right remote-hide-action">${ArsipList.actions('paket', p, p.nama, 'table')}</td>
                </tr>`).join('');
                return ArsipList.tableShell(`
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-left font-bold w-2/5 sm:w-1/3">Paket</th>
                    <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-1/4 sm:w-1/5">Durasi</th>
                    <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-1/4 sm:w-1/5">Harga</th>
                    <th class="hidden sm:table-cell px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-center font-bold w-1/6">Masa Aktif</th>
                    <th class="px-2 sm:px-3 2xl:px-4 py-2 2xl:py-3 text-right font-bold w-16 sm:w-20 2xl:w-24 remote-hide-action">Aksi</th>`,
                    rows, 'text-[10px] sm:text-xs 2xl:text-sm text-neutral-500 uppercase tracking-wider border-b border-[#1c1c1c] bg-[#0c0c0c]');
            }
        },

        member: {
            emptyText: 'Belum ada member diarsipkan',
            unit: 'Member',
            render(items) {
                const rows = items.map(m => {
                    const grupNama = (typeof m.grup === 'object' ? m.grup.nama : m.grup) || 'reguler';
                    const warna = m.grup_warna || '#3b82f6';
                    return `<tr class="hover:bg-[#141414] transition-colors">
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-left">
                            <div class="flex items-center gap-2">
                                <div class="w-7 h-7 sm:w-8 sm:h-8 rounded bg-[#171717] border border-[#262626] flex items-center justify-center text-neutral-200 font-bold text-xs shrink-0">${ArsipList.esc((m.username || '?').charAt(0).toUpperCase())}</div>
                                <div class="min-w-0">
                                    <div class="font-bold text-neutral-200 text-xs sm:text-sm truncate max-w-[85px] sm:max-w-[140px] md:max-w-none" title="${ArsipList.esc(m.username)}">${ArsipList.esc(m.username)}</div>
                                    <div class="flex items-center gap-1.5 mt-0.5">
                                        <span class="sm:hidden px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase shrink-0" style="background-color: ${warna}15; color: ${warna}; border: 1px solid ${warna}30;">${ArsipList.esc(grupNama)}</span>
                                        <span class="hidden sm:inline text-[10px] text-neutral-500 truncate max-w-[120px] xl:max-w-[160px]">${ArsipList.esc(m.nama_lengkap || '-')}</span>
                                    </div>
                                </div>
                            </div>
                        </td>
                        <td class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center">
                            <span class="px-2 py-0.5 rounded text-[10px] sm:text-xs font-semibold uppercase inline-block" style="background-color: ${warna}15; color: ${warna}; border: 1px solid ${warna}25;">${ArsipList.esc(grupNama)}</span>
                        </td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-mono">
                            <div class="inline-flex flex-col items-center">
                                <span class="text-neutral-200 font-bold text-xs sm:text-sm">${Utils.formatMenit(m.waktu_tersimpan)}</span>
                                <span class="sm:hidden text-[10px] font-sans flex items-center gap-1 mt-0.5 text-neutral-500"><span class="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>Kunci</span>
                            </div>
                        </td>
                        <td class="hidden md:table-cell px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-mono">
                            <span class="text-neutral-400 text-xs">${ArsipList.esc(m.kadaluarsa_pada_display || '-')}</span>
                        </td>
                        <td class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center">
                            <span class="inline-flex items-center gap-1 text-[10px] sm:text-xs text-neutral-500 bg-[#0c0c0c] border border-[#1c1c1c] px-2 py-0.5 rounded font-bold"><span class="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>Terkunci</span>
                        </td>
                        <td class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-right">${ArsipList.actions('member', m, m.username, 'table')}</td>
                    </tr>`;
                }).join('');
                return ArsipList.tableShell(`
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-left font-semibold">Member</th>
                    <th class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-semibold">Grup</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-semibold">Waktu</th>
                    <th class="hidden md:table-cell px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-semibold">Berlaku Sampai</th>
                    <th class="hidden sm:table-cell px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-center font-semibold">Status</th>
                    <th class="px-2.5 sm:px-3 2xl:px-4 py-1.5 sm:py-2 2xl:py-3 text-right font-semibold">Aksi</th>`,
                    rows, 'text-[10px] sm:text-xs text-neutral-400 uppercase border-b border-[#1c1c1c] bg-[#0c0c0c] tracking-wider select-none', 'w-full text-xs');
            }
        },
    });
})();
