package org.openeyes.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.openeyes.app.R

/** The same tokens as the website: night ink, warm paper, one lamplight accent. */
class Palette(val dark: Boolean, val bg: Color, val surface: Color, val text: Color, val muted: Color, val accent: Color, val onAccent: Color, val ring: Color)
val Night = Palette(true, Color(0xFF0B1220), Color(0xFF141D30), Color(0xFFF6F1E7), Color(0xFFB9C2D6), Color(0xFFFFC24B), Color(0xFF1A1204), Color.White)
val Day = Palette(false, Color(0xFFFAF6EC), Color.White, Color(0xFF131A2A), Color(0xFF4A5468), Color(0xFF8A4B00), Color.White, Color(0xFF131A2A))
val LocalPalette = staticCompositionLocalOf { Night }
val Round = RoundedCornerShape(20.dp)

@OptIn(ExperimentalTextApi::class)
private fun rubik(w: Int) = Font(R.font.rubik, FontWeight(w), variationSettings = FontVariation.Settings(FontVariation.weight(w)))
val Rubik = FontFamily(rubik(400), rubik(500), rubik(600), rubik(700))
fun type(size: Int, weight: Int = 500, line: Float = 1.3f) = TextStyle(fontFamily = Rubik, fontWeight = FontWeight(weight), fontSize = size.sp, lineHeight = (size * line).sp, textDirection = TextDirection.Content)

@Composable
fun OpenEyesTheme(theme: String, large: Boolean, rtl: Boolean, content: @Composable () -> Unit) {
    val p = if (theme == "dark" || (theme != "light" && isSystemInDarkTheme())) Night else Day
    val d = LocalDensity.current
    CompositionLocalProvider(
        LocalPalette provides p,
        LocalDensity provides Density(d.density, d.fontScale * if (large) 1.3f else 1f),
        LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
    ) {
        val c = if (p.dark) darkColorScheme(primary = p.accent, onPrimary = p.onAccent, background = p.bg, surface = p.surface, onSurface = p.text, onBackground = p.text)
        else lightColorScheme(primary = p.accent, onPrimary = p.onAccent, background = p.bg, surface = p.surface, onSurface = p.text, onBackground = p.text)
        MaterialTheme(colorScheme = c, content = content)
    }
}
