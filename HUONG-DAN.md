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
│  │  ├─ components/       component riêng + stories (promo-banner)
│  │  └─ .storybook/       Storybook riêng, cổng 6007
│  └─ sale-beauty-web/     Next.js, cổng 3001 (basePath /beauty), bán mỹ phẩm
│     ├─ components/       component riêng + stories (voucher-banner)
│     └─ .storybook/       Storybook riêng, cổng 6008
└─ packages/
   ├─ ui/                  component dùng chung (Button, Header, ProductCard)
   │  └─ .storybook/       Storybook dùng chung, cổng 6006, gộp cả hai app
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

## Bước 10: Rewrite (hai app chạy chung một domain)

Mục tiêu: truy cập `localhost:3000/beauty` hiển thị `sale-beauty-web`, URL trên thanh địa chỉ giữ nguyên (mô hình multi-zone).

```
Trình duyệt → localhost:3000/beauty
                 └─ sale-cloth-web rewrite ─→ localhost:3001/beauty (sale-beauty-web)
```

1. `apps/sale-beauty-web/next.config.ts`: thêm `basePath: "/beauty"`. File tĩnh của app này nằm dưới `/beauty/_next/...` nên không trùng `/_next` của app chính.
2. `apps/sale-cloth-web/next.config.ts`: thêm `rewrites()`:
   ```ts
   const BEAUTY_URL = process.env.BEAUTY_URL ?? "http://localhost:3001";
   async rewrites() {
     return [
       { source: "/beauty", destination: `${BEAUTY_URL}/beauty` },
       { source: "/beauty/:path+", destination: `${BEAUTY_URL}/beauty/:path+` },
     ];
   },
   ```
3. Sửa test của `sale-beauty-web`: `url` của `webServer` thành `http://localhost:3001/beauty` và `page.goto("/beauty")`.
4. `sale-cloth-web/playwright.config.ts`: `webServer` thành mảng, khởi động thêm `pnpm --filter sale-beauty-web start` (url `http://localhost:3001/beauty`).
5. `apps/sale-cloth-web/turbo.json` (mới): bắt buộc build `sale-beauty-web` trước khi chạy E2E.
   ```json
   {
     "extends": ["//"],
     "tasks": { "test:e2e": { "dependsOn": ["build", "sale-beauty-web#build"], "cache": false } }
   }
   ```
6. Test mới `sale-cloth-web/e2e/rewrite.spec.ts`: vào `/beauty`, kiểm tra URL giữ nguyên và thấy tiêu đề Sale Beauty.
7. Script gốc: `"test:e2e": "turbo test:e2e --concurrency=1"`. Hai bộ test cùng dùng cổng 3001 nên không được chạy song song.

Khi deploy, đặt biến môi trường `BEAUTY_URL` (ví dụ `https://sale-beauty-web.vercel.app`, không có `/beauty`) cho project `sale-cloth-web`. Biến này được đọc lúc build, nên đổi giá trị thì phải deploy lại.

## Bước 11: Storybook

Có hai loại Storybook, gộp lại bằng Storybook Composition:

| Storybook | Vị trí | Cổng | Chứa |
|---|---|---|---|
| Dùng chung | `packages/ui` | 6006 | Button, Header, ProductCard |
| Riêng của cloth | `apps/sale-cloth-web` | 6007 | PromoBanner |
| Riêng của beauty | `apps/sale-beauty-web` | 6008 | VoucherBanner |

### 11.1 Storybook dùng chung (`packages/ui`)

```powershell
cd packages\ui
pnpm dlx storybook@latest init --type react --builder vite --package-manager pnpm --yes --no-dev
```

Lệnh `init` tự sinh nhiều thứ không cần. Tôi đã dọn như sau:
- Xóa thư mục `src/stories` mẫu (có `Button.tsx`, `Header.tsx` trùng tên component thật).
- Trong `package.json` bỏ `@chromatic-com/storybook`, `@storybook/addon-vitest`, `@vitest/browser-playwright`, `@vitest/coverage-v8`, `playwright`.
- `.storybook/main.ts`:
  ```ts
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: "@storybook/react-vite",
  ```
- Viết story ngay cạnh component: `button.stories.tsx`, `header.stories.tsx`, `product-card.stories.tsx` (dạng `Meta` và `StoryObj`, có `tags: ["autodocs"]`).

Thêm task vào `turbo.json`:
```json
"storybook": { "cache": false, "persistent": true },
"build-storybook": { "outputs": ["storybook-static/**"] }
```
Thêm script gốc `"storybook": "turbo storybook"` và `"build-storybook": "turbo build-storybook"`. Thêm `storybook-static` vào `.gitignore`.

### 11.2 Storybook riêng cho từng app

Lặp lại cho mỗi app (ví dụ `sale-cloth-web`):

