package com.tmbilling.tv.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.ui.theme.*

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
