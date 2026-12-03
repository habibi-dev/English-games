package com.englishquest.app

import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.net.ConnectivityManager
import android.os.Build
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.webkit.WebView
import org.json.JSONObject
import java.util.Locale

/**
 * Reads with Google's natural English voice when that engine is installed.
 * The plain system voice is only the fallback.
 */
class NativeSpeaker(private val activity: Activity, private val webView: WebView) : TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = null
    private var ready = false
    private var usingGoogle = false
    private var englishVoice: Voice? = null

    fun start() {
        usingGoogle = isInstalled(GOOGLE_TTS)
        tts = if (usingGoogle) TextToSpeech(activity, this, GOOGLE_TTS) else TextToSpeech(activity, this)
    }

    override fun onInit(status: Int) {
        if (status != TextToSpeech.SUCCESS) {
            if (usingGoogle) {
                usingGoogle = false
                tts?.shutdown()
                tts = TextToSpeech(activity, this)
            }
            return
        }
        val engine = tts ?: return
        ready = true
        engine.setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build(),
        )
        engine.language = Locale.US
        englishVoice = naturalEnglishVoice(engine)
        englishVoice?.let { engine.voice = it }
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
            if (lang.lowercase().startsWith("fa")) {
                engine.language = Locale("fa", "IR")
            } else {
                englishVoice?.let { engine.voice = it } ?: run { engine.language = Locale.US }
            }
            // 1.0 is the engine's natural speed. Slow is only for the slow button.
            engine.setSpeechRate(if (pace == "slow") 0.55f else 1.0f)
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
        englishVoice = null
    }

    private fun naturalEnglishVoice(engine: TextToSpeech): Voice? {
        val online = online()
        val voices = engine.voices.orEmpty().filter { voice ->
            voice.locale.language.equals("en", ignoreCase = true) &&
                voice.locale.country.equals("US", ignoreCase = true) &&
                !voice.features.orEmpty().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) &&
                (online || !voice.isNetworkConnectionRequired)
        }
        return voices.maxWithOrNull(
            compareBy<Voice> { it.quality }
                .thenBy { if (it.isNetworkConnectionRequired) 1 else 0 },
        )
    }

    private fun online(): Boolean {
        val manager = activity.getSystemService(ConnectivityManager::class.java) ?: return true
        return manager.activeNetwork != null
    }

    private fun isInstalled(packageName: String): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= 33) {
                activity.packageManager.getPackageInfo(packageName, PackageManager.PackageInfoFlags.of(0))
            } else {
                @Suppress("DEPRECATION")
                activity.packageManager.getPackageInfo(packageName, 0)
            }
            true
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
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

    companion object {
        private const val GOOGLE_TTS = "com.google.android.tts"
    }
}
