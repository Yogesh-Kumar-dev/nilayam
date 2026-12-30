package com.yogeshkumardev.nilayam.alarm

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AlarmModule : Module() {
  private val context: Context
    get() = (appContext.reactContext ?: throw Exceptions.ReactContextLost()).applicationContext

  override fun definition() = ModuleDefinition {
    Name("NilayamAlarm")

    Events("answer")

    // Only while the app is listening. Otherwise it is started in the background.
    OnStartObserving {
      Alarms.onAnswer = { sendEvent("answer", emptyMap<String, Any?>()) }
    }
    OnStopObserving {
      Alarms.onAnswer = null
    }
    OnDestroy {
      Alarms.onAnswer = null
    }

    AsyncFunction("setAlarms") { json: String ->
      Alarms.replace(context, json)
    }

    AsyncFunction("getAnswers") {
      val store = AlarmStore(context)
      mapOf("seen" to store.count(), "answers" to store.answers().toString())
    }

    AsyncFunction("clearAnswers") { upTo: Int ->
      AlarmStore(context).clearAnswers(upTo)
      Unit
    }

    /** What the alarm screen shows, or null once it has been answered. */
    Function("getAlarm") { id: String ->
      AlarmStore(context).shown(id)?.toString()
    }

    AsyncFunction("answer") { id: String, action: String ->
      Alarms.answer(context, id, action)
    }

    Function("silence") { id: String ->
      RingService.silence(id)
    }

    Function("ready") {
      LockScreen.ready()
    }

    Function("hide") {
      LockScreen.hide()
    }

    Function("close") {
      LockScreen.close()
    }

    Function("isLocked") {
      LockScreen.isLocked(context)
    }

    AsyncFunction("unlock") { promise: Promise ->
      LockScreen.unlock { promise.resolve(it) }
    }

    Function("canFillScreen") {
      AlarmNotice.canFillScreen(context)
    }

    Function("openFillScreenSettings") {
      val self = Uri.fromParts("package", context.packageName, null)
      if (Build.VERSION.SDK_INT >= 34) {
        try {
          context.startActivity(
            Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, self).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          )
        } catch (_: ActivityNotFoundException) {
          // Nothing to open on this phone. The banner still works.
        }
      }
      Unit
    }
  }
}
