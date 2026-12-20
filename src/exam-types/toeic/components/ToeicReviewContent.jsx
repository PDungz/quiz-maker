import { useEffect } from 'react'
import { isCorrect } from '../../../utils/quiz'
import { ReviewFilterTabs, ExplanationText } from '../../../features/results'
import { computePartScoring, getReviewParts, effectiveReviewPart } from '../utils/partScoring'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import OptionItem from '@/components/OptionItem'

const STATUS_BORDER = {
  correct: 'border-l-success',
  wrong: 'border-l-destructive',
  skipped: 'border-l-muted-foreground',
}

const PART_LABEL = {
  1: 'Mô tả tranh', 2: 'Hỏi - đáp', 3: 'Hội thoại', 4: 'Bài nói ngắn',
  5: 'Điền từ vào câu', 6: 'Điền từ vào đoạn văn', 7: 'Đọc hiểu',
}

function ExplanationBlock({ q, status, correctText, compact, label }) {
  return (
    <details
      className="bg-muted border border-border border-l-[3px] border-l-muted-foreground rounded-lg p-3.5"
      open={!compact || status !== 'correct'}
    >
      <summary className="cursor-pointer select-none text-xs text-muted-foreground uppercase tracking-wide font-semibold">
        {label ?? 'Giải thích'}
        {compact && <span className={status === 'correct' ? ' text-success' : status === 'wrong' ? ' text-destructive' : ''}> {status === 'correct' ? '✓' : status === 'wrong' ? '✗' : '⏭'}</span>}
      </summary>
      <div className="mt-1.5">
        {q.explanation ? (
          <ExplanationText text={q.explanation} className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed" />
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có giải thích cho câu này. Đáp án đúng: {correctText}.</p>
        )}
      </div>
    </details>
  )
}

function ReviewQuestionCard({ q, i, ans, status, highlightIndex, selectedSet, onToggleSelect, dictationInput, compact }) {
  const ck = new Set(q.correct_answer)
  const isSkipped = status === 'skipped'
  const correctText = [...ck].map(k => `${k}. ${q.options[k] ?? ''}`).join('; ')
  const chosenText = [...ans].map(k => `${k}. ${q.options[k] ?? ''}`).join('; ')

  return (
    <Card
      id={`review-q-${i}`}
      className={`scroll-mt-4 border-l-[3px] ${STATUS_BORDER[status]} ${
        i === highlightIndex ? 'ring-2 ring-primary shadow-[0_0_0_4px_rgba(127,127,127,0.18)] transition-shadow duration-150' : ''
      }`}
    >
      <CardContent className="flex flex-col gap-3.5">
        <div className="flex gap-2 flex-wrap items-center">
          {onToggleSelect && (
            <Checkbox
              checked={selectedSet?.has(i) ?? false}
              onCheckedChange={() => onToggleSelect(i)}
              title="Chọn để làm lại"
            />
          )}
          <Badge
            variant={status === 'correct' ? 'default' : status === 'wrong' ? 'destructive' : 'secondary'}
            className={status === 'correct' ? 'bg-success text-success-foreground' : ''}
          >
            {isSkipped ? '⏭ Bỏ qua' : status === 'correct' ? '✓ Đúng' : '✗ Sai'}
          </Badge>
          {q.difficulty && <Badge variant="secondary">{q.difficulty}</Badge>}
          <span className="ml-auto text-sm font-semibold text-muted-foreground">Câu {q.number ?? i + 1}</span>
        </div>

        <p className={`font-medium leading-relaxed whitespace-pre-wrap ${compact ? 'text-sm' : 'text-base'}`}>{q.question}</p>

        <div className="flex flex-col gap-2">
          {Object.entries(q.options).map(([key, val]) => {
            let st = 'none'
            if (ck.has(key) && ans.has(key)) st = 'correct'
            else if (!ck.has(key) && ans.has(key)) st = 'wrong'
            else if (ck.has(key)) st = 'reveal-correct'
            return <OptionItem key={key} optionKey={key} text={val} status={st} disabled />
          })}
        </div>

        {status !== 'correct' && (
          <p className="text-sm">
            {!isSkipped && <><span className="text-destructive font-medium">Bạn chọn: {chosenText}</span> · </>}
            <span className="text-success font-medium">Đáp án đúng: {correctText}</span>
          </p>
        )}

        {q.transcript && (
          <div className="bg-muted/60 border border-border rounded-lg p-3.5">
            <h4 className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide font-semibold">Transcript</h4>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{q.transcript}</p>
          </div>
        )}

        {dictationInput?.length > 0 && (
          <div className="text-sm text-muted-foreground">
            <span className="font-semibold">Đã gõ lại (nghe chép):</span> {dictationInput.map(v => v || '(bỏ trống)').join(' / ')}
          </div>
        )}

        {!compact && <ExplanationBlock q={q} status={status} correctText={correctText} compact={false} />}
      </CardContent>
    </Card>
  )
}

