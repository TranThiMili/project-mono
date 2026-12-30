# Ghi chú về font chữ

> **Trạng thái:** đây là kế hoạch, **chưa thực hiện** trong code. Chưa có file font nào trong repo, `layout.tsx` của hai app vẫn dùng Geist, `globals.css` vẫn có `font-family: Arial...`.

> **Liên quan:** nếu dùng design token (Style Dictionary), các biến `--font-sans`, `--font-poppins` nên chuyển sang file token để mỗi biến chỉ có một nguồn. Xem [TOKENS.md](TOKENS.md), mục 8.

## 1. Mục tiêu

| Font | Vai trò | Kiểu dùng |
|---|---|---|
| **Gilroy** | Font **mặc định** của cả hai app và Storybook | Regular (400), Medium (500), SemiBold (600) |
| **Poppins** | Font **phụ**, chỉ dùng khi gọi class `font-poppins` | Chọn kiểu theo nhu cầu, ví dụ 400, 500, 700, 400 nghiêng |

## 2. Cách tổ chức: một file CSS font dùng chung

Khai báo font **một lần** trong `packages/ui`, rồi mỗi app chỉ cần **một dòng** `@import`. Không phải sửa `layout.tsx` của từng app.

```
packages/ui/
├─ fonts/                      file font tự tải (Gilroy)
│  ├─ Gilroy-Regular.woff2
│  ├─ Gilroy-Medium.woff2
│  └─ Gilroy-SemiBold.woff2
├─ src/fonts.css               nơi duy nhất khai báo font
└─ package.json                exports có "./fonts.css"
```

Đây là cách các gói font như Fontsource vẫn làm (CSS có `@font-face` trỏ tới file nằm cùng package), nên chạy được cả trong Next.js lẫn Vite (Storybook).

### So sánh với cách khai báo trong `layout.tsx`

| | `next/font/local` trong `layout.tsx` | File CSS dùng chung (chọn cách này) |
|---|---|---|
| Khai báo font | Lặp lại ở mỗi app | **Một chỗ** |
| Sửa ở mỗi app | `layout.tsx` + `globals.css` | **Một dòng** trong `globals.css` |
| Storybook | Phải khai báo thêm `@font-face` trong Storybook | **Một dòng import** |
| Tối ưu tải font | Tự nạp trước, có font dự phòng chỉnh cỡ | Không tự có, có thể thêm `<link rel="preload">` thủ công |
| Thêm app mới | Chép lại khối khai báo | Thêm một dòng import |

## 3. Nội dung `packages/ui/src/fonts.css`

```css
/* Poppins (font phụ): dùng gói Fontsource, chỉ nạp kiểu cần dùng */
@import "@fontsource/poppins/400.css";
@import "@fontsource/poppins/500.css";
@import "@fontsource/poppins/700.css";
@import "@fontsource/poppins/400-italic.css";

/* Gilroy (font mặc định): file tự tải */
@font-face { font-family: "Gilroy"; src: url("../fonts/Gilroy-Regular.woff2") format("woff2");  font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: "Gilroy"; src: url("../fonts/Gilroy-Medium.woff2") format("woff2");   font-weight: 500; font-style: normal; font-display: swap; }
@font-face { font-family: "Gilroy"; src: url("../fonts/Gilroy-SemiBold.woff2") format("woff2"); font-weight: 600; font-style: normal; font-display: swap; }

@theme {
  --font-sans: "Gilroy", ui-sans-serif, system-ui, sans-serif;      /* mặc định */
  --font-poppins: "Poppins", ui-sans-serif, system-ui, sans-serif;  /* font phụ */
}
```

Cài Poppins: `pnpm add @fontsource/poppins` trong `packages/ui`. Gói này có sẵn bộ ký tự tiếng Việt.

## 4. Nối vào các nơi dùng

| Nơi | Thay đổi |
|---|---|
| `packages/ui/package.json` | Thêm vào `exports`: `"./fonts.css": "./src/fonts.css"` |
| `apps/*/app/globals.css` | Thêm `@import "@repo/ui/fonts.css";` ngay sau `@import "tailwindcss";` |
| `apps/*/app/globals.css` | **Xóa** dòng `font-family: Arial, Helvetica, sans-serif;` trong `body`, nếu không Arial sẽ đè Gilroy |
| `apps/*/app/layout.tsx` | Bỏ `Geist` và `Geist_Mono` (không còn dùng) |
| `apps/storybook/.storybook/styles.css` | Thêm `@import "../../../packages/ui/src/fonts.css";` (hoặc `@import "@repo/ui/fonts.css";` nếu thêm `@repo/ui` vào phụ thuộc của `apps/storybook`), và xóa dòng `font-family: Arial...` trong `body` |

