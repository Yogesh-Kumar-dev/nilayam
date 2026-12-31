package com.yogeshkumardev.nilayam.usage

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject

private const val STORE = "nilayam.limits"
private const val LIMITS = "limits"
private const val TOLD = "told"
private const val WARNED = "warned"
private const val ALLOWED = "allowed"
private const val CLOSED = "closed"
private const val CHANNEL = "limits"
const val CHECK_LIMITS = "com.yogeshkumardev.nilayam.CHECK_LIMITS"

data class Limit(val app: String, val name: String, val minutes: Int, val days: Int, val cover: Boolean)

/**
 * Tells the person when an app's time is up, even while Nilayam is closed. The
 * database is the real list. This keeps a copy, because it is locked away then.
 *
 * Nothing runs in between: one alarm is set for the earliest moment a limit could
 * be reached. It doesn't wake a sleeping phone, as no app is being used then. From
 * then on, `CoverService` covers the apps that should be.
 */
object Limits {
  /** Takes the limits that are switched on, as JSON, and looks at them straight away. */
  fun replace(context: Context, json: String) {
    // Reading it first means a bad list is refused and the old one stays.
    parse(json)
    store(context).edit().putString(LIMITS, json).commit()
    check(context)
  }

  @Synchronized
  fun check(context: Context) {
    val limits = parse(store(context).getString(LIMITS, "[]") ?: "[]")
    if (limits.isEmpty() || !PhoneUsage.hasAccess(context)) {
      close(context, emptyList())
      return cancel(context)
    }

    val now = System.currentTimeMillis()
    val midnight = PhoneUsage.midnight(now, 0)
    val tomorrow = PhoneUsage.midnight(now, 1)
    val today = limits.filter { it.days and (1 shl PhoneUsage.weekday(now)) != 0 }
    if (today.isEmpty()) {
      close(context, emptyList())
      return schedule(context, tomorrow)
    }

    val spent = PhoneUsage.read(context, listOf(midnight, tomorrow), now)
    val told = JSONObject(store(context).getString(TOLD, "{}") ?: "{}")
    val warned = JSONObject(store(context).getString(WARNED, "{}") ?: "{}")
    val allowed = allowed(context, midnight)
    val mayCover = PhoneUsage.canCover(context)
    val left = mutableListOf<Left>()
    val closed = mutableListOf<Limit>()
    for (limit in today) {
      val whole = maxOf(limit.minutes * 60_000L, allowed.optLong(limit.app))
      val ms = whole - (spent.spans[0][limit.app] ?: 0L)
      val open = limit.app in spent.open
      val cover = limit.cover && mayCover && !PhoneUsage.isDialer(context, limit.app)
      if (cover && open && isNearlyUp(whole, ms) && warned.optLong(limit.app) != midnight) {
        warn(context, limit, ms)
        warned.put(limit.app, midnight)
      }
      when {
        // Raising a limit gives time back, so it can be reached again.
        ms > 0 -> {
          told.remove(limit.app)
          val said = !cover || warned.optLong(limit.app) == midnight
          left += Left(untilNext(whole, ms, said), open)
        }
        cover -> closed += limit
        told.optLong(limit.app) != midnight && tell(context, limit) -> told.put(limit.app, midnight)
      }
    }
    store(context).edit().putString(TOLD, told.toString()).putString(WARNED, warned.toString()).commit()
    if (!close(context, closed)) closed.forEach { tell(context, it) }
    schedule(context, nextCheck(now, tomorrow, left))
  }

  /** A few more minutes for today, counted from now. */
  @Synchronized
  fun giveMore(context: Context, app: String) {
    val now = System.currentTimeMillis()
    val midnight = PhoneUsage.midnight(now, 0)
    val spent = PhoneUsage.read(context, listOf(midnight, PhoneUsage.midnight(now, 1)), now)
    val allowed = allowed(context, midnight).put(app, withMore(spent.spans[0][app] ?: 0L))
    store(context).edit().putString(ALLOWED, allowed.toString()).commit()
    check(context)
  }

  /** What was given on top today. Yesterday's is forgotten. */
  private fun allowed(context: Context, midnight: Long): JSONObject {
    val saved = JSONObject(store(context).getString(ALLOWED, "{}") ?: "{}")
    return if (saved.optLong("day") == midnight) saved else JSONObject().put("day", midnight)
  }

  /** The apps whose time is up and that should be covered. */
  fun closed(context: Context): List<Limit> = parse(store(context).getString(CLOSED, "[]") ?: "[]")

  /** False if they can't be covered just now. */
  private fun close(context: Context, limits: List<Limit>): Boolean {
    val list = JSONArray()
    for (limit in limits) {
      list.put(
        JSONObject()
          .put("app", limit.app)
          .put("name", limit.name)
          .put("minutes", limit.minutes)
          .put("days", limit.days)
          .put("cover", limit.cover)
      )
    }
    store(context).edit().putString(CLOSED, list.toString()).commit()
    return CoverService.update(context, any = limits.isNotEmpty())
  }

  private fun parse(json: String): List<Limit> {
    val list = JSONArray(json)
    return List(list.length()) { i ->
      val item = list.getJSONObject(i)
      Limit(
        item.getString("app"),
        item.getString("name"),
        item.getInt("minutes"),
        item.getInt("days"),
        item.optBoolean("cover", false)
      )
    }
  }

  /** False if the phone doesn't let us, so it can still be said later today. */
  fun tell(context: Context, limit: Limit): Boolean = notify(
    context,
    limit,
    "Time’s up for ${limit.name}",
    "You’ve used your ${inWords(limit.minutes)} for today."
  )

  private fun warn(context: Context, limit: Limit, left: Long) {
    val minutes = ((left + 30_000) / 60_000).toInt().coerceAtLeast(1)
    notify(context, limit, "${inWords(minutes)} left in ${limit.name}", "Then it closes for today.")
  }

  /** Takes away "5 minutes left", now that there are none. */
  fun clear(context: Context, limit: Limit) =
    (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager)
      .cancel("limit:${limit.app}", 0)

  private fun notify(context: Context, limit: Limit, title: String, text: String): Boolean {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && !manager.areNotificationsEnabled()) return false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, "App limits", NotificationManager.IMPORTANCE_HIGH)
      )
    }
    val notice = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(icon(context))
      .setColor(0xFF1F1A2B.toInt())
      .setContentTitle(title)
      .setContentText(text)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setAutoCancel(true)
      .setContentIntent(openLimits(context, limit.app.hashCode()))
      .build()
    manager.notify("limit:${limit.app}", 0, notice)
    return true
  }

  fun icon(context: Context): Int {
    val own = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (own != 0) own else context.applicationInfo.icon
  }

  /** Opens the limits when a notification is tapped. */
  fun openLimits(context: Context, request: Int): PendingIntent = PendingIntent.getActivity(
    context,
    request,
    Intent(
      Intent.ACTION_VIEW,
      Uri.parse("nilayam://digital?tab=limits&from=${System.currentTimeMillis()}")
    ).setPackage(context.packageName),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun alarm(context: Context): PendingIntent = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, LimitReceiver::class.java).setAction(CHECK_LIMITS),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun schedule(context: Context, at: Long) {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms()
    try {
      if (exact) manager.setExact(AlarmManager.RTC, at, alarm(context))
      else manager.set(AlarmManager.RTC, at, alarm(context))
    } catch (_: SecurityException) {
      // The permission was taken away in between.
      manager.set(AlarmManager.RTC, at, alarm(context))
    }
  }

  private fun cancel(context: Context) {
    (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(alarm(context))
  }

  private fun store(context: Context) = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
}
