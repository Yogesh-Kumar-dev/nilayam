package com.yogeshkumardev.nilayam.alarm

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import expo.modules.core.interfaces.ReactActivityLifecycleListener
import java.lang.ref.WeakReference

private const val WALL = 0xFF1F1A2B.toInt()
private const val STILL_NEW_MS = 30 * MINUTE

/**
 * Lets the alarm, and only the alarm, show over a locked screen. The rest of the app
 * holds health details, so everything here ends with it hidden again.
 */
object LockScreen : ReactActivityLifecycleListener {
  private var activity = WeakReference<Activity>(null)
  private var cover: View? = null

  override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
    this.activity = WeakReference(activity)
    cover = null
    if (isAlarm(activity, activity.intent)) allow(activity, true)
  }

  override fun onNewIntent(intent: Intent): Boolean {
    val current = activity.get() ?: return false
    if (isAlarm(current, intent)) {
      // The app may have been left on another screen. Hide that until the alarm is drawn.
      if (isLocked(current)) coverUp(current)
      allow(current, true)
    } else {
      hide()
    }
    return false
  }

  override fun onResume(activity: Activity) {
    // Once unlocked it no longer needs to, so locking again hides the app as usual.
    if (!isLocked(activity)) allow(activity, false)
  }

  override fun onDestroy(activity: Activity) {
    if (this.activity.get() === activity) this.activity.clear()
  }

  /** The alarm screen has been drawn. */
  fun ready() = onScreen { uncover() }

  /** The alarm screen has gone. */
  fun hide() = onScreen {
    allow(it, false)
    uncover()
  }

  /** Puts the app away if the phone is locked. */
  fun close(): Boolean {
    val current = activity.get() ?: return false
    val locked = isLocked(current)
    onScreen {
      if (locked) it.moveTaskToBack(true)
      allow(it, false)
    }
    return locked
  }

  fun isLocked(context: Context) =
    (context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager).isKeyguardLocked

  fun unlock(done: (Boolean) -> Unit) {
    val current = activity.get() ?: return done(false)
    if (!isLocked(current)) return done(true)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return done(false)
    onScreen {
      (it.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager).requestDismissKeyguard(
        it,
        object : KeyguardManager.KeyguardDismissCallback() {
          override fun onDismissSucceeded() = done(true)
          override fun onDismissCancelled() = done(false)
          override fun onDismissError() = done(false)
        }
      )
    }
  }

  private fun onScreen(run: (Activity) -> Unit) {
    val current = activity.get() ?: return
    current.runOnUiThread { run(current) }
  }

  /** An old alarm's link can come back from the list of recent apps. That must not count. */
  private fun isAlarm(context: Context, intent: Intent?): Boolean {
    val link = intent?.data ?: return false
    if (link.scheme != "nilayam" || link.host != "alarm") return false
    val shown = AlarmStore(context).shown(link.getQueryParameter("id") ?: return false) ?: return false
    return System.currentTimeMillis() - shown.optLong("shownAt") < STILL_NEW_MS
  }

  @Suppress("DEPRECATION")
  private fun allow(activity: Activity, on: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      activity.setShowWhenLocked(on)
      activity.setTurnScreenOn(on)
    } else {
      val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
      if (on) activity.window.addFlags(flags) else activity.window.clearFlags(flags)
    }
  }

  private fun coverUp(activity: Activity) {
    if (cover != null) return
    val view = View(activity)
    view.setBackgroundColor(WALL)
    activity.addContentView(
      view,
      ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    )
    cover = view
  }

  private fun uncover() {
    cover?.let { (it.parent as? ViewGroup)?.removeView(it) }
    cover = null
  }
}
