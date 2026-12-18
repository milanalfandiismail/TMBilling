/* Member Dashboard - profil & logout */

async function updateProfile(e) {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    try {
        const passwordEl = document.getElementById('prof_password');
        const passwordVal = passwordEl ? passwordEl.value : '';
        const payload = {
            nama_lengkap: document.getElementById('prof_nama')?.value || '',
            email: document.getElementById('prof_email')?.value || '',
            no_hp: document.getElementById('prof_hp')?.value || '',
        };
        if (passwordVal) {
            payload.password = passwordVal;
            payload.current_password = document.getElementById('prof_password_lama')?.value || '';
        }

        const res = await fetch('/member/profile/update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCsrfToken()
            },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.success) {
            notifyUser('success', 'Profil berhasil diperbarui');
            if (passwordEl) passwordEl.value = '';
            const lamaEl = document.getElementById('prof_password_lama');
            if (lamaEl) lamaEl.value = '';
        } else {
            notifyUser('error', data.error || 'Gagal memperbarui profil');
        }
    } catch (err) {
        notifyUser('error', 'Gagal terhubung ke server');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

async function submitLogout() {
    try {
        const res = await fetch('/member/logout', {
            method: 'POST',
            headers: { 'X-CSRFToken': getCsrfToken() }
        });
        const data = await res.json();
        if (res.ok && data.success) {
            window.location.href = data.redirect;
        } else {
            notifyUser('error', data.error || 'Gagal keluar dari sesi');
        }
    } catch (err) {
        notifyUser('error', 'Gagal logout, silakan coba lagi.');
    }
}
