package com.tmbilling.tv.service

import android.util.Log
import com.tmbilling.tv.App
import com.tmbilling.tv.data.model.StationStatusResponse

internal fun BillingPollingService.handleStateTransition(statusResponse: StationStatusResponse) {
    val currentStatus = statusResponse.status
    val app = App.instance
    val defaultHdmi = app.preferences.defaultHdmiInput

    // Transisi: dari kosong ke terpakai (Billing Baru Dibuka)
    if (currentStatus == "terpakai" && previousStatus != "terpakai") {
        Log.i(BillingPollingService.TAG, "Sesi dimulai! Beralih otomatis ke HDMI: $defaultHdmi")
        warned5Min = false
        warned1Min = false

        if (app.preferences.audioWarningEnabled) {
            app.audioAlertManager.alertSessionStarted()
        }

        if (defaultHdmi.isNotBlank()) {
            val success = app.tvInputController.switchToHdmi(defaultHdmi)
            BillingPollingService._isHdmiActiveFlow.value = success
        }
    }

    // Pengecekan Peringatan Sisa Waktu
    val sisaDetik = statusResponse.sesiAktif?.sisaDetik
    if (currentStatus == "terpakai" && sisaDetik != null) {
        val sisaMenit = sisaDetik / 60
        if (sisaMenit in 4..5 && !warned5Min) {
            warned5Min = true
            if (app.preferences.audioWarningEnabled) {
                app.audioAlertManager.alertTimeWarning(5)
            }
        } else if (sisaMenit in 0..1 && sisaDetik <= 60 && !warned1Min) {
            warned1Min = true
            if (app.preferences.audioWarningEnabled) {
                app.audioAlertManager.alertTimeWarning(1)
            }
        }
    }

    // Transisi: dari terpakai ke kosong (Waktu Habis / Kasir Stop Sesi)
    if (currentStatus != "terpakai" && previousStatus == "terpakai") {
        Log.i(BillingPollingService.TAG, "Sesi selesai! Menarik kembali Kiosk ke layar depan.")
        if (app.preferences.audioWarningEnabled) {
            app.audioAlertManager.alertSessionExpired()
        }

        app.tvInputController.bringKioskToFront()
        BillingPollingService._isHdmiActiveFlow.value = false
        warned5Min = false
        warned1Min = false
    }

    previousStatus = currentStatus
    KioskAccessibilityService.isLocked = !KioskAccessibilityService.emergencyUnlocked
}
