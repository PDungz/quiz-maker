# Quy tắc định dạng file đề TOEIC Listening (.md) — Quiz Maker

Tài liệu này mô tả định dạng file Markdown cho đề TOEIC Listening (Part 1-4).
Dùng để: (1) người đọc tự viết file tay, (2) làm prompt đưa cho AI generate bộ đề đúng chuẩn.

## Cấu trúc tổng quát

File gồm nhiều block, mỗi block nằm giữa hai dấu `---`. Có 2 loại block:
1. Block audio dùng chung (`kind: passage`, `media: audio`) — đặc trưng của Part 3-4.
2. Block câu hỏi — giống Quiz thường, có thêm `part`, `number` và `passage_id`.

File .md KHÔNG chứa file audio/ảnh thật — chỉ chứa text của đề. Audio/ảnh được nạp riêng bằng nút
"🎧 Thêm folder audio (Listening)" trong sidebar, app tự khớp theo tên thư mục với field `number`
của câu hỏi.

## Số câu hỏi chuẩn theo từng Part (quan trọng)

- **Part 1** (number 1-6): mỗi câu độc lập, có 1 ẢNH + 1 audio riêng. KHÔNG cần passage_id.
- **Part 2** (number 7-31): mỗi câu độc lập, có 1 audio riêng (câu hỏi + 3 lựa chọn trả lời bằng lời nói). KHÔNG cần passage_id.
- **Part 3** (number 32-70): 1 audio hội thoại dùng chung cho ĐÚNG 3 câu hỏi. BẮT BUỘC passage_id, khai báo passage với `media: audio`.
- **Part 4** (number 71-100): 1 audio bài nói ngắn dùng chung cho ĐÚNG 3 câu hỏi. BẮT BUỘC passage_id, khai báo passage với `media: audio`.

Mỗi nhóm audio dùng chung khai báo 1 block `kind: passage` + `media: audio` riêng, và TẤT CẢ câu
hỏi thuộc nhóm đó phải cùng trỏ `passage_id` về đúng `id` của nó — app sẽ tự nhóm và hiển thị
chung 1 khối (audio + toàn bộ câu hỏi của nó), đúng như cách đề thi thật trình bày.

Mỗi câu hỏi PHẢI có field `number` đúng số thứ tự thật trong đề (chuẩn TOEIC: Part 1 = 1-6,
Part 2 = 7-31, Part 3 = 32-70, Part 4 = 71-100) — number dùng để hiển thị đúng số câu VÀ để khớp
đúng thư mục audio/ảnh thật, nên không được bỏ trống.

## Field transcript cho chế độ "Nghe & gõ lại"

Ghi thêm field `transcript` (nguyên văn lời đọc trong audio của câu đó) để dùng được chế độ
"Nghe & gõ lại" ở tab Học — người học nghe audio rồi gõ lại câu, app tự chấm gần đúng so với
`transcript` (không phân biệt hoa/thường, dấu câu, khoảng trắng dư, và tự coi các cặp viết tắt/
đầy đủ phổ biến là khớp nhau — vd "It's"/"It is", "don't"/"do not" — nên không cần lo viết đúng
tuyệt đối dạng viết tắt khi gõ lại). Chế độ này chỉ bật được cho câu có `transcript`; câu thiếu
field này vẫn luôn hoạt động bình thường ở chế độ chọn đáp án.

`transcript` là multiline (`transcript: |`), MỖI DÒNG ứng với ĐÚNG MỘT câu mà audio đọc ra —
app sẽ hiện 1 ô nhập riêng cho mỗi dòng, để người học gõ lại từng câu thay vì gộp cả đoạn vào 1 ô:
- Part 1: audio đọc 4 câu mô tả tranh (không đọc A/B/C/D) → ghi ĐỦ 4 dòng, mỗi dòng 1 câu mô tả,
  đúng thứ tự A, B, C, D (xem ví dụ Part 1 bên dưới).
- Part 2: audio đọc câu hỏi rồi đến từng đáp án → ghi dòng đầu là câu hỏi, các dòng sau là từng
  đáp án (3 dòng, theo thứ tự A, B, C) — tổng 4 dòng (xem ví dụ Part 2 bên dưới).
- Part 3-4: giữ nhãn `Woman:`/`Man:` đầu mỗi dòng như ví dụ Part 3 — app tự bỏ nhãn này khi
  chấm, mỗi lượt thoại là 1 ô nhập. Chỉ cần ghi transcript ở câu đầu nhóm (3 câu dùng chung 1
  audio); 2 câu sau trong nhóm có thể để trống transcript nếu không cần luyện nghe chép riêng.

