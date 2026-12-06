// Chấm % khớp giữa câu người học gõ lại và transcript gốc cho chế độ "Nghe & gõ lại" — khác
// isAnswerCorrect (dùng cho Từ vựng) là so khớp tuyệt đối cả cụm, ở đây câu dài hơn nên thiếu/sai
// 1-2 từ vẫn nên được tính gần đúng thay vì sai hoàn toàn. Tính bằng khoảng cách chỉnh sửa
// (Levenshtein) ở MỨC TỪ: số từ cần thêm/xoá/đổi để biến input thành câu gốc, rồi quy ra % khớp.

// Viết tắt tiếng Anh phổ biến → dạng đầy đủ, áp dụng cho CẢ 2 bên (input người gõ và transcript
// gốc trong .md) trước khi so khớp — để "It's"/"It is", "don't"/"do not" tính là khớp nhau, vì
// người nghe/gõ không nhất thiết tái tạo đúng cách viết tắt gốc, chỉ cần đúng nghĩa. Áp dụng ở
// MỨC TỪ ĐƠN (sau khi đã tách từ và bỏ dấu câu/apostrophe), nên viết dạng đã bỏ dấu nháy đơn
// (vd "its" chứ không phải "it's") để khớp đúng input sau normalize.
const CONTRACTIONS = {
  im: 'i am', ive: 'i have', id: 'i would', ill: 'i will',
  youre: 'you are', youve: 'you have', youd: 'you would', youll: 'you will',
  hes: 'he is', shes: 'she is', its: 'it is',
  were: 'we are', weve: 'we have', wed: 'we would', well: 'we will',
  theyre: 'they are', theyve: 'they have', theyd: 'they would', theyll: 'they will',
  thats: 'that is', theres: 'there is', wheres: 'where is', whos: 'who is', whats: 'what is',
  isnt: 'is not', arent: 'are not', wasnt: 'was not', werent: 'were not',
  dont: 'do not', doesnt: 'does not', didnt: 'did not',
  cant: 'cannot', couldnt: 'could not', wont: 'will not', wouldnt: 'would not',
  shouldnt: 'should not', mustnt: 'must not', hasnt: 'has not', havent: 'have not', hadnt: 'had not',
  lets: 'let us',
}

function normalizeWords(text) {
  const words = text
    .toLowerCase()
    .replace(/[.,!?;:'"()]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  // Mỗi từ viết tắt có thể giãn thành 2 từ (vd "im" → "i am") — flatMap để không lệch số lượng
  // từ khi so khớp với bên còn lại cũng đã được giãn tương tự.
  return words.flatMap(w => (CONTRACTIONS[w] ? CONTRACTIONS[w].split(' ') : [w]))
}

function wordEditDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])
    }
  }
  return dp[a.length][b.length]
}

// Trả về % khớp (0-100), làm tròn. Input/đáp án rỗng → 0%.
export function matchPercent(input, original) {
  const inputWords = normalizeWords(input)
  const originalWords = normalizeWords(original)
  if (!inputWords.length || !originalWords.length) return 0
  const distance = wordEditDistance(inputWords, originalWords)
  const pct = (1 - distance / originalWords.length) * 100
  return Math.max(0, Math.round(pct))
}

export function isMatchEnough(input, original, thresholdPct) {
  return matchPercent(input, original) >= thresholdPct
}
