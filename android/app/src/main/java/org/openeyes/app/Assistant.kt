package org.openeyes.app

import android.app.Application
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import androidx.camera.view.PreviewView
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.LifecycleOwner
import java.io.FileInputStream
import java.nio.ByteBuffer
import java.nio.channels.FileChannel
import java.util.concurrent.CopyOnWriteArrayList
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.joinAll
import kotlinx.coroutines.launch
import org.json.JSONObject
import org.openeyes.app.core.Core
import org.openeyes.app.core.Models
import org.openeyes.app.core.Strings

class App : Application() {
    val assistant by lazy { Assistant(this) }
    companion object {
        /** Tests replace the camera with still pictures. */
        var frames: (Context) -> FrameSource = { CameraSource(it) }
    }
}

/** A shape drawn over the preview for people with some sight; 0..1 in picture coordinates. */
class Mark(val points: FloatArray, val label: String, val sure: Boolean)

/** Joins camera, core, voice and vibration. Holds what the screen shows. [warmUp] opens the models ahead of time. */
class Assistant(private val app: Context, warmUp: Boolean = true) {
    val prefs = Prefs(app)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val main = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val catalog = LANGUAGES.associateWith { read("core/i18n/$it.json") }
    private val english = Strings(catalog.getValue("en"))
    fun strings(code: String) = if (code == "en" || code !in catalog) english else Strings(catalog.getValue(code), english)
    val languages = LANGUAGES.map { strings(it) }

    var s by mutableStateOf(strings(prefs.language)); private set
    var mode by mutableStateOf("scene"); private set
    var target by mutableStateOf<String?>(null); private set
    var message by mutableStateOf(""); private set
    var paused by mutableStateOf(false); private set
    var torch by mutableStateOf(false); private set
    var hasTorch by mutableStateOf(false); private set
    var listening by mutableStateOf(false); private set
    var voiceMissing by mutableStateOf(false); private set
    var marks by mutableStateOf<List<Mark>>(emptyList()); private set
    var aspect by mutableStateOf(0.75f); private set

    private val cores = Runtime.getRuntime().availableProcessors()
    val models = Models((cores / 2).coerceIn(1, 4)) { map("models/$it.onnx") }
    private val speaker = Speaker(app) { ok -> main.launch { voiceMissing = !ok } }
    private val tone = Tone(); private val haptics = Haptics(app)
    private val core = Core(::read, models, ::event)
    private val source by lazy { App.frames(app) }
    val needsCamera get() = source.needsCamera
    private val voice = Voice(app, heard = { core.phrase(it); main.launch { listening = false } }, done = { main.launch { if (listening) { listening = false; say(s.t("voice.notUnderstood")) } } })
    private val sensors = app.getSystemService(SensorManager::class.java)
    @Volatile private var lux: Float? = null
    private val light = object : SensorEventListener { override fun onSensorChanged(e: SensorEvent) { lux = e.values[0] }; override fun onAccuracyChanged(x: Sensor?, a: Int) {} }
    private var loop: Job? = null
    @Volatile private var running = false
    /** True while a settings page is open: no describing over someone who is choosing. */
    @Volatile var away = false
    private var started = 0L
    /** Nothing was described since the app came to the front: work on the first answer while the mode is still being named. */
    @Volatile private var fresh = false

    /** Everything said since launch, with the time; read by tests and never stored. */
    class Said(val text: String, val atMs: Long, val mode: String)
    val said = CopyOnWriteArrayList<Said>()
    /** The last things sent to the voice, labels and buttons included; read by tests and never stored. */
    val voiced = CopyOnWriteArrayList<String>()
    internal val labelling get() = speaker.labelling
    internal val cutByDanger get() = speaker.cut
    /** Modes in which a look failed; tests expect none. */
    val failures = CopyOnWriteArrayList<String>()
    private var failedAt = -10_000L
    var firstDescriptionMs = -1L; private set
    /** Length of every look in ms, newest last (kept short). */
    val looks = CopyOnWriteArrayList<Long>()

    init {
        // Warm up while the language question is on screen, so the first answer is quick.
        if (warmUp) scope.launch {
            models.expect(REST)
            // Two at a time: what the first description needs, then everything else.
            val first = FIRST.map { n -> launch { runCatching { models.load(n) } } }
            core.start(); first.joinAll()
            REST.forEach { n -> runCatching { models.open(n) }.onFailure { Log.w(TAG, "model $n: ${it.message}") } }
        }
        speaker.speed = prefs.speed
        if (prefs.language.isNotEmpty()) applyLanguage(prefs.language)
    }

