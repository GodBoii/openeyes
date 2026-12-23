package org.openeyes.app

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import kotlin.reflect.KProperty

/** Settings kept on the phone, readable by the interface as live state. */
class Prefs(context: Context) {
    private val p = context.getSharedPreferences("openeyes", Context.MODE_PRIVATE)

    inner class Text(private val key: String, default: String) {
        private var v by mutableStateOf(p.getString(key, default)!!)
        operator fun getValue(o: Any?, k: KProperty<*>) = v
        operator fun setValue(o: Any?, k: KProperty<*>, x: String) { v = x; p.edit { putString(key, x) } }
    }
    inner class Flag(private val key: String, default: Boolean) {
        private var v by mutableStateOf(p.getBoolean(key, default))
        operator fun getValue(o: Any?, k: KProperty<*>) = v
        operator fun setValue(o: Any?, k: KProperty<*>, x: Boolean) { v = x; p.edit { putBoolean(key, x) } }
    }
    inner class Number(private val key: String, default: Float) {
        private var v by mutableStateOf(p.getFloat(key, default))
        operator fun getValue(o: Any?, k: KProperty<*>) = v
        operator fun setValue(o: Any?, k: KProperty<*>, x: Float) { v = x; p.edit { putFloat(key, x) } }
    }

    /** Empty until the one opening question is answered. */
    var language by Text("language", "")
    var theme by Text("theme", "auto")
    var largeText by Flag("largeText", false)
    var speed by Number("speed", 1f)
    var vibration by Flag("vibration", true)
    var volumeKeys by Flag("volumeKeys", false)
    var voice by Flag("voice", false)
    var safetySaid by Flag("safetySaid", false)
    var tutorialOffered by Flag("tutorialOffered", false)
}
