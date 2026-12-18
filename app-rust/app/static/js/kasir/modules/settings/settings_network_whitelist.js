// SettingsNetwork — whitelist IP API & actions
(function () {
    window.__TM_SettingsNetworkWhitelist = {
    async _wlFetch(method, path, body) {
        const headers = { 'Content-Type': 'application/json' };
        headers['X-CSRFToken'] = API.csrfToken();
        const opts = { method, headers };
        if (body) opts.body = JSON.stringify(body);
        const res = await fetch(path, opts);
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
            throw new Error(err.error || 'Request failed');
        }
        return res.json();
    },

    async _loadWhitelistStatus() {
        try {
            const data = await this._wlFetch('GET', '/api/v1/kasir/settings/ip-whitelist/status');
            const toggle = document.getElementById('wlToggle');
            if (toggle) toggle.checked = data.enabled;
            document.getElementById('wlUrlDisplay').textContent = data.full_url || '-';
            document.getElementById('wlTokenMasked').textContent = data.token_masked || '-';
            const urlInput = document.getElementById('wlPublicUrl');
            if (urlInput) urlInput.value = data.public_url || '';
            this._wlRenderQR(data.full_url);
            await this._wlRefreshList();
        } catch (e) { /* status not critical */ }
    },

    _wlRenderQR(url) {
        const c = document.getElementById('wlQRCode');
        if (!c) return;
        c.innerHTML = '';
        if (!url || url === '-') return;
        try {
            const size = window.innerWidth < 640 ? 120 : 130;
            new QRCode(c, { text: url, width: size, height: size, colorDark: '#000000', colorLight: '#ffffff' });
        } catch (e) { }
    },

    async _wlRefreshList() {
        try {
            const data = await this._wlFetch('GET', '/api/v1/kasir/settings/ip-whitelist');
            const entries = data.entries || [];
            document.getElementById('wlCount').textContent = entries.length;
            const tbody = document.getElementById('wlTableBody');
            const empty = document.getElementById('wlEmpty');
            if (entries.length === 0) {
                if (tbody) tbody.innerHTML = '';
                empty.classList.remove('hidden');
                return;
            }
            empty.classList.add('hidden');
            
            if (tbody) {
                tbody.innerHTML = entries.map(e => {
                    const d = e.added_at ? e.added_at.substring(0, 10) : '-';
                    return `<tr class="border-b border-[#1c1c1c]/40 hover:bg-[#121212] transition-colors">
                        <td class="py-2.5 px-2.5 sm:px-3 font-mono text-neutral-200 text-xs xl:text-sm 2xl:text-base font-bold whitespace-nowrap">${this._esc(e.ip)}</td>
                        <td class="py-2.5 px-2 sm:px-3 text-neutral-400 text-xs xl:text-sm 2xl:text-base truncate max-w-[85px] sm:max-w-[120px] xl:max-w-[160px]">${this._esc(e.label || '-')}</td>
                        <td class="py-2.5 px-2 sm:px-3 text-neutral-400 text-[10px] sm:text-xs xl:text-xs 2xl:text-sm font-mono whitespace-nowrap">${d}</td>
                        <td class="py-2.5 px-2 sm:px-3 text-right whitespace-nowrap">
                            <button  data-on-click="Settings._wlRemove" data-on-click-args='${JSON.stringify([this._esc(e.ip)]).split("'").join("&#39;")}' class="p-1 sm:px-2 sm:py-1 xl:px-2.5 xl:py-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-950/30 rounded text-xs xl:text-sm 2xl:text-base font-medium transition-colors inline-flex items-center justify-center active:scale-95" title="Hapus IP">
                                <i class="fa-solid fa-trash-can text-[11px] xl:text-xs 2xl:text-sm"></i>
                            </button>
                        </td>
                    </tr>`;
                }).join('');
            }
        } catch (e) { }
    },

    async _wlAddIp() {
        const ip = document.getElementById('wlNewIp').value.trim();
        if (!ip) { Toast.warning('Masukkan IP address.'); return; }
        const label = document.getElementById('wlNewLabel').value.trim();
        try {
            await this._wlFetch('POST', '/api/v1/kasir/settings/ip-whitelist', { ip, label });
            document.getElementById('wlNewIp').value = '';
            document.getElementById('wlNewLabel').value = '';
            await this._wlRefreshList();
            if (typeof Toast !== 'undefined') Toast.success('IP Whitelist berhasil ditambahkan');
        } catch (e) {
            if (typeof Toast !== 'undefined') Toast.error('Gagal menambahkan IP Whitelist');
        }
    },

    async _wlRemove(ip) {
        if (!confirm(`Hapus ${ip}?`)) return;
        try {
            await this._wlFetch('DELETE', `/api/v1/kasir/settings/ip-whitelist/${ip}`);
            await this._wlRefreshList();
            if (typeof Toast !== 'undefined') Toast.info('IP Whitelist berhasil dihapus');
        } catch (e) {
            if (typeof Toast !== 'undefined') Toast.error('Gagal menghapus IP Whitelist');
        }
    },

    async _wlToggle(enabled) {
        try {
            await this._wlFetch('POST', '/api/v1/kasir/settings/ip-whitelist/toggle', { enabled });
            if (typeof Toast !== 'undefined') {
                if (enabled) {
                    Toast.success('Whitelist IP diaktifkan');
                } else {
                    Toast.info('Whitelist IP dinonaktifkan');
                }
            }
        } catch (e) {
            document.getElementById('wlToggle').checked = !enabled;
            if (typeof Toast !== 'undefined') Toast.error('Gagal mengubah status Whitelist IP');
        }
    },

    async _wlRegenerate() {
        if (!confirm('Regenerate token? Token lama akan invalidate semua sesi yang sedang aktif.')) return;
        try {
            const data = await this._wlFetch('POST', '/api/v1/kasir/settings/ip-whitelist/regenerate-token');
            Toast.info('Token baru: ' + data.token, 10000);
            await this._loadWhitelistStatus();
        } catch (e) { }
    },

    async _wlSavePublicUrl() {
        const url = document.getElementById('wlPublicUrl').value.trim();
        try {
            await this._wlFetch('POST', '/api/v1/kasir/settings/app-public-url', { url });
            await this._loadWhitelistStatus();
            if (typeof Toast !== 'undefined') Toast.success('URL Publik berhasil disimpan');
        } catch (e) {
            if (typeof Toast !== 'undefined') Toast.error('Gagal menyimpan URL Publik');
        }
    },

    _wlCopyUrl() {
        const el = document.getElementById('wlUrlDisplay');
        const text = el ? (el.textContent || '') : '';
        if (!text || text === '-') {
            Toast.warning('URL token belum tersedia.');
            return;
        }
        try {
            navigator.clipboard.writeText(text);
            Toast.success('URL token disalin!');
        } catch (e) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            Toast.success('URL token disalin!');
        }
    },

    _esc(s) {
        if (!s) return '';
        const d = document.createElement('div');
        d.appendChild(document.createTextNode(s));
        return d.innerHTML;
    }
    };
})();
