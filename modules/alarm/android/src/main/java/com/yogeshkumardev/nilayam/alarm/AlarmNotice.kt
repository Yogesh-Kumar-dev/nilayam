package com.yogeshkumardev.nilayam.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONObject

private const val RINGING = "alarms.ringing"
private const val PLAIN = "alarms.plain"

/** The banner, the lock screen entry, and what opens the full screen. */
object AlarmNotice {
  /** A number for Android, from the alarm's own name. Never 0, which a service can't use. */
  fun numberFor(id: String) = id.hashCode().let { if (it == 0) 1 else it }

  private fun manager(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  fun show(context: Context, item: JSONObject) =
    manager(context).notify(numberFor(item.getString("id")), build(context, item, ringing = false))

  fun cancel(context: Context, id: String) = manager(context).cancel(numberFor(id))

  /** Without this there would be a noise and nothing on screen to stop it. */
  fun allowed(context: Context) = manager(context).areNotificationsEnabled()

  fun canFillScreen(context: Context) =
    Build.VERSION.SDK_INT < 34 || manager(context).canUseFullScreenIntent()

  fun openApp(context: Context): PendingIntent = view(context, "nilayam://reminders", 0)

  private fun view(context: Context, address: String, number: Int): PendingIntent = PendingIntent.getActivity(
    context,
    number,
    Intent(Intent.ACTION_VIEW, Uri.parse(address))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  fun build(context: Context, item: JSONObject, ringing: Boolean): Notification {
    createChannels(context)
    val id = item.getString("id")
    val ring = item.getString("ring")
    val screen = view(context, "nilayam://alarm?id=${Uri.encode(id)}", numberFor(id))
    // The sound of an alarm comes from RingService, so its channel is silent.
    val builder = NotificationCompat.Builder(context, if (ring == "notify") PLAIN else RINGING)
      .setSmallIcon(icon(context))
      .setLargeIcon(picture(context, item))
      .setColor(0xFF1F1A2B.toInt())
      .setContentTitle(item.getString("title"))
      .setContentText(item.getString("body"))
      .setCategory(if (ringing) NotificationCompat.CATEGORY_ALARM else NotificationCompat.CATEGORY_REMINDER)
      .setPriority(if (ringing) NotificationCompat.PRIORITY_MAX else NotificationCompat.PRIORITY_DEFAULT)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setContentIntent(screen)
      .setOngoing(ringing)
      .setOnlyAlertOnce(!ringing)
    if (ringing) builder.setFullScreenIntent(screen, true)

    val buttons = item.getJSONArray("buttons")
    for (i in 0 until buttons.length()) {
      val button = buttons.getJSONObject(i)
      val action = button.getString("action")
      val tap = PendingIntent.getBroadcast(
        context,
        "$id/$action".hashCode(),
        Intent(context, AlarmReceiver::class.java)
          .setAction(AlarmReceiver.ANSWER)
          .putExtra("id", id)
          .putExtra("answer", action),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      builder.addAction(0, button.getString("label"), tap)
    }
    return builder.build()
  }

  private fun createChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val ringing = NotificationChannel(RINGING, "Alarms", NotificationManager.IMPORTANCE_HIGH)
    ringing.setSound(null, null)
    ringing.enableVibration(false)
    manager(context).createNotificationChannel(ringing)
    manager(context).createNotificationChannel(
      NotificationChannel(PLAIN, "Chores", NotificationManager.IMPORTANCE_HIGH)
    )
  }

  private fun icon(context: Context): Int {
    val ours = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (ours != 0) ours else context.applicationInfo.icon
  }

  /** One the app keeps in a file, so a new face doesn't need a new build. Or else a built-in one. */
  private fun picture(context: Context, item: JSONObject): Bitmap? =
    item.optString("picture").takeIf { it.isNotEmpty() }?.let(BitmapFactory::decodeFile)
      ?: BitmapFactory.decodeResource(context.resources, face(item.optString("face")))

  private fun face(name: String) = when (name) {
    "krishna" -> R.drawable.face_krishna
    "hanuman" -> R.drawable.face_hanuman
    else -> R.drawable.face_ganesha
  }
}
