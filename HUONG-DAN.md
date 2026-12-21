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
│  └─ sale-beauty-web/     Next.js, cổng 3001, bán mỹ phẩm
└─ packages/
   ├─ ui/                  component dùng chung (Button, Header, ProductCard) + Vitest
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

## Cách chạy

| Lệnh (ở gốc) | Việc làm |
|---|---|
| `pnpm dev` | chạy cả hai app (3000 và 3001) |
| `pnpm turbo run dev --filter=sale-beauty-web` | chỉ chạy một app |
| `pnpm test` | Vitest trong `@repo/ui` |
| `pnpm test:e2e` | build rồi chạy Playwright cho cả hai app |
| `pnpm typecheck` | kiểm tra kiểu cho mọi package |
| `pnpm build` | build các app; lần sau nhanh hơn nhờ cache |

## Lỗi đã gặp và cách xử lý

| Lỗi | Nguyên nhân | Cách sửa |
|---|---|---|
| `ERR_PNPM_NOT_IN_WORKSPACE` | chưa có `pnpm-workspace.yaml` | tạo file đó trước khi `pnpm add -w` |
| `vitest is not recognized` | devDependencies chưa được ghi vào package | chạy lại `pnpm add -D ...` trong `packages/ui` |
| `Cannot find module '@rolldown/binding-wasm32-wasi'` | Node 22.11 quá cũ | nâng Node (Bước 4) |
| `The application path is not writable` | thư mục `apps` chưa tồn tại | `mkdir apps` trước |
| `mv: Device or resource busy` | `next dev` đang giữ thư mục | dừng server dev rồi đổi tên |
| Editor báo đỏ `--jsx is not set` | TS server chưa nạp tsconfig mới | `Ctrl+Shift+P` → TypeScript: Restart TS Server |
| Cảnh báo schema `turbo.json` untrusted | VS Code chưa tin địa chỉ schema | bỏ qua, không ảnh hưởng |

## Gợi ý bước tiếp theo

- Tách ESLint dùng chung (`packages/config-eslint`).
- Chạy `git init`, commit, đẩy lên GitHub để CI chạy.
- Các mục còn lại của giai đoạn 8: Zustand hoặc TanStack Query, next-intl, Parallel/Intercepting Routes, bảo mật (CSRF, XSS, rate limiting).