Có thể ghi thêm field `sound_text` (tuỳ chọn) — CÙNG CẤU TRÚC multiline như `transcript` (mỗi
dòng khớp 1-1 với dòng `transcript` tương ứng), nhưng viết lại THEO CÁCH ĐỌC NỐI/NUỐT ÂM thực tế
thay vì chính tả chuẩn, vd dòng transcript "Who is reviewing the job applications this week?" ghi
`sound_text` tương ứng là "Who-ziz reviewin-thuh job applications this week?". Dòng nào đọc rõ
ràng, không bị nối/nuốt âm thì có thể để y nguyên như transcript hoặc bỏ trống dòng đó. App hiện
`sound_text` thành 1 dòng nhỏ tham khảo ngay dưới mỗi câu hỏi/đáp án ở chế độ "Nghe & gõ lại" —
CHỈ để đọc tham khảo, KHÔNG dùng để chấm điểm (chấm luôn dựa vào `transcript`).

## Audio & ảnh — nạp qua folder, không ghi trong .md

File .md chỉ chứa TEXT của đề — không chứa file audio/ảnh thật. Audio/ảnh thật nạp riêng qua nút
"🎧 Thêm folder audio (Listening)" ở sidebar: chọn 1 folder chứa toàn bộ thư mục con theo câu, app
tự đọc tên thư mục/file và khớp với `number` của từng câu. Không cần ghi đường dẫn file vào .md.

## Cấu trúc thư mục — CHIA THEO CÂU (bắt buộc, duy nhất 1 quy ước)

MỖI câu Listening có 1 thư mục con riêng tên đúng `q<number>` (vd `q1/`, `q7/`, `q32/` — với Part
3-4 dùng number của câu ĐẦU nhóm, cả 3 câu trong nhóm dùng chung 1 thư mục này). Không có cách tổ
chức nào khác — không dùng thư mục `audio/`, `audio-low/`, `image/` tách riêng theo loại file.

```
toeic-listening/
├── q1/                        (Part 1 — BẮT BUỘC có ảnh)
│   ├── origin.mp3             (bắt buộc)
│   ├── image.jpg              (bắt buộc — vì là Part 1)
│   └── low.mp3                (tuỳ chọn — bản đọc chậm, xem mục dưới)
├── q7/                        (Part 2 — có khai báo difficulty_points trong .md)
│   ├── origin.mp3             (bắt buộc)
│   ├── low.mp3                (tuỳ chọn)
│   ├── linking-1-clear.mp3    (bắt buộc — điểm #1 type: linking, target: question — ở câu hỏi)
│   ├── linking-1-clip.mp3     (bắt buộc — đọc liền cả cụm ở tốc độ gốc, không cắt từ origin.mp3)
│   ├── linking-2-clear.mp3    (bắt buộc — điểm #2 type: linking, target: B — ở đáp án B)
│   ├── linking-2-clip.mp3     (bắt buộc — đọc liền cả cụm ở tốc độ gốc, không cắt từ origin.mp3)
│   ├── reduction-1-clear.mp3  (bắt buộc — điểm #3 type: reduction, target: C — ở đáp án C)
│   └── reduction-1-clip.mp3   (bắt buộc — đọc liền cả cụm ở tốc độ gốc, không cắt từ origin.mp3)
└── q32/                       (Part 3 — audio dùng chung cho câu 32-34, không có ảnh/điểm khó)
    └── origin.mp3             (bắt buộc — đây là file DUY NHẤT cần cho câu không có ảnh/điểm khó)
```

Tên file BÊN TRONG mỗi thư mục `q<number>/` (không phân biệt hoa/thường) và khi nào bắt buộc:

| Tên file | Khi nào bắt buộc |
|---|---|
| `origin.<đuôi>` | LUÔN bắt buộc — mọi câu Listening đều cần audio gốc |
| `image.<đuôi>` | Bắt buộc NẾU câu thuộc Part 1 — Part khác không dùng |
| `low.<đuôi>` | Không bắt buộc (tuỳ chọn) — xem mục "Audio đọc chậm" dưới |
| `linking-<N>-clear.<đuôi>` + `linking-<N>-clip.<đuôi>` | Bắt buộc ĐỦ CẢ 2 file NẾU câu có khai báo `difficulty_points` type `linking` thứ N trong .md (N đếm từ 1, xem mục dưới) |
| `reduction-<N>-clear.<đuôi>` + `reduction-<N>-clip.<đuôi>` | Bắt buộc ĐỦ CẢ 2 file NẾU câu có khai báo `difficulty_points` type `reduction` thứ N trong .md, tương tự |

