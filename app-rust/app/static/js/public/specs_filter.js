let currentZone = 'all';
let searchQuery = '';
let searchDebounceTimer = null;

function debounce(fn, delay = 250) {
    return function(...args) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => fn.apply(this, args), delay);
    };
}

const debouncedFilter = debounce(() => {
    applySpecsFilter();
}, 250);

function onSearchInput(val) {
    searchQuery = val || '';
    const clearBtn = document.getElementById('specs-search-clear');
    if (clearBtn) {
        if (searchQuery.trim().length > 0) {
            clearBtn.classList.remove('hidden');
            clearBtn.classList.add('flex');
        } else {
            clearBtn.classList.add('hidden');
            clearBtn.classList.remove('flex');
        }
    }
    debouncedFilter();
}

function clearSearch() {
    const input = document.getElementById('specs-search-input');
    if (input) {
        input.value = '';
        input.focus();
    }
    const clearBtn = document.getElementById('specs-search-clear');
    if (clearBtn) {
        clearBtn.classList.add('hidden');
        clearBtn.classList.remove('flex');
    }
    searchQuery = '';
    applySpecsFilter();
}

function applySpecsFilter() {
    const groupSections = document.querySelectorAll('.group-section');
    const rawQuery = searchQuery.trim().toLowerCase();
    const queryDigits = rawQuery.replace(/\D/g, '');
    let totalVisible = 0;

    groupSections.forEach(section => {
        const groupZone = (section.getAttribute('data-grup') || '').toLowerCase().trim();
        const matchesZone = (currentZone === 'all' || groupZone === currentZone);
        let visibleInGroup = 0;

        const cards = section.querySelectorAll('.pc-spec-card');
        cards.forEach(card => {
            const pcKode = (card.getAttribute('data-pc-kode') || '').toLowerCase().trim();
            const pcDigits = pcKode.replace(/\D/g, '');

            let matchesSearch = true;
            if (rawQuery) {
                const codeMatches = pcKode.includes(rawQuery);
                const numMatches = queryDigits && (pcDigits === queryDigits || parseInt(pcDigits, 10) === parseInt(queryDigits, 10));
                matchesSearch = Boolean(codeMatches || numMatches);
            }

            const isVisible = matchesZone && matchesSearch;
            card.classList.toggle('hidden', !isVisible);
            if (isVisible) {
                visibleInGroup++;
                totalVisible++;
            }
        });

        // Sembunyikan grup jika zona tidak cocok atau tidak ada kartu yang cocok
        section.classList.toggle('hidden', !matchesZone || visibleInGroup === 0);
    });

    // Handle empty state
    const emptyState = document.getElementById('specs-empty-search');
    if (emptyState) {
        emptyState.classList.toggle('hidden', totalVisible > 0);
        const queryDisplay = document.getElementById('specs-empty-query');
        if (queryDisplay) {
            queryDisplay.textContent = rawQuery || (currentZone !== 'all' ? `Zona ${currentZone}` : 'filter');
        }
    }
}

function filterSpecs(group) {
    currentZone = (group || 'all').toLowerCase().trim();

    // Toggle active styling on tabs
    document.querySelectorAll('.filter-btn').forEach(btn => {
        const g = btn.id.replace('filter-btn-', '').toLowerCase().trim();
        if (g === currentZone) {
            btn.className = "px-3 py-1.5 rounded-md font-bold transition-all bg-neutral-800 text-neutral-100 filter-btn uppercase tracking-wider";
        } else {
            btn.className = "px-3 py-1.5 rounded-md font-bold transition-all text-neutral-400 hover:text-neutral-200 filter-btn uppercase tracking-wider";
        }
    });

    applySpecsFilter();
}

document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-on-click="openSpecModal"]');
    if (!el) return;
    let args = [];
    try { args = JSON.parse(el.getAttribute('data-on-click-args') || '[]'); } catch (err) { args = []; }
    if (!Array.isArray(args)) args = [];
    openSpecModal.apply(el, args);
});

document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('[data-on-click="openSpecModal"]');
    if (!el) return;
    e.preventDefault();
    el.click();
});

window.addEventListener('DOMContentLoaded', () => {
    applyCardStyles();
});
