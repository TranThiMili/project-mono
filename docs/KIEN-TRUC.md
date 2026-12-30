# Kiến trúc dự án (dành cho DevOps)

Repo: `https://github.com/TranThiMili/project-mono` · nhánh chính: `main`

> **Mô hình triển khai: mỗi app một domain riêng, deploy độc lập.**
> Code đã được chỉnh theo mô hình này (không còn `basePath`, rewrite hay `BEAUTY_URL`). Xem mục 10.

## 1. Tóm tắt

Monorepo (Turborepo + pnpm) gồm **2 ứng dụng Next.js độc lập**, mỗi app có domain riêng, dùng chung một thư viện component. Không có database, không có API backend riêng, không có biến bí mật nào ở thời điểm hiện tại.

| Thành phần | Loại | Cổng | Domain (ví dụ) |
|---|---|---|---|
| `sale-cloth-web` | Next.js server (SSR/static) | 3000 | `cloth.example.com` |
| `sale-beauty-web` | Next.js server (SSR/static) | 3001 | `beauty.example.com` |
| `@repo/ui` | Thư viện nội bộ | không | không |
| `@repo/storybook` (`apps/storybook`) | Site tĩnh (tùy chọn), một Storybook cho cả monorepo | 6006 khi phát triển | ví dụ `storybook.example.com` |

Hai app không gọi nhau. Mỗi app là một service riêng, cần pipeline, môi trường và domain riêng.

`@repo/ui` không build riêng. Next.js biên dịch thẳng source của nó (`transpilePackages`).

## 2. Cấu trúc repo và phụ thuộc

```mermaid
flowchart TD
  subgraph repo["Monorepo (pnpm workspace + Turborepo)"]
    subgraph apps["apps/"]
      cloth["sale-cloth-web<br/>Next.js :3000"]
      beauty["sale-beauty-web<br/>Next.js :3001"]
    end
    subgraph packages["packages/"]
      ui["@repo/ui<br/>Button, Header, ProductCard"]
      tsc["@repo/typescript-config"]
    end
  end
  cloth --> ui
  beauty --> ui
  cloth -.devDep.-> tsc
  beauty -.devDep.-> tsc
  ui -.devDep.-> tsc
```

Hệ quả cho CI/CD:
- Sửa `packages/ui` thì **cả hai app phải build và deploy lại**.
- Sửa trong một app thì chỉ app đó cần deploy lại.

## 3. Luồng request khi chạy (runtime)

```mermaid
flowchart LR
  u1["Người dùng"] -->|"cloth.example.com"| e1["CDN / Load balancer<br/>HTTPS"]
  e1 --> cloth["sale-cloth-web :3000"]
  u2["Người dùng"] -->|"beauty.example.com"| e2["CDN / Load balancer<br/>HTTPS"]
  e2 --> beauty["sale-beauty-web :3001"]
```

- Mỗi domain trỏ vào đúng một service. Không có lưu lượng giữa hai app.
- Mỗi app cần chứng chỉ TLS cho domain của nó (hoặc một chứng chỉ wildcard nếu dùng subdomain).
- File tĩnh nằm ở `/_next/static/*` của từng app, có hash trong tên file nên cache lâu được.

## 4. Quy trình CI/CD hiện có và đề xuất

```mermaid
flowchart LR
  dev["git push / pull request"] --> gh["GitHub Actions: ci.yml"]
  gh --> i["pnpm install --frozen-lockfile"]
  i --> t["pnpm typecheck"]
  t --> v["pnpm test (Vitest)"]
  v --> p["playwright install chromium"]
  p --> e["pnpm test:e2e<br/>(build + chạy từng app)"]
  e -->|"main xanh"| dep["Deploy (DevOps thiết lập)"]
  dep --> d1["deploy sale-cloth-web"]
  dep --> d2["deploy sale-beauty-web"]
```

Hiện đã có: CI chạy typecheck, test đơn vị và E2E (xem `.github/workflows/ci.yml`). **Chưa có**: bước deploy, môi trường, Dockerfile, hạ tầng dưới dạng code.

Hai app deploy **độc lập**, không có thứ tự bắt buộc. Gợi ý: chỉ deploy app bị ảnh hưởng bởi thay đổi (dùng `turbo run build --filter=...[origin/main]` hoặc lọc theo đường dẫn), trừ khi `packages/ui` đổi thì deploy cả hai.

## 5. Yêu cầu build và chạy