1. Cài đặt (framework dành cho Next.js là `@storybook/nextjs-vite`, Storybook tự nhận ra):
   ```powershell
   cd apps\sale-cloth-web
   pnpm dlx storybook@latest init --yes --no-dev
   ```
   Với app thứ hai, tôi sao chép `.storybook/`, `vitest.config.ts`, `vitest.shims.d.ts` và các devDependencies Storybook từ app thứ nhất, rồi chạy `pnpm install`.
2. Đặt cổng riêng trong `package.json`: `"storybook": "storybook dev -p 6007"` (beauty dùng 6008).
3. `.storybook/main.ts`: đổi `stories` thành `["../components/**/*.stories.@(ts|tsx)"]`, bật `@storybook/addon-vitest`, bỏ `@chromatic-com/storybook` (và xóa gói khỏi `package.json`).
4. `.storybook/preview.tsx`: thêm `import '../app/globals.css'` để story dùng đúng CSS thật của app.
5. Tạo component riêng của app trong `components/` và story đi kèm:
   - cloth: `promo-banner.tsx`, nền `#fde68a`
   - beauty: `voucher-banner.tsx`, nền `#fbcfe8`
6. Mỗi app có đúng **một story `CssCheck`**. Nó kiểm tra `getComputedStyle(...).backgroundColor` bằng đúng màu viết trong component. Nó chứng minh CSS thật đã được nạp, vì `toBeVisible` vẫn qua kể cả khi component mất style.
7. Chạy test story:
   ```powershell
   pnpm exec vitest --project storybook run
   ```
   Kết quả: mỗi app 3 test qua.

### 11.3 Gộp bằng Composition

`packages/ui/.storybook/main.ts` thêm:
```ts
refs: {
  cloth:  { title: "Sale Cloth",  url: "http://localhost:6007" },
  beauty: { title: "Sale Beauty", url: "http://localhost:6008" },
},
```
Chạy `pnpm storybook` ở gốc để Turborepo bật cả ba, rồi mở `http://localhost:6006`: thanh bên có ba nhóm. Khi deploy Storybook, đổi `url` sang địa chỉ thật, vì `localhost` chỉ dùng lúc phát triển. `refs` chỉ hiện khi Storybook con đang chạy hoặc đã deploy.

## Cách chạy

| Lệnh (ở gốc) | Việc làm |
|---|---|
| `pnpm dev` | chạy cả hai app (3000 và 3001) |
| `pnpm turbo run dev --filter=sale-beauty-web` | chỉ chạy một app |
| `pnpm test` | Vitest trong `@repo/ui` |
| `pnpm test:e2e` | build rồi chạy Playwright cho cả hai app |
| `pnpm typecheck` | kiểm tra kiểu cho mọi package |
| `pnpm build` | build các app; lần sau nhanh hơn nhờ cache |
| `pnpm storybook` | chạy ba Storybook (6006, 6007, 6008) |
| `pnpm build-storybook` | build cả ba Storybook |
| `pnpm exec vitest --project storybook run` | chạy test story (trong thư mục app) |

## Lỗi đã gặp và cách xử lý

| Lỗi | Nguyên nhân | Cách sửa |
|---|---|---|
| `ERR_PNPM_NOT_IN_WORKSPACE` | chưa có `pnpm-workspace.yaml` | tạo file đó trước khi `pnpm add -w` |
| `vitest is not recognized` | devDependencies chưa được ghi vào package | chạy lại `pnpm add -D ...` trong `packages/ui` |
| `Cannot find module '@rolldown/binding-wasm32-wasi'` | Node 22.11 quá cũ | nâng Node (Bước 4) |
| `The application path is not writable` | thư mục `apps` chưa tồn tại | `mkdir apps` trước |
| `mv: Device or resource busy` | `next dev` đang giữ thư mục | dừng server dev rồi đổi tên |
| Editor báo đỏ `--jsx is not set` | TS server chưa nạp tsconfig mới | `Ctrl+Shift+P` → TypeScript: Restart TS Server |
| `storybook init` sập (`memory allocation of ... bytes failed`) | pnpm cài gói bị thiếu bộ nhớ | chạy lại `pnpm install` ngay sau đó |
| Story báo trùng tên với `Button` mẫu | `init` sinh file mẫu cùng tên component thật | xóa thư mục `src/stories` mẫu |
| Hai bộ E2E cùng dùng cổng 3001 bị lỗi | chạy song song | script gốc dùng `--concurrency=1` |
| Cảnh báo schema `turbo.json` untrusted | VS Code chưa tin địa chỉ schema | bỏ qua, không ảnh hưởng |

## Gợi ý bước tiếp theo

- Tách ESLint dùng chung (`packages/config-eslint`).
- Chạy `git init`, commit, đẩy lên GitHub để CI chạy.
- Các mục còn lại của giai đoạn 8: Zustand hoặc TanStack Query, next-intl, Parallel/Intercepting Routes, bảo mật (CSRF, XSS, rate limiting).
