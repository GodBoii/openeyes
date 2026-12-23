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

    /** Events take the same way as those of the engine. The phone's voice drops everything before a QUEUE_FLUSH. */
    @Test fun aNearDangerInterruptsTheLabel() {
        for (lang in listOf("en", "he")) for (ready in listOf(true, false)) {
            App.frames = { NoCamera() }; val a = Assistant(RuntimeEnvironment.getApplication(), warmUp = false); a.language(lang); a.prefs.safetySaid = true
            val voice = shadowOf(ShadowTextToSpeech.getLastTextToSpeechInstance())
            fun init() = voice.onInitListener.onInit(TextToSpeech.SUCCESS)
            if (ready) init()
            val s = a.s; val label = s.t("modeStart.scene"); val old = if (lang == "he") "תשובה ישנה." else "Old answer."; val danger = if (lang == "he") "זהירות, מדרגות לפניך, קרוב." else "Careful, stairs ahead of you, close by."
            fun event(text: String, urgent: Boolean = false, add: Boolean = false, mode: String = "scene") = a.event(org.json.JSONObject().put("type", "say").put("text", text).put("urgent", urgent).put("add", add).put("mode", mode))
            fun show(name: String) = println("DANGER $lang${if (ready) "" else ", voice still starting"} | $name | sent: ${a.voiced.joinToString(" ¦ ")} | cut off: ${a.cutByDanger.joinToString(" ¦ ")}")
            a.start(owner, null); assertTrue(a.labelling); event(old); assertTrue("an ordinary answer waits", a.labelling); if (ready) assertEquals(TextToSpeech.QUEUE_ADD, voice.queueMode)
            event(danger, urgent = true); show("label, answer waiting, danger"); assertEquals(listOf(label, old), a.cutByDanger); assertEquals(false, a.labelling)
            if (!ready) { init(); assertEquals("only the danger is left", listOf(danger), voice.spokenTextList.toList()); a.stop(); continue }
            assertEquals(TextToSpeech.QUEUE_FLUSH, voice.queueMode); assertEquals(listOf(label, old, danger), voice.spokenTextList.toList())
            event("Sign.", add = true); assertEquals("a later addition waits for the danger", TextToSpeech.QUEUE_ADD, voice.queueMode)
            a.voiced.clear(); a.say(s.t("ui.loading")); event(danger, urgent = true); show("status line, danger"); assertEquals(TextToSpeech.QUEUE_FLUSH, voice.queueMode); assertTrue(s.t("ui.loading") in a.cutByDanger)
            a.voiced.clear(); event(danger, urgent = true); a.choose("money"); show("the user moves on during a danger"); assertEquals(s.t("modeStart.money"), voice.lastSpokenText); assertEquals(TextToSpeech.QUEUE_FLUSH, voice.queueMode); assertTrue(a.labelling)
            event(danger, urgent = true); assertEquals("a late danger of the old mode is dropped", s.t("modeStart.money"), voice.lastSpokenText); a.voiced.clear(); a.togglePause(); show("the user presses pause during a label"); assertEquals("the user can stop it", false, a.labelling); assertEquals(s.t("ui.paused"), voice.lastSpokenText); a.stop()
        }
    }
}
