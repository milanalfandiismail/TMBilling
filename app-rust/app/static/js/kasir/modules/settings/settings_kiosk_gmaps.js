// app/static/js/kasir/modules/settings/settings_kiosk_gmaps.js
(function () {
    window.__TM_SettingsKioskParts = window.__TM_SettingsKioskParts || {};
    window.__TM_SettingsKioskParts.gmaps = {
    switchKioskPill(view) {
        const views = [
            { id: 'profile', minW: 'min-w-[120px]' },
            { id: 'maps', minW: 'min-w-[120px]' },
            { id: 'announcement', minW: 'min-w-[140px]' },
            { id: 'tv', minW: 'min-w-[120px]' }
        ];

        views.forEach(item => {
            const v = item.id;
            const viewEl = document.getElementById(`kiosk-view-${v}`);
            const pillEl = document.getElementById(`kiosk-pill-${v}`);
            if (!viewEl || !pillEl) return;

            if (v === view) {
                viewEl.classList.remove('hidden');
                pillEl.className = `flex-1 ${item.minW} py-1.5 xl:py-2 2xl:py-2.5 px-3 2xl:px-4 text-xs xl:text-sm 2xl:text-base font-bold rounded-md transition-all flex items-center justify-center gap-1.5 bg-neutral-200 text-black shadow-sm`;
            } else {
                viewEl.classList.add('hidden');
                pillEl.className = `flex-1 ${item.minW} py-1.5 xl:py-2 2xl:py-2.5 px-3 2xl:px-4 text-xs xl:text-sm 2xl:text-base font-bold rounded-md transition-all flex items-center justify-center gap-1.5 text-neutral-400 hover:text-neutral-200`;
            }
        });

        if (view === 'maps' && typeof this.updateGmapsPreview === 'function') {
            this.updateGmapsPreview();
        }
    },

    toggleGmapsPreview() {
        const box = document.getElementById('settings-gmaps-preview-box');
        if (box) {
            box.classList.toggle('hidden');
            if (!box.classList.contains('hidden') && typeof this.updateGmapsPreview === 'function') {
                this.updateGmapsPreview();
            }
        }
    },

    updateGmapsPreview() {
        const input = document.getElementById('warnet-gmaps-input');
        const previewBox = document.getElementById('settings-gmaps-preview-box');
        const iframeWrapper = document.getElementById('settings-gmaps-iframe-wrapper');
        const statusBadge = document.getElementById('settings-gmaps-status-badge');
        if (!input || !previewBox || !iframeWrapper || !statusBadge) return;

        const val = (input.value || '').trim();
        if (!val) {
            previewBox.classList.add('hidden');
            iframeWrapper.innerHTML = '';
            return;
        }

        let embedUrl = null;
        let navUrl = null;

        if (val.toLowerCase().includes('<iframe')) {
            const match = val.match(/src=["']([^"']+)["']/i);
            if (match && (match[1].startsWith('http://') || match[1].startsWith('https://'))) {
                embedUrl = match[1];
            }
        } else if (val.startsWith('https://www.google.com/maps/embed') || val.startsWith('http://www.google.com/maps/embed')) {
            embedUrl = val;
        } else if (val.startsWith('https://maps.app.goo.gl/') || val.startsWith('http://maps.app.goo.gl/') || val.startsWith('https://goo.gl/maps/') || val.startsWith('http://goo.gl/maps/')) {
            navUrl = val;
        } else if ((val.includes('google.com/maps') || val.includes('maps.google.com')) && (val.startsWith('http://') || val.startsWith('https://'))) {
            navUrl = val;
            if (val.includes('output=embed')) {
                embedUrl = val;
            }
        }

        previewBox.classList.remove('hidden');
        if (embedUrl) {
            statusBadge.textContent = 'Embed Aktif';
            statusBadge.className = 'text-[9px] font-mono text-emerald-400';
            iframeWrapper.innerHTML = '';
            const mapIframe = document.createElement('iframe');
            mapIframe.src = embedUrl.startsWith('https://') ? embedUrl : 'about:blank';
            mapIframe.className = 'w-full h-full border-0 rounded';
            mapIframe.allowFullscreen = true;
            mapIframe.loading = 'lazy';
            mapIframe.referrerPolicy = 'no-referrer-when-downgrade';
            iframeWrapper.appendChild(mapIframe);
        } else if (navUrl) {
            statusBadge.textContent = 'Link Navigasi';
            statusBadge.className = 'text-[9px] font-mono text-sky-400';
            const safeNav = window.Utils && Utils.escapeHtml ? Utils.escapeHtml(navUrl) : navUrl.replace(/"/g, '&quot;');
            // xss-reviewed: HTML dihasilkan builder internal yang meng-escape nilai dinamis
            iframeWrapper.innerHTML = `
                <div class="text-center p-4 space-y-2">
                    <p class="text-xs text-neutral-300 font-medium">Link share Google Maps terdeteksi.</p>
                    <a href="${safeNav}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#252525] border border-[#2e2e2e] text-emerald-400 text-xs font-bold rounded transition-colors">
                        Buka Tautan Peta ↗
                    </a>
                </div>
            `;
        } else {
            statusBadge.textContent = 'Format Tidak Dikenali';
            statusBadge.className = 'text-[9px] font-mono text-amber-400';
            iframeWrapper.innerHTML = `
                <div class="text-center p-4 text-xs text-amber-400/90">
                    Format tautan/iframe tidak dikenali. Pastikan menyalin kode &lt;iframe src="..."&gt; atau URL Google Maps valid.
                </div>
            `;
        }
    },
    };
})();
