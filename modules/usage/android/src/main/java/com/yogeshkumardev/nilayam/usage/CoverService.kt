package com.yogeshkumardev.nilayam.usage

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

private const val NOTICE = 71_001
private const val CLOSED_CHANNEL = "closed"
private const val LOOK_MS = 1_000L
private const val TRY_AGAIN_MS = 5_000L
/** The phone can note an app opening a moment late, so each look goes back a little. */
private const val OVERLAP_MS = 5_000L
private const val FIRST_LOOK_MS = 6 * 60 * 60_000L

/**
 * Covers an app that is opened after its time is up. Android doesn't tell anyone
 * when an app opens, so this looks once a second. It only runs from when a covered
 * limit is reached until midnight, and rests while the screen is off.
 */
class CoverService : Service() {
  private val worker = HandlerThread("nilayam-cover")
  private lateinit var handler: Handler
  private var closed = emptyMap<String, Limit>()
  private var day = 0L
  private var front: String? = null
  private var lookedAt = 0L
  private var triedAt = 0L
  private var tries = 0
  @Volatile private var lastStart = 0

  private val screenOn = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = lookNow()
  }

  private val look = object : Runnable {
    override fun run() {
      try {
        if (lookOnce()) handler.postDelayed(this, LOOK_MS)
      } catch (error: Exception) {
        Log.w("NilayamLimits", "Could not see which app is open", error)
        handler.postDelayed(this, TRY_AGAIN_MS)
      }
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    worker.start()
    handler = Handler(worker.looper)
    registerReceiver(screenOn, IntentFilter(Intent.ACTION_SCREEN_ON))
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    lastStart = startId
    running = this
    try {
      // Android needs the notification at once, even if there turns out to be nothing to do.
      show(Limits.closed(this))
    } catch (error: Exception) {
      Log.w("NilayamLimits", "Could not start covering", error)
      running = null
      stopSelf(startId)
      return START_NOT_STICKY
    }
    // Android stopped this to save memory and has started it again.
    if (intent == null) handler.post { recheck() }
    reload()
    return START_STICKY
  }

  override fun onDestroy() {
    if (running === this) running = null
    unregisterReceiver(screenOn)
    handler.removeCallbacksAndMessages(null)
    worker.quitSafely()
    super.onDestroy()
  }

  private fun lookNow() {
    handler.removeCallbacks(look)
    handler.post(look)
  }

  /** Reads which apps are closed again, and stops if there are none. */
  private fun reload() {
    handler.post {
      val limits = Limits.closed(this)
      closed = limits.associateBy { it.app }
      day = PhoneUsage.midnight(System.currentTimeMillis(), 0)
      tries = 0
      if (limits.isEmpty()) {
        // A start that comes in from here on has a newer number, so it isn't stopped too.
        if (running === this) running = null
        handler.removeCallbacks(look)
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf(lastStart)
      } else {
        show(limits)
        lookNow()
      }
    }
  }

  private fun recheck() = try {
    Limits.check(applicationContext)
  } catch (error: Exception) {
    Log.w("NilayamLimits", "Could not check the limits", error)
  }

  /** False when there is no need to look again for now. */
  private fun lookOnce(): Boolean {
    val now = System.currentTimeMillis()
    if (PhoneUsage.midnight(now, 0) != day) {
      // A new day opens everything. Checking comes back here through `reload`.
      day = PhoneUsage.midnight(now, 0)
      recheck()
      return false
    }
    if (!(getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive) return false

    val from = if (lookedAt == 0L) now - FIRST_LOOK_MS else lookedAt - OVERLAP_MS
    val opened = PhoneUsage.lastOpened(this, from, now)
    lookedAt = now
    if (opened != null && opened != front) {
      front = opened
      tries = 0
      triedAt = 0
    }
    val limit = closed[front] ?: return true
    if (now - triedAt < TRY_AGAIN_MS || inCall()) return true
    // Some phones have one more switch that blocks this. Then at least say it.
    if (tries == 1) Limits.tell(this, limit) else Limits.clear(this, limit)
    tries++
    triedAt = now
    startActivity(CoverActivity.intent(this, limit))
    return true
  }

  /** Nothing comes between someone and a call, in any app. */
  private fun inCall(): Boolean =
    (getSystemService(Context.AUDIO_SERVICE) as AudioManager).mode != AudioManager.MODE_NORMAL

  private fun show(limits: List<Limit>) {
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CLOSED_CHANNEL, "Apps closed for today", NotificationManager.IMPORTANCE_LOW)
      )
    }
    val notice = NotificationCompat.Builder(this, CLOSED_CHANNEL)
      .setSmallIcon(Limits.icon(this))
      .setColor(0xFF1F1A2B.toInt())
      .setContentTitle(closedTitle(limits.map { it.name }))
      .setContentText(if (limits.size == 1) "It opens again tomorrow." else "They open again tomorrow.")
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setContentIntent(Limits.openLimits(this, NOTICE))
      .build()
    ServiceCompat.startForeground(
      this,
      NOTICE,
      notice,
      if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
    )
  }

  companion object {
    @Volatile private var running: CoverService? = null

    /** Starts, updates or stops it. False if Android didn't let it start. */
    fun update(context: Context, any: Boolean): Boolean {
      val current = running
      if (current != null) {
        // It stops itself when nothing is closed.
        current.reload()
        return true
      }
      if (!any) return true
      return try {
        ContextCompat.startForegroundService(context, Intent(context, CoverService::class.java))
        true
      } catch (error: Exception) {
        Log.w("NilayamLimits", "Could not start covering", error)
        false
      }
    }
  }
}
