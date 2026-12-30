# Hướng dẫn: Monorepo Turborepo + pnpm + Vitest + Playwright

Tài liệu ghi lại các bước đã làm để dựng dự án này, theo đúng thứ tự.

## Kết quả cuối cùng

```
Project_monorepo/
├─ package.json            scripts gốc (dev, build, test, test:e2e, typecheck, lint)
├─ pnpm-workspace.yaml     khai báo apps/* và packages/*
├─ turbo.json              định nghĩa task và cache của Turborepo
├─ .gitignore
├─ .github/workflows/ci.yml
├─ apps/
│  ├─ sale-cloth-web/      Next.js, cổng 3000, bán quần áo
│  │  └─ components/       component riêng + stories (promo-banner)
│  ├─ sale-beauty-web/     Next.js, cổng 3001, bán mỹ phẩm
│  │  └─ components/       component riêng + stories (voucher-banner)
│  └─ storybook/           MỘT Storybook cho cả monorepo, cổng 6006
└─ packages/
   ├─ ui/                  component dùng chung (Button, Header, ProductCard) + stories
   └─ config-typescript/   tsconfig dùng chung
```

Hai app cùng import component từ `@repo/ui`. Sửa component một lần thì cả hai app đổi theo.

## Yêu cầu

- Node.js từ 22.22 trở lên (dự án đang dùng v26). Node cũ hơn sẽ làm Vitest 5 và Vite 8 lỗi.
- pnpm: `npm i -g pnpm`

## Bước 1: Khởi tạo workspace gốc

```powershell
pnpm init
```

Tạo `pnpm-workspace.yaml` **trước** khi cài gói vào gốc (nếu không, lệnh `pnpm add -w` báo `ERR_PNPM_NOT_IN_WORKSPACE`):

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

Cài Turborepo và TypeScript vào gốc:

```powershell
pnpm add -D -w turbo typescript
```

Thêm vào `scripts` của `package.json` gốc:

```json
"dev": "turbo dev",
"build": "turbo build",
"test": "turbo test",
"test:e2e": "turbo test:e2e",
"typecheck": "turbo typecheck",
"lint": "turbo lint"
```

