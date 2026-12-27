import { ExplanationText } from '../../../features/results'
import { parseExplanation } from '../utils/parseExplanation'

const TEXT = 'text-sm leading-relaxed'

// "Dịch: …" / "Chọn B vì: …" / "Ghi nhớ: …" — in đậm nhãn đầu dòng để dễ quét mắt
function LabeledLine({ line }) {
  const m = line.match(/^(Dịch|Chọn [A-D] vì|Ghi nhớ):\s*(.*)$/)
  if (!m) return <p className={TEXT}><ExplanationText text={line} /></p>
  return (
    <p className={TEXT}>
      <span className="font-semibold text-foreground">{m[1]}: </span>
      <ExplanationText text={m[2]} />
    </p>
  )
}

// Phần giải thích đáp án TOEIC, mỗi đáp án 1 ô: câu gốc + ĐÚNG/loại → dịch → lý do → từ vựng.
// Listening: explanation chỉ có bản dịch, câu gốc lấy từ options của câu hỏi.
export default function ToeicExplanation({ text, options, isListening }) {
  const parsed = parseExplanation(text)
  if (!parsed) {
    return <ExplanationText text={text} className={`${TEXT} text-muted-foreground whitespace-pre-wrap`} />
  }

  return (
    <div className="flex flex-col gap-3 text-muted-foreground">
      {parsed.intro.map((line, i) => <LabeledLine key={i} line={line} />)}

      <div className="flex flex-col gap-2">
        {parsed.options.map(o => {
          const original = isListening ? options[o.key] : null
          return (
            <div key={o.key} className={`rounded-lg border p-2.5 flex flex-col gap-1.5 bg-background ${o.correct ? 'border-success' : 'border-border'}`}>
              <div className="flex items-start gap-2">
                <span className={`w-6 h-6 shrink-0 rounded-md flex items-center justify-center text-xs font-bold ${o.correct ? 'bg-success text-success-foreground' : 'bg-muted'}`}>{o.key}</span>
                <p className={`${TEXT} flex-1 font-medium text-foreground`}><ExplanationText text={original ?? o.head} /></p>
                <span className={`shrink-0 text-xs font-semibold mt-0.5 ${o.correct ? 'text-success' : 'text-destructive'}`}>{o.correct ? '✓ Đúng' : '✗ Loại'}</span>
              </div>
              <div className="pl-8 flex flex-col gap-1">
                {original && <p className={`${TEXT} italic`}><ExplanationText text={o.head} /></p>}
                {o.reason && <p className={TEXT}><ExplanationText text={o.reason} /></p>}
                {o.vocab.length > 0 && (
                  <ul className="text-xs leading-relaxed border-t pt-1.5 mt-0.5">
                    {o.vocab.map((v, i) => <li key={i}><ExplanationText text={v} /></li>)}
                  </ul>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {parsed.outro.map((line, i) => <LabeledLine key={i} line={line} />)}
    </div>
  )
}
