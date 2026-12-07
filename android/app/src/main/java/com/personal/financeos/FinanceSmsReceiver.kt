package com.personal.financeos

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import org.json.JSONObject

class FinanceSmsReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

    try {
      val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        ?.filterNotNull()
        .orEmpty()
      if (messages.isEmpty()) return

      val sender = messages.firstOrNull()?.originatingAddress.orEmpty().trim()
      val text = messages.sortedBy { it.timestampMillis }
        .joinToString(separator = "") { it.messageBody.orEmpty() }
        .trim()
      if (text.isBlank()) return
      val appCtx = context.applicationContext
      if (!FinanceNotificationListenerService.isSenderAllowed(appCtx, sender, "android.sms")) return
      if (!FinanceNotificationListenerService.looksLikeTransaction(sender, text)) return

      val postedAt = messages.minOfOrNull { it.timestampMillis } ?: System.currentTimeMillis()
      val normalized = text.lowercase().replace(Regex("\\s+"), " ").trim()
      val refToken = FinanceNotificationListenerService.extractReferenceToken(text)
      val minuteBucket = postedAt / 60_000L
      val idSeed = if (!refToken.isNullOrBlank()) {
        "sms|ref|$sender|$refToken"
      } else {
        "sms|$sender|$minuteBucket|$normalized"
      }
      val id = FinanceNotificationListenerService.sha256(idSeed)
      val item = JSONObject()
        .put("id", id)
        .put("packageName", "android.sms")
        .put("title", sender.take(FinanceNotificationListenerService.MAX_TITLE_LENGTH))
        .put("text", text.take(FinanceNotificationListenerService.MAX_BODY_LENGTH))
        .put("postedAt", postedAt)

      FinanceNotificationListenerService.updateCaptured(appCtx) { current ->
        val duplicate = FinanceNotificationListenerService.isDuplicateEntry(
          current = current,
          id = id,
          packageName = "android.sms",
          title = sender,
          body = text,
          postedAt = postedAt,
          refToken = refToken
        )
        if (duplicate) {
          current
        } else {
          current.put(item)
          val start = (current.length() - FinanceNotificationListenerService.MAX_CAPTURED_NOTIFICATIONS).coerceAtLeast(0)
          org.json.JSONArray().also { limited ->
            for (index in start until current.length()) limited.put(current.getJSONObject(index))
          }
        }
      }
    } catch (_: Exception) {
      // Do not discard the incoming SMS or disturb the existing encrypted capture queue.
    }
  }
}