Lưu ý: `clear`/`clip` LUÔN đi thành CẶP — khai báo 1 `difficulty_points` type nào trong .md mà thiếu
1 trong 2 file tương ứng là thiếu, không phải tuỳ chọn một nửa.

Đuôi file audio hỗ trợ: mp3, m4a, wav, ogg. Đuôi ảnh hỗ trợ: jpg, jpeg, png, webp. Khi bấm nạp,
chọn đúng thư mục GỐC (vd `toeic-listening`), không chọn riêng 1 thư mục `q<number>/`.

## Điểm khó nghe (difficulty_points) — mặc định làm cho mọi câu Part 2

Mỗi câu Listening có thể khai báo thêm danh sách các "điểm khó nghe" — những cụm từ bị NỐI ÂM
(linking, vd "pick up" đọc liền thành "pi-kup") hoặc bị NUỐT ÂM (reduction, vd "would have" đọc
thành "would've") khiến câu khó nghe hơn bình thường. Với Part 2, MẶC ĐỊNH làm cho câu nào cũng có
(trừ khi câu đó thực sự không có chỗ nối/nuốt âm rõ rệt); Part khác tuỳ chọn.

Cách chọn cụm: lấy TRỌN cụm bị đọc lướt theo đúng cách người bản xứ đọc, gồm cả từ nhỏ đi kèm
(the, a, to, of...) — vd "Who is reviewing the", không chỉ cắt ngắn thành "Who is". Mỗi câu 1-3
điểm là vừa đủ; không ép tạo điểm nếu câu không có chỗ nối/nuốt rõ.

Với Part 2, `origin.mp3` đọc CẢ câu hỏi LẪN 3 đáp án bằng lời (A, B, C) — đáp án cũng có thể bị
nối/nuốt âm y như câu hỏi, nên mỗi điểm cần ghi field `target` để biết cụm đó nằm ở đoạn nào trong
audio: `question` (câu hỏi) hoặc `A`/`B`/`C`/`D` (đáp án tương ứng). Không ghi thì mặc định hiểu là
`question`.

Mỗi điểm cần ĐÚNG 2 audio để đối chiếu — CẢ 2 đều do giọng đọc tạo ra (không cắt từ
`origin.mp3`), cùng giọng với dòng chứa cụm đó trong `origin.mp3`:
- Bản "đọc rõ" (clear): đọc tách bạch từng từ (nối âm) hoặc đọc chậm không nuốt âm (nuốt âm) — để
  người học biết chắc chắn từng từ gốc là gì trước.
- Bản "đọc liền" (clip): đọc liền cả cụm ở tốc độ bình thường của `origin.mp3` (có nối/nuốt âm tự
  nhiên) — để nghe đối chiếu, rồi quay lại nghe cả câu dễ hiểu hơn.

Khai báo trong .md bằng field `difficulty_points` (multiline, mảng), đặt cùng cấp với
`transcript`:

```
difficulty_points:
  - type: linking
    target: question
    clear_text: "pick it up"
    clip_text: "pi-ki-dup"
  - type: reduction
    target: B
    clear_text: "would have"
    clip_text: "would've"
```

`clear_text`/`clip_text` là nội dung hiển thị khi người học bấm "Hiện text" trong app (MẶC ĐỊNH
ẨN, không lộ sẵn) — không phải tên file. Thứ tự các điểm trong mảng quyết định số N trong tên file
(`linking-1-*`, `linking-2-*`... đếm riêng theo từng `type`, không đếm chung, không phân biệt
`target` — 2 điểm cùng `type` nhưng khác `target` vẫn tính chung 1 dãy số N).

## Audio đọc chậm (low) — tuỳ chọn, không bắt buộc

Mỗi câu Listening có thể có THÊM 1 bản audio đọc CHẬM, đặt tên `low.<đuôi>` trong cùng thư mục
`q<number>/` với bản gốc `origin.<đuôi>`. Đây là 1 FILE AUDIO THẬT đọc chậm hơn — không phải chỉnh
tốc độ phát của bản gốc — nên cần tự tạo/tự đọc riêng (giọng đọc chậm hơn, nghỉ giữa các từ rõ
hơn). Khi có đủ cả 2 bản, app hiện thêm checkbox "So sánh" cạnh audio — tick vào để hiện CẢ 2
player cùng lúc, nghe đối chiếu trực tiếp thay vì phải chuyển qua lại. Câu nào chỉ có audio gốc thì
không hiện checkbox này, vẫn nghe bình thường.

