package com.personal.financeos

import android.app.Notification
import android.content.ComponentName
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.util.Log
import java.security.KeyStore
import org.json.JSONArray
import org.json.JSONObject
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import java.security.MessageDigest

class FinanceNotificationListenerService : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    if (sbn.packageName == packageName) return
    val flags = sbn.notification.flags
    if ((flags and Notification.FLAG_GROUP_SUMMARY) != 0) return
    if ((flags and Notification.FLAG_ONGOING_EVENT) != 0) return

    val extras = sbn.notification.extras ?: return
    val title = stripInvisibleText(extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty())
    val bigText = stripInvisibleText(extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString().orEmpty())
    val plainText = stripInvisibleText(extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty())
    val subText = stripInvisibleText(extras.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString().orEmpty())
    val body = stripInvisibleText(buildString {
      if (bigText.isNotBlank()) append(bigText)
      if (plainText.isNotBlank() && !bigText.contains(plainText, ignoreCase = true)) {
        if (isNotBlank()) append(" ")
        append(plainText)
      }
      if (isBlank()) {
        extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)?.forEach { line ->
          if (isNotBlank()) append(" ")
          append(line)
        }
      }
      if (isBlank() && subText.isNotBlank()) {
        append(subText)
      }
    })
    if (body.isBlank() || !looksLikeTransaction(title, body)) return

    try {
      val postedAt = sbn.postTime
      if (!isSenderAllowed(this, title, sbn.packageName)) return
      val contentFingerprint = sha256("${sbn.packageName}|$title|$body")
      if (isRecentDuplicateFingerprint(contentFingerprint, postedAt)) return
      val refToken = extractReferenceToken(body)
      val id = sha256("${sbn.packageName}|${sbn.key}|$postedAt|$title|$body")
      val item = JSONObject()
        .put("id", id)
        .put("packageName", sbn.packageName)
        .put("title", title.take(MAX_TITLE_LENGTH))
        .put("text", body.take(MAX_BODY_LENGTH))
        .put("postedAt", postedAt)
      updateCaptured(this) { current ->
        val duplicate = isDuplicateEntry(current, id, sbn.packageName, title, body, postedAt, refToken)
        if (duplicate) {
          current
        } else {
          current.put(item)
          val start = (current.length() - MAX_CAPTURED_NOTIFICATIONS).coerceAtLeast(0)
          JSONArray().also { limited ->
            for (index in start until current.length()) limited.put(current.getJSONObject(index))
          }
        }
      }
    } catch (error: Exception) {
      // Preserve the existing encrypted queue if it cannot be read or rewritten, but record diagnostic detail.
      Log.w(TAG, "Failed to process captured notification", error)
      recordLastCaptureError(this, error.message ?: error.javaClass.simpleName)
    }
  }

  override fun onListenerConnected() {
    super.onListenerConnected()
    Log.i(TAG, "Notification listener connected")
  }

  override fun onListenerDisconnected() {
    super.onListenerDisconnected()
    Log.w(TAG, "Notification listener disconnected; requesting rebind")
    try {
      requestRebind(ComponentName(this, FinanceNotificationListenerService::class.java))
    } catch (_: Exception) {
    }
  }

  companion object {
    const val PREFERENCES_NAME = "financeos_notification_capture"
    const val CAPTURED_NOTIFICATIONS_KEY = "captured_notifications_v1"
    const val MAX_CAPTURED_NOTIFICATIONS = 300
    const val MAX_TITLE_LENGTH = 180
    const val MAX_BODY_LENGTH = 1600
    private const val KEY_ALIAS = "FinanceOS.NotificationCapture.AES"
    private const val TAG = "FinanceNotifListener"
    private const val LAST_CAPTURE_ERROR_KEY = "last_capture_error_v1"
    private const val CONTENT_DEDUPE_WINDOW_MS = 60_000L
    private const val REF_DEDUPE_WINDOW_MS = 86_400_000L

    private fun recordLastCaptureError(context: android.content.Context, message: String) {
      try {
        context.getSharedPreferences(PREFERENCES_NAME, android.content.Context.MODE_PRIVATE)
          .edit()
          .putString(LAST_CAPTURE_ERROR_KEY, message.take(240))
          .apply()
      } catch (_: Exception) {
      }
    }
    private val queueLock = Any()
    private val recentFingerprints = linkedMapOf<String, Long>()

    private fun isRecentDuplicateFingerprint(fingerprint: String, postedAt: Long): Boolean = synchronized(queueLock) {
      val previous = recentFingerprints[fingerprint]
      if (previous != null && kotlin.math.abs(postedAt - previous) < CONTENT_DEDUPE_WINDOW_MS) {
        return true
      }
      recentFingerprints[fingerprint] = postedAt
      if (recentFingerprints.size > 64) {
        val oldestKey = recentFingerprints.entries.firstOrNull()?.key
        if (oldestKey != null) recentFingerprints.remove(oldestKey)
      }
      return false
    }

    private fun readCapturedUnlocked(context: android.content.Context): JSONArray {
      val encoded = context.getSharedPreferences(PREFERENCES_NAME, android.content.Context.MODE_PRIVATE)
        .getString(CAPTURED_NOTIFICATIONS_KEY, null)
        ?: return JSONArray()
      val packed = Base64.decode(encoded, Base64.NO_WRAP)
      if (packed.size <= GCM_IV_LENGTH) {
        throw IllegalStateException("Encrypted notification queue is incomplete")
      }
      val iv = packed.copyOfRange(0, GCM_IV_LENGTH)
      val ciphertext = packed.copyOfRange(GCM_IV_LENGTH, packed.size)
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), GCMParameterSpec(GCM_TAG_BITS, iv))
      return JSONArray(String(cipher.doFinal(ciphertext), Charsets.UTF_8))
    }

    private fun writeCapturedUnlocked(context: android.content.Context, captured: JSONArray) {
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
      val ciphertext = cipher.doFinal(captured.toString().toByteArray(Charsets.UTF_8))
      val packed = cipher.iv + ciphertext
      val encoded = Base64.encodeToString(packed, Base64.NO_WRAP)
      val saved = context.getSharedPreferences(PREFERENCES_NAME, android.content.Context.MODE_PRIVATE)
        .edit().putString(CAPTURED_NOTIFICATIONS_KEY, encoded).commit()
      if (!saved) throw IllegalStateException("Encrypted notification queue could not be saved")
    }

    fun readCaptured(context: android.content.Context): JSONArray = synchronized(queueLock) {
      readCapturedUnlocked(context)
    }

    fun writeCaptured(context: android.content.Context, captured: JSONArray) = synchronized(queueLock) {
      writeCapturedUnlocked(context, captured)
    }

    fun clearCapturedData(context: android.content.Context) = synchronized(queueLock) {
      recentFingerprints.clear()
      context.getSharedPreferences(PREFERENCES_NAME, android.content.Context.MODE_PRIVATE)
        .edit()
        .remove(CAPTURED_NOTIFICATIONS_KEY)
        .remove(LAST_CAPTURE_ERROR_KEY)
        .remove(SENDER_RULES_TRUSTED_KEY)
        .remove(SENDER_RULES_BLOCKED_KEY)
        .remove(SENDER_RULES_STRICT_KEY)
        .commit()
    }

    fun updateCaptured(
      context: android.content.Context,
      transform: (JSONArray) -> JSONArray
    ): JSONArray = synchronized(queueLock) {
      val updated = transform(readCapturedUnlocked(context))
      writeCapturedUnlocked(context, updated)
      updated
    }

    private fun getOrCreateKey(): SecretKey {
      val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
      val existing = keyStore.getKey(KEY_ALIAS, null) as? SecretKey
      if (existing != null) return existing
      val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
      generator.init(
        KeyGenParameterSpec.Builder(
          KEY_ALIAS,
          KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        )
          .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
          .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
          .setRandomizedEncryptionRequired(true)
          .build()
      )
      return generator.generateKey()
    }

    private const val SENDER_RULES_TRUSTED_KEY = "sms_trusted_senders_v2"
    private const val SENDER_RULES_BLOCKED_KEY = "sms_blocked_senders_v2"
    private const val SENDER_RULES_STRICT_KEY = "sms_strict_sender_verification_v2"

    data class SenderRulesConfig(
      val trustedSenders: List<String>,
      val blockedSenders: List<String>,
      val strictVerification: Boolean
    )

    private val knownFinancialSenderRegex = Regex(
      "(HDFC|SBI|SBIPSG|ICICI|AXIS|KOTAK|PNB|BARODA|BOB(?:SMS|TXN|CRD|MSG)?|CANBNK|CANARA|INDUS|IDFC|YESB|FEDB|FEDERAL|UBOI|UNION|AUBANK|AUSMFB|BANDHN|BANDHAN|RBL|DBSBNK|SCBANK|HSBC|CITI|AMEX|AIRBNK|JIOBNK|IPPB|DOPBNK|IOB|MAHABK|UCOBNK|CSBBNK|KVB|PAYTM|PHONPE|PHONEPE|GPAY|AMZPAY|CRED|NPCI|BHIM|ZERODH|GROWWS|KFINMT|CAMS|BSESTM|NSEIND|NSDL|CDSL)",
      RegexOption.IGNORE_CASE
    )

    fun normalizeSenderHeader(sender: String): String {
      val upper = sender.trim().uppercase()
      val dlt = Regex("^[A-Z]{2}-([A-Z0-9]{3,11})(?:-[STPG])?$").find(upper)?.groupValues?.getOrNull(1)
      return dlt ?: upper.replace(Regex("[\\s\\-_]+"), "")
    }

    fun getSenderRules(context: android.content.Context): SenderRulesConfig {
      val prefs = context.getSharedPreferences(PREFERENCES_NAME, android.content.Context.MODE_PRIVATE)
      val trustedRaw = prefs.getString(SENDER_RULES_TRUSTED_KEY, "[]").orEmpty()
      val blockedRaw = prefs.getString(SENDER_RULES_BLOCKED_KEY, "[]").orEmpty()
      val strict = prefs.getBoolean(SENDER_RULES_STRICT_KEY, true)
      return SenderRulesConfig(
        trustedSenders = parseStringArray(trustedRaw),
        blockedSenders = parseStringArray(blockedRaw),
        strictVerification = strict
      )
    }

    fun setSenderRules(
      context: android.content.Context,
      trustedJson: String,
      blockedJson: String,
      strictVerification: Boolean
    ) {
      context.getSharedPreferences(PREFERENCES_NAME, android.content.Context.MODE_PRIVATE)
        .edit()
        .putString(SENDER_RULES_TRUSTED_KEY, trustedJson)
        .putString(SENDER_RULES_BLOCKED_KEY, blockedJson)
        .putBoolean(SENDER_RULES_STRICT_KEY, strictVerification)
        .apply()
    }

    private fun parseStringArray(json: String): List<String> = try {
      val arr = JSONArray(json)
      (0 until arr.length()).mapNotNull { arr.optString(it).trim().takeIf(String::isNotBlank) }
    } catch (_: Exception) {
      emptyList()
    }

    private fun matchesSenderToken(sender: String, normalized: String, rule: String): Boolean {
      val clean = rule.trim().uppercase()
      if (clean.isBlank()) return false
      val normalizedRule = normalizeSenderHeader(clean)
      return sender.trim().uppercase() == clean ||
        normalized == normalizedRule ||
        (normalizedRule.length >= 4 && normalized.contains(normalizedRule))
    }

    private val smsNotificationPackages = setOf(
      "com.google.android.apps.messaging",
      "com.samsung.android.messaging",
      "com.android.mms",
      "com.oneplus.mms",
      "com.miui.mms"
    )

    private val ignoredChatBrowserPackages = setOf(
      "com.whatsapp",
      "com.whatsapp.w4b",
      "org.telegram.messenger",
      "org.telegram.plus",
      "com.discord",
      "com.Slack",
      "com.facebook.orca",
      "com.instagram.android",
      "com.snapchat.android",
      "com.google.android.gm",
      "com.microsoft.office.outlook",
      "com.android.chrome",
      "org.mozilla.firefox",
      "com.brave.browser",
      "com.sec.android.app.sbrowser",
      "com.microsoft.emmx",
      "com.google.android.youtube"
    )

    fun isSenderAllowed(context: android.content.Context, sender: String, packageName: String): Boolean {
      val rules = getSenderRules(context)
      val normalized = normalizeSenderHeader(sender)
      val pkg = packageName.trim()
      if (rules.blockedSenders.any { matchesSenderToken(sender, normalized, it) || it.equals(pkg, ignoreCase = true) }) {
        return false
      }
      if (rules.trustedSenders.any { matchesSenderToken(sender, normalized, it) || it.equals(pkg, ignoreCase = true) }) {
        return true
      }
      if (pkg in ignoredChatBrowserPackages) {
        return false
      }
      if (pkg != "android.sms" && pkg !in smsNotificationPackages) {
        return true
      }
      if (!rules.strictVerification) {
        val isPersonalMobile = Regex("^(?:\\+?91)?[6-9]\\d{9}$|^\\+?\\d{10,13}$").matches(normalized)
        return !isPersonalMobile
      }
      return knownFinancialSenderRegex.containsMatchIn(sender) || knownFinancialSenderRegex.containsMatchIn(normalized)
    }

    fun extractReferenceToken(body: String): String? {
      // Word-bounded reference matching requiring at least one digit so English words never match
      val match = Regex(
        "(?:\\bupi\\s*(?:ref(?:\\s*no\\.?)?|id|txn)\\b\\s*[:=\\-#]?\\s*((?=.*\\d)[A-Za-z0-9]{5,})\\b|\\butr(?:\\s*no\\.?)?\\b\\s*[:=\\-#]?\\s*((?=.*\\d)[A-Za-z0-9]{5,})\\b|\\brrn\\b\\s*[:=\\-#]?\\s*((?=.*\\d)[A-Za-z0-9]{5,})\\b|\\bref(?:\\s*(?:no\\.?|id|#))?\\b\\s*(?::|=|-|#|\\bis\\b)?\\s*((?=.*\\d)[A-Za-z0-9]{5,})\\b)",
        RegexOption.IGNORE_CASE
      ).find(body)
      return match?.groupValues?.drop(1)?.firstOrNull { it.isNotBlank() }?.lowercase()
    }

    fun isDuplicateEntry(
      current: JSONArray,
      id: String,
      packageName: String,
      title: String,
      body: String,
      postedAt: Long,
      refToken: String?
    ): Boolean {
      val cleanTitle = title.take(MAX_TITLE_LENGTH)
      val cleanBody = body.take(MAX_BODY_LENGTH)
      return (0 until current.length()).any { index ->
        val existing = current.optJSONObject(index) ?: return@any false
        if (existing.optString("id") == id) return@any true
        val existingText = existing.optString("text")
        val existingAt = existing.optLong("postedAt", 0L)
        if (!refToken.isNullOrBlank()) {
          val existingRef = extractReferenceToken(existingText)
          if (existingRef == refToken && kotlin.math.abs(postedAt - existingAt) < REF_DEDUPE_WINDOW_MS) {
            return@any true
          }
        }
        existing.optString("packageName") == packageName &&
          existing.optString("title") == cleanTitle &&
          existingText == cleanBody &&
          kotlin.math.abs(postedAt - existingAt) < CONTENT_DEDUPE_WINDOW_MS
      }
    }

    private val invisibleCharsRegex = Regex("[\\u034F\\u00AD\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u206F\\uFEFF]+")

    fun stripInvisibleText(input: String): String =
      input
        .replace(invisibleCharsRegex, "")
        .replace(Regex("[ \\t]{2,}"), " ")
        .replace(Regex("\\n{3,}"), "\n\n")
        .trim()

    fun looksLikeTransaction(title: String, body: String): Boolean {
      val text = "$title $body".lowercase()
      val hasAmount = Regex(
        "(?:(?:₹|rs\\.?|inr|\\$|€|£)\\s*\\d|\\d[\\d,]*(?:\\.\\d{1,2})?\\s*(?:₹|rs\\.?|inr)|\\b(?:by|for|of)\\s+(?:rs\\.?\\s*)?\\d)",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)
      // Keep authentication codes and marketing alerts out of the local finance queue.
      if (Regex(
          "\\b(otp|one.time.password|verification code|login code|payment request|request money|offer|discount|coupon|promotion|promo code|claim now|apply now|pre.approved|reward points|referral|refer a friend|refer and earn|refer now|refer bhim|invite friends?|gift voucher|prize|scratch card|spin and win|save up to|limited time|cashback awaits|win surprise|valid today only|expires today|enjoy up to|t&c apply|rate us on the experience|using code|keep your bank balance untouched)\\b",
          RegexOption.IGNORE_CASE
        ).containsMatchIn(text)
      ) {
        val hasHardTransactionMarker = Regex(
          "\\b(debited|withdrawn|spent|upi\\s*ref|ref\\s*(?:no)?|utr|rrn)\\b",
          RegexOption.IGNORE_CASE
        ).containsMatchIn(text) && !Regex("\\b(otp|verification code|one.time.password|login code)\\b", RegexOption.IGNORE_CASE).containsMatchIn(text)
        if (!hasHardTransactionMarker) return false
      }

      if (Regex("\\bcashback of\\b", RegexOption.IGNORE_CASE).containsMatchIn(text) &&
        !Regex("\\b(credited|deposited|received in)\\b", RegexOption.IGNORE_CASE).containsMatchIn(text)
      ) return false

      // Skip balance-only notifications unless an actual debit/credit movement occurred.
      val hasSettledMovement = Regex(
        "\\b(debit(?:ed)?|credit(?:ed)?|spent|received|withdrawn|deposited|refund(?:ed)?|reversed|paid|purchased|transferred)\\b",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)
      val looksBalanceOnly = Regex(
        "\\b(available balance|avl\\.?\\s*bal|closing balance|clear balance|ledger balance|balance (?:is|as on))\\b",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)
      if (looksBalanceOnly && !hasSettledMovement) return false

      val hasFinanceContext = Regex(
        "(hdfc|sbi|icici|axis|kotak|pnb|idfc|indus|yesb|federal|canara|union|au\\s*bank|paytm|gpay|google pay|phonepe|bhim|cred|amazon pay|\\b(?:bank|account|a/c|acct|upi|vpa|wallet|credit card|debit card|card|loan|emi|deposit|investment|mutual fund|fixed deposit|statement|mandate|autopay|bill|transaction|payment|transfer|refund|reversal|balance|neft|imps|rtgs|rupay|visa|mastercard|fastag|utr|rrn)\\b)",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)
      val hasFinanceEvent = Regex(
        "\\b(debit(?:ed)?|credit(?:ed)?|spent|received|withdrawn|deposited|refund(?:ed)?|reversed|paid|payment|transaction|purchase|sent|transfer(?:red)?|failed|declined|pending|initiated|processing|scheduled|due|statement|charged|charge|emi|mandate|autopay)\\b",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)

      return hasFinanceContext && hasFinanceEvent && hasAmount
    }

    fun sha256(value: String): String = MessageDigest.getInstance("SHA-256")
      .digest(value.toByteArray(Charsets.UTF_8))
      .joinToString("") { "%02x".format(it) }

    private const val GCM_IV_LENGTH = 12
    private const val GCM_TAG_BITS = 128
  }
}