## Bước 2: Cấu hình Turborepo (`turbo.json`)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": [".next/**", "!.next/cache/**", "dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "test": { "dependsOn": ["^build"] },
    "test:e2e": { "dependsOn": ["build"], "cache": false },
    "typecheck": { "dependsOn": ["^build"] },
    "lint": {}
  }
}
```

- `^build` nghĩa là build các package mà task này phụ thuộc trước.
- `persistent: true` dành cho tiến trình chạy mãi như server dev.
- `turbo.json` do bạn tự viết. Thư mục `.turbo/` thì Turborepo tự sinh ra (cache), đã nằm trong `.gitignore`.

## Bước 3: Package dùng chung `packages/ui` và Vitest

```powershell
mkdir packages/ui/src
cd packages/ui
pnpm init
pnpm add -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react react react-dom typescript @types/react
```

`packages/ui/package.json` cần có:

```json
{
  "name": "@repo/ui",
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "test": "vitest run", "test:watch": "vitest", "typecheck": "tsc --noEmit" }
}
```

`exports` trỏ thẳng vào source `.ts`, nên không cần bước build riêng. Next.js sẽ tự biên dịch nhờ `transpilePackages`.

Các file trong `packages/ui/`:

| File | Nội dung |
|---|---|
| `vitest.config.ts` | plugin react, `environment: "jsdom"`, `setupFiles`, `globals: true` |
| `vitest.setup.ts` | `import "@testing-library/jest-dom/vitest";` |
| `src/button.tsx`, `header.tsx`, `product-card.tsx` | các component |
| `src/index.ts` | `export *` từ các component |
| `src/*.test.tsx` | test cho từng component |

`vitest.config.ts` và `vitest.setup.ts` nằm cùng cấp với `package.json` của `packages/ui`, không nằm ở gốc.

Chạy thử: `pnpm test` trong `packages/ui`.

## Bước 4: Sửa lỗi Node quá cũ

Vitest không chạy được với Node 22.11 (lỗi `Cannot find module '@rolldown/binding-wasm32-wasi'`). Cách xử lý:

```powershell
winget install OpenJS.NodeJS.LTS
# mở lại terminal, kiểm tra: node -v
Remove-Item -Recurse -Force node_modules, packages\ui\node_modules
pnpm install
```

## Bước 5: Tạo ứng dụng Next.js trong `apps/`

```powershell
mkdir apps
pnpm dlx create-next-app@latest apps/web --ts --app --eslint --use-pnpm --no-tailwind --no-src-dir --import-alias "@/*" --yes
```

create-next-app sinh ra vài file thừa. Hãy xóa trong thư mục app: `.git`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`. Chuyển phần `allowBuilds` (nếu có) sang `pnpm-workspace.yaml` ở gốc.

Nối app với package dùng chung:

```powershell
cd apps/web
pnpm add @repo/ui@workspace:*
```

Trong `next.config.ts` thêm `transpilePackages: ["@repo/ui"]`.

## Bước 6: Playwright (E2E)

```powershell
cd apps/web
pnpm add -D @playwright/test
pnpm exec playwright install chromium
```

`playwright.config.ts`:

```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  webServer: {
    command: "pnpm build && pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
  use: { baseURL: "http://localhost:3000" },
});
```

Test nằm ở `e2e/*.spec.ts`. Thêm `"test:e2e": "playwright test"` vào `scripts` của app.

Các lệnh Playwright thường dùng (trong thư mục app):

```powershell
pnpm test:e2e                        # chạy tất cả
pnpm exec playwright test --headed   # hiện trình duyệt
pnpm exec playwright test --ui       # giao diện UI
pnpm exec playwright test --debug    # gỡ lỗi từng bước
pnpm exec playwright show-report     # xem báo cáo HTML
pnpm exec playwright codegen http://localhost:3000   # ghi thao tác thành code
```

## Bước 7: Tách cấu hình TypeScript dùng chung

Tạo `packages/config-typescript` với `package.json` (`name: @repo/typescript-config`), `base.json` và `react.json`.

Trong `apps/*` và `packages/ui`:

```powershell
pnpm add -D @repo/typescript-config@workspace:*
```

Rồi trong `tsconfig.json` của từng nơi:

```json
{ "extends": "@repo/typescript-config/base.json" }
```

(`packages/ui` dùng `react.json`.) Thêm script `"typecheck": "tsc --noEmit"` vào từng package.

## Bước 8: GitHub Actions

`.github/workflows/ci.yml` chạy khi push lên `main` và khi mở pull request. Các bước: cài đặt, typecheck, Vitest, cài Chromium, Playwright. Cần có repo trên GitHub và nhánh `main` thì workflow mới chạy.

## Bước 9: Tạo hai app `sale-cloth-web` và `sale-beauty-web`

1. Dừng mọi `next dev` đang chạy, vì Windows không cho đổi tên thư mục đang bị giữ.
2. Đổi tên và nhân bản:
   ```powershell
   Rename-Item apps\web sale-cloth-web
   # xóa node_modules, .next, .turbo, test-results trong thư mục đó
   Copy-Item -Recurse apps\sale-cloth-web apps\sale-beauty-web
   ```
3. Trong mỗi app, sửa `package.json`:
   - đặt `name` đúng tên thư mục
   - `dev`: `next dev -p 3000` (cloth) hoặc `-p 3001` (beauty)
   - `start`: `next start -p 3000` hoặc `-p 3001`
4. Sửa cổng trong `playwright.config.ts` của app thứ hai thành 3001.
5. Mỗi app có `app/page.tsx` riêng. Chúng cùng import `Header` và `ProductCard` từ `@repo/ui`, nhưng truyền dữ liệu và màu khác nhau.
6. Viết `e2e/home.spec.ts` riêng cho từng app.
7. Chạy `pnpm install` ở gốc để pnpm nối lại các liên kết.

## Bước 10: Mỗi app một domain riêng

Ban đầu hai app chạy chung một domain: `sale-cloth-web` rewrite `/beauty/*` sang `sale-beauty-web` (multi-zone, cần `basePath: "/beauty"` và biến `BEAUTY_URL`). Sau đó chuyển sang **mỗi app một domain riêng**, nên bỏ cấu hình đó:

1. `apps/sale-beauty-web/next.config.ts`: bỏ `basePath`.
2. `apps/sale-cloth-web/next.config.ts`: bỏ `rewrites()` và `BEAUTY_URL`.
3. Xóa `apps/sale-cloth-web/e2e/rewrite.spec.ts` và `apps/sale-cloth-web/turbo.json`.
4. `apps/sale-cloth-web/playwright.config.ts`: chỉ còn một `webServer` (cổng 3000).
5. `apps/sale-beauty-web`: `playwright.config.ts` dùng `http://localhost:3001`, test dùng `page.goto("/")`.
6. Script gốc: `"test:e2e": "turbo test:e2e"`.

Khi deploy, mỗi app là một dịch vụ riêng, có domain riêng và không cần biến môi trường nào. Xem `docs/KIEN-TRUC.md`.

## Bước 11: Một Storybook cho cả monorepo

Ban đầu mỗi nơi có Storybook riêng (`packages/ui` cổng 6006, hai app cổng 6007 và 6008), gộp lại bằng Storybook Composition (`refs`). Cách đó phải chạy ba server, khởi động chậm, và `refs` phải trỏ tới địa chỉ của hai Storybook con. Sau đó chuyển sang **một Storybook duy nhất** ở `apps/storybook`.

```
apps/storybook/
├─ .storybook/
│  ├─ main.ts          gom story từ 3 thư mục, mỗi thư mục một nhóm
│  ├─ preview.tsx      addon a11y, docs; nạp styles.css
│  └─ styles.css       Tailwind + @source cho cả 3 thư mục
├─ postcss.config.mjs
├─ vitest.config.ts    chạy mọi story như test (Chromium)
├─ vitest.shims.d.ts
└─ package.json        name: @repo/storybook
```

Story **vẫn nằm cạnh component** (`packages/ui/src/*.stories.tsx`, `apps/*/components/*.stories.tsx`). Chỉ có cấu hình Storybook là gom về một chỗ.

### 11.1 Gom story theo nhóm (`.storybook/main.ts`)

```ts
stories: [
  { directory: "../../../packages/ui/src", files: "**/*.stories.@(ts|tsx)", titlePrefix: "UI" },
  { directory: "../../sale-cloth-web/components", files: "**/*.stories.@(ts|tsx)", titlePrefix: "Sale Cloth" },
  { directory: "../../sale-beauty-web/components", files: "**/*.stories.@(ts|tsx)", titlePrefix: "Sale Beauty" },
],
framework: "@storybook/nextjs-vite",
```

- Đường dẫn tính từ thư mục `.storybook`.
- `titlePrefix` đặt tên nhóm trên thanh bên. Thanh bên có: **UI** (Button, Header, ProductCard), **Sale Cloth** (PromoBanner), **Sale Beauty** (VoucherBanner).
- Mỗi file story có `title` ngắn (ví dụ `title: "Button"`). Tiền tố được nối vào thành `UI/Button`. Nếu bỏ `title`, Storybook lấy tên file (`button`, `product-card`) và không viết hoa.
- Dùng framework `nextjs-vite` để chạy được cả component thuần React lẫn component dùng tính năng của Next (`next/image`, `next/link`).

### 11.2 CSS (`.storybook/styles.css`)

```css
@import "tailwindcss";
@source "../../../packages/ui/src";
@source "../../sale-cloth-web/components";
@source "../../sale-beauty-web/components";
```

Kèm phần nền giống `app/globals.css` (`--background`, `--foreground`, `font-family` của `body`). Khi thêm font hoặc token chung (xem `docs/FONT.md`, `docs/TOKENS.md`), import thêm vào file này.

### 11.3 Gói và script

- `apps/storybook` có toàn bộ gói Storybook, addon, Vitest, Playwright, Tailwind, cùng `next`, `react` và `react-dom` (framework `nextjs-vite` cần chúng).
- `packages/ui` chỉ giữ `storybook` và `@storybook/react` để có kiểu (`Meta`, `StoryObj`) cho file story. Story của `packages/ui` import kiểu từ `@storybook/react`, không gắn với Next.
- Hai app chỉ giữ `storybook` và `@storybook/nextjs-vite` cho kiểu. `sale-cloth-web` giữ thêm `eslint-plugin-storybook` vì `eslint.config.mjs` dùng nó.
- Đã xóa: `.storybook/` ở ba nơi cũ, `vitest.config.ts` và `vitest.shims.d.ts` của hai app, các script `storybook` và `build-storybook` cũ, `postcss.config.mjs` và Tailwind trong `packages/ui`. `packages/ui/vitest.config.ts` chỉ còn test đơn vị (jsdom).

### 11.4 Chạy và kiểm tra

```powershell
pnpm storybook                         # ở gốc: mở http://localhost:6006
pnpm build-storybook                   # ra apps/storybook/storybook-static
cd apps\storybook
npx storybook tools test run           # chạy 16 story như test, kèm kiểm tra trợ năng
```

Kết quả: 16 story qua, không có lỗi trợ năng. Story `CssCheck` và hai story kiểm tra tiêu đề qua, nên CSS và Tailwind được nạp đúng.

Muốn đổi giao diện theo từng app (màu, token riêng), có thể thêm một nút trên thanh công cụ của Storybook để đặt `data-app="cloth"` hoặc `data-app="beauty"` lên trang. Hiện chưa làm vì hai app dùng chung CSS.

## Bước 12: Tailwind CSS v4

Cài vào cả hai app (lúc đầu cài cả vào `packages/ui` cho Storybook riêng của nó; sau Bước 11, Tailwind cho Storybook nằm ở `apps/storybook`):

```powershell
cd apps\sale-cloth-web      # lặp lại cho apps\sale-beauty-web và packages\ui
pnpm add -D tailwindcss @tailwindcss/postcss postcss
```

1. Tạo `postcss.config.mjs` trong từng nơi:
   ```js
   const config = { plugins: { "@tailwindcss/postcss": {} } };
   export default config;
   ```
2. Đầu `app/globals.css` của mỗi app:
   ```css
   @import "tailwindcss";
   @source "../../../packages/ui/src";
   ```
   Dòng `@source` bắt buộc: Tailwind không tự quét package nằm trong `node_modules`, nên nếu thiếu thì class dùng trong `@repo/ui` sẽ không được sinh ra.
3. Storybook: `apps/storybook/.storybook/styles.css` nạp Tailwind và `@source` cả ba thư mục có story (xem Bước 11.2).
4. **Lớp reset (preflight) làm đổi giao diện:** Tailwind đưa `h1`, `h2` về cỡ chữ và độ đậm của thân trang. Vì vậy `Header` và `ProductCard` ghi rõ `fontSize` và `fontWeight` trong style, kèm hai story kiểm tra (`TitleKeepsHeadingStyle`, `NameKeepsHeadingStyle`).
5. Dùng thử: `<main className="flex flex-wrap gap-4 p-6">` trong `app/page.tsx` của hai app (giao diện giống bản style inline cũ).
6. Test story: chạy ở `apps/storybook` (`npx storybook tools test run` hoặc `pnpm test:stories`). `packages/ui` chỉ còn test đơn vị (`pnpm test`).

Kiểm tra đã qua: `pnpm typecheck`, `pnpm build` (CSS thật có `.flex-wrap`, `.gap-4`, `.p-6`), file thử trong `packages/ui` cho ra class (đã xóa sau khi thử), test story của cả ba Storybook, và `pnpm test:e2e`.

## Cách chạy

| Lệnh (ở gốc) | Việc làm |
|---|---|
| `pnpm dev` | chạy cả hai app (3000 và 3001) |
| `pnpm turbo run dev --filter=sale-beauty-web` | chỉ chạy một app |
| `pnpm test` | Vitest trong `@repo/ui` |
| `pnpm test:e2e` | build rồi chạy Playwright cho cả hai app |
| `pnpm typecheck` | kiểm tra kiểu cho mọi package |
| `pnpm build` | build các app; lần sau nhanh hơn nhờ cache |
| `pnpm storybook` | chạy Storybook chung ở `http://localhost:6006` |
| `pnpm build-storybook` | build Storybook chung ra `apps/storybook/storybook-static` |
| `pnpm test:stories` | chạy mọi test story (trong `apps/storybook`) |
| `npx storybook tools test run` | chạy mọi test story, kèm kiểm tra trợ năng (trong `apps/storybook`) |

