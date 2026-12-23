package org.openeyes.app

import android.content.Context
import android.graphics.BitmapFactory
import java.nio.ByteBuffer
import kotlinx.coroutines.delay
import org.openeyes.app.core.Frame

/** Shows a still test picture as if it came from the camera. */
class StillSource(private val tests: Context) : FrameSource {
    override val needsCamera = false
    private val cache = HashMap<String, Frame>()
    private var turn = 0
    override suspend fun next(): Frame? { delay(33); moving.takeIf { it.isNotEmpty() }?.let { m -> val f = m[turn++ % m.size]; return cache.getOrPut(f) { load(f) } }; return cache.getOrPut(picture) { load(picture) } }
    private fun load(path: String): Frame {
        val b = tests.assets.open("testdata/$path").use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inPreferredConfig = android.graphics.Bitmap.Config.ARGB_8888 })!! }
        val d = ByteArray(b.width * b.height * 4); b.copyPixelsToBuffer(ByteBuffer.wrap(d)); return Frame(d, b.width, b.height)
    }
    companion object {
        @Volatile var picture = "images/letter-en.jpg"
        /** Different pictures one after the other: someone walking, so the models never rest. */
        @Volatile var moving = emptyList<String>()
    }
}
