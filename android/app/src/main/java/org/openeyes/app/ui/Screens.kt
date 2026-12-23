package org.openeyes.app.ui

import android.provider.Settings
import androidx.camera.view.PreviewView
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.openeyes.app.Assistant
import org.openeyes.app.BuildConfig
import org.openeyes.app.Mark
import org.openeyes.app.R

@Composable
private fun Page(title: String, scroll: Boolean = true, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    val p = LocalPalette.current
    val m = Modifier.fillMaxSize().background(p.bg).semantics { paneTitle = title }.windowInsetsPadding(WindowInsets.safeDrawing).padding(horizontal = 20.dp)
    Column(if (scroll) m.verticalScroll(rememberScrollState()).padding(vertical = 20.dp) else m, Arrangement.spacedBy(14.dp), content = content)
}

@Composable
private fun Title(text: String) = Text(text, Modifier.semantics { heading() }.padding(vertical = 6.dp), color = LocalPalette.current.text, style = type(30, 700, 1.2f))

/** The one opening question. Both languages are spoken aloud. */
@Composable
fun LanguageScreen(a: Assistant, pick: (String) -> Unit) = Page("OpenEyes", scroll = true) {
    val p = LocalPalette.current
    Image(painterResource(R.drawable.ic_launcher_fg), null, Modifier.size(144.dp).align(Alignment.CenterHorizontally).clip(Round).background(Night.bg), contentScale = ContentScale.Fit)
    Text(a.languages.joinToString("\n") { it.t("ui.chooseLanguage") }, Modifier.fillMaxWidth().semantics { heading() }, color = p.text, style = type(30, 700, 1.35f), textAlign = TextAlign.Center)
    Spacer(Modifier.height(4.dp))
    for (l in a.languages) BigButton(l.name, Modifier.heightIn(min = 112.dp), primary = true, hero = true) { pick(l.code) }
    Text(a.languages.joinToString("\n") { it.t("ui.privacy") }, Modifier.fillMaxWidth().padding(top = 8.dp), color = p.muted, style = type(17, 400, 1.5f), textAlign = TextAlign.Center)
}

@Composable
fun CameraNeededScreen(a: Assistant, blocked: Boolean, allow: () -> Unit) = Page(a.s.t("ui.camera")) {
    Title(a.s.t("ui.camera"))
    Text(a.s.t(if (blocked) "ui.cameraDenied" else "ui.cameraNeeded"), color = LocalPalette.current.text, style = type(22, 400, 1.5f))
    BigButton(a.s.t(if (blocked) "ui.openSettings" else "ui.allowCamera"), Modifier.heightIn(min = 112.dp), primary = true, hero = true, onClick = allow)
}

