package org.openeyes.app

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import org.openeyes.app.core.Frame
import org.openeyes.app.core.Pyramid

/** Android and web must hand the models the same numbers. */
class SamplerTest {
    @Test fun matchesTheWebSampler() {
        val j = JSONObject(javaClass.getResource("/sampler.json")!!.readText()); val w = j.getInt("w"); val h = j.getInt("h")
        val d = ByteArray(w * h * 4); for (y in 0 until h) for (x in 0 until w) for (c in 0..3) d[(y * w + x) * 4 + c] = ((x * 7 + y * 13 * (c + 1) + ((x * y) % 31) * 5) and 255).toByte()
        val cases = j.getJSONArray("cases")
        for (i in 0 until cases.length()) {
            val c = cases.getJSONObject(i); val q = c.getJSONArray("quad").let { a -> DoubleArray(8) { a.getDouble(it) } }; val p = Pyramid(Frame(d, w, h))
            val f = p.floats(q, c.getInt("w"), c.getInt("h")); val b = p.bytes(q, c.getInt("w"), c.getInt("h")); val ef = c.getJSONArray("floats"); val eb = c.getJSONArray("bytes")
            assertEquals(ef.length(), f.size)
            for (k in f.indices) assertEquals("case $i float $k", ef.getDouble(k), f[k].toDouble(), 0.001)
            for (k in b.indices) assertEquals("case $i byte $k", eb.getInt(k), b[k].toInt() and 255)
        }
    }
}
