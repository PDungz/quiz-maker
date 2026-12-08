import { useState } from 'react'

// File hệ điều hành tự sinh khi duyệt/nén thư mục (macOS .DS_Store, Windows Thumbs.db...), không
// phải audio/ảnh thiếu tên đúng chuẩn — bỏ qua hẳn, không liệt vào unmatchedFiles để tránh người
// dùng tưởng nhầm là lỗi của họ và phải tự đi xoá tay.
const OS_JUNK_NAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini'])

// Quy ước DUY NHẤT (theo từng câu): 1 folder con tên đúng q<number>, chứa mọi asset của câu đó —
// origin.mp3/low.mp3/image.<ext>/linking-<n>-clear.mp3/linking-<n>-clip.mp3/reduction-<n>-clear.mp3/
// reduction-<n>-clip.mp3. Gom audio+ảnh+điểm khó của 1 câu vào đúng 1 chỗ, dễ quản lý hơn so với
// quy ước cũ (mỗi loại file 1 folder riêng, phẳng theo tên) — quy ước cũ KHÔNG còn hỗ trợ.
const QUESTION_FOLDER_RE = /^q(\d+)$/i
const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg)$/i
const IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp)$/i
const DIFFICULTY_POINT_RE = /^(linking|reduction)-(\d+)-(clear|clip)$/i

// Thư viện audio/ảnh cho TOEIC Listening: người dùng chọn cả 1 folder (qua input
// webkitdirectory), app đọc tên folder con q<number>/ và khớp với field `number` của câu hỏi đã
// nạp từ .md. Không cần chọn đúng Part 3-4 cho từng câu trong nhóm — chỉ folder của câu đầu nhóm
// (number nhỏ nhất) mới cần có, vì cả nhóm dùng chung 1 audio.
//
// Trong mỗi q<number>/:
// - origin.<ext>: audio gốc. BẮT BUỘC.
// - low.<ext>: audio đọc CHẬM — 1 FILE AUDIO THẬT đọc chậm hơn (không phải chỉnh playbackRate), do
//   người tạo đề tự gen. Thiếu thì câu đó chỉ có nút nghe bản Gốc.
// - image.<ext>: ảnh minh hoạ Part 1.
// - linking-<n>-clear/clip.<ext>, reduction-<n>-clear/clip.<ext>: audio điểm khó nghe, xem
//   difficulty_points trong .md.
//
// loadAudioFolder tự bỏ qua mọi file .md trong fileList — khu vực kéo-thả của ToeicPage dùng
// CHUNG 1 danh sách file cho cả đề (.md, xử lý ở useFileLibrary) và audio/ảnh (ở đây), nên luôn
// có khả năng fileList lẫn cả 2 loại cùng lúc.
export function useAudioLibrary(saved = {}) {
  const [audioByNumber, setAudioByNumber] = useState(() => saved.audioByNumber ?? {})
  const [audioLowByNumber, setAudioLowByNumber] = useState(() => saved.audioLowByNumber ?? {})
  const [imageByNumber, setImageByNumber] = useState(() => saved.imageByNumber ?? {})
  // difficultyAudioByNumber: { [number]: { [`${type}-${idx}-${variant}`]: url } } — vd
  // difficultyAudioByNumber[7]['linking-1-clear'] = blob:... Chỉ có khi câu đó có khai báo
  // difficulty_points trong .md tương ứng.
  const [difficultyAudioByNumber, setDifficultyAudioByNumber] = useState(() => saved.difficultyAudioByNumber ?? {})
  const [audioFolderName, setAudioFolderName] = useState(() => saved.audioFolderName ?? '')
  const [unmatchedFiles, setUnmatchedFiles] = useState([])

  const loadAudioFolder = (fileList) => {
    const files = Array.from(fileList).filter(f => {
      const lower = f.name.toLowerCase()
      return !lower.endsWith('.md') && !OS_JUNK_NAMES.has(lower)
    })
    if (!files.length) return

    const nextAudio = {}
    const nextAudioLow = {}
    const nextImage = {}
    const nextDifficulty = {}
    const unmatched = []
    let folderName = ''

    files.forEach(file => {
      const name = file.name
      const relPath = file.webkitRelativePath || file.relativePath || file.name
      if (!folderName && relPath.includes('/')) folderName = relPath.split('/')[0]
      const segments = relPath.split('/')

      // Tìm segment nào khớp q<number> để biết file này thuộc câu nào, rồi phân loại theo TÊN
      // FILE (không phần mở rộng) — origin/low/image/linking-N-variant/reduction-N-variant.
      const qFolderIdx = segments.findIndex(seg => QUESTION_FOLDER_RE.test(seg))
      if (qFolderIdx === -1 || qFolderIdx !== segments.length - 2) {
        unmatched.push(name)
        return
      }

      const number = Number(segments[qFolderIdx].match(QUESTION_FOLDER_RE)[1])
      const baseName = name.replace(/\.[^.]+$/, '').toLowerCase()
      if (baseName === 'origin' && AUDIO_EXT_RE.test(name)) {
        nextAudio[number] = URL.createObjectURL(file)
        return
      }
      if (baseName === 'low' && AUDIO_EXT_RE.test(name)) {
        nextAudioLow[number] = URL.createObjectURL(file)
        return
      }
      if (baseName === 'image' && IMAGE_EXT_RE.test(name)) {
        nextImage[number] = URL.createObjectURL(file)
        return
      }
      const pointMatch = baseName.match(DIFFICULTY_POINT_RE)
      if (pointMatch && AUDIO_EXT_RE.test(name)) {
        const [, type, idx, variant] = pointMatch
        nextDifficulty[number] = nextDifficulty[number] ?? {}
        nextDifficulty[number][`${type.toLowerCase()}-${idx}-${variant.toLowerCase()}`] = URL.createObjectURL(file)
        return
      }
      unmatched.push(name)
    })

    setAudioByNumber(prev => ({ ...prev, ...nextAudio }))
    setAudioLowByNumber(prev => ({ ...prev, ...nextAudioLow }))
    setImageByNumber(prev => ({ ...prev, ...nextImage }))
    setDifficultyAudioByNumber(prev => {
      const merged = { ...prev }
      Object.entries(nextDifficulty).forEach(([number, urls]) => {
        merged[number] = { ...merged[number], ...urls }
      })
      return merged
    })
    setAudioFolderName(folderName || `${files.length} file`)
    setUnmatchedFiles(unmatched)
  }

  const clearAudioLibrary = () => {
    Object.values(audioByNumber).forEach(url => URL.revokeObjectURL(url))
    Object.values(audioLowByNumber).forEach(url => URL.revokeObjectURL(url))
    Object.values(imageByNumber).forEach(url => URL.revokeObjectURL(url))
    Object.values(difficultyAudioByNumber).forEach(urls => Object.values(urls).forEach(url => URL.revokeObjectURL(url)))
    setAudioByNumber({}); setAudioLowByNumber({}); setImageByNumber({})
    setDifficultyAudioByNumber({}); setAudioFolderName(''); setUnmatchedFiles([])
  }

  return {
    audioByNumber, audioLowByNumber, imageByNumber, difficultyAudioByNumber, audioFolderName, unmatchedFiles,
    loadAudioFolder, clearAudioLibrary,
  }
}