## Tạo ảnh cho Part 1 bằng AI (nếu chưa có ảnh thật)

Mỗi câu Part 1 cần 1 ảnh mô tả 1 tình huống/hành động đơn giản (người, vật, khung cảnh văn phòng/
đường phố/nhà...), khớp với đúng 1 trong 4 đáp án. Có thể dùng prompt sau cho từng câu, đưa cho
công cụ tạo ảnh AI:

```
Tạo 1 ảnh minh hoạ cho câu hỏi TOEIC Part 1 (mô tả tranh), ảnh ĐEN TRẮNG (grayscale, không màu) – giống đúng ảnh trong đề thi TOEIC thật, phong cách ảnh chụp thực tế, không chữ/không watermark trong ảnh. Nội dung: <mô tả đúng đáp án đúng, vd "a man typing on a laptop at an office desk">. Ảnh phải thể hiện đúng hành động/vị trí này làm trọng tâm, không mập mờ, để người xem có thể mô tả lại bằng 1 câu tiếng Anh duy nhất.
```

Sau khi có ảnh, đặt tên đúng `image.<đuôi>` rồi bỏ vào thư mục `q<number>/` của câu đó (vd câu
number: 1 → `q1/image.jpg`).

## Block audio dùng chung (passage, media: audio)

| Trường | Bắt buộc | Mô tả |
|---|---|---|
| kind | Có | Luôn là `passage` |
| id | Có | Định danh nhóm, vd p3-1, p4-1 |
| media | Có | Luôn đặt `audio` |
| title | Không | Tiêu đề audio |

## Block câu hỏi

| Trường | Bắt buộc | Mô tả |
|---|---|---|
| part | Không | Part của câu hỏi: 1, 2, 3 hoặc 4 |
| number | BẮT BUỘC | Số thứ tự câu hỏi THẬT trong đề (chuẩn TOEIC: Part 1 = 1-6, Part 2 = 7-31, Part 3 = 32-70, Part 4 = 71-100). Dùng để khớp đúng thư mục audio/ảnh, KHÔNG được bỏ trống |
| passage_id | Không | Gắn vào nhóm audio đã khai báo ở trên — BẮT BUỘC với Part 3-4, để trống với Part 1-2 |
| question | Có | Nội dung câu hỏi |
| options | Có | Các lựa chọn dạng key: value |
| correct_answer | Có | Key đáp án đúng, vd A |
| explanation | Không | Giải thích đáp án, nên dùng tag \<hl type="..."\> để đánh dấu dấu hiệu nhận biết |

Các trường khác (id, category, difficulty, tags, point...) giống hệt Quiz thường.

## Ví dụ Part 1 (cần ảnh + audio trong q1/, nạp riêng qua folder audio)

```
---
id: l1-001
part: 1
number: 1
question: Look at the picture and select the statement that best describes it.
options:
  A: A man is typing on a laptop.
  B: A man is reading a newspaper.
  C: A woman is watering plants.
  D: A woman is painting a wall.
correct_answer: A
transcript: |
  A man is typing on a laptop.
  A man is reading a newspaper.
  A woman is watering plants.
  A woman is painting a wall.
---
```

## Ví dụ Part 2 (câu hỏi + đáp án bằng lời nói, audio trong q7/)

```
---
id: l2-001
part: 2
number: 7
question: (Nghe audio) When does the meeting start?
options:
  A: At 9 A.M.
  B: In the conference room.
  C: Next Tuesday.
correct_answer: A
explanation: Câu hỏi "When" cần đáp án chỉ <hl type="time">thời điểm</hl>, nên A đúng.
transcript: |
  When does the meeting start?
  At 9 A.M.
  In the conference room.
  Next Tuesday.
sound_text: |
  When duh-zuh meeting start?
  At 9 A.M.
  In-thuh conference room.
  Neks-chuzdy.
difficulty_points:
  - type: linking
    target: question
    clear_text: "does the"
    clip_text: "duh-zuh"
  - type: linking
    target: B
    clear_text: "in the"
    clip_text: "in-thuh"
  - type: reduction
    target: C
    clear_text: "next Tuesday"
    clip_text: "neks-chuzdy"
---
```

## Ví dụ Part 3 (1 audio hội thoại dùng chung ĐÚNG 3 câu, audio trong q32/)

