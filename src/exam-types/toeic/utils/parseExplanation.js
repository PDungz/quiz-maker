// Tách explanation TOEIC (chuẩn: Dịch / Chọn X vì / Các đáp án / Ghi nhớ) thành các phần để trình
// bày riêng. Không đúng chuẩn (không có dòng "- (A) … → ĐÚNG/loại") thì trả null → hiện text thô.
const OPTION_LINE_RE = /^\s*-\s*\(([A-D])\)\s*(.+?)\s*→\s*(ĐÚNG|loại)[,.:]?\s*(.*)$/
// Bắt đầu phần từ vựng trong lý do: "bench" (danh từ) = ghế dài; "fountain" (danh từ) = …
const VOCAB_START_RE = /"[^"]+"\s*\([^)]*\)\s*=/

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export function parseExplanation(text) {
  const intro = []
  const options = []
  const outro = []
  text.split('\n').forEach(raw => {
    const line = raw.trim()
    if (!line || /^Các đáp án:?$/i.test(line)) return
    const m = line.match(OPTION_LINE_RE)
    if (m) {
      const [, key, head, verdict, rest] = m
      const at = rest.search(VOCAB_START_RE)
      const reason = (at === -1 ? rest : rest.slice(0, at)).trim()
      const vocab = at === -1 ? [] : rest.slice(at).split(/;\s*(?=")/).map(v => v.replace(/[.;]\s*$/, ''))
      options.push({ key, head, correct: verdict === 'ĐÚNG', reason: reason && capitalize(reason), vocab })
    } else {
      (options.length ? outro : intro).push(line)
    }
  })
  return options.length ? { intro, options, outro } : null
}
