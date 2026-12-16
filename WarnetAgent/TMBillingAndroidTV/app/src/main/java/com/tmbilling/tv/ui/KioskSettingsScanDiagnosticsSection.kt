package com.tmbilling.tv.ui

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.App
import com.tmbilling.tv.data.network.ApiClient
import com.tmbilling.tv.data.network.DiscoveredServer
import com.tmbilling.tv.data.network.ServerScanner
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

@Composable
internal fun KioskActivity.KioskSettingsScanDiagnosticsSection(
    coroutineScope: CoroutineScope,
    isScanningState: MutableState<Boolean>,
    scanProgressState: MutableState<Int>,
    discoveredServersState: MutableState<List<DiscoveredServer>>,
    serverUrlState: MutableState<String>,
    isTestingConnectionState: MutableState<Boolean>,
    testResultTextState: MutableState<String?>,
    testSuccessState: MutableState<Boolean>,
    currentStationDisplayState: MutableState<String>,
    secretKeyState: MutableState<String>
) {
    val prefs = App.instance.preferences
    val activity = this

    Text(
        text = "AUTO SCAN & PRESET SERVER",
        color = TMBillingBlueBright,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp
    )

    TvButton(
        text = if (isScanningState.value) "🔍 Memindai Jaringan (${scanProgressState.value}%)..." else "🔍 Auto Scan IP Server (Port 7015)",
        onClick = {
            if (!isScanningState.value) {
                isScanningState.value = true
                discoveredServersState.value = emptyList()
                coroutineScope.launch {
                    val found = ServerScanner.scanLocalSubnet { done, total ->
                        scanProgressState.value = if (total > 0) (done * 100 / total) else 0
                    }
                    discoveredServersState.value = found
                    isScanningState.value = false
                    if (found.isEmpty()) {
                        Toast.makeText(activity, "Tidak ada server TMBilling ditemukan di port 7015", Toast.LENGTH_SHORT).show()
                    } else {
                        Toast.makeText(activity, "Ditemukan ${found.size} server TMBilling!", Toast.LENGTH_SHORT).show()
                    }
                }
            }
        },
        isSecondary = false,
        modifier = Modifier.fillMaxWidth()
    )

    if (discoveredServersState.value.isNotEmpty()) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            discoveredServersState.value.forEach { srv ->
                val isChosen = serverUrlState.value == srv.url
                TvButton(
                    text = "✓ ${srv.ip}:${srv.port} (${srv.latencyMs}ms)",
                    onClick = {
                        serverUrlState.value = srv.url
                    },
                    isSecondary = !isChosen,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }

    TvButton(
        text = "🏠 Preset Emulator (10.0.2.2:7015)",
        onClick = {
            serverUrlState.value = "http://10.0.2.2:7015"
            Toast.makeText(activity, "Preset Emulator dipilih (10.0.2.2:7015)", Toast.LENGTH_SHORT).show()
        },
        isSecondary = true,
        modifier = Modifier.fillMaxWidth()
    )

    Spacer(modifier = Modifier.height(2.dp))

    Text(
        text = "DIAGNOSTIK KONEKSI",
        color = TMBillingBlueBright,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp
    )

    TvButton(
        text = if (isTestingConnectionState.value) "⏳ Menguji Jaringan..." else "⚡ Uji Koneksi ke Server",
        onClick = {
            if (!isTestingConnectionState.value) {
                isTestingConnectionState.value = true
                testResultTextState.value = "Menghubungi server ${serverUrlState.value}..."
                coroutineScope.launch {
                    val result = ApiClient.testConnection(
                        testUrl = serverUrlState.value,
                        testStationId = prefs.stationId,
                        testSecretKey = secretKeyState.value,
                        testClientIp = prefs.clientIp,
                        testMacAddress = prefs.macAddress
                    )
                    isTestingConnectionState.value = false
                    if (result.isSuccess) {
                        val resp = result.getOrNull()
                        val serverPcKode = resp?.nomor
                        testSuccessState.value = true
                        testResultTextState.value = "✅ Berhasil! Terhubung ke Server (Stasiun: ${serverPcKode ?: "PS-01"}, Status: ${resp?.status?.uppercase()})"
                        if (!serverPcKode.isNullOrBlank()) {
                            currentStationDisplayState.value = serverPcKode
                            prefs.stationCode = serverPcKode
                            prefs.stationName = serverPcKode
                        }
                    } else {
                        testSuccessState.value = false
                        testResultTextState.value = "❌ Gagal: ${result.exceptionOrNull()?.localizedMessage}"
                    }
                }
            }
        },
        isSecondary = false,
        modifier = Modifier.fillMaxWidth()
    )

    if (testResultTextState.value != null) {
        Surface(
            shape = RoundedCornerShape(8.dp),
            color = if (testSuccessState.value) StatusOnlineBg else StatusOfflineBg,
            border = BorderStroke(
                1.dp,
                if (testSuccessState.value) NeonGreen else ErrorRed
            ),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = testResultTextState.value ?: "",
                color = if (testSuccessState.value) NeonGreen else ErrorRed,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
                lineHeight = 16.sp,
                modifier = Modifier.padding(10.dp)
            )
        }
    }
}
