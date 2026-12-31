package com.yogeshkumardev.nilayam.contactpicker

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract.CommonDataKinds.Phone
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Opens the phone's own list of contacts to choose one number. Android then lets us
 * read that number and nothing else, so this needs no permission to see contacts.
 */
class ContactPickerModule : Module() {
  private lateinit var picker: AppContextActivityResultLauncher<String, Uri?>

  override fun definition() = ModuleDefinition {
    Name("NilayamContactPicker")

    RegisterActivityContracts {
      picker = registerForActivityResult(PickNumber())
    }

    /** The name, number and kind of number, or null if nothing was chosen. */
    AsyncFunction("pickNumber") Coroutine { ->
      picker.launch(Phone.CONTENT_TYPE)?.let { read(it) }
    }
  }

  private fun read(uri: Uri): Map<String, String>? {
    val context = appContext.reactContext ?: return null
    val columns = arrayOf(Phone.DISPLAY_NAME, Phone.NUMBER, Phone.TYPE, Phone.LABEL)
    return context.contentResolver.query(uri, columns, null, null, null)?.use { row ->
      if (!row.moveToFirst()) return null
      mapOf(
        "name" to row.getString(0).orEmpty(),
        "number" to row.getString(1).orEmpty(),
        "kind" to Phone.getTypeLabel(context.resources, row.getInt(2), row.getString(3)).toString(),
      )
    }
  }
}

private class PickNumber : AppContextActivityResultContract<String, Uri?> {
  override fun createIntent(context: Context, input: String): Intent =
    Intent(Intent.ACTION_PICK).setType(input)

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): Uri? =
    intent?.data?.takeIf { resultCode == Activity.RESULT_OK }
}
