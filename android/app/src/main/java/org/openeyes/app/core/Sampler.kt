package org.openeyes.app.core

import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/** An upright RGBA picture. [focal] is the focal length in pixels, 0 when unknown. */
class Frame(val data: ByteArray, val w: Int, val h: Int, val focal: Double = 0.0)

/**
 * Cuts a (possibly tilted) piece out of a picture and scales it for a model.
 * A numeric twin of web/core/sample.js; SamplerTest compares the two.
 */
class Pyramid(frame: Frame) {
    private val levels = ArrayList<Frame>().apply { add(frame) }

    private fun half(s: Frame): Frame {
        val w = s.w shr 1; val h = s.h shr 1; val a = s.data; val row = s.w * 4
        val d = ByteArray(w * h * 4); var o = 0
        for (y in 0 until h) {
            var i = y * 2 * row
            for (x in 0 until w) {
                for (c in 0..2) d[o + c] = (((a[i + c].toInt() and 255) + (a[i + 4 + c].toInt() and 255) + (a[i + row + c].toInt() and 255) + (a[i + row + 4 + c].toInt() and 255) + 2) shr 2).toByte()
                i += 8; o += 4
            }
        }
        return Frame(d, w, h)
    }

    /** Planar RGB floats 0..255 into [out] (size 3*w*h). */
    fun floats(quad: DoubleArray, w: Int, h: Int, out: FloatArray = FloatArray(3 * w * h)): FloatArray {
        val n = w * h
        walk(quad, w, h) { i, c, v -> out[c * n + i] = v.toFloat() }
        return out
    }

    /** Interleaved RGB bytes. */
    fun bytes(quad: DoubleArray, w: Int, h: Int): ByteArray {
        val out = ByteArray(3 * w * h)
        walk(quad, w, h) { i, c, v -> out[i * 3 + c] = floor(v + 0.5).toInt().toByte() }
        return out
    }

    private inline fun walk(q: DoubleArray, W: Int, H: Int, put: (Int, Int, Double) -> Unit) {
        val ux = (q[2] - q[0]) / W; val uy = (q[3] - q[1]) / W; val vx = (q[6] - q[0]) / H; val vy = (q[7] - q[1]) / H
        var s = max(hypot(ux, uy), hypot(vx, vy)); var lv = 0
        while (s > 1.5 && lv < 6) { lv++; s /= 2 }
        while (levels.size <= lv) { val l = levels.last(); if (l.w < 4 || l.h < 4) break; levels.add(half(l)) }
        lv = min(lv, levels.size - 1)
        val f = levels[lv]; val a = f.data; val w = f.w; val h = f.h; val k = 1.0 / (1 shl lv)
        var i = 0
        for (y in 0 until H) for (x in 0 until W) {
            val sx = (q[0] + ux * (x + 0.5) + vx * (y + 0.5)) * k - 0.5; val sy = (q[1] + uy * (x + 0.5) + vy * (y + 0.5)) * k - 0.5
            if (!(sx < -1 || sy < -1 || sx > w || sy > h)) {
                val x0 = floor(sx).toInt(); val y0 = floor(sy).toInt(); val fx = sx - x0; val fy = sy - y0
                val xa = x0.coerceIn(0, w - 1); val xb = min(x0 + 1, w - 1); val ya = y0.coerceIn(0, h - 1); val yb = min(y0 + 1, h - 1)
                val p = (ya * w + xa) * 4; val r1 = (ya * w + xb) * 4; val r2 = (yb * w + xa) * 4; val r3 = (yb * w + xb) * 4
                val A = (1 - fx) * (1 - fy); val B = fx * (1 - fy); val C = (1 - fx) * fy; val D = fx * fy
                for (c in 0..2) put(i, c, (a[p + c].toInt() and 255) * A + (a[r1 + c].toInt() and 255) * B + (a[r2 + c].toInt() and 255) * C + (a[r3 + c].toInt() and 255) * D)
            }
            i++
        }
    }
}
