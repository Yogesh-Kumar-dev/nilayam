package com.yogeshkumardev.nilayam.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ANSWER && intent.action != NOTE) return Alarms.ring(context)
    val id = intent.getStringExtra("id") ?: return
    val answer = intent.getStringExtra("answer") ?: return
    if (intent.action == NOTE) Alarms.note(context, id, answer)
    else Alarms.answer(context, id, answer)
  }

  companion object {
    const val RING = "com.yogeshkumardev.nilayam.RING"
    const val ANSWER = "com.yogeshkumardev.nilayam.ANSWER"
    /** From the widget, about something that never rang. */
    const val NOTE = "com.yogeshkumardev.nilayam.NOTE"
  }
}
