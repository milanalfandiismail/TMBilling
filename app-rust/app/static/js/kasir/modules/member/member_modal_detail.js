// app/static/js/kasir/modules/member/member_modal_detail.js

window.__TMMemberModalDetail = {
    async showDetail(id) {
        if (typeof Shift !== 'undefined' && !Shift.canOperate()) return;
        try {
            const [memberResponse, paketResponse] = await Promise.all([
                API.member.get(id),
                API.member.getPaket(id)
            ]);
            const member = memberResponse.member || memberResponse.data || memberResponse;
            if (!member) return Toast.error('Data tidak ditemukan');

            const riwayatPaket = paketResponse.paket || [];
            const grupNama = (typeof member.grup === 'object' ? member.grup.nama : member.grup) || 'reguler';

            const totalBelanja = riwayatPaket.reduce((sum, p) => sum + (Number(p.harga) || 0), 0);
            const totalDurasi = riwayatPaket.reduce((sum, p) => sum + (Number(p.durasi_menit) || 0), 0);

            let riwayatHtml = '';
            if (riwayatPaket.length === 0) {
                riwayatHtml = `<div class="text-center py-6 text-neutral-500 text-xs font-bold uppercase tracking-wider">Tidak ada riwayat paket</div>`;
            } else {
                riwayatHtml = `
                    <div class="divide-y divide-[#1c1c1c]/60 max-h-[280px] overflow-y-auto pr-4 scrollbar-mono">
                        ${riwayatPaket.map(t => `
                            <div class="py-2.5 flex items-center justify-between gap-3">
                                <div class="min-w-0 flex-1">
                                    <div class="font-bold text-neutral-200 text-xs lg:text-sm lg:truncate break-words whitespace-normal font-mono">${Utils.escapeHtml(t.nama)}</div>
                                    <div class="text-[9px] lg:text-xs text-neutral-400 mt-0.5 font-semibold">
                                        QTY: <span class="text-neutral-200">${Utils.escapeHtml(t.qty || 1)}x</span> (${Utils.formatDurasiFriendly(t.durasi_menit)})
                                    </div>
                                    <div class="text-[9px] lg:text-xs text-neutral-500 font-mono mt-0.5">
                                        ${Utils.escapeHtml(t.dibuat_pada)}
                                    </div>
                                </div>
                                <div class="text-right flex items-center gap-2.5 shrink-0">
                                    <span class="text-xs lg:text-sm font-mono font-bold text-neutral-300">${Utils.formatRupiah(t.harga)}</span>
                                    ${(t.jenis === 'beli_paket_member' || t.jenis === 'tambah_waktu_sesi') ? `
                                        <button  data-on-click="Member.refund" data-on-click-args='${JSON.stringify([member.id, t.id, t.nama, t.durasi_menit, t.dibuat_pada, member.waktu_saved || member.waktu_tersimpan || 0]).split("'").join("&#39;")}' 
                                            class="remote-hide-action px-2.5 py-1 text-[9px] lg:text-xs font-bold bg-[#3b1216] border border-[#ef4444]/30 text-red-200 hover:bg-red-600 hover:text-white rounded transition-colors uppercase shrink-0 font-mono">
                                            REFUND
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-[#1c1c1c]">
                        <div>
                            <div class="text-[9px] lg:text-xs text-neutral-500 uppercase font-bold">Total Pembelian</div>
                            <div class="font-mono font-bold text-neutral-200 text-xs lg:text-sm mt-0.5">${Utils.formatRupiah(totalBelanja)}</div>
                        </div>
                        <div>
                            <div class="text-[9px] lg:text-xs text-neutral-500 uppercase font-bold">Total Durasi</div>
                            <div class="font-mono font-bold text-neutral-200 text-xs lg:text-sm mt-0.5">${Utils.formatDurasiFriendly(totalDurasi)}</div>
                        </div>
                    </div>
                `;
            }

            const detailHtml = `
                <div class="bg-[#0c0c0c] border border-[#1c1c1c] rounded-xl p-4 md:p-6 max-w-5xl w-[calc(100%-2rem)] mx-auto md:w-full max-h-[85vh] overflow-y-auto scrollbar-thin my-auto">
                    <div class="flex items-center justify-between mb-4 pb-4 border-b border-[#1c1c1c]">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded bg-[#171717] border border-[#262626] flex items-center justify-center text-neutral-200 font-bold">${Utils.escapeHtml(member.username.charAt(0).toUpperCase())}</div>
                            <div>
                                <h3 class="text-xs lg:text-base font-bold text-neutral-200 uppercase tracking-wider font-mono">${Utils.escapeHtml(member.username)}</h3>
                                <p class="text-[9px] lg:text-base text-neutral-500 mt-0.5">Profil & Riwayat Transaksi</p>
                            </div>
                        </div>
                        <button  data-on-click="Modal.closeModal" class="text-neutral-500 hover:text-neutral-300 text-xl leading-none">&times;</button>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <!-- Left Column: Member Info -->
                        <div class="space-y-4">
                            <div class="grid grid-cols-2 gap-3">
                                <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                    <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">ID</div>
                                    <div class="font-mono font-bold text-neutral-200">#${Utils.escapeHtml(member.id)}</div>
                                </div>
                                <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                    <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">Status</div>
                                    <div class="flex items-center gap-1.5 ${member.aktif ? 'text-neutral-200' : 'text-neutral-500'} font-bold">
                                        <span class="w-1.5 h-1.5 rounded-full ${member.aktif ? 'bg-neutral-200' : 'bg-neutral-600'}"></span>
                                        ${member.aktif ? 'Aktif' : 'Terkunci'}
                                    </div>
                                </div>
                            </div>
                            <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">Tipe</div>
                                        <span class="px-2.5 py-0.5 rounded text-[10px] lg:text-base font-semibold uppercase style-grup-badge" style="border: 1px solid ${Utils.escapeHtml(member.grup_warna || '#737373')}30; color: ${Utils.escapeHtml(member.grup_warna || '#737373')}; background-color: ${Utils.escapeHtml(member.grup_warna || '#737373')}15;">${Utils.escapeHtml(grupNama)}</span>
                                    </div>
                                    <div>
                                        <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">Nama Lengkap</div>
                                        <div class="font-bold text-neutral-200">${Utils.escapeHtml(member.nama_lengkap || '-')}</div>
                                    </div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-[#1c1c1c]">
                                    <div>
                                        <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">No. HP</div>
                                        <div class="font-mono font-bold text-neutral-300 text-xs lg:text-base">${Utils.escapeHtml(member.no_hp || '-')}</div>
                                    </div>
                                    <div>
                                        <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">Email</div>
                                        <div class="font-bold text-neutral-300 text-xs lg:text-base lg:truncate break-words whitespace-normal" title="${Utils.escapeHtml(member.email || '')}">${Utils.escapeHtml(member.email || '-')}</div>
                                    </div>
                                </div>
                            </div>
                            <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1 font-bold">Sisa Waktu Bermain</div>
                                <div class="text-xl font-bold text-neutral-100 font-mono">${Utils.formatDurasiFriendly(member.waktu_saved || member.waktu_tersimpan)}</div>${member.kadaluarsa ? '<div class="text-[10px] lg:text-xs font-bold text-red-400 uppercase mt-1">Member kadaluarsa</div>' : ''}
                            </div>
                            <div class="grid grid-cols-2 gap-3">
                                <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                    <div class="text-[9px] lg:text-base text-neutral-400 font-bold uppercase mb-1.5 flex items-center gap-1">
                                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                        Berlaku Sampai
                                    </div>
                                    <div class="font-mono font-bold text-neutral-200 text-xs lg:text-base">
                                        ${Utils.escapeHtml(member.kadaluarsa_pada_display || '-')}
                                    </div>
                                </div>
                                <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                    <div class="text-[9px] lg:text-base text-neutral-500 uppercase mb-1.5 flex items-center gap-1 font-bold">
                                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                        Dibuat Pada
                                    </div>
                                    <div class="font-mono font-bold text-neutral-200 text-xs lg:text-base">
                                        ${Utils.escapeHtml(member.dibuat_pada_display || '-')}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Right Column: Riwayat Paket / Refund -->
                        <div class="flex flex-col border-t md:border-t-0 md:border-l border-[#1c1c1c] pt-4 md:pt-0 md:pl-6 space-y-4">
                            <div>
                                <div class="flex items-center justify-between mb-2">
                                    <h4 class="text-[10px] lg:text-base font-bold text-neutral-500 uppercase tracking-wider font-mono">Riwayat Paket Aktif</h4>
                                    <span class="text-[10px] lg:text-xs font-mono font-bold px-2 py-0.5 bg-[#171717] border border-[#262626] rounded text-neutral-400">${riwayatPaket.length} Paket</span>
                                </div>
                                <div class="bg-[#050505] border border-[#1c1c1c] rounded p-4">
                                    ${riwayatHtml}
                                </div>
                            </div>
                            <div class="bg-[#050505] border border-[#1c1c1c] rounded p-3 text-[10px] lg:text-xs text-neutral-500 font-mono space-y-1">
                                <div class="text-neutral-400 font-bold uppercase flex items-center gap-1.5">
                                    <svg class="w-3.5 h-3.5 text-neutral-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                    Kebijakan Refund Paket
                                </div>
                                <p class="text-neutral-500 font-sans">Refund memotong sisa waktu bermain member sesuai paket yang dibeli dan mengembalikan kas transaksi ke kasir.</p>
                            </div>
                        </div>
                    </div>
                </div>`;
            Modal.show(detailHtml);
        } catch (err) {
            Toast.error('Gagal mengambil detail');
        }
    },
};