```
---
kind: passage
id: p3-1
media: audio
title: Conversation about a delivery delay
---

---
id: l3-001
part: 3
number: 32
passage_id: p3-1
question: What is the woman calling about?
options:
  A: A late delivery
  B: A billing error
  C: A product return
  D: A job application
correct_answer: A
transcript: |
  Woman: Hi, I'm calling about an order I placed last week. It still hasn't arrived.
  Man: I'm sorry about that. Let me check the tracking number for you.
  Woman: Thank you, I really need it before the weekend.
---

---
id: l3-002
part: 3
number: 33
passage_id: p3-1
question: What does the man offer to do?
options:
  A: Issue a refund
  B: Send a replacement
  C: Cancel the order
  D: Transfer the call
correct_answer: B
---

---
id: l3-003
part: 3
number: 34
passage_id: p3-1
question: What will the woman probably do next?
options:
  A: Visit the store
  B: Provide her address
  C: Call back later
  D: Request a manager
correct_answer: B
---
```

## Ví dụ Part 4 (1 audio bài nói dùng chung ĐÚNG 3 câu, audio trong q71/)

```
---
kind: passage
id: p4-1
media: audio
title: Announcement about office renovation
---

---
id: l4-001
part: 4
number: 71
passage_id: p4-1
question: What is the announcement mainly about?
options:
  A: A new employee
  B: An office renovation
  C: A company holiday
  D: A client visit
correct_answer: B
---

---
id: l4-002
part: 4
number: 72
passage_id: p4-1
question: When will the renovation begin?
options:
  A: Next week
  B: Next month
  C: Tomorrow
  D: This weekend
correct_answer: A
---

---
id: l4-003
part: 4
number: 73
passage_id: p4-1
question: What are employees asked to do?
options:
  A: Work from home
  B: Attend a meeting
  C: Remove personal items from desks
  D: Submit a renovation request
correct_answer: C
---
```

## Quy tắc quan trọng

1. Khai báo block passage (media: audio) TRƯỚC các câu hỏi tham chiếu đến nó trong file.
2. Part 3-4: mỗi nhóm audio luôn đi kèm ĐÚNG 3 câu hỏi.
3. Toàn bộ câu hỏi của cùng 1 nhóm audio phải dùng cùng 1 passage_id — app nhóm và hiển thị chúng chung 1 khối duy nhất, không tách lẻ từng câu.
4. Part 1-2 không có passage_id (mỗi câu độc lập). Part 3-4 luôn phải có passage_id.
5. Luôn đánh số number cho từng câu hỏi theo đúng chuẩn TOEIC: Part 1 = 1-6, Part 2 = 7-31, Part 3 = 32-70, Part 4 = 71-100 — number dùng để khớp đúng thư mục audio/ảnh, không được bỏ trống.
6. Audio/ảnh thật đặt trong thư mục `q<number>/` (origin, low, image, linking-*, reduction-*), nạp qua nút "🎧 Thêm folder audio (Listening)" — không ghi đường dẫn file vào .md, không dùng cấu trúc audio/audio-low/image phẳng.
7. Trong explanation, bọc đúng cụm từ là dấu hiệu nhận biết bằng <hl type="...">...</hl> nếu có.
8. Ghi thêm transcript (multiline, mỗi dòng 1 câu audio đọc riêng) nếu muốn câu đó dùng được chế độ "Nghe & gõ lại" ở tab Học — câu thiếu transcript vẫn luôn hoạt động bình thường ở chế độ chọn đáp án.
9. Part 2 mặc định phải có difficulty_points cho mọi câu (trừ khi thật sự không có chỗ nối/nuốt rõ) — mỗi điểm ghi đúng field `target` (question/A/B/C) vì đáp án đọc bằng lời cũng hay bị nối/nuốt âm, không chỉ soi ở câu hỏi.
10. sound_text (tuỳ chọn) khớp 1-1 theo dòng với transcript, chỉ để hiển thị tham khảo cách đọc nối/nuốt âm — không ảnh hưởng việc chấm điểm "Nghe & gõ lại" (luôn chấm theo transcript).
11. Không thêm text nào ngoài các block --- ... ---.

---

# YÊU CẦU (điền vào phần dưới rồi gửi cho AI để generate bộ đề)

Part muốn tạo: <1 / 2 / 3 / 4 / mix>
Số lượng câu hỏi: <điền số lượng>
Chủ đề hội thoại/bài nói (nếu Part 3-4): <vd: gọi điện công ty, thông báo nội bộ, quảng cáo>
Ghi chú thêm: <vd: độ khó, tránh trùng chủ đề đã có>

