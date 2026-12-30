# Chromatic: host Storybook và kiểm tra giao diện

> **Trạng thái:** workflow `.github/workflows/chromatic.yml` và script `pnpm chromatic` đã có. **Chưa chạy lần nào** với token thật: chưa có project Chromatic, chưa có secret trên GitHub. Lệnh `pnpm chromatic` đã được thử không có token và dừng đúng ở bước báo thiếu token.

## 1. Chromatic làm gì

Chromatic là dịch vụ của nhóm làm Storybook:
- **Host Storybook** trên mạng, có link cố định theo nhánh để gửi cho designer, DevOps, người review.
- **Kiểm tra giao diện (visual testing):** chụp ảnh từng story, so với ảnh gốc, đánh dấu story nào thay đổi để duyệt.
- **Chạy các hàm `play`** của story (như `CssCheck`). Story lỗi thì bản build báo lỗi.

Dự án có **một Storybook duy nhất** ở `apps/storybook` (16 story trong 3 nhóm: UI, Sale Cloth, Sale Beauty), nên chỉ cần **một project Chromatic và một token**.

## 2. Những gì đã có trong repo

| File | Nội dung |
|---|---|
| `apps/storybook/package.json` | Gói `chromatic` (devDependency) và script `"chromatic": "chromatic --exit-zero-on-changes"` |
| `package.json` (gốc) | `"chromatic": "pnpm --filter @repo/storybook chromatic"`, chuyển lệnh vào `apps/storybook` |
| `.github/workflows/chromatic.yml` | Chạy Chromatic khi push lên `main` và khi mở pull request |
| `.gitignore` | Bỏ qua `chromatic*.log` và `*storybook.log` |

## 3. Thiết lập lần đầu (cần làm bằng tài khoản của bạn)

### 3.1 Tạo project
1. Vào `https://www.chromatic.com`, đăng nhập bằng **GitHub**.
2. Chọn **Add project**, rồi chọn repo `TranThiMili/project-mono`.
3. Sao lưu **project token** mà Chromatic hiện ra.

**Không commit token vào git.** Repo đang public, nên ai có token cũng đẩy được bản build vào project.

### 3.2 Lưu token lên GitHub
Vào repo → **Settings → Secrets and variables → Actions → New repository secret**:
- Tên: `CHROMATIC_PROJECT_TOKEN`
- Giá trị: token ở bước 3.1

### 3.3 Chạy lần đầu từ máy (tạo ảnh gốc)
```powershell
cd C:\Users\ADMIN\Documents\Project_monorepo
$env:CHROMATIC_PROJECT_TOKEN = "<token của bạn>"
pnpm chromatic
```
- Chromatic chạy `build-storybook` của `apps/storybook`, tải bản build lên và chụp 16 story.
- Lần đầu, mọi ảnh thành **ảnh gốc**. Các lần sau, ảnh mới được so với ảnh gốc.
- Terminal in ra link tới bản build và Storybook đã host.
- Đặt token qua biến môi trường như trên, không dùng `--project-token=...`, để token không lưu trong lịch sử lệnh.

**Máy báo thiếu bộ nhớ khi build?** Build trước rồi chỉ tải lên:
```powershell
pnpm build-storybook
cd apps\storybook
pnpm exec chromatic --storybook-build-dir storybook-static --exit-zero-on-changes
```

Bạn cũng có thể bỏ qua bước chạy từ máy: lần chạy đầu trên GitHub Actions cũng tạo ảnh gốc.

## 4. Workflow `.github/workflows/chromatic.yml`

| Phần | Ý nghĩa |
|---|---|
| `on: push (main)` + `pull_request` | Chạy khi merge vào `main` (cập nhật ảnh gốc) và khi mở hoặc cập nhật pull request |
| `concurrency` + `cancel-in-progress` | Push mới lên cùng nhánh thì hủy lần chạy cũ, tiết kiệm lượt chụp |
| `fetch-depth: 0` | Tải toàn bộ lịch sử git. **Bắt buộc**: thiếu nó thì Chromatic không tìm được ảnh gốc |
| `pnpm install --frozen-lockfile` | Cài đúng phiên bản trong `pnpm-lock.yaml` |
| Bước "Bỏ qua khi thiếu token" | Pull request từ repo fork không đọc được secret. Workflow in cảnh báo và bỏ qua, thay vì báo đỏ |
| `workingDir: apps/storybook` | Chạy trong thư mục Storybook chung |
| `buildScriptName: build-storybook` | Script build, khớp với `apps/storybook/package.json` |
| `exitZeroOnChanges: true` | Giao diện thay đổi thì CI vẫn xanh. Pull request có kiểm tra "UI Review" chờ duyệt |

Job này **không** cần Playwright hay Chromium: Chromatic chụp ảnh trên trình duyệt của họ.

## 5. Quy trình hằng ngày

