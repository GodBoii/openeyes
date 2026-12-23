package org.openeyes.app

import android.speech.tts.TextToSpeech
import androidx.camera.view.PreviewView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import kotlinx.coroutines.awaitCancellation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.openeyes.app.core.Frame
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowTextToSpeech

/** What the phone's voice is asked to say when a mode is entered: its label, once, never cut off by an answer. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = android.app.Application::class)
class EntryTest {
    /** A camera that never starts, so only the entry itself speaks. */
    private class NoCamera : FrameSource {
        override val needsCamera = false
        override suspend fun start(owner: LifecycleOwner, preview: PreviewView?) { awaitCancellation() }
        override suspend fun next(): Frame? = null
    }
    private val owner = object : LifecycleOwner { override val lifecycle: Lifecycle = LifecycleRegistry(this) }

    private fun heard(name: String, lang: String, before: (Assistant) -> Unit, act: (Assistant) -> Unit): List<String> {
        App.frames = { NoCamera() }
        val a = Assistant(RuntimeEnvironment.getApplication(), warmUp = false); a.language(lang); before(a)
        val voice = shadowOf(ShadowTextToSpeech.getLastTextToSpeechInstance()); voice.onInitListener.onInit(TextToSpeech.SUCCESS)
        val old = voice.spokenTextList.size; act(a); val said = voice.spokenTextList.drop(old); a.stop()
        println("ENTRY $lang | $name | ${said.joinToString(" ¦ ")}"); return said
    }

    @Test fun everyEntryNamesTheModeOnce() {
        for (lang in listOf("en", "he")) {
            val s = Assistant(RuntimeEnvironment.getApplication(), warmUp = false).strings(lang)
            fun l(m: String) = s.t("modeStart.$m")
            val choose = s.t("find.choose")
            assertEquals(listOf(l("scene")), heard("opens, default mode", lang, {}) { it.start(owner, null) })
            for (m in listOf("text", "money")) assertEquals(listOf(l(m)), heard("opens by shortcut: $m", lang, { it.choose(m) }) { it.start(owner, null) })
            for (m in Assistant.MODES - "scene" - "find") assertEquals(listOf(l(m)), heard("switch to $m", lang, { it.start(owner, null) }) { it.choose(m) })
            assertEquals(listOf(l("scene")), heard("switch to scene", lang, { it.choose("money"); it.start(owner, null) }) { it.choose("scene") })
            assertEquals(emptyList<String>(), heard("same mode again: money", lang, { it.choose("money"); it.start(owner, null) }) { it.choose("money") })
            assertEquals(listOf(l("find"), choose), heard("switch to find", lang, { it.start(owner, null) }) { it.choose("find") })
            assertEquals(emptyList<String>(), heard("choose what to find", lang, { it.start(owner, null); it.choose("find") }) { it.find("chair") })
            assertEquals(listOf(choose), heard("find again", lang, { it.start(owner, null); it.choose("find") }) { it.choose("find") })
            assertEquals(listOf(l("scene")), heard("leave find without choosing", lang, { it.start(owner, null); it.choose("find") }) { it.find(null) })
            assertEquals(listOf(l("find")), heard("find with a target at once", lang, { it.start(owner, null) }) { it.find("chair") })
            assertEquals(listOf(l("scene")), heard("back from another app", lang, { it.start(owner, null); it.stop() }) { it.start(owner, null) })
        }
    }

    @Test fun anAnswerWaitsForTheLabel() {
        val sp = Speaker(RuntimeEnvironment.getApplication()) {}; val voice = shadowOf(ShadowTextToSpeech.getLastTextToSpeechInstance())
        sp.say("Label.", label = true); sp.say("Answer.") // before the voice is ready
        voice.onInitListener.onInit(TextToSpeech.SUCCESS); assertEquals(listOf("Label.", "Answer."), voice.spokenTextList.toList()); assertEquals(TextToSpeech.QUEUE_ADD, voice.queueMode)
        sp.stop(); sp.say("Label two.", label = true); assertEquals(TextToSpeech.QUEUE_FLUSH, voice.queueMode); sp.say("Answer two."); assertEquals("the label is not cut off", TextToSpeech.QUEUE_ADD, voice.queueMode)
        sp.stop(); sp.say("Plain."); assertEquals("after a press everything is as before", TextToSpeech.QUEUE_FLUSH, voice.queueMode); assertTrue(sp.speaking)
    }
}
