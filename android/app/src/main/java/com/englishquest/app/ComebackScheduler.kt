package com.englishquest.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

/** One motivational nudge when the learner has not opened the app for a few days. */
object ComebackScheduler {
    const val CHANNEL_ID = "comeback_chime"
    const val ACTION_FIRE = "com.englishquest.app.COMEBACK"
    private const val PREFS = "comeback_nudge"
    private const val KEY_AT = "at"
    private const val WORK = "comeback-nudge"
    private const val REQUEST = 43
    private const val MAX_AHEAD_MS = 400L * 24 * 60 * 60 * 1000

    /** Fires after the learner leaves the app and does not return within this window. */
    const val INACTIVE_MS = 2L * 24 * 60 * 60 * 1000

    fun schedule(context: Context, atMillis: Long) {
        val now = System.currentTimeMillis()
        if (atMillis > now + MAX_AHEAD_MS) return
        save(context, atMillis)
        if (atMillis <= now + 1_500L) {
            cancelAlarm(context)
            cancelWork(context)
            ComebackNotificationShower.show(context)
            save(context, 0L)
            return
        }
        if (scheduleExact(context, atMillis)) {
            cancelWork(context)
            return
        }
        cancelAlarm(context)
        val delay = atMillis - now
        val request = OneTimeWorkRequestBuilder<ComebackWorker>()
            .setInitialDelay(delay, TimeUnit.MILLISECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(WORK, ExistingWorkPolicy.REPLACE, request)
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
        val intent = Intent(context, ComebackReceiver::class.java).setAction(ACTION_FIRE)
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