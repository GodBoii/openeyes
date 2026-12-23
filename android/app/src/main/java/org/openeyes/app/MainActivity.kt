package org.openeyes.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.KeyEvent
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.view.PreviewView
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.openeyes.app.ui.CameraNeededScreen
import org.openeyes.app.ui.FindScreen
import org.openeyes.app.ui.LanguageScreen
import org.openeyes.app.ui.MainScreen
import org.openeyes.app.ui.OpenEyesTheme
import org.openeyes.app.ui.SettingsScreen

class MainActivity : ComponentActivity() {
    private val a get() = (application as App).assistant
    private var shown by mutableStateOf("main")
    private var page: String
        get() = shown
        set(v) { shown = v; a.away = v == "settings"; if (v == "settings") a.hush() }
    private var camera by mutableStateOf(false)
    private var blocked by mutableStateOf(false)
    private var visible = false
    private val preview by lazy { if (a.needsCamera) PreviewView(this).apply { scaleType = PreviewView.ScaleType.FILL_CENTER; implementationMode = PreviewView.ImplementationMode.COMPATIBLE } else null }

    private val askCamera = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        camera = ok; blocked = !ok && !shouldShowRequestPermissionRationale(Manifest.permission.CAMERA)
        if (ok) begin() else a.say(a.s.t(if (blocked) "ui.cameraDenied" else "ui.cameraNeeded"))
    }
    private val askMic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> a.prefs.voice = ok }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        enableEdgeToEdge(); window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        a.away = false; if (state == null) open(intent)
        setContent {
            OpenEyesTheme(a.prefs.theme, a.prefs.largeText, a.s.rtl) {
                BackHandler(page != "main") { page = "main"; a.hush() }
                when {
                    a.prefs.language.isEmpty() -> LanguageScreen(a) { a.language(it); begin() }
                    !camera && a.needsCamera -> CameraNeededScreen(a, blocked) { if (blocked) startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))) else askCamera.launch(Manifest.permission.CAMERA) }
                    page == "settings" -> SettingsScreen(a, ::voice) { page = "main" }
                    page == "find" -> FindScreen(a) { page = "main"; if (a.mode == "find" && a.target == null) a.choose("scene") }
                    else -> MainScreen(a, preview, a::listen, settings = { page = "settings" }, find = { a.choose("find"); page = "find" })
                }
            }
        }
    }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); open(intent) }
    private fun open(i: Intent?) { i?.getStringExtra("mode")?.takeIf { it in Assistant.MODES && it != a.mode }?.let { page = "main"; a.choose(it) } }

    private fun begin() {
        if (a.prefs.language.isEmpty() || !visible) return
        camera = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
        if (camera || !a.needsCamera) { blocked = false; a.start(this, preview) } else if (!blocked) askCamera.launch(Manifest.permission.CAMERA)
    }
    private fun voice(on: Boolean) {
        if (!on) { a.prefs.voice = false; return }
        if (!a.voiceAvailable) return a.say(a.s.t("voice.unavailable"))
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) a.prefs.voice = true else askMic.launch(Manifest.permission.RECORD_AUDIO)
    }

    override fun onStart() { super.onStart(); visible = true; if (a.prefs.language.isEmpty()) a.askLanguage() else begin() }
    override fun onStop() { visible = false; a.stop(); super.onStop() }

    /** Buttons that work without looking: camera key and headset button always, volume keys when switched on. */
    override fun onKeyDown(code: Int, e: KeyEvent): Boolean {
        if (a.prefs.language.isEmpty()) return super.onKeyDown(code, e)
        val volume = a.prefs.volumeKeys && page == "main"
        when {
            code == KeyEvent.KEYCODE_VOLUME_UP && volume -> if (e.repeatCount == 0) a.repeat()
            code == KeyEvent.KEYCODE_VOLUME_DOWN && volume -> if (e.repeatCount == 0) { a.nextMode(); if (a.mode == "find") page = "find" }
            code == KeyEvent.KEYCODE_CAMERA || code == KeyEvent.KEYCODE_HEADSETHOOK || code == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> if (e.repeatCount == 0 && a.mode != "find") a.choose(a.mode)
            else -> return super.onKeyDown(code, e)
        }
        return true
    }
    override fun onKeyUp(code: Int, e: KeyEvent): Boolean = if (a.prefs.volumeKeys && page == "main" && (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN)) true else super.onKeyUp(code, e)
}
