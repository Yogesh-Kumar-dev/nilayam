package com.yogeshkumardev.nilayam.alarm

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

/** Rings until it is answered or its time is up. Android needs a service for that. */
class RingService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var item: JSONObject? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val next = intent?.getStringExtra(ITEM)?.let(::JSONObject)
    if (next == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    quiet()
    item = next
    running = this
    val id = next.getString("id")
    ServiceCompat.startForeground(
      this,
      AlarmNotice.numberFor(id),
      AlarmNotice.build(this, next, ringing = true),
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0
    )
    // Answered in the moment it took to start.
    if (ringing != id) {
      finish(leaveNotice = false)
      return START_NOT_STICKY
    }
    val length = if (next.getString("ring") == "alarm") RING_MS else ONCE_MS
    wakeLock = (getSystemService(Context.POWER_SERVICE) as PowerManager)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nilayam:alarm")
      .apply { acquire(length + 5_000) }
    try {
      play(next.optString("sound"))
    } catch (error: Exception) {
      // Without sound there is still the screen and the vibration.
      Log.w("NilayamAlarms", "Could not play the bell", error)
    }
    if (next.optBoolean("vibrate", true)) vibrate(next.optJSONArray("pattern"))
    handler.postDelayed({ finish(leaveNotice = true) }, length)
    return START_NOT_STICKY
  }

  private fun prepared(from: MediaPlayer.() -> Unit): MediaPlayer {
    val player = MediaPlayer()
    try {
      player.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      )
      player.from()
      player.isLooping = true
      player.setVolume(volumeAt(0), volumeAt(0))
      player.prepare()
      return player
    } catch (error: Exception) {
      player.release()
      throw error
    }
  }

  /** The app can keep another sound in a file, so changing it doesn't need a new build. */
  private fun play(path: String) {
    val bell = try {
      if (path.isEmpty()) null else prepared { setDataSource(path) }
    } catch (error: Exception) {
      Log.w("NilayamAlarms", "Could not play the chosen sound", error)
      null
    } ?: prepared {
      val sound = resources.openRawResourceFd(R.raw.bell)
      setDataSource(sound.fileDescriptor, sound.startOffset, sound.length)
      sound.close()
    }
    bell.start()
    player = bell
    val began = SystemClock.elapsedRealtime()
    handler.post(object : Runnable {
      override fun run() {
        val volume = volumeAt(SystemClock.elapsedRealtime() - began)
        player?.setVolume(volume, volume) ?: return
        handler.postDelayed(this, 1_000)
      }
    })
  }

  @Suppress("DEPRECATION")
  private fun vibrate(chosen: JSONArray?) {
    // Once for each ring of the bell.
    val usual = longArrayOf(50, 260, 1_140, 260, 1_090)
    val pattern = chosen?.takeIf { it.length() > 1 }
      ?.let { all -> LongArray(all.length()) { all.getLong(it) } } ?: usual
    val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    val asAlarm = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0), asAlarm)
    } else {
      vibrator.vibrate(pattern, 0, asAlarm)
    }
  }

  private fun quiet() {
    handler.removeCallbacksAndMessages(null)
    player?.release()
    player = null
    (getSystemService(Context.VIBRATOR_SERVICE) as Vibrator).cancel()
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
  }

  /** Nobody answered: stop the noise, but leave the notification to answer later. */
  private fun finish(leaveNotice: Boolean) {
    quiet()
    val last = item
    item = null
    running = null
    if (last?.getString("id") == ringing) ringing = null
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    if (leaveNotice && last != null) AlarmNotice.show(this, last)
    stopSelf()
  }

  override fun onDestroy() {
    quiet()
    if (running === this) running = null
    if (item?.getString("id") == ringing) ringing = null
    super.onDestroy()
  }

  companion object {
    private const val ITEM = "item"

    /** The alarm making a noise now. */
    @Volatile var ringing: String? = null
      private set
    @Volatile private var running: RingService? = null

    fun start(context: Context, item: JSONObject) {
      ringing = item.getString("id")
      try {
        ContextCompat.startForegroundService(
          context,
          Intent(context, RingService::class.java).putExtra(ITEM, item.toString())
        )
      } catch (error: Exception) {
        // Better a silent full screen than nothing.
        Log.w("NilayamAlarms", "Could not start ringing", error)
        ringing = null
        val manager = androidx.core.app.NotificationManagerCompat.from(context)
        manager.notify(AlarmNotice.numberFor(item.getString("id")), AlarmNotice.build(context, item, ringing = true))
      }
    }

    /** Stops the noise, but leaves the notification and the next ring. */
    fun silence(id: String) {
      if (ringing == id) running?.let { it.handler.post { it.finish(leaveNotice = true) } }
    }

    fun stop(id: String) {
      if (ringing != id) return
      ringing = null
      // One that is still starting sees this for itself. Stopping it too early is a crash.
      running?.let { it.handler.post { it.finish(leaveNotice = false) } }
    }
  }
}
