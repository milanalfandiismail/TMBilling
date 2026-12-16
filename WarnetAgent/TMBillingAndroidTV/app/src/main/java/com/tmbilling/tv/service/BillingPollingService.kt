package com.tmbilling.tv.service

import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import com.tmbilling.tv.data.model.StationStatusResponse
import com.tmbilling.tv.data.model.WarnetConfigResponse
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class BillingPollingService : Service() {

    private val serviceJob = SupervisorJob()
    internal val serviceScope = CoroutineScope(Dispatchers.IO + serviceJob)

    internal var previousStatus: String = "kosong"
    internal var warned5Min = false
    internal var warned1Min = false

    override fun onCreate() {
        super.onCreate()
        startForegroundNotification()
        startPollingLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        super.onDestroy()
        serviceJob.cancel()
    }

    companion object {
        internal const val TAG = "BillingPollingService"

        fun start(context: Context) {
            val intent = Intent(context, BillingPollingService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun setHdmiActive(active: Boolean) {
            _isHdmiActiveFlow.value = active
        }

        fun clearWarnetConfigCache() {
            _warnetConfigFlow.value = null
        }

        internal fun normalizeQrisUrl(serverUrl: String, qrisUrl: String?, qrisPath: String?): String? {
            val baseUrl = serverUrl.trimEnd('/')
            return when {
                !qrisPath.isNullOrBlank() -> {
                    val cleanPath = if (qrisPath.startsWith("/")) qrisPath else "/$qrisPath"
                    "$baseUrl$cleanPath"
                }
                !qrisUrl.isNullOrBlank() &&
                    (qrisUrl.contains("127.0.0.1") || qrisUrl.contains("localhost")) -> {
                    qrisUrl.replace(Regex("^https?://[^/]+"), baseUrl)
                }
                else -> qrisUrl
            }
        }

        internal val _stationStateFlow = MutableStateFlow<StationStatusResponse?>(null)
        val stationStateFlow: StateFlow<StationStatusResponse?> = _stationStateFlow.asStateFlow()

        internal val _isHdmiActiveFlow = MutableStateFlow(false)
        val isHdmiActiveFlow: StateFlow<Boolean> = _isHdmiActiveFlow.asStateFlow()

        internal val _isServerConnectedFlow = MutableStateFlow(false)
        val isServerConnectedFlow: StateFlow<Boolean> = _isServerConnectedFlow.asStateFlow()

        internal val _lastErrorFlow = MutableStateFlow<String?>(null)
        val lastErrorFlow: StateFlow<String?> = _lastErrorFlow.asStateFlow()

        internal val _warnetConfigFlow = MutableStateFlow<WarnetConfigResponse?>(null)
        val warnetConfigFlow: StateFlow<WarnetConfigResponse?> = _warnetConfigFlow.asStateFlow()
    }
}
