package com.yogeshkumardev.nilayam.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import com.facebook.react.HeadlessJsTaskService
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val TAG = "NilayamAlarms"

/** One phone alarm is set at a time, for whatever comes next. */
object Alarms {
  /** Tells the running app about an answer. Null while the app is closed. */
  @Volatile var onAnswer: (() -> Unit)? = null

  /**
   * Swaps in the app's plan. False if there are answers the app hasn't seen, because a
   * plan made without them would bring back something already done.
   */
  @Synchronized
  fun replace(context: Context, json: String): Boolean {
    val plan = JSONObject(json)
    val store = AlarmStore(context)
    if (plan.getInt("seen") != store.count()) return false

    val now = System.currentTimeMillis()
    val items = plan.getJSONArray("alarms").let { all -> List(all.length()) { all.getJSONObject(it) } }
    val waiting = plan.getJSONArray("waiting").let { all -> List(all.length()) { all.getString(it) } }.toSet()
    val old = store.alarms()
    store.saveAlarms(
      merge(items.map(store::entryOf), store.entries(), waiting, now),
      old + items.associateBy { it.getString("id") }
    )
    // Answered inside the app, or deleted: stop ringing and take it off the screen.
    for (item in store.shown()) {
      val id = item.getString("id")
      if (id !in waiting) {
        store.removeShown(id)
        RingService.stop(id)
        AlarmNotice.cancel(context, id)
      }
    }
    setNext(context, store)
    return true
  }

  /** Rings what is due. Also run after a restart, an update or a clock change. */
  @Synchronized
  fun ring(context: Context) {
    val store = AlarmStore(context)
    val now = System.currentTimeMillis()
    val details = store.alarms()
    val due = pickDue(store.entries(), now, RingService.ringing != null)
    store.saveAlarms(due.keep, details)
    due.now?.takeIf { AlarmNotice.allowed(context) }?.let { entry ->
      val item = details.getValue(entry.id)
      store.addShown(item, now)
      if (entry.ring == "alarm" || entry.ring == "once") RingService.start(context, item)
      else AlarmNotice.show(context, item)
    }
    setNext(context, store)
  }

  @Synchronized
  fun answer(context: Context, id: String, action: String) {
    val store = AlarmStore(context)
    val item = store.shown(id) ?: return
    val now = System.currentTimeMillis()
    store.addAnswer(id, action, now)
    store.removeShown(id)

    // The app may not be running, so the next step is set here as well.
    val next = when {
      action == "snooze" -> JSONObject(item.toString()).put("at", now + SNOOZE_MS)
      action == "start" -> checkBack(item, now)
      else -> moreMinutes(action)?.let { JSONObject(item.toString()).put("at", now + it * MINUTE) }
    }
    val details = store.alarms() + listOfNotNull(next).associateBy { it.getString("id") }
    val entries = store.entries().filter { it.id != id && it.id != next?.getString("id") } +
      listOfNotNull(next).map { store.entryOf(it).copy(rings = 0) }
    store.saveAlarms(entries, details)

    RingService.stop(id)
    AlarmNotice.cancel(context, id)
    setNext(context, store)
    tellApp(context)
  }

  /** Keeps an answer nobody was asked for, such as a glass of water from the widget. */
  @Synchronized
  fun note(context: Context, id: String, action: String) {
    AlarmStore(context).addAnswer(id, action, System.currentTimeMillis())
    tellApp(context)
  }

  private fun checkBack(item: JSONObject, now: Long): JSONObject? {
    val check = item.optJSONObject("check") ?: return null
    val started = SimpleDateFormat("h:mm", Locale.ENGLISH).format(Date(now))
    return JSONObject(check.toString())
      .put("at", now + check.getInt("minutes") * MINUTE)
      .put("body", "${check.getString("name")}, started at $started")
  }

  private fun tellApp(context: Context) {
    onAnswer?.let { return it() }
    try {
      HeadlessJsTaskService.acquireWakeLockNow(context)
      context.startService(Intent(context, AnswerService::class.java))
    } catch (error: Exception) {
      // The answer is kept, and written down the next time the app opens.
      Log.w(TAG, "The app will hear about this later", error)
    }
  }

  private fun setNext(context: Context, store: AlarmStore) {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val fire = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, AlarmReceiver::class.java).setAction(AlarmReceiver.RING),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val next = store.entries().minByOrNull { it.at } ?: return manager.cancel(fire)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !manager.canScheduleExactAlarms()) {
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, fire)
      } else if (next.ring == "alarm") {
        manager.setAlarmClock(AlarmManager.AlarmClockInfo(next.at, AlarmNotice.openApp(context)), fire)
      } else {
        manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, fire)
      }
    } catch (error: SecurityException) {
      Log.w(TAG, "Exact alarms are off", error)
      manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, fire)
    }
  }
}
