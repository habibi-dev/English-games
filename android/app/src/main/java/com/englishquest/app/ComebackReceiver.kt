package com.englishquest.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ComebackReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent?.action != ComebackScheduler.ACTION_FIRE) return
        ComebackNotificationShower.show(context)
        ComebackScheduler.cancel(context)
    }
}