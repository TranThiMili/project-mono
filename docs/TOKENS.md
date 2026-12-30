# Design token với Style Dictionary + Tailwind v4

> **Trạng thái:** đây là kế hoạch, **chưa thực hiện** trong code. Chưa có `packages/tokens`, chưa có file token, chưa cài Style Dictionary. Đoạn code dưới đây chưa được chạy thử trong dự án này (xem mục 10).

## 1. Ý tưởng

Style Dictionary đọc file token rồi sinh ra file CSS dạng `@theme { ... }` của Tailwind v4. Hai app và Storybook chỉ cần import file sinh ra đó.

```
token JSON (từ designer / Figma)
      │  Style Dictionary build
      ▼
packages/tokens/dist/theme.css   ← @theme { --color-brand-500: ...; }
      │  @import
      ▼
globals.css của 2 app + Storybook  →  class bg-brand-500, rounded-card...
```

## 2. Cấu trúc package

Token dùng chung cho mọi app, nên đặt trong package riêng `@repo/tokens`:

```
packages/tokens/
├─ tokens/
│  ├─ color.json
│  ├─ typography.json
│  └─ radius.json
├─ build.mjs           script chạy Style Dictionary
├─ package.json
└─ dist/               file sinh ra (không commit)
   └─ theme.css
```

## 3. Đặt tên token theo quy tắc của Tailwind

Đây là điểm **quan trọng nhất**. Tailwind chỉ sinh class khi biến có đúng tiền tố (nhóm):

| Đường dẫn token | Biến CSS sinh ra | Class dùng được |
|---|---|---|
| `color.brand.500` | `--color-brand-500` | `bg-brand-500`, `text-brand-500` |
| `color.fg.primary` | `--color-fg-primary` | `text-fg-primary` (màu chữ) |
| `font.sans` | `--font-sans` | font mặc định của cả trang |
| `font.poppins` | `--font-poppins` | `font-poppins` |
| `font-weight.medium` | `--font-weight-medium` | `font-medium` |
| `radius.card` | `--radius-card` | `rounded-card` |
| `text.title` | `--text-title` | `text-title` (**cỡ chữ**, không phải màu) |
| `tracking.brand` | `--tracking-brand` | `tracking-brand` |
| `spacing` | `--spacing` | `p-4`, `gap-6`... (đơn vị cơ bản) |

Ví dụ `tokens/color.json` (định dạng chuẩn DTCG, có `$type` và `$value`):

```json
{
  "color": {
    "brand": {
      "500": { "$type": "color", "$value": "#1e3a8a" },
      "600": { "$type": "color", "$value": "#1e40af" }
    },
    "beauty": {
      "500": { "$type": "color", "$value": "#9d174d" }
    },
    "fg": {
      "primary": { "$type": "color", "$value": "#111111" }
    }
  },
  "radius": {
    "card": { "$type": "dimension", "$value": "0.5rem" }
  }
}
```

## 4. Cài đặt

```powershell
cd packages\tokens
pnpm init
pnpm add -D style-dictionary
```

## 5. Script build: `packages/tokens/build.mjs`

Mặc định Style Dictionary sinh ra `:root { --... }`. **Tailwind không tạo class từ `:root`**, nên phải tự tạo định dạng bọc trong `@theme`. Cuối script có phần kiểm tra token trùng tên (xem mục 8).

```js
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import StyleDictionary from "style-dictionary";

// Định dạng riêng: bọc biến trong @theme để Tailwind v4 sinh class
StyleDictionary.registerFormat({
  name: "css/tailwind-theme",
  format: ({ dictionary }) => {
    const lines = dictionary.allTokens.map(
      (token) => `  --${token.name}: ${token.$value ?? token.value};`
    );
    return `/* File tự sinh, không sửa tay. Sửa trong tokens/*.json */\n@theme {\n${lines.join("\n")}\n}\n`;
  },
});

const sd = new StyleDictionary({
  source: ["tokens/**/*.json"],
  platforms: {
    css: {
      transformGroup: "css", // đổi tên sang kebab: color.brand.500 → color-brand-500
      buildPath: "dist/",
      files: [{ destination: "theme.css", format: "css/tailwind-theme" }],
    },
  },
});

await sd.buildAllPlatforms();

// --- Kiểm tra token trùng giá trị mặc định của Tailwind ---
// Những biến cố ý đè giá trị mặc định
const ALLOWED = new Set(["font-sans", "spacing"]);

const twTheme = readFileSync(fileURLToPath(import.meta.resolve("tailwindcss/theme.css")), "utf8");
const twVars = new Set([...twTheme.matchAll(/--([\w-]+)\s*:/g)].map((m) => m[1]));

const generated = readFileSync("dist/theme.css", "utf8");
const clashes = [...generated.matchAll(/--([\w-]+)\s*:/g)]
  .map((m) => m[1])
  .filter((name) => twVars.has(name) && !ALLOWED.has(name));

if (clashes.length) {
  console.warn("⚠ Token trùng giá trị mặc định của Tailwind:", clashes.join(", "));
  // Muốn chặn hẳn (CI báo đỏ): thay dòng trên bằng process.exit(1)
}
```

