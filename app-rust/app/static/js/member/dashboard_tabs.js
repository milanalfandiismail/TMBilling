/* Member Dashboard - tab, filter & riwayat */

function switchTab(tabName) {
    ['dashboard', 'livepc', 'profile'].forEach(name => {
        const panel = document.getElementById(`tab-panel-${name}`);
        const btn = document.getElementById(`tab-btn-${name}`);
        if (!panel || !btn) return;
        if (name === tabName) {
            panel.classList.remove('hidden');
            btn.className = 'flex-1 sm:flex-none px-3 py-1.5 rounded text-xs font-bold bg-neutral-100 text-black transition-colors text-center whitespace-nowrap';
        } else {
            panel.classList.add('hidden');
            btn.className = 'flex-1 sm:flex-none px-3 py-1.5 rounded text-xs font-medium text-neutral-400 hover:text-neutral-200 hover:bg-[#171717] transition-colors text-center whitespace-nowrap';
        }
    });
    sessionStorage.setItem('activeMemberTab', tabName);
    if (tabName === 'livepc') {
        loadMemberLivePC();
    }
}

function setTxFilter(jenis, btn) {
    const next = MemberHistoryState.tx.jenis === jenis ? 'all' : jenis;
    MemberHistoryState.tx.jenis = next;
    document.querySelectorAll('#tx-filter-chips .tx-chip').forEach(el => {
        el.className = 'tx-chip px-2.5 py-1 rounded text-[11px] font-medium bg-[#141414] text-neutral-400 hover:text-neutral-200 hover:bg-[#1a1a1a] border border-[#262626] transition-colors';
    });
    if (next !== 'all' && btn) {
        btn.className = 'tx-chip px-2.5 py-1 rounded text-[11px] font-bold bg-neutral-100 text-black border border-neutral-100 transition-colors';
    }
    loadHistory('tx', 1);
}

function onHistorySearch(kind, value) {
    const clearBtn = document.getElementById(`${kind}-search-clear`);
    if (clearBtn) clearBtn.classList.toggle('hidden', !(value || '').trim());
    clearTimeout(_searchTimers[kind]);
    _searchTimers[kind] = setTimeout(() => {
        MemberHistoryState[kind].q = (value || '').trim();
        loadHistory(kind, 1);
    }, 250);
}

function clearHistorySearch(kind) {
    const input = document.getElementById(`${kind}-search-input`);
    const clearBtn = document.getElementById(`${kind}-search-clear`);
    if (input) input.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    MemberHistoryState[kind].q = '';
    loadHistory(kind, 1);
}

async function loadHistory(kind, page = 1) {
    const state = MemberHistoryState[kind];
    state.page = Math.max(1, Number(page) || 1);
    const params = new URLSearchParams({ kind, page: String(state.page), per_page: '10' });
    if (kind === 'tx' && state.jenis !== 'all') params.set('jenis', state.jenis);
    if (state.q) params.set('q', state.q);

    const tbody = document.getElementById(`${kind}-history-tbody`);
    if (tbody) tbody.classList.add('opacity-50');

    try {
        const res = await fetch(`/api/v1/public/member/history?${params.toString()}`);
        if (res.status === 401) {
            window.location.href = '/member/login';
            return;
        }
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Gagal memuat riwayat');

        renderHistoryRows(kind, data.items || []);
        renderPaginationBar(kind, data.pagination);

        const url = new URL(window.location.href);
        url.searchParams.set(kind === 'tx' ? 'tx_page' : 'sesi_page', String(data.pagination.page));
        window.history.replaceState({}, '', url.toString());
    } catch (err) {
        notifyUser('error', err.message || 'Gagal memuat riwayat');
    } finally {
        if (tbody) tbody.classList.remove('opacity-50');
    }
}
