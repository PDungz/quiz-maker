import { isCorrect } from '../../../utils/quiz'

const DEFAULT_PART_PASS_PCT = 70

// Tính đúng/sai/% riêng cho TỪNG Part trong 1 lượt làm TOEIC, so với ngưỡng mục tiêu riêng của
// Part đó (partPassPct[part], mặc định 70% nếu không set) — khác computeScoring (dùng chung Quiz/
// TOEIC) chỉ tính 1 con số tổng cho cả bài. Chỉ tính các Part thực sự có câu hỏi trong questions.
// partPassPct: { [part]: pct } — Part không có trong map dùng mặc định DEFAULT_PART_PASS_PCT.
export function computePartScoring(questions, answers, partPassPct = {}) {
  const parts = [...new Set(questions.map(q => q.part).filter(p => p != null))].sort((a, b) => a - b)

  return parts.map(part => {
    const partQuestions = questions
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => q.part === part)

    const total = partQuestions.length
    const correct = partQuestions.filter(({ q, i }) => isCorrect(q, answers[i])).length
    const skipped = partQuestions.filter(({ i }) => !(answers[i]?.size)).length
    const pct = total ? Math.round((correct / total) * 100) : 0
    const passPct = partPassPct[part] ?? DEFAULT_PART_PASS_PCT
    const passed = pct >= passPct

    return { part, total, correct, skipped, pct, passPct, passed }
  })
}

// Các Part có trong đề, tăng dần (câu không có part gom vào null ở cuối).
export function getReviewParts(questions) {
  return [...new Set(questions.map(q => q.part ?? null))].sort((a, b) => (a ?? Infinity) - (b ?? Infinity))
}

// Part đang xem thực tế: activePart nếu còn hợp lệ, không thì Part đầu tiên.
export function effectiveReviewPart(questions, activePart) {
  const parts = getReviewParts(questions)
  return parts.includes(activePart) ? activePart : parts[0]
}

export { DEFAULT_PART_PASS_PCT }
