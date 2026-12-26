package com.personal.financeos

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

class FinanceVoiceScheduleReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action
    if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
      rescheduleAll(context)
      return
    }

    val scheduleId = intent.getStringExtra(EXTRA_SCHEDULE_ID).orEmpty()
    val label = intent.getStringExtra(EXTRA_LABEL).orEmpty().ifBlank { "Scheduled Listening" }
    val boundary = intent.getStringExtra(EXTRA_BOUNDARY).orEmpty()

    when (boundary) {
      "start" -> {
        // Respect Android 14+ (API 34+) background microphone foreground service restriction:
        // attempt start only where permitted, otherwise notify user cleanly to start listening in 1 tap.
        var started = false
        if (Build.VERSION.SDK_INT < 34) {
          try {
            val svc = Intent(context, FinanceVoiceForegroundService::class.java).apply {
              this.action = FinanceVoiceForegroundService.ACTION_START
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
              context.startForegroundService(svc)
            } else {
              context.startService(svc)
            }
            started = true
          } catch (_: Exception) {
            started = false
          }
        }
        if (!started) {
          postSchedulePromptNotification(context, label)
          recordScheduleLog(context, scheduleId, label, "prompted_user", "Android background mic policy requires tapping Start notification.")
        } else {
          recordScheduleLog(context, scheduleId, label, "started", "Started scheduled background voice window.")
        }
        rescheduleAll(context)
      }
      "end" -> {
        try {
          val svc = Intent(context, FinanceVoiceForegroundService::class.java).apply {
            this.action = FinanceVoiceForegroundService.ACTION_STOP
          }
          context.startService(svc)
        } catch (_: Exception) {
        }
        val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        mgr?.cancel(FinanceVoiceForegroundService.REMINDER_NOTIFICATION_ID)
        recordScheduleLog(context, scheduleId, label, "ended", "Ended scheduled voice window.")
        rescheduleAll(context)
      }
    }
  }

  private fun postSchedulePromptNotification(context: Context, label: String) {
    FinanceVoiceForegroundService.createNotificationChannel(context)
    val openIntent = Intent(
      Intent.ACTION_VIEW,
      Uri.parse("financeos://voice-background?autostart=1"),
      context,
      MainActivity::class.java
    ).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }

    val openPending = PendingIntent.getActivity(
      context,
      4120,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val notification = NotificationCompat.Builder(context, FinanceVoiceForegroundService.CHANNEL_ID)
      .setContentTitle("Voice Schedule Ready: $label")
      .setContentText("Tap to open FinanceOS and start background listening safely.")
      .setSmallIcon(R.drawable.ic_stat_financeos_mic)
      .setAutoCancel(true)
      .setContentIntent(openPending)
      .build()

    val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
    mgr?.notify(FinanceVoiceForegroundService.REMINDER_NOTIFICATION_ID, notification)
  }

  companion object {
    const val EXTRA_SCHEDULE_ID = "schedule_id"
    const val EXTRA_LABEL = "schedule_label"
    const val EXTRA_BOUNDARY = "schedule_boundary"
    private const val PREFS = "financeos_voice_schedules_v1"
    private const val KEY_SCHEDULES = "schedules_json"
    private const val KEY_LOGS = "schedule_logs_json"
    private const val KEY_ACTIVE_ALARM_IDS = "active_alarm_ids_v1"

    fun saveSchedules(context: Context, schedulesJson: String) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_SCHEDULES, schedulesJson)
        .apply()
      rescheduleAll(context)
    }

    fun getScheduleLogs(context: Context): JSONArray {
      val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getString(KEY_LOGS, "[]")
        .orEmpty()
      return try {
        JSONArray(raw)
      } catch (_: Exception) {
        JSONArray()
      }
    }

    @Synchronized
    fun recordScheduleLog(context: Context, scheduleId: String, label: String, event: String, note: String) {
      val current = getScheduleLogs(context)
      val next = JSONArray()
      next.put(
        JSONObject()
          .put("id", "slog-${System.currentTimeMillis()}")
          .put("scheduleId", scheduleId)
          .put("label", label)
          .put("event", event)
          .put("note", note)
          .put("timestamp", System.currentTimeMillis())
      )
      for (i in 0 until current.length().coerceAtMost(49)) {
        next.put(current.getJSONObject(i))
      }
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_LOGS, next.toString())
        .apply()
    }

    fun rescheduleAll(context: Context) {
      val alarmMgr = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val raw = prefs.getString(KEY_SCHEDULES, "[]").orEmpty()
      val arr = try {
        JSONArray(raw)
      } catch (_: Exception) {
        return
      }

      val previousIds = try {
        val prevArr = JSONArray(prefs.getString(KEY_ACTIVE_ALARM_IDS, "[]").orEmpty())
        (0 until prevArr.length()).mapNotNull { prevArr.optString(it).takeIf(String::isNotBlank) }.toSet()
      } catch (_: Exception) {
        emptySet()
      }
      val activeIds = mutableListOf<String>()

      fun buildBoundaryPending(id: String, label: String, boundary: String): PendingIntent {
        val requestCode = ("$boundary:$id").hashCode() and 0x7fffffff
        return PendingIntent.getBroadcast(
          context,
          requestCode,
          Intent(context, FinanceVoiceScheduleReceiver::class.java).apply {
            putExtra(EXTRA_SCHEDULE_ID, id)
            putExtra(EXTRA_LABEL, label)
            putExtra(EXTRA_BOUNDARY, boundary)
          },
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      }

      val seenCurrentIds = mutableSetOf<String>()
      for (i in 0 until arr.length()) {
        val item = arr.optJSONObject(i) ?: continue
        val id = item.optString("id")
        if (id.isBlank()) continue
        seenCurrentIds.add(id)
        val label = item.optString("label")
        val enabled = item.optBoolean("enabled", false)
        val startPending = buildBoundaryPending(id, label, "start")
        val endPending = buildBoundaryPending(id, label, "end")

        if (!enabled) {
          alarmMgr.cancel(startPending)
          alarmMgr.cancel(endPending)
          continue
        }

        val startHour = item.optInt("startHour", 9).coerceIn(0, 23)
        val startMinute = item.optInt("startMinute", 0).coerceIn(0, 59)
        val endHour = item.optInt("endHour", 18).coerceIn(0, 23)
        val endMinute = item.optInt("endMinute", 0).coerceIn(0, 59)
        val daysArr = item.optJSONArray("daysOfWeek")
        val allowedJsDays = if (daysArr != null && daysArr.length() > 0) {
          (0 until daysArr.length()).map { daysArr.optInt(it, -1) }.filter { it in 0..6 }.toSet()
        } else {
          emptySet()
        }

        val nextStartMs = nextOccurrenceMillis(startHour, startMinute, allowedJsDays)
        val startMinutesTotal = startHour * 60 + startMinute
        val endMinutesTotal = endHour * 60 + endMinute
        val nextEndMs = if (endMinutesTotal <= startMinutesTotal) {
          nextStartMs + ((24 * 60 - startMinutesTotal + endMinutesTotal) * 60_000L)
        } else {
          nextStartMs + ((endMinutesTotal - startMinutesTotal) * 60_000L)
        }
        try {
          alarmMgr.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextStartMs, startPending)
          alarmMgr.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextEndMs, endPending)
        } catch (_: SecurityException) {
          alarmMgr.set(AlarmManager.RTC_WAKEUP, nextStartMs, startPending)
          alarmMgr.set(AlarmManager.RTC_WAKEUP, nextEndMs, endPending)
        }
        activeIds.add(id)
      }

      for (staleId in previousIds) {
        if (staleId !in seenCurrentIds) {
          alarmMgr.cancel(buildBoundaryPending(staleId, "", "start"))
          alarmMgr.cancel(buildBoundaryPending(staleId, "", "end"))
        }
      }

      prefs.edit().putString(KEY_ACTIVE_ALARM_IDS, JSONArray(activeIds).toString()).apply()
    }

    private fun nextOccurrenceMillis(hour: Int, minute: Int, allowedJsDays: Set<Int>): Long {
      val now = Calendar.getInstance()
      val target = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
        set(Calendar.MINUTE, minute.coerceIn(0, 59))
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        if (timeInMillis <= now.timeInMillis) {
          add(Calendar.DAY_OF_YEAR, 1)
        }
      }
      if (allowedJsDays.isNotEmpty()) {
        for (offset in 0..7) {
          val jsDay = target.get(Calendar.DAY_OF_WEEK) - 1 // Calendar.SUNDAY=1 -> JS 0
          if (jsDay in allowedJsDays) {
            break
          }
          target.add(Calendar.DAY_OF_YEAR, 1)
        }
      }
      return target.timeInMillis
    }
  }
}
