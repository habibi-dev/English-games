package com.englishquest.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.ValueCallback
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.PermissionRequest
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import java.util.Locale

/**
 * Standalone shell. The pages, scripts and styles are inside the app.
 * Lesson JSON is loaded by the page from GitHub.
 * The window behaves like a normal Android app: its own splash, no browser
 * chrome, and the page draws under the status bar and the gesture bar.
 */
class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var speaker: NativeSpeaker
    private val appUpdate = AppUpdate(this)
    private var pendingExport: String? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pageLoaded = false
    private var gotInsets = false
    private var insetsApplied = false
    private var splashDone = false
    private var safeTop = 0
    private var safeBottom = 0
    private var safeLeft = 0
    private var safeRight = 0
    private var keyboardPx = 0
    private var openPractice = false

    /** System "save as" dialog for a progress export from the page. */
    private val exportLauncher = registerForActivityResult(ActivityResultContracts.CreateDocument("text/plain")) { uri ->
        val text = pendingExport
        pendingExport = null
        if (text == null || uri == null) return@registerForActivityResult
        val saved = try {
            contentResolver.openOutputStream(uri)?.use { stream ->
                stream.write(text.toByteArray(Charsets.UTF_8))
            }
            true
        } catch (_: Exception) {
            false
        }
        Toast.makeText(
            this,
            if (saved) "File saved." else "Could not save the file.",
            Toast.LENGTH_SHORT,
        ).show()
    }

    /** WebView file picker (import / choose a file). */
    private val openDocumentLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val callback = fileCallback
        fileCallback = null
        val uri = result.data?.data
        if (result.resultCode == RESULT_OK && uri != null) callback?.onReceiveValue(arrayOf(uri))
        else callback?.onReceiveValue(null)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        splash.setKeepOnScreenCondition { !pageLoaded || !insetsApplied }
        super.onCreate(savedInstanceState)
        if ((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true)
        }
        askForPermissions()
        openPractice = intent?.getBooleanExtra(EXTRA_OPEN_PRACTICE, false) == true
        // Back climbs parent screens in the page; only leaves the app at the root.
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (!::webView.isInitialized) {
                        finish()
                        return
                    }
                    webView.evaluateJavascript(
                        "(function(){try{return !!(window.__egqAppBack&&window.__egqAppBack());}catch(e){return false;}})()",
                    ) { result ->
                        if (result != "true") finish()
                    }
                }
            },
        )

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this)
        setContentView(webView)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= 29) {
            window.isStatusBarContrastEnforced = false
            window.isNavigationBarContrastEnforced = false
        }
        val bars = WindowCompat.getInsetsController(window, webView)
        bars.isAppearanceLightStatusBars = false
        bars.isAppearanceLightNavigationBars = true

        webView.setBackgroundColor(0xFFF4F6FB.toInt())
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        if (Build.VERSION.SDK_INT >= 26) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true)
        }
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        webView.isFocusable = true
        webView.isFocusableInTouchMode = true

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            allowFileAccess = false
            allowContentAccess = true
            if (Build.VERSION.SDK_INT >= 33) {
                isAlgorithmicDarkeningAllowed = false
            } else if (Build.VERSION.SDK_INT >= 29) {
                @Suppress("DEPRECATION")
                forceDark = WebSettings.FORCE_DARK_OFF
            }
        }

        speaker = NativeSpeaker(this, webView)
        speaker.start()
        webView.addJavascriptInterface(AndroidBridge(this, speaker), "EnglishQuestNative")
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?,
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                val intent = params?.createIntent() ?: Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "text/plain"
                }
                return try {
                    openDocumentLauncher.launch(intent)
                    true
                } catch (_: ActivityNotFoundException) {
                    fileCallback = null
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest) {
                val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (!wantsAudio) {
                    request.deny()
                    return
                }
                if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED
                ) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                } else {
                    request.deny()
                }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (!request.isForMainFrame) return false
                val uri = request.url ?: return false
                if (uri.scheme == "https" && uri.host == "appassets.androidplatform.net") return false
                if (uri.scheme == "about" || uri.scheme == "data" || uri.scheme == "blob") return false
                openOutside(uri)
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                pageLoaded = true
                pushInsets()
                if (openPractice && url?.contains("index.html") == true) {
                    openPractice = false
                    openPracticeScreen()
                }
            }
        }
        ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
            val system = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            val cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
            safeTop = maxOf(system.top, cutout.top)
            safeLeft = maxOf(system.left, cutout.left)
            safeRight = maxOf(system.right, cutout.right)
            safeBottom = if (ime > 0) 0 else maxOf(system.bottom, cutout.bottom)
            keyboardPx = ime
            gotInsets = true
            view.setPadding(0, 0, 0, 0)
            pushInsets()
            WindowInsetsCompat.CONSUMED
        }
        ViewCompat.requestApplyInsets(webView)
        // Never leave the splash up if insets or the page are slow to arrive.
        webView.postDelayed({
            pageLoaded = true
            insetsApplied = true
            showUpdateAfterSplash()
        }, 2500)

        if (savedInstanceState == null) {
            webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html?shell=android")
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    private fun pushInsets() {
        if (!::webView.isInitialized || !pageLoaded) return
        val top = cssPx(safeTop)
        val bottom = cssPx(safeBottom)
        val left = cssPx(safeLeft)
        val right = cssPx(safeRight)
        val keyboard = cssPx(keyboardPx)
        val js = """
            document.documentElement.style.setProperty('--egq-safe-top','$top');
            document.documentElement.style.setProperty('--egq-safe-bottom','$bottom');
            document.documentElement.style.setProperty('--egq-safe-left','$left');
            document.documentElement.style.setProperty('--egq-safe-right','$right');
            document.documentElement.style.setProperty('--egq-keyboard','$keyboard');
            (function(){
              var el = document.activeElement;
              if (!el || !el.scrollIntoView) return;
              var tag = (el.tagName || '').toLowerCase();
              if (tag !== 'input' && tag !== 'textarea' && !el.isContentEditable) return;
              setTimeout(function(){ el.scrollIntoView({block:'nearest', inline:'nearest'}); }, 50);
            })();
        """.trimIndent()
        webView.evaluateJavascript(js) {
            if (gotInsets) insetsApplied = true
            showUpdateAfterSplash()
        }
    }

    /** Asks the page to show the update card. Retries until the page script is ready. */
    fun showUpdateOffer(versionName: String, versionCode: Long, attempt: Int) {
        if (!::webView.isInitialized) return
        val name = org.json.JSONObject.quote(versionName)
        val js = "(function(){if(window.egqOfferUpdate){window.egqOfferUpdate($name,$versionCode);return true;}return false;})()"
        webView.evaluateJavascript(js) { result ->
            if (result == "true") return@evaluateJavascript
            if (attempt >= 20) {
                appUpdate.offerFailed()
                return@evaluateJavascript
            }
            webView.postDelayed({ showUpdateOffer(versionName, versionCode, attempt + 1) }, 300)
        }
    }

    fun acceptAppUpdate() = appUpdate.acceptFromPage()

    fun skipAppUpdate(code: String) = appUpdate.skipFromPage(code)

    /** The update question must wait until the splash screen is gone, or it is shown behind it and lost. */
    private fun showUpdateAfterSplash() {
        if (splashDone || !pageLoaded || !insetsApplied) return
        splashDone = true
        window.decorView.post { appUpdate.check() }
    }

    private fun cssPx(px: Int): String {
        val value = px / resources.displayMetrics.density
        return String.format(Locale.US, "%.2fpx", value)
    }

    /** A link that is not part of the app opens outside it, never as a page inside the app. */
    private fun openOutside(uri: Uri) {
        val intent = if (uri.scheme == "intent") {
            try {
                Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
            } catch (_: Exception) {
                return
            }
        } else {
            Intent(Intent.ACTION_VIEW, uri)
        }
        try {
            startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            // Nothing on the phone handles this link.
        }
    }

    fun startExport(name: String, content: String) {
        pendingExport = content
        val safe = name.substringAfterLast('/').substringAfterLast('\\').ifBlank { "progress.txt" }
        try {
            exportLauncher.launch(safe)
        } catch (_: ActivityNotFoundException) {
            pendingExport = null
            Toast.makeText(this, "Could not save the file.", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getBooleanExtra(EXTRA_OPEN_PRACTICE, false)) openPracticeScreen()
    }

    /** The practice reminder was tapped: open Play and read which questions are due now. */
    private fun openPracticeScreen() {
        if (!::webView.isInitialized) return
        webView.evaluateJavascript(
            "(function(){if(typeof window.__egqOpenPractice==='function'){window.__egqOpenPractice();}else{window.__egqOpenPracticePending=true;}})()",
            null,
        )
    }

    override fun onStart() {
        super.onStart()
        if (splashDone) appUpdate.check()
    }

    override fun onResume() {
        super.onResume()
        appUpdate.resumeInstall()
        ComebackScheduler.cancel(this)
    }

    override fun onStop() {
        ComebackScheduler.schedule(this, System.currentTimeMillis() + ComebackScheduler.INACTIVE_MS)
        super.onStop()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        if (::speaker.isInitialized) speaker.shutdown()
        if (::webView.isInitialized) webView.destroy()
        super.onDestroy()
    }

    private fun askForPermissions() {
        val needed = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            needed += Manifest.permission.POST_NOTIFICATIONS
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            needed += Manifest.permission.RECORD_AUDIO
        }
        if (needed.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, needed.toTypedArray(), 10)
        }
    }

    companion object {
        const val EXTRA_OPEN_PRACTICE = "open_practice"
    }
}

