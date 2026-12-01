// Duyệt đệ quy nội dung kéo-thả (DataTransferItemList) thành 1 mảng File phẳng, kể cả khi người
// dùng kéo cả 1 THƯ MỤC vào (không chỉ file rời) — trình duyệt Chromium hỗ trợ việc này qua
// DataTransferItem.webkitGetAsEntry() (FileSystemFileEntry/FileSystemDirectoryEntry), khác hẳn
// input[type=file][webkitdirectory] (chỉ dùng được qua click, không nhận qua kéo-thả).
// Mỗi File trả về được gán thêm `relativePath` (đường dẫn tương đối kể từ thư mục gốc đã kéo vào,
// dùng dấu / kể cả trên Windows) để useAudioLibrary nhận diện được thư mục con "audio-low" — vì
// File kéo-thả qua FileSystemEntry không tự có webkitRelativePath như input[webkitdirectory].
function readEntry(entry, basePath) {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file(file => {
        const relativePath = basePath ? `${basePath}/${file.name}` : file.name
        try {
          Object.defineProperty(file, 'webkitRelativePath', { value: relativePath, configurable: true })
        } catch {
          file.relativePath = relativePath
        }
        resolve([file])
      }, () => resolve([]))
      return
    }
    if (entry.isDirectory) {
      const reader = entry.createReader()
      const allEntries = []
      const readBatch = () => {
        reader.readEntries(async (batch) => {
          if (!batch.length) {
            const nested = await Promise.all(
              allEntries.map(e => readEntry(e, basePath ? `${basePath}/${entry.name}` : entry.name))
            )
            resolve(nested.flat())
            return
          }
          allEntries.push(...batch)
          readBatch()
        }, () => resolve([]))
      }
      readBatch()
      return
    }
    resolve([])
  })
}

export async function filesFromDataTransfer(dataTransfer) {
  const items = dataTransfer.items
  if (!items || !items.length || typeof items[0]?.webkitGetAsEntry !== 'function') {
    // Fallback: trình duyệt không hỗ trợ FileSystemEntry (hoặc không có items) — chỉ lấy được
    // file rời qua dataTransfer.files như bình thường, không duyệt được folder.
    return Array.from(dataTransfer.files ?? [])
  }
  const entries = Array.from(items)
    .map(item => item.webkitGetAsEntry?.())
    .filter(Boolean)
  const results = await Promise.all(entries.map(entry => readEntry(entry, '')))
  return results.flat()
}
