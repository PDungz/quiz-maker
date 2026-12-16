import { useRef, useState, useEffect } from 'react'
import { parseMarkdownWithPassages } from '../../../parser'
import { useFileLibrary } from '../../../features/file-library'
import { useAudioLibrary } from '../../../features/audio-library'
import { useQuizSession, useTimer, canShowNavDotResult } from '../../../features/quiz-session'
import { useRetrySelection, computeScoring, ResultsPage, ResultsContent, ResultSidebarSummary } from '../../../features/results'
import { formatTime } from '../../../utils/quiz'
import { buildExportMarkdown, parseExportSnapshot, downloadTextFile, slugifyFilename, formatTimestampForFilename } from '../../../utils/export'
import { saveSession, loadSession, clearSession } from '../../../utils/persist'
import { buildToeicProgressMarkdown, parseToeicProgressSnapshot } from '../utils/toeicExport'
import { getToeicSessionConfig } from '../utils/toeicSessionConfig'
import { computePartScoring } from '../utils/partScoring'
import { filesFromDataTransfer } from '../../../utils/dropFiles'
import { Button } from '@/components/ui/button'
import { HeadphonesIcon, TargetIcon, TimerIcon, MonitorIcon, UploadIcon, BookOpenIcon, ListFilterIcon, FileTextIcon } from 'lucide-react'
import CollapsibleSidebar, { sidebarOffsetClass } from '@/components/CollapsibleSidebar'
import { Card } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import EmptyState from '@/components/EmptyState'
import PassageQuestionGroup from './PassageQuestionGroup'
import ToeicSetupSidebar from './ToeicSetupSidebar'
import ToeicReadingHelpModal from './help/ToeicReadingHelpModal'
import ToeicListeningHelpModal from './help/ToeicListeningHelpModal'
import ToeicTopicHelpModal from './help/ToeicTopicHelpModal'
import { useToeicConfig } from '../hooks/useToeicConfig'

const SESSION_KEY = 'toeic-maker-session'
// Đọc session đã lưu một lần duy nhất lúc module load, dùng làm giá trị khởi tạo cho các hook bên dưới
const saved = loadSession(SESSION_KEY) ?? {}