`tailwindcss` phải được cài trong `packages/tokens` (devDependency) thì `import.meta.resolve("tailwindcss/theme.css")` mới tìm thấy.

## 6. Khai báo package và nối vào Turborepo

`packages/tokens/package.json`:

```json
{
  "name": "@repo/tokens",
  "private": true,
  "type": "module",
  "exports": { "./theme.css": "./dist/theme.css" },
  "scripts": { "build": "node build.mjs" },
  "devDependencies": { "style-dictionary": "...", "tailwindcss": "..." }
}
```

Thư mục gốc đã bỏ qua `dist` trong `.gitignore`.

`build`, `test` và `typecheck` đã có `dependsOn: ["^build"]`, nên token tự được build trước. **`dev` và `storybook` chưa có**: nếu không thêm, lần chạy đầu sẽ báo thiếu `theme.css`. Sửa `turbo.json`:

```json
"build":     { "dependsOn": ["^build"], "outputs": [".next/**", "!.next/cache/**", "dist/**"] },
"dev":       { "dependsOn": ["^build"], "cache": false, "persistent": true },
"storybook": { "dependsOn": ["^build"], "cache": false, "persistent": true }
```

`outputs` đã có `dist/**`, nên Turborepo cache được kết quả build token.

## 7. Dùng token trong app và Storybook

**1. Thêm phụ thuộc** cho hai app và `apps/storybook`:

```powershell
pnpm add @repo/tokens@workspace:* --filter sale-cloth-web --filter sale-beauty-web --filter @repo/storybook
```

**2. Import** trong `app/globals.css` của mỗi app, ngay sau Tailwind:

```css
@import "tailwindcss";
@import "@repo/tokens/theme.css";
```

**3. Storybook:** thêm `@import "@repo/tokens/theme.css";` vào `apps/storybook/.storybook/styles.css`, ngay sau `@import "tailwindcss";`.

**4. Dùng class:**

```tsx
<button className="bg-brand-500 hover:bg-brand-600 rounded-card text-white">Mua ngay</button>
<p className="text-fg-primary">Mô tả</p>
```

**Quy trình khi designer đổi token:**
1. Designer xuất file token mới, ghi đè vào `packages/tokens/tokens/`.
2. Chạy `pnpm build` hoặc `pnpm dev`: Turborepo build lại token trước, rồi đến các app.
3. Hai app và Storybook cập nhật theo. Không cần sửa component nào.

## 8. Khi token trùng với Tailwind

### Quy tắc: token của bạn luôn thắng giá trị mặc định
Trong `node_modules/tailwindcss/theme.css`, Tailwind khai báo bằng `@theme default { ... }`. Chữ **`default`** nghĩa là bất kỳ khối `@theme` thường nào cũng đè lên được, bất kể import trước hay sau. Ví dụ token sinh ra `--radius-lg: 12px` thì `rounded-lg` thành 12px thay vì 8px.

### Trường hợp 1: Trùng có chủ đích (ổn)
Cố ý đổi giá trị mặc định: `--font-sans` (Gilroy), `--spacing`, `--radius-lg`... Class giữ nguyên tên, chỉ đổi giá trị. Ghi các biến này vào `ALLOWED` trong `build.mjs`.

### Trường hợp 2: Trùng ngoài ý muốn (nguy hiểm, không báo lỗi)
Designer đặt `color.blue.500` theo màu riêng, đè lên màu xanh mặc định. Ai quen `bg-blue-500` sẽ thấy màu khác.

| Nên | Không nên |
|---|---|
| `color.brand.500` → `bg-brand-500` | `color.blue.500` |
| `color.beauty.500` → `bg-beauty-500` | `color.pink.500` |