## Lỗi đã gặp và cách xử lý

| Lỗi | Nguyên nhân | Cách sửa |
|---|---|---|
| `ERR_PNPM_NOT_IN_WORKSPACE` | chưa có `pnpm-workspace.yaml` | tạo file đó trước khi `pnpm add -w` |
| `vitest is not recognized` | devDependencies chưa được ghi vào package | chạy lại `pnpm add -D ...` trong `packages/ui` |
| `Cannot find module '@rolldown/binding-wasm32-wasi'` | Node 22.11 quá cũ | nâng Node (Bước 4) |
| `The application path is not writable` | thư mục `apps` chưa tồn tại | `mkdir apps` trước |
| `mv: Device or resource busy` | `next dev` đang giữ thư mục | dừng server dev rồi đổi tên |
| Editor báo đỏ `--jsx is not set` | TS server chưa nạp tsconfig mới | `Ctrl+Shift+P` → TypeScript: Restart TS Server |
| `storybook init` sập (`memory allocation of ... bytes failed`), hoặc `pnpm install` báo `os error 1450` | máy thiếu bộ nhớ hoặc tài nguyên hệ thống | chạy lại `pnpm install`; đóng bớt chương trình |
| Story báo trùng tên với `Button` mẫu | `init` sinh file mẫu cùng tên component thật | xóa thư mục `src/stories` mẫu |
| Cảnh báo schema `turbo.json` untrusted | VS Code chưa tin địa chỉ schema | bỏ qua, không ảnh hưởng |

## Gợi ý bước tiếp theo

- Tách ESLint dùng chung (`packages/config-eslint`).
- Chạy `git init`, commit, đẩy lên GitHub để CI chạy.
- Các mục còn lại của giai đoạn 8: Zustand hoặc TanStack Query, next-intl, Parallel/Intercepting Routes, bảo mật (CSRF, XSS, rate limiting).
