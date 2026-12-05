package com.tmbilling.tv.ui

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.tmbilling.tv.App
import com.tmbilling.tv.data.network.ApiClient
import com.tmbilling.tv.data.network.DiscoveredServer
import com.tmbilling.tv.data.network.ServerScanner
import com.tmbilling.tv.receiver.KioskDeviceAdminReceiver
import com.tmbilling.tv.service.BillingPollingService
import com.tmbilling.tv.service.KioskAccessibilityService
import com.tmbilling.tv.ui.screens.LockScreen
import com.tmbilling.tv.ui.screens.TvButton
import com.tmbilling.tv.ui.theme.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch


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

@Composable
fun KioskActivity.AdminSettingsDialog(
    isInitialSetup: Boolean,
    tvInputController: com.tmbilling.tv.controller.TvInputController,
    onDismiss: () -> Unit
) {
    val prefs = App.instance.preferences
    val coroutineScope = rememberCoroutineScope()
    var pinInput by remember { mutableStateOf("") }
    var isUnlocked by remember { mutableStateOf(isInitialSetup) }

    var serverUrl by remember { mutableStateOf(prefs.serverUrl) }
    var secretKey by remember { mutableStateOf(prefs.secretKey) }
    var hdmiInputStr by remember { mutableStateOf(prefs.defaultHdmiInput) }
    var emergencyPinInput by remember { mutableStateOf(prefs.emergencyPin) }
    var currentStationDisplay by remember { mutableStateOf(prefs.stationCode.ifEmpty { prefs.stationName }) }

    // State Auto Scan Server IP
    var isScanning by remember { mutableStateOf(false) }
    var scanProgress by remember { mutableStateOf(0) }
    var discoveredServers by remember { mutableStateOf<List<DiscoveredServer>>(emptyList()) }

    // State Deteksi Input HDMI TV
    var availableTvInputs by remember { mutableStateOf(tvInputController.getAvailableInputs()) }
    var hdmiScanStatus by remember { mutableStateOf<String?>(null) }

    var isTestingConnection by remember { mutableStateOf(false) }
    var testResultText by remember { mutableStateOf<String?>(null) }
    var testSuccess by remember { mutableStateOf(false) }

    // usePlatformDefaultWidth = false memungkinkan tampilan 16:9 widescreen sejati di Android TV
    Dialog(
        onDismissRequest = {
            if (isUnlocked && !isInitialSetup) onDismiss()
        },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnBackPress = (isUnlocked && !isInitialSetup),
            dismissOnClickOutside = false
        )
    ) {
        if (!isUnlocked) {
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
                        onValueChange = { pinInput = it },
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
                                if (pinInput == prefs.adminPin || pinInput == prefs.emergencyPin) {
                                    isUnlocked = true
                                } else {
                                    Toast.makeText(this@AdminSettingsDialog, "PIN salah!", Toast.LENGTH_SHORT).show()
                                }
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        } else {
            // ==============================================================
            // LANDSCAPE 16:9 DUAL-COLUMN SETUP CONSOLE
            // ==============================================================
            Surface(
                modifier = Modifier
                    .fillMaxWidth(0.95f)
                    .fillMaxHeight(0.93f)
                    .border(1.dp, CardBorder, RoundedCornerShape(16.dp)),
                shape = RoundedCornerShape(16.dp),
                color = DarkSurface
            ) {
                Column(modifier = Modifier.fillMaxSize()) {
                    // --- 1. TOP HEADER BAR WITH SHORTCUT HINT ---
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(CardSurface)
                            .padding(horizontal = 20.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = Color.White
                            ) {
                                Text(
                                    text = "TM",
                                    color = Color.Black,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Black,
                                    letterSpacing = (-0.5).sp,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = if (isInitialSetup) "PANDUAN KONFIGURASI AWAL KIOSK" else "PENGATURAN KIOSK ANDROID TV",
                                color = TextPrimary,
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 0.5.sp
                            )
                        }

                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = Color(0xFF1E293B),
                            border = BorderStroke(1.dp, TMBillingBlueBright.copy(alpha = 0.4f))
                        ) {
                            Text(
                                text = "🎮 Shortcut Remote: Tombol MENU / INFO",
                                color = Color(0xFF93C5FD),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                            )
                        }
                    }

                    Divider(color = CardBorder, thickness = 1.dp)

                    // --- 2. DUAL COLUMN CONTENT AREA ---
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.spacedBy(20.dp)
                    ) {
                        // SISI KIRI: Form Input Server & Station (Weight 1.15)
                        Column(
                            modifier = Modifier
                                .weight(1.15f)
                                .fillMaxHeight()
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(
                                text = "IDENTITAS & KONEKSI SERVER",
                                color = TMBillingBlueBright,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.sp
                            )

                            TvOutlinedTextField(
                                value = serverUrl,
                                onValueChange = { serverUrl = it },
                                label = "Alamat Server URL (http://ip:port)",
                                placeholder = "http://10.0.2.2:7015",
                                modifier = Modifier.fillMaxWidth()
                            )

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                // Card Nama Stasiun dari Server (Read-Only)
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
                                            text = currentStationDisplay.ifBlank { "PS-01" },
                                            color = Color.White,
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }

                                // Input Client Key (Secret Key)
                                TvOutlinedTextField(
                                    value = secretKey,
                                    onValueChange = { secretKey = it },
                                    label = "Client Key (Secret Key)",
                                    placeholder = "Masukkan Client Key",
                                    modifier = Modifier.weight(1.3f)
                                )
                            }

                            // HDMI INPUT SELECTOR
                            Text(
                                text = "PORT HDMI TV UNTUK PLAYSTATION",
                                color = TMBillingBlueBright,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.sp
                            )

                            TvOutlinedTextField(
                                value = hdmiInputStr,
                                onValueChange = { hdmiInputStr = it },
                                label = "Target Port HDMI (cth: HDMI 1 atau ID Port)",
                                placeholder = "HDMI 1",
                                modifier = Modifier.fillMaxWidth()
                            )

                            // Quick HDMI Preset Pills
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf("HDMI 1", "HDMI 2", "HDMI 3", "HDMI 4").forEach { preset ->
                                    val isSelected = hdmiInputStr.equals(preset, ignoreCase = true)
                                    Surface(
                                        shape = RoundedCornerShape(8.dp),
                                        color = if (isSelected) EmeraldAccent.copy(alpha = 0.2f) else CardSurface,
                                        border = BorderStroke(
                                            1.dp,
                                            if (isSelected) EmeraldAccent else CardBorder
                                        ),
                                        modifier = Modifier
                                            .weight(1f)
                                            .clickable { hdmiInputStr = preset }
                                    ) {
                                        Box(
                                            modifier = Modifier.padding(vertical = 8.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(
                                                text = preset,
                                                color = if (isSelected) EmeraldAccent else TextPrimary,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.Bold
                                            )
                                        }
                                    }
                                }
                            }

                            // Tombol Scan Port HDMI Hardware TV on-demand
                            TvButton(
                                text = "🔄 Scan Port HDMI TV",
                                onClick = {
                                    val scanned = tvInputController.getAvailableInputs()
                                    availableTvInputs = scanned
                                    hdmiScanStatus = if (scanned.isEmpty()) {
                                        "0 port HDMI hardware terdeteksi (normal di Emulator — gunakan preset HDMI 1–4)"
                                    } else {
                                        "Ditemukan ${scanned.size} port HDMI di TV ini"
                                    }
                                },
                                isSecondary = true,
                                modifier = Modifier.fillMaxWidth()
                            )

                            if (hdmiScanStatus != null) {
                                Text(
                                    text = hdmiScanStatus ?: "",
                                    color = if (availableTvInputs.isNotEmpty()) NeonGreen else TextSecondary,
                                    fontSize = 11.sp
                                )
                            }

                            // Jika Android TV memiliki port HDMI hardware nyata yang terdeteksi
                            if (availableTvInputs.isNotEmpty()) {
                                Text(
                                    text = "Port Terdeteksi di TV ini:",
                                    color = TextSecondary,
                                    fontSize = 11.sp
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    availableTvInputs.take(3).forEach { inputInfo ->
                                        val label = tvInputController.getFriendlyLabel(inputInfo)
                                        TvButton(
                                            text = "📺 $label",
                                            onClick = { hdmiInputStr = inputInfo.id },
                                            isSecondary = (hdmiInputStr != inputInfo.id),
                                            modifier = Modifier.weight(1f)
                                        )
                                    }
                                }
                            }

                            TvOutlinedTextField(
                                value = emergencyPinInput,
                                onValueChange = { emergencyPinInput = it },
                                label = "PIN Kiosk & Emergency (Custom)",
                                placeholder = "8888",
                                modifier = Modifier.fillMaxWidth()
                            )
                        }

                        // SISI KANAN: Auto-Scan Server, Preset, Diagnostik & Aksi Darurat (Weight 0.95)
                        Column(
                            modifier = Modifier
                                .weight(0.95f)
                                .fillMaxHeight()
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(
                                text = "AUTO SCAN & PRESET SERVER",
                                color = TMBillingBlueBright,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.sp
                            )

                            // Tombol Auto Scan Subnet Lokal
                            TvButton(
                                text = if (isScanning) "🔍 Memindai Jaringan ($scanProgress%)..." else "🔍 Auto Scan IP Server (Port 7015)",
                                onClick = {
                                    if (!isScanning) {
                                        isScanning = true
                                        discoveredServers = emptyList()
                                        coroutineScope.launch {
                                            val found = ServerScanner.scanLocalSubnet { done, total ->
                                                scanProgress = if (total > 0) (done * 100 / total) else 0
                                            }
                                            discoveredServers = found
                                            isScanning = false
                                            if (found.isEmpty()) {
                                                Toast.makeText(this@AdminSettingsDialog, "Tidak ada server TMBilling ditemukan di port 7015", Toast.LENGTH_SHORT).show()
                                            } else {
                                                Toast.makeText(this@AdminSettingsDialog, "Ditemukan ${found.size} server TMBilling!", Toast.LENGTH_SHORT).show()
                                            }
                                        }
                                    }
                                },
                                isSecondary = false,
                                modifier = Modifier.fillMaxWidth()
                            )

                            // Tampilkan hasil Auto-Scan jika ditemukan
                            if (discoveredServers.isNotEmpty()) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    discoveredServers.forEach { srv ->
                                        val isChosen = serverUrl == srv.url
                                        TvButton(
                                            text = "✓ ${srv.ip}:${srv.port} (${srv.latencyMs}ms)",
                                            onClick = {
                                                serverUrl = srv.url
                                            },
                                            isSecondary = !isChosen,
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                    }
                                }
                            }

                            // Preset Cepat (Hanya Emulator)
                            TvButton(
                                text = "🏠 Preset Emulator (10.0.2.2:7015)",
                                onClick = {
                                    serverUrl = "http://10.0.2.2:7015"
                                    Toast.makeText(this@AdminSettingsDialog, "Preset Emulator dipilih (10.0.2.2:7015)", Toast.LENGTH_SHORT).show()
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
                                text = if (isTestingConnection) "⏳ Menguji Jaringan..." else "⚡ Uji Koneksi ke Server",
                                onClick = {
                                    if (!isTestingConnection) {
                                        isTestingConnection = true
                                        testResultText = "Menghubungi server $serverUrl..."
                                        coroutineScope.launch {
                                            val result = ApiClient.testConnection(
                                                testUrl = serverUrl,
                                                testStationId = prefs.stationId,
                                                testSecretKey = secretKey,
                                                testClientIp = prefs.clientIp,
                                                testMacAddress = prefs.macAddress
                                            )
                                            isTestingConnection = false
                                            if (result.isSuccess) {
                                                val resp = result.getOrNull()
                                                val serverPcKode = resp?.nomor
                                                testSuccess = true
                                                testResultText = "✅ Berhasil! Terhubung ke Server (Stasiun: ${serverPcKode ?: "PS-01"}, Status: ${resp?.status?.uppercase()})"
                                                if (!serverPcKode.isNullOrBlank()) {
                                                    currentStationDisplay = serverPcKode
                                                    prefs.stationCode = serverPcKode
                                                    prefs.stationName = serverPcKode
                                                }
                                            } else {
                                                testSuccess = false
                                                testResultText = "❌ Gagal: ${result.exceptionOrNull()?.localizedMessage}"
                                            }
                                        }
                                    }
                                },
                                isSecondary = false,
                                modifier = Modifier.fillMaxWidth()
                            )

                            if (testResultText != null) {
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = if (testSuccess) StatusOnlineBg else StatusOfflineBg,
                                    border = BorderStroke(
                                        1.dp,
                                        if (testSuccess) NeonGreen else ErrorRed
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        text = testResultText ?: "",
                                        color = if (testSuccess) NeonGreen else ErrorRed,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        lineHeight = 16.sp,
                                        modifier = Modifier.padding(10.dp)
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(2.dp))

                            Text(
                                text = "AKSI DARURAT & SISTEM KIOSK",
                                color = WarningAmber,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.sp
                            )

                            val isDefaultLauncher by isDefaultLauncherFlow.collectAsState()
                            val isAccessibilityEnabled by isAccessibilityEnabledFlow.collectAsState()
                            var isEmergencyUnlocked by remember { mutableStateOf(KioskAccessibilityService.emergencyUnlocked) }

                            TvButton(
                                text = if (isDefaultLauncher) "✅ Launcher Utama TV: Aktif" else "🏠 Jadikan Launcher Utama TV",
                                onClick = {
                                    requestSetDefaultLauncher()
                                },
                                isSecondary = !isDefaultLauncher,
                                modifier = Modifier.fillMaxWidth()
                            )

                            TvButton(
                                text = if (isAccessibilityEnabled) "✅ Blokir Tombol Home: Aktif" else "🛡 Aktifkan Blokir Tombol Home",
                                onClick = {
                                    openAccessibilitySettings()
                                },
                                isSecondary = !isAccessibilityEnabled,
                                modifier = Modifier.fillMaxWidth()
                            )

                            TvButton(
                                text = if (isEmergencyUnlocked) "🔓 Kunci Remote Dibuka (Klik utk Mengunci)" else "🔒 Buka Kunci Remote Sementara",
                                onClick = {
                                    KioskAccessibilityService.emergencyUnlocked = !KioskAccessibilityService.emergencyUnlocked
                                    isEmergencyUnlocked = KioskAccessibilityService.emergencyUnlocked
                                    Toast.makeText(
                                        this@AdminSettingsDialog,
                                        if (isEmergencyUnlocked) "Remote dibuka sementara (Menu/Setting/Home diizinkan)" else "Kunci remote diaktifkan kembali!",
                                        Toast.LENGTH_SHORT
                                    ).show()
                                },
                                isSecondary = !isEmergencyUnlocked,
                                modifier = Modifier.fillMaxWidth()
                            )

                            TvButton(
                                text = "⚙ Buka Pengaturan Android TV",
                                onClick = {
                                    try {
                                        KioskAccessibilityService.allowTemporarySystemPackage = true
                                        startActivity(Intent(android.provider.Settings.ACTION_SETTINGS))
                                    } catch (e: Exception) {
                                        Toast.makeText(this@AdminSettingsDialog, "Gagal membuka pengaturan: ${e.message}", Toast.LENGTH_SHORT).show()
                                    }
                                },
                                isSecondary = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }

                    Divider(color = CardBorder, thickness = 1.dp)

                    // --- 3. BOTTOM ACTION BAR ---
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(CardSurface)
                            .padding(horizontal = 20.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "TMBilling Android TV Kiosk • DualSense Ready",
                            color = TextMuted,
                            fontSize = 12.sp
                        )

                        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                            TvButton(
                                text = "Batal",
                                onClick = onDismiss,
                                isSecondary = true
                            )

                            TvButton(
                                text = "💾 Simpan & Terapkan",
                                onClick = {
                                    prefs.serverUrl = serverUrl
                                    prefs.secretKey = secretKey
                                    prefs.defaultHdmiInput = hdmiInputStr
                                    val finalPin = emergencyPinInput.ifBlank { "8888" }
                                    prefs.adminPin = finalPin
                                    prefs.emergencyPin = finalPin
                                    prefs.isConfigured = true

                                    ApiClient.resetClient(prefs)
                                    BillingPollingService.clearWarnetConfigCache()
                                    BillingPollingService.start(this@AdminSettingsDialog)
                                    Toast.makeText(this@AdminSettingsDialog, "Pengaturan berhasil disimpan!", Toast.LENGTH_SHORT).show()
                                    onDismiss()
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}
