package org.openeyes.app

import android.graphics.Bitmap
import android.os.Debug
import android.os.Process
import android.os.SystemClock
import android.util.Log
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/** Walks through the whole app on a device the way a new user would, with the network off. */
@RunWith(AndroidJUnit4::class)
class WalkTest {
    @get:Rule val rule = createEmptyComposeRule()
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val app get() = inst.targetContext.applicationContext as App
    private val a get() = app.assistant
    private lateinit var act: ActivityScenario<MainActivity>
    private val out by lazy { File(inst.targetContext.getExternalFilesDir(null), "report").apply { mkdirs() } }
    private val strict = InstrumentationRegistry.getArguments().getString("profile") != "midrange"

    @Before fun fresh() {
        App.frames = { StillSource(inst.context) }
        // The Assistant outlives a test, so clear through it: exactly the state after installation.
        inst.runOnMainSync { a.choose("scene"); a.stop(); a.prefs.language = ""; a.prefs.safetySaid = false; a.prefs.tutorialOffered = false; a.said.clear(); a.failures.clear() }
        // The permission is not needed for still pictures; nothing here opens the camera.
        act = ActivityScenario.launch(MainActivity::class.java)
    }
    @After fun close() { act.close() }

    private fun find(label: String) = hasClickAction() and (starts(label) or hasText(label))
    /** A button is read as its name and then a hint; only the name counts. */
    private fun starts(label: String) = SemanticsMatcher("is called $label") { n -> n.config.getOrNull(SemanticsProperties.ContentDescription)?.any { it == label || it.startsWith("$label,") || it.startsWith("$label.") || it.startsWith("$label ") || it.startsWith("$label:") } == true }
    private fun press(label: String, scroll: Boolean = false) { val n = rule.onAllNodes(find(label)).onFirst(); if (scroll) n.performScrollTo(); n.performClick(); rule.waitForIdle() }
    private fun shot(name: String) {
        rule.waitForIdle(); File(out, "$name.png").outputStream().use { rule.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it) }
        for (n in rule.onAllNodes(SemanticsMatcher("clickable") { it.config.contains(SemanticsActions.OnClick) }).fetchSemanticsNodes()) {
            val label = n.config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString().orEmpty() + n.config.getOrNull(SemanticsProperties.Text)?.joinToString { it.text }.orEmpty()
            assertTrue("$name: unlabelled control at ${n.boundsInRoot}", label.isNotBlank())
        }
    }
    private fun waitSaid(mode: String, ms: Long = 30_000, ok: (String) -> Boolean = { true }): String {
        val end = SystemClock.elapsedRealtime() + ms
        while (SystemClock.elapsedRealtime() < end) { a.said.lastOrNull { it.mode == mode && ok(it.text) }?.let { return it.text }; SystemClock.sleep(100) }
        throw AssertionError("nothing said in $mode mode; heard: ${a.said.map { it.mode + ": " + it.text }}")
    }
    private fun note(k: String, v: Any) { val f = File(out, "measured.json"); val j = if (f.exists()) JSONObject(f.readText()) else JSONObject(); j.put(k, v); f.writeText(j.toString(1)); Log.i("OpenEyesTest", "$k=$v") }

    @Test fun freshInstallToFirstWordsAndEveryScreen() = walk("en", "English")
    @Test fun freshInstallInHebrew() = walk("he", "עברית")

    private fun walk(code: String, name: String) {
        StillSource.picture = "images/room.jpg"
        shot("1-language-$code"); val t = SystemClock.elapsedRealtime(); press(name)
        waitSaid("scene", ok = { it.isNotBlank() }) ; val first = a.said.first().atMs - t; note("first_words_ms_$code", first)
        if (strict) assertTrue("first description took $first ms", first < 3000)
        val s = a.s; assertEquals(code == "he", s.rtl); shot("2-main-$code")
        press(s.t("ui.settings")); shot("3-settings-$code")
        press(s.t("ui.themeLight"), true); assertEquals("light", a.prefs.theme); press(s.t("ui.largeText"), true); assertTrue(a.prefs.largeText); shot("4-settings-light-large-$code")
        press(s.t("ui.largeText"), true); press(s.t("ui.themeDark"), true); press(s.t("ui.faster"), true); press(s.t("ui.slower"), true); press(s.t("ui.tutorial"), true); press(s.t("ui.close"), true)
        // Money recognition can be tried only when its model is part of the build.
        val ready = if ("money.onnx" in app.assets.list("models")!!) Assistant.MODES else Assistant.MODES - "money"
        for (m in Assistant.MODES.filter { it != "find" && it != "scene" }) { press(s.t("modes.$m")); assertEquals(m, a.mode); if (m in ready) waitSaid(m); shot("5-$m-$code") }
        StillSource.picture = "images/letter-en.jpg"; press(s.t("modes.color")); press(s.t("modes.text")); waitSaid("text", 60_000) { a.said.filter { x -> x.mode == "text" }.joinToString(" ") { x -> x.text }.contains("The book you asked for has arrived") }; shot("7-letter-$code")
        press(s.t("modes.find")); shot("6-find-$code"); press(s.thing("door")); assertEquals("door", a.target); waitSaid("find")
        press(s.t("ui.pause")); assertTrue(a.paused); press(s.t("ui.resume")); assertTrue(!a.paused)
        press(s.t("ui.lastMessage")); press(s.t("modes.scene")); assertEquals("scene", a.mode)
        assertEquals("looks that failed", emptyList<String>(), a.failures.filter { it in ready })
    }

    /** What is really sent to the voice when a mode is entered. The label comes first, whole and once. */
    @Test fun everyEntryNamesTheModeOnce() {
        val log = StringBuilder()
        for (lang in listOf("en", "he")) {
            StillSource.picture = "images/room.jpg"; lateinit var s: org.openeyes.app.core.Strings; inst.runOnMainSync { s = a.strings(lang) }
            fun step(name: String, label: String?, then: String? = null, act: () -> Unit) {
                a.voiced.clear(); act(); val end = SystemClock.elapsedRealtime() + 20_000
                while (SystemClock.elapsedRealtime() < end && a.voiced.size < (if (label == null) 1 else 2)) SystemClock.sleep(50)
                SystemClock.sleep(1200); val v = a.voiced.toList().let { h -> if (label != null && label in h) h.drop(h.indexOf(label)) else h } // a last word of the old mode may come first
                log.append("$lang | $name | ${v.take(3).joinToString(" ¦ ")}\n"); Log.i("OpenEyesTest", "ENTRY $lang | $name | ${v.take(3).joinToString(" ¦ ")}")
                val tag = if (lang == "he") "ניסיוני" else "xperimental"; val safety = s.t("ui.safety")
                if (label != null) assertEquals("$lang $name starts with its label", label, v.firstOrNull())
                assertEquals("$lang $name: label once in $v", if (label == null) 0 else 1, v.count { it in Assistant.MODES.map { m -> s.t("modeStart.$m") } })
                assertTrue("$lang $name: experimental is not repeated in $v", v.filter { it != label && it != safety }.none { tag in it })
                if (then != null) assertTrue("$lang $name: $then in $v", v.any { it.startsWith(then, ignoreCase = true) })
            }
            fun l(m: String) = s.t("modeStart.$m")
            fun on(f: () -> Unit) = inst.runOnMainSync(f)
            val looking = s.t("find.start").substringBefore("{") + s.thing("chair"); val choose = s.t("find.choose")
            fun open(mode: String?) { act.close(); inst.runOnMainSync { a.choose("scene"); a.language(lang) }; a.voiced.clear(); act = ActivityScenario.launch(android.content.Intent(inst.targetContext, MainActivity::class.java).apply { if (mode != null) putExtra("mode", mode) }) }
            step("opens, default mode", l("scene")) { open(null) }
            for (m in listOf("text", "money")) step("opens by shortcut: $m", l(m)) { open(m) }
            on { a.choose("scene") }
            for (m in Assistant.MODES - "scene" - "find" + "scene") step("switch to $m", l(m)) { on { a.choose(m) } }
            step("same mode again: scene", null) { on { a.choose("scene") } }
            step("switch to find", l("find"), choose) { on { a.choose("find") } }
            step("choose what to find", null, looking) { on { a.find("chair") } }
            step("find again", null, choose) { on { a.choose("find") } }
            step("leave find without choosing", l("scene")) { on { a.find(null) } }
            step("find with a target at once", l("find"), looking) { on { a.find("chair") } }
        }
        File(out, "entries.txt").writeText(log.toString())
    }

    /** On the device's own voice: a near danger cuts off the label that is being said, an ordinary answer waits, and the user can always move on. */
    @Test fun aNearDangerInterruptsTheLabel() {
        val log = StringBuilder(); StillSource.picture = "images/room.jpg"
        for (lang in listOf("en", "he")) {
            act.close(); inst.runOnMainSync { a.choose("scene"); a.language(lang); a.prefs.safetySaid = true }; act = ActivityScenario.launch(MainActivity::class.java); waitSaid("scene")
            val s = a.s; val label = s.t("modeStart.scene"); val old = if (lang == "he") "תשובה ישנה." else "Old answer."; val danger = if (lang == "he") "זהירות, מדרגות לפניך, קרוב." else "Careful, stairs ahead of you, close by."
            fun event(text: String, urgent: Boolean = false) = a.event(JSONObject().put("type", "say").put("text", text).put("urgent", urgent).put("mode", "scene"))
            // One block on the main thread: the engine cannot answer in between.
            fun step(name: String, f: () -> Unit) { inst.runOnMainSync { a.choose("color"); a.voiced.clear(); f() }; val v = a.voiced.toList(); val line = "$lang | $name | sent: ${v.joinToString(" ¦ ")} | cut off: ${a.cutByDanger.joinToString(" ¦ ")} | voice for the language: ${!a.voiceMissing}"; log.append(line + "\n"); Log.i("OpenEyesTest", "DANGER $line") }
            step("label, ordinary answer") { a.choose("scene"); event(old); assertTrue("the answer waits", a.labelling); assertEquals(listOf(label, old), a.voiced.toList()) }
            step("label, answer waiting, danger") { a.choose("scene"); event(old); event(danger, true); assertEquals(listOf(label, old), a.cutByDanger); assertTrue(!a.labelling); assertEquals(danger, a.voiced.last()) }
            SystemClock.sleep(3000); assertTrue("neither comes back: ${a.voiced}", label !in a.voiced.dropWhile { it != danger } && old !in a.voiced.dropWhile { it != danger })
            step("status line, danger") { a.choose("scene"); a.hush(); a.say(s.t("ui.loading")); event(danger, true); assertEquals(listOf(s.t("ui.loading")), a.cutByDanger) }
            step("the user moves on during a danger") { a.choose("scene"); event(danger, true); a.choose("money"); assertTrue(a.labelling); assertEquals(s.t("modeStart.money"), a.voiced.last()) }
            step("the user presses pause during a label") { a.choose("scene"); a.togglePause(); assertTrue(!a.labelling); assertEquals(s.t("ui.paused"), a.voiced.last()) }; inst.runOnMainSync { a.togglePause() }
        }
        File(out, "danger.txt").writeText(log.toString())
    }

    /** Same pictures, same words as the unit tests and the website, this time on Android itself. */
    @Test fun sharedPicturesOnTheDevice() {
        val list = runCatching { inst.context.assets.open("testdata/expected.json").use { it.readBytes().decodeToString() } }.getOrNull() ?: return
        inst.runOnMainSync { a.language("en") }; act.recreate(); val cases = JSONObject(list).getJSONArray("cases"); val bad = ArrayList<String>(); val log = StringBuilder(); val seen = HashSet<String>()
        for (i in 0 until cases.length()) {
            val c = cases.getJSONObject(i); val mode = c.getString("mode"); if (!seen.add(mode) && !c.optBoolean("device")) continue // one per mode keeps this quick
            for (lang in listOf("en", "he")) {
                val want = c.optJSONObject(lang)?.optJSONArray("contains") ?: continue
                StillSource.picture = c.getString("file"); a.said.clear(); inst.runOnMainSync { a.language(lang); if (mode == "find") a.find(c.getString("target")) else { if (a.mode == mode) a.choose("color"); a.choose(mode) } }
                val words = List(want.length()) { want.getString(it) }; val end = SystemClock.elapsedRealtime() + 45_000; var all = ""
                while (SystemClock.elapsedRealtime() < end) { all = a.said.filter { it.mode == mode }.joinToString(" ") { it.text }; if (words.all { it.lowercase() in all.lowercase() }) break; SystemClock.sleep(150) }
                log.append("${c.getString("file")} | $mode | $lang | $all\n"); c.optJSONObject(lang)?.optJSONArray("never")?.let { n -> List(n.length()) { n.getString(it) } }.orEmpty().filter { it.lowercase() in all.lowercase() }.forEach { bad.add("${c.getString("file")} [$lang] must not say \"$it\": $all") }
                words.filter { it.lowercase() !in all.lowercase() }.forEach { bad.add("${c.getString("file")} [$lang] missing \"$it\" in: $all") }
            }
        }
        File(out, "transcript.txt").writeText(log.toString()); assertTrue(bad.joinToString("\n"), bad.isEmpty())
    }

    /**
     * Latency and a battery ESTIMATE. An emulator has no battery, so CPU seconds
     * are measured and converted with a stated power figure. Not a phone reading.
     */
    @Test fun measures() {
        StillSource.picture = "images/room.jpg"; press("English"); waitSaid("scene"); val first = a.said.first { it.mode == "scene" }.atMs
        note("first_description_ms", a.firstDescriptionMs); check(first > 0)
        note("battery_note", "ESTIMATE from CPU time: (1.3 W for screen, camera and base + 0.75 W per busy core, assuming that a mid-range phone core is half as fast as this computer) of an 18.5 Wh (5000 mAh) battery")
        // Held still the models rest; walking around they never do. The second one is the worst case.
        for ((name, pictures) in listOf("still" to emptyList(), "walking" to listOf("images/room.jpg", "images/terrace.jpg", "images/stairs-up.jpg", "images/cup.jpg"))) {
            StillSource.moving = pictures; SystemClock.sleep(1500); a.looks.clear(); a.models.spent.clear()
            val c0 = Process.getElapsedCpuTime(); val t0 = SystemClock.elapsedRealtime(); SystemClock.sleep(30_000)
            val cores = (Process.getElapsedCpuTime() - c0).toDouble() / (SystemClock.elapsedRealtime() - t0); val looks = a.looks.toList().sorted(); val percent = (1.3 + minOf(cores * 2, 4.0) * 0.75) / 18.5 * 100
            note("${name}_look_ms_median", looks[looks.size / 2]); note("${name}_look_ms_p90", looks[looks.size * 9 / 10]); note("${name}_looks_in_30_s", looks.size); note("${name}_busy_cores", cores); note("${name}_battery_percent_per_hour_estimate", percent)
            assertTrue("$name: a look takes ${looks[looks.size * 9 / 10]} ms", looks[looks.size * 9 / 10] < 2000); assertTrue("$name: battery estimate $percent% per hour", percent <= 25)
        }
        StillSource.moving = emptyList()
        note("memory_mb", Debug.getPss() / 1024); note("cpu_cores", Runtime.getRuntime().availableProcessors()); a.models.spent.forEach { (k, v) -> note("model_${k}_ms_mean", v[0] / maxOf(1, v[1])) }
        note("network", android.provider.Settings.Global.getInt(app.contentResolver, android.provider.Settings.Global.AIRPLANE_MODE_ON, 0).let { if (it == 1) "airplane mode" else "on" })
    }
}