## 5. Cách dùng trong code

```tsx
<p>Chữ thường</p>                                      {/* Gilroy 400 (mặc định) */}
<span className="font-medium">199.000 ₫</span>         {/* Gilroy 500 */}
<h2 className="font-semibold">Quần jeans</h2>          {/* Gilroy 600 */}

<h2 className="font-poppins">Tiêu đề</h2>              {/* Poppins 400 */}
<h1 className="font-poppins font-bold">Sale</h1>       {/* Poppins 700 */}
<em className="font-poppins italic">Ghi chú</em>       {/* Poppins 400 nghiêng */}
```

- `font-sans`, `font-poppins`, `font-mono` chọn **họ font** (`font-family`).
- `font-normal`, `font-medium`, `font-semibold`, `font-bold` chọn **độ đậm** (`font-weight`).
- `italic` chọn **kiểu nghiêng** (`font-style`).

Style inline không cần ghi `fontFamily`, chữ tự thừa hưởng Gilroy. Nếu cần ghi rõ: `style={{ fontFamily: "var(--font-sans)" }}`.

## 6. Class gộp tên kiểu Figma (`poppins-semibold`)

Ý tưởng: **tự tạo một class Tailwind** gộp sẵn họ font và độ đậm, để chỉ cần viết một tên giống tên kiểu trong thiết kế.

```
poppins-semibold  =  font-poppins  +  font-semibold
```

### Không nên: mỗi kiểu một tên font riêng
```css
/* KHÔNG làm thế này */
@font-face { font-family: "Poppins-SemiBold"; src: url("../fonts/Poppins-SemiBold.woff2") format("woff2"); }
@theme { --font-poppins-semibold: "Poppins-SemiBold", sans-serif; }
```

| Vấn đề | Giải thích |
|---|---|
| Bị đậm hai lần | Trình duyệt coi file SemiBold là độ đậm 400. Gặp `<strong>`, `<b>` hoặc `font-bold`, nó giả đậm thêm lên chữ vốn đã đậm |
| Font dự phòng hiện sai | Khi file đang tải hoặc lỗi, chữ hiện ở độ đậm 400 vì CSS không có `font-weight: 600`. Tải xong chữ mới đậm lên, trang bị nhảy |
| `font-medium`, `font-bold` vô dụng | Muốn đổi độ đậm phải đổi cả họ font |
| Không dùng được Fontsource | Fontsource khai báo một họ `"Poppins"` với nhiều độ đậm |
| Nhiều biến | Mỗi kiểu một biến `--font-...` |

Chỉ chấp nhận được khi file font bị lỗi thông tin độ đậm, hoặc dự án cũ đã viết theo kiểu này.

### Nên: class gộp bằng `@utility`, vẫn giữ một họ font

**Bước 1. Chuẩn bị.** Mỗi kiểu định tạo class phải có file được nạp, và đã có biến `--font-poppins` (xem mục 3):
```css
@import "@fontsource/poppins/400.css";
@import "@fontsource/poppins/500.css";
@import "@fontsource/poppins/600.css";   /* cần cho poppins-semibold */
@import "@fontsource/poppins/700.css";

@theme {
  --font-poppins: "Poppins", ui-sans-serif, system-ui, sans-serif;
}
```
Lưu ý: ví dụ ở mục 3 chưa nạp `600.css`. Muốn dùng `poppins-semibold` thì phải thêm dòng này.

**Bước 2. Viết class gộp** ở cuối `packages/ui/src/fonts.css`, **bên ngoài** khối `@theme`:
```css
@utility poppins-regular  { font-family: var(--font-poppins); font-weight: 400; }
@utility poppins-medium   { font-family: var(--font-poppins); font-weight: 500; }
@utility poppins-semibold { font-family: var(--font-poppins); font-weight: 600; }
@utility poppins-bold     { font-family: var(--font-poppins); font-weight: 700; }
```

| Dòng | Ý nghĩa |
|---|---|
| `@utility poppins-semibold { ... }` | Báo Tailwind tạo class tên `poppins-semibold` |
| `font-family: var(--font-poppins);` | Dùng họ font Poppins, lấy từ biến trong `@theme` |
| `font-weight: 600;` | Độ đậm 600, trình duyệt lấy đúng file Poppins SemiBold |

