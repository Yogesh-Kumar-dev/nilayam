package com.yogeshkumardev.nilayam.home

/** The view for now: the latest one that has started, or else the first. */
fun viewAt(starts: List<Long>, now: Long): Int = maxOf(0, starts.indexOfLast { it <= now })

/** When the next one starts, or null if there is none. */
fun nextStart(starts: List<Long>, now: Long): Long? = starts.filter { it > now }.minOrNull()

/** Which count to show after some taps the app hasn't heard about. */
fun countAfter(taps: Int, counts: Int): Int = taps.coerceIn(0, maxOf(0, counts - 1))
