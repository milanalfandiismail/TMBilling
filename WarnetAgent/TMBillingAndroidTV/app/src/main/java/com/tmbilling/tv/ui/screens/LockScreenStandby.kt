package com.tmbilling.tv.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.data.model.WarnetConfigResponse
import com.tmbilling.tv.ui.theme.*

// ==============================================================
// HERO CARD: STANDBY / LOCKED (2-Column Layout + Dynamic QRIS)
// ==============================================================
@Composable
fun StandbyHeroCard(
    stationCode: String,
    warnetConfig: WarnetConfigResponse?,
    onOpenSettings: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(IntrinsicSize.Max),
        horizontalArrangement = Arrangement.spacedBy(28.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // Kartu Kiri: Panduan & Pengaturan (Weight 1.35)
        Surface(
            modifier = Modifier
                .weight(1.35f)
                .fillMaxHeight()
                .border(1.dp, CardBorder, RoundedCornerShape(20.dp))
                .shadow(16.dp, RoundedCornerShape(20.dp), spotColor = Color.Black),
            shape = RoundedCornerShape(20.dp),
            color = DarkSurface
        ) {
            Column(
                modifier = Modifier
                    .padding(horizontal = 36.dp, vertical = 28.dp),
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    // Status Pill
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = Color(0xFF161616),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF262626))
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(7.dp)
                                    .clip(CircleShape)
                                    .background(WarningAmber)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "STANDBY • MENUNGGU AKTIVASI",
                                color = TextSecondary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.sp
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(14.dp))

                    // Station Name
                    Text(
                        text = stationCode.uppercase(),
                        color = TextPrimary,
                        fontSize = 34.sp,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 1.sp
                    )

                    Spacer(modifier = Modifier.height(6.dp))

                    Text(
                        text = "Silakan hubungi kasir atau scan QRIS di samping untuk memulai sesi rental di stasiun ini.",
                        color = TextSecondary,
                        fontSize = 14.sp,
                        lineHeight = 20.sp
                    )

                    Spacer(modifier = Modifier.height(20.dp))

                    // 3-Step Guide Card
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = CardSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, CardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            StepGuideItem(number = "1", text = "Hubungi Kasir / Pesan Paket Rental")
                            StepGuideItem(number = "2", text = "Kasir Mengaktifkan Timer Stasiun")
                            StepGuideItem(number = "3", text = "Layar Otomatis Beralih ke Game (HDMI)")
                        }
                    }
                }
            }
        }

        StandbyQrisCard(warnetConfig)
    }
}

@Composable
fun StepGuideItem(number: String, text: String) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Box(
            modifier = Modifier
                .size(20.dp)
                .clip(CircleShape)
                .background(Color(0xFF222222)),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = number,
                color = TextSecondary,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
            )
        }
        Text(
            text = text,
            color = TextSecondary,
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium
        )
    }
}
