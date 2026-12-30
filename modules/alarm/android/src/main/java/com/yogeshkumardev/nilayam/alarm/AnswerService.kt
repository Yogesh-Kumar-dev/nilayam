package com.yogeshkumardev.nilayam.alarm

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/** Starts the app without its screens, so an answer reaches the database straight away. */
class AnswerService : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig =
    HeadlessJsTaskConfig("NilayamAlarmAnswers", Arguments.createMap(), 30_000, true)
}