1. Sửa component, ví dụ `packages/ui/src/header.tsx`, rồi mở pull request.
2. Workflow chạy, Chromatic chụp lại và đánh dấu story thay đổi (ví dụ `UI/Header`).
3. Mở link Chromatic trong pull request. Xem ảnh cũ và mới cạnh nhau, chỗ khác được tô màu.
4. **Accept** nếu thay đổi đúng ý (ảnh mới thành ảnh gốc), **Deny** nếu là lỗi.
5. Merge vào `main`. Lần chạy trên `main` cập nhật ảnh gốc cho các nhánh sau.

**Bắt buộc duyệt trước khi merge (tùy chọn):** Settings → Branches → quy tắc cho `main` → Require status checks → chọn kiểm tra của Chromatic ("UI Review" hoặc "UI Tests").

## 6. Lệnh

| Lệnh (ở gốc) | Việc làm |
|---|---|
| `pnpm chromatic` | Build Storybook chung, tải lên Chromatic, chụp và so sánh (cần `CHROMATIC_PROJECT_TOKEN`) |
| `pnpm build-storybook` | Chỉ build, ra `apps/storybook/storybook-static` |
| `pnpm --filter @repo/storybook exec chromatic --storybook-build-dir storybook-static` | Tải bản build có sẵn lên, không build lại |

## 7. Lỗi đã gặp

| Lỗi | Nguyên nhân | Cách sửa |
|---|---|---|
| `tip: some similar arguments exist: '--no-update-notifier', '--output-logs'` (từ `turbo`) | Script gốc `"npx chromatic"` khiến Chromatic chạy `build-storybook` của **gốc** (`turbo build-storybook`) và thêm cờ `--output-dir`, mà `turbo` không nhận | Chạy Chromatic trong `apps/storybook`, nơi `build-storybook` là `storybook build` (đã sửa, xem mục 2) |
| `Missing project token` | Chưa đặt token | `$env:CHROMATIC_PROJECT_TOKEN = "..."` hoặc thêm secret trên GitHub |
| `fatal error: out of memory` khi build trên máy | Máy thiếu RAM | Đóng bớt chương trình, hoặc build trước rồi tải lên bằng `--storybook-build-dir` (mục 3.3) |

## 8. Ghi chú cho monorepo

- **Story nằm ngoài `apps/storybook`** (`packages/ui/src`, `apps/*/components`). Không ảnh hưởng: Chromatic chỉ cần bản build, và bản build đã gom đủ 16 story.
- **TurboSnap (`onlyChanged: true`)** chỉ chụp lại story bị ảnh hưởng. Trong monorepo, sửa `pnpm-lock.yaml` hay `package.json` thường làm nó chụp lại tất cả. **Chưa bật**: nên chạy ổn định trước. Với 16 story thì chưa cần.
- **Chỉ chạy khi cần (tùy chọn):** thêm vào `pull_request` của workflow:
  ```yaml
  paths:
    - "packages/ui/**"
    - "apps/*/components/**"
    - "apps/storybook/**"
    - "pnpm-lock.yaml"
  ```
  Nếu làm vậy, **đừng** đặt Chromatic là kiểm tra bắt buộc: pull request không chạm vào các đường dẫn trên sẽ không có kiểm tra và bị kẹt ở trạng thái chờ.
- **Thiếu bộ nhớ trên CI** (khó xảy ra): thêm `env: NODE_OPTIONS: --max-old-space-size=4096` vào bước "Chạy Chromatic".

## 9. Sau khi chạy được

- Link Storybook theo nhánh có dạng `https://main--<appId>.chromatic.com`. `appId` lấy trong **Manage → Configure** của project. Đối chiếu với link hiện trên trang project.
- **Font:** khi thêm Gilroy theo [FONT.md](FONT.md) và import vào `apps/storybook/.storybook/styles.css`, font có trong ảnh chụp. Xem kỹ lần chụp đầu để chắc ảnh không bị chụp bằng font dự phòng.
- **Lượt chụp:** gói miễn phí giới hạn số ảnh mỗi tháng. Mỗi lần build hiện tốn 16 ảnh (16 story, một trình duyệt, một kích thước màn hình). Thêm kích thước màn hình hay trình duyệt sẽ nhân số ảnh lên. Xem bảng giá hiện tại trên trang Chromatic.
- Gói `@chromatic-com/storybook` (bảng **Visual Tests** ngay trong Storybook) là **tùy chọn**, hiện chưa cài. Chromatic vẫn chạy đầy đủ mà không có nó.

## 10. Chưa kiểm chứng

- Chưa chạy Chromatic với token thật trên dự án này (Storybook 11, `chromatic` 19.0.3).
- Workflow chưa chạy trên GitHub. Điều kiện `if: env.CHROMATIC_PROJECT_TOKEN == ''` để bỏ qua khi thiếu token chưa được thử.
- Dạng link `https://main--<appId>.chromatic.com` theo tài liệu Chromatic, cần đối chiếu với trang project.
