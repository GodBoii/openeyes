package org.openeyes.app.core

import com.dokar.quickjs.QuickJs
import com.dokar.quickjs.ModuleContent
import com.dokar.quickjs.ModuleImportType
import com.dokar.quickjs.ModuleLoader
import com.dokar.quickjs.ModuleNormalizer
import com.dokar.quickjs.binding.function
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.Executors
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/**
 * The shared JavaScript core (web/core) running in QuickJS. The same files run
 * in the website, so both versions say the same words for the same picture.
 *
 * [text] reads core/... and bridge.js; [emit] receives the engine's events.
 */
class Core(private val text: (String) -> String, private val models: Models, private val emit: (JSONObject) -> Unit) : AutoCloseable {
    private val thread = Executors.newSingleThreadExecutor { Thread(null, it, "openeyes-core", 8L shl 20) }.asCoroutineDispatcher()
    private val commands = ConcurrentLinkedQueue<String>()
    private var js: QuickJs? = null
    private lateinit var picture: Pyramid

    /** @param today only for tests: the date that expiry dates are compared with */
    fun language(code: String, today: String? = null) = send("type" to "lang", "code" to code, "today" to today)
    fun mode(mode: String, target: String? = null) = send("type" to "mode", "mode" to mode, "target" to target)
    fun again() = send("type" to "again")
    fun phrase(phrase: String) = send("type" to "phrase", "phrase" to phrase)
    private fun send(vararg p: Pair<String, Any?>) { commands.add(JSONObject(mapOf(*p)).toString()) }

    suspend fun start() = withContext(thread) {
        if (js != null) return@withContext
        val q = QuickJs.create(thread, object : ModuleLoader {
            override val normalizer = object : ModuleNormalizer {
                override fun normalize(baseName: String, requestedName: String): String =
                    if (requestedName.startsWith("./")) baseName.substringBeforeLast('/') + "/" + requestedName.drop(2) else requestedName
            }
            override fun load(name: String, type: ModuleImportType): ModuleContent = ModuleContent.Source(text(name))
        })
        q.maxStackSize = 4L shl 20
        q.function("__emit") { a -> emit(JSONObject(a[0] as String)) }
        q.function("__command") { commands.poll() ?: "" }
        q.function("__text") { a -> text(a[0] as String) }
        q.function("__infer") { a -> models.run(a[0] as String, picture, quad(a[1]), int(a[2]), int(a[3])) }
        q.function("__has") { a -> models.ready(a[0] as String) }
        q.function("__pixels") { a -> picture.bytes(quad(a[0]), int(a[1]), int(a[2])) }
        q.evaluate<Any?>(text("bridge.js"), "bridge.js", asModule = true)
        js = q
    }

    /** Apply queued commands while nothing is being looked at. */
    suspend fun drain() = withContext(thread) { if (commands.isNotEmpty()) js!!.evaluate<Any?>("__oe.drain()") }

    /** Look at one picture. @returns milliseconds to rest before the next look */
    suspend fun tick(now: Long, frame: Frame, speaking: Boolean, lux: Float?): Long = withContext(NonCancellable + thread) { // a look always ends cleanly, so the engine is never left half way
        picture = Pyramid(frame)
        val ms = js!!.evaluate<Any?>("await __oe.tick($now, ${frame.w}, ${frame.h}, ${frame.focal}, $speaking, ${lux ?: -1f})")
        (ms as? Number)?.toLong() ?: 200L
    }

    override fun close() { js?.close(); js = null; thread.close() }

    private fun quad(s: Any?) = JSONArray(s as String).let { j -> DoubleArray(8) { j.getDouble(it) } }
    private fun int(v: Any?) = (v as Number).toInt()
}
