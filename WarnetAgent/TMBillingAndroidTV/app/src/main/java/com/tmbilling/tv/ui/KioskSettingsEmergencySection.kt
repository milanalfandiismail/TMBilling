package com.tmbilling.tv.ui

import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.service.KioskAccessibilityService
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*

@Composable
internal fun KioskActivity.KioskSettingsEmergencySection() {
    Text(
        text = "AKSI DARURAT & SISTEM KIOSK",
        color = WarningAmber,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp
    )

    val isDefaultLauncher by isDefaultLauncherFlow.collectAsState()
    val isAccessibilityEnabled by isAccessibilityEnabledFlow.collectAsState()
    var isEmergencyUnlocked by remember { mutableStateOf(KioskAccessibilityService.emergencyUnlocked) }
    val activity = this

    TvButton(
        text = if (isDefaultLauncher) "✅ Launcher Utama TV: Aktif" else "🏠 Jadikan Launcher Utama TV",
        onClick = {
            requestSetDefaultLauncher()
        },
        isSecondary = !isDefaultLauncher,
        modifier = Modifier.fillMaxWidth()
    )

    TvButton(
        text = if (isAccessibilityEnabled) "✅ Blokir Tombol Home: Aktif" else "🛡 Aktifkan Blokir Tombol Home",
        onClick = {
            openAccessibilitySettings()
        },
        isSecondary = !isAccessibilityEnabled,
        modifier = Modifier.fillMaxWidth()
    )

    TvButton(
        text = if (isEmergencyUnlocked) "🔓 Kunci Remote Dibuka (Klik utk Mengunci)" else "🔒 Buka Kunci Remote Sementara",
        onClick = {
            KioskAccessibilityService.emergencyUnlocked = !KioskAccessibilityService.emergencyUnlocked
            isEmergencyUnlocked = KioskAccessibilityService.emergencyUnlocked
            Toast.makeText(
                activity,
                if (isEmergencyUnlocked) "Remote dibuka sementara (Menu/Setting/Home diizinkan)" else "Kunci remote diaktifkan kembali!",
                Toast.LENGTH_SHORT
            ).show()
        },
        isSecondary = !isEmergencyUnlocked,
        modifier = Modifier.fillMaxWidth()
    )

    TvButton(
        text = "⚙ Buka Pengaturan Android TV",
        onClick = {
            try {
                KioskAccessibilityService.allowTemporarySystemPackage = true
                activity.startActivity(Intent(android.provider.Settings.ACTION_SETTINGS))
            } catch (e: Exception) {
                Toast.makeText(activity, "Gagal membuka pengaturan: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        },
        isSecondary = true,
        modifier = Modifier.fillMaxWidth()
    )
}