| Mục | Giá trị |
|---|---|
| Node.js | **≥ 22.22** (dev đang dùng 26.x, CI dùng 24). Node 22.11 trở xuống sẽ lỗi |
| Package manager | pnpm **12.30.1** (khai báo trong `packageManager` của `package.json` gốc) |
| Cài đặt | `pnpm install --frozen-lockfile` (chạy ở **thư mục gốc**) |
| Build một app | `pnpm turbo run build --filter=sale-beauty-web...` (dấu `...` build luôn phụ thuộc) |
| Chạy production | `pnpm --filter sale-cloth-web start` (cổng 3000), `pnpm --filter sale-beauty-web start` (cổng 3001) |
| Build output | `apps/<tên>/.next/` (chưa bật `output: "standalone"`) |
| Cache build | thư mục `.turbo/` và `.next/cache/` (có thể cache giữa các lần CI) |
| Truy cập internet khi build | **Cần**: `next/font/google` tải font Geist lúc build |
| Tài nguyên | chưa đo; dự án nhỏ, hai server Node thông thường |

Nếu dùng Docker, nên nhờ dev bật `output: "standalone"` trong `next.config.ts` để ảnh nhỏ hơn. Hiện chưa bật.

## 6. Biến môi trường

**Hiện không có biến môi trường nào bắt buộc.** Biến `BEAUTY_URL` của mô hình cũ (một domain) đã bị bỏ.

Nếu thêm biến sau này, đặt trong secret store của nền tảng, không commit vào git. Biến có tiền tố `NEXT_PUBLIC_` được đưa vào bản build, nên cần đặt **lúc build**.

## 7. Health check và mạng

| App | URL health check | Mong đợi |
|---|---|---|
| `sale-cloth-web` | `GET /` | HTTP 200 |
| `sale-beauty-web` | `GET /` | HTTP 200 |

Chưa có endpoint `/health` riêng. Nếu cần, nhờ dev thêm.

- Hai app không cần thấy nhau trong mạng. Có thể đặt ở hai nhóm bảo mật khác nhau.
- Mỗi app chỉ cần cho phép lưu lượng vào từ load balancer/CDN của nó, và lưu lượng ra internet khi build.

## 8. Storybook (tùy chọn)

Một Storybook duy nhất ở `apps/storybook`, gom story của `packages/ui` và hai app thành ba nhóm (UI, Sale Cloth, Sale Beauty).

| Lệnh build | Output |
|---|---|
| `pnpm turbo run build-storybook --filter=@repo/storybook` | `apps/storybook/storybook-static/` |

Đây là file tĩnh, host được trên object storage + CDN, hoặc trên Chromatic. Không gọi API, không cần biến môi trường.

Build Storybook cần Chromium nếu chạy cả test story (`pnpm --filter @repo/storybook test:stories`). Chỉ build thì không cần.

## 9. Câu hỏi cần DevOps và dev thống nhất

1. **Nền tảng chạy:** hosting quản lý sẵn cho Next.js (ví dụ AWS Amplify), container (ECS/Fargate), hay serverless (OpenNext/SST)? Mỗi app là một dịch vụ riêng.
2. **Số môi trường:** dev + prod, hay thêm staging? Nhánh nào deploy vào môi trường nào? Domain từng môi trường là gì (ví dụ `dev.cloth.example.com`)?
3. **Domain và DNS:** ai quản lý DNS, dùng Route 53 hay nơi khác, cần chứng chỉ riêng hay wildcard.
4. **Hạ tầng dưới dạng code:** Terraform hay CDK, state lưu ở đâu.
5. **Deploy Storybook:** có cần không, và host ở đâu.
6. **Môi trường preview cho pull request:** có cần không.
7. **Quan sát hệ thống:** log, metrics, cảnh báo (CloudWatch hoặc công cụ khác).
8. **Cách deploy độc lập:** khi sửa `packages/ui`, cách kích hoạt deploy cả hai app.

## 10. Thay đổi code đã thực hiện (chuyển từ một domain sang hai domain)

- `sale-beauty-web/next.config.ts`: bỏ `basePath: "/beauty"`.
- `sale-cloth-web/next.config.ts`: bỏ `rewrites()` và biến `BEAUTY_URL`.
- Xóa `sale-cloth-web/e2e/rewrite.spec.ts` và `sale-cloth-web/turbo.json`.
- `sale-cloth-web/playwright.config.ts`: chỉ còn một `webServer`.
- `sale-beauty-web`: Playwright và test dùng `http://localhost:3001` và `/`.
- Script gốc `test:e2e` không còn `--concurrency=1`.

Đã kiểm tra: `pnpm typecheck` và `pnpm test:e2e` (mỗi app 1 test) đều qua.

## 11. Lệnh kiểm tra nhanh (chạy ở thư mục gốc)

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e        # cần Chromium: pnpm --filter sale-cloth-web exec playwright install chromium
```
