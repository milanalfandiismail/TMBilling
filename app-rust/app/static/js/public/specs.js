let specsCatalog = {};
try {
    const rawData = document.getElementById('specs-catalog-data');
    if (rawData && rawData.textContent) {
        specsCatalog = JSON.parse(rawData.textContent);
    }
} catch (e) {
    console.error('Failed to parse specs catalog', e);
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function openSpecModal(kode) {
    const item = specsCatalog[kode];
    if (!item) return;

    // Header info (hanya kode PC tunggal)
    document.getElementById('modal-pc-kode').textContent = item.kode;

    const grupBadge = document.getElementById('modal-grup-badge');
    if (grupBadge && item.grup) {
        grupBadge.textContent = item.grup.nama;
        grupBadge.style.backgroundColor = `${item.grup.warna}20`;
        grupBadge.style.color = item.grup.warna;
        grupBadge.style.borderColor = `${item.grup.warna}40`;
    }

    // Status badge
    const onlineBadge = document.getElementById('modal-online-badge');
    if (onlineBadge) {
        if (item.online) {
            onlineBadge.className = 'px-2 py-0.5 bg-emerald-950/60 border border-emerald-800/40 text-emerald-400 rounded text-[10px] font-mono font-bold flex items-center gap-1.5';
            onlineBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 "></span> ONLINE';
        } else {
            onlineBadge.className = 'px-2 py-0.5 bg-neutral-900 border border-neutral-800 text-neutral-500 rounded text-[10px] font-mono font-bold flex items-center gap-1.5';
            onlineBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-neutral-600"></span> OFFLINE';
        }
    }


    // CPU
    document.getElementById('modal-cpu-name').textContent = item.cpu ? item.cpu.name : 'Belum Terkumpul';
    const cpuCoresEl = document.getElementById('modal-cpu-cores');
    if (cpuCoresEl) {
        if (item.cpu && item.cpu.cores) {
            cpuCoresEl.textContent = `${item.cpu.cores} Cores / Threads`;
            cpuCoresEl.style.display = 'block';
        } else {
            cpuCoresEl.style.display = 'none';
        }
    }

    // GPU
    document.getElementById('modal-gpu-name').textContent = item.gpu ? item.gpu.name : 'Belum Terkumpul';

    // RAM
    document.getElementById('modal-ram-total').textContent = item.ram ? item.ram.total : 'Belum Terkumpul';
    const ramSticksContainer = document.getElementById('modal-ram-sticks-container');
    if (ramSticksContainer) {
        ramSticksContainer.innerHTML = '';
        if (item.ram && item.ram.sticks && item.ram.sticks.length > 0) {
            item.ram.sticks.forEach(stick => {
                const div = document.createElement('div');
                div.className = 'text-xs text-neutral-400 font-mono flex items-center gap-2';
                div.innerHTML = `<span class="text-neutral-600">•</span> <span>${escapeHtml(stick)}</span>`;
                ramSticksContainer.appendChild(div);
            });
        }
    }

    // Show modal & prevent body scroll
    const modal = document.getElementById('spec-modal');
    if (modal) {
        modal.classList.remove('hidden');
        document.body.classList.add('overflow-hidden');
    }
}

function closeSpecModal() {
    const modal = document.getElementById('spec-modal');
    if (modal) {
        modal.classList.add('hidden');
        document.body.classList.remove('overflow-hidden');
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('spec-modal');
        if (modal && !modal.classList.contains('hidden')) {
            closeSpecModal();
        }
    }
});

function applyCardStyles() {
    // Warnai bullet indicator grup
    document.querySelectorAll('.spec-group-bullet').forEach(bullet => {
        const warna = bullet.getAttribute('data-warna') || '#888888';
        bullet.style.backgroundColor = `${warna}20`;
        bullet.style.borderColor = `${warna}50`;
    });

    document.querySelectorAll('.pc-spec-card').forEach(card => {
        const warna = card.getAttribute('data-warna') || '#888888';
        card.style.borderColor = `${warna}30`;
        const glow = card.querySelector('.card-glow');
        if (glow) {
            glow.style.backgroundColor = `${warna}08`;
        }
    });
}
