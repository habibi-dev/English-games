package com.englishquest.app

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/** Fires the same reminder when an exact alarm is not available. */
class ReminderWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        NotificationShower.show(applicationContext)
        ReminderScheduler.cancel(applicationContext)
        return Result.success()
    }
}
