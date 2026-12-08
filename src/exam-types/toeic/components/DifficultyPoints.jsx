import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'

const TYPE_LABEL = { linking: 'Nối âm', reduction: 'Nuốt âm' }
const TARGET_LABEL = { question: 'Câu hỏi', A: 'Đáp án A', B: 'Đáp án B', C: 'Đáp án C', D: 'Đáp án D' }

// 1 "điểm khó nghe" trong câu Listening — bị nối âm (linking, vd "pick up" → "pi-kup") hoặc nuốt
// âm (reduction, vd "would have" → "would've"). Luôn có 2 audio để đối chiếu, cả 2 đều do giọng
// đọc tạo ra (không cắt từ audio gốc):
// - clear: đọc rõ từng từ / đọc chậm, KHÔNG nối/nuốt âm — biết chắc từng từ là gì.
// - clip: đọc liền cả cụm ở tốc độ bình thường (có nối/nuốt âm tự nhiên) — nghe đối chiếu.
// Text đi kèm (clearText/clipText) mặc định ẨN, bấm checkbox mới hiện — tránh lộ đáp án trước khi
// tự nghe thử, chỉ dùng khi thực sự bí.
export function DifficultyPointItem({ point, clearUrl, clipUrl }) {
  const [showText, setShowText] = useState(false)
  if (!clearUrl && !clipUrl) return null

  return (
    <div className="flex flex-col gap-2 border rounded-lg p-2.5 bg-muted/40">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Badge variant="outline">{TYPE_LABEL[point.type] ?? point.type}</Badge>
          <Badge variant="secondary">{TARGET_LABEL[point.target] ?? point.target}</Badge>
        </div>
        <Label className="font-normal text-muted-foreground text-xs">
          <Checkbox checked={showText} onCheckedChange={v => setShowText(!!v)} />
          Hiện text
        </Label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            Đọc rõ{showText && point.clearText && <> — {point.clearText}</>}
          </span>
          {clearUrl
            ? <audio controls src={clearUrl} className="w-full h-10" />
            : <p className="text-xs text-muted-foreground italic">(thiếu audio)</p>}
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            Đọc liền{showText && point.clipText && <> — {point.clipText}</>}
          </span>
          {clipUrl
            ? <audio controls src={clipUrl} className="w-full h-10" />
            : <p className="text-xs text-muted-foreground italic">(thiếu audio)</p>}
        </div>
      </div>
    </div>
  )
}

// difficultyPoints: q.difficultyPoints (từ parser.js) — mảng { type, target, clearText, clipText }
// theo đúng thứ tự khai báo trong .md. target cho biết cụm đó nằm ở đâu trong origin.mp3 (câu hỏi
// hay 1 trong các đáp án đọc bằng lời — chủ yếu dùng cho Part 2, nơi options cũng được đọc thành
// tiếng và cũng có thể bị nối/nuốt âm). difficultyAudio: difficultyAudioByNumber[q.number] (từ
// useAudioLibrary) — map `${type}-${idx}-${variant}` → blob url, idx đếm riêng theo từng type bắt
// đầu từ 1 (vd 2 điểm linking liên tiếp trong .md → linking-1-*, linking-2-*, bất kể target khác
// nhau hay không — tên file không phân biệt target).
export default function DifficultyPoints({ difficultyPoints, difficultyAudio }) {
  const [expanded, setExpanded] = useState(false)
  if (!difficultyPoints?.length) return null

  const typeCounters = {}
  const items = difficultyPoints.map(point => {
    typeCounters[point.type] = (typeCounters[point.type] ?? 0) + 1
    const idx = typeCounters[point.type]
    return {
      point,
      idx,
      clearUrl: difficultyAudio?.[`${point.type}-${idx}-clear`],
      clipUrl: difficultyAudio?.[`${point.type}-${idx}-clip`],
    }
  })

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium w-fit"
        onClick={() => setExpanded(v => !v)}
      >
        <ChevronDown className={`size-3.5 transition-transform ${expanded ? '' : '-rotate-90'}`} />
        Điểm khó nghe trong câu ({difficultyPoints.length}) — nghe tách riêng rồi quay lại nghe cả câu
      </button>
      {expanded && items.map(({ point, idx, clearUrl, clipUrl }) => (
        <DifficultyPointItem key={`${point.type}-${idx}`} point={point} clearUrl={clearUrl} clipUrl={clipUrl} />
      ))}
    </div>
  )
}
