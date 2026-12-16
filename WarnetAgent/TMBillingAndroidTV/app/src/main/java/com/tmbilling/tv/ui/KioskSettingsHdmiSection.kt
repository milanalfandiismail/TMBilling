package com.tmbilling.tv.ui

import android.media.tv.TvInputInfo
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.controller.TvInputController
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*

@Composable
internal fun KioskActivity.KioskSettingsHdmiSection(
    hdmiInputStrState: MutableState<String>,
    tvInputController: TvInputController,
    availableTvInputsState: MutableState<List<TvInputInfo>>,
    hdmiScanStatusState: MutableState<String?>,
    emergencyPinInputState: MutableState<String>
) {
    Text(
        text = "PORT HDMI TV UNTUK PLAYSTATION",
        color = TMBillingBlueBright,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp
    )

    TvOutlinedTextField(
        value = hdmiInputStrState.value,
        onValueChange = { hdmiInputStrState.value = it },
        label = "Target Port HDMI (cth: HDMI 1 atau ID Port)",
        placeholder = "HDMI 1",
        modifier = Modifier.fillMaxWidth()
    )

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        listOf("HDMI 1", "HDMI 2", "HDMI 3", "HDMI 4").forEach { preset ->
            val isSelected = hdmiInputStrState.value.equals(preset, ignoreCase = true)
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = if (isSelected) EmeraldAccent.copy(alpha = 0.2f) else CardSurface,
                border = BorderStroke(
                    1.dp,
                    if (isSelected) EmeraldAccent else CardBorder
                ),
                modifier = Modifier
                    .weight(1f)
                    .clickable { hdmiInputStrState.value = preset }
            ) {
                Box(
                    modifier = Modifier.padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = preset,
                        color = if (isSelected) EmeraldAccent else TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }

    TvButton(
        text = "🔄 Scan Port HDMI TV",
        onClick = {
            val scanned = tvInputController.getAvailableInputs()
            availableTvInputsState.value = scanned
            hdmiScanStatusState.value = if (scanned.isEmpty()) {
                "0 port HDMI hardware terdeteksi (normal di Emulator — gunakan preset HDMI 1–4)"
            } else {
                "Ditemukan ${scanned.size} port HDMI di TV ini"
            }
        },
        isSecondary = true,
        modifier = Modifier.fillMaxWidth()
    )

    if (hdmiScanStatusState.value != null) {
        Text(
            text = hdmiScanStatusState.value ?: "",
            color = if (availableTvInputsState.value.isNotEmpty()) NeonGreen else TextSecondary,
            fontSize = 11.sp
        )
    }

    if (availableTvInputsState.value.isNotEmpty()) {
        Text(
            text = "Port Terdeteksi di TV ini:",
            color = TextSecondary,
            fontSize = 11.sp
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            availableTvInputsState.value.take(3).forEach { inputInfo ->
                val label = tvInputController.getFriendlyLabel(inputInfo)
                TvButton(
                    text = "📺 $label",
                    onClick = { hdmiInputStrState.value = inputInfo.id },
                    isSecondary = (hdmiInputStrState.value != inputInfo.id),
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }

    TvOutlinedTextField(
        value = emergencyPinInputState.value,
        onValueChange = { emergencyPinInputState.value = it },
        label = "PIN Kiosk & Emergency (Custom)",
        placeholder = "8888",
        modifier = Modifier.fillMaxWidth()
    )
}
