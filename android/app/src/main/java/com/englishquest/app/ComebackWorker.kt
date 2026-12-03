package com.englishquest.app

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/** Fires the comeback nudge when an exact alarm is not available. */
class ComebackWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        ComebackNotificationShower.show(applicationContext)
        ComebackScheduler.cancel(applicationContext)
        return Result.success()
    }
}