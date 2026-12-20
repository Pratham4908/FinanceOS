package com.personal.financeos

import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableArray
import org.json.JSONArray

class FinanceNotificationCaptureModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName(): String = "FinanceNotificationCapture"

  @ReactMethod
  fun hasAccess(promise: Promise) {
    try {
      val enabled = Settings.Secure.getString(
        reactApplicationContext.contentResolver,
        "enabled_notification_listeners"
      ).orEmpty()
      val expected = ComponentName(reactApplicationContext, FinanceNotificationListenerService::class.java)
      promise.resolve(enabled.split(":").any { ComponentName.unflattenFromString(it.trim()) == expected })
    } catch (error: Exception) {
      promise.reject("NOTIFICATION_ACCESS_CHECK_FAILED", error)
    }
  }

  @ReactMethod
  fun openAccessSettings(promise: Promise) {
    try {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      if (intent.resolveActivity(reactApplicationContext.packageManager) == null) {
        promise.resolve(false)
        return
      }
      reactApplicationContext.currentActivity?.startActivity(intent)
        ?: reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("NOTIFICATION_SETTINGS_UNAVAILABLE", error)
    }
  }

  @ReactMethod
  fun getCapturedNotifications(promise: Promise) {
    try {
      val captured = FinanceNotificationListenerService.readCaptured(reactApplicationContext)
      val result: WritableArray = Arguments.createArray()
      for (index in 0 until captured.length()) {
        val item = captured.optJSONObject(index) ?: continue
        val row = Arguments.createMap()
        row.putString("id", item.optString("id"))
        row.putString("packageName", item.optString("packageName"))
        row.putString("title", item.optString("title"))
        row.putString("text", item.optString("text"))
        row.putDouble("postedAt", item.optLong("postedAt").toDouble())
        result.pushMap(row)
      }
      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject("NOTIFICATION_READ_FAILED", error)
    }
  }

  @ReactMethod
  fun removeCapturedNotifications(ids: ReadableArray, promise: Promise) {
    try {
      val removeIds = (0 until ids.size()).mapNotNull { index -> ids.getString(index) }.toSet()
      FinanceNotificationListenerService.updateCaptured(reactApplicationContext) { captured ->
        val remaining = JSONArray()
        for (index in 0 until captured.length()) {
          val item = captured.optJSONObject(index) ?: continue
          if (item.optString("id") !in removeIds) remaining.put(item)
        }
        remaining
      }
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("NOTIFICATION_REMOVE_FAILED", error)
    }
  }

  @ReactMethod
  fun setSenderRules(trustedJson: String, blockedJson: String, strictVerification: Boolean, promise: Promise) {
    try {
      FinanceNotificationListenerService.setSenderRules(
        reactApplicationContext,
        trustedJson,
        blockedJson,
        strictVerification
      )
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("SENDER_RULES_SAVE_FAILED", error)
    }
  }

  @ReactMethod
  fun getSenderRules(promise: Promise) {
    try {
      val rules = FinanceNotificationListenerService.getSenderRules(reactApplicationContext)
      val map = Arguments.createMap()
      val trustedArr = Arguments.createArray()
      rules.trustedSenders.forEach { trustedArr.pushString(it) }
      val blockedArr = Arguments.createArray()
      rules.blockedSenders.forEach { blockedArr.pushString(it) }
      map.putArray("trustedSenders", trustedArr)
      map.putArray("blockedSenders", blockedArr)
      map.putBoolean("strictVerification", rules.strictVerification)
      promise.resolve(map)
    } catch (error: Exception) {
      promise.reject("SENDER_RULES_READ_FAILED", error)
    }
  }

  @ReactMethod
  fun getSmsSyncDiagnostics(promise: Promise) {
    try {
      val rules = FinanceNotificationListenerService.getSenderRules(reactApplicationContext)
      var capturedCount = 0
      var encryptionHealthy = true
      try {
        capturedCount = FinanceNotificationListenerService.readCaptured(reactApplicationContext).length()
      } catch (_: Exception) {
        encryptionHealthy = false
      }
      val map = Arguments.createMap()
      map.putInt("capturedCount", capturedCount)
      map.putBoolean("strictVerification", rules.strictVerification)
      map.putInt("trustedCount", rules.trustedSenders.size)
      map.putInt("blockedCount", rules.blockedSenders.size)
      map.putBoolean("encryptionHealthy", encryptionHealthy)
      promise.resolve(map)
    } catch (error: Exception) {
      promise.reject("SMS_DIAGNOSTICS_FAILED", error)
    }
  }

  @ReactMethod
  fun clearCapturedData(promise: Promise) {
    try {
      FinanceNotificationListenerService.clearCapturedData(reactApplicationContext)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("NOTIFICATION_CLEAR_FAILED", error)
    }
  }

  @ReactMethod
  fun computeFileSha256(uriString: String, promise: Promise) {
    try {
      val parsedUri = android.net.Uri.parse(uriString)
      val digest = java.security.MessageDigest.getInstance("SHA-256")
      val buffer = ByteArray(64 * 1024)
      val inputStream = if (parsedUri.scheme == "file" || parsedUri.scheme.isNullOrBlank()) {
        val filePath = parsedUri.path ?: uriString
        java.io.FileInputStream(java.io.File(filePath))
      } else {
        reactApplicationContext.contentResolver.openInputStream(parsedUri)
      }
      if (inputStream == null) {
        promise.reject("SHA256_OPEN_FAILED", "Could not open downloaded file for checksum verification.")
        return
      }
      inputStream.use { stream ->
        while (true) {
          val read = stream.read(buffer)
          if (read <= 0) break
          digest.update(buffer, 0, read)
        }
      }
      val hex = digest.digest().joinToString("") { "%02x".format(it) }
      promise.resolve(hex)
    } catch (error: Exception) {
      promise.reject("SHA256_FAILED", error)
    }
  }
}

class FinanceNotificationCapturePackage : com.facebook.react.ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<com.facebook.react.bridge.NativeModule> =
    listOf(FinanceNotificationCaptureModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<com.facebook.react.uimanager.ViewManager<*, *>> = emptyList()
}