/** The page calls this for the one local reminder, to read words aloud, and to keep the screen on. */
class AndroidBridge(private val activity: Activity, private val speaker: NativeSpeaker) {
    @android.webkit.JavascriptInterface
    fun scheduleReminder(at: String) {
        val time = at.toLongOrNull() ?: return
        activity.runOnUiThread {
            if (time <= 0L) ReminderScheduler.cancel(activity)
            else {
                ReminderScheduler.schedule(activity, time)
                // A real practice reminder, not the instant test or the 15-second test.
                if (time > System.currentTimeMillis() + 60_000L) ReminderScheduler.askExactOnce(activity)
            }
        }
    }

    @android.webkit.JavascriptInterface
    fun speak(text: String, pace: String, id: String, lang: String) {
        speaker.speak(text, pace, id, lang)
    }

    @android.webkit.JavascriptInterface
    fun stop() {
        speaker.stop()
    }

    @android.webkit.JavascriptInterface
    fun acceptUpdate() {
        activity.runOnUiThread { (activity as? MainActivity)?.acceptAppUpdate() }
    }

    @android.webkit.JavascriptInterface
    fun skipUpdate(code: String) {
        activity.runOnUiThread { (activity as? MainActivity)?.skipAppUpdate(code) }
    }

    /** Buzz pattern from the page: on, off, on… in milliseconds. */
    @android.webkit.JavascriptInterface
    fun vibrate(pattern: String) {
        val parts = pattern.split(',').mapNotNull { it.trim().toLongOrNull() }.filter { it >= 0 }
        if (parts.isEmpty()) return
        activity.runOnUiThread {
            val vibrator = if (Build.VERSION.SDK_INT >= 31) {
                activity.getSystemService(VibratorManager::class.java)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            } ?: return@runOnUiThread
            if (!vibrator.hasVibrator()) return@runOnUiThread
            // The page sends on, off, on… The one-array waveform starts with off, so a single
            // buzz such as 70 or 600 was silent. Amplitudes make the even steps the buzz.
            val timings = parts.toLongArray()
            val amplitudes = IntArray(timings.size) { index ->
                if (index % 2 == 0) VibrationEffect.DEFAULT_AMPLITUDE else 0
            }
            vibrator.vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
        }
    }

    /** Opens the system save dialog for a progress file. */
    @android.webkit.JavascriptInterface
    fun exportText(name: String, content: String) {
        activity.runOnUiThread {
            (activity as? MainActivity)?.startExport(name, content)
        }
    }

    /** Keeps the screen on while a lesson or a mission is open. */
    @android.webkit.JavascriptInterface
    fun keepScreenOn(on: Boolean) {
        activity.runOnUiThread {
            if (on) activity.window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else activity.window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }
}