// Màn xem đáp án riêng cho TOEIC: chia theo Part (tiêu đề + điểm từng Part), Part 6-7 hiện kèm
// đoạn văn dùng chung ở trên cụm câu hỏi của nó. Dùng cho cả "vừa nộp bài" lẫn mở lại file kết quả
// đã lưu (passages lấy từ snapshot; file cũ không có thì chỉ thiếu đoạn văn chứ không lỗi).
export default function ToeicReviewContent({
  questions, answers, passages = [], reviewFilter, onFilterChange, highlightIndex, activePart,
  selectedSet, onToggleSelect, onSelectMany, dictationInputs = {}, partPassPct = {},
}) {
  const passageById = Object.fromEntries((passages ?? []).map(p => [p.id, p]))
  const partScores = computePartScoring(questions, answers, partPassPct)
  const scoreByPart = Object.fromEntries(partScores.map(s => [s.part, s]))

  const statusOf = (q, i) => {
    const ans = answers[i] ?? new Set()
    if (!ans.size) return 'skipped'
    return isCorrect(q, ans) ? 'correct' : 'wrong'
  }

  // Gom theo Part (tăng dần) → trong Part gom theo passage (giữ thứ tự xuất hiện); câu không có
  // passage đứng riêng. Câu không có part gom vào nhóm null ("Khác") ở cuối.
  const partKeys = [...new Set(questions.map(q => q.part ?? null))]
    .sort((a, b) => (a ?? Infinity) - (b ?? Infinity))

  // Tab Part giống màn làm bài: mỗi lần chỉ xem 1 Part (mặc định Part đầu tiên)
  const currentPart = effectiveReviewPart(questions, activePart)

  // Bấm ô số câu ở sidebar: nơi cha đã chuyển tab Part, ở đây chỉ cuộn tới câu sau khi tab render.
  useEffect(() => {
    if (highlightIndex == null) return
    const t = setTimeout(() => {
      document.getElementById(`review-q-${highlightIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
    return () => clearTimeout(t)
  }, [highlightIndex])

  const partBlocks = partKeys.filter(part => part === currentPart).map(part => {
    const groups = []
    const passageIdx = new Map()
    questions.forEach((q, i) => {
      if ((q.part ?? null) !== part) return
      if (reviewFilter !== 'all' && statusOf(q, i) !== reviewFilter) return
      const item = { q, i }
      if (!q.passageId) { groups.push({ passage: null, items: [item] }); return }
      if (passageIdx.has(q.passageId)) groups[passageIdx.get(q.passageId)].items.push(item)
      else {
        passageIdx.set(q.passageId, groups.length)
        groups.push({ passage: passageById[q.passageId] ?? null, passageId: q.passageId, items: [item] })
      }
    })
    return { part, groups }
  })

  const renderCard = (compact) => ({ q, i }) => (
    <ReviewQuestionCard
      key={i} q={q} i={i} compact={compact}
      ans={answers[i] ?? new Set()}
      status={statusOf(q, i)}
      highlightIndex={highlightIndex}
      selectedSet={selectedSet}
      onToggleSelect={onToggleSelect}
      dictationInput={dictationInputs[i]}
    />
  )

  const anyShown = partBlocks.some(b => b.groups.length)

  return (
    <>
      <ReviewFilterTabs
        questions={questions}
        answers={answers}
        reviewFilter={reviewFilter}
        onFilterChange={onFilterChange}
        selectedSet={selectedSet}
        onSelectMany={onSelectMany}
      />

      {!anyShown && (
        <p className="text-sm text-muted-foreground text-center py-10">Không có câu nào thuộc mục này</p>
      )}

      {partBlocks.map(({ part, groups }) => {
        if (!groups.length) return null
        const s = scoreByPart[part]
        return (
          <section key={part ?? 'other'} id={`review-part-${part ?? 'other'}`} className="scroll-mt-4 mb-8">
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-base font-bold">
                {part != null ? `Part ${part}` : 'Khác'}
                {PART_LABEL[part] && <span className="font-normal text-muted-foreground"> · {PART_LABEL[part]}</span>}
              </h2>
              {s && (
                <Badge variant={s.passed ? 'default' : 'destructive'} className={s.passed ? 'bg-success text-success-foreground' : ''}>
                  {s.correct}/{s.total} · {s.pct}%
                </Badge>
              )}
              <div className="flex-1 h-px bg-border" />
            </div>

            <div className="flex flex-col gap-5">
              {groups.map((g, gi) => g.passage || g.passageId ? (
                <Card key={g.passageId ?? g.passage?.id ?? gi} className="bg-muted/40">
                  <CardContent className="flex flex-col gap-4">
                    <Badge variant="secondary" className="self-start">
                      {g.items.length} câu hỏi chung {g.passage?.kind === 'audio' ? 'audio' : 'đoạn văn'}
                    </Badge>
                    <div className="grid lg:grid-cols-2 gap-4 items-start">
                      <div className="flex flex-col gap-3 lg:sticky lg:top-2 lg:max-h-[calc(100vh-8rem)]">
                        <Card className="min-h-0 lg:max-h-[45%] overflow-y-auto shrink-0">
                          <CardContent className="flex flex-col gap-2">
                            <h4 className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Đoạn văn</h4>
                            {g.passage ? (
                              <>
                                {g.passage.title && <h3 className="font-semibold">{g.passage.title}</h3>}
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">{g.passage.content}</p>
                              </>
                            ) : (
                              <p className="text-sm text-muted-foreground italic">
                                Không có nội dung đoạn văn trong file kết quả này (file xuất từ bản cũ). Chọn kèm file đề .md gốc khi mở kết quả để hiện đoạn văn.
                              </p>
                            )}
                          </CardContent>
                        </Card>
                        <Card className="min-h-0 flex-1 overflow-y-auto">
                          <CardContent className="flex flex-col gap-2">
                            <h4 className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Giải thích</h4>
                            {g.items.map(({ q, i }) => (
                              <ExplanationBlock
                                key={i} q={q} compact label={`Câu ${q.number ?? i + 1}`}
                                status={statusOf(q, i)}
                                correctText={[...new Set(q.correct_answer)].map(k => `${k}. ${q.options[k] ?? ''}`).join('; ')}
                              />
                            ))}
                          </CardContent>
                        </Card>
                      </div>
                      <div className="flex flex-col gap-3">{g.items.map(renderCard(true))}</div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div key={`s-${gi}`} className="flex flex-col gap-3">{g.items.map(renderCard(false))}</div>
              ))}
            </div>
          </section>
        )
      })}
    </>
  )
}

// Khối "Theo Part" trong sidebar kết quả (đúng/sai/% từng Part so với mục tiêu).
export function PartScoreList({ scores }) {
  if (!scores?.length) return null
  return (
    <div className="w-full flex flex-col gap-1.5 text-sm">
      <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Theo Part</div>
      {scores.map(({ part, total, correct, pct, passPct, passed }) => (
        <div key={part} className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Part {part} ({correct}/{total})</span>
          <span className={`font-semibold ${passed ? 'text-success' : 'text-destructive'}`}>
            {pct}% {passed ? '✓' : '✗'} <span className="text-muted-foreground font-normal">/ mục tiêu {passPct}%</span>
          </span>
        </div>
      ))}
    </div>
  )
}

// Tab Part đặt trong sidebar (giống màn làm bài) — mỗi tab hiện số đúng/tổng của Part đó.
export function ReviewPartTabs({ questions, answers, partPassPct = {}, activePart, onChange }) {
  const parts = getReviewParts(questions)
  if (parts.length < 2) return null
  const current = effectiveReviewPart(questions, activePart)
  const scoreByPart = Object.fromEntries(computePartScoring(questions, answers, partPassPct).map(s => [s.part, s]))
  return (
    <div className="flex gap-1 bg-muted border rounded-lg w-full mt-4">
      {parts.map(part => {
        const sc = scoreByPart[part]
        return (
          <Button
            key={part ?? 'other'}
            variant={current === part ? 'default' : 'secondary'}
            size="sm"
            className="flex-1"
            onClick={() => onChange(part)}
          >
            {part != null ? `Part ${part}` : 'Khác'}
            {sc && <span className="opacity-80 font-normal">{sc.correct}/{sc.total}</span>}
          </Button>
        )
      })}
    </div>
  )
}
