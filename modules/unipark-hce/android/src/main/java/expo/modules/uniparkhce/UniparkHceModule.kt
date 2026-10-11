package expo.modules.uniparkhce

import android.content.Intent
import android.content.pm.PackageManager
import android.nfc.NfcAdapter
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Cầu nối JS cho thẻ UniPark+ giả lập: kiểm tra NFC, bật/tắt mã lượt chạm, báo khi được chạm. */
class UniparkHceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("UniparkHce")

    Events("onTap")

    OnCreate {
      UniparkHceState.listener = { accepted ->
        sendEvent("onTap", mapOf("accepted" to accepted))
      }
    }

    OnDestroy {
      UniparkHceState.listener = null
      UniparkHceState.disarm()
    }

    /** "unsupported" | "disabled" | "ready" */
    Function("getAvailability") {
      availability()
    }

    Function("arm") { tokenHex: String, ttlMs: Int ->
      UniparkHceState.arm(hexToBytes(tokenHex), ttlMs.toLong())
    }

    Function("disarm") {
      UniparkHceState.disarm()
    }

    Function("openNfcSettings") {
      val intent = Intent(Settings.ACTION_NFC_SETTINGS)
      val activity = appContext.currentActivity
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        appContext.reactContext?.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }
  }

  private fun availability(): String {
    val context = appContext.reactContext ?: return "unsupported"
    if (!context.packageManager.hasSystemFeature(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION)) {
      return "unsupported"
    }
    val adapter = NfcAdapter.getDefaultAdapter(context) ?: return "unsupported"
    return if (adapter.isEnabled) "ready" else "disabled"
  }

  private fun hexToBytes(hex: String): ByteArray {
    require(hex.length == 32 && hex.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) {
      "Mã lượt chạm phải là 32 ký tự hex"
    }
    return ByteArray(16) { index -> hex.substring(index * 2, index * 2 + 2).toInt(16).toByte() }
  }
}