---

# Playbook tạo audio + ảnh cho đề (dành cho AI có quyền chạy lệnh/code)

Nếu đang nhờ 1 AI khác (vd 1 phiên Claude riêng) tự generate toàn bộ audio đọc đề và ảnh Part 1
thay vì tự làm tay, gửi nguyên văn phần dưới đây cho AI đó — đây là cách đã làm thành công trong
môi trường AI chỉ có pip/npm, không có công cụ TTS/tạo ảnh có sẵn (Linux, chỉ truy cập được
pip/npm và GitHub). Làm đúng theo thứ tự, không cần thử lại các hướng đã thất bại.

## 0. Quy ước chung

- Mỗi câu 1 thư mục `q<number>/` chứa `origin.mp3` (bắt buộc), `low.mp3` (tuỳ chọn), `image.jpg`
  (chỉ Part 1), `linking-*`/`reduction-*` (chỉ nếu có difficulty_points) — xem cấu trúc thư mục ở
  phần hướng dẫn chính phía trên.
- Part 3-4: cả nhóm 3 câu dùng chung 1 thư mục, đặt tên theo number của câu ĐẦU nhóm (vd `q32/`
  cho câu 32-34).
- Đóng gói giao cho người dùng thành MỘT file zip duy nhất theo đúng cấu trúc:

```
toeic-listening/
├── q1/   origin.mp3, image.jpg
├── q7/   origin.mp3
└── q32/  origin.mp3
```

- Không ghi vào thư mục trên máy người dùng nếu họ chưa xác nhận; mặc định chỉ gửi file zip.
- AI không nghe được audio nên không kiểm tra được chất lượng giọng; nói rõ điều này khi giao.
- Không dùng icon trong file hay trong lời giao.

## 1. Những thứ KHÔNG dùng được (đã thử, bỏ qua)

- Không có sẵn công cụ đọc giọng nói (espeak, piper, festival...). Chỉ có ffmpeg.
- Không tải được từ HuggingFace (bị chặn mạng), nên không dùng piper hay kokoro tải model từ HuggingFace.
- Không có công cụ tạo ảnh. Ảnh Part 1 phải tự vẽ bằng code (xem mục 4).
- `pip install sherpa-onnx` bản mới nhất (2.0.1) bị lỗi "phoneme_codepoints is empty ... no frontend available", đọc ra 0 giây. Phải ghim bản 1.12.40.

## 2. Cài đặt (làm một lần mỗi phiên)

```bash
mkdir -p /home/claude/tts && cd /home/claude/tts
pip install --break-system-packages -q "sherpa-onnx==1.12.40" soundfile numpy cairosvg pillow
curl -sSL -o m.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-en_US-libritts_r-medium.tar.bz2
tar xjf m.tar.bz2     # ra thư mục vits-piper-en_US-libritts_r-medium (khoảng 82 MB)
```

Model libritts_r có 904 giọng (sid), một model cho cả giọng nam và nữ.

## 3. Tạo audio gốc (origin.mp3)

File `lib.py` (nạp model, hàm đọc):

```python
import sherpa_onnx, numpy as np
D="/home/claude/tts/vits-piper-en_US-libritts_r-medium"
cfg=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
  vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f"{D}/en_US-libritts_r-medium.onnx",
  tokens=f"{D}/tokens.txt",data_dir=f"{D}/espeak-ng-data"),num_threads=4,provider="cpu"))
tts=sherpa_onnx.OfflineTts(cfg)
SR=tts.sample_rate   # 22050
def syn(text,sid,speed=0.95):
    return np.array(tts.generate(text,sid=sid,speed=speed).samples,dtype=np.float32)
```

Giọng đã chọn (đã đo cao độ để phân biệt nam nữ, dùng lại luôn, không cần dò):
- Người dẫn "Number N": sid 0 (nữ).
- Nam: sid 21 (cũng dùng được 3, 6, 27, 48, 51, 90).
- Nữ: sid 12 (cũng dùng được 9, 15, 18, 30, 33, 39).
- Muốn thêm giọng khác: đọc thử 1 câu bằng nhiều sid rồi đo tần số cơ bản; dưới khoảng 135 Hz là nam, trên khoảng 175 Hz là nữ.

Khung ghép audio (mỗi câu hỏi = 1 file `origin.mp3` trong thư mục `q<number>/`):

