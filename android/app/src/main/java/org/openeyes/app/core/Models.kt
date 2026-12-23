package org.openeyes.app.core

import ai.onnxruntime.OnnxJavaType
import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.ConcurrentHashMap

/** Loads models once and runs them. [bytes] returns the bytes of models/<name>.onnx. */
class Models(private val threads: Int, private val bytes: (String) -> ByteBuffer) : AutoCloseable {
    private val env = OrtEnvironment.getEnvironment("openeyes")
    private val sessions = HashMap<String, OrtSession>()
    private val locks = ConcurrentHashMap<String, Any>()
    private var scratch = ByteBuffer.allocateDirect(0)

    /** Total milliseconds and runs per model, for the measured report. */
    val spent = ConcurrentHashMap<String, LongArray>()

    private val opening = ConcurrentHashMap.newKeySet<String>()
    /** Announce models that will be opened in the background; until then [ready] is false. */
    fun expect(names: List<String>) { opening.addAll(names) }
    fun ready(name: String) = name !in opening
    fun open(name: String) = try { load(name); Unit } finally { opening.remove(name) }

    fun load(name: String): OrtSession {
        synchronized(sessions) { sessions[name]?.let { return it } }
        synchronized(locks.getOrPut(name) { Any() }) {
            synchronized(sessions) { sessions[name]?.let { return it } }
            val s = OrtSession.SessionOptions().use { o ->
                o.setIntraOpNumThreads(threads); o.setInterOpNumThreads(1)
                // Idle workers must sleep, not spin: spinning drains the battery.
                o.addConfigEntry("session.intra_op.allow_spinning", "0")
                env.createSession(bytes(name), o)
            }
            synchronized(sessions) { sessions[name] = s }
            return s
        }
    }

    /** @returns name, type letter (f, i, u), bytes, repeated for every output */
    fun run(name: String, picture: Pyramid, quad: DoubleArray, w: Int, h: Int): List<Any> {
        val s = load(name); val t = System.nanoTime(); val n = 3 * w * h
        if (scratch.capacity() < n * 4) scratch = ByteBuffer.allocateDirect(n * 4).order(ByteOrder.nativeOrder())
        scratch.clear(); val fb = scratch.asFloatBuffer(); fb.put(picture.floats(quad, w, h)); fb.flip()
        val out = ArrayList<Any>()
        OnnxTensor.createTensor(env, fb, longArrayOf(1, 3, h.toLong(), w.toLong())).use { x ->
            s.run(mapOf("input" to x)).use { r ->
                for ((key, value) in r) {
                    val v = value as OnnxTensor
                    val type = when (v.info.type) { OnnxJavaType.FLOAT -> "f"; OnnxJavaType.INT32 -> "i"; OnnxJavaType.UINT8, OnnxJavaType.INT8 -> "u"; else -> error("output type ${v.info.type} of $name.$key") }
                    val b = v.byteBuffer; val a = ByteArray(b.remaining()); b.get(a)
                    out.add(key); out.add(type); out.add(a)
                }
            }
        }
        val e = spent.getOrPut(name) { LongArray(2) }; e[0] += (System.nanoTime() - t) / 1_000_000; e[1]++
        return out
    }

    override fun close() { synchronized(sessions) { sessions.values.forEach { it.close() }; sessions.clear() } }
}
