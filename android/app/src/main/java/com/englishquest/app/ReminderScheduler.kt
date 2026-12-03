package com.englishquest.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

/**
 * One local reminder. An exact alarm is used when Android allows it, so a short test fires on time.
 * Otherwise WorkManager holds the same reminder and still fires after the phone sleeps or reboots.
 */
object ReminderScheduler {
    // New id when the sound or look of the channel changes; Android keeps the first settings forever.
    const val CHANNEL_ID = "practice_chime"
    const val ACTION_FIRE = "com.englishquest.app.REMIND"
    private const val PREFS = "practice_reminder"
    private const val KEY_AT = "at"
    private const val KEY_ASKED_EXACT = "asked_exact"
    private const val WORK = "practice-reminder"
    private const val REQUEST = 42
    private const val MAX_AHEAD_MS = 400L * 24 * 60 * 60 * 1000

    fun schedule(context: Context, atMillis: Long) {
        val now = System.currentTimeMillis()
        if (atMillis > now + MAX_AHEAD_MS) return
        save(context, atMillis)
        if (atMillis <= now + 1_500L) {
            cancelAlarm(context)
            cancelWork(context)
            NotificationShower.show(context)
            save(context, 0L)
            return
        }
        if (scheduleExact(context, atMillis)) {
            cancelWork(context)
            return
        }
        cancelAlarm(context)
        val delay = atMillis - now
        val request = OneTimeWorkRequestBuilder<ReminderWorker>()
            .setInitialDelay(delay, TimeUnit.MILLISECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(WORK, ExistingWorkPolicy.REPLACE, request)
    }

    /**
     * Android 14 and later do not allow an exact alarm until the learner turns on Alarms & reminders.
     * Asked once, from a practice reminder, so the notification can arrive at the practice time.
     */
    fun askExactOnce(context: Context) {
        if (Build.VERSION.SDK_INT < 31) return
        val alarm = context.getSystemService(AlarmManager::class.java) ?: return
        if (alarm.canScheduleExactAlarms()) return
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (prefs.getBoolean(KEY_ASKED_EXACT, false)) return
        prefs.edit().putBoolean(KEY_ASKED_EXACT, true).apply()
        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
            data = Uri.parse("package:${context.packageName}")
        }
        if (context !is android.app.Activity) intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            Toast.makeText(context, "Allow alarms so the practice reminder arrives on time.", Toast.LENGTH_LONG).show()
            context.startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            // This phone has no alarms screen. The reminder still waits with WorkManager.
        }
    }

    fun cancel(context: Context) {
        save(context, 0L)
        cancelAlarm(context)
        cancelWork(context)
    }

    fun restore(context: Context) {
        val at = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(KEY_AT, 0L)
        if (at > System.currentTimeMillis()) schedule(context, at)
    }

    private fun scheduleExact(context: Context, atMillis: Long): Boolean {
        val alarm = context.getSystemService(AlarmManager::class.java) ?: return false
        val canExact = Build.VERSION.SDK_INT < 31 || alarm.canScheduleExactAlarms()
        if (!canExact) return false
        return try {
            alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMillis, pending(context))
            true
        } catch (_: SecurityException) {
            false
        }
    }

    private fun cancelAlarm(context: Context) {
        val alarm = context.getSystemService(AlarmManager::class.java) ?: return
        alarm.cancel(pending(context))
    }

    private fun cancelWork(context: Context) {
        WorkManager.getInstance(context).cancelUniqueWork(WORK)
    }

    private fun pending(context: Context): PendingIntent {
        val intent = Intent(context, ReminderReceiver::class.java).setAction(ACTION_FIRE)
        return PendingIntent.getBroadcast(
            context,
            REQUEST,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun save(context: Context, atMillis: Long) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putLong(KEY_AT, atMillis)
            .apply()
    }
}
