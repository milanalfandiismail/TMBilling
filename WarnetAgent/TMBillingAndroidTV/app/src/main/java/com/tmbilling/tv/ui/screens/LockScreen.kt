package com.tmbilling.tv.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.data.model.StationStatusResponse
import com.tmbilling.tv.data.model.WarnetConfigResponse
import com.tmbilling.tv.ui.theme.*
import java.text.SimpleDateFormat
import java.util.*

@Composable
fun LockScreen(
    stationStatus: StationStatusResponse?,
    stationName: String,
    serverUrl: String,
    isServerConnected: Boolean,
    warnetConfig: WarnetConfigResponse? = null,
    hdmiLabel: String = "HDMI 1",
    onOpenSettings: () -> Unit,
    onSwitchToHdmi: () -> Unit = {}
) {
    val currentTime = remember { mutableStateOf("") }
    val currentDate = remember { mutableStateOf("") }

    LaunchedEffect(Unit) {
        val timeSdf = SimpleDateFormat("HH:mm 'WIB'", Locale("id", "ID"))
        val dateSdf = SimpleDateFormat("EEEE, dd MMM", Locale("id", "ID"))
        while (true) {
            val now = Date()
            currentTime.value = timeSdf.format(now)
            currentDate.value = dateSdf.format(now).uppercase()
            kotlinx.coroutines.delay(1000)
        }
    }

    val isSessionActive = stationStatus?.status == "terpakai" || stationStatus?.status == "aktif"
    val sisaDetik = stationStatus?.sesiAktif?.sisaDetik ?: 0L
    val totalDetik = stationStatus?.sesiAktif?.totalDetik ?: (sisaDetik.coerceAtLeast(1L))
    val sisaJam = sisaDetik / 3600
    val sisaMenit = (sisaDetik % 3600) / 60
    val sisaDetikMod = sisaDetik % 60
    val isNearEnd = isSessionActive && sisaDetik in 1..300

    val infiniteTransition = rememberInfiniteTransition(label = "pulse")
    val pulseAlpha by infiniteTransition.animateFloat(
        initialValue = 0.4f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseAlpha"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(VoidBlack)
    ) {
        // Subtle ambient radial glow
        Canvas(modifier = Modifier.fillMaxSize()) {
            drawCircle(
                color = if (isSessionActive) EmeraldAccent.copy(alpha = 0.04f) else Color(0x0A3B82F6),
                radius = size.width * 0.40f,
                center = Offset(size.width * 0.5f, size.height * 0.35f)
            )
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 48.dp, vertical = 28.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            LockScreenHeader(
                stationName = stationName,
                isServerConnected = isServerConnected,
                currentDate = currentDate.value,
                currentTime = currentTime.value,
                pulseAlpha = pulseAlpha,
                onOpenSettings = onOpenSettings
            )

            Spacer(modifier = Modifier.height(16.dp))

            // ==============================================================
            // 2. KONTEN TENGAH HERO (Standby vs Active Session vs Offline)
            // ==============================================================
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                if (!isServerConnected && stationStatus == null) {
                    OfflineHeroCard(
                        serverUrl = serverUrl,
                        onOpenSettings = onOpenSettings
                    )
                } else if (isSessionActive) {
                    ActiveSessionHeroCard(
                        totalDetik = totalDetik,
                        sisaDetikRaw = sisaDetik,
                        isNearEnd = isNearEnd,
                        hdmiLabel = hdmiLabel,
                        onSwitchToHdmi = onSwitchToHdmi
                    )
                } else {
                    StandbyHeroCard(
                        stationCode = stationName.trim().ifEmpty { "PS-01" },
                        warnetConfig = warnetConfig,
                        onOpenSettings = onOpenSettings
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // ==============================================================
            // 3. BOTTOM FOOTER BAR (Clean v2.0 - Remote Shortcut Hint)
            // ==============================================================
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "TMBilling v2.0",
                    color = TextMuted,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                    letterSpacing = 0.5.sp,
                    modifier = Modifier.clickable { onOpenSettings() }
                )
                Text(
                    text = "Tekan MENU / INFO pada remote untuk Pengaturan Kiosk",
                    color = TextMuted.copy(alpha = 0.5f),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Normal
                )
            }
        }
    }
}
