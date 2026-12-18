package com.tmbilling.tv.ui

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.tmbilling.tv.App
import com.tmbilling.tv.data.network.DiscoveredServer
import com.tmbilling.tv.ui.theme.*

@Composable
fun KioskActivity.AdminSettingsDialog(
    isInitialSetup: Boolean,
    tvInputController: com.tmbilling.tv.controller.TvInputController,
    onDismiss: () -> Unit
) {
    val prefs = App.instance.preferences
    val coroutineScope = rememberCoroutineScope()
    val pinInputState = remember { mutableStateOf("") }
    val isUnlockedState = remember { mutableStateOf(isInitialSetup) }

    val serverUrlState = remember { mutableStateOf(prefs.serverUrl) }
    val secretKeyState = remember { mutableStateOf(prefs.secretKey) }
    val hdmiInputStrState = remember { mutableStateOf(prefs.defaultHdmiInput) }
    val emergencyPinInputState = remember { mutableStateOf(prefs.emergencyPin) }
    val currentStationDisplayState = remember { mutableStateOf(prefs.stationCode.ifEmpty { prefs.stationName }) }

    val isScanningState = remember { mutableStateOf(false) }
    val scanProgressState = remember { mutableStateOf(0) }
    val discoveredServersState = remember { mutableStateOf<List<DiscoveredServer>>(emptyList()) }

    val availableTvInputsState = remember { mutableStateOf(tvInputController.getAvailableInputs()) }
    val hdmiScanStatusState = remember { mutableStateOf<String?>(null) }

    val isTestingConnectionState = remember { mutableStateOf(false) }
    val testResultTextState = remember { mutableStateOf<String?>(null) }
    val testSuccessState = remember { mutableStateOf(false) }

    Dialog(
        onDismissRequest = {
            if (isUnlockedState.value && !isInitialSetup) onDismiss()
        },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnBackPress = (isUnlockedState.value && !isInitialSetup),
            dismissOnClickOutside = false
        )
    ) {
        if (!isUnlockedState.value) {
            AdminPinLockModal(
                pinInput = pinInputState.value,
                onPinChange = { pinInputState.value = it },
                onUnlock = { isUnlockedState.value = true },
                onDismiss = onDismiss,
                adminPin = prefs.adminPin,
                emergencyPin = prefs.emergencyPin
            )
        } else {
            Surface(
                modifier = Modifier
                    .fillMaxWidth(0.95f)
                    .fillMaxHeight(0.93f)
                    .border(1.dp, CardBorder, RoundedCornerShape(16.dp)),
                shape = RoundedCornerShape(16.dp),
                color = DarkSurface
            ) {
                Column(modifier = Modifier.fillMaxSize()) {
                    KioskSettingsHeaderBar(isInitialSetup)
                    Divider(color = CardBorder, thickness = 1.dp)
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.spacedBy(20.dp)
                    ) {
                        Column(
                            modifier = Modifier
                                .weight(1.15f)
                                .fillMaxHeight()
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            KioskSettingsIdentitySection(serverUrlState, secretKeyState, currentStationDisplayState)
                            KioskSettingsHdmiSection(hdmiInputStrState, tvInputController, availableTvInputsState, hdmiScanStatusState, emergencyPinInputState)
                        }
                        Column(
                            modifier = Modifier
                                .weight(0.95f)
                                .fillMaxHeight()
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            KioskSettingsScanDiagnosticsSection(
                                coroutineScope,
                                isScanningState,
                                scanProgressState,
                                discoveredServersState,
                                serverUrlState,
                                isTestingConnectionState,
                                testResultTextState,
                                testSuccessState,
                                currentStationDisplayState,
                                secretKeyState
                            )
                            KioskSettingsEmergencySection()
                        }
                    }
                    Divider(color = CardBorder, thickness = 1.dp)
                    KioskSettingsFooterBar(serverUrlState, secretKeyState, hdmiInputStrState, emergencyPinInputState, onDismiss)
                }
            }
        }
    }
}
