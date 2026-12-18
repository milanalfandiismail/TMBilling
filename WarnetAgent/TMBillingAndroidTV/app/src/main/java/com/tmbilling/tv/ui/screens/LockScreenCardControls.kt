package com.tmbilling.tv.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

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
