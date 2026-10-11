package expo.modules.uniparkhce

import android.nfc.cardemulation.HostApduService
import android.os.Bundle

/**
 * Thẻ UniPark+ giả lập (Host Card Emulation).
 *
 * Đầu đọc MFRC522 ở cổng gửi SELECT AID F0554E495041524B. Chỉ khi khách đang bật "Bắt đầu chạm"
 * trong app (UniparkHceState còn mã) mới trả [01][mã lượt chạm 16 byte][90 00]; còn lại trả 6A82
 * như máy không có ứng dụng này - điện thoại để trong túi không bao giờ tự trả lời đầu đọc.
 * Định dạng phải khớp firmware (esp-devkit-main/v5) và PHONE_HCE_AID ở backend.
 */
class UniparkHceService : HostApduService() {

  override fun processCommandApdu(commandApdu: ByteArray?, extras: Bundle?): ByteArray {
    if (commandApdu == null || !isSelectUniPark(commandApdu)) {
      return SW_INS_NOT_SUPPORTED
    }
    val token = UniparkHceState.activeToken()
    if (token == null) {
      UniparkHceState.notifyTap(false)
      return SW_NOT_FOUND
    }
    UniparkHceState.notifyTap(true)
    return byteArrayOf(PROTOCOL_VERSION) + token + SW_OK
  }

  override fun onDeactivated(reason: Int) = Unit

  companion object {
    private const val PROTOCOL_VERSION: Byte = 0x01

    // "F0" (dải AID riêng) + "UNIPARK"
    private val AID = byteArrayOf(
      0xF0.toByte(), 0x55, 0x4E, 0x49, 0x50, 0x41, 0x52, 0x4B
    )
    private val SW_OK = byteArrayOf(0x90.toByte(), 0x00)
    private val SW_NOT_FOUND = byteArrayOf(0x6A, 0x82.toByte())
    private val SW_INS_NOT_SUPPORTED = byteArrayOf(0x6D, 0x00)

    private fun isSelectUniPark(apdu: ByteArray): Boolean {
      if (apdu.size < 5 + AID.size) {
        return false
      }
      val isSelectByName = apdu[0] == 0x00.toByte() &&
        apdu[1] == 0xA4.toByte() &&
        apdu[2] == 0x04.toByte()
      if (!isSelectByName || (apdu[4].toInt() and 0xFF) != AID.size) {
        return false
      }
      return apdu.copyOfRange(5, 5 + AID.size).contentEquals(AID)
    }
  }
}