```python
import soundfile as sf, subprocess, os
def sil(s): return np.zeros(int(SR*s),dtype=np.float32)
def save(n,parts):
    os.makedirs(f"out/q{n}",exist_ok=True)
    a=np.concatenate(parts+[sil(1.0)])
    sf.write(f"out/q{n}/origin.wav",a,SR)
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f"out/q{n}/origin.wav","-ac","1","-b:a","96k",f"out/q{n}/origin.mp3"],check=True)
    os.remove(f"out/q{n}/origin.wav")
```

Cách ghép từng Part (thời gian nghỉ đã dùng):
- Part 1: "Number N." (sid 0), nghỉ 1.5 giây, rồi 4 câu mô tả A, B, C, D, mỗi câu cách nhau 1.8 giây. Không đọc tên chữ cái A, B, C, D (đề thật không đọc). Một giọng cho cả câu, luân phiên nam nữ giữa các câu.
- Part 2: "Number N." (sid 0), nghỉ 1.0 giây, câu hỏi (giọng X), nghỉ 1.3 giây, rồi 3 đáp án bằng giọng ngược giới tính với người hỏi, mỗi đáp án cách nhau 1.3 giây.
- Part 3 (hội thoại): tách từng lượt "Woman:" / "Man:", đọc bằng sid nữ / nam tương ứng, nghỉ khoảng 0.6 giây giữa các lượt. Lấy transcript trong file .md làm nguồn, bỏ nhãn "Woman:" và "Man:" khi đọc. Nhóm 3 câu dùng 1 thư mục `q<number đầu nhóm>/`.
- Part 4 (bài nói): một giọng đọc liền cả bài, tốc độ khoảng 0.95. Một thư mục cho cả nhóm.
- Câu có số, giờ, ký hiệu: viết lại thành chữ trước khi đọc (vd "9 A.M." đọc là "nine A M", "$50" đọc là "fifty dollars") để giọng đọc không sai.

Khi chạy script, thêm `2>/dev/null` hoặc lọc bớt log, vì thư viện in cảnh báo rất nhiều dòng.

## 3b. Audio điểm khó nghe (mặc định: Part 2 câu nào cũng làm)

Chọn điểm theo cách người bản xứ đọc câu đó:
- Lấy trọn cụm bị đọc lướt, gồm cả từ nhỏ đi kèm (the, a, to, of).
  Ví dụ: "Who is reviewing the", không chỉ "Who is".
- Mỗi câu 1-3 điểm. Không có chỗ nối/nuốt rõ thì không ép.
- Ghi field `target` đúng với vị trí cụm đó trong origin.mp3: `question` nếu ở câu hỏi,
  `A`/`B`/`C` nếu ở 1 trong 3 đáp án đọc bằng lời — đáp án Part 2 cũng hay bị nối/nuốt âm,
  đừng chỉ chọn điểm ở câu hỏi.

Mỗi điểm có 2 file, đều do giọng đọc tạo, KHÔNG cắt từ origin.mp3,
dùng cùng giọng với dòng chứa cụm đó:
- `<type>-<N>-clear.mp3`: đọc chậm, rõ từng từ.
- `<type>-<N>-clip.mp3`: đọc liền cả cụm ở tốc độ của origin (0.95).

Không đọc riêng một từ rất ngắn như "it" (giọng máy gần như mất tiếng),
phải ghép với từ bên cạnh.

## 3c. Audio đọc chậm (low.mp3)

- Tốc độ 0.85, đọc theo cụm ngắn (từ nhỏ ghép với từ chính đi sau).
- Nghỉ 0.3 giây giữa cụm, 0.55 giây ở dấu phẩy, 0.9 giây hết câu,
  2 giây giữa câu hỏi và các đáp án.
- Từ nhỏ ở cuối câu thì ghép vào cụm trước.

## 4. Tạo ảnh Part 1 (image.jpg)

Ảnh Part 1 trong đề TOEIC thật là ĐEN TRẮNG (thang xám). Cách làm: vẽ SVG bằng code, render ra PNG bằng `cairosvg`, rồi chuyển sang thang xám và lưu thành jpg vào `q<number>/image.jpg`.

Nguyên tắc nội dung tranh:
- Mỗi tranh thể hiện đúng MỘT hành động, khớp với đáp án đúng, không mập mờ.
- Phải có sẵn các bẫy hợp lý nhưng KHÔNG làm đáp án sai thành đúng: vd đáp án sai là "writing" thì không để người trong tranh cầm bút; đáp án sai là "carrying a ladder" thì không vẽ cái thang.
- Có thể đưa vật thật có trong tranh làm bẫy (bảng trắng, cuốn sổ đóng) nhưng người trong tranh không dùng vật đó.
- Không có chữ, không watermark.
- Phong cách phẳng: đầu hình tròn, thân là nét dày bo tròn (stroke-linecap round), tay chân là polyline bo tròn. Khung 1000 x 700.