@Composable
fun MainScreen(a: Assistant, preview: PreviewView?, listen: () -> Unit, settings: () -> Unit, find: () -> Unit) {
    val p = LocalPalette.current; val s = a.s; val ctx = LocalContext.current
    Box(Modifier.fillMaxSize().background(p.bg).semantics { paneTitle = "OpenEyes" }) {
        // The picture is for sighted helpers and low vision; it is silent for a screen reader.
        if (preview != null) AndroidView({ preview }, Modifier.fillMaxSize().clearAndSetSemantics {})
        Marks(a.marks, a.aspect)
        Column(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing).padding(12.dp), Arrangement.spacedBy(12.dp)) {
            // Read last: a blind user meets the message and the modes first.
            Row(Modifier.fillMaxWidth().semantics { isTraversalGroup = true; traversalIndex = 2f }, Arrangement.spacedBy(10.dp)) {
                IconAction(R.drawable.ic_settings, s.t("ui.settings"), onClick = settings)
                Spacer(Modifier.weight(1f))
                if (a.prefs.voice) IconAction(R.drawable.ic_mic, s.t("ui.voiceButton"), if (a.listening) s.t("voice.listening") else null, a.listening, listen)
                if (a.hasTorch) IconAction(R.drawable.ic_flashlight, s.t("ui.torch"), s.t(if (a.torch) "ui.on" else "ui.off"), a.torch) { a.toggleTorch() }
                IconAction(if (a.paused) R.drawable.ic_play else R.drawable.ic_pause, s.t(if (a.paused) "ui.resume" else "ui.pause"), on = a.paused) { a.togglePause() }
            }
            Column(Modifier.weight(1f).fillMaxWidth().semantics { isTraversalGroup = true; traversalIndex = 0f }, Arrangement.spacedBy(10.dp)) {
                if (a.voiceMissing) Row(Modifier.fillMaxWidth().clip(Round).background(p.surface).padding(14.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
                    Text(s.t("ui.noVoice", "lang" to s.name), Modifier.weight(1f), color = p.text, style = type(16, 400))
                    IconAction(R.drawable.ic_languages, s.t("ui.installVoice"), on = true) { installVoice(ctx) }
                }
                Message(a, Modifier.weight(1f))
                if (!a.prefs.tutorialOffered && !a.voiceMissing && a.message.isNotEmpty()) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
                    BigButton(s.t("ui.tutorial"), Modifier.weight(1f), R.drawable.ic_play) { a.tutorial() }
                    IconAction(R.drawable.ic_x, s.t("ui.skip")) { a.prefs.tutorialOffered = true }
                }
            }
            Column(Modifier.fillMaxWidth().semantics { isTraversalGroup = true; traversalIndex = 1f }, Arrangement.spacedBy(8.dp)) {
                for (row in Assistant.MODES.chunked(4)) Row(Modifier.fillMaxWidth().height(IntrinsicSize.Max), Arrangement.spacedBy(8.dp)) {
                    for (m in row) ModeButton(m, s.t("modes.$m"), s.t("modeHints.$m"), a.mode == m, Modifier.weight(1f).fillMaxHeight()) { if (m == "find") find() else a.choose(m) }
                }
            }
        }
    }
}

fun installVoice(ctx: android.content.Context) {
    val f = android.content.Intent.FLAG_ACTIVITY_NEW_TASK
    runCatching { ctx.startActivity(android.content.Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).addFlags(f)) }
        .recoverCatching { ctx.startActivity(android.content.Intent("com.android.settings.TTS_SETTINGS").addFlags(f)) }
        .recoverCatching { ctx.startActivity(android.content.Intent(Settings.ACTION_SETTINGS).addFlags(f)) }
}

/**
 * The last sentence, large. Pressing anywhere on it says it again. It is not a
 * live region: OpenEyes speaks itself, and TalkBack must not talk over it.
 */
@Composable
private fun Message(a: Assistant, modifier: Modifier) {
    val p = LocalPalette.current; val src = remember { MutableInteractionSource() }; val text = a.message.ifEmpty { a.s.t(if (a.paused) "ui.paused" else "ui.loading") }
    Box(modifier.fillMaxWidth().clip(Round).focusRing(src, p.ring).clickable(src, null) { a.repeat() }
        .clearAndSetSemantics { contentDescription = a.s.t("ui.lastMessage") + ": " + text; role = Role.Button; onClick(a.s.t("ui.repeat")) { a.repeat(); true } }, Alignment.BottomCenter) {
        AnimatedContent(text, transitionSpec = { (fadeIn(tween(240, easing = FastOutSlowInEasing)) + slideInVertically(tween(240, easing = FastOutSlowInEasing)) { it / 8 }).togetherWith(fadeOut(tween(120))) }, label = "message") { t ->
            Text(t, Modifier.fillMaxWidth().clip(Round).background(p.bg.copy(alpha = .92f)).verticalScroll(rememberScrollState(), enabled = false).padding(22.dp), color = p.text, style = type(if (t.length > 160) 21 else 27, 600, 1.35f))
        }
    }
}

