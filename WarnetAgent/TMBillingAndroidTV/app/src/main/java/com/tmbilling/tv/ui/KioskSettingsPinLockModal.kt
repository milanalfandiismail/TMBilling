package com.tmbilling.tv.ui

import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*

@Composable
fun KioskActivity.AdminPinLockModal(
    pinInput: String,
    onPinChange: (String) -> Unit,
    onUnlock: () -> Unit,
    onDismiss: () -> Unit,
    adminPin: String,
    emergencyPin: String
) {
    // ==============================================================
    // MODAL VERIFIKASI PIN ADMIN
    // ==============================================================
    Surface(
        modifier = Modifier
            .width(460.dp)
            .wrapContentHeight()
            .border(1.dp, CardBorder, RoundedCornerShape(16.dp)),
        shape = RoundedCornerShape(16.dp),
        color = DarkSurface
    ) {
        Column(
            modifier = Modifier.padding(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = Color(0xFF1E1E1E),
                border = BorderStroke(1.dp, CardBorder)
            ) {
                Text(
                    text = "🔒 KEAMANAN KIOSK",
                    color = EmeraldAccent,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            Text(
                text = "VERIFIKASI PIN ADMIN",
                color = TextPrimary,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 1.sp
            )

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = "Masukkan PIN administrator untuk membuka pengaturan kiosk (Default: 8888).",
                color = TextSecondary,
                fontSize = 13.sp,
                lineHeight = 18.sp,
                modifier = Modifier.padding(horizontal = 8.dp)
            )

            Spacer(modifier = Modifier.height(20.dp))

            TvOutlinedTextField(
                value = pinInput,
                onValueChange = onPinChange,
                label = "PIN Admin",
                placeholder = "Masukkan PIN (Default: 8888)",
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(24.dp))

            Row(
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                TvButton(
                    text = "Batal",
                    onClick = onDismiss,
                    isSecondary = true,
                    modifier = Modifier.weight(1f)
                )
                TvButton(
                    text = "Masuk",
                    onClick = {
                        if (pinInput == adminPin || pinInput == emergencyPin) {
                            onUnlock()
                        } else {
                            Toast.makeText(this@AdminPinLockModal, "PIN salah!", Toast.LENGTH_SHORT).show()
                        }
                    },
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}
