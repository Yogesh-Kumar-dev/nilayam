package com.yogeshkumardev.nilayam.home

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.net.Uri
import android.os.Build
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.PathParser
import androidx.core.graphics.drawable.IconCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject

/** An adaptive icon is 108 wide, and only the middle 72 is sure to be seen. */
private const val ICON = 324
private const val DRAWN = 24f
private const val SHARE = 0.4f

/** What Nilayam puts on the phone's home screen. The app decides all of it. */
class HomeModule : Module() {
  private val context: Context
    get() = (appContext.reactContext ?: throw Exceptions.ReactContextLost()).applicationContext

  override fun definition() = ModuleDefinition {
    Name("NilayamHome")

    /** Shown when the app's icon is held down. */
    AsyncFunction("setShortcuts") { json: String ->
      val all = JSONArray(json)
      val shortcuts = List(all.length()) { shortcut(all.getJSONObject(it)) }
      ShortcutManagerCompat.setDynamicShortcuts(context, shortcuts)
    }

    Function("isWidgetUsed") {
      HomeWidget.isUsed(context)
    }

    AsyncFunction("setWidget") { json: String ->
      HomeWidget.save(context, json)
    }

    /** Asks the phone to add it. False if this home screen can't be asked. */
    Function("addWidget") {
      val manager = AppWidgetManager.getInstance(context)
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        manager.isRequestPinAppWidgetSupported &&
        manager.requestPinAppWidget(ComponentName(context, HomeWidget::class.java), null, null)
    }
  }

  private fun shortcut(from: JSONObject) =
    ShortcutInfoCompat.Builder(context, from.getString("id"))
      .setShortLabel(from.getString("label"))
      .setIcon(icon(from))
      .setIntent(
        Intent(Intent.ACTION_VIEW, Uri.parse(from.getString("url"))).setPackage(context.packageName)
      )
      .build()

  /** The app's own line drawing, on the colour of its room. */
  private fun icon(from: JSONObject): IconCompat {
    val bitmap = Bitmap.createBitmap(ICON, ICON, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.drawColor(Color.parseColor(from.getString("back")))
    val scale = ICON * SHARE / DRAWN
    val edge = ICON * (1 - SHARE) / 2
    canvas.translate(edge, edge)
    canvas.scale(scale, scale)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor(from.getString("color"))
      style = Paint.Style.STROKE
      strokeWidth = 2.2f
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
    }
    PathParser.createPathFromPathData(from.getString("icon"))?.let { canvas.drawPath(it, paint) }
    return IconCompat.createWithAdaptiveBitmap(bitmap)
  }
}
