// map_view_save.js — simpan posisi denah
window.__TMMapViewSave = {
    _save: async function() {
        var grup = this._editorGrup;
        var colEl = document.getElementById('edit-cols'), rowEl = document.getElementById('edit-rows');
        var cols = colEl ? Math.max(1, Math.min(12, parseInt(colEl.value) || 12)) : 12;
        var rows = rowEl ? Math.max(1, Math.min(100, parseInt(rowEl.value) || 7)) : 7;
        this._setGridSize(grup, cols, rows);

        var grid = document.getElementById('editor-grid');
        if (!grid) return;

        // Kumpulkan posisi PC dari elemen grid editor
        var dots = grid.querySelectorAll('[data-editor-pc]');
        var placedMap = {};
        dots.forEach(function(d) {
            var pcId = parseInt(d.getAttribute('data-editor-pc'), 10);
            var gx = Math.max(0, Math.round((parseInt(d.style.left, 10) - MapView.editorCellW / 2) / MapView.editorCellW));
            var gy = Math.max(0, Math.round((parseInt(d.style.top, 10) - MapView.editorCellH / 2) / MapView.editorCellH));
            placedMap[pcId] = { pos_x: gx, pos_y: gy };
        });

        // Ambil semua PC dalam grup yang sedang diedit
        var data = (window.Dashboard && window.Dashboard.lastData) || null;
        var pcsInGroup = [];
        if (data) {
            if (data.by_grup && data.by_grup[grup]) {
                pcsInGroup = data.by_grup[grup];
            } else if (data.pc_list) {
                pcsInGroup = data.pc_list.filter(function(p) { return p.grup === grup; });
            }
        }

        // Snapshot posisi lama untuk rollback bila penyimpanan gagal
        var prevPositions = {};
        pcsInGroup.forEach(function(pc) {
            prevPositions[pc.id] = { pos_x: pc.pos_x, pos_y: pc.pos_y };
        });

        // Siapkan batch request update posisi untuk SEMUA PC di grup (termasuk yang dikeluarkan/unmapped)
        var ps = [];
        pcsInGroup.forEach(function(pc) {
            var target = placedMap[pc.id] || { pos_x: -1, pos_y: -1 };
            if (pc.pos_x !== target.pos_x || pc.pos_y !== target.pos_y) {
                pc.pos_x = target.pos_x;
                pc.pos_y = target.pos_y;
                ps.push(API.request('/api/v1/kasir/pc/' + pc.id + '/position', {
                    method: 'PUT',
                    body: JSON.stringify({ pos_x: target.pos_x, pos_y: target.pos_y })
                }));
            }
        });

        // Sinkronisasi data lokal pada pc_list Dashboard.lastData jika ada
        if (data && data.pc_list) {
            data.pc_list.forEach(function(p) {
                if (p.grup === grup) {
                    if (placedMap[p.id]) {
                        p.pos_x = placedMap[p.id].pos_x;
                        p.pos_y = placedMap[p.id].pos_y;
                    } else {
                        p.pos_x = -1;
                        p.pos_y = -1;
                    }
                }
            });
        }

        // Tutup modal denah
        Modal.closeModal();

        // Render instan tampilan dashboard dengan forceFull = true
        if (window.Dashboard && typeof window.Dashboard._render === 'function' && window.Dashboard.lastData) {
            window.Dashboard._render(window.Dashboard.lastData, true);
        }

        // Tunggu semua request ke database selesai & refresh data backend secara seamless
        try {
            if (ps.length > 0) {
                await Promise.all(ps);
            }
            Toast.success('Denah berhasil disimpan dan diperbarui');
        } catch (err) {
            console.error('[MapView] Error saving positions:', err);
            // Rollback posisi lokal ke snapshot sebelum perubahan
            if (data) {
                pcsInGroup.forEach(function(pc) {
                    if (prevPositions[pc.id]) {
                        pc.pos_x = prevPositions[pc.id].pos_x;
                        pc.pos_y = prevPositions[pc.id].pos_y;
                    }
                });
                if (data.pc_list) {
                    data.pc_list.forEach(function(p) {
                        if (p.grup === grup && prevPositions[p.id]) {
                            p.pos_x = prevPositions[p.id].pos_x;
                            p.pos_y = prevPositions[p.id].pos_y;
                        }
                    });
                }
                if (window.Dashboard && typeof window.Dashboard._render === 'function') {
                    window.Dashboard._render(data, true);
                }
            }
            Toast.error('Gagal menyimpan beberapa posisi: ' + (err.message || 'Error'));
        } finally {
            if (window.Dashboard && typeof window.Dashboard.load === 'function') {
                await window.Dashboard.load(true);
            }
        }
    },
};