// Trang làm bài TOEIC Reading (Part 5-7): nạp file .md → chọn Luyện tập/Thi thử + chọn Part
// → làm bài, điều hướng theo tab Part (mỗi Part cuộn list riêng, Part 6-7 luôn hiện cả đoạn
// văn + toàn bộ câu hỏi liên quan cùng lúc, không tách lẻ từng câu) → nộp → xem kết quả.
// Tái dùng nguyên các luồng chung: file-library, quiz-session, timer, results.
export default function ToeicPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 640)
  // Tab đang mở trong ToeicSetupSidebar ("content"/"mode"/"display") — nâng lên đây (thay vì
  // state nội bộ của Tabs) để rail thu gọn của CollapsibleSidebar có thể nhảy thẳng đến đúng tab
  // khi bấm icon tương ứng, không chỉ mở sidebar ra rồi người dùng phải tự bấm lại tab.
  const [activeConfigTab, setActiveConfigTab] = useState('content')
  // Bấm 1 icon trên rail thu gọn: chuyển đúng tab (nếu block đó nằm trong 1 tab cụ thể của
  // ToeicSetupSidebar) rồi cuộn tới đúng block đó bằng id — đợi 1 nhịp render (setTimeout 0) để
  // Tabs đã áp dụng xong tab mới trước khi scrollIntoView, nếu không phần tử có thể chưa có trong
  // DOM (TabsContent khác chỉ render nội dung của tab đang active).
  const openSidebarBlock = (tab, id) => {
    if (tab) setActiveConfigTab(tab)
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
  }
  // Part đang xem trong lúc làm bài — khác với selectedParts (các Part được CHỌN để đưa vào đề lúc bắt đầu)
  const [activePart, setActivePart] = useState(() => saved.activePart ?? null)
  const { allQuestions, setAllQuestions, allPassages, loadFiles, files, setFiles, removeFile, clearAll: clearFileLibrary } = useFileLibrary(saved, { parseFn: parseMarkdownWithPassages })
  // Audio/ảnh cho Listening (Part 1-4) — sống riêng trong phiên làm việc, KHÔNG lưu vào session/
  // export vì object URL (blob:) chết khi reload trang, không thể phục hồi được qua localStorage.
  const { audioByNumber, audioLowByNumber, imageByNumber, difficultyAudioByNumber, audioFolderName, unmatchedFiles, loadAudioFolder, clearAudioLibrary } = useAudioLibrary()
  const fileRef = useRef()
  const audioFolderRef = useRef()
  const importResultRef = useRef()
  const importProgressRef = useRef()
  const [dragOver, setDragOver] = useState(false)
  const [showReadingHelp, setShowReadingHelp] = useState(false)
  const [showListeningHelp, setShowListeningHelp] = useState(false)
  const [showTopicHelp, setShowTopicHelp] = useState(false)
  const [reviewFilter, setReviewFilter] = useState('all')
  const [highlightIndex, setHighlightIndex] = useState(null)
  const [selectedDotIndex, setSelectedDotIndex] = useState(null)
  const [importedResult, setImportedResult] = useState(null)
  const { retrySelection, toggleRetrySelect, selectManyRetry, setRetrySelection } = useRetrySelection()
  // Nội dung đã gõ của chế độ "Nghe & gõ lại", theo từng câu: { [questionIndex]: string[] } (mỗi
  // phần tử ứng với 1 dòng transcript). Tách riêng khỏi answers (chỉ chứa đáp án A/B/C/D đã chọn)
  // vì đây là phần gõ tay tự do, không phải lựa chọn — nhưng vẫn cần lưu/khôi phục y hệt answers
  // để không mất khi lưu session, xuất kết quả, hay lưu bài đang làm dở.
  const [dictationInputs, setDictationInputs] = useState(() => saved.dictationInputs ?? {})
  const saveDictationInputs = (i, inputs) => setDictationInputs(prev => ({ ...prev, [i]: inputs }))

  const config = useToeicConfig(saved)
  const {
    practiceMode, setPracticeMode,
    topicFilterBy, setTopicFilterBy,
    examStyle, setExamStyle, selectedParts, setSelectedParts, togglePart,
    selectedTags, setSelectedTags, toggleTag,
    timerMinutes, setTimerMinutes, splitByPart, setSplitByPart,
    practiceTimerEnabled, setPracticeTimerEnabled,
    listeningAnswerMode, setListeningAnswerMode,
    hideListeningText, setHideListeningText,
    dictationMatchThreshold, setDictationMatchThreshold,
    partPassPct, setPartPassPctFor,
  } = config
  const isTopicMode = practiceMode === 'topic'
  // Tab "mode"/"display" của ToeicSetupSidebar chỉ tồn tại khi KHÔNG ở topic mode (xem
  // TabsTrigger trong ToeicSetupSidebar.jsx) — tính trực tiếp giá trị hợp lệ để truyền xuống thay
  // vì set lại state trong effect (set-state-in-effect gây cascading render không cần thiết).
  const effectiveConfigTab = isTopicMode && activeConfigTab !== 'content' ? 'content' : activeConfigTab
  // Học lọc theo tag (chuyên đề ngữ pháp, không có khái niệm Part) không có Part để chia tab/
  // nhóm — luôn cuộn chung 1 danh sách. Học lọc theo Part thì vẫn chia tab Part như Làm đề.
  const isTopicByTag = isTopicMode && topicFilterBy === 'tag'
  const effectiveSplitByPart = isTopicByTag ? false : splitByPart

  const buildPool = () => isTopicByTag
    ? allQuestions.filter(q => selectedTags.length === 0 || q.tags?.some(t => selectedTags.includes(t)))
    : allQuestions.filter(q => selectedParts.length === 0 || selectedParts.includes(q.part))

  // Toàn bộ cấu hình của 1 lượt làm bài (examMode/revealMode/lockPrevious/timerEnabled) suy ra
  // từ examStyle + practiceTimerEnabled — xem utils/toeicSessionConfig.js, không rải điều kiện ở đây.
  const { examMode, revealMode, lockPrevious, timerEnabled, autoSubmitOnTimeUp } = getToeicSessionConfig(examStyle, practiceTimerEnabled)

  const session = useQuizSession({ saved, revealMode, examMode, lockPrevious, viewMode: 'scroll' })
  const {
    questions, setQuestions, answers, setAnswers, revealed, setRevealed, submitted, setSubmitted,
    allDone, effectiveRevealMode, toggleOptionAt, confirmAt, skipAt, getOptionStatusAt, resetSession, finalizeSubmit: finalizeSessionSubmit,
  } = session

  const finalizeSubmit = () => {
    finalizeSessionSubmit()
    timer.finalizeElapsed()
    // Nộp bài xong luôn cần thấy đủ khối kết quả ngay — nếu đang thu gọn (vd do tự thu gọn trên
    // màn hình nhỏ, hoặc người dùng đã thu gọn để tập trung làm bài) thì tự mở lại, không bắt
    // phải tự bấm mở ra mới xem được điểm.
    setSidebarCollapsed(false)
  }

  // Luyện tập có bật timer tham khảo: hết giờ chỉ dừng đếm (timeUp=true để hiện cảnh báo),
  // không tự nộp bài — khác với Thi thử luôn tự nộp khi hết giờ.
  const timer = useTimer({ saved, timerEnabled, timerMinutes, submitted, onTimeUp: autoSubmitOnTimeUp ? finalizeSubmit : () => {} })
  const { timerStarted, timerPaused, secondsLeft, timeUp, elapsedSeconds, startedAt, startTimer, resetTimer, armTimer } = timer

  // Đếm số câu theo từng Part / từng tag chuyên đề có trong toàn bộ câu đã nạp, dùng cho sidebar
  // chọn Part (làm đề đầy đủ) hoặc chọn chuyên đề (ôn luyện theo chuyên đề).
  const partCounts = {}
  const tagCounts = {}
  allQuestions.forEach(q => {
    if (q.part) partCounts[q.part] = (partCounts[q.part] ?? 0) + 1
    q.tags?.forEach(tag => { tagCounts[tag] = (tagCounts[tag] ?? 0) + 1 })
  })

  const poolSize = buildPool().length

  // Các Part thực sự có mặt trong đề đang làm (questions), theo đúng thứ tự tăng dần — dùng để
  // render tab Part và chọn activePart mặc định.
  const partsInQuestions = [...new Set(questions.map(q => q.part).filter(Boolean))].sort((a, b) => a - b)
  // activePart có thể lệch với đề hiện tại (phục hồi từ session cũ, hoặc Part đó đã bị bỏ chọn
  // khi gen lại đề) — khi đó rơi về Part đầu tiên thực sự có, để không bao giờ lọc ra danh sách
  // rỗng một cách âm thầm.
  const effectiveActivePart = partsInQuestions.includes(activePart) ? activePart : (partsInQuestions[0] ?? null)

  const buildQuiz = () => {
    const pool = buildPool()
    setQuestions(pool); setAnswers({}); setRevealed({}); setSubmitted(false); setDictationInputs({})
    armTimer()
    setReviewFilter('all'); setHighlightIndex(null); setSelectedDotIndex(null); setRetrySelection(new Set())
    const firstPart = [...new Set(pool.map(q => q.part).filter(Boolean))].sort((a, b) => a - b)[0] ?? null
    setActivePart(firstPart)
  }

  const resetToeic = () => {
    resetSession()
    resetTimer()
    setDictationInputs({})
    setReviewFilter('all'); setHighlightIndex(null); setSelectedDotIndex(null); setRetrySelection(new Set()); setActivePart(null)
  }

  const clearAll = () => {
    clearFileLibrary()
    clearAudioLibrary()
    resetToeic()
    setSelectedParts([])
    clearSession(SESSION_KEY)
  }

  const loadResultFile = (fileList) => {
    const file = fileList?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      const snapshot = parseExportSnapshot(e.target.result)
      if (!snapshot) {
        alert('File này không phải kết quả TOEIC hợp lệ do Quiz Maker xuất ra.')
        return
      }
      setImportedResult(snapshot)
    }
    reader.readAsText(file)
  }

  const loadProgressFile = (fileList) => {
    const file = fileList?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      const snap = parseToeicProgressSnapshot(e.target.result)
      if (!snap) {
        alert('File này không phải bài TOEIC đang làm dở hợp lệ do Quiz Maker xuất ra.')
        return
      }
      setImportedResult(null)
      setAllQuestions(prev => {
        const merged = [...prev]
        snap.questions.forEach(q => { if (!merged.find(x => x.id && x.id === q.id)) merged.push(q) })
        return merged
      })
      if (snap.sourceNames?.length) {
        setFiles(prev => {
          const names = new Set(prev.map(f => f.name))
          const added = snap.sourceNames.filter(n => !names.has(n)).map(n => ({ name: n, count: 0 }))
          return [...prev, ...added]
        })
      }
      setQuestions(snap.questions)
      setAnswers(snap.answers)
      setRevealed(snap.revealed ?? {})
      setDictationInputs(snap.dictationInputs ?? {})
      setSubmitted(false)
      setPracticeMode(snap.practiceMode ?? 'topic')
      setTopicFilterBy(snap.topicFilterBy ?? 'part')
      setExamStyle(snap.examStyle ?? 'practice')
      setSelectedParts(snap.selectedParts ?? [])
      setSelectedTags(snap.selectedTags ?? [])
      setTimerMinutes(snap.timerMinutes ?? 75)
      setPracticeTimerEnabled(!!snap.practiceTimerEnabled)
      timer.setSecondsLeft(snap.secondsLeft ?? 0)
      timer.setTimerStarted(!!snap.timerStarted)
      timer.setTimerPaused(!!snap.timerPaused)
      timer.setTimeUp(false)
      timer.setStartedAt(snap.startedAt ?? null)
      timer.setElapsedSeconds(null)
      timer.setPausedMs(snap.pausedMs ?? 0)
      timer.setPauseStartedAt(snap.timerPaused ? Date.now() : null)
      setReviewFilter('all'); setHighlightIndex(null); setSelectedDotIndex(null); setRetrySelection(new Set())
      const firstPart = [...new Set(snap.questions.map(q => q.part).filter(Boolean))].sort((a, b) => a - b)[0] ?? null
      setActivePart(firstPart)
    }
    reader.readAsText(file)
  }

  const exportSnapshot = (snap) => {
    const { content, now } = buildExportMarkdown(snap.questions, snap.answers, snap.scoreMode, snap.pointMode, snap.customPoints, snap.pct, snap.passed, snap.passPct, snap.sourceNames, snap.elapsedSeconds, snap.timerEnabled, snap.timerMinutes, snap.startedAt, snap.dictationInputs)
    const baseName = snap.sourceNames?.length === 1 ? slugifyFilename(snap.sourceNames[0]) : snap.sourceNames?.length > 1 ? 'nhieu-file' : 'toeic'
    downloadTextFile(`ket-qua-toeic_${baseName}_${formatTimestampForFilename(now)}.md`, content)
  }

  const exportCurrentResult = () => {
    const sourceNames = files.map(f => f.name)
    exportSnapshot({ questions, answers, scoreMode: 'count', pointMode: 'fixed', customPoints: {}, pct, passed, passPct: 70, sourceNames, elapsedSeconds, timerEnabled, timerMinutes, startedAt, dictationInputs })
  }

  const saveProgress = () => {
    const sourceNames = files.map(f => f.name)
    const pausedMsAtSave = timer.pausedMsAtNow()
    const { content, now } = buildToeicProgressMarkdown({
      questions, answers, revealed, dictationInputs,
      sourceNames, practiceMode, topicFilterBy, examStyle, selectedParts, selectedTags, timerMinutes, practiceTimerEnabled,
      secondsLeft, timerStarted, timerPaused,
      startedAt, pausedMs: pausedMsAtSave,
    })
    const baseName = sourceNames.length === 1 ? slugifyFilename(sourceNames[0]) : sourceNames.length > 1 ? 'nhieu-file' : 'toeic'
    downloadTextFile(`toeic-dang-lam_${baseName}_${formatTimestampForFilename(now)}.md`, content)
  }

  // ── Tự động lưu session vào localStorage (key riêng cho TOEIC), debounce nhẹ ──
  useEffect(() => {
    const t = setTimeout(() => {
      saveSession({
        allQuestions, files,
        practiceMode, topicFilterBy, selectedTags, listeningAnswerMode, hideListeningText, dictationMatchThreshold, partPassPct,
        examStyle, selectedParts, timerMinutes, activePart, splitByPart, practiceTimerEnabled,
        timerStarted, timerPaused, secondsLeft,
        questions, answers, revealed, submitted, dictationInputs,
        startedAt, elapsedSeconds, pausedMs: timer.pausedMs,
        pauseStartedAt: timer.pauseStartedAt != null ? Date.now() : null,
      }, SESSION_KEY)
    }, 300)
    return () => clearTimeout(t)
  }, [
    allQuestions, files,
    practiceMode, topicFilterBy, selectedTags, listeningAnswerMode, hideListeningText, dictationMatchThreshold, partPassPct,
    examStyle, selectedParts, timerMinutes, activePart, splitByPart, practiceTimerEnabled,
    timerStarted, timerPaused, secondsLeft,
    questions, answers, revealed, submitted, dictationInputs,
    startedAt, elapsedSeconds, timer.pausedMs, timer.pauseStartedAt,
  ])

  const needsStart = timerEnabled && questions.length > 0 && !timerStarted && !allDone
  // Thi thử: hết giờ khoá bài luôn (tự nộp). Luyện tập: hết giờ chỉ cảnh báo, vẫn làm tiếp được.
  const locked = submitted || (timeUp && autoSubmitOnTimeUp)

  // Chế độ "Nghe & gõ lại": đáp án được chấm đúng/sai dựa vào ĐÁP ÁN NGƯỜI DÙNG THỰC SỰ ĐÃ CHỌN ở
  // bước chọn A/B/C/D trong DictationFlow (selectedAnswer) — KHÔNG phải luôn coi là đúng. Việc gõ
  // lại transcript chỉ là luyện nghe chép thêm, không ảnh hưởng điểm số của câu. Ghi thẳng vào
  // answers[i] rồi reveal luôn, không gọi confirmAt vì nó dựa vào answers[i] đã có trong state
  // (stale ngay sau setAnswers) và có guard ans.size không cần thiết ở đây.
  const confirmDictationAt = (i, selectedAnswer) => {
    if (locked || timeUp) return
    setAnswers(prev => ({ ...prev, [i]: selectedAnswer ? new Set([selectedAnswer]) : new Set() }))
    setRevealed(prev => ({ ...prev, [i]: true }))
  }

  const { totalCorrect, totalSkipped, maxPoint, earnedPoint, pct, passed } = questions.length
    ? computeScoring({ questions, answers, scoreMode: 'count', pointMode: 'fixed', customPoints: {}, passPct: 70 })
    : { totalCorrect: 0, totalSkipped: 0, maxPoint: 0, earnedPoint: 0, pct: 0, passed: false }
  // Breakdown đúng/sai/% riêng cho từng Part, so với mục tiêu % người dùng tự đặt (partPassPct) —
  // độc lập với passed/pct tổng ở trên (vẫn luôn so với ngưỡng 70% chung cho cả bài).
  const partScores = questions.length ? computePartScoring(questions, answers, partPassPct) : []

  // Gom câu hỏi theo đoạn văn (giữ nguyên thứ tự xuất hiện); câu không có passage_id đứng riêng
  // từng nhóm 1 câu (Part 5). Part 6-7: 1 đoạn văn + toàn bộ câu liên quan luôn hiển thị cùng 1
  // khối, không tách lẻ. splitByPart quyết định chỉ lấy câu của Part đang xem, hay lấy hết.
  const passageById = Object.fromEntries(allPassages.map(p => [p.id, p]))
  const questionsInActivePart = effectiveSplitByPart ? questions.filter(q => q.part === effectiveActivePart) : questions
  const groups = []
  const passageGroupIndex = new Map()
  questionsInActivePart.forEach((q) => {
    if (!q.passageId) {
      groups.push({ passage: null, questions: [q], part: q.part })
      return
    }
    if (passageGroupIndex.has(q.passageId)) {
      groups[passageGroupIndex.get(q.passageId)].questions.push(q)
    } else {
      passageGroupIndex.set(q.passageId, groups.length)
      groups.push({ passage: passageById[q.passageId], questions: [q], part: q.part })
    }
  })
  // Khi không chia theo tab Part (splitByPart = false), chèn tiêu đề "Part X" ngay trước group
  // đầu tiên của mỗi Part mới, để biết đang cuộn tới Part nào — không áp dụng khi đã có tab Part.
  let lastPartHeading = null

  const questionIndexOf = (q) => questions.indexOf(q)
  const getAudioUrl = (q) => q?.number != null ? audioByNumber[q.number] : undefined
  const getAudioLowUrl = (q) => q?.number != null ? audioLowByNumber[q.number] : undefined
  const getImageUrl = (q) => q?.number != null ? imageByNumber[q.number] : undefined
  const getDifficultyAudio = (q) => q?.number != null ? difficultyAudioByNumber[q.number] : undefined

  const goToReviewQuestion = (i) => {
    setHighlightIndex(i)
    setSelectedDotIndex(i)
    requestAnimationFrame(() => {
      document.getElementById(`review-q-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    setTimeout(() => setHighlightIndex(cur => cur === i ? null : cur), 2000)
  }

  // Bấm ô số câu trong lúc ĐANG LÀM BÀI (chưa allDone) — cuộn tới đúng câu đó trong vùng câu hỏi
  // đang cuộn riêng (xem PassageQuestionGroup, mỗi câu có id question-${i}). Khác goToReviewQuestion
  // (dùng id review-q-${i}, chỉ tồn tại ở trang kết quả) vì đây là 2 vùng DOM khác nhau.
  const goToQuestionInProgress = (i) => {
    setHighlightIndex(i)
    requestAnimationFrame(() => {
      document.getElementById(`question-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    setTimeout(() => setHighlightIndex(cur => cur === i ? null : cur), 2000)
  }

  // Làm lại subset câu hỏi đang xem từ 1 kết quả đã lưu (import từ file .md)
  const startRetryFromImported = (subset) => {
    if (!subset.length) return
    setImportedResult(null)
    setQuestions(subset); setAnswers({}); setRevealed({}); setSubmitted(false)
    armTimer()
    setReviewFilter('all'); setHighlightIndex(null); setSelectedDotIndex(null); setRetrySelection(new Set())
    const firstPart = [...new Set(subset.map(q => q.part).filter(Boolean))].sort((a, b) => a - b)[0] ?? null
    setActivePart(firstPart)
  }

  if (importedResult) {
    return <ResultsPage snapshot={importedResult} onClose={() => setImportedResult(null)} onRetry={startRetryFromImported} />
  }

  return (
    <div className="flex min-h-[calc(100vh-var(--spacing-header-h))]">

      {/* ══ MAIN: câu hỏi bên trái ══ */}
      <main
        id="toeic-main-content"
        className={`fixed top-header-h bottom-0 left-0 flex flex-col transition-[right] duration-200 right-0 ${
          sidebarOffsetClass(sidebarCollapsed)
        }`}
      >

        {/* Vùng câu hỏi — cuộn riêng, tab Part/đếm giờ/lưu bài/nộp bài đã chuyển lên đầu sidebar */}
        <div className="flex-1 overflow-y-auto flex flex-col items-center px-3.5 md:px-8 pt-4 md:pt-6 pb-8 md:pb-20">
        <div className="w-full max-w-[880px]">

          {needsStart ? (
            <Card className="text-center py-12 px-4 md:py-20 md:px-5">
              <div className="text-4xl mb-3">⏱</div>
              <p className="text-base mb-1.5">
                Đồng hồ đếm {timerMinutes} phút{autoSubmitOnTimeUp ? ' · Chế độ thi thử — hết giờ tự nộp bài' : ' · Chỉ để tham khảo, hết giờ vẫn làm tiếp được'}
              </p>
              <p className="text-sm text-muted-foreground mb-5">Nhấn Bắt đầu để tính giờ làm bài</p>
              <Button onClick={startTimer} className="mx-auto">▶ Bắt đầu làm bài</Button>
            </Card>
          ) : questions.length === 0 ? (
            <EmptyState />
          ) : allDone ? (
            <>
              {timeUp && (
                <div className="bg-destructive/10 border border-destructive text-destructive rounded-lg px-3.5 py-2.5 text-sm mb-4">
                  ⏰ Đã hết giờ — bài làm được tự động nộp
                </div>
              )}
              <ResultsContent
                questions={questions}
                answers={answers}
                reviewFilter={reviewFilter}
                onFilterChange={setReviewFilter}
                scoreMode="count"
                pointMode="fixed"
                customPoints={{}}
                highlightIndex={highlightIndex}
                selectedSet={retrySelection}
                onToggleSelect={toggleRetrySelect}
                onSelectMany={selectManyRetry}
              />
            </>
          ) : (
            <>
              {timeUp && !autoSubmitOnTimeUp && (
                <div className="bg-muted border border-border rounded-lg px-3.5 py-2.5 text-sm mb-4">
                  ⏰ Đã hết thời gian tham khảo — bạn vẫn có thể tiếp tục làm bài
                </div>
              )}
              {groups.map((g, gi) => {
                const showPartHeading = !effectiveSplitByPart && g.part !== lastPartHeading
                if (showPartHeading) lastPartHeading = g.part
                return (
                  <PassageQuestionGroup
                    key={g.passage ? g.passage.id : `standalone-${gi}`}
                    passage={g.passage}
                    questions={g.questions}
                    questionIndexOf={questionIndexOf}
                    answers={answers}
                    revealed={revealed}
                    locked={locked}
                    highlightIndex={highlightIndex}
                    partHeading={showPartHeading ? g.part : null}
                    getAudioUrl={getAudioUrl}
                    getAudioLowUrl={getAudioLowUrl}
                    getImageUrl={getImageUrl}
                    getDifficultyAudio={getDifficultyAudio}
                    getOptionStatusAt={getOptionStatusAt}
                    toggleOptionAt={(i, key) => toggleOptionAt(i, key, { timeUp })}
                    confirmAt={(i) => confirmAt(i, { timeUp })}
                    skipAt={(i) => skipAt(i, { timeUp })}
                    dictationMode={isTopicMode && listeningAnswerMode === 'dictation'}
                    hideListeningText={hideListeningText}
                    dictationMatchThreshold={dictationMatchThreshold}
                    confirmDictationAt={confirmDictationAt}
                    dictationInputs={dictationInputs}
                    saveDictationInputs={saveDictationInputs}
                  />
                )
              })}
            </>
          )}
        </div>
        </div>
      </main>

      {/* ══ SIDEBAR: config bên phải ══ */}
      <CollapsibleSidebar
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        title="Cấu hình TOEIC"
        icon={<HeadphonesIcon className="size-4" />}
        quickActions={[
          { key: 'upload', icon: <UploadIcon className="size-4" />, label: 'Thêm file .md / audio', onClick: () => openSidebarBlock(null, 'sidebar-block-upload') },
          ...(allQuestions.length > 0 ? [
            { key: 'listening', icon: <HeadphonesIcon className="size-4" />, label: 'Nghe (Listening)', onClick: () => openSidebarBlock('content', 'sidebar-block-listening') },
            { key: 'reading', icon: <BookOpenIcon className="size-4" />, label: 'Đọc (Reading)', onClick: () => openSidebarBlock('content', 'sidebar-block-reading') },
            { key: 'parts', icon: <ListFilterIcon className="size-4" />, label: isTopicMode ? 'Luyện riêng theo Part/chuyên đề' : 'Chọn Part', onClick: () => openSidebarBlock('content', 'sidebar-block-parts') },
            { key: 'pass-target', icon: <TargetIcon className="size-4" />, label: 'Mục tiêu đạt theo Part', onClick: () => openSidebarBlock('content', 'sidebar-block-pass-target') },
            ...(isTopicMode ? [
              { key: 'time-topic', icon: <TimerIcon className="size-4" />, label: 'Giới hạn thời gian', onClick: () => openSidebarBlock('content', 'sidebar-block-time-topic') },
            ] : [
              { key: 'exam-style', icon: <FileTextIcon className="size-4" />, label: 'Hình thức', onClick: () => openSidebarBlock('mode', 'sidebar-block-exam-style') },
              { key: 'time-mode', icon: <TimerIcon className="size-4" />, label: 'Giới hạn thời gian', onClick: () => openSidebarBlock('mode', 'sidebar-block-time-mode') },
              { key: 'display', icon: <MonitorIcon className="size-4" />, label: 'Hiển thị', onClick: () => openSidebarBlock('display', 'sidebar-block-display') },
            ]),
          ] : []),
        ]}
      >
        <div className="flex items-center gap-2 pb-4 border-b">
          <div className="text-sm font-bold flex-1">Cấu hình TOEIC</div>
        </div>

        {questions.length > 0 && !needsStart && !allDone && (
          <div className="flex flex-col gap-3 pt-4 pb-5 border-b">
            {timerEnabled && timerStarted ? (
              <Card className={`flex-row items-center gap-2.5 px-4 py-2.5 ${
                secondsLeft <= 30 ? 'border-destructive' : ''
              } ${timerPaused ? 'opacity-70' : ''}`}>
                <span className="text-lg">⏱</span>
                <span className={`font-mono text-lg font-bold ${secondsLeft <= 30 ? 'text-destructive' : ''}`}>{formatTime(secondsLeft)}</span>
                <div className="ml-auto flex gap-2">
                  <Button variant="outline" size="sm" onClick={saveProgress}>💾 Lưu</Button>
                  <Button variant="destructive" size="sm" onClick={finalizeSubmit}>Nộp bài</Button>
                </div>
              </Card>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={saveProgress}>💾 Lưu bài</Button>
                <Button variant="destructive" size="sm" className="flex-1" onClick={finalizeSubmit} disabled={!questions.every((_, i) => revealed[i])}>
                  Nộp bài 🏁
                </Button>
              </div>
            )}

            {effectiveSplitByPart && partsInQuestions.length > 1 && (
              <div className="flex gap-1 bg-muted border rounded-lg w-full">
                {partsInQuestions.map(part => (
                  <Button
                    key={part}
                    variant={effectiveActivePart === part ? 'default' : 'secondary'}
                    size="sm"
                    className="flex-1"
                    onClick={() => setActivePart(part)}
                  >Part {part}</Button>
                ))}
              </div>
            )}
          </div>
        )}

        {questions.length > 0 && (
          <div className="flex flex-col gap-2 pt-4 pb-5 border-b">
            <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
              Câu hỏi{effectiveSplitByPart && effectiveActivePart && !allDone ? ` — Part ${effectiveActivePart}` : ''} {allDone && <span className={`font-bold ${passed ? 'text-success' : 'text-destructive'}`}>{pct}%</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              {questions.map((q, i) => {
                if (effectiveSplitByPart && !allDone && q.part !== effectiveActivePart) return null
                const ans = answers[i] ?? new Set()
                const wasAnswered = !!revealed[i]
                const canShowResult = canShowNavDotResult(effectiveRevealMode, wasAnswered, allDone)
                const ck = new Set(questions[i].correct_answer)
                const isSkipped = !ans.size
                const ok = canShowResult && !isSkipped && ans.size === ck.size && [...ans].every(k => ck.has(k))
                const bad = canShowResult && !isSkipped && !ok
                if (allDone && reviewFilter !== 'all') {
                  const status = isSkipped ? 'skipped' : ok ? 'correct' : 'wrong'
                  if (status !== reviewFilter) return null
                }
                const isActive = allDone && i === selectedDotIndex
                return (
                  <div
                    key={i}
                    className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold border transition-colors cursor-pointer ${
                      ok ? 'bg-success text-success-foreground border-success' :
                      bad ? 'bg-destructive text-white border-destructive' :
                      'bg-muted text-muted-foreground border-border hover:text-foreground hover:border-ring'
                    } ${isActive ? 'outline outline-2 outline-ring outline-offset-1' : ''}`}
                    onClick={() => { allDone ? goToReviewQuestion(i) : goToQuestionInProgress(i) }}
                  >{q.number ?? i + 1}</div>
                )
              })}
            </div>
          </div>
        )}

        {allDone && (
          <ResultSidebarSummary
            pct={pct}
            passed={passed}
            passPct={70}
            scoreMode="count"
            earnedPoint={earnedPoint}
            maxPoint={maxPoint}
            totalCorrect={totalCorrect}
            totalWrong={questions.length - totalCorrect - totalSkipped}
            totalSkipped={totalSkipped}
            elapsedSeconds={elapsedSeconds}
            timerEnabled={timerEnabled}
            timerMinutes={timerMinutes}
            startedAt={startedAt}
            retrySelectionSize={retrySelection.size}
            onRetrySelected={() => {
              const subset = questions.filter((_, i) => retrySelection.has(i))
              if (!subset.length) return
              setQuestions(subset); setAnswers({}); setRevealed({}); setSubmitted(false); setDictationInputs({})
              armTimer()
              setReviewFilter('all'); setHighlightIndex(null); setSelectedDotIndex(null); setRetrySelection(new Set())
              const firstPart = [...new Set(subset.map(q => q.part).filter(Boolean))].sort((a, b) => a - b)[0] ?? null
              setActivePart(firstPart)
            }}
          >
            {partScores.length > 0 && (
              <div className="w-full flex flex-col gap-1.5 text-sm">
                <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Theo Part</div>
                {partScores.map(({ part, total, correct, pct: partPct, passPct: partTarget, passed: partPassed }) => (
                  <div key={part} className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Part {part} ({correct}/{total})</span>
                    <span className={`font-semibold ${partPassed ? 'text-success' : 'text-destructive'}`}>
                      {partPct}% {partPassed ? '✓' : '✗'} <span className="text-muted-foreground font-normal">/ mục tiêu {partTarget}%</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Button variant="outline" className="w-full" onClick={exportCurrentResult}>📥 Xuất kết quả (.md)</Button>
            <Button variant="outline" className="w-full" onClick={resetToeic}>↺ Làm bài khác</Button>
            <Button
              variant="outline"
              className="w-full text-muted-foreground hover:text-destructive hover:border-destructive"
              onClick={clearAll}
            >🗑 Xoá đề đã nạp</Button>
          </ResultSidebarSummary>
        )}

        <Tabs value={practiceMode} onValueChange={setPracticeMode} className="pt-4">
          <TabsList className="w-full">
            <TabsTrigger value="topic">Học</TabsTrigger>
            <TabsTrigger value="full">Làm đề</TabsTrigger>
          </TabsList>
        </Tabs>
        {isTopicMode && (
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors text-left pt-2"
            onClick={() => setShowTopicHelp(true)}
          >ℹ️ Chế độ Học hoạt động thế nào?</button>
        )}

        <div id="sidebar-block-upload" className="flex flex-col gap-3 py-5">
          <div
            className={`block w-full text-center py-4 px-3 rounded-lg border-[1.5px] border-dashed text-sm text-muted-foreground cursor-pointer transition-colors ${
              dragOver ? 'border-primary text-foreground' : ''
            }`}
            onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={async e => {
              e.preventDefault()
              setDragOver(false)
              const dropped = await filesFromDataTransfer(e.dataTransfer)
              loadFiles(dropped)
              loadAudioFolder(dropped)
            }}
          >
            + Thêm file .md
            <div className="text-xs mt-1 opacity-80">Kéo-thả vào đây để thêm cả file .md lẫn folder audio cùng lúc — bấm vào ô này chỉ chọn được file .md (trình duyệt không cho 1 nút vừa chọn file vừa chọn folder)</div>
            <input ref={fileRef} type="file" accept=".md" multiple className="hidden"
              onChange={e => loadFiles(e.target.files)} />
          </div>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors text-left -mt-1"
            onClick={() => audioFolderRef.current.click()}
          >
            📁 Hoặc chọn 1 folder tổng (gồm cả file .md và folder audio) bằng cách bấm vào đây
            <input
              ref={audioFolderRef} type="file" webkitdirectory="" multiple className="hidden"
              onChange={e => {
                loadFiles(e.target.files)
                loadAudioFolder(e.target.files)
                e.target.value = ''
              }}
            />
          </button>
          {audioFolderName && (
            <div className="text-[0.76rem] text-muted-foreground -mt-1 flex flex-col gap-1">
              <div>
                Đã nạp từ <strong>{audioFolderName}</strong>: {Object.keys(audioByNumber).length} audio,{' '}
                {Object.keys(audioLowByNumber).length} audio chậm, {Object.keys(imageByNumber).length} ảnh,{' '}
                {Object.values(difficultyAudioByNumber).reduce((sum, urls) => sum + Object.keys(urls).length, 0)} audio điểm khó
                {unmatchedFiles.length > 0 && <>, {unmatchedFiles.length} file không khớp tên</>}
              </div>
              {unmatchedFiles.length > 0 && (
                <div className="text-destructive">
                  ⚠️ Không khớp: {unmatchedFiles.slice(0, 8).join(', ')}
                  {unmatchedFiles.length > 8 && ` +${unmatchedFiles.length - 8} file`}
                </div>
              )}
            </div>
          )}
          <Button variant="outline" className="w-full" onClick={() => importResultRef.current.click()}>
            📂 Mở lại kết quả đã lưu
            <input ref={importResultRef} type="file" accept=".md" className="hidden"
              onChange={e => { loadResultFile(e.target.files); e.target.value = '' }} />
          </Button>
          <Button variant="outline" className="w-full" onClick={() => importProgressRef.current.click()}>
            📥 Mở bài đang làm dở
            <input ref={importProgressRef} type="file" accept=".md" className="hidden"
              onChange={e => { loadProgressFile(e.target.files); e.target.value = '' }} />
          </Button>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              className="flex items-center gap-2 w-full text-left text-xs rounded-lg border px-2.5 py-2 text-muted-foreground hover:text-foreground hover:border-ring transition-colors"
              onClick={() => setShowReadingHelp(true)}
            >
              <span className="text-base shrink-0">📖</span>
              <span>
                <strong className="text-foreground">Reading</strong> · Part 5-7, không audio
              </span>
            </button>
            <button
              type="button"
              className="flex items-center gap-2 w-full text-left text-xs rounded-lg border px-2.5 py-2 text-muted-foreground hover:text-foreground hover:border-ring transition-colors"
              onClick={() => setShowListeningHelp(true)}
            >
              <span className="text-base shrink-0">🎧</span>
              <span>
                <strong className="text-foreground">Listening</strong> · Part 1-4, cần audio/ảnh
              </span>
            </button>
          </div>
        </div>

        {files.length > 0 && (
          <div className="flex flex-col gap-1 pb-5">
            {files.map(f => (
              <div key={f.name} className="flex items-center justify-between py-1.5 text-[0.78rem] gap-2">
                <span className="text-muted-foreground overflow-hidden text-ellipsis whitespace-nowrap flex-1" title={f.name}>{f.name}</span>
                <span className="text-muted-foreground shrink-0">{f.count} câu</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 size-5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  title="Xoá file này"
                  onClick={() => removeFile(f.name)}
                >✕</Button>
              </div>
            ))}
            <div className="text-[0.76rem] text-muted-foreground py-2 border-t mt-1">
              Tổng cộng: <strong>{allQuestions.length} câu</strong>, {allPassages.length} đoạn văn
            </div>
            <Button
              variant="outline"
              className="w-full h-9 text-muted-foreground hover:text-destructive hover:border-destructive"
              onClick={clearAll}
            >Xoá tất cả</Button>
          </div>
        )}

        {allQuestions.length > 0 && (
          <ToeicSetupSidebar
            practiceMode={practiceMode}
            topicFilterBy={topicFilterBy}
            setTopicFilterBy={setTopicFilterBy}
            partCounts={partCounts}
            selectedParts={selectedParts}
            togglePart={togglePart}
            setSelectedParts={setSelectedParts}
            tagCounts={tagCounts}
            selectedTags={selectedTags}
            toggleTag={toggleTag}
            setSelectedTags={setSelectedTags}
            examStyle={examStyle}
            setExamStyle={setExamStyle}
            splitByPart={splitByPart}
            setSplitByPart={setSplitByPart}
            timerMinutes={timerMinutes}
            setTimerMinutes={setTimerMinutes}
            practiceTimerEnabled={practiceTimerEnabled}
            setPracticeTimerEnabled={setPracticeTimerEnabled}
            listeningAnswerMode={listeningAnswerMode}
            setListeningAnswerMode={setListeningAnswerMode}
            hideListeningText={hideListeningText}
            setHideListeningText={setHideListeningText}
            dictationMatchThreshold={dictationMatchThreshold}
            setDictationMatchThreshold={setDictationMatchThreshold}
            partPassPct={partPassPct}
            setPartPassPctFor={setPartPassPctFor}
            activeTab={effectiveConfigTab}
            setActiveTab={setActiveConfigTab}
            poolSize={poolSize}
            onBuildQuiz={buildQuiz}
            hasQuestions={questions.length > 0}
          />
        )}
      </CollapsibleSidebar>
      {showReadingHelp && <ToeicReadingHelpModal onClose={() => setShowReadingHelp(false)} />}
      {showListeningHelp && <ToeicListeningHelpModal onClose={() => setShowListeningHelp(false)} />}
      {showTopicHelp && <ToeicTopicHelpModal onClose={() => setShowTopicHelp(false)} />}
    </div>
  )
}
