package org.openeyes.app

import android.content.Context
import android.hardware.camera2.CameraCharacteristics
import android.util.Size
import androidx.annotation.OptIn
import androidx.camera.camera2.interop.Camera2CameraInfo
import androidx.camera.camera2.interop.ExperimentalCamera2Interop
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.camera.lifecycle.awaitInstance
import androidx.lifecycle.LifecycleOwner
import java.util.concurrent.Executors
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull
import org.openeyes.app.core.Frame

/** Where pictures come from: the camera, or still images in tests. */
interface FrameSource {
    /** False for test sources, which need no camera permission or preview. */
    val needsCamera: Boolean get() = true
    suspend fun start(owner: LifecycleOwner, preview: PreviewView?) {}
    /** The next fresh upright picture, or null when none arrived in time. */
    suspend fun next(): Frame?
    val hasTorch: Boolean get() = false
    fun torch(on: Boolean) {}
    fun stop() {}
}

class CameraSource(private val context: Context) : FrameSource {
    private val executor = Executors.newSingleThreadExecutor()
    private var provider: ProcessCameraProvider? = null
    private var camera: Camera? = null
    private var focalRatio = 0.0 // focal length / long side of the sensor
    @Volatile private var wanted: CompletableDeferred<Frame>? = null
    @Volatile private var held: ImageProxy? = null

    override suspend fun start(owner: LifecycleOwner, preview: PreviewView?) {
        val p = ProcessCameraProvider.awaitInstance(context); provider = p; p.unbindAll()
        val wide = AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY
        val show = Preview.Builder().setResolutionSelector(ResolutionSelector.Builder().setAspectRatioStrategy(wide).build()).build()
        preview?.let { show.surfaceProvider = it.surfaceProvider }
        val look = ImageAnalysis.Builder()
            .setResolutionSelector(ResolutionSelector.Builder().setAspectRatioStrategy(wide).setResolutionStrategy(ResolutionStrategy(Size(1600, 1200), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)).build())
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
            .setOutputImageRotationEnabled(true).build()
        look.setAnalyzer(executor, ::arrive)
        val back = if (p.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)) CameraSelector.DEFAULT_BACK_CAMERA else CameraSelector.DEFAULT_FRONT_CAMERA
        camera = p.bindToLifecycle(owner, back, show, look).also { focalRatio = focal(it) }
    }

    @OptIn(ExperimentalCamera2Interop::class)
    private fun focal(c: Camera): Double = runCatching {
        val i = Camera2CameraInfo.from(c.cameraInfo)
        val f = i.getCameraCharacteristic(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS)!!.first(); val s = i.getCameraCharacteristic(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE)!!
        (f / maxOf(s.width, s.height)).toDouble().takeIf { it in 0.4..2.0 } ?: 0.0
    }.getOrDefault(0.0)

    /** Holding one picture back stops the camera pipeline from converting frames nobody looks at. */
    private fun arrive(image: ImageProxy) {
        synchronized(this) { val w = wanted; if (w == null) { held?.close(); held = image; return }; wanted = null; w.complete(copy(image)) }
        image.close()
    }
    private fun copy(image: ImageProxy): Frame {
        val p = image.planes[0]; val w = image.width; val h = image.height; val out = ByteArray(w * h * 4); val b = p.buffer; b.rewind()
        for (y in 0 until h) { b.position(y * p.rowStride); b.get(out, y * w * 4, w * 4) }
        return Frame(out, w, h, focalRatio * maxOf(w, h))
    }
    override suspend fun next(): Frame? {
        val d = CompletableDeferred<Frame>()
        synchronized(this) { wanted = d; held?.close(); held = null }
        return withTimeoutOrNull(3000) { d.await() }
    }
    override val hasTorch get() = camera?.cameraInfo?.hasFlashUnit() == true
    override fun torch(on: Boolean) { runCatching { camera?.cameraControl?.enableTorch(on) } }
    override fun stop() { synchronized(this) { held?.close(); held = null }; provider?.unbindAll(); camera = null }
}
