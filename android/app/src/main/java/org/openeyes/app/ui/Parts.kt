package org.openeyes.app.ui

import androidx.annotation.DrawableRes
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import org.openeyes.app.R

@DrawableRes
fun modeIcon(m: String) = when (m) { "scene" -> R.drawable.ic_eye; "text" -> R.drawable.ic_scan_text; "money" -> R.drawable.ic_banknote; "find" -> R.drawable.ic_search; "product" -> R.drawable.ic_package; "color" -> R.drawable.ic_palette; "light" -> R.drawable.ic_sun; else -> R.drawable.ic_users }

/** Clear ring for keyboard, switch and D-pad users. */
fun Modifier.focusRing(src: MutableInteractionSource, color: Color) = composed { val f by src.collectIsFocusedAsState(); if (f) border(4.dp, color, Round) else this }

/** Square icon button, 56 dp. The label is spoken, the icon is decoration. */
@Composable
fun IconAction(@DrawableRes icon: Int, label: String, state: String? = null, on: Boolean = false, onClick: () -> Unit) {
    val p = LocalPalette.current; val src = remember { MutableInteractionSource() }
    Box(
        Modifier.size(56.dp).clip(Round).background(if (on) p.accent else p.surface).focusRing(src, p.ring)
            .clickable(src, null, role = Role.Button, onClick = onClick).semantics { contentDescription = label; if (state != null) stateDescription = state },
        Alignment.Center,
    ) { Icon(painterResource(icon), null, Modifier.size(28.dp), if (on) p.onAccent else p.text) }
}

@Composable
fun ModeButton(mode: String, label: String, hint: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val p = LocalPalette.current; val src = remember { MutableInteractionSource() }; val ink = if (selected) p.onAccent else p.text
    Column(
        modifier.heightIn(min = 84.dp).clip(Round).background(if (selected) p.accent else p.surface).focusRing(src, p.ring)
            .selectable(selected, src, null, role = Role.Tab, onClick = onClick).semantics(mergeDescendants = true) { contentDescription = "$label. $hint" }.padding(horizontal = 4.dp, vertical = 10.dp),
        Arrangement.spacedBy(6.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
    ) {
        Icon(painterResource(modeIcon(mode)), null, Modifier.size(30.dp), ink)
        Text(label, color = ink, style = type(15, 600, 1.15f), textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis)
    }
}

/** Full-width button. [hero] is the one big answer on a page. */
@Composable
fun BigButton(text: String, modifier: Modifier = Modifier, @DrawableRes icon: Int? = null, primary: Boolean = false, hero: Boolean = false, onClick: () -> Unit) {
    val p = LocalPalette.current; val src = remember { MutableInteractionSource() }; val ink = if (primary) p.onAccent else p.text
    Row(
        modifier.fillMaxWidth().heightIn(min = 72.dp).clip(Round).background(if (primary) p.accent else p.surface).focusRing(src, p.ring).clickable(src, null, role = Role.Button, onClick = onClick).padding(horizontal = 22.dp, vertical = 16.dp),
        if (hero) Arrangement.Center else Arrangement.Start, Alignment.CenterVertically,
    ) {
        if (icon != null) { Icon(painterResource(icon), null, Modifier.size(28.dp), ink); Spacer(Modifier.width(16.dp)) }
        Text(text, color = ink, style = type(if (hero) 32 else 20, if (hero) 700 else 600))
    }
}

@Composable
fun SwitchRow(title: String, on: Boolean, onText: String, offText: String, note: String? = null, change: (Boolean) -> Unit) {
    val p = LocalPalette.current; val src = remember { MutableInteractionSource() }
    Row(
        Modifier.fillMaxWidth().heightIn(min = 72.dp).clip(Round).background(p.surface).focusRing(src, p.ring).toggleable(on, src, null, role = Role.Switch, onValueChange = change).semantics(mergeDescendants = true) { stateDescription = if (on) onText else offText }.padding(horizontal = 22.dp, vertical = 14.dp),
        Arrangement.spacedBy(16.dp), Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) { Text(title, color = p.text, style = type(20, 600)); if (note != null) Text(note, color = p.muted, style = type(16, 400)) }
        // State is written, not only coloured.
        Text(if (on) onText else offText, Modifier.clip(Round).background(if (on) p.accent else p.bg).padding(horizontal = 16.dp, vertical = 8.dp).semantics { contentDescription = "" }, color = if (on) p.onAccent else p.text, style = type(16, 600))
    }
}

/** One choice of several, side by side. */
@Composable
fun Choices(options: List<Pair<String, String>>, current: String, pick: (String) -> Unit) {
    val p = LocalPalette.current
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(10.dp)) {
        for ((k, label) in options) {
            val src = remember { MutableInteractionSource() }; val sel = k == current
            Box(Modifier.weight(1f).heightIn(min = 64.dp).clip(Round).background(if (sel) p.accent else p.surface).focusRing(src, p.ring).selectable(sel, src, null, role = Role.RadioButton) { pick(k) }.padding(10.dp), Alignment.Center) {
                Text(label, color = if (sel) p.onAccent else p.text, style = type(17, 600, 1.2f), textAlign = TextAlign.Center)
            }
        }
    }
}
