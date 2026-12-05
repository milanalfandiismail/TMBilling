package com.tmbilling.tv.ui

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.tmbilling.tv.App
import com.tmbilling.tv.data.network.ApiClient
import com.tmbilling.tv.data.network.DiscoveredServer
import com.tmbilling.tv.data.network.ServerScanner
import com.tmbilling.tv.receiver.KioskDeviceAdminReceiver
import com.tmbilling.tv.service.BillingPollingService
import com.tmbilling.tv.service.KioskAccessibilityService
import com.tmbilling.tv.ui.screens.LockScreen
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch

class KioskActivity : ComponentActivity() {

    private lateinit var devicePolicyManager: DevicePolicyManager
    private lateinit var adminComponent: ComponentName
    internal val isDefaultLauncherFlow = MutableStateFlow(false)
    internal val isAccessibilityEnabledFlow = MutableStateFlow(false)

    internal val launcherRoleResult = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { _ ->
        val isNowDefault = checkIsDefaultLauncher()
        isDefaultLauncherFlow.value = isNowDefault
        if (isNowDefault) {
            Toast.makeText(this, "✅ TMBilling TV berhasil dijadikan Launcher Utama TV!", Toast.LENGTH_LONG).show()
        } else {
            Toast.makeText(this, "ℹ️ Pemilihan Launcher Utama dibatalkan atau belum aktif.", Toast.LENGTH_SHORT).show()
        }
    }

    companion object {
        const val EXTRA_OPEN_SETTINGS = "EXTRA_OPEN_SETTINGS"
        val openSettingsRequest = MutableStateFlow(false)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        devicePolicyManager = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        adminComponent = ComponentName(this, KioskDeviceAdminReceiver::class.java)

        setupKioskWindow()
        startBillingService()
        enableLockTaskMode()

        if (intent?.getBooleanExtra(EXTRA_OPEN_SETTINGS, false) == true) {
            openSettingsRequest.value = true
        }

        setContent {
            TMBillingTVTheme {
                val stationStatus by BillingPollingService.stationStateFlow.collectAsState()
                val isServerConnected by BillingPollingService.isServerConnectedFlow.collectAsState()
                val warnetConfig by BillingPollingService.warnetConfigFlow.collectAsState()
                val prefs = App.instance.preferences
                val tvInputController = remember { com.tmbilling.tv.controller.TvInputController(this@KioskActivity) }

                var currentStationName by remember { mutableStateOf(prefs.stationCode.ifEmpty { prefs.stationName }) }
                var currentServerUrl by remember { mutableStateOf(prefs.serverUrl) }
                var currentHdmiInput by remember { mutableStateOf(prefs.defaultHdmiInput) }

                // Auto-buka dialog konfigurasi jika belum pernah dikonfigurasi
                var showSettingsDialog by remember { mutableStateOf(!prefs.isConfigured) }
                val startUnlocked = !prefs.isConfigured

                // Dengarkan request pembukaan dialog dari remote shortcut (MENU / INFO)
                val requestOpen by openSettingsRequest.collectAsState()
                LaunchedEffect(requestOpen) {
                    if (requestOpen) {
                        showSettingsDialog = true
                        openSettingsRequest.value = false
                    }
                }

                // Blokir tombol Back (Predictive Back API 33+/16) agar tidak keluar ke Android TV Launcher
                BackHandler(
                    enabled = !showSettingsDialog &&
                        KioskAccessibilityService.isLocked &&
                        !KioskAccessibilityService.emergencyUnlocked
                ) {
                    // Sengaja dikosongkan agar layar tetap terkunci di Kiosk
                }

                LockScreen(
                    stationStatus = stationStatus,
                    stationName = currentStationName,
                    serverUrl = currentServerUrl,
                    isServerConnected = isServerConnected,
                    warnetConfig = warnetConfig,
                    hdmiLabel = tvInputController.formatHdmiDisplayLabel(currentHdmiInput),
                    onOpenSettings = { showSettingsDialog = true },
                    onSwitchToHdmi = {
                        val defaultHdmi = prefs.defaultHdmiInput
                        BillingPollingService.setHdmiActive(true)
                        val switched = tvInputController.switchToHdmi(defaultHdmi)
                        if (!switched) {
                            BillingPollingService.setHdmiActive(false)
                            Toast.makeText(
                                this@KioskActivity,
                                "Port ${tvInputController.formatHdmiDisplayLabel(defaultHdmi)} tidak tersedia di perangkat ini",
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    }
                )

                if (showSettingsDialog) {
                    AdminSettingsDialog(
                        isInitialSetup = startUnlocked,
                        tvInputController = tvInputController,
                        onDismiss = {
                            showSettingsDialog = false
                            currentStationName = prefs.stationCode.ifEmpty { prefs.stationName }
                            currentServerUrl = prefs.serverUrl
                            currentHdmiInput = prefs.defaultHdmiInput
                        }
                    )
                }
            }
        }
    }

    internal fun setupKioskWindow() {
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            )
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            )
        }
    }

    internal fun startBillingService() {
        val serviceIntent = Intent(this, BillingPollingService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent)
        } else {
            startService(serviceIntent)
        }
    }

    internal fun enableLockTaskMode() {
        try {
            if (devicePolicyManager.isDeviceOwnerApp(packageName)) {
                devicePolicyManager.setLockTaskPackages(adminComponent, arrayOf(packageName))
                startLockTask()
            }
        } catch (e: Exception) {
            // Abaikan jika belum menjadi device owner
        }
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (KioskAccessibilityService.isLocked &&
            !KioskAccessibilityService.emergencyUnlocked &&
            !KioskAccessibilityService.allowTemporarySystemPackage &&
            !BillingPollingService.isHdmiActiveFlow.value
        ) {
            val intent = Intent(this, KioskActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            }
            startActivity(intent)
        }
    }

    override fun onResume() {
        super.onResume()
        KioskAccessibilityService.allowTemporarySystemPackage = false
        BillingPollingService.setHdmiActive(false)
        isDefaultLauncherFlow.value = checkIsDefaultLauncher()
        isAccessibilityEnabledFlow.value = checkIsAccessibilityEnabled()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus && KioskAccessibilityService.isLocked) {
            setupKioskWindow()
        }
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent?.getBooleanExtra(EXTRA_OPEN_SETTINGS, false) == true) {
            openSettingsRequest.value = true
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        // Shortcut Remote: MENU, INFO, atau tombol merah untuk membuka modal pengaturan
        if (keyCode == KeyEvent.KEYCODE_MENU || keyCode == KeyEvent.KEYCODE_INFO || keyCode == KeyEvent.KEYCODE_PROG_RED) {
            openSettingsRequest.value = true
            return true
        }

        // Blokir tombol keluar saat kiosk terkunci
        if (KioskAccessibilityService.isLocked && !KioskAccessibilityService.emergencyUnlocked) {
            if (keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_HOME) {
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    internal fun checkIsDefaultLauncher(): Boolean {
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

    internal fun checkIsAccessibilityEnabled(): Boolean {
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

    internal fun openAccessibilitySettings() {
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

    internal fun requestSetDefaultLauncher() {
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

}