    fun askLanguage() { languages.forEachIndexed { i, l -> speaker.say(l.t("ui.chooseLanguage") + ". " + l.name + ".", add = i > 0, locale = l.speechTag) } }
    private fun applyLanguage(code: String) { s = strings(code); speaker.language(s.speechTag); core.language(code) }
    fun language(code: String) { prefs.language = code; speaker.stop(); applyLanguage(code) }

    // --- looking -------------------------------------------------------------
    fun start(owner: LifecycleOwner, preview: PreviewView?) {
        if (loop?.isActive == true) return
        started = SystemClock.elapsedRealtime(); running = true; fresh = true; enter()
        sensors?.getDefaultSensor(Sensor.TYPE_LIGHT)?.let { sensors.registerListener(light, it, SensorManager.SENSOR_DELAY_NORMAL) }
        loop = main.launch {
            runCatching { source.start(owner, preview) }.onFailure { if (it is CancellationException) throw it; Log.e(TAG, "camera", it); say(s.t("ui.error")) }
            hasTorch = source.hasTorch
            launch(Dispatchers.Default) { look() }
        }
    }
    private suspend fun look() {
        core.start()
        while (currentCoroutineContext().isActive) {
            if (paused || away || (mode == "find" && target == null)) { core.drain(); delay(120); continue }
            val f = source.next(); if (f == null) { core.drain(); continue }
            val a = f.w.toFloat() / f.h; if (a != aspect) main.launch { aspect = a }
            val t = SystemClock.elapsedRealtime()
            val rest = try { core.tick(t, f, speaker.speaking && !fresh, lux.takeIf { source.needsCamera }) } catch (e: CancellationException) { throw e } catch (e: Exception) { failed(e); 1500L }
            val ms = SystemClock.elapsedRealtime() - t; looks.add(ms); if (looks.size > 500) looks.removeAt(0)
            Log.i(TAG, "look mode=$mode ms=$ms")
            delay(rest.coerceIn(0, 3000))
        }
    }
    /** Never fail in silence: someone who cannot see the screen must hear that a mode does not work. */
    private fun failed(e: Exception) {
        Log.e(TAG, "look failed in $mode", e); failures.add(mode)
        val now = SystemClock.elapsedRealtime(); if (now - failedAt < 10_000 || !running) return
        failedAt = now; main.launch { message = s.t("ui.error"); aloud(message) }
    }
    fun stop() {
        running = false; loop?.cancel(); loop = null; source.stop(); tone.stop(); haptics.stop(); voice.stop(); listening = false; speaker.stop(); sensors?.unregisterListener(light)
        if (torch) torch = false
    }

    internal fun event(e: JSONObject) {
        when (e.getString("type")) {
            "say" -> {
                if (paused || away || !running || e.optString("mode", mode) != mode) return // a late answer of the last mode must not sound like an answer of this one
                fresh = false; val text = e.getString("text"); val now = SystemClock.elapsedRealtime()
                if (firstDescriptionMs < 0) { firstDescriptionMs = now - started; Log.i(TAG, "first description after $firstDescriptionMs ms") }
                aloud(text, e.optBoolean("add"), urgent = e.optBoolean("urgent")); said.add(Said(text, now, mode))
                main.launch { message = if (e.optBoolean("add") && e.optString("mode") == "text" && message.isNotEmpty()) (message + " " + text).takeLast(600) else text }
                if (!prefs.safetySaid) main.launch { prefs.safetySaid = true; aloud(s.t("ui.safety"), add = true) }
            }
            "haptic" -> if (prefs.vibration && running && !paused && !away) haptics.level(e.getDouble("level"), e.optBoolean("once"))
            "tone" -> if (running) tone.set(e.getDouble("freq"), if (paused || away || mode != "light") 0.0 else if (speaker.speaking) 0.05 else 0.22)
            "boxes" -> { val m = marks(e); main.launch { marks = m } }
            "command" -> { val r = e.optJSONObject("result"); main.launch { command(r?.optString("type"), r?.optString("value").orEmpty()) } }
        }
    }
    private fun marks(e: JSONObject): List<Mark> {
        val a = e.getJSONArray("boxes")
        return List(a.length()) { i ->
            val b = a.getJSONObject(i); val q = b.optJSONArray("quad"); val r = b.optJSONArray("box")
            val p = if (q != null) FloatArray(8) { q.getDouble(it).toFloat() } else { val (x0, y0, x1, y1) = List(4) { r!!.getDouble(it).toFloat() }; floatArrayOf(x0, y0, x1, y0, x1, y1, x0, y1) }
            Mark(p, b.optString("label"), b.optBoolean("sure", true))
        }
    }