Muốn **chỉ dùng màu của mình**, bỏ hẳn bảng màu Tailwind, thêm vào đầu khối `@theme` sinh ra:

```css
@theme {
  --color-*: initial;   /* xóa toàn bộ màu mặc định của Tailwind */
  --color-brand-500: #1e3a8a;
}
```

Sau đó `bg-blue-500` không còn tồn tại. Làm tương tự được cho từng nhóm (`--radius-*: initial;`). **Không nên** dùng `--*: initial;`: nó xóa cả mốc màn hình, khoảng cách và font.

### Trường hợp 3: Trùng nhóm, sai nghĩa (lỗi hay gặp nhất)
Designer hay đặt màu chữ là `text.primary`, nhưng **`--text-*` là nhóm cỡ chữ** của Tailwind:

| Token | Biến sinh ra | Tailwind hiểu thành | Kết quả |
|---|---|---|---|
| `text.primary: #111` | `--text-primary` | cỡ chữ = `#111` | `text-primary` hỏng |
| `font.primary: #111` | `--font-primary` | họ font = `#111` | Hỏng |

**Cách sửa:** mọi màu đặt dưới `color.`, ví dụ `color.fg.primary` → `--color-fg-primary` → `text-fg-primary`. Nếu không đổi được file của designer, viết hàm đổi tên trong `build.mjs` (ví dụ chuyển `text.*` có `$type: color` thành `color.fg.*`).

Phần kiểm tra ở mục 5 **chưa bắt được** trường hợp này. Muốn bắt, thêm điều kiện: token có `$type: "color"` mà tên không bắt đầu bằng `color-` thì báo lỗi.

### Trường hợp phụ: hai file của bạn cùng khai báo một biến
`fonts.css` (trong [FONT.md](FONT.md)) có `--font-sans` và `--font-poppins`. Nếu token cũng sinh ra chúng, cả hai đều là `@theme` thường, nên **file import sau cùng thắng**, và kết quả phụ thuộc thứ tự import.

**Cách sửa:** mỗi biến **một nguồn duy nhất**. Nếu dùng token, chuyển `--font-sans` và `--font-poppins` sang file token, còn `fonts.css` chỉ giữ phần `@font-face`.

### Tóm tắt

| Trường hợp | Xử lý |
|---|---|
| Cố ý đổi mặc định (`--font-sans`, `--radius-lg`) | Giữ nguyên, ghi vào `ALLOWED` |
| Vô tình trùng (`--color-blue-500`) | Đặt tên riêng (`brand`, `beauty`), hoặc `--color-*: initial;` |
| Sai nhóm (`text.primary` là màu) | Mọi màu đặt dưới `color.` |
| Hai file của bạn cùng một biến | Mỗi biến một nguồn |

## 9. Lưu ý khác

| Vấn đề | Cách xử lý |
|---|---|
| Token xuất từ **Tokens Studio** (plugin Figma): có tham chiếu, phép tính, token chữ gộp | Cài thêm `@tokens-studio/sd-transforms` và đăng ký vào Style Dictionary |
| Tên token của designer không khớp tiền tố Tailwind | Thống nhất cấu trúc với designer, hoặc viết hàm đổi tên trong `build.mjs` |
| Token chữ gộp (họ font + độ đậm + cỡ chữ + khoảng cách dòng) | Sinh thành class gộp `@utility`, giống `poppins-semibold` trong [FONT.md](FONT.md) mục 6 |
| Lỡ sửa tay `dist/theme.css` | Lần build sau bị ghi đè. Luôn sửa trong `tokens/*.json` |
| Font (`@font-face`) | Token chỉ chứa **tên** font. Phần nạp file vẫn nằm ở `fonts.css` |

## 10. Chưa kiểm chứng trong dự án này

- `build.mjs` viết theo API Style Dictionary bản 4 trở lên (`new StyleDictionary(...)`, `registerFormat`, `buildAllPlatforms`). Chưa chạy với phiên bản sẽ cài.
- Thuộc tính đúng là `token.$value` hay `token.value` phụ thuộc định dạng file token. Code xử lý cả hai.
- Phần kiểm tra trùng tên chưa chạy thử.
- Thứ tự `@import` giữa `@repo/tokens/theme.css` và `@repo/ui/fonts.css` chưa thử. Nên tránh hai file cùng khai báo một biến (mục 8, trường hợp phụ).
