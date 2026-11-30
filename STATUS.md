# CIOS — STATUS

**Surface:** `cios.iai.one`  
**Role:** Enterprise intelligence product  
**Updated:** 2026-11-30  
**Verdict:** R1 **LIVE** tip `main@bc94749` (merge [PR #8](https://github.com/tranhatam-collab/cios.iai.one/pull/8) C3-04/05; CD [46499970607](https://github.com/tranhatam-collab/cios.iai.one/actions/runs/46499970607) success) — Workers+Pages account `f3f9…`. GO gần nhất vẫn PR #5 / `2c743d4` (2026-12-01); pin này chỉ honesty docs. Ecosystem `*.iai.one` vẫn chưa GO toàn hệ. R2 ngoài scope. **Không self-GO / không deploy / không secrets / không DEPOSIT** (LICH30 soft).

**Baseline đang chạy production:** `main@bc94749` — CI/CD [46499970607](https://github.com/tranhatam-collab/cios.iai.one/actions/runs/46499970607): build-test ✓, E2E ✓, Deploy Workers ✓, Deploy Pages ✓, Smoke Workers ✓, Smoke Pages ✓  
**Worker active version:** `b4861c60-cf97-43cb-bd0c-e160030124cf` — deploy từ `bc94749` (CI 2026-11-30T19:54:05Z; `/v1/meta` `release.commit` = `bc94749…`)  
**Pages deployment:** `https://ad6a68b1.cios-iai-one-3ai.pages.dev` → `https://cios.iai.one` (`version.json` `commit` = `bc94749…`, `generatedAt` 2026-11-30T19:53:53Z)  
**Baseline trước (rollback anchor):** `main@2c743d4` — Worker `b0dc1a1a-e7ac-4415-97c3-b356b59c820d`, Pages `https://57368d59.cios-iai-one-3ai.pages.dev` (CD [46495481891](https://github.com/tranhatam-collab/cios.iai.one/actions/runs/46495481891)); trước nữa `main@af33c10` / Worker `a755778b…` / Pages `4492c13e…`  
_Checked 2026-11-30T20:03:30Z (chỉ đọc): `/v1/meta` commit = `bc9474998fad6f2e2f6024616600f54dccc07eac`; `version.json` cùng commit; health 200; product GETs 401 unauth; CORS allow `cios.iai.one`, deny `cios-iai-one.pages.dev` + `evil.example`; homepage 200 / `/app/` 200. Stack `93112cc` CIOS đã xóa (Worker 1042/404, Pages 1016/530)._

## Founder decisions

| Date | Decision | Scope / conditions |
|------|----------|--------------------|
| 2026-10-27 | **GO** R1 | Baseline `main@c0b350f`, R1 surface bên dưới; không gồm R2. Approval không tự áp dụng cho commit mới (Release Gates RG13): push `main` = auto-deploy, nên mỗi baseline mới cần GO trước khi push. Rủi ro còn mở: alerts chưa kiểm, CORS còn origin Pages cũ, stack `93112cc…` còn public (xem _Open_). |
| 2026-10-27 | Cloudflare account production = `f3f9e76222dcb488d5e303e29e8ba192` | Account sở hữu domain `cios.iai.one`; CI deploy jobs từ chối account khác. |
| 2026-10-27 | Duyệt D1 restore drill (export → import D1 tạm) và dọn dẹp sau báo cáo | Không ghi vào DB production; kết quả ở _Ops evidence_. |
| 2026-10-28 | Duyệt các mục ops còn mở: restore cutover drill, rollback drill, kiểm alerts, dọn stack `93112cc…` | Drill chạy trên tài nguyên cách ly hoặc version giống hệt production; xóa dữ liệu stack cũ do Founder thực hiện (xem _Open_). |
| 2026-11-06 | **GO** baseline `1ce53dd` (R1 surface, không gồm R2) | Founder xác nhận trong chat ("go -all", rồi "GO, merge PR #4") sau audit độc lập. Merge [PR #4](https://github.com/tranhatam-collab/cios.iai.one/pull/4) → `af33c10`; deploy thành công 2026-11-12 (run 42222397302 attempt 4). |
| 2026-12-01 | **GO** baseline PR #5 / `2c743d4` (go-live ops + E2E gate; không R2) | Implement kế hoạch go-live: Environment `production`, xóa stack `93112cc`, Workers alert, merge [PR #5](https://github.com/tranhatam-collab/cios.iai.one/pull/5), approve deploy, CD [46495481891](https://github.com/tranhatam-collab/cios.iai.one/actions/runs/46495481891) success. |

## Canonical API

| Layer | URL |
|-------|-----|
| Frontend | `https://cios.iai.one` |
| Workers API | `https://cios-workers-api.tranhatam.workers.dev` |
| Fly API | `https://cios-api.fly.dev` — **không dùng** (DNS dead) |

## Path lock (QA)

- `POST /v1/auth/session` — không viết `/auth`
- `GET /v1/auth/me` — không viết `/me`
- `GET /v1/meta`, `GET /v1/system/health`

## Integrations

- AIAgent: `https://api.aiagent.iai.one` → R2 backlog on Workers
- Frontend: `site/js/api-client.js` → Workers

## Demo / auth

Demo seed **tắt** trên production trừ khi `ALLOW_DEMO_SEED=true` **và** secret `AUTH_DEMO_PASSWORD` được set.  
Không công bố mật khẩu production trong STATUS. Role register do server gán (`sales_rep`); open register luôn workspace `demo`.

## R1 surface (Workers + D1) — LIVE

- Auth: register role server-assigned; demo seed gated; JWT `jti` revoke; CORS allowlist; `FLOW_WEBHOOK_SECRET` set
- Product reads: `/v1/bootstrap`, `/v1/overview`, `/v1/crm/organizations`, `/v1/discovery/*`, `/v1/compliance/audit`, `/v1/review/queue`
- Ngoài R1: Stripe/payment, Google OAuth, SSE, CRM write/import/enrich

## Cloudflare account lock

Production Pages/Workers: account `f3f9e76222dcb488d5e303e29e8ba192` (domain `cios.iai.one`; Founder xác nhận 2026-10-27). D1 production: `cios-workers-api-db` `d4f3a44d-8f6e-4344-8679-749123c7aa33`.  
GitHub Actions: `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` + `SMOKE_WORKERS_API_URL`; `ci.yml` khóa `CLOUDFLARE_ACCOUNT_LOCK` = account trên.  
**Stack cũ account `93112cc…` (đã xóa 2026-11-30):** Worker `cios-workers-api`, Pages `cios-iai-one`, D1 `5ccf0c5b-cbd4-42b5-a66b-5c089267e311` — DELETE via Cloudflare API (account khóa UUID); verify `cios-workers-api.tranhatam66.workers.dev` → 1042/404, `cios-iai-one.pages.dev` → 1016/530. Production `f3f9…` / `cios.iai.one` không đổi.  
**Backup D1 cũ (2026-11-06, chỉ đọc):** file local `~/cios-old-93112cc-d1-backup-20261106.sql` (mode 600, 226 214 B, sha256 `dede2defe3bd3e2def6ee4307b178d98ae1356e5d60393a4897952dc4e23e039`).  
**CORS:** origin Pages cũ đã gỡ trên live `af33c10` (2026-11-12); preflight không phản chiếu `https://cios-iai-one.pages.dev`.

## Secrets / bindings (ops)

- Required Worker secrets: `JWT_SECRET`, `FLOW_WEBHOOK_SECRET` (`wrangler secret put`)
- Optional: `CIOS_KV` (D1 revoke fallback OK); `ALLOW_DEMO_SEED` + `AUTH_DEMO_PASSWORD` staging only

## CI / CD (main)

- Triggers: `push` + `workflow_dispatch`; production deploy **chỉ từ `main`** (push `dev` và PR dừng ở `build-test`)
- Nhánh `main` có ruleset `phase0-protect-default` (từ 2026-10-27): cấm xóa và force-push, bắt buộc PR (0 approval, không required check), `bypass_actors` rỗng → không push thẳng được. Merge PR = deploy production nên GO của Founder phải có trước khi merge. `concurrency` hủy run đang chạy cùng ref: không merge/push lần hai khi deploy chưa xong
- Lần chạy đầu của pipeline mới — run [42222397302](https://github.com/tranhatam-collab/cios.iai.one/actions/runs/42222397302) trên `main@af33c10` (2026-11-06T13:03–13:05Z): `build-test` success (1 m 11 s); `Deploy Cloudflare Workers API` **failure** (`Authentication error [code: 10000]`, `Invalid access token [code: 9109]`); `Deploy Cloudflare Pages` **failure** (account lock đạt, tra project Pages HTTP 401); `Smoke Workers` / `Smoke Pages` skipped → production không đổi. Nguyên nhân: secret `CLOUDFLARE_API_TOKEN` (đặt 2026-10-26T14:18Z) không còn hợp lệ (`NOT_CHECKED` nguyên nhân gốc: không đọc được giá trị secret). **Khắc phục 2026-11-12:** token API bền vững (Account → Workers Scripts: Edit, Cloudflare Pages: Edit; chỉ account `f3f9…`) được đặt vào secret lúc 13:05:47Z sau khi kiểm tra chỉ-đọc (Pages 200, Worker 200); `gh run rerun 42222397302 --failed` (cùng commit, cùng GO) → attempt 4: `Deploy Cloudflare Workers API` success (Worker version `a755778b-318f-41af-b663-77829746af07`), `Deploy Cloudflare Pages` success (`4492c13e`), `Smoke Workers` / `Smoke Pages` success (13:09Z). Trước đó attempt 2 (2026-11-12T11:44Z) cùng lỗi 10000/9109 và attempt 3 (11:52Z) HTTP 400 / 9106 / 6111 vì giá trị secret sai định dạng
- Jobs: `build-test` (typecheck root + `services/api`, build, lint, test) → parallel `Deploy Cloudflare Workers API` + `Deploy Cloudflare Pages` → `Smoke Workers (post-deploy)` / `Smoke Pages (post-deploy)`
- Post-deploy smoke chờ edge phục vụ đúng commit: Worker `/v1/meta` `release.commit` (CI inject `GIT_SHA`) và `cios.iai.one/version.json` `commit` phải bằng `github.sha`; kèm 401 (no JWT) / 404 / 400 (`POST /v1/auth/session {}`) / CORS từ chối origin lạ / homepage text
- Pipeline cũ (trước thay đổi trên): receipt `c0b350f`/`40340029318`, `e56bdd3`/`40339746459`, `e066838`/`40338919524` — all jobs **success** (2026-10-26); smoke khi đó chạy **trước** deploy nên không xác nhận build mới

## Ops evidence (account `f3f9…`, giờ UTC)

- D1 Time Travel: `wrangler d1 time-travel info cios-workers-api-db` trả bookmark hiện tại → PITR khả dụng. Cơ chế `time-travel restore` đã diễn tập trên DB cách ly (cutover drill bên dưới); restore tại chỗ trên production chưa chạy vì ghi đè production — chỉ dùng khi sự cố
- D1 restore drill (2026-10-27T15:29–15:32Z): `d1 export` production tại bookmark `0000000b-00000000-00005111-9b32b305…` (15 410 B, sha256 `d9879896…d443`, 4 s) → import vào D1 tạm `cios-restore-drill-20261027` (`d0af4983-4bd8-4f38-9265-0a3106b46023`, 57 statements, 3 s). Khớp: 11 bảng + 6 index, số dòng 12/12 bảng (38 dòng gồm `sqlite_sequence`), size 135 168 B; export lại D1 tạm **byte-identical** (cùng sha256). Production chỉ export + metadata, `write_queries_24h` giữ 8. D1 tạm và file export đã xóa 15:59Z
- Restore cutover drill, cách ly (2026-10-27T17:04–17:07Z): export production (sha256 `d9879896…` như drill trên → dữ liệu không đổi) → D1 `cios-drill-20261028` (`3cdee646…`) → khớp 11 bảng, 6 index, số dòng 12/12 bảng. Thử `time-travel restore`: xóa `api_events` + tạo bảng lạ → restore về bookmark trước đó (3 s) → khớp lại export. Worker cách ly `cios-drill-restore-api` (code `c0b350f`, secret ngẫu nhiên) trên DB restore: smoke `--read-only` và `--strict` exit 0; API đọc đúng dữ liệu restore (`/v1/crm/organizations` 3, `/v1/governance/audit` gồm 19 log cũ, compliance/review 1). Export → Worker healthy: 2 phút 02 giây (gồm bước thử time-travel). Worker, D1 drill và file đã xóa 17:07Z
- Rollback drill production (2026-10-27T17:08–17:10Z): `versions upload` build `c0b350f` → `5e800ba8-bd05-4621-8e98-a607f3f33800` (tag `rollback-drill-20261028`; etag `8827ff55…`, compatibility date và bindings giống hệt `fd561a4d`, secret kế thừa) → smoke preview URL → `versions deploy 5e800ba8@100` → smoke production → `wrangler rollback fd561a4d` (3 s) → active `fd561a4d` 100%; smoke Workers + Pages exit 0, `/v1/system/health` 200, D1 `write_queries_24h` giữ 8. `5e800ba8` còn trong version history, không nhận traffic
- Logs: `[observability] enabled = true`
- Alerts (account `f3f9…`, 2026-11-30): policy **CIOS Workers real-time issues** `32e65cfd66234c14b3b9a7a28d03442d` (`workers_observability_real_time_issue` → email `tranhatam@gmail.com`). Pages `pages_event_alert` còn BLOCKED (API từ chối filter `environment`/`event` enum; cần chỉnh trên dashboard). Policy test endpoint trả HTTP 500 — chưa có probe email thành công
- Bindings live (baseline `bc94749` / Worker `b4861c60…`): `JWT_SECRET`, `FLOW_WEBHOOK_SECRET` (secret), `CIOS_DB` (D1); không có `ALLOW_DEMO_SEED` / `AUTH_DEMO_PASSWORD` → demo seed tắt (không đọc lại secrets; suy từ hành vi demo seed tắt trên live)
- GitHub Environment **`production`**: required reviewer `tranhatam-collab`, branch policy `main` only (tạo 2026-11-30). Deploy jobs gắn `environment: production` (PR #5+#8)

## Open / R2

- [x] Harden CI Workers `npm ci` peer deps (`--legacy-peer-deps`)
- [x] Pages deploy independent of Workers job; `workflow_dispatch` chạy smoke+CD
- [x] Bỏ deploy production từ `dev`; smoke sau deploy + kiểm commit; typecheck `services/api` trong CI; account lock — đã merge vào `main` (`af33c10`, 2026-11-06); `build-test` xanh trên GitHub Actions (PR #4 và run 42222397302), account lock đạt ở cả hai job deploy; các job deploy và smoke mới **đã được xác nhận** ở run 42222397302 attempt 4 (2026-11-12T13:09Z, xem _CI / CD_)
- [x] D1 restore drill (export → import D1 tạm, 2026-10-27; khớp bảng/dòng, round-trip byte-identical)
- [x] Restore cutover drill cách ly + thử `time-travel restore` (2026-10-27T17:04Z)
- [x] Rollback drill production với version giống hệt (2026-10-27T17:09Z; rollback 3 s)
- [x] Alerts Workers: policy `32e65cfd…` (`workers_observability_real_time_issue` → `tranhatam@gmail.com`, 2026-11-30). Pages `pages_event_alert` còn BLOCKED (filter enum API); test policy HTTP 500
- [x] Gỡ `cios-iai-one.pages.dev` / `*.cios-iai-one.pages.dev` khỏi CORS — live trên `af33c10`
- [x] Dọn stack CIOS cũ `93112cc…` — Worker + Pages + D1 `5ccf0c5b…` đã DELETE 2026-11-30; backup SQL giữ local
- [x] **Chặn CI** (billing) đã gỡ 2026-11-12
- [x] **Chặn deploy** (CF token) đã gỡ 2026-11-12; Durable API token trên Actions
- [x] **Dev loop / PR #5** — merged `2c743d4` 2026-11-30; CD xanh; Environment approval đã dùng (rollback anchor; không còn tip live)
- [x] C3-04/05 (loop tick 2026-12-01): `sales_rep` → observer (không write demo); `/v1/simulations/run` + `/v1/governance/approvals` → **501** NOT_IMPLEMENTED (không fake success); e2e:local 107/107; merged [PR #8](https://github.com/tranhatam-collab/cios.iai.one/pull/8) → `bc94749`; CD [46499970607](https://github.com/tranhatam-collab/cios.iai.one/actions/runs/46499970607); live `/v1/meta` + `version.json` khớp
- [x] Gate local hermetic (C3-02): `tests/setup.ts` buộc `DATABASE_URL` disabled trừ `CIOS_TEST_USE_DB=1`
- [x] Cổng GO deploy: GitHub Environment `production` + required reviewer + branch `main`; `paths-ignore` docs; Dependabot #2/#3 đã đóng
- [ ] Dependency alerts trên `main` (~64 theo GitHub remote notice 2026-11-30) — theo dõi Dependabot mới; API alerts 403 với token agent
- [x] Dọn iCloud `* 2` duplicates; runbook health URL production
- [ ] Verify AIAgent với `AIAGENT_API_KEY` (R2 backlog)
- [ ] Stripe / Google OAuth / SSE (R2 backlog)
- [ ] Pages `pages_event_alert` filter enum (dashboard) + probe email policy test
- [ ] Rate-limit multi-isolate (KV/DO) — R2/debt
