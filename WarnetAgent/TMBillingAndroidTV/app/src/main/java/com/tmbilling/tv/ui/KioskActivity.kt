package com.tmbilling.tv.ui

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.KeyEvent
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import com.tmbilling.tv.receiver.KioskDeviceAdminReceiver
import com.tmbilling.tv.service.BillingPollingService
import com.tmbilling.tv.service.KioskAccessibilityService
import com.tmbilling.tv.ui.theme.TMBillingTVTheme
import kotlinx.coroutines.flow.MutableStateFlow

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
                this@KioskActivity.KioskActivityScreen()
            }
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
}
