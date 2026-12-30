package com.yogeshkumardev.nilayam.alarm

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

private const val ALARMS = "alarms"
private const val SHOWN = "shown"
private const val ANSWERS = "answers"
private const val COUNT = "count"
private const val MOST_SHOWN = 20

/**
 * What the phone needs while Nilayam is closed and its database is locked away: the
 * alarms to come, the ones on screen, and answers the app hasn't written down yet.
 */
class AlarmStore(context: Context) {
  private val store = context.getSharedPreferences("nilayam.alarms", Context.MODE_PRIVATE)

  private fun list(key: String) = JSONArray(store.getString(key, "[]") ?: "[]")
  private fun items(key: String) = list(key).let { all -> List(all.length()) { all.getJSONObject(it) } }
  private fun save(key: String, items: List<JSONObject>) =
    store.edit().putString(key, JSONArray(items).toString()).commit()

  // Each alarm keeps everything the app sent with it, plus how often it has rung.
  fun alarms(): Map<String, JSONObject> = items(ALARMS).associateBy { it.getString("id") }
  fun entries(): List<Entry> = items(ALARMS).map(::entryOf)
  fun entryOf(item: JSONObject) = Entry(
    item.getString("id"),
    item.getLong("at"),
    item.getString("ring"),
    item.optInt("rings", 0)
  )

  fun saveAlarms(entries: List<Entry>, details: Map<String, JSONObject>) = save(
    ALARMS,
    entries.mapNotNull { entry ->
      details[entry.id]?.let { JSONObject(it.toString()).put("at", entry.at).put("rings", entry.rings) }
    }
  )

  fun shown(): List<JSONObject> = items(SHOWN)
  fun shown(id: String): JSONObject? = shown().find { it.getString("id") == id }
  fun addShown(item: JSONObject, now: Long) = save(
    SHOWN,
    (shown().filter { it.getString("id") != item.getString("id") } +
      JSONObject(item.toString()).put("shownAt", now)).takeLast(MOST_SHOWN)
  )
  fun removeShown(id: String) = save(SHOWN, shown().filter { it.getString("id") != id })

  /** Goes up with every answer, so the app can tell whether it has seen them all. */
  fun count(): Int = store.getInt(COUNT, 0)
  fun answers(): JSONArray = list(ANSWERS)
  fun addAnswer(id: String, action: String, at: Long) {
    val number = count() + 1
    save(ANSWERS, items(ANSWERS) + JSONObject().put("n", number).put("id", id).put("action", action).put("at", at))
    store.edit().putInt(COUNT, number).commit()
  }
  fun clearAnswers(upTo: Int) = save(ANSWERS, items(ANSWERS).filter { it.getInt("n") > upTo })
}
