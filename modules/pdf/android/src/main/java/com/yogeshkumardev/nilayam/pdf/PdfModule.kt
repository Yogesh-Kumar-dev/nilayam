package com.yogeshkumardev.nilayam.pdf

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.pdf.PdfDocument
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

private const val PAGE_WIDTH = 595

/** Turns a PDF into pictures of its pages, and pictures back into a PDF to send. */
class PdfModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NilayamPdf")

    /** Writes `page-0.jpg` and so on into a folder, and returns how many. */
    AsyncFunction("toImages") { uri: String, folder: String, longest: Int, most: Int ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val file = context.contentResolver.openFileDescriptor(Uri.parse(uri), "r")
        ?: throw CodedException("The file could not be opened")
      val renderer = try {
        PdfRenderer(file)
      } catch (error: SecurityException) {
        file.close()
        throw CodedException("This PDF has a password", error)
      } catch (error: Exception) {
        file.close()
        throw CodedException("This PDF could not be read", error)
      }
      renderer.use { pdf ->
        val count = minOf(pdf.pageCount, most)
        for (i in 0 until count) {
          pdf.openPage(i).use { page ->
            val scale = longest.toFloat() / maxOf(page.width, page.height)
            val bitmap = Bitmap.createBitmap(
              maxOf(1, (page.width * scale).toInt()),
              maxOf(1, (page.height * scale).toInt()),
              Bitmap.Config.ARGB_8888,
            )
            // A PDF has no paper of its own.
            bitmap.eraseColor(Color.WHITE)
            page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            FileOutputStream(File(folder, "page-$i.jpg")).use {
              bitmap.compress(Bitmap.CompressFormat.JPEG, 85, it)
            }
            bitmap.recycle()
          }
        }
        count
      }
    }

    /** One page for each picture. */
    AsyncFunction("fromImages") { images: List<String>, target: String ->
      val pdf = PdfDocument()
      try {
        images.forEachIndexed { i, path ->
          val bitmap = BitmapFactory.decodeFile(path)
            ?: throw CodedException("A page could not be read")
          val height = maxOf(1, PAGE_WIDTH * bitmap.height / bitmap.width)
          val page = pdf.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, height, i + 1).create())
          val whole = Rect(0, 0, PAGE_WIDTH, height)
          page.canvas.drawBitmap(bitmap, null, whole, Paint(Paint.FILTER_BITMAP_FLAG))
          pdf.finishPage(page)
          bitmap.recycle()
        }
        FileOutputStream(File(target)).use { pdf.writeTo(it) }
      } finally {
        pdf.close()
      }
    }
  }
}
