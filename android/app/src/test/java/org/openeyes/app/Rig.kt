package org.openeyes.app

import java.io.File
import java.io.RandomAccessFile
import java.nio.channels.FileChannel
import org.json.JSONObject
import org.openeyes.app.core.Core
import org.openeyes.app.core.Frame
import org.openeyes.app.core.Models
import org.openeyes.pictures.Picture

/** The real core and the real models on this computer, without a phone. */
object Rig {
    val repo = File(System.getProperty("repo")!!)
    fun text(path: String): String = (if (path == "bridge.js") File(repo, "android/app/src/main/assets/bridge.js") else File(repo, "web/$path")).readText()
    val models by lazy { Models((Runtime.getRuntime().availableProcessors() / 2).coerceIn(1, 4)) { n -> RandomAccessFile(File(repo, "web/models/$n.onnx"), "r").use { f -> f.channel.map(FileChannel.MapMode.READ_ONLY, 0, f.length()) } } }

    fun frame(file: File, max: Int = 1920): Frame = Picture(file, max).let { Frame(it.rgba, it.width, it.height) }

    /** Everything said while one still picture is shown for [looks] looks. */
    suspend fun said(frame: Frame, mode: String, lang: String, target: String? = null, looks: Int = 3, today: String? = null): List<String> {
        val out = ArrayList<String>(); val core = Core(::text, models) { e: JSONObject -> if (e.getString("type") == "say") out.add(e.getString("text")) }
        try { core.language(lang, today); core.mode(mode, target); core.start(); repeat(looks) { core.tick(1000L + it * 1000L, frame, false, null) } } finally { core.close() }
        return out
    }
}
