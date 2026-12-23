package org.openeyes.app

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.openeyes.app.ui.FindScreen
import org.openeyes.app.ui.LanguageScreen
import org.openeyes.app.ui.MainScreen
import org.openeyes.app.ui.OpenEyesTheme
import org.openeyes.app.ui.SettingsScreen
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xhdpi", application = android.app.Application::class)
class ScreensTest {
    @get:Rule val rule = createComposeRule()
    private val app get() = RuntimeEnvironment.getApplication()

    @Test fun neverAsksForTheInternet() {
        val p = app.packageManager.getPackageInfo(app.packageName, PackageManager.GET_PERMISSIONS).requestedPermissions!!.toList()
        assertTrue(Manifest.permission.CAMERA in p)
        for (x in listOf(Manifest.permission.INTERNET, Manifest.permission.ACCESS_NETWORK_STATE, Manifest.permission.ACCESS_WIFI_STATE)) assertFalse("$x must not be requested", x in p)
    }

    private fun shot(name: String) {
        val f = File(Rig.repo, "android/app/build/reports/screens/$name.png"); f.parentFile!!.mkdirs(); val v = (rule.onRoot().fetchSemanticsNode().root as ViewRootForTest).view
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888); rule.runOnUiThread { v.draw(Canvas(b)) }; f.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        // Nothing pressable may be silent.
        val clickable = SemanticsMatcher("clickable") { it.config.contains(SemanticsActions.OnClick) }
        for (n in rule.onAllNodes(clickable).fetchSemanticsNodes()) {
            val c = n.config; val label = c.getOrNull(SemanticsProperties.ContentDescription)?.joinToString().orEmpty() + c.getOrNull(SemanticsProperties.Text)?.joinToString { it.text }.orEmpty()
            assertTrue("$name has an unlabelled control at ${n.boundsInRoot}", label.isNotBlank()); assertTrue("$name: $label has no role", c.getOrNull(SemanticsProperties.Role) != null)
            assertTrue("$name: $label is too small", n.size.height / 2f >= 47f)
        }
    }

    private fun screens(lang: String, theme: String, large: Boolean) {
        val a = Assistant(app, warmUp = false); a.prefs.theme = theme; a.prefs.largeText = large; a.prefs.voice = true; a.prefs.tutorialOffered = large; a.language(lang)
        val page = androidx.compose.runtime.mutableStateOf("language")
        a.show(a.s.t("speech.item", "thing" to a.s.thing("door"), "where" to a.s.t("where.right")) + ", " + a.s.list("distance.about")[1] + ".")
        rule.setContent { OpenEyesTheme(a.prefs.theme, a.prefs.largeText, a.s.rtl) { when (page.value) { "language" -> LanguageScreen(a) {}; "main" -> MainScreen(a, null, {}, {}, {}); "find" -> FindScreen(a) {}; else -> SettingsScreen(a, {}, {}) } } }
        for (p in listOf("language", "main", "find", "settings")) { page.value = p; rule.waitForIdle(); shot("$p-$lang-$theme" + if (large) "-large" else "") }
        assertEquals(lang == "he", a.s.rtl)
    }
    @Test fun hebrewDark() = screens("he", "dark", false)
    @Test fun englishLight() = screens("en", "light", false)
    @Test fun hebrewLightLarge() = screens("he", "light", true)
    @Test fun englishDark() = screens("en", "dark", false)
}
