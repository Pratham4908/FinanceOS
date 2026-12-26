package com.personal.financeos

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.content.ContextCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.ViewManager

class FinanceVoiceModule(
  private val reactCtx: ReactApplicationContext
) : ReactContextBaseJavaModule(reactCtx), LifecycleEventListener {

  private val mainHandler = Handler(Looper.getMainLooper())
  private val continuousRestartRunnable = Runnable {
    if (isContinuous && !isPaused && hasAudioPermission()) {
      startRecognizerInternal()
    }
  }
  private var speechRecognizer: SpeechRecognizer? = null
  private var continuousDetector: ContinuousVoiceDetector? = null
  private var isListening = false
  private var isContinuous = false
  private var isPaused = false
  private var currentLocale = "en-IN"
  private var preferOffline = false
  private var hasRetriedOnline = false
  private var pipeUnsupported = false
  private var pausedBackgroundForForeground = false

  private fun resumePausedBackgroundIfNeeded() {
    if (!pausedBackgroundForForeground) return
    pausedBackgroundForForeground = false
    try {
      reactCtx.startService(
        Intent(reactCtx, FinanceVoiceForegroundService::class.java).apply {
          action = FinanceVoiceForegroundService.ACTION_RESUME
        }
      )
    } catch (_: Exception) {
    }
  }

  init {
    reactCtx.addLifecycleEventListener(this)
  }

  override fun getName(): String = "FinanceVoice"

  private fun emit(event: String, params: com.facebook.react.bridge.WritableMap) {
    if (!reactCtx.hasActiveReactInstance()) return
    reactCtx
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(event, params)
  }

  private fun emitState(state: String) {
    val map = Arguments.createMap().apply {
      putString("state", state)
      putBoolean("continuous", isContinuous)
      putBoolean("paused", isPaused)
      putString("locale", currentLocale)
    }
    emit("FinanceVoice:onState", map)
  }

  private fun emitError(code: String, message: String) {
    val map = Arguments.createMap().apply {
      putString("code", code)
      putString("message", message)
    }
    emit("FinanceVoice:onError", map)
  }

  private fun hasAudioPermission(): Boolean =
    ContextCompat.checkSelfPermission(reactCtx, Manifest.permission.RECORD_AUDIO) ==
      PackageManager.PERMISSION_GRANTED

  @ReactMethod
  fun isAvailable(promise: Promise) {
    mainHandler.post {
      try {
        val available = SpeechRecognizer.isRecognitionAvailable(reactCtx)
        val map = Arguments.createMap().apply {
          putBoolean("speechRecognizer", available)
          putBoolean("hasMicPermission", hasAudioPermission())
          putBoolean("onDeviceSupported", android.os.Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(reactCtx))
        }
        promise.resolve(map)
      } catch (e: Exception) {
        promise.reject("VOICE_AVAILABILITY_ERROR", e)
      }
    }
  }

  @ReactMethod
  fun startListening(locale: String?, continuous: Boolean, preferOfflineInput: Boolean, promise: Promise) {
    mainHandler.post {
      if (!hasAudioPermission()) {
        emitState("error")
        emitError("PERMISSION_DENIED", "Microphone permission is required for voice entry.")
        promise.reject("PERMISSION_DENIED", "Microphone permission not granted.")
        return@post
      }

      if (!SpeechRecognizer.isRecognitionAvailable(reactCtx)) {
        emitState("error")
        emitError("RECOGNIZER_UNAVAILABLE", "Android Speech Recognition service is unavailable on this device.")
        promise.reject("RECOGNIZER_UNAVAILABLE", "Speech recognition unavailable.")
        return@post
      }

      currentLocale = if (!locale.isNullOrBlank()) locale else "en-IN"
      isContinuous = continuous
      isPaused = false
      preferOffline = preferOfflineInput
      hasRetriedOnline = false
      pipeUnsupported = false

      // Avoid hardware microphone contention if the background continuous VAD service is active.
      val bgStatus = FinanceVoiceForegroundService.getStatus(reactCtx)
      if (bgStatus.optBoolean("isRunning", false) && !bgStatus.optBoolean("isPaused", false)) {
        try {
          reactCtx.startService(
            Intent(reactCtx, FinanceVoiceForegroundService::class.java).apply {
              action = FinanceVoiceForegroundService.ACTION_PAUSE
            }
          )
          pausedBackgroundForForeground = true
        } catch (_: Exception) {
        }
      }

      startRecognizerInternal()
      promise.resolve(true)
    }
  }

  private fun startRecognizerInternal() {
    if (isPaused) return
    destroyRecognizerOnly()

    // In Continuous Open-App mode on Android 13+, hold one continuous AudioRecord VAD stream
    // so SpeechRecognizer never cycles or beeps repeatedly during silence.
    if (isContinuous && !pipeUnsupported && PipeSpeechTranscriber.canUsePipe()) {
      startContinuousVadInApp()
      return
    }

    startStandardRecognizerInternal()
  }

  private fun startStandardRecognizerInternal() {
    if (isPaused) return
    destroyRecognizerOnly()

    val recognizer = SpeechRecognizer.createSpeechRecognizer(reactCtx)
    speechRecognizer = recognizer
    recognizer.setRecognitionListener(object : RecognitionListener {
      override fun onReadyForSpeech(params: Bundle?) {
        isListening = true
        emitState("listening")
      }

      override fun onBeginningOfSpeech() {}

      override fun onRmsChanged(rmsdB: Float) {
        val map = Arguments.createMap().apply {
          putDouble("rmsDb", rmsdB.toDouble())
        }
        emit("FinanceVoice:onRms", map)
      }

      override fun onBufferReceived(buffer: ByteArray?) {
        // Zero raw audio bytes are stored or forwarded.
      }

      override fun onEndOfSpeech() {
        isListening = false
        emitState("processing")
      }

      override fun onError(error: Int) {
        isListening = false
        val isOfflineOrLanguageError =
          error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED ||
            error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ||
            error == SpeechRecognizer.ERROR_CLIENT
        if (!hasRetriedOnline && isOfflineOrLanguageError && !isPaused) {
          hasRetriedOnline = true
          preferOffline = false
          destroyRecognizerOnly()
          mainHandler.post {
            if (!isPaused) startStandardRecognizerInternal()
          }
          return
        }

        val (code, readable) = when (error) {
          SpeechRecognizer.ERROR_AUDIO -> "AUDIO_ERROR" to "Audio recording failed."
          SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "PERMISSION_DENIED" to "Microphone permission revoked."
          SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "NETWORK_ERROR" to "Speech recognition network timeout."
          SpeechRecognizer.ERROR_NO_MATCH -> "NO_MATCH" to "Did not catch speech clearly."
          SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "SPEECH_TIMEOUT" to "No speech heard."
          SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "RECOGNIZER_BUSY" to "Voice engine is busy. Tap the mic to try again."
          SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED,
          SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ->
            "LANGUAGE_UNAVAILABLE" to "Speech pack for this language is unavailable. Check Wi-Fi/mobile data or Google Speech settings."
          SpeechRecognizer.ERROR_CLIENT -> "CLIENT_ERROR" to "Speech session reset. Tap the mic to speak."
          else -> "RECOGNIZER_ERROR_$error" to "Speech recognizer error ($error)."
        }

        if (isContinuous && !isPaused &&
          (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT)
        ) {
          // Pace restarts gently to avoid rapid beep loops on devices without pipe transcription.
          scheduleContinuousRestart(2500L)
          return
        }

        emitError(code, readable)
        if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
          isContinuous = false
        }
        emitState("idle")
        resumePausedBackgroundIfNeeded()
      }

      override fun onResults(results: Bundle?) {
        isListening = false
        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
        val scores = results?.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
        val topText = matches.firstOrNull().orEmpty().trim()
        val confidence = scores?.firstOrNull()?.toDouble() ?: if (topText.isNotBlank()) 0.85 else 0.0

        if (topText.isNotBlank()) {
          val map = Arguments.createMap().apply {
            putString("text", topText)
            putDouble("confidence", confidence)
            putBoolean("isFinal", true)
            putString("locale", currentLocale)
          }
          emit("FinanceVoice:onResult", map)
        }

        if (isContinuous && !isPaused) {
          scheduleContinuousRestart(350L)
        } else {
          emitState("idle")
          resumePausedBackgroundIfNeeded()
        }
      }

      override fun onPartialResults(partialResults: Bundle?) {
        val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
        val partial = matches.firstOrNull().orEmpty().trim()
        if (partial.isNotBlank()) {
          val map = Arguments.createMap().apply {
            putString("text", partial)
          }
          emit("FinanceVoice:onPartial", map)
        }
      }

      override fun onEvent(eventType: Int, params: Bundle?) {}
    })

    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE, currentLocale)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, currentLocale)
      putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
      putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
      val allowOfflineExtra =
        preferOffline &&
          !hasRetriedOnline &&
          android.os.Build.VERSION.SDK_INT >= 31 &&
          SpeechRecognizer.isOnDeviceRecognitionAvailable(reactCtx)
      if (allowOfflineExtra) {
        putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
      }
    }

    try {
      recognizer.startListening(intent)
    } catch (e: Exception) {
      isListening = false
      destroyRecognizerOnly()
      emitError("START_FAILED", e.message ?: "Could not start voice recognition.")
      emitState("idle")
      resumePausedBackgroundIfNeeded()
    }
  }

  private fun scheduleContinuousRestart(delayMs: Long) {
    mainHandler.removeCallbacks(continuousRestartRunnable)
    mainHandler.postDelayed(continuousRestartRunnable, delayMs)
  }

  @ReactMethod
  fun pauseListening(promise: Promise) {
    mainHandler.post {
      isPaused = true
      isListening = false
      destroyRecognizerOnly()
      emitState("paused")
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun resumeListening(promise: Promise) {
    mainHandler.post {
      if (!isContinuous) {
        promise.resolve(false)
        return@post
      }
      if (!hasAudioPermission()) {
        emitError("PERMISSION_DENIED", "Microphone permission was revoked.")
        isContinuous = false
        emitState("idle")
        promise.resolve(false)
        return@post
      }
      isPaused = false
      startRecognizerInternal()
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun stopListening(promise: Promise) {
    mainHandler.post {
      isContinuous = false
      isPaused = false
      isListening = false
      mainHandler.removeCallbacks(continuousRestartRunnable)
      destroyRecognizerOnly()
      emitState("idle")
      resumePausedBackgroundIfNeeded()
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun startBackgroundService(locale: String?, promise: Promise) {
    try {
      if (!PipeSpeechTranscriber.canUsePipe()) {
        promise.reject(
          "BACKGROUND_VOICE_REQUIRES_API_33",
          "Background Continuous Voice Service requires Android 13 or newer. Use Foreground Voice Entry on this device."
        )
        return
      }
      if (!hasAudioPermission()) {
        promise.reject("PERMISSION_DENIED", "Microphone permission is required.")
        return
      }
      val svcIntent = Intent(reactCtx, FinanceVoiceForegroundService::class.java).apply {
        action = FinanceVoiceForegroundService.ACTION_START
        putExtra(FinanceVoiceForegroundService.EXTRA_LOCALE, locale ?: "en-IN")
      }
      androidx.core.content.ContextCompat.startForegroundService(reactCtx, svcIntent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("BG_SERVICE_START_FAILED", e)
    }
  }

  @ReactMethod
  fun pauseBackgroundService(promise: Promise) {
    try {
      val svcIntent = Intent(reactCtx, FinanceVoiceForegroundService::class.java).apply {
        action = FinanceVoiceForegroundService.ACTION_PAUSE
      }
      reactCtx.startService(svcIntent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("BG_SERVICE_PAUSE_FAILED", e)
    }
  }

  @ReactMethod
  fun resumeBackgroundService(promise: Promise) {
    try {
      val svcIntent = Intent(reactCtx, FinanceVoiceForegroundService::class.java).apply {
        action = FinanceVoiceForegroundService.ACTION_RESUME
      }
      androidx.core.content.ContextCompat.startForegroundService(reactCtx, svcIntent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("BG_SERVICE_RESUME_FAILED", e)
    }
  }

  @ReactMethod
  fun stopBackgroundService(promise: Promise) {
    try {
      val svcIntent = Intent(reactCtx, FinanceVoiceForegroundService::class.java).apply {
        action = FinanceVoiceForegroundService.ACTION_STOP
      }
      reactCtx.startService(svcIntent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("BG_SERVICE_STOP_FAILED", e)
    }
  }

  @ReactMethod
  fun getBackgroundServiceStatus(promise: Promise) {
    try {
      val status = FinanceVoiceForegroundService.getStatus(reactCtx)
      val map = Arguments.createMap().apply {
        putBoolean("isRunning", status.optBoolean("isRunning", false))
        putBoolean("isPaused", status.optBoolean("isPaused", false))
        putDouble("startedAt", status.optLong("startedAt", 0L).toDouble())
        putInt("speechEventsDetected", status.optInt("speechEventsDetected", 0))
        putString("modeLabel", status.optString("modeLabel", "Continuous Mic (Silent VAD Stream)"))
        putString("lastError", if (status.isNull("lastError")) null else status.optString("lastError"))
        putInt("pendingCount", status.optInt("pendingCount", 0))
      }
      promise.resolve(map)
    } catch (e: Exception) {
      promise.reject("BG_STATUS_FAILED", e)
    }
  }

  @ReactMethod
  fun setVoiceSchedules(schedulesJson: String, promise: Promise) {
    try {
      FinanceVoiceScheduleReceiver.saveSchedules(reactCtx, schedulesJson)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("VOICE_SCHEDULES_SAVE_FAILED", e)
    }
  }

  @ReactMethod
  fun getPendingVoiceUtterances(promise: Promise) {
    try {
      val arr = FinanceVoiceForegroundService.readPendingUtterances(reactCtx)
      val out = Arguments.createArray()
      for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i) ?: continue
        out.pushMap(Arguments.createMap().apply {
          putString("id", obj.optString("id"))
          putString("text", obj.optString("text"))
          putString("locale", obj.optString("locale"))
          putDouble("capturedAt", obj.optLong("capturedAt").toDouble())
        })
      }
      promise.resolve(out)
    } catch (e: Exception) {
      promise.reject("PENDING_VOICE_READ_FAILED", e)
    }
  }

  @ReactMethod
  fun removePendingVoiceUtterance(id: String, promise: Promise) {
    try {
      FinanceVoiceForegroundService.removePendingUtterance(reactCtx, id)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("PENDING_VOICE_REMOVE_FAILED", e)
    }
  }

  @ReactMethod
  fun clearPendingVoiceUtterances(promise: Promise) {
    try {
      FinanceVoiceForegroundService.clearPendingUtterances(reactCtx)
      promise.resolve(true)
    } catch (e: Throwable) {
      promise.reject("PENDING_VOICE_CLEAR_FAILED", e)
    }
  }

  @ReactMethod
  fun triggerOfflineVoicePackDownload(locale: String?, promise: Promise) {
    try {
      val resolvedLocale = if (!locale.isNullOrBlank()) locale else currentLocale
      val triggered = PipeSpeechTranscriber.triggerOfflinePackDownload(reactCtx, resolvedLocale)
      if (!triggered) {
        try {
          val settingsIntent = Intent("com.android.settings.VOICE_INPUT_SETTINGS").apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          reactCtx.startActivity(settingsIntent)
        } catch (_: Exception) {
          val fallbackSettings = Intent(android.provider.Settings.ACTION_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          reactCtx.startActivity(fallbackSettings)
        }
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("VOICE_PACK_SETUP_FAILED", e)
    }
  }

  @ReactMethod
  fun getVoiceScheduleLogs(promise: Promise) {
    try {
      val arr = FinanceVoiceScheduleReceiver.getScheduleLogs(reactCtx)
      val out = Arguments.createArray()
      for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i) ?: continue
        out.pushMap(Arguments.createMap().apply {
          putString("id", obj.optString("id"))
          putString("scheduleId", obj.optString("scheduleId"))
          putString("label", obj.optString("label"))
          putString("event", obj.optString("event"))
          putString("note", obj.optString("note"))
          putDouble("timestamp", obj.optLong("timestamp").toDouble())
        })
      }
      promise.resolve(out)
    } catch (e: Exception) {
      promise.reject("SCHEDULE_LOGS_FAILED", e)
    }
  }

  private fun startContinuousVadInApp() {
    val detector = ContinuousVoiceDetector(
      context = reactCtx,
      onSpeechSegment = { pcmBytes ->
        mainHandler.post { emitState("processing") }
        PipeSpeechTranscriber.transcribePcmSegment(
          context = reactCtx,
          locale = currentLocale,
          pcmBytes = pcmBytes,
          onResult = { topText, confidence ->
            mainHandler.post {
              val map = Arguments.createMap().apply {
                putString("text", topText)
                putDouble("confidence", confidence)
                putBoolean("isFinal", true)
                putString("locale", currentLocale)
              }
              emit("FinanceVoice:onResult", map)
              if (isContinuous && !isPaused) emitState("listening") else emitState("idle")
            }
          },
          onNoMatch = {
            mainHandler.post {
              if (isContinuous && !isPaused) emitState("listening") else emitState("idle")
            }
          },
          onUnsupportedOrError = { _errorCode, _msg ->
            mainHandler.post {
              if (isContinuous && !isPaused && !pipeUnsupported) {
                pipeUnsupported = true
                destroyRecognizerOnly()
                startStandardRecognizerInternal()
              } else {
                if (isContinuous && !isPaused) emitState("listening") else emitState("idle")
              }
            }
          }
        )
      },
      onRmsDb = { rmsDb ->
        emit("FinanceVoice:onRms", Arguments.createMap().apply { putDouble("rmsDb", rmsDb.toDouble()) })
      },
      onError = { err ->
        mainHandler.post {
          emitError("VAD_ERROR", err)
          isContinuous = false
          emitState("idle")
        }
      }
    )

    if (detector.start()) {
      continuousDetector = detector
      isListening = true
      emitState("listening")
    } else {
      isListening = false
      isContinuous = false
      emitState("idle")
    }
  }

  private fun destroyRecognizerOnly() {
    try {
      continuousDetector?.stop()
    } catch (_: Exception) {
    } finally {
      continuousDetector = null
    }
    try {
      speechRecognizer?.cancel()
      speechRecognizer?.destroy()
    } catch (_: Exception) {
    } finally {
      speechRecognizer = null
    }
  }

  override fun onHostResume() {}

  override fun onHostPause() {
    // Open-app continuous mode pauses cleanly when app leaves foreground;
    // explicit background listening is handled separately by FinanceVoiceForegroundService.
    if (isContinuous && !isPaused) {
      mainHandler.post {
        isPaused = true
        isListening = false
        destroyRecognizerOnly()
        emitState("paused")
      }
    }
  }

  override fun onHostDestroy() {
    mainHandler.post {
      isContinuous = false
      isPaused = false
      isListening = false
      mainHandler.removeCallbacks(continuousRestartRunnable)
      destroyRecognizerOnly()
    }
  }

  override fun invalidate() {
    super.invalidate()
    onHostDestroy()
  }
}

class FinanceVoicePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(FinanceVoiceModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
