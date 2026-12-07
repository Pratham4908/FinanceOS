package com.personal.financeos

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

class FinanceVoiceScheduleReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action
    if (action == Intent.ACTION_BOOT_COMPLETED) {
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
        val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        mgr.cancel(FinanceVoiceForegroundService.REMINDER_NOTIFICATION_ID)
        recordScheduleLog(context, scheduleId, label, "ended", "Ended scheduled voice window.")
        rescheduleAll(context)
      }
    }
  }

  private fun postSchedulePromptNotification(context: Context, label: String) {
    FinanceVoiceForegroundService.createNotificationChannel(context)
    val openIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    } ?: Intent(context, MainActivity::class.java)

    val openPending = PendingIntent.getActivity(
      context,
      4120,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val notification = NotificationCompat.Builder(context, FinanceVoiceForegroundService.CHANNEL_ID)
      .setContentTitle("Voice Schedule Ready: $label")
      .setContentText("Tap to open FinanceOS and start background listening safely.")
      .setSmallIcon(R.mipmap.ic_launcher)
      .setAutoCancel(true)
      .setContentIntent(openPending)
      .build()

    val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    mgr.notify(FinanceVoiceForegroundService.REMINDER_NOTIFICATION_ID, notification)
  }

  companion object {
    const val EXTRA_SCHEDULE_ID = "schedule_id"
    const val EXTRA_LABEL = "schedule_label"
    const val EXTRA_BOUNDARY = "schedule_boundary"
    private const val PREFS = "financeos_voice_schedules_v1"
    private const val KEY_SCHEDULES = "schedules_json"
    private const val KEY_LOGS = "schedule_logs_json"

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
      val alarmMgr = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getString(KEY_SCHEDULES, "[]")
        .orEmpty()
      val arr = try {
        JSONArray(raw)
      } catch (_: Exception) {
        return
      }

      for (i in 0 until arr.length()) {
        val item = arr.optJSONObject(i) ?: continue
        val id = item.optString("id")
        val label = item.optString("label")
        val enabled = item.optBoolean("enabled", false)
        val startRequest = ("start:$id").hashCode()
        val endRequest = ("end:$id").hashCode()

        val startPending = PendingIntent.getBroadcast(
          context,
          startRequest,
          Intent(context, FinanceVoiceScheduleReceiver::class.java).apply {
            putExtra(EXTRA_SCHEDULE_ID, id)
            putExtra(EXTRA_LABEL, label)
            putExtra(EXTRA_BOUNDARY, "start")
          },
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val endPending = PendingIntent.getBroadcast(
          context,
          endRequest,
          Intent(context, FinanceVoiceScheduleReceiver::class.java).apply {
            putExtra(EXTRA_SCHEDULE_ID, id)
            putExtra(EXTRA_LABEL, label)
            putExtra(EXTRA_BOUNDARY, "end")
          },
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        if (!enabled) {
          alarmMgr.cancel(startPending)
          alarmMgr.cancel(endPending)
          continue
        }

        val startHour = item.optInt("startHour", 9)
        val startMinute = item.optInt("startMinute", 0)
        val endHour = item.optInt("endHour", 18)
        val endMinute = item.optInt("endMinute", 0)

        val nextStartMs = nextOccurrenceMillis(startHour, startMinute)
        val nextEndMs = nextOccurrenceMillis(endHour, endMinute)
        alarmMgr.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextStartMs, startPending)
        alarmMgr.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextEndMs, endPending)
      }
    }

    private fun nextOccurrenceMillis(hour: Int, minute: Int): Long {
      val now = Calendar.getInstance()
      val target = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, hour)
        set(Calendar.MINUTE, minute)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        if (timeInMillis <= now.timeInMillis) {
          add(Calendar.DAY_OF_YEAR, 1)
        }
      }
      return target.timeInMillis
    }
  }
}
