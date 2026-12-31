package com.yogeshkumardev.nilayam.usage

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Bundle
import android.util.Log
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import kotlin.concurrent.thread

private const val MATCH_PARENT = ViewGroup.LayoutParams.MATCH_PARENT
private const val WRAP_CONTENT = ViewGroup.LayoutParams.WRAP_CONTENT

private const val APP = "app"
private const val NAME = "name"
private const val MINUTES = "minutes"

private const val NIGHT = 0xFF17131F.toInt()
private const val WALL = 0xFF2A2440.toInt()
private const val ROOF = 0xFF3B3358.toInt()
private const val LAMP = 0xFFF6BE4B.toInt()
private const val INK = 0xFF1F1A2B.toInt()
private const val WHITE = 0xFFFFFFFF.toInt()
private const val SOFT = 0xFFCFC7DE.toInt()

/**
 * Stands in front of an app whose time is up. It is drawn here and not in React,
 * so it is there at once and works while Nilayam is closed.
 */
class CoverActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val app = intent?.getStringExtra(APP)
    val name = intent?.getStringExtra(NAME)
    if (app == null || name == null) {
      finish()
      return
    }
    title = "Time’s up for $name"
    setContentView(content(app, name, intent.getIntExtra(MINUTES, 0)))
  }

  private fun content(app: String, name: String, minutes: Int): View {
    val words = column().apply {
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(dp(28), dp(64), dp(28), dp(24))
      addView(label("Lights out for $name", "title", 38f, WHITE))
      addView(
        label("That’s your ${inWords(minutes)} for today. It opens again tomorrow.", "text", 18f, SOFT),
        LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(14) }
      )
    }
    val buttons = column().apply {
      setPadding(dp(16), 0, dp(16), dp(20))
      addView(button("Close", LAMP, INK) { goHome() })
      addView(
        button("$MORE_MINUTES more minutes", 0, WHITE) { view -> giveMore(view, app) },
        LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(4) }
      )
    }
    // Large text can be taller than the screen, so the words scroll and the buttons stay.
    val scroll = ScrollView(this).apply { addView(words) }
    val page = column().apply {
      addView(scroll, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
      addView(buttons, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
    }
    return FrameLayout(this).apply {
      setBackgroundColor(NIGHT)
      addView(HouseAtNight(context), FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
      addView(page, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
      setOnApplyWindowInsetsListener { _, insets ->
        @Suppress("DEPRECATION")
        page.setPadding(
          insets.systemWindowInsetLeft,
          insets.systemWindowInsetTop,
          insets.systemWindowInsetRight,
          insets.systemWindowInsetBottom
        )
        insets
      }
    }
  }

  private fun giveMore(view: View, app: String) {
    view.isEnabled = false
    val context = applicationContext
    thread {
      try {
        Limits.giveMore(context, app)
      } catch (error: Exception) {
        Log.w("NilayamLimits", "Could not give more time", error)
      }
      // The app is right behind this screen.
      runOnUiThread { finish() }
    }
  }

  private fun goHome() {
    try {
      startActivity(
        Intent(Intent.ACTION_MAIN)
          .addCategory(Intent.CATEGORY_HOME)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    } catch (error: ActivityNotFoundException) {
      Log.w("NilayamLimits", "There is no home screen", error)
    }
    finish()
  }

  /** Going back would only open the app again. */
  @Deprecated("Deprecated in Java")
  @Suppress("DEPRECATION", "MissingSuperCall", "GestureBackNavigation")
  override fun onBackPressed() {
    goHome()
  }

  private fun column() = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }

  private fun label(words: String, letters: String, size: Float, color: Int) = TextView(this).apply {
    text = words
    typeface = font(letters)
    gravity = Gravity.CENTER
    setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    setTextColor(color)
    setLineSpacing(0f, 1.1f)
  }

  private fun button(words: String, fill: Int, color: Int, press: (View) -> Unit) = Button(this).apply {
    text = words
    typeface = font("button")
    isAllCaps = false
    stateListAnimator = null
    minimumHeight = dp(54)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
    setTextColor(color)
    background = RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), rounded(fill), rounded(WHITE))
    setOnClickListener { press(it) }
  }

  private fun rounded(color: Int) = GradientDrawable().apply {
    setColor(color)
    cornerRadius = dp(16).toFloat()
  }

  /** The same letters as the rest of Nilayam, or the phone's own if they don't load. */
  private fun font(name: String): Typeface = try {
    Typeface.createFromAsset(assets, "cover/$name.ttf")
  } catch (_: RuntimeException) {
    Typeface.DEFAULT_BOLD
  }

  private fun dp(size: Int) = (size * resources.displayMetrics.density + 0.5f).toInt()

  companion object {
    /** Starting it again replaces the one that is there. */
    fun intent(context: Context, limit: Limit): Intent =
      Intent(context, CoverActivity::class.java)
        .putExtra(APP, limit.app)
        .putExtra(NAME, limit.name)
        .putExtra(MINUTES, limit.minutes)
        .addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
            Intent.FLAG_ACTIVITY_CLEAR_TASK or
            Intent.FLAG_ACTIVITY_NO_ANIMATION
        )
  }
}

/** The house at the bottom, asleep but for one window. Drawn 390 wide and 330 tall. */
private class HouseAtNight(context: Context) : View(context) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val wall = shape(0f to 330f, 0f to 120f, 195f to 14f, 390f to 120f, 390f to 330f)
  private val roof = shape(0f to 120f, 195f to 14f, 390f to 120f, 390f to 140f, 195f to 34f, 0f to 140f)
  private val windows = Path().apply { for (x in listOf(58f, 130f, 228f, 300f)) arch(x, 129f, 34f, 180f) }
  private val attic = Path().apply { arch(176f, 79f, 38f, 112f) }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val scale = width / 390f
    // On a wide screen the house stays low, and its walls go down past the edge.
    canvas.translate(0f, height - minOf(330f * scale, height * 0.4f))
    canvas.scale(scale, scale)
    fill(canvas, wall, WALL)
    fill(canvas, roof, ROOF)
    fill(canvas, windows, NIGHT)
    fill(canvas, attic, LAMP)
  }

  private fun fill(canvas: Canvas, path: Path, color: Int) {
    paint.color = color
    canvas.drawPath(path, paint)
  }

  private fun shape(vararg points: Pair<Float, Float>) = Path().apply {
    moveTo(points[0].first, points[0].second)
    for (point in points.drop(1)) lineTo(point.first, point.second)
    close()
  }

  private fun Path.arch(left: Float, top: Float, width: Float, bottom: Float) {
    moveTo(left, bottom)
    lineTo(left, top + width / 2)
    arcTo(left, top, left + width, top + width, 180f, 180f, false)
    lineTo(left + width, bottom)
    close()
  }
}
