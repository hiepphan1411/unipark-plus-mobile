package expo.modules.uniparkhce

import android.os.SystemClock

/**
 * Mã lượt chạm đang bật, dùng chung giữa module JS và dịch vụ HCE (cùng tiến trình app).
 * Chỉ nằm trong bộ nhớ: app bị tắt là thẻ giả lập thôi trả lời - không có gì lưu lại máy.
 */
internal object UniparkHceState {
  @Volatile
  private var token: ByteArray? = null

  @Volatile
  private var expiresAt: Long = 0L

  /** Báo cho JS mỗi lần đầu đọc gọi tới ứng dụng UniPark+ (accepted = có trả mã). */
  @Volatile
  var listener: ((Boolean) -> Unit)? = null

  fun arm(token: ByteArray, ttlMs: Long) {
    this.token = token
    expiresAt = SystemClock.elapsedRealtime() + ttlMs
  }

  fun disarm() {
    token = null
    expiresAt = 0L
  }

  /** Mã còn hạn, hoặc null. Không xoá mã sau khi đưa: đầu đọc mất sóng giữa chừng thì chạm lại được. */
  fun activeToken(): ByteArray? {
    val current = token ?: return null
    if (SystemClock.elapsedRealtime() > expiresAt) {
      disarm()
      return null
    }
    return current
  }

  fun notifyTap(accepted: Boolean) {
    listener?.invoke(accepted)
  }
}
