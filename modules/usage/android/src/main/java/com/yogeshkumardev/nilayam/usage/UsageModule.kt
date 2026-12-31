package com.yogeshkumardev.nilayam.usage

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

private const val ICON_PX = 128

class UsageModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("NilayamUsage")

    Function("hasAccess") {
      PhoneUsage.hasAccess(context)
    }

    Function("openAccessSettings") {
      val self = Uri.fromParts("package", context.packageName, null)
      val settings = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
      // Some phones open our own switch, and others only have the list of apps.
      open(Intent(settings).setData(self)) || open(settings)
    }

    Function("openAppInfo") {
      val self = Uri.fromParts("package", context.packageName, null)
      open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).setData(self))
    }

    Function("canCover") {
      PhoneUsage.canCover(context)
    }

    Function("openCoverSettings") {
      val self = Uri.fromParts("package", context.packageName, null)
      val settings = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
      open(Intent(settings).setData(self)) || open(settings)
    }

    Function("isDialer") { app: String ->
      PhoneUsage.isDialer(context, app)
    }

    /** Every app that can be opened, apart from this one and the home screen. */
    AsyncFunction("getApps") {
      val manager = context.packageManager
      val hidden = PhoneUsage.homeApps(context) + context.packageName
      manager
        .queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        .map { it.activityInfo.applicationInfo }
        .distinctBy { it.packageName }
        .filter { it.packageName !in hidden }
        .map { mapOf("app" to it.packageName, "name" to it.loadLabel(manager).toString()) }
    }

    /** Milliseconds for each app between each pair of times. */
    AsyncFunction("getUsage") { bounds: List<Double> ->
      PhoneUsage.read(context, bounds.map { it.toLong() }, System.currentTimeMillis()).spans
        .map { span -> span.mapValues { it.value.toDouble() } }
    }

    AsyncFunction("getIcon") { app: String ->
      icon(app)
    }

    AsyncFunction("setLimits") { json: String ->
      Limits.replace(context.applicationContext, json)
    }
  }

  private fun open(intent: Intent): Boolean = try {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    true
  } catch (_: ActivityNotFoundException) {
    false
  }

  private fun icon(app: String): String? {
    val drawable = try {
      context.packageManager.getApplicationIcon(app)
    } catch (_: PackageManager.NameNotFoundException) {
      return null
    }
    val bitmap = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
    drawable.setBounds(0, 0, ICON_PX, ICON_PX)
    drawable.draw(Canvas(bitmap))
    val bytes = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 100, bytes)
    bitmap.recycle()
    return "data:image/png;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
  }
}
