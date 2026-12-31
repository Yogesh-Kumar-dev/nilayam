package com.yogeshkumardev.nilayam.usage

// Plain sums with no phone calls in them, so they can be tested on their own.

enum class Kind { OPENED, PAUSED, STOPPED, ALL_CLOSED }

/** Something Android noted: one screen of an app came or went. */
data class ScreenEvent(val app: String, val screen: String, val kind: Kind, val at: Long)

/** Milliseconds for each app in each span, and the apps that are open now. */
data class TimeSpent(val spans: List<Map<String, Long>>, val open: Set<String>)

/**
 * Adds up how long each app was on screen.
 *
 * [bounds] are the edges of the spans, oldest first, so two edges make one span.
 * Events may start before the first edge, which catches an app already open then.
 */
fun timeSpent(events: Sequence<ScreenEvent>, bounds: List<Long>, now: Long): TimeSpent {
  val spans = List(maxOf(0, bounds.size - 1)) { mutableMapOf<String, Long>() }
  val screens = mutableMapOf<String, MutableSet<String>>()
  val since = mutableMapOf<String, Long>()
  // A paused screen is stopped a moment later, by when another screen with the same
  // name may be open. That late stop must not close the new one.
  val awaitingStop = mutableMapOf<String, Int>()

  fun add(app: String, from: Long, to: Long) {
    for (i in spans.indices) {
      val part = minOf(to, bounds[i + 1]) - maxOf(from, bounds[i])
      if (part > 0) spans[i][app] = (spans[i][app] ?: 0L) + part
    }
  }

  fun close(app: String, screen: String, at: Long) {
    val open = screens[app] ?: return
    if (!open.remove(screen) || open.isNotEmpty()) return
    screens.remove(app)
    since.remove(app)?.let { add(app, it, at) }
  }

  for (event in events) {
    val key = "${event.app}/${event.screen}"
    when (event.kind) {
      Kind.OPENED -> {
        screens.getOrPut(event.app) { mutableSetOf() }.add(event.screen)
        since.getOrPut(event.app) { event.at }
      }
      Kind.PAUSED -> {
        awaitingStop[key] = (awaitingStop[key] ?: 0) + 1
        close(event.app, event.screen, event.at)
      }
      Kind.STOPPED -> {
        val waiting = awaitingStop[key] ?: 0
        if (waiting > 0) awaitingStop[key] = waiting - 1 else close(event.app, event.screen, event.at)
      }
      Kind.ALL_CLOSED -> {
        for ((app, from) in since) add(app, from, event.at)
        screens.clear()
        since.clear()
        awaitingStop.clear()
      }
    }
  }
  for ((app, from) in since) add(app, from, now)
  return TimeSpent(spans, since.keys.toSet())
}

/** The app that came to the front last, or null if none did. */
fun lastOpened(events: Sequence<ScreenEvent>): String? =
  events.lastOrNull { it.kind == Kind.OPENED }?.app

const val MORE_MINUTES = 5

/** What an app may have today after a few more minutes, counted from now. */
fun withMore(spent: Long): Long = spent + MORE_MINUTES * 60_000L

/** An app that will be covered gets a word this long before, unless its limit is short. */
const val WARN_MS = 5 * 60_000L

/** Whether it's the moment to say that the time is nearly up. */
fun isNearlyUp(limit: Long, left: Long): Boolean = left in 1..WARN_MS && limit > 2 * WARN_MS

/** Time until the next thing to say about an app: the word before, or the end. */
fun untilNext(limit: Long, left: Long, warned: Boolean): Long =
  if (warned || left <= WARN_MS || limit <= 2 * WARN_MS) left else left - WARN_MS

/** "Clipster is closed for today", "Clipster and Chatly are closed for today" */
fun closedTitle(names: List<String>): String = when (names.size) {
  0 -> "Nothing is closed"
  1 -> "${names[0]} is closed for today"
  2 -> "${names[0]} and ${names[1]} are closed for today"
  else -> "${names.size} apps are closed for today"
}

/** An app with time left today, and whether it is open at this moment. */
data class Left(val ms: Long, val open: Boolean)

const val SOONEST_MS = 15_000L
const val CLOSED_WAIT_MS = 3 * 60_000L

/**
 * When to look again. No limit can be reached before its time left has passed, so
 * nothing needs to run until then. An app that isn't open can wait a little longer,
 * or a limit with seconds left would have us looking all day.
 */
fun nextCheck(now: Long, tomorrow: Long, left: List<Left>): Long {
  val wait = left.minOfOrNull { if (it.open) it.ms else maxOf(it.ms, CLOSED_WAIT_MS) }
    ?: return tomorrow
  return minOf(tomorrow, now + maxOf(wait, SOONEST_MS))
}

/** "45 minutes", "1 hour", "1 hour 30 minutes" */
fun inWords(minutes: Int): String {
  val hours = minutes / 60
  val rest = minutes % 60
  val parts = listOfNotNull(
    if (hours > 0) "$hours ${if (hours == 1) "hour" else "hours"}" else null,
    if (rest > 0) "$rest ${if (rest == 1) "minute" else "minutes"}" else null
  )
  return parts.joinToString(" ")
}