Làm tương tự cho Gilroy nếu muốn, ví dụ:
```css
@utility gilroy-medium { font-family: var(--font-sans); font-weight: 500; }
```

**Bước 3. Dùng trong component:**
```tsx
<h2 className="poppins-semibold">Quần jeans</h2>
<p className="poppins-regular">Form slim, co giãn</p>
<h1 className="poppins-bold text-3xl tracking-tight">Sale Cloth</h1>

{/* Tiền tố trạng thái và màn hình chạy được, không cần khai báo thêm */}
<a className="poppins-regular hover:poppins-semibold">Xem thêm</a>
<h2 className="poppins-medium md:poppins-bold">Tiêu đề</h2>
```

**Bước 4. Kiểm tra:** F12, chọn chữ có class `poppins-semibold`. Tab **Styles** phải có `font-family: var(--font-poppins)` và `font-weight: 600`. Tab **Computed**, mục **Rendered Fonts**, phải ghi `Poppins`.

Ưu điểm so với cách "mỗi kiểu một tên font":
- Độ đậm là thật (`font-weight: 600`), nên không bị đậm hai lần.
- Khi đang tải, font dự phòng cũng hiện đúng độ đậm.
- Vẫn dùng được Fontsource và các class `font-*` bình thường.

### Lỗi thường gặp

| Lỗi | Hậu quả | Cách sửa |
|---|---|---|
| Đặt `@utility` **bên trong** `@theme { }` | Class không được tạo | Đặt `@utility` ở ngoài, ngang hàng với `@theme` |
| Quên nạp file độ đậm (ví dụ thiếu `600.css`) | Chữ bị giả đậm | Thêm `@import "@fontsource/poppins/600.css";` |
| Tên bắt đầu bằng `font-` (`font-poppins-semibold`) | Dễ nhầm với class `font-*` Tailwind tự sinh | Dùng tên không có tiền tố, như `poppins-semibold` |
| Tên có dấu cách hoặc chữ hoa (`Poppins SemiBold`) | Không viết được thành class | Chỉ dùng chữ thường và dấu gạch ngang |
| Viết cả `poppins-semibold font-bold` | `font-bold` có thể đè độ đậm, kết quả khó đoán | Mỗi phần tử chỉ dùng một class độ đậm |

### Tóm tắt
1. Nạp file cho từng độ đậm cần dùng.
2. Khai báo `--font-poppins` trong `@theme`.
3. Viết `@utility poppins-<kiểu> { font-family: var(--font-poppins); font-weight: <số>; }`.
4. Dùng `className="poppins-<kiểu>"`.

## 7. Kiến thức nền

### `@theme` là gì
Cú pháp của Tailwind v4 để khai báo **biến thiết kế**. Mỗi biến trong `@theme`:
1. Sinh ra class: `--font-poppins` thành `font-poppins`, `--font-weight-medium` thành `font-medium`.
2. Trở thành biến CSS thật trên `:root`, dùng được bằng `var(--font-sans)`.

### Vì sao ghi đè `--font-sans` thì cả trang đổi font
Lớp reset (preflight) của Tailwind gán `font-family: var(--font-sans)` cho thẻ `html`. Mọi phần tử con thừa hưởng. Font phụ thì **không** ghi đè `--font-sans`, mà tạo biến mới.

### Danh sách font dự phòng
`"Gilroy", ui-sans-serif, system-ui, sans-serif`: trình duyệt thử từ trái sang phải. Font dự phòng được dùng khi:
- File font đang tải (`font-display: swap` cho hiện chữ ngay bằng font dự phòng, tải xong mới đổi).
- File font lỗi hoặc không tải được.
- Một ký tự không có trong font. Ký tự đó lấy từ font tiếp theo.

### Trình duyệt chọn file font như thế nào
Ví dụ với `<span className="font-medium">`:
1. Tailwind sinh `font-weight: 500`. Class này **không** chứa tên font.
2. Tên font `"Gilroy"` thừa hưởng từ `html`.
3. Trình duyệt tìm khối `@font-face` khớp **cả** `font-family: "Gilroy"` **và** `font-weight: 500`, rồi tải `Gilroy-Medium.woff2`.

Trình duyệt **không** dựa vào tên file, cũng không dựa vào thông tin bên trong file. Nó chỉ dựa vào khai báo trong `@font-face`.

