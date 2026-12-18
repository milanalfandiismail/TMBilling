package com.tmbilling.tv.service

import android.util.Log
import com.tmbilling.tv.App
import com.tmbilling.tv.data.model.*
import com.tmbilling.tv.data.network.ApiClient
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

internal fun BillingPollingService.startPollingLoop() {
    val service = this
    serviceScope.launch {
        val app = App.instance
        while (isActive) {
            try {
                val clientReq = ClientStatusRequest(
                    ipAddress = app.preferences.clientIp,
                    macAddress = app.preferences.macAddress,
                    role = "client"
                )

                val clientResponse = try {
                    ApiClient.apiService.getClientStatus(clientReq)
                } catch (e: Exception) {
                    null
                }

                if (clientResponse != null && clientResponse.isSuccessful && clientResponse.body() != null) {
                    val body = clientResponse.body()!!
                    val isSessionActive = body.status == "aktif" || body.status == "terpakai"
                    val stationCodeFromServer = body.pcKode?.trim()?.ifEmpty { null } ?: app.preferences.stationCode
                    if (!body.pcKode.isNullOrBlank() && app.preferences.stationCode != body.pcKode) {
                        app.preferences.stationCode = body.pcKode
                        app.preferences.stationName = body.pcKode
                    }

                    val sesiInfo = if (isSessionActive) {
                        ActiveSessionInfo(
                            id = 1,
                            idKomputer = app.preferences.stationId,
                            idMember = null,
                            username = body.nama ?: "Player PS",
                            tipeSesi = "paket",
                            waktuMulai = body.mulai ?: "",
                            waktuSelesai = null,
                            totalDetik = null,
                            sisaDetik = body.sisaDetik ?: ((body.sisaWaktu ?: 0L) * 60L),
                            tarifPerJam = null,
                            totalBiaya = null
                        )
                    } else null

                    val stationStatus = StationStatusResponse(
                        id = app.preferences.stationId,
                        nomor = stationCodeFromServer,
                        nama = stationCodeFromServer,
                        status = if (isSessionActive) "terpakai" else "kosong",
                        tipe = "Console",
                        ipAddress = app.preferences.clientIp,
                        sesiAktif = sesiInfo,
                        serverTime = System.currentTimeMillis() / 1000
                    )

                    BillingPollingService._stationStateFlow.value = stationStatus
                    BillingPollingService._isServerConnectedFlow.value = true
                    BillingPollingService._lastErrorFlow.value = null
                    service.handleStateTransition(stationStatus)

                    // Ambil info warnet & QRIS jika belum dimuat
                    if (BillingPollingService._warnetConfigFlow.value == null) {
                        try {
                            val warnetRes = ApiClient.apiService.getWarnetConfig()
                            if (warnetRes.isSuccessful && warnetRes.body() != null) {
                                val raw = warnetRes.body()!!
                                val normalizedQrisUrl = BillingPollingService.normalizeQrisUrl(
                                    serverUrl = app.preferences.serverUrl,
                                    qrisUrl = raw.qrisUrl,
                                    qrisPath = raw.qrisPath
                                )
                                BillingPollingService._warnetConfigFlow.value = raw.copy(qrisUrl = normalizedQrisUrl)
                            }
                        } catch (we: Exception) {
                            Log.w(BillingPollingService.TAG, "Gagal mengambil konfigurasi warnet/qris: ${we.message}")
                        }
                    }
                } else {
                    // Fallback ke getStationStatus jika server lama
                    val stationId = app.preferences.stationId
                    val legacyResponse = ApiClient.apiService.getStationStatus(stationId)
                    if (legacyResponse.isSuccessful && legacyResponse.body() != null) {
                        val body = legacyResponse.body()!!
                        BillingPollingService._stationStateFlow.value = body
                        BillingPollingService._isServerConnectedFlow.value = true
                        BillingPollingService._lastErrorFlow.value = null
                        service.handleStateTransition(body)
                    } else {
                        BillingPollingService._isServerConnectedFlow.value = false
                        BillingPollingService._lastErrorFlow.value = "HTTP ${legacyResponse.code()}: ${legacyResponse.message()}"
                    }
                }
            } catch (e: Exception) {
                Log.e(BillingPollingService.TAG, "Gagal polling status workstation: ${e.message}")
                BillingPollingService._isServerConnectedFlow.value = false
                BillingPollingService._lastErrorFlow.value = e.message ?: "Koneksi terputus"
            }

            val intervalMs = (app.preferences.pollIntervalSeconds.coerceAtLeast(1)) * 1000L
            delay(intervalMs)
        }
    }
}