/** Outlines over the preview. Dashed means "I think". */
@Composable
private fun Marks(marks: List<Mark>, aspect: Float) {
    val p = LocalPalette.current
    Canvas(Modifier.fillMaxSize().clearAndSetSemantics {}) {
        // Same fit as the preview: fill and crop around the centre.
        val w = maxOf(size.width, size.height * aspect); val h = w / aspect; val ox = (size.width - w) / 2; val oy = (size.height - h) / 2
        for (m in marks) {
            val path = Path(); for (i in 0..3) { val o = Offset(ox + m.points[2 * i] * w, oy + m.points[2 * i + 1] * h); if (i == 0) path.moveTo(o.x, o.y) else path.lineTo(o.x, o.y) }; path.close()
            val dash = if (m.sure) null else PathEffect.dashPathEffect(floatArrayOf(18f, 14f))
            drawPath(path, Night.bg.copy(alpha = .7f), style = Stroke(7.dp.toPx(), join = StrokeJoin.Round, pathEffect = dash)); drawPath(path, Night.accent, style = Stroke(3.dp.toPx(), join = StrokeJoin.Round, pathEffect = dash))
        }
    }
}

@Composable
fun FindScreen(a: Assistant, close: () -> Unit) = Page(a.s.t("modes.find")) {
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) { Box(Modifier.weight(1f)) { Title(a.s.t("find.choose")) }; IconAction(R.drawable.ic_x, a.s.t("ui.close"), onClick = close) }
    for (row in Assistant.THINGS.chunked(2)) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(10.dp)) {
        for (k in row) BigButton(a.s.thing(k), Modifier.weight(1f)) { a.find(k) ; close() }
        if (row.size == 1) Spacer(Modifier.weight(1f))
    }
}

@Composable
fun SettingsScreen(a: Assistant, voiceOn: (Boolean) -> Unit, close: () -> Unit) = Page(a.s.t("ui.settings")) {
    val s = a.s; val p = LocalPalette.current; val f = a.prefs; val on = s.t("ui.on"); val off = s.t("ui.off")
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) { Box(Modifier.weight(1f)) { Title(s.t("ui.settings")) }; IconAction(R.drawable.ic_x, s.t("ui.close"), onClick = close) }
    Label(s.t("ui.language")); Choices(a.languages.map { it.code to it.name }, s.code) { a.language(it) }
    Label(s.t("ui.speed"))
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(10.dp)) { BigButton(s.t("ui.slower"), Modifier.weight(1f)) { a.speed(f.speed - .25f) }; BigButton(s.t("ui.faster"), Modifier.weight(1f)) { a.speed(f.speed + .25f) } }
    Label(s.t("ui.theme")); Choices(listOf("auto" to s.t("ui.themeAuto"), "dark" to s.t("ui.themeDark"), "light" to s.t("ui.themeLight")), f.theme) { f.theme = it }
    SwitchRow(s.t("ui.largeText"), f.largeText, on, off) { f.largeText = it }
    SwitchRow(s.t("ui.vibration"), f.vibration, on, off) { f.vibration = it }
    SwitchRow(s.t("ui.buttons"), f.volumeKeys, on, off, s.t("ui.buttonsHint")) { f.volumeKeys = it }
    SwitchRow(s.t("ui.voice"), f.voice && a.voiceAvailable, on, off, if (a.voiceAvailable) null else s.t("voice.unavailable"), voiceOn)
    BigButton(s.t("ui.tutorial"), icon = R.drawable.ic_play) { a.tutorial() }
    Label(s.t("ui.about"))
    Column(Modifier.fillMaxWidth().clip(Round).background(p.surface).padding(22.dp), Arrangement.spacedBy(12.dp)) {
        Text(s.t("ui.safety"), color = p.text, style = type(19, 600, 1.45f)); Text(s.t("ui.privacy"), color = p.text, style = type(18, 400, 1.45f))
        Text(s.t("ui.free") + "\n" + s.t("ui.version", "v" to BuildConfig.VERSION_NAME), color = p.muted, style = type(17, 400, 1.45f))
    }
}
@Composable private fun Label(t: String) = Text(t, Modifier.padding(top = 10.dp).semantics { heading() }, color = LocalPalette.current.muted, style = type(18, 600))
