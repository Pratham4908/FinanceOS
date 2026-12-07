package com.personal.financeos

import android.app.Notification
import android.content.ComponentName
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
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
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
    val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()?.trim().orEmpty()
    val plainText = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
    val subText = extras.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString()?.trim().orEmpty()
    val body = buildString {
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
    }.trim()
    if (body.isBlank() || !looksLikeTransaction(title, body)) return

    try {
      val postedAt = sbn.postTime
      val contentFingerprint = sha256("${sbn.packageName}|$title|$body")
      if (isRecentDuplicateFingerprint(contentFingerprint, postedAt)) return
      val id = sha256("${sbn.packageName}|${sbn.key}|$postedAt|$title|$body")
      val item = JSONObject()
        .put("id", id)
        .put("packageName", sbn.packageName)
        .put("title", title.take(MAX_TITLE_LENGTH))
        .put("text", body.take(MAX_BODY_LENGTH))
        .put("postedAt", postedAt)
      updateCaptured(this) { current ->
        val duplicate = (0 until current.length()).any { index ->
          val existing = current.optJSONObject(index)
          if (existing?.optString("id") == id) return@any true
          val existingPkg = existing?.optString("packageName").orEmpty()
          val existingTitle = existing?.optString("title").orEmpty()
          val existingText = existing?.optString("text").orEmpty()
          val existingAt = existing?.optLong("postedAt", 0L) ?: 0L
          existingPkg == sbn.packageName &&
            existingTitle == title.take(MAX_TITLE_LENGTH) &&
            existingText == body.take(MAX_BODY_LENGTH) &&
            kotlin.math.abs(postedAt - existingAt) < CONTENT_DEDUPE_WINDOW_MS
        }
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
    } catch (_: Exception) {
      // Preserve the existing encrypted queue if it cannot be read or rewritten.
    }
  }

  companion object {
    const val PREFERENCES_NAME = "financeos_notification_capture"
    const val CAPTURED_NOTIFICATIONS_KEY = "captured_notifications_v1"
    const val MAX_CAPTURED_NOTIFICATIONS = 300
    const val MAX_TITLE_LENGTH = 180
    const val MAX_BODY_LENGTH = 1600
    private const val KEY_ALIAS = "FinanceOS.NotificationCapture.AES"
    private const val CONTENT_DEDUPE_WINDOW_MS = 60_000L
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

    fun looksLikeTransaction(title: String, body: String): Boolean {
      val text = "$title $body".lowercase()
      val hasAmount = Regex("(?:(?:₹|rs\\.?|inr)\\s*\\d|\\bby\\s+(?:rs\\.?\\s*)?\\d)", RegexOption.IGNORE_CASE).containsMatchIn(text)
      // Keep authentication codes and marketing alerts out of the local finance queue.
      // Failed, pending, reversed, and due alerts are retained for review, but the JS parser
      // still refuses to post them as completed ledger transactions.
      if (Regex(
          "\\b(otp|one.time.password|verification code|login code|payment request|request money|offer|discount|coupon|promotion|promo code|claim now|apply now|pre.approved|reward points|referral|refer a friend|refer and earn|refer now|refer bhim|invite friends?|gift voucher|prize|scratch card|spin and win|save up to|limited time|cashback awaits|win surprise|valid today only|expires today|enjoy up to|t&c apply|rate us on the experience|using code|keep your bank balance untouched)\\b",
          RegexOption.IGNORE_CASE
        ).containsMatchIn(text)
      ) {
        val hasHardTransactionMarker = Regex(
          "\\b(debited|withdrawn|spent|upi\\s*ref|ref\\s*(?:no)?|utr|rrn|a/c|acct)\\b",
          RegexOption.IGNORE_CASE
        ).containsMatchIn(text)
        if (!hasHardTransactionMarker) return false
      }

      if (Regex("\\bcashback of\\b", RegexOption.IGNORE_CASE).containsMatchIn(text) &&
        !Regex("\\b(credited|deposited|received in)\\b", RegexOption.IGNORE_CASE).containsMatchIn(text)
      ) return false

      val hasFinanceContext = Regex(
        "\\b(bank|account|a/c|acct|upi|vpa|wallet|credit card|debit card|card|loan|emi|deposit|investment|mutual fund|fixed deposit|statement|mandate|autopay|bill|transaction|payment|transfer|refund|balance|gpay|google pay|phonepe|paytm|bhim|cred|amazon pay|hdfc|sbi|icici|axis|kotak|neft|imps|rtgs|rupay|visa|mastercard|fastag)\\b",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)
      val hasFinanceEvent = Regex(
        "\\b(debit(?:ed)?|credit(?:ed)?|spent|received|withdrawn|deposited|refund(?:ed)?|paid|payment|transaction|purchase|sent|transfer(?:red)?|failed|declined|pending|initiated|processing|scheduled|reversed|due|statement|balance|charged|charge|emi|mandate|autopay)\\b",
        RegexOption.IGNORE_CASE
      ).containsMatchIn(text)

      return hasFinanceEvent && (hasAmount || hasFinanceContext)
    }

    fun sha256(value: String): String = MessageDigest.getInstance("SHA-256")
      .digest(value.toByteArray(Charsets.UTF_8))
      .joinToString("") { "%02x".format(it) }

    private const val GCM_IV_LENGTH = 12
    private const val GCM_TAG_BITS = 128
  }
}
