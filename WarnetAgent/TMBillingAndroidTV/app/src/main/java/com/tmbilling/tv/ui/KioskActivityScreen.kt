package com.tmbilling.tv.ui

import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.*
import com.tmbilling.tv.App
import com.tmbilling.tv.controller.TvInputController
import com.tmbilling.tv.service.BillingPollingService
import com.tmbilling.tv.service.KioskAccessibilityService
import com.tmbilling.tv.ui.screens.LockScreen

@Composable
internal fun KioskActivity.KioskActivityScreen() {
    val stationStatus by BillingPollingService.stationStateFlow.collectAsState()
    val isServerConnected by BillingPollingService.isServerConnectedFlow.collectAsState()
    val warnetConfig by BillingPollingService.warnetConfigFlow.collectAsState()
    val prefs = App.instance.preferences
    val activity = this
    val tvInputController = remember { TvInputController(activity) }

    var currentStationName by remember { mutableStateOf(prefs.stationCode.ifEmpty { prefs.stationName }) }
    var currentServerUrl by remember { mutableStateOf(prefs.serverUrl) }
    var currentHdmiInput by remember { mutableStateOf(prefs.defaultHdmiInput) }

    // Auto-buka dialog konfigurasi jika belum pernah dikonfigurasi
    var showSettingsDialog by remember { mutableStateOf(!prefs.isConfigured) }
    val startUnlocked = !prefs.isConfigured

    // Dengarkan request pembukaan dialog dari remote shortcut (MENU / INFO)
    val requestOpen by KioskActivity.openSettingsRequest.collectAsState()
    LaunchedEffect(requestOpen) {
        if (requestOpen) {
            showSettingsDialog = true
            KioskActivity.openSettingsRequest.value = false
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
                    activity,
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
