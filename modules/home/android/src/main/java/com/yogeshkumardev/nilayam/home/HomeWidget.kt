package com.yogeshkumardev.nilayam.home

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.text.SpannableString
import android.text.style.StyleSpan
import android.util.Log
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

private const val STORE = "nilayam.home"
private const val VIEWS = "views"
private const val TAPS = "taps"
private const val TAPPED = "tapped"
private const val NEXT = "com.yogeshkumardev.nilayam.WIDGET_NEXT"
private const val TAP = "com.yogeshkumardev.nilayam.WIDGET_TAP"

/**
 * Shows what the app last sent, without starting it. The app sends a few views ahead,
 * each with the time it starts, so the next meal is right while Nilayam is closed.
 */
class HomeWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = draw(context)

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NEXT -> draw(context)
      TAP -> tapped(context, intent)
      else -> super.onReceive(context, intent)
    }
  }

  companion object {
    private val LINES = listOf(R.id.widget_line_1, R.id.widget_line_2, R.id.widget_line_3)

    private fun store(context: Context) = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
    private fun me(context: Context) = ComponentName(context, HomeWidget::class.java)

    fun isUsed(context: Context) =
      AppWidgetManager.getInstance(context).getAppWidgetIds(me(context)).isNotEmpty()

    /** What the app sends already counts every tap it has heard about. */
    fun save(context: Context, views: String) {
      store(context).edit().putString(VIEWS, views).putInt(TAPS, 0).commit()
      draw(context)
    }

    /** Counts it here at once, and tells the app, which may take a moment or be closed. */
    private fun tapped(context: Context, intent: Intent) {
      val id = intent.getStringExtra("id") ?: return
      val answer = intent.getStringExtra("answer") ?: return
      store(context).edit().putInt(TAPS, taps(context, id) + 1).putString(TAPPED, id).commit()
      draw(context)
      context.sendBroadcast(
        Intent("com.yogeshkumardev.nilayam.NOTE")
          .setClassName(context, "com.yogeshkumardev.nilayam.alarm.AlarmReceiver")
          .putExtra("id", "$id:${System.currentTimeMillis()}")
          .putExtra("answer", answer)
      )
    }

    /** Each day counts something of its own, so late taps don't carry over to the next. */
    private fun taps(context: Context, id: String) =
      if (store(context).getString(TAPPED, "") == id) store(context).getInt(TAPS, 0) else 0

    fun draw(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      if (!isUsed(context)) return
      try {
        val views = JSONArray(store(context).getString(VIEWS, "[]") ?: "[]")
        val all = List(views.length()) { views.getJSONObject(it) }
        val starts = all.map { it.getLong("from") }
        val now = System.currentTimeMillis()
        val shown = all.getOrNull(viewAt(starts, now))
        manager.updateAppWidget(me(context), fill(context, shown))
        wakeAt(context, nextStart(starts, now))
      } catch (error: Exception) {
        Log.w("NilayamHome", "The widget was left as it was", error)
      }
    }

    private fun fill(context: Context, view: JSONObject?): RemoteViews {
      val remote = RemoteViews(context.packageName, R.layout.home_widget)
      remote.setOnClickPendingIntent(R.id.widget, open(context, view?.optString("url").orEmpty(), 1))
      if (view == null) return remote

      colour(view, "back")?.let { remote.setInt(R.id.widget_back, "setColorFilter", it) }
      val lines = view.getJSONArray("lines")
      LINES.forEachIndexed { i, id ->
        if (i < lines.length()) write(remote, id, lines.getJSONObject(i))
        else remote.setViewVisibility(id, View.GONE)
      }
      val picture = view.optString("picture").takeIf { it.isNotEmpty() }?.let(BitmapFactory::decodeFile)
      remote.setViewVisibility(R.id.widget_picture, if (picture == null) View.GONE else View.VISIBLE)
      picture?.let { remote.setImageViewBitmap(R.id.widget_picture, it) }

      val foot = view.optJSONObject("foot")
      remote.setViewVisibility(R.id.widget_foot, if (foot == null) View.GONE else View.VISIBLE)
      if (foot == null) return remote
      val counts = foot.getJSONArray("counts")
      val at = countAfter(taps(context, foot.getString("id")), counts.length())
      write(remote, R.id.widget_count, JSONObject(foot.toString()).put("text", counts.getString(at)))
      // Nothing more to count once the last one shows.
      val more = at < counts.length() - 1
      remote.setViewVisibility(R.id.widget_button, if (more) View.VISIBLE else View.GONE)
      if (more) {
        remote.setTextViewText(R.id.widget_button, bold(foot.getString("button")))
        remote.setOnClickPendingIntent(R.id.widget_button, tap(context, foot))
      }
      return remote
    }

    private fun write(remote: RemoteViews, id: Int, line: JSONObject) {
      val text = line.getString("text")
      remote.setViewVisibility(id, if (text.isEmpty()) View.GONE else View.VISIBLE)
      remote.setTextViewText(id, if (line.optBoolean("bold", false)) bold(text) else text)
      colour(line, "color")?.let { remote.setTextColor(id, it) }
      line.optDouble("size", 0.0).takeIf { it > 0 }?.let {
        remote.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, it.toFloat())
      }
    }

    private fun bold(text: String) =
      SpannableString(text).apply { setSpan(StyleSpan(Typeface.BOLD), 0, text.length, 0) }

    private fun colour(from: JSONObject, key: String): Int? =
      from.optString(key).takeIf { it.isNotEmpty() }?.let(Color::parseColor)

    private const val KEEP = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    private fun open(context: Context, url: String, number: Int) = PendingIntent.getActivity(
      context,
      number,
      Intent(Intent.ACTION_VIEW, Uri.parse(url.ifEmpty { "nilayam://" }))
        .setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      KEEP
    )

    private fun tap(context: Context, foot: JSONObject) = PendingIntent.getBroadcast(
      context,
      2,
      Intent(context, HomeWidget::class.java)
        .setAction(TAP)
        .putExtra("id", foot.getString("id"))
        .putExtra("answer", foot.getString("answer")),
      KEEP
    )

    /** A few minutes late is fine, so this never needs an exact time. */
    private fun wakeAt(context: Context, time: Long?) {
      val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val next = PendingIntent.getBroadcast(
        context,
        3,
        Intent(context, HomeWidget::class.java).setAction(NEXT),
        KEEP
      )
      if (time == null) manager.cancel(next) else manager.set(AlarmManager.RTC, time, next)
    }
  }
}
