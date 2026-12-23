package org.openeyes.app

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.PI
import kotlin.math.sin

/** The phone's own offline speech engine. */
class Speaker(private val context: Context, private val onVoice: (Boolean) -> Unit) {
    private val pending = ConcurrentHashMap<String, String>(); private val ids = AtomicInteger()
    @Volatile private var ready = false; private class Waiting(val text: String, val add: Boolean, val locale: String?, val label: Boolean)
    private var early = ArrayList<Waiting>()
    /** The name and warning of a mode, while they are being said. They are heard to the end, unless the user presses something or a danger is near. */
    @Volatile private var label: String? = null
    val labelling get() = label.let { it != null && pending.containsKey(it) } || early.any { it.label }
    /** What the last danger cut off or dropped; read by tests and never stored. */
    @Volatile var cut = emptyList<String>(); private set
    private var tag = "en-US"
    var speed = 1f
        set(v) { field = v; if (ready) tts.setSpeechRate(v) }
    val speaking get() = pending.isNotEmpty() || early.isNotEmpty()
    private val tts: TextToSpeech = TextToSpeech(context.applicationContext) { status -> ready = status == TextToSpeech.SUCCESS; if (ready) begin() else { early.clear(); onVoice(false) } }

    private fun begin() {
        tts.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
        tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) {}
            override fun onDone(id: String?) = done(id)
            @Deprecated("Deprecated in Java") override fun onError(id: String?) = done(id)
            override fun onError(id: String?, code: Int) = done(id)
            override fun onStop(id: String?, interrupted: Boolean) = done(id)
        })
        tts.setSpeechRate(speed); language(tag)
        val q = early; early = ArrayList(); q.forEach { say(it.text, it.add, it.locale, it.label) }
    }
    private fun done(id: String?) { if (id != null) pending.remove(id) }

    fun language(speechTag: String) {
        tag = speechTag; if (!ready) return
        val r = runCatching { tts.setLanguage(Locale.forLanguageTag(speechTag)) }.getOrDefault(TextToSpeech.LANG_NOT_SUPPORTED)
        // A voice that needs the network would send text away. Only offline voices are used.
        runCatching { val v = tts.voice; if (v != null && v.isNetworkConnectionRequired) tts.voices?.filter { it.locale.language == v.locale.language && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features }?.maxByOrNull { it.quality }?.let { tts.voice = it } }
        onVoice(r >= TextToSpeech.LANG_AVAILABLE)
    }

    /**
     * @param add queue behind what is being said, instead of replacing it
     * @param urgent a near danger: it is said now, and nothing from before it comes back
     */
    @Synchronized
    fun say(text: String, add: Boolean = false, locale: String? = null, label: Boolean = false, urgent: Boolean = false) {
        if (text.isBlank()) return
        if (urgent) cut = early.map { it.text } + pending.entries.sortedBy { it.key.drop(1).toInt() }.map { it.value }
        if (!ready) { if (urgent) early.clear() else if (!add) early.removeAll { !it.label || label }; early.add(Waiting(text, add, locale, label)); return }
        val behind = !urgent && (add || (!label && labelling))
        if (locale != null && locale != tag) tts.language = Locale.forLanguageTag(locale)
        if (!behind) pending.clear()
        val id = "u${ids.incrementAndGet()}"; pending[id] = text; if (label) this.label = id
        val ok = tts.speak(text, if (behind) TextToSpeech.QUEUE_ADD else TextToSpeech.QUEUE_FLUSH, Bundle(), id)
        if (ok != TextToSpeech.SUCCESS) done(id)
        if (locale != null && locale != tag) tts.language = Locale.forLanguageTag(tag)
    }
    fun stop() { early.clear(); cut = emptyList(); label = null; if (ready) tts.stop(); pending.clear() }
    fun close() { stop(); tts.shutdown() }
}

/** One soft sine whose pitch follows the light. Pitch and volume glide, so it never clicks. */
class Tone {
    @Volatile private var freq = 440.0
    @Volatile private var gain = 0.0
    private var thread: Thread? = null
    @Volatile private var run = false

    @Synchronized fun set(f: Double, loud: Double) {
        freq = f; gain = loud
        if (thread == null && loud > 0) { run = true; thread = Thread(::play, "openeyes-tone").also { it.start() } }
    }
    @Synchronized fun stop() { gain = 0.0; run = false; thread = null }

    private fun play() {
        val rate = 22050; val size = maxOf(1024, AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT))
        val track = AudioTrack.Builder()
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
            .setAudioFormat(AudioFormat.Builder().setSampleRate(rate).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setBufferSizeInBytes(size).build()
        val buf = ShortArray(512); var phase = 0.0; var f = freq; var g = 0.0
        runCatching {
            track.play()
            while (run || g > 0.001) {
                for (i in buf.indices) { f += (freq - f) * 0.0006; g += ((if (run) gain else 0.0) - g) * 0.0015; phase += 2 * PI * f / rate; if (phase > 2 * PI) phase -= 2 * PI; buf[i] = (sin(phase) * g * 32767).toInt().toShort() }
                track.write(buf, 0, buf.size)
            }
            track.stop()
        }
        track.release()
    }
}

/** Vibration that grows stronger as the target comes closer. */
class Haptics(context: Context) {
    private val v: Vibrator? = if (Build.VERSION.SDK_INT >= 31) context.getSystemService(VibratorManager::class.java)?.defaultVibrator else @Suppress("DEPRECATION") (context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator)
    private var last = 0L
    fun level(level: Double, once: Boolean) {
        val vib = v ?: return; if (!vib.hasVibrator()) return
        if (level <= 0.02) { return }
        val now = System.currentTimeMillis(); val gap = if (once) 0L else (900 - 780 * level).toLong()
        if (now - last < gap) return
        last = now
        vib.vibrate(VibrationEffect.createOneShot(if (once) 60 else (25 + 45 * level).toLong(), if (vib.hasAmplitudeControl()) (40 + 215 * level).toInt().coerceIn(1, 255) else VibrationEffect.DEFAULT_AMPLITUDE))
    }
    fun stop() { v?.cancel() }
}
