package com.tmbilling.tv.ui

import android.content.ComponentName
import android.content.Intent
import android.os.Build
import android.widget.Toast
import com.tmbilling.tv.service.KioskAccessibilityService

internal fun KioskActivity.checkIsDefaultLauncher(): Boolean {
    return try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(android.app.role.RoleManager::class.java)
            roleManager?.isRoleHeld(android.app.role.RoleManager.ROLE_HOME) == true
        } else {
            val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
            val resolveInfo = packageManager.resolveActivity(intent, android.content.pm.PackageManager.MATCH_DEFAULT_ONLY)
            resolveInfo?.activityInfo?.packageName == packageName
        }
    } catch (e: Exception) {
        false
    }
}

internal fun KioskActivity.checkIsAccessibilityEnabled(): Boolean {
    return try {
        val expectedComponent = ComponentName(this, KioskAccessibilityService::class.java).flattenToString()
        val enabledServices = android.provider.Settings.Secure.getString(
            contentResolver,
            android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        enabledServices.split(':').any {
            it.equals(expectedComponent, ignoreCase = true) ||
                it.equals("$packageName/${KioskAccessibilityService::class.java.name}", ignoreCase = true) ||
                it.equals("$packageName/.service.KioskAccessibilityService", ignoreCase = true)
        }
    } catch (e: Exception) {
        false
    }
}

internal fun KioskActivity.openAccessibilitySettings() {
    KioskAccessibilityService.allowTemporarySystemPackage = true
    var opened = false
    // 1. Coba ACTION_ACCESSIBILITY_SETTINGS standar
    try {
        val intent = Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        startActivity(intent)
        opened = true
    } catch (_: Exception) {
    }

    // 2. Fallback khusus Android TV Leanback Settings jika ada
    if (!opened) {
        try {
            val tvSettingsIntent = Intent("android.settings.ACCESSIBILITY_SETTINGS").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(tvSettingsIntent)
            opened = true
        } catch (_: Exception) {
        }
    }

    // 3. Fallback ke Pengaturan Sistem TV Umum
    if (!opened) {
        try {
            startActivity(Intent(android.provider.Settings.ACTION_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            })
            opened = true
        } catch (e2: Exception) {
            Toast.makeText(this, "Gagal membuka pengaturan: ${e2.message}", Toast.LENGTH_SHORT).show()
        }
    }

    if (opened) {
        Toast.makeText(
            this,
            "Buka menu 'Aksesibilitas' lalu aktifkan layanan 'TMBilling TV'",
            Toast.LENGTH_LONG
        ).show()
    }
}

internal fun KioskActivity.requestSetDefaultLauncher() {
    KioskAccessibilityService.allowTemporarySystemPackage = true
    val isCurrentlyDefault = checkIsDefaultLauncher()
    if (isCurrentlyDefault) {
        Toast.makeText(this, "✅ TMBilling sudah menjadi Launcher Utama TV!", Toast.LENGTH_SHORT).show()
        return
    }

    try {
        // Android 10+ (API 29+): Gunakan RoleManager resmi untuk ROLE_HOME
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(android.app.role.RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(android.app.role.RoleManager.ROLE_HOME)) {
                if (!roleManager.isRoleHeld(android.app.role.RoleManager.ROLE_HOME)) {
                    val intent = roleManager.createRequestRoleIntent(android.app.role.RoleManager.ROLE_HOME)
                    launcherRoleResult.launch(intent)
                    return
                } else {
                    Toast.makeText(this, "✅ TMBilling sudah menjadi Launcher Utama TV!", Toast.LENGTH_SHORT).show()
                    return
                }
            }
        }

        // Fallback 1: ACTION_HOME_SETTINGS
        try {
            launcherRoleResult.launch(Intent(android.provider.Settings.ACTION_HOME_SETTINGS))
            return
        } catch (_: Exception) {
        }

        // Fallback 2: Munculkan chooser Home Launcher
        val homeIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        launcherRoleResult.launch(Intent.createChooser(homeIntent, "Pilih TMBilling TV sebagai Beranda / Home TV"))
    } catch (e: Exception) {
        try {
            launcherRoleResult.launch(Intent(android.provider.Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))
        } catch (e2: Exception) {
            Toast.makeText(this, "Silakan pilih TMBilling di Pengaturan > Aplikasi Default > Beranda TV", Toast.LENGTH_LONG).show()
        }
    }
}