Các hàm hỗ trợ đã dùng:

```python
import cairosvg, io
from PIL import Image, ImageOps
SK='#f1c7a2'
def limb(pts,w,c):
    d="M"+" L".join(f"{x},{y}" for x,y in pts)
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def circ(x,y,r,c): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def rect(x,y,w,h,c,rx=0,extra=''):
    if isinstance(rx,str): extra=rx; rx=0
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}" {extra}/>'
def wrap(body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" width="1000" height="700">{body}</svg>'

def to_jpg_bw(svg,path):
    png=cairosvg.svg2png(bytestring=svg.encode(),output_width=1000,output_height=700)
    im=Image.open(io.BytesIO(png)).convert('L')
    ImageOps.autocontrast(im,cutoff=1).save(path,quality=92)
```

Cách dựng một người (nhìn nghiêng, quay sang phải), toạ độ tham khảo:
- Chân: `limb([(322,440),(308,565)],30,'#2f3b52')` và chân thứ hai, bàn chân là ellipse đen.
- Thân: `limb([(335,300),(335,445)],76,màu_áo)`.
- Đầu: `circ(338,235,40,SK)` cộng tóc (path nửa vòng tròn) và một chấm mắt lệch về hướng đang quay.
- Tay: `limb([vai, khuỷu, bàn tay],22,SK)`, ống tay áo là đoạn đầu với màu áo; bàn tay là circle bán kính 14 đến 16.
- Muốn chỉ tay: thêm một nét mảnh `limb(..., 9, SK)` kéo dài từ bàn tay làm ngón trỏ.

Các cảnh đã làm cho Part 1 trong bộ q1-q6 (dùng lại nếu cần làm lại): đẩy xe hàng (q1), với tay lấy sách ở kệ cao (q2), đưa tài liệu cho người khác (q3), chỉ vào biểu đồ trên bảng trắng có người ngồi nghe (q4), gõ laptop với cuốn sổ đóng trên bàn (q5), đội mũ bảo hộ đứng tay không (q6).

Sau khi vẽ xong PHẢI ghép các ảnh thành một tấm xem trước (3 cột x 2 hàng) rồi mở xem để kiểm tra từng tranh có khớp đáp án đúng và không vô tình làm đáp án sai thành đúng, trước khi giao.

## 5. Đóng gói và giao

```python
import zipfile
z=zipfile.ZipFile('toeic-listening.zip','w',zipfile.ZIP_DEFLATED)
for n in question_numbers:
    for f in os.listdir(f'out/q{n}'):
        z.write(f'out/q{n}/{f}', f'toeic-listening/q{n}/{f}')
z.close()
```

Giao file `toeic-listening.zip` bằng công cụ gửi file. Dặn người dùng khi nạp vào app: chọn thư mục gốc `toeic-listening`, không chọn riêng 1 thư mục `q<number>/`.

## 6. Danh sách kiểm tra trước khi giao

1. Mỗi câu Listening có đúng 1 thư mục `q<number>/` chứa `origin.mp3` (Part 3-4: 1 thư mục dùng chung cho cả nhóm 3 câu, đặt theo number đầu nhóm).
2. Mọi câu Part 1 có thêm `image.jpg`, đã chuyển sang đen trắng.
3. Cấu trúc zip đúng `toeic-listening/q<number>/...`, không còn thư mục `audio/`, `audio-low/`, `image/` phẳng.
4. Nói rõ audio là giọng máy và AI chưa nghe thử; ảnh là tranh minh họa vẽ bằng code, không phải ảnh chụp.
5. Nếu người dùng muốn ảnh chụp thực tế: dùng prompt mẫu trong mục "Tạo ảnh cho Part 1 bằng AI" của file hướng dẫn để họ tự tạo bằng công cụ khác.
6. Mọi câu Part 2 có difficulty_points (trừ khi thật sự không có chỗ nối/nuốt rõ), mỗi điểm ghi đúng `target` (question/A/B/C) và có đủ 2 file `<type>-<N>-clear`/`<type>-<N>-clip` trong đúng thư mục `q<number>/`.
7. Làm thử 1 câu, gửi người dùng nghe và đồng ý rồi mới làm cả bộ.
