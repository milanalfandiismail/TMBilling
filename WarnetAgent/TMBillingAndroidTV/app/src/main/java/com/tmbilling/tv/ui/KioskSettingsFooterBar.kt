package com.tmbilling.tv.ui

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.App
import com.tmbilling.tv.data.network.ApiClient
import com.tmbilling.tv.service.BillingPollingService
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*

@Composable
internal fun KioskActivity.KioskSettingsFooterBar(
    serverUrlState: MutableState<String>,
    secretKeyState: MutableState<String>,
    hdmiInputStrState: MutableState<String>,
    emergencyPinInputState: MutableState<String>,
    onDismiss: () -> Unit
) {
    val activity = this
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(CardSurface)
            .padding(horizontal = 20.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = "TMBilling Android TV Kiosk • DualSense Ready",
            color = TextMuted,
            fontSize = 12.sp
        )

        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            TvButton(
                text = "Batal",
                onClick = onDismiss,
                isSecondary = true
            )

            TvButton(
                text = "💾 Simpan & Terapkan",
                onClick = {
                    val prefs = App.instance.preferences
                    prefs.serverUrl = serverUrlState.value
                    prefs.secretKey = secretKeyState.value
                    prefs.defaultHdmiInput = hdmiInputStrState.value
                    val finalPin = emergencyPinInputState.value.ifBlank { "8888" }
                    prefs.adminPin = finalPin
                    prefs.emergencyPin = finalPin
                    prefs.isConfigured = true

                    ApiClient.resetClient(prefs)
                    BillingPollingService.clearWarnetConfigCache()
                    BillingPollingService.start(activity)
                    Toast.makeText(activity, "Pengaturan berhasil disimpan!", Toast.LENGTH_SHORT).show()
                    onDismiss()
                }
            )
        }
    }
}
