package com.tmbilling.tv.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.ui.theme.*

@Composable
internal fun KioskActivity.KioskSettingsIdentitySection(
    serverUrlState: MutableState<String>,
    secretKeyState: MutableState<String>,
    currentStationDisplayState: MutableState<String>
) {
    Text(
        text = "IDENTITAS & KONEKSI SERVER",
        color = TMBillingBlueBright,
        fontSize = 11.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.sp
    )

    TvOutlinedTextField(
        value = serverUrlState.value,
        onValueChange = { serverUrlState.value = it },
        label = "Alamat Server URL (http://ip:port)",
        placeholder = "http://10.0.2.2:7015",
        modifier = Modifier.fillMaxWidth()
    )

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Surface(
            shape = RoundedCornerShape(8.dp),
            color = CardSurface,
            border = BorderStroke(1.dp, CardBorder),
            modifier = Modifier.weight(1f)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 7.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "STASIUN (SERVER)",
                        color = TextSecondary,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 0.5.sp
                    )
                    Surface(
                        shape = RoundedCornerShape(4.dp),
                        color = Color(0xFF1E1E1E),
                        border = BorderStroke(1.dp, CardBorder)
                    ) {
                        Text(
                            text = "Otomatis",
                            color = EmeraldAccent,
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp)
                        )
                    }
                }
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = currentStationDisplayState.value.ifBlank { "PS-01" },
                    color = Color.White,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.ExtraBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        TvOutlinedTextField(
            value = secretKeyState.value,
            onValueChange = { secretKeyState.value = it },
            label = "Client Key (Secret Key)",
            placeholder = "Masukkan Client Key",
            modifier = Modifier.weight(1.3f)
        )
    }
}
