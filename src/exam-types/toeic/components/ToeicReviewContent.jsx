import { useEffect, useRef, useState } from 'react'
import { isCorrect } from '../../../utils/quiz'
import { ReviewFilterTabs } from '../../../features/results'
import { computePartScoring, getReviewParts, effectiveReviewPart } from '../utils/partScoring'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { filesFromDataTransfer } from '../../../utils/dropFiles'
import PassageQuestionGroup from './PassageQuestionGroup'

const isListening = (part) => part >= 1 && part <= 4

// File kết quả chỉ lưu chữ, không lưu audio/ảnh — ô này cho nạp folder đề ngay tại màn xem đáp án.
function MediaLoader({ questions, getAudioUrl, onLoadMedia }) {
  const inputRef = useRef()
  const [dragOver, setDragOver] = useState(false)
  // Câu trong nhóm Part 3-4 dùng chung audio của câu đầu nhóm nên chỉ đếm theo nhóm
  const units = new Map()
  questions.filter(q => isListening(q.part)).forEach(q => { const k = q.passageId ?? q; if (!units.has(k)) units.set(k, q) })
  if (!units.size || !onLoadMedia) return null
  const missing = [...units.values()].filter(q => !getAudioUrl?.(q)).length
  if (!missing) return null

  return (
    <div
      role="button"
      tabIndex={0}
      className={`rounded-lg border-[1.5px] border-dashed px-3.5 py-3 mb-4 text-sm text-center cursor-pointer transition-colors ${
        dragOver ? 'border-primary text-foreground' : 'border-destructive text-foreground'
      }`}
      onClick={() => inputRef.current.click()}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && inputRef.current.click()}
      onDragOver={e => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={async e => { e.preventDefault(); setDragOver(false); onLoadMedia(await filesFromDataTransfer(e.dataTransfer)) }}
    >
      📁 Thiếu audio cho {missing}/{units.size} mục nghe — bấm chọn hoặc kéo-thả <strong>folder đề</strong> (chứa các folder q1, q2…) để nghe lại và xem ảnh
      <input
        ref={inputRef} type="file" webkitdirectory="" multiple className="hidden"
        onClick={e => e.stopPropagation()}
        onChange={e => { onLoadMedia([...e.target.files]); e.target.value = '' }}
      />
    </div>
  )
}

// Màn xem đáp án TOEIC: mỗi lần 1 Part (tab ở sidebar), mọi Part dùng đúng khung của màn làm bài
// (PassageQuestionGroup) nên layout và giải thích giống hệt lúc làm. Dùng cho cả "vừa nộp bài" lẫn mở lại file kết quả
// đã lưu (passages lấy từ snapshot; file cũ không có thì chỉ thiếu đoạn văn chứ không lỗi).
export default function ToeicReviewContent({
  questions, answers, passages = [], reviewFilter, onFilterChange, highlightIndex, activePart,
  selectedSet, onToggleSelect, onSelectMany, dictationInputs = {},
  getAudioUrl, getAudioLowUrl, getImageUrl, getDifficultyAudio, onLoadMedia,
}) {
  const passageById = Object.fromEntries((passages ?? []).map(p => [p.id, p]))

  const statusOf = (q, i) => {
    const ans = answers[i] ?? new Set()
    if (!ans.size) return 'skipped'
    return isCorrect(q, ans) ? 'correct' : 'wrong'
  }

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

  // Gom theo passage giống màn làm bài; câu không có passage đứng riêng
  const groups = []
  const passageIdx = new Map()
  questions.forEach((q, i) => {
    if ((q.part ?? null) !== currentPart) return
    if (reviewFilter !== 'all' && statusOf(q, i) !== reviewFilter) return
    if (!q.passageId) { groups.push({ passageId: null, items: [q] }); return }
    if (passageIdx.has(q.passageId)) { groups[passageIdx.get(q.passageId)].items.push(q); return }
    passageIdx.set(q.passageId, groups.length)
    groups.push({ passageId: q.passageId, items: [q] })
  })

  // File kết quả cũ không lưu đoạn văn / nhóm audio → vẫn giữ đúng khung, báo cách bổ sung
  const passageOf = (g) => {
    if (!g.passageId) return null
    return passageById[g.passageId] ?? (isListening(currentPart)
      ? { kind: 'audio' }
      : { kind: 'text', content: 'File kết quả này không lưu đoạn văn. Chọn kèm file đề .md gốc khi mở kết quả để hiện đoạn văn.' })
  }

  const revealedAll = Object.fromEntries(questions.map((_, i) => [i, true]))
  const optionStatusAt = (i, key) => {
    const correct = questions[i].correct_answer.includes(key)
    if (answers[i]?.has(key)) return correct ? 'correct' : 'wrong'
    return correct ? 'reveal-correct' : 'none'
  }
  const renderMeta = (q, i) => {
    const status = statusOf(q, i)
    return (
      <div className="flex items-center gap-2">
        {onToggleSelect && (
          <Checkbox checked={selectedSet?.has(i) ?? false} onCheckedChange={() => onToggleSelect(i)} title="Chọn để làm lại" />
        )}
        <Badge
          variant={status === 'correct' ? 'default' : status === 'wrong' ? 'destructive' : 'secondary'}
          className={status === 'correct' ? 'bg-success text-success-foreground' : ''}
        >
          {status === 'correct' ? '✓ Đúng' : status === 'wrong' ? '✗ Sai' : '⏭ Bỏ qua'}
        </Badge>
      </div>
    )
  }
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

      <MediaLoader questions={questions} getAudioUrl={getAudioUrl} onLoadMedia={onLoadMedia} />

      {!groups.length && (
        <p className="text-sm text-muted-foreground text-center py-10">Không có câu nào thuộc mục này</p>
      )}

      {groups.map((g) => (
        <PassageQuestionGroup
          key={g.passageId ?? `s-${questions.indexOf(g.items[0])}`}
          passage={passageOf(g)}
          questions={g.items}
          questionIndexOf={q => questions.indexOf(q)}
          answers={answers}
          revealed={revealedAll}
          locked
          highlightIndex={highlightIndex}
          getOptionStatusAt={optionStatusAt}
          getAudioUrl={getAudioUrl}
          getAudioLowUrl={getAudioLowUrl}
          getImageUrl={getImageUrl}
          getDifficultyAudio={getDifficultyAudio}
          dictationMode
          dictationInputs={dictationInputs}
          renderMeta={renderMeta}
        />
      ))}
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
