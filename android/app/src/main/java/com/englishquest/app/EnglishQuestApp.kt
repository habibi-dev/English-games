package com.englishquest.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build

class EnglishQuestApp : Application() {
    override fun onCreate() {
        super.onCreate()
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = getSystemService(NotificationManager::class.java)
        // Drop the old default-sound channel so only the custom chime channel remains.
        manager.deleteNotificationChannel("practice")
        val sound = Uri.parse("android.resource://$packageName/${R.raw.practice_chime}")
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        val channel = NotificationChannel(
            ReminderScheduler.CHANNEL_ID,
            getString(R.string.reminder_channel),
            NotificationManager.IMPORTANCE_HIGH,
        ).apply {
            description = getString(R.string.reminder_body)
            setSound(sound, attrs)
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 120, 80, 120)
        }
        manager.createNotificationChannel(channel)
        val comeback = NotificationChannel(
            ComebackScheduler.CHANNEL_ID,
            getString(R.string.comeback_channel),
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply {
            description = getString(R.string.comeback_body_default)
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 80, 60, 80)
        }
        manager.createNotificationChannel(comeback)
    }
}
