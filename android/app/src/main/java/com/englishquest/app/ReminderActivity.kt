package com.englishquest.app

import android.app.Activity
import android.os.Bundle

/**
 * The site opens englishquest://reminder?at=... after a practice.
 * This screen sets the alarm and closes at once, so the lesson stays on screen.
 */
class ReminderActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val at = intent?.data?.getQueryParameter("at")?.toLongOrNull()
        when {
            at == null || at <= 0L -> ReminderScheduler.cancel(this)
            else -> ReminderScheduler.schedule(this, at)
        }
        finish()
    }
}
