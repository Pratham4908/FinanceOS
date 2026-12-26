package com.personal.financeos

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.speech.SpeechRecognizer
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

class FinanceVoiceForegroundService : Service() {
  private var continuousDetector: ContinuousVoiceDetector? = null
  private var currentLocale = "en-IN"
  private var isPausedState = false
  @Volatile private var consecutivePipeErrors = 0

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel(this)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // If Android restarts a START_STICKY process after an explicit Stop, never revive mic unwantedly.
    if (intent == null && !wasExplicitlyRunning(this)) {
      stopSelf()
      return START_NOT_STICKY
    }

    val action = intent?.action ?: ACTION_START
    val requestedLocale = intent?.getStringExtra(EXTRA_LOCALE)
    if (!requestedLocale.isNullOrBlank()) {
      currentLocale = requestedLocale
    }

    when (action) {
      ACTION_STOP -> {
        setShouldRunInBackground(this, false)
        stopEverything()
        return START_NOT_STICKY
      }
      ACTION_PAUSE -> {
        setShouldRunInBackground(this, true)
        isPausedState = true
        stopContinuousDetector()
        updateState(this, running = true, paused = true, error = null)
        ensureForegroundNotification()
        return START_STICKY
      }
      ACTION_RESUME, ACTION_START -> {
        if (!PipeSpeechTranscriber.canUsePipe()) {
          setShouldRunInBackground(this, false)
          updateState(
            this,
            running = false,
            paused = false,
            error = "Background continuous VAD requires Android 13 or newer. Use Foreground Voice Entry on this device."
          )
          failForegroundGracefully()
          return START_NOT_STICKY
        }
        if (!hasAudioPermission()) {
          setShouldRunInBackground(this, false)
          updateState(this, running = false, paused = false, error = "Microphone permission not granted.")
          failForegroundGracefully()
          return START_NOT_STICKY
        }
        isPausedState = false
        consecutivePipeErrors = 0
        if (action == ACTION_START) {
          resetSpeechCount(this)
        }
        updateState(this, running = true, paused = false, error = null)
        if (!ensureForegroundNotification()) {
          setShouldRunInBackground(this, false)
          updateState(this, running = false, paused = false, error = "Foreground microphone service blocked by Android OS restriction; open app to start.")
          stopSelf()
          return START_NOT_STICKY
        }
        setShouldRunInBackground(this, true)
        startContinuousDetector()
        return START_STICKY
      }
    }
    return START_NOT_STICKY
  }

  private fun failForegroundGracefully() {
    try {
      ensureForegroundNotification()
      ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    } catch (_: Exception) {
    }
    stopSelf()
  }

  private fun hasAudioPermission(): Boolean =
    ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) ==
      PackageManager.PERMISSION_GRANTED

  private fun ensureForegroundNotification(): Boolean {
    return try {
      val notification = buildOngoingNotification()
      val serviceType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
      } else {
        0
      }
      ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, serviceType)
      true
    } catch (_: Exception) {
      false
    }
  }

  private fun buildOngoingNotification(): Notification {
    val openIntent = Intent(
      Intent.ACTION_VIEW,
      Uri.parse("financeos://voice-background"),
      this,
      MainActivity::class.java
    ).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val openPending = PendingIntent.getActivity(
      this,
      100,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val toggleAction = if (isPausedState) ACTION_RESUME else ACTION_PAUSE
    val toggleLabel = if (isPausedState) "Resume" else "Pause"
    val togglePending = PendingIntent.getService(
      this,
      101,
      Intent(this, FinanceVoiceForegroundService::class.java).apply { action = toggleAction },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val stopPending = PendingIntent.getService(
      this,
      102,
      Intent(this, FinanceVoiceForegroundService::class.java).apply { action = ACTION_STOP },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val pendingCount = readPendingUtterances(this).length()
    val statusTitle = if (isPausedState) {
      "FinanceOS Voice Mode Paused"
    } else {
      "Continuous Mic Active · Silent VAD"
    }
    val statusBody = if (isPausedState) {
      "Microphone is off. Tap Resume or Stop anytime."
    } else if (pendingCount > 0) {
      "$pendingCount spoken transaction${if (pendingCount == 1) "" else "s"} captured · Zero raw audio saved."
    } else {
      "Continuously listening ($currentLocale) with zero beep loops."
    }

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle(statusTitle)
      .setContentText(statusBody)
      .setSmallIcon(R.drawable.ic_stat_financeos_mic)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setContentIntent(openPending)
      .addAction(0, toggleLabel, togglePending)
      .addAction(0, "Stop", stopPending)
      .build()
  }

  private fun startContinuousDetector() {
    if (isPausedState) return
    if (continuousDetector?.isRunning() == true) return
    stopContinuousDetector()

    PipeSpeechTranscriber.checkPipeLocaleSupport(this, currentLocale) { resolvedLocale, fatalError ->
      if (isPausedState) return@checkPipeLocaleSupport
      if (resolvedLocale == null) {
        isPausedState = true
        stopContinuousDetector()
        updateState(
          this,
          running = true,
          paused = true,
          error = fatalError ?: "Offline speech pack missing. Tap 'Install Speech Pack' or use Tap-to-Speak."
        )
        ensureForegroundNotification()
        return@checkPipeLocaleSupport
      }

      val activeLocale = resolvedLocale
      val detector = ContinuousVoiceDetector(
        context = this,
        onSpeechSegment = { pcmBytes ->
          incrementSpeechCount(this)
          PipeSpeechTranscriber.transcribePcmSegment(
            context = this,
            locale = activeLocale,
            pcmBytes = pcmBytes,
            onResult = { text, _ ->
              consecutivePipeErrors = 0
              appendPendingUtterance(this, text, activeLocale)
              if (!isPausedState) {
                ensureForegroundNotification()
              }
            },
            onNoMatch = {
              consecutivePipeErrors = 0
            },
            onUnsupportedOrError = { errorCode, msg ->
              consecutivePipeErrors += 1
              val isFatalPackError =
                errorCode == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ||
                  errorCode == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED
              if (isFatalPackError || consecutivePipeErrors >= 3) {
                isPausedState = true
                stopContinuousDetector()
                updateState(this, running = true, paused = true, error = msg)
                ensureForegroundNotification()
              } else {
                updateState(this, running = true, paused = isPausedState, error = msg)
              }
            }
          )
        },
        onError = { errMsg ->
          updateState(this, running = false, paused = false, error = errMsg)
          stopEverything()
        }
      )

      if (detector.start()) {
        continuousDetector = detector
      } else {
        stopEverything()
      }
    }
  }

  private fun stopContinuousDetector() {
    continuousDetector?.stop()
    continuousDetector = null
  }

  private fun stopEverything() {
    isPausedState = false
    consecutivePipeErrors = 0
    stopContinuousDetector()
    resetSpeechCount(this)
    updateStateSync(this, running = false, paused = false, error = null)
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    // Keep foreground mic service running when user explicitly enabled Background Voice Mode
    if (!wasExplicitlyRunning(this)) {
      stopSelf()
    }
    super.onTaskRemoved(rootIntent)
  }

  override fun onDestroy() {
    stopContinuousDetector()
    updateStateSync(this, running = false, paused = false, error = null)
    super.onDestroy()
  }

  companion object {
    const val CHANNEL_ID = "financeos_voice_capture_v2"
    private const val LEGACY_CHANNEL_ID = "financeos_voice_capture"
    const val NOTIFICATION_ID = 4108
    const val REMINDER_NOTIFICATION_ID = 4109
    const val ACTION_START = "com.personal.financeos.VOICE_START"
    const val ACTION_PAUSE = "com.personal.financeos.VOICE_PAUSE"
    const val ACTION_RESUME = "com.personal.financeos.VOICE_RESUME"
    const val ACTION_STOP = "com.personal.financeos.VOICE_STOP"
    const val EXTRA_LOCALE = "locale"

    private const val PREFS = "financeos_voice_background_v1"
    private const val KEY_RUNNING = "is_running"
    private const val KEY_SHOULD_RUN = "should_run_in_background"
    private const val KEY_PAUSED = "is_paused"
    private const val KEY_STARTED_AT = "started_at"
    private const val KEY_SPEECH_EVENTS = "speech_events_count"
    private const val KEY_ERROR = "last_error"
    private const val KEY_PENDING_JSON = "pending_utterances_json"

    fun createNotificationChannel(context: Context) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        try {
          mgr.deleteNotificationChannel(LEGACY_CHANNEL_ID)
        } catch (_: Exception) {
        }
        if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
          val channel = NotificationChannel(
            CHANNEL_ID,
            "Voice Expense Capture",
            NotificationManager.IMPORTANCE_LOW
          ).apply {
            description = "Persistent indicator whenever FinanceOS continuous microphone mode is active."
            setSound(null, null)
            enableVibration(false)
          }
          mgr.createNotificationChannel(channel)
        }
      }
    }

    private fun setShouldRunInBackground(context: Context, shouldRun: Boolean) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putBoolean(KEY_SHOULD_RUN, shouldRun)
        .commit()
    }

    private fun wasExplicitlyRunning(context: Context): Boolean =
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_SHOULD_RUN, false)

    private fun updateStateSync(context: Context, running: Boolean, paused: Boolean, error: String?) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val prevRunning = prefs.getBoolean(KEY_RUNNING, false)
      val startedAt = if (running && !prevRunning) {
        System.currentTimeMillis()
      } else if (!running) {
        0L
      } else {
        prefs.getLong(KEY_STARTED_AT, System.currentTimeMillis())
      }
      prefs.edit()
        .putBoolean(KEY_RUNNING, running)
        .putBoolean(KEY_PAUSED, paused)
        .putLong(KEY_STARTED_AT, startedAt)
        .putString(KEY_ERROR, error)
        .commit()
    }

    fun updateState(context: Context, running: Boolean, paused: Boolean, error: String?) {
      updateStateSync(context, running, paused, error)
    }

    private fun resetSpeechCount(context: Context) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putInt(KEY_SPEECH_EVENTS, 0)
        .apply()
    }

    private fun incrementSpeechCount(context: Context) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val next = prefs.getInt(KEY_SPEECH_EVENTS, 0) + 1
      prefs.edit().putInt(KEY_SPEECH_EVENTS, next).apply()
    }

    fun getStatus(context: Context): JSONObject {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val pendingCount = readPendingUtterances(context).length()
      return JSONObject()
        .put("isRunning", prefs.getBoolean(KEY_RUNNING, false))
        .put("isPaused", prefs.getBoolean(KEY_PAUSED, false))
        .put("startedAt", prefs.getLong(KEY_STARTED_AT, 0L))
        .put("speechEventsDetected", prefs.getInt(KEY_SPEECH_EVENTS, 0))
        .put("modeLabel", "Continuous Mic (Silent VAD Stream)")
        .put("lastError", prefs.getString(KEY_ERROR, null))
        .put("pendingCount", pendingCount)
    }

    @Synchronized
    fun appendPendingUtterance(context: Context, text: String, locale: String) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val current = readPendingUtterances(context)
      val now = System.currentTimeMillis()
      current.put(
        JSONObject()
          .put("id", "bg-${java.util.UUID.randomUUID()}")
          .put("text", text)
          .put("locale", locale)
          .put("capturedAt", now)
      )
      val limited = JSONArray()
      val start = (current.length() - 50).coerceAtLeast(0)
      for (i in start until current.length()) {
        limited.put(current.getJSONObject(i))
      }
      prefs.edit().putString(KEY_PENDING_JSON, limited.toString()).apply()
    }

    @Synchronized
    fun readPendingUtterances(context: Context): JSONArray {
      val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getString(KEY_PENDING_JSON, "[]")
        .orEmpty()
      return try {
        JSONArray(raw)
      } catch (_: Exception) {
        JSONArray()
      }
    }

    @Synchronized
    fun removePendingUtterance(context: Context, id: String) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val current = readPendingUtterances(context)
      val next = JSONArray()
      for (i in 0 until current.length()) {
        val obj = current.optJSONObject(i) ?: continue
        if (obj.optString("id") != id) {
          next.put(obj)
        }
      }
      prefs.edit().putString(KEY_PENDING_JSON, next.toString()).apply()
    }

    @Synchronized
    fun clearPendingUtterances(context: Context) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_PENDING_JSON, "[]")
        .apply()
    }
  }
}
