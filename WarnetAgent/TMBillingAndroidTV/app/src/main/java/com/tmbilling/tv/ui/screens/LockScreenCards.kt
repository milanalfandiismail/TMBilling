package com.tmbilling.tv.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.tmbilling.tv.data.model.StationStatusResponse
import com.tmbilling.tv.data.model.WarnetConfigResponse
import com.tmbilling.tv.ui.theme.*
import java.text.SimpleDateFormat
import java.util.*


@Composable
fun ActiveSessionHeroCard(
    totalDetik: Long,
    sisaDetikRaw: Long,
    isNearEnd: Boolean,
    hdmiLabel: String = "HDMI 1",
    onSwitchToHdmi: () -> Unit
) {
    val timerColor = if (isNearEnd) WarningAmber else EmeraldAccent

    Surface(
        modifier = Modifier
            .fillMaxWidth(0.68f)
            .border(
                width = 1.dp,
                color = if (isNearEnd) WarningAmber.copy(alpha = 0.5f) else Color(0xFF222222),
                shape = RoundedCornerShape(24.dp)
            )
            .shadow(24.dp, RoundedCornerShape(24.dp), spotColor = Color.Black),
        shape = RoundedCornerShape(24.dp),
        color = DarkSurface
    ) {
        Column(
            modifier = Modifier
                .padding(horizontal = 48.dp, vertical = 36.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Subtitle: SISA WAKTU BERMAIN
            Text(
                text = "SISA WAKTU BERMAIN",
                color = TextSecondary,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = 2.sp
            )

            Spacer(modifier = Modifier.height(14.dp))

            // Format Durasi Bahasa Indonesia Ramah Layar TV (misal: "1 Jam 30 Menit", "45 Menit")
            val displayDuration = formatDisplayDuration(sisaDetikRaw)
            val durationFontSize = when {
                displayDuration.length > 14 -> 58.sp
                displayDuration.length > 10 -> 68.sp
                else -> 78.sp
            }
            Text(
                text = displayDuration,
                color = timerColor,
                fontSize = durationFontSize,
                fontWeight = FontWeight.ExtraBold,
                fontFamily = FontFamily.SansSerif,
                letterSpacing = 0.5.sp,
                maxLines = 1,
                textAlign = TextAlign.Center
            )

            Spacer(modifier = Modifier.height(22.dp))

            // Progress Bar
            val progressFraction = if (totalDetik > 0) {
                (sisaDetikRaw.toFloat() / totalDetik.toFloat()).coerceIn(0f, 1f)
            } else 1f

            Box(
                modifier = Modifier
                    .fillMaxWidth(0.85f)
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp))
                    .background(CardSurface)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(progressFraction)
                        .fillMaxHeight()
                        .clip(RoundedCornerShape(3.dp))
                        .background(timerColor)
                )
            }

            Spacer(modifier = Modifier.height(32.dp))

            // Primary HDMI Switch Button (Dynamic HDMI Label)
            TvButton(
                text = "🎮  MASUK KE GAME ($hdmiLabel)",
                onClick = onSwitchToHdmi,
                isSecondary = false
            )

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = "Tekan OK pada remote untuk membuka tampilan konsol game",
                color = TextMuted,
                fontSize = 11.sp
            )
        }
    }
}

// ==============================================================
// HERO CARD: OFFLINE / MENGHUBUNGKAN KE SERVER
// ==============================================================
@Composable
fun OfflineHeroCard(
    serverUrl: String,
    onOpenSettings: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth(0.72f)
            .border(1.dp, ErrorRed.copy(alpha = 0.4f), RoundedCornerShape(20.dp)),
        shape = RoundedCornerShape(20.dp),
        color = DarkSurface
    ) {
        Column(
            modifier = Modifier
                .padding(horizontal = 36.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = StatusOfflineBg,
                border = androidx.compose.foundation.BorderStroke(1.dp, ErrorRed.copy(alpha = 0.4f))
            ) {
                Text(
                    text = "MENGHUBUNGKAN KE SERVER TMBILLING...",
                    color = ErrorRed,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp)
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            Text(
                text = "Belum Terhubung ke Server",
                color = TextPrimary,
                fontSize = 22.sp,
                fontWeight = FontWeight.Bold
            )

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = "Mencoba menghubungi $serverUrl.\nPastikan service backend TMBilling (app-rust) telah berjalan di komputer host.",
                color = TextSecondary,
                fontSize = 13.sp,
                textAlign = TextAlign.Center,
                lineHeight = 18.sp
            )

            Spacer(modifier = Modifier.height(14.dp))

            Surface(
                shape = RoundedCornerShape(8.dp),
                color = CardSurface,
                border = androidx.compose.foundation.BorderStroke(1.dp, CardBorder)
            ) {
                Text(
                    text = "💡 Emulator: Gunakan http://10.0.2.2:7015  •  LAN: Gunakan IP Server:7015",
                    color = EmeraldAccent,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                )
            }

            Spacer(modifier = Modifier.height(20.dp))

            TvButton(
                text = "Buka Pengaturan Server",
                onClick = onOpenSettings,
                isSecondary = false
            )
        }
    }
}

// ==============================================================
// HELPER: FORMAT SISA WAKTU MENJADI TEKS RAMAH SERVER (Human-Friendly)
// ==============================================================
fun formatDisplayDuration(sisaDetik: Long): String {
    val totalMinutes = if (sisaDetik > 0) (sisaDetik + 59) / 60 else 0L
    if (totalMinutes <= 0) return "Selesai"

    val jam = totalMinutes / 60
    val menit = totalMinutes % 60

    return when {
        jam > 0 && menit > 0 -> "$jam Jam $menit Menit"
        jam > 0 -> "$jam Jam"
        else -> "$menit Menit"
    }
}

// ==============================================================
// TOMBOL TV KHUSUS D-PAD (High Contrast White Focused 1:1 FigCraft)
// ==============================================================
@Composable
fun TvButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    isSecondary: Boolean = false
) {
    var isFocused by remember { mutableStateOf(false) }

    val scale by animateFloatAsState(
        targetValue = if (isFocused) 1.04f else 1.0f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "buttonScale"
    )

    val containerBg = when {
        isFocused -> Color.White
        isSecondary -> Color(0xFF1E1E1E)
        else -> Color.White
    }

    val textColor = when {
        isFocused -> Color.Black
        isSecondary -> Color.White
        else -> Color.Black
    }

    val borderColor = when {
        isFocused -> Color.White
        isSecondary -> Color(0xFF383838)
        else -> Color.White
    }

    Button(
        onClick = onClick,
        colors = ButtonDefaults.buttonColors(
            containerColor = containerBg,
            contentColor = textColor
        ),
        shape = RoundedCornerShape(10.dp),
        modifier = modifier
            .scale(scale)
            .onFocusChanged { isFocused = it.isFocused }
            .border(
                width = if (isFocused) 2.dp else 1.dp,
                color = borderColor,
                shape = RoundedCornerShape(10.dp)
            )
            .focusable()
    ) {
        Text(
            text = text,
            color = textColor,
            fontSize = if (isSecondary) 13.sp else 15.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 0.5.sp,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
        )
    }
}