    // --- what the user does -----------------------------------------------------
    fun choose(m: String) {
        if (m == mode) { resume(); speaker.stop(); if (m == "find") { target = null; marks = emptyList(); core.mode(m); say(s.t("find.choose")) } else core.again(); return } // press again: tell me now
        speaker.stop(); tone.stop(); mode = m; target = null; marks = emptyList(); resume(); core.mode(m)
        if (running) enter()
    }
    /** The name of the mode and its warning, once per entry. [start] says it when the app opens, also for a shortcut. */
    private fun enter() {
        aloud(s.t("modeStart.$mode"), label = true)
        if (mode == "find" && target == null) aloud(s.t("find.choose"), add = true)
    }
    fun find(thing: String?) { if (thing == null) return choose("scene"); val entering = mode != "find"; speaker.stop(); tone.stop(); mode = "find"; target = thing; resume(); core.mode("find", thing); if (entering) enter() }
    fun nextMode() { val i = MODES.indexOf(mode); choose(MODES[(i + 1) % MODES.size]) }
    fun repeat() { if (message.isNotEmpty()) aloud(message) else say(s.t("ui.loading")) }
    private fun resume() { paused = false }
    fun togglePause() { if (paused) { paused = false; core.again(); say(s.t("ui.resume")) } else { speaker.stop(); tone.stop(); haptics.stop(); say(s.t("ui.paused")); paused = true } }
    fun toggleTorch() { torch = !torch; source.torch(torch); say(s.t(if (torch) "ui.torchOn" else "ui.torchOff")) }
    fun tutorial() { prefs.tutorialOffered = true; s.list("tutorial").forEachIndexed { i, t -> speaker.say(t, add = i > 0) } }
    fun speed(v: Float) { prefs.speed = v.coerceIn(0.5f, 3f); speaker.speed = prefs.speed; say(s.t("ui.speed")) }
    fun hush() = speaker.stop()
    val voiceAvailable get() = Voice.available(app)
    fun listen() {
        if (!voiceAvailable) return say(s.t("voice.unavailable"))
        speaker.stop(); listening = true; haptics.level(0.6, true); voice.listen(s.speechTag)
    }
    private fun command(type: String?, value: String) {
        when (type) {
            "mode" -> choose(value)
            "find" -> if (value.isEmpty()) say(s.t("find.unknown")) else find(value)
            "action" -> when (value) { "stop" -> if (!paused) togglePause(); "repeat" -> repeat(); "help" -> tutorial() }
            else -> say(s.t("voice.notUnderstood"))
        }
    }
    internal fun show(text: String) { message = text }
    /** Words from the interface itself. They are shown only by voice, not as the last description. */
    fun say(text: String) = aloud(text)

    /** Without a voice for this language, a screen reader that is on speaks instead. */
    private fun aloud(text: String, add: Boolean = false, label: Boolean = false, urgent: Boolean = false) {
        voiced.add(text); if (voiced.size > 60) voiced.removeAt(0)
        if (!voiceMissing || !talkBack) return speaker.say(text, add, label = label, urgent = urgent)
        @Suppress("DEPRECATION") val e = AccessibilityEvent.obtain(AccessibilityEvent.TYPE_ANNOUNCEMENT)
        e.text.add(text); e.packageName = app.packageName; e.className = Assistant::class.java.name
        runCatching { app.getSystemService(AccessibilityManager::class.java)?.sendAccessibilityEvent(e) }
    }

    val talkBack get() = app.getSystemService(AccessibilityManager::class.java)?.isTouchExplorationEnabled == true

    private fun read(path: String) = app.assets.open(path).use { it.readBytes().decodeToString() }
    /** Memory-maps a model straight out of the APK; nothing is unpacked to storage. */
    private fun map(path: String): ByteBuffer = app.assets.openFd(path).use { fd -> FileInputStream(fd.fileDescriptor).channel.use { it.map(FileChannel.MapMode.READ_ONLY, fd.startOffset, fd.declaredLength) } }

    companion object {
        const val TAG = "OpenEyes"
        val LANGUAGES = listOf("he", "en")
        val MODES = listOf("scene", "text", "money", "find", "product", "color", "light", "face")
        private val FIRST = listOf("objects", "seg"); private val REST = listOf("depth", "text_det", "text_rec", "money", "faces")
        val THINGS = listOf("door", "chair", "cup", "key", "stairs", "phone", "person", "table", "bottle", "bag", "glasses", "wallet", "remote", "couch", "bed", "toilet", "sink", "trash", "fridge", "shoes", "book", "laptop", "outlet", "umbrella", "backpack", "suitcase", "knife", "fork", "spoon", "plate", "bowl", "scissors", "towel", "clock", "dog", "bench", "bus")
    }
}
