// Thời gian làm bài = bây giờ - startedAt - pausedMs, nên khoảng đóng app phải được cộng vào pausedMs
// khi khôi phục, nếu không nó bị tính là thời gian làm bài.
// awaySince: mốc bắt đầu "không làm bài" (lúc rời trang/lúc lưu file). Thiếu (dữ liệu cũ) thì giữ nguyên.
export function pausedMsAfterAway(pausedMs, startedAt, awaySince, now) {
  const since = typeof awaySince === 'string' ? Date.parse(awaySince) : awaySince
  if (!startedAt || !since) return pausedMs ?? 0
  return (pausedMs ?? 0) + Math.max(0, now - since)
}
