package com.personal.financeos

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.content.ContextCompat
import java.io.ByteArrayOutputStream
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.log10
import kotlin.math.sqrt

/**
 * Holds a single continuous AudioRecord stream in RAM only (zero disk storage)
 * and runs adaptive Voice Activity Detection (VAD) so speech recognition is triggered
 * ONLY when real vocal speech occurs — eliminating continuous SpeechRecognizer restart beeps
 * and hardware microphone blinking.
 */
class ContinuousVoiceDetector(
  private val context: Context,
  private val onSpeechSegment: (ByteArray) -> Unit,
  private val onRmsDb: ((Float) -> Unit)? = null,
  private val onError: ((String) -> Unit)? = null
) {
  companion object {
    const val SAMPLE_RATE_HZ = 16_000
    private const val FRAME_SAMPLES = 320 // 20 ms at 16 kHz
    private const val FRAME_BYTES = FRAME_SAMPLES * 2 // 16-bit PCM
    private const val PRE_ROLL_FRAMES = 55 // ~1.1 s pre-roll in RAM
    private const val ONSET_FRAMES_REQUIRED = 6 // ~120 ms sustained speech
    private const val TRAILING_SILENCE_FRAMES = 45 // ~900 ms silence ends segment
    private const val MAX_SEGMENT_FRAMES = 600 // 12 s hard cap per utterance
  }

  private val running = AtomicBoolean(false)
  private var workerThread: Thread? = null
  @Volatile private var audioRecord: AudioRecord? = null

  fun isRunning(): Boolean = running.get()

  fun start(): Boolean {
    if (running.get()) return true
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      onError?.invoke("Microphone permission is not granted.")
      return false
    }

    val minBuf = AudioRecord.getMinBufferSize(
      SAMPLE_RATE_HZ,
      AudioFormat.CHANNEL_IN_MONO,
      AudioFormat.ENCODING_PCM_16BIT
    )
    if (minBuf == AudioRecord.ERROR || minBuf == AudioRecord.ERROR_BAD_VALUE) {
      onError?.invoke("Unsupported audio capture format on this device.")
      return false
    }

    val bufferSizeBytes = (minBuf * 2).coerceAtLeast(FRAME_BYTES * 8)
    val recorder = try {
      AudioRecord(
        MediaRecorder.AudioSource.VOICE_RECOGNITION,
        SAMPLE_RATE_HZ,
        AudioFormat.CHANNEL_IN_MONO,
        AudioFormat.ENCODING_PCM_16BIT,
        bufferSizeBytes
      )
    } catch (e: Exception) {
      onError?.invoke(e.message ?: "Failed to initialize continuous microphone.")
      return false
    }

    if (recorder.state != AudioRecord.STATE_INITIALIZED) {
      try {
        recorder.release()
      } catch (_: Exception) {
      }
      onError?.invoke("Continuous microphone failed to initialize.")
      return false
    }

    audioRecord = recorder
    running.set(true)

    workerThread = Thread({
      captureLoop(recorder)
    }, "FinanceOS-ContinuousVAD").apply {
      priority = Thread.NORM_PRIORITY
      start()
    }
    return true
  }

  fun stop() {
    running.set(false)
    val rec = audioRecord
    audioRecord = null
    try {
      rec?.stop()
    } catch (_: Exception) {
    }
    try {
      workerThread?.join(500L)
    } catch (_: Exception) {
    } finally {
      workerThread = null
    }
    try {
      rec?.release()
    } catch (_: Exception) {
    }
  }

  private fun captureLoop(recorder: AudioRecord) {
    val audioMgr = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
    val pcmShorts = ShortArray(FRAME_SAMPLES)
    val preRoll = ArrayDeque<ByteArray>(PRE_ROLL_FRAMES + 2)
    val segmentStream = ByteArrayOutputStream(FRAME_BYTES * 150)

    var noiseFloor = 280.0
    var speechStreak = 0
    var silenceStreak = 0
    var inSpeech = false
    var activeFrames = 0
    var speechFramesInSegment = 0
    var peakSegmentRms = 0.0
    var consecutiveReadErrors = 0
    var lastRmsEmitAt = 0L

    try {
      recorder.startRecording()
    } catch (e: Exception) {
      running.set(false)
      onError?.invoke(e.message ?: "Could not start microphone stream.")
      return
    }

    while (running.get()) {
      val read = try {
        recorder.read(pcmShorts, 0, FRAME_SAMPLES)
      } catch (_: Exception) {
        -1
      }
      if (read <= 0) {
        consecutiveReadErrors += 1
        if (consecutiveReadErrors > 25) {
          running.set(false)
          onError?.invoke("Microphone audio stream stopped unexpectedly ($read).")
          break
        }
        try {
          Thread.sleep(20L)
        } catch (_: InterruptedException) {
          break
        }
        continue
      }
      consecutiveReadErrors = 0

      // Suspend capture passively during active voice calls without closing the session.
      val callMode = audioMgr?.mode ?: AudioManager.MODE_NORMAL
      if (callMode == AudioManager.MODE_IN_CALL || callMode == AudioManager.MODE_IN_COMMUNICATION) {
        inSpeech = false
        speechStreak = 0
        silenceStreak = 0
        segmentStream.reset()
        continue
      }

      var sumSq = 0.0
      for (i in 0 until read) {
        val sample = pcmShorts[i].toDouble()
        sumSq += sample * sample
      }
      val rms = sqrt(sumSq / read)
      val db = if (rms > 1.0) (20.0 * log10(rms / 32768.0) + 90.0).toFloat() else 0f
      val nowMs = System.currentTimeMillis()
      if (nowMs - lastRmsEmitAt >= 80L) {
        lastRmsEmitAt = nowMs
        onRmsDb?.invoke((db / 7.5f).coerceIn(0f, 12f))
      }

      val frameBytes = shortsToLittleEndianBytes(pcmShorts, read)
      val speechThreshold = (noiseFloor * 3.6).coerceIn(720.0, 3200.0)
      val isVoiceFrame = rms > speechThreshold

      if (!inSpeech) {
        if (preRoll.size >= PRE_ROLL_FRAMES) {
          preRoll.removeFirst()
        }
        preRoll.addLast(frameBytes)

        if (isVoiceFrame) {
          speechStreak += 1
          if (speechStreak >= ONSET_FRAMES_REQUIRED) {
            inSpeech = true
            silenceStreak = 0
            activeFrames = preRoll.size
            speechFramesInSegment = ONSET_FRAMES_REQUIRED
            peakSegmentRms = rms
            segmentStream.reset()
            for (pre in preRoll) {
              segmentStream.write(pre)
            }
            preRoll.clear()
          }
        } else {
          speechStreak = 0
          // Adapt noise floor smoothly during non-speech intervals
          noiseFloor = (noiseFloor * 0.96) + (rms.coerceIn(140.0, 1000.0) * 0.04)
        }
      } else {
        segmentStream.write(frameBytes)
        activeFrames += 1
        if (rms > peakSegmentRms) peakSegmentRms = rms

        if (isVoiceFrame) {
          silenceStreak = 0
          speechFramesInSegment += 1
        } else {
          silenceStreak += 1
        }

        if (silenceStreak >= TRAILING_SILENCE_FRAMES || activeFrames >= MAX_SEGMENT_FRAMES) {
          val captured = segmentStream.toByteArray()
          val validVocalSegment = speechFramesInSegment >= 10 && peakSegmentRms >= 880.0
          segmentStream.reset()
          inSpeech = false
          speechStreak = 0
          silenceStreak = 0
          activeFrames = 0
          speechFramesInSegment = 0
          peakSegmentRms = 0.0
          if (validVocalSegment && captured.size >= FRAME_BYTES * 20) {
            onSpeechSegment(captured)
          }
        }
      }
    }

    segmentStream.reset()
    preRoll.clear()
  }

  private fun shortsToLittleEndianBytes(samples: ShortArray, count: Int): ByteArray {
    val bytes = ByteArray(count * 2)
    for (i in 0 until count) {
      val s = samples[i].toInt()
      bytes[i * 2] = (s and 0xFF).toByte()
      bytes[i * 2 + 1] = ((s ushr 8) and 0xFF).toByte()
    }
    return bytes
  }
}

