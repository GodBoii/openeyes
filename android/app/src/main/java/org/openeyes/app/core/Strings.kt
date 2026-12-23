package org.openeyes.app.core

import org.json.JSONObject

/** Interface words from web/core/i18n/<code>.json. Translators edit that one file for both versions. */
class Strings(json: String, private val fallback: Strings? = null) {
    private val root = JSONObject(json)
    val code: String = root.getString("lang")
    val name: String = root.getString("name")
    val rtl = root.optString("dir") == "rtl"
    val speechTag: String = root.getString("speech_tag")

    private fun find(path: String): Any? { var o: Any? = root; for (k in path.split('.')) o = (o as? JSONObject)?.opt(k); return o }
    fun t(path: String, vararg vars: Pair<String, Any>): String {
        var s = find(path) as? String ?: return fallback?.t(path, *vars) ?: path
        for ((k, v) in vars) s = s.replace("{$k}", v.toString()); return s
    }
    fun list(path: String): List<String> { val a = find(path) as? org.json.JSONArray ?: return fallback?.list(path).orEmpty(); return List(a.length()) { a.getString(it) } }
    fun thing(key: String) = t("things.$key.one").replaceFirstChar { it.uppercase() }
}
