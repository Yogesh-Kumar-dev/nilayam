package com.yogeshkumardev.nilayam.alarm

// The decisions, with no phone calls in them, so they can be tested on their own.

const val MINUTE = 60_000L
const val SNOOZE_MS = 10 * MINUTE
/** How long an alarm rings before it gives up for now. */
const val RING_MS = MINUTE
const val ONCE_MS = 5_600L
const val AGAIN_MS = 5 * MINUTE
/** The first ring and two more. */
const val MOST_RINGS = 3
/** When something else is already ringing. */
const val WAIT_TURN_MS = 2 * MINUTE
/** Later than this, after the phone was off, it isn't worth ringing. */
const val TOO_LATE_MS = 30 * MINUTE

/**
 * `alarm` rings for a minute and comes back. `once` rings a few seconds. Both fill a
 * locked screen. `notify` is an ordinary notification and `quiet` makes no sound.
 */
data class Entry(val id: String, val at: Long, val ring: String, val rings: Int = 0)

data class Due(val now: Entry?, val keep: List<Entry>)

/** Picks what to ring, and moves anything else due behind it. Medicines go first. */
fun pickDue(entries: List<Entry>, now: Long, busy: Boolean): Due {
  val (due, waiting) = entries.partition { it.at <= now }
  val fresh = due.filter { it.at > now - TOO_LATE_MS }
    .sortedWith(compareBy({ !it.id.startsWith("dose:") }, { it.at }))
  val first = if (busy) null else fresh.firstOrNull()
  val later = fresh.filter { it !== first }.mapIndexed { i, e -> e.copy(at = now + WAIT_TURN_MS * (i + 1)) }
  val again = listOfNotNull(first?.let { afterRinging(it, now) })
  return Due(first, waiting + later + again)
}

/** The next ring if nobody answers this one, or null after the last. */
fun afterRinging(entry: Entry, now: Long): Entry? =
  if (entry.ring == "alarm" && entry.rings + 1 < MOST_RINGS)
    entry.copy(at = now + RING_MS + AGAIN_MS, rings = entry.rings + 1)
  else null

/**
 * Takes the app's new plan. A ring that is due again isn't in it, so that stays for as
 * long as the app says it is still [waiting] for an answer.
 */
fun merge(plan: List<Entry>, kept: List<Entry>, waiting: Set<String>, now: Long): List<Entry> {
  val planned = plan.map { it.id }.toSet()
  return plan + kept.filter { it.id in waiting && it.id !in planned && it.at > now }
}

/** Minutes for "more5", "more10" and so on, or null for anything else. */
fun moreMinutes(action: String): Int? = action.removePrefix("more").takeIf { it != action }?.toIntOrNull()

/** Starts soft and reaches full after half a minute. */
fun volumeAt(elapsed: Long): Float = (0.3f + 0.7f * elapsed / 30_000f).coerceIn(0.3f, 1f)