### Vì sao phải ghi `font-weight` (và `font-style`)
- Nếu bỏ `font-weight`, mặc định là 400. File Regular bỏ được, nhưng vẫn nên ghi cho rõ.
- Nếu bỏ ở cả ba file Gilroy: cả ba đều thành "Gilroy 400", khối khai báo sau cùng thắng, nên chữ thường bị hiện bằng SemiBold, còn `font-semibold` bị giả đậm thêm.
- File nghiêng phải ghi thêm `font-style: italic`, nếu không nó trùng với file thường.
- **Không** đặt mỗi file một tên riêng (`"Gilroy Medium"`...). Làm vậy thì class `font-medium` không còn đổi được file.

### Khi thiếu kiểu
Gọi độ đậm hoặc kiểu nghiêng không có file (ví dụ `font-bold` với Gilroy), trình duyệt lấy file gần nhất rồi **tự làm đậm hoặc tự làm nghiêng** (giả đậm, giả nghiêng). Chữ nhìn xấu.

Mỗi font có bộ độ đậm riêng: Gilroy có 400, 500, 600; Poppins có 400, 500, 700. `font-semibold` đẹp với Gilroy nhưng sẽ giả đậm với Poppins nếu không nạp Poppins 600.

## 8. Bảng tra nhanh

| Viết | Gilroy | Poppins (với `font-poppins`) |
|---|---|---|
| (không có class) / `font-normal` | Regular 400 | 400 |
| `font-medium` | Medium 500 | 500 |
| `font-semibold` | SemiBold 600 | Giả đậm (chưa nạp 600) |
| `font-bold` | Giả đậm (chưa có 700) | 700 |
| `italic` | Giả nghiêng (chưa có file nghiêng) | 400 nghiêng |

## 9. Lưu ý quan trọng

- **Bản quyền:** Gilroy là font **trả phí**, bản miễn phí thường chỉ có Light và ExtraBold. Cần license cho phép dùng trên web. Repo đang **public**, nên commit file Gilroy là phát tán công khai: hãy kiểm tra license hoặc chuyển repo sang private. Poppins miễn phí (giấy phép OFL).
- **Tiếng Việt:** chọn bản font có hỗ trợ tiếng Việt ("Vietnamese" hoặc "Latin Extended"). Nếu thiếu, các chữ có dấu (ắ, ộ, ữ) sẽ hiện bằng font dự phòng, nhìn lệch. Thử gõ một câu có dấu để kiểm tra.
- **Định dạng:** nên dùng `.woff2` (nhẹ nhất). Có `.ttf` hoặc `.otf` thì chuyển sang `.woff2`.
- **Chỉ nạp kiểu cần dùng:** Poppins có 18 kiểu. Trình duyệt chỉ tải file khi trang thực sự dùng kiểu đó, nhưng nạp nhiều làm CSS dài và dễ nhầm.
- **Độ đậm 700 hiện có:** `Header` và `ProductCard` trong `@repo/ui` đang dùng `fontWeight: 700`. Với Gilroy (chưa có 700) hai tiêu đề này sẽ bị giả đậm. Cần quyết định: tải thêm Gilroy-Bold, hoặc đổi hai tiêu đề sang 600.

## 10. Cách kiểm tra

1. Chạy `pnpm dev`, mở trang.
2. F12, chọn một đoạn chữ. Trong tab **Computed**, kéo xuống mục **Rendered Fonts**: phải ghi `Gilroy` (hoặc `Poppins` với chỗ dùng `font-poppins`).
3. Tab **Network**, lọc **Font**: thấy các file `.woff2` được tải, và chỉ những kiểu trang thực sự dùng.

## 11. Chưa kiểm chứng trong dự án này

- Khi Tailwind gộp `fonts.css` vào `globals.css`, đường dẫn `url("../fonts/...")` phải được tính lại theo vị trí mới. Tailwind v4 có làm việc này, nhưng chưa thử ở đây. **Cách dự phòng:** import file font CSS trong JS (`import "@repo/ui/fonts.css"` trong `layout.tsx`) để Next.js tự xử lý đường dẫn; khi đó chuyển khối `@theme` về `globals.css`.
- Chưa thử việc nạp Fontsource qua `@import` lồng bên trong `fonts.css`.
- Chưa thử class gộp `@utility` (mục 6) trong dự án này, kể cả khi dùng với tiền tố `hover:` và `md:`.
