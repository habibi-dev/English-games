package com.englishquest.app

import android.app.Activity
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.webkit.WebView
import org.json.JSONObject
import java.util.Locale

/**
 * The phone's own voice. The page has no browser voice inside the app,
 * so this is what reads the words and drives the play bar to the next line.
 */
class NativeSpeaker(private val activity: Activity, private val webView: WebView) : TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = null
    private var ready = false

    fun start() {
        tts = TextToSpeech(activity, this)
    }

    override fun onInit(status: Int) {
        val engine = tts ?: return
        ready = status == TextToSpeech.SUCCESS
        if (!ready) return
        engine.language = Locale.US
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {
                if (utteranceId != null) notify(utteranceId, "start", null)
            }

            override fun onDone(utteranceId: String?) {
                if (utteranceId != null) notify(utteranceId, "end", "done")
            }

            @Deprecated("Required by the listener. minSdk is 26, so onError(id, code) is the one that runs.")
            override fun onError(utteranceId: String?) {
                if (utteranceId != null) notify(utteranceId, "end", "error")
            }

            override fun onError(utteranceId: String?, errorCode: Int) {
                if (utteranceId != null) notify(utteranceId, "end", "error")
            }

            override fun onStop(utteranceId: String?, interrupted: Boolean) {
                if (utteranceId != null) notify(utteranceId, "end", "stopped")
            }
        })
    }

    fun speak(text: String, pace: String, id: String, lang: String) {
        activity.runOnUiThread {
            val engine = tts
            if (engine == null || !ready || text.isBlank() || id.toLongOrNull() == null) {
                notify(id, "end", "error")
                return@runOnUiThread
            }
            val locale = if (lang.lowercase().startsWith("fa")) Locale("fa", "IR") else Locale.US
            engine.setLanguage(locale)
            engine.setSpeechRate(if (pace == "slow") 0.55f else 0.9f)
            if (engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) == TextToSpeech.ERROR) {
                notify(id, "end", "error")
            }
        }
    }

    fun stop() {
        activity.runOnUiThread { tts?.stop() }
    }

    fun shutdown() {
        tts?.stop()
        tts?.shutdown()
        tts = null
        ready = false
    }

    private fun notify(id: String, method: String, reason: String?) {
        val safeId = id.toLongOrNull() ?: return
        val call = if (reason == null) {
            "window.__egqNativeSpeak&&window.__egqNativeSpeak.$method($safeId)"
        } else {
            "window.__egqNativeSpeak&&window.__egqNativeSpeak.$method($safeId,${JSONObject.quote(reason)})"
        }
        activity.runOnUiThread { webView.evaluateJavascript(call, null) }
    }
}
