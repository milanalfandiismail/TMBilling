package com.tmbilling.tv.ui

import android.view.KeyEvent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tmbilling.tv.ui.theme.*

@Composable
fun KioskActivity.TvOutlinedTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    visualTransformation: VisualTransformation = VisualTransformation.None,
    keyboardOptions: KeyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    singleLine: Boolean = true
) {
    var isEditing by remember { mutableStateOf(false) }
    var isFocused by remember { mutableStateOf(false) }
    val keyboardController = LocalSoftwareKeyboardController.current

    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        readOnly = !isEditing,
        label = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(label, fontSize = 11.sp)
                if (isFocused && !isEditing) {
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "• Tekan [OK] utk ketik",
                        color = EmeraldAccent,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        },
        placeholder = {
            if (placeholder.isNotEmpty()) {
                Text(placeholder, color = TextMuted, fontSize = 12.sp)
            }
        },
        singleLine = singleLine,
        visualTransformation = visualTransformation,
        keyboardOptions = keyboardOptions,
        keyboardActions = KeyboardActions(
            onDone = {
                isEditing = false
                keyboardController?.hide()
                keyboardActions.onDone?.invoke(this)
            }
        ),
        colors = OutlinedTextFieldDefaults.colors(
            focusedContainerColor = CardSurface,
            unfocusedContainerColor = CardSurface,
            focusedBorderColor = if (isEditing) EmeraldAccent else Color.White,
            unfocusedBorderColor = CardBorder,
            focusedTextColor = Color.White,
            unfocusedTextColor = Color.White,
            focusedLabelColor = if (isEditing) EmeraldAccent else Color.White,
            unfocusedLabelColor = TextSecondary,
            cursorColor = EmeraldAccent
        ),
        modifier = modifier
            .onFocusChanged { state ->
                isFocused = state.isFocused
                if (!state.isFocused) {
                    isEditing = false
                    keyboardController?.hide()
                }
            }
            .onPreviewKeyEvent { event ->
                if (event.nativeKeyEvent.action == KeyEvent.ACTION_UP) {
                    val code = event.nativeKeyEvent.keyCode
                    if (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER || code == KeyEvent.KEYCODE_NUMPAD_ENTER) {
                        if (!isEditing) {
                            isEditing = true
                            keyboardController?.show()
                            true
                        } else {
                            false
                        }
                    } else if (code == KeyEvent.KEYCODE_BACK) {
                        if (isEditing) {
                            isEditing = false
                            keyboardController?.hide()
                            true
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
    )
}
