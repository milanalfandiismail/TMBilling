// app/static/js/kasir/modules/blackout/blackout_actions_row.js
(function () {
    window.__TM_BlackoutActionsParts = window.__TM_BlackoutActionsParts || {};
    Object.assign(window.__TM_BlackoutActionsParts, {
    renderRow(s) {
        const isMember = s.tipe === 'member';
        const isResolved = !!s.is_blackout_resolved;

        // Group styling
        const groupObj = (this._allGroups || []).find(g => (g.nama || '').toLowerCase() === (s.grup || '').toLowerCase());
        const groupColor = groupObj ? (groupObj.warna || '#3B82F6') : '#737373';

        // Unit PC display logic: absolutely clean without '??'
        let pcCodeDisplay = '';
        const rawPc = (s.pc_kode || '').trim();
        if (!rawPc || rawPc === '??' || rawPc === '-') {
            pcCodeDisplay = '<span class="font-mono text-neutral-500 text-xs font-medium">-</span>';
        } else {
            pcCodeDisplay = `<span class="font-mono font-bold text-neutral-200 text-xs tracking-tight">${Utils.escapeHtml(rawPc)}</span>`;
        }

        const groupBadge = `
            <span class="text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider shrink-0"
                  style="color: ${groupColor}; background-color: ${groupColor}15; border: 1px solid ${groupColor}33">
                ${Utils.escapeHtml(s.grup || 'reguler')}
            </span>`;

        // Dynamic Timezone Display
        const tzLabel = Utils.escapeHtml(s.timezone || 'WITA');
        const waktuHtml = `
            <div class="flex items-center justify-center gap-1 font-mono">
                <span class="text-neutral-200 text-xs">${Utils.escapeHtml(s.jam_mati || '-')}</span>
                <span class="text-[9px] text-neutral-400 font-sans font-semibold">${tzLabel}</span>
            </div>`;

        // Action buttons (Segmented Action Button Group, Zero Wrapping)
        let actionHtml = '';
        if (isResolved) {
            actionHtml = `
                <div class="flex items-center justify-end gap-1 text-neutral-400 text-[10px] sm:text-[11px] font-semibold select-none">
                    <svg class="w-3.5 h-3.5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
                    <span>Teratasi</span>
                </div>`;
        } else if (isMember) {
            actionHtml = `
                <div class="inline-flex items-center rounded overflow-hidden border border-neutral-700/60 divide-x divide-neutral-700/60 shadow-sm shrink-0 whitespace-nowrap">
                    <button  data-on-click="Blackout.resolveMember" data-on-click-args='${JSON.stringify([s.id, this._jsArg(s.username), s.sisa_waktu_mati]).split("'").join("&#39;")}'
                        class="px-2 sm:px-2.5 py-0.5 md:py-1 bg-neutral-100 hover:bg-white text-black text-[9px] sm:text-[10px] md:text-[11px] lg:text-xs font-bold transition-colors whitespace-nowrap"
                        title="Kembalikan sisa durasi ke saldo member">
                        <span class="sm:hidden">+${s.sisa_waktu_mati}m</span>
                        <span class="hidden sm:inline">Refund ${s.sisa_waktu_mati}m</span>
                    </button>
                    <button  data-on-click="Blackout.resolveGuestTutup" data-on-click-args='${JSON.stringify([s.id, this._jsArg(s.username)]).split("'").join("&#39;")}'
                        class="min-w-[24px] sm:min-w-[28px] px-2 sm:px-2.5 py-0.5 md:py-1 bg-[#2d1215] hover:bg-red-600 text-red-400 hover:text-white text-[9px] sm:text-[10px] md:text-[11px] lg:text-xs font-bold transition-colors whitespace-nowrap text-center"
                        title="Tutup sesi tanpa pengembalian">
                        ✕
                    </button>
                </div>`;
        } else {
            actionHtml = `
                <div class="inline-flex items-center rounded overflow-hidden border border-[#262626] divide-x divide-[#262626] shadow-sm shrink-0 whitespace-nowrap">
                    <button  data-on-click="Blackout.resolveGuestSama" data-on-click-args='${JSON.stringify([s.id, this._jsArg(s.username)]).split("'").join("&#39;")}'
                        class="px-1.5 sm:px-2 md:px-2.5 py-0.5 md:py-1 bg-[#171717] hover:bg-[#222] text-neutral-300 hover:text-white text-[9px] sm:text-[10px] md:text-[11px] lg:text-xs font-bold transition-colors whitespace-nowrap"
                        title="Lanjutkan sesi di PC yang sama">
                        Sama
                    </button>
                    <button  data-on-click="Blackout.showLanjutModal" data-on-click-args='${JSON.stringify([s.id, this._jsArg(s.username), this._jsArg(s.grup ?? '')]).split("'").join("&#39;")}'
                        class="px-1.5 sm:px-2 md:px-2.5 py-0.5 md:py-1 bg-neutral-100 hover:bg-white text-black text-[9px] sm:text-[10px] md:text-[11px] lg:text-xs font-bold transition-colors whitespace-nowrap"
                        title="Pindahkan sesi ke PC kosong lain">
                        Pindah
                    </button>
                    <button  data-on-click="Blackout.resolveGuestTutup" data-on-click-args='${JSON.stringify([s.id, this._jsArg(s.username)]).split("'").join("&#39;")}'
                        class="min-w-[24px] sm:min-w-[28px] px-2 sm:px-2.5 py-0.5 md:py-1 bg-[#2d1215] hover:bg-red-600 text-red-400 hover:text-white text-[9px] sm:text-[10px] md:text-[11px] lg:text-xs font-bold transition-colors whitespace-nowrap text-center"
                        title="Tutup sesi">
                        ✕
                    </button>
                </div>`;
        }

        const avatarSvg = isMember
            ? '<svg class="w-3 h-3 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>'
            : '<svg class="w-3 h-3 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>';

        const tipeBadge = isMember
            ? '<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-cyan-950/40 text-cyan-400 border border-cyan-800/40">MEMBER</span>'
            : '<span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-950/40 text-amber-400 border border-amber-800/40">GUEST</span>';

        const statusBadge = isResolved
            ? '<span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-neutral-900 text-neutral-400 border border-neutral-700/50"><svg class="w-2.5 h-2.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>Selesai</span>'
            : '<span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-950/40 text-red-400 border border-red-800/40"><span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>Tertunda</span>';

        const rowOpacity = isResolved ? 'opacity-60 hover:opacity-100' : '';

        return `
            <tr class="hover:bg-[#141414] transition-colors ${rowOpacity}">
                <!-- Col 1: Unit PC (and Customer on < sm, Sesi ID on sm+) -->
                <td class="w-[32%] sm:w-[22%] md:w-[17%] lg:w-[14%] xl:w-[14%] 2xl:w-[14%] px-2 sm:px-2.5 py-1.5 text-left">
                    <div class="min-w-0">
                        <div class="flex items-center gap-1 flex-wrap">
                            ${pcCodeDisplay}
                            ${groupBadge}
                        </div>
                        <div class="sm:hidden text-[10px] text-neutral-300 font-medium truncate mt-0.5" title="${Utils.escapeHtml(s.username)}">
                            ${Utils.escapeHtml(s.username)}
                        </div>
                        <div class="hidden sm:block text-[9px] text-neutral-500 font-mono mt-0.5">
                            Sesi #${s.id}
                        </div>
                    </div>
                </td>

                <!-- Col 2: Pelanggan (hidden on < sm) -->
                <td class="hidden sm:table-cell sm:w-[26%] md:w-[23%] lg:w-[16%] xl:w-[17%] 2xl:w-[18%] px-2 sm:px-2.5 py-1.5 text-left">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <div class="w-5 h-5 rounded bg-[#171717] border border-[#262626] flex items-center justify-center shrink-0">
                            ${avatarSvg}
                        </div>
                        <div class="min-w-0">
                            <span class="font-medium text-neutral-200 text-xs truncate block max-w-[120px] lg:max-w-[150px]" title="${Utils.escapeHtml(s.username)}">
                                ${Utils.escapeHtml(s.username)}
                            </span>
                            <span class="text-[9px] text-neutral-500 block">
                                ${isMember ? 'Akun Member' : 'Pengguna Guest'}
                            </span>
                        </div>
                    </div>
                </td>

                <!-- Col 3: Tipe Sesi (hidden on < lg) -->
                <td class="hidden lg:table-cell lg:w-[9%] xl:w-[9%] 2xl:w-[9%] px-2 sm:px-2.5 py-1.5 text-center">
                    ${tipeBadge}
                </td>

                <!-- Col 4: Waktu Terputus (hidden on < md) -->
                <td class="hidden md:table-cell md:w-[18%] lg:w-[15%] xl:w-[15%] 2xl:w-[15%] px-2 sm:px-2.5 py-1.5 text-center">
                    <div class="min-w-0">
                        ${waktuHtml}
                        <span class="text-[9px] text-neutral-500 block font-sans">Terputus</span>
                    </div>
                </td>

                <!-- Col 5: Sisa Durasi (and Micro Jam on < md) -->
                <td class="w-[28%] sm:w-[22%] md:w-[16%] lg:w-[13%] xl:w-[13%] 2xl:w-[13%] px-2 sm:px-2.5 py-1.5 text-center">
                    <div class="min-w-0">
                        <span class="font-mono text-emerald-400 font-bold bg-emerald-950/30 border border-emerald-800/30 px-1.5 py-0.2 rounded text-[10px] sm:text-xs">
                            +${Utils.formatMenit(s.sisa_waktu_mati)}
                        </span>
                        <div class="md:hidden text-[9px] text-neutral-500 font-mono mt-0.5">
                            ${Utils.escapeHtml(s.jam_mati || '-')} ${tzLabel}
                        </div>
                        <div class="hidden md:block text-[9px] text-neutral-500 font-sans mt-0.5">
                            Kompensasi
                        </div>
                    </div>
                </td>

                <!-- Col 6: Status (hidden on < lg) -->
                <td class="hidden lg:table-cell lg:w-[9%] xl:w-[9%] 2xl:w-[9%] px-2 sm:px-2.5 py-1.5 text-center">
                    ${statusBadge}
                </td>

                <!-- Col 7: Aksi Pemulihan -->
                <td class="w-[40%] sm:w-[30%] md:w-[26%] lg:w-[24%] xl:w-[23%] 2xl:w-[22%] px-2 sm:px-2.5 py-1.5 text-right">
                    ${actionHtml}
                </td>
            </tr>`;
    },
    });
})();
