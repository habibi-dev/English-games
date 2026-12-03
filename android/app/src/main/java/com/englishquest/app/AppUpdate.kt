package com.englishquest.app

import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Once each time the app opens, reads output-metadata.json from GitHub.
 * A newer version is offered. Skip remembers that version until a higher one is published.
 */
class AppUpdate(private val activity: MainActivity) {
    private var busy = false
    private var downloading = false
    private var waitingFile: File? = null

    fun check() {
        if (busy || downloading || activity.isFinishing) return
        busy = true
        thread(name = "app-update") {
            val remote = fetch()
            activity.runOnUiThread {
                if (activity.isFinishing || remote == null) {
                    busy = false
                    return@runOnUiThread
                }
                val current = installedVersionCode()
                val ignored = prefs().getLong(IGNORED, 0L)
                if (remote.versionCode <= current || remote.versionCode == ignored) {
                    busy = false
                    return@runOnUiThread
                }
                offer(remote)
            }
        }
    }

    fun resumeInstall() {
        val file = waitingFile ?: return
        if (Build.VERSION.SDK_INT >= 26 && !activity.packageManager.canRequestPackageInstalls()) return
        waitingFile = null
        openInstaller(file)
    }

    private fun offer(remote: Release) {
        AlertDialog.Builder(activity)
            .setTitle("New version")
            .setMessage("Version ${remote.versionName} is ready.")
            .setPositiveButton("Download and install") { _, _ ->
                busy = false
                downloading = true
                download(remote)
            }
            .setNegativeButton("Skip this version") { _, _ ->
                prefs().edit().putLong(IGNORED, remote.versionCode).apply()
                busy = false
            }
            .setOnDismissListener {
                if (!downloading) busy = false
            }
            .setCancelable(false)
            .show()
    }

    private fun download(remote: Release) {
        Toast.makeText(activity, "Downloading the update…", Toast.LENGTH_SHORT).show()
        thread(name = "app-update-download") {
            val file = try {
                saveApk(remote.apkUrl)
            } catch (_: Exception) {
                null
            }
            activity.runOnUiThread {
                downloading = false
                if (activity.isFinishing) return@runOnUiThread
                if (file == null) {
                    Toast.makeText(activity, "Could not download the update.", Toast.LENGTH_LONG).show()
                    return@runOnUiThread
                }
                openInstaller(file)
            }
        }
    }

    private fun openInstaller(file: File) {
        if (Build.VERSION.SDK_INT >= 26 && !activity.packageManager.canRequestPackageInstalls()) {
            waitingFile = file
            val settings = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${activity.packageName}"),
            )
            activity.startActivity(settings)
            Toast.makeText(activity, "Allow installs from this app, then come back.", Toast.LENGTH_LONG).show()
            return
        }
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.files", file)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        activity.startActivity(intent)
    }

    private fun fetch(): Release? {
        val connection = try {
            open(UPDATE_URL)
        } catch (_: Exception) {
            return null
        }
        return try {
            if (connection.responseCode !in 200..299) return null
            connection.inputStream.bufferedReader().use { reader ->
                val json = JSONObject(reader.readText())
                val elements = json.getJSONArray("elements")
                if (elements.length() == 0) return null
                val element = elements.getJSONObject(0)
                val code = element.getLong("versionCode")
                val name = element.optString("versionName", code.toString())
                val apk = element.getString("outputFile")
                val apkUrl = if (apk.startsWith("http://") || apk.startsWith("https://")) {
                    apk
                } else {
                    URL(URL(UPDATE_URL), apk).toString()
                }
                Release(code, name, apkUrl)
            }
        } catch (_: Exception) {
            null
        } finally {
            connection.disconnect()
        }
    }

    private fun saveApk(apkUrl: String): File {
        val connection = open(apkUrl)
        try {
            if (connection.responseCode !in 200..299) error("download failed")
            val dir = File(activity.cacheDir, "updates").apply { mkdirs() }
            val file = File(dir, "english-quest.apk")
            connection.inputStream.use { input ->
                file.outputStream().use { output -> input.copyTo(output) }
            }
            if (file.length() <= 0L) error("empty download")
            return file
        } finally {
            connection.disconnect()
        }
    }

    /** GitHub answers a file request with a redirect, and it keeps an old copy of the file. */
    private fun open(url: String): HttpURLConnection {
        val fresh = if (url.contains("?")) "$url&t=${System.currentTimeMillis()}" else "$url?t=${System.currentTimeMillis()}"
        var current = URL(fresh)
        repeat(5) {
            val connection = (current.openConnection() as HttpURLConnection).apply {
                connectTimeout = 15000
                readTimeout = 120000
                instanceFollowRedirects = false
                setRequestProperty("User-Agent", "EnglishQuest")
                setRequestProperty("Cache-Control", "no-cache")
                setRequestProperty("Pragma", "no-cache")
            }
            val code = connection.responseCode
            if (code !in 300..399) return connection
            val next = connection.getHeaderField("Location")
            connection.disconnect()
            if (next.isNullOrBlank()) error("redirect")
            current = URL(current, next)
        }
        error("redirect")
    }

    private fun installedVersionCode(): Long {
        val info = if (Build.VERSION.SDK_INT >= 33) {
            activity.packageManager.getPackageInfo(activity.packageName, PackageManager.PackageInfoFlags.of(0))
        } else {
            @Suppress("DEPRECATION")
            activity.packageManager.getPackageInfo(activity.packageName, 0)
        }
        return if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else {
            @Suppress("DEPRECATION")
            info.versionCode.toLong()
        }
    }

    private fun prefs() = activity.getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE)

    private data class Release(val versionCode: Long, val versionName: String, val apkUrl: String)

    companion object {
        private const val UPDATE_URL =
            "https://raw.githubusercontent.com/habibi-dev/English-games/master/android/app/release/output-metadata.json"
        private const val PREFS = "app_update"
        private const val IGNORED = "ignored_version"
    }
}
