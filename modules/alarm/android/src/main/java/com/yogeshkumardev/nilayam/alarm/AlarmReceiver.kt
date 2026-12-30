package com.yogeshkumardev.nilayam.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ANSWER) return Alarms.ring(context)
    val id = intent.getStringExtra("id") ?: return
    val answer = intent.getStringExtra("answer") ?: return
    Alarms.answer(context, id, answer)
  }

  companion object {
    const val RING = "com.yogeshkumardev.nilayam.RING"
    const val ANSWER = "com.yogeshkumardev.nilayam.ANSWER"
  }
}