/**
 * Feeds an in-memory 16kHz PCM segment through Android SpeechRecognizer via ParcelFileDescriptor pipe
 * (Android 13+/API 33+) so recognition runs completely free of hardware mic restarts or earcon beeps.
 */
object PipeSpeechTranscriber {
  private val mainHandler = Handler(Looper.getMainLooper())

  fun canUsePipe(): Boolean = Build.VERSION.SDK_INT >= 33

  private fun buildRecognitionIntent(locale: String, readSide: ParcelFileDescriptor? = null): Intent =
    Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, locale)
      putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
      if (readSide != null) {
        putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, readSide)
        putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1)
        putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT)
        putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, ContinuousVoiceDetector.SAMPLE_RATE_HZ)
      }
    }

  fun triggerOfflinePackDownload(context: Context, locale: String): Boolean {
    if (Build.VERSION.SDK_INT < 33) return false
    return try {
      val recognizer = if (SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
        SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
      } else {
        SpeechRecognizer.createSpeechRecognizer(context)
      }
      try {
        recognizer.triggerModelDownload(buildRecognitionIntent(locale))
        true
      } finally {
        mainHandler.postDelayed({
          try { recognizer.destroy() } catch (_: Exception) {}
        }, 1500L)
      }
    } catch (_: Exception) {
      false
    }
  }

  /**
   * Verifies on Android 13+ whether on-device speech recognition has an installed language pack
   * for [requestedLocale] (falling back to English variants if available), preventing continuous
   * pipe error (13) loops when offline speech packs are absent.
   */
  fun checkPipeLocaleSupport(
    context: Context,
    requestedLocale: String,
    callback: (resolvedLocale: String?, fatalErrorMessage: String?) -> Unit
  ) {
    if (!canUsePipe()) {
      callback(null, "Background continuous VAD requires Android 13 or newer.")
      return
    }
    mainHandler.post {
      if (!SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
        callback(requestedLocale, null)
        return@post
      }
      val rec = try {
        SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
      } catch (_: Exception) {
        callback(requestedLocale, null)
        return@post
      }
      val executor = ContextCompat.getMainExecutor(context)
      try {
        rec.checkRecognitionSupport(
          buildRecognitionIntent(requestedLocale),
          executor,
          object : android.speech.RecognitionSupportCallback {
            override fun onSupportResult(recognitionSupport: android.speech.RecognitionSupport) {
              try { rec.destroy() } catch (_: Exception) {}
              val installed = recognitionSupport.installedOnDeviceLanguages
              val supported = recognitionSupport.supportedOnDeviceLanguages
              val exact = installed.firstOrNull { it.equals(requestedLocale, ignoreCase = true) }
              if (exact != null) {
                callback(exact, null)
                return
              }
              val langPrefix = requestedLocale.substringBefore("-").lowercase()
              val sameLangInstalled = installed.firstOrNull { it.lowercase().startsWith(langPrefix) }
              if (sameLangInstalled != null) {
                // Request requested pack download in background while using installed variant immediately.
                triggerOfflinePackDownload(context, requestedLocale)
                callback(sameLangInstalled, null)
                return
              }
              if (supported.any { it.equals(requestedLocale, ignoreCase = true) }) {
                triggerOfflinePackDownload(context, requestedLocale)
              }
              val anyEnglishInstalled = installed.firstOrNull { it.lowercase().startsWith("en") }
              if (anyEnglishInstalled != null) {
                callback(anyEnglishInstalled, null)
                return
              }
              callback(
                null,
                "Offline speech model for $requestedLocale is not installed on this device (pipe error 13). Tap 'Install Speech Pack' below or use Tap-to-Speak."
              )
            }

            override fun onError(error: Int) {
              try { rec.destroy() } catch (_: Exception) {}
              if (error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE || error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED) {
                triggerOfflinePackDownload(context, requestedLocale)
                callback(
                  null,
                  "Offline speech model for $requestedLocale is unavailable (error $error). Tap 'Install Speech Pack' below or use Tap-to-Speak."
                )
              } else {
                callback(requestedLocale, null)
              }
            }
          }
        )
      } catch (_: Exception) {
        try { rec.destroy() } catch (_: Exception) {}
        callback(requestedLocale, null)
      }
    }
  }

  fun transcribePcmSegment(
    context: Context,
    locale: String,
    pcmBytes: ByteArray,
    onResult: (text: String, confidence: Double) -> Unit,
    onNoMatch: () -> Unit = {},
    onUnsupportedOrError: (errorCode: Int, reason: String) -> Unit = { _, _ -> }
  ) {
    if (!canUsePipe()) {
      pcmBytes.fill(0)
      onUnsupportedOrError(SpeechRecognizer.ERROR_CLIENT, "Audio pipe transcription requires Android 13 or newer.")
      return
    }

    mainHandler.post {
      val useOnDevice = SpeechRecognizer.isOnDeviceRecognitionAvailable(context)
      val fallbackLocale = if (!locale.equals("en-US", ignoreCase = true)) "en-US" else null
      runPipeAttempt(
        context = context,
        locale = locale,
        fallbackLocale = fallbackLocale,
        pcmBytes = pcmBytes,
        preferOnDevice = useOnDevice,
        allowRetryStandard = useOnDevice,
        onResult = onResult,
        onNoMatch = onNoMatch,
        onUnsupportedOrError = onUnsupportedOrError
      )
    }
  }

  private fun runPipeAttempt(
    context: Context,
    locale: String,
    fallbackLocale: String?,
    pcmBytes: ByteArray,
    preferOnDevice: Boolean,
    allowRetryStandard: Boolean,
    onResult: (String, Double) -> Unit,
    onNoMatch: () -> Unit,
    onUnsupportedOrError: (Int, String) -> Unit
  ) {
    val pipe = try {
      ParcelFileDescriptor.createPipe()
    } catch (e: Exception) {
      pcmBytes.fill(0)
      onUnsupportedOrError(SpeechRecognizer.ERROR_AUDIO, e.message ?: "Failed to open transcription pipe.")
      return
    }
    val readSide = pipe[0]
    val writeSide = pipe[1]

    val recognizer = try {
      if (preferOnDevice && Build.VERSION.SDK_INT >= 31) {
        SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
      } else {
        SpeechRecognizer.createSpeechRecognizer(context)
      }
    } catch (_: Exception) {
      try { readSide.close() } catch (_: Exception) {}
      try { writeSide.close() } catch (_: Exception) {}
      pcmBytes.fill(0)
      onUnsupportedOrError(SpeechRecognizer.ERROR_CLIENT, "SpeechRecognizer creation failed.")
      return
    }

    val settled = AtomicBoolean(false)
    val cleanup = {
      try { recognizer.destroy() } catch (_: Exception) {}
      try { readSide.close() } catch (_: Exception) {}
    }

    recognizer.setRecognitionListener(object : RecognitionListener {
      override fun onReadyForSpeech(params: Bundle?) {}
      override fun onBeginningOfSpeech() {}
      override fun onRmsChanged(rmsdB: Float) {}
      override fun onBufferReceived(buffer: ByteArray?) {}
      override fun onEndOfSpeech() {}
      override fun onPartialResults(partialResults: Bundle?) {}
      override fun onEvent(eventType: Int, params: Bundle?) {}

      override fun onResults(results: Bundle?) {
        if (!settled.compareAndSet(false, true)) return
        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
        val scores = results?.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
        val top = matches.firstOrNull().orEmpty().trim()
        val conf = scores?.firstOrNull()?.toDouble() ?: if (top.isNotBlank()) 0.85 else 0.0
        cleanup()
        pcmBytes.fill(0)
        if (top.isNotBlank()) {
          onResult(top, conf)
        } else {
          onNoMatch()
        }
      }

      override fun onError(error: Int) {
        if (!settled.compareAndSet(false, true)) return
        cleanup()
        if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
          pcmBytes.fill(0)
          onNoMatch()
          return
        }
        if ((error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ||
            error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED) && fallbackLocale != null
        ) {
          triggerOfflinePackDownload(context, locale)
          runPipeAttempt(
            context = context,
            locale = fallbackLocale,
            fallbackLocale = null,
            pcmBytes = pcmBytes,
            preferOnDevice = preferOnDevice,
            allowRetryStandard = allowRetryStandard,
            onResult = onResult,
            onNoMatch = onNoMatch,
            onUnsupportedOrError = onUnsupportedOrError
          )
          return
        }
        if (allowRetryStandard && (error == SpeechRecognizer.ERROR_CLIENT || error == SpeechRecognizer.ERROR_AUDIO)) {
          runPipeAttempt(
            context = context,
            locale = locale,
            fallbackLocale = null,
            pcmBytes = pcmBytes,
            preferOnDevice = false,
            allowRetryStandard = false,
            onResult = onResult,
            onNoMatch = onNoMatch,
            onUnsupportedOrError = onUnsupportedOrError
          )
          return
        }
        pcmBytes.fill(0)
        val readable = if (error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ||
          error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED
        ) {
          triggerOfflinePackDownload(context, locale)
          "Offline speech pack unavailable ($error). Install offline voice pack in Settings or use Tap-to-Speak."
        } else {
          "Speech pipe error ($error)"
        }
        onUnsupportedOrError(error, readable)
      }
    })

    val intent = buildRecognitionIntent(locale, readSide)

    try {
      recognizer.startListening(intent)
      Thread({
        try {
          ParcelFileDescriptor.AutoCloseOutputStream(writeSide).use { out ->
            val chunkSize = 8192
            var offset = 0
            while (offset < pcmBytes.size && !settled.get()) {
              val len = minOf(chunkSize, pcmBytes.size - offset)
              out.write(pcmBytes, offset, len)
              offset += len
            }
            out.flush()
          }
        } catch (_: Exception) {
          try { writeSide.close() } catch (_: Exception) {}
        }
      }, "FinanceOS-PipeFeed").start()
    } catch (e: Exception) {
      if (settled.compareAndSet(false, true)) {
        try { writeSide.close() } catch (_: Exception) {}
        cleanup()
        pcmBytes.fill(0)
        onUnsupportedOrError(SpeechRecognizer.ERROR_CLIENT, e.message ?: "Pipe start failed.")
      }
    }
  }
}
