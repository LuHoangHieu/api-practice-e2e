# QA Requirement Analysis: AutomationExercise Public APIs (`/api_list`)

- **Source Spec:** `https://automationexercise.com/api_list` (14 endpoints: API 1 – API 14)
- **Mode:** Hybrid (So sánh tài liệu `/api_list` _To-Be_ với hành vi thực tế _As-Is Baseline_ quan sát được qua các request không ghi dữ liệu)
- **Handoff Target:** Downstream `/qa-testcase-design` và `/qa-framework-mentor` (Playwright + TS / Postman)

---

## 1. Scope, Observed Baseline & Core Assumptions

- **Phạm vi phân tích (14 APIs):**
  - **Catalog & Search (API 1–6):** `GET/POST /api/productsList`, `GET/PUT /api/brandsList`, `POST /api/searchProduct` (có và thiếu `search_product`).
  - **Auth / Verify Login (API 7–10):** `POST/DELETE /api/verifyLogin` (valid, thiếu `email`, sai credentials, unsupported method).
  - **User Account CRUD (API 11–14):** `POST /api/createAccount`, `DELETE /api/deleteAccount`, `PUT /api/updateAccount`, `GET /api/getUserDetailByEmail`.
- **As-Is Observed Facts (đã kiểm chứng trực tiếp):**
  - `GET /api/productsList`, `GET /api/brandsList`, và `POST /api/productsList` đều trả **HTTP Status `200`** và header **`Content-Type: text/html; charset=utf-8`**, dù body là chuỗi JSON.
  - Với request không hợp lệ (`POST /api/productsList`), HTTP status vẫn là `200`, còn mã lỗi `405` nằm bên trong JSON body: `{"responseCode": 405, "message": "This request method is not supported."}`.
  - Trong `productsList`, trường `price` có dạng string kèm đơn vị tiền tệ (`"Rs. 500"`), không phải kiểu số.
  - Trong `brandsList`, tồn tại các record trùng tên brand khác `id` (ví dụ `id: 1` và `id: 8` đều là `"Polo"`; `id: 3`, `id: 4`, `id: 7` đều là `"Madame"`).
- **Core Assumptions (chưa được kiểm chứng trực tiếp để tránh mutate dữ liệu dùng chung):**
  - Tài liệu `/api_list` là spec công khai cho mục đích luyện tập automation; chưa có SLA/Rate Limit chính thức hoặc môi trường sandbox tách riêng cho từng user.
  - Các API `createAccount` / `updateAccount` / `deleteAccount` dùng chung database công khai, nên test automation phải tự tạo email unique (ví dụ timestamp/UUID) và tự dọn dữ liệu (`deleteAccount`) sau khi chạy.

---

## 2. Flow / State Diagram

```mermaid
flowchart TD
    Client["Client (Playwright / Postman)"] --> Catalog["Catalog & Search (API 1-6)"]
    Client --> Auth["Auth Verify Login (API 7-10)"]
    Client --> Account["User Account Lifecycle (API 11-14)"]

    Catalog -->|"GET productsList / brandsList"| CatOK["HTTP 200 + JSON responseCode 200"]
    Catalog -->|"POST productsList / PUT brandsList"| Cat405["HTTP 200 + JSON responseCode 405"]
    Catalog -->|"POST searchProduct (valid param)"| SearchOK["HTTP 200 + JSON responseCode 200"]
    Catalog -->|"POST searchProduct (missing param)"| Search400["HTTP 200 + JSON responseCode 400"]

    Auth -->|"POST verifyLogin (valid)"| LoginOK["HTTP 200 + JSON responseCode 200 (User exists)"]
    Auth -->|"POST verifyLogin (missing email/password)"| Login400["HTTP 200 + JSON responseCode 400"]
    Auth -->|"POST verifyLogin (invalid credentials)"| Login404["HTTP 200 + JSON responseCode 404"]
    Auth -->|"DELETE verifyLogin"| Login405["HTTP 200 + JSON responseCode 405"]

    Account -->|"POST createAccount (18 fields)"| Created["JSON responseCode 201 (User created)"]
    Created -->|"GET getUserDetailByEmail"| Detail["JSON responseCode 200 (User Detail)"]
    Created -->|"PUT updateAccount"| Updated["JSON responseCode 200 (User updated)"]
    Created -->|"DELETE deleteAccount"| Deleted["JSON responseCode 200 (Account deleted)"]
    Deleted -->|"POST verifyLogin / GET detail"| NotFound["Expected: User not found (404)"]
```

---

## 3. Prioritized Clear Requirement Questions

| ID     | Category               | Question                                                                                                                                                                                                                            | Priority | Impact If Undefined                                                                                                                         | Status |
| :----- | :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------ | :----- |
| CLR-01 | Contract & HTTP        | Spec ghi `Response Code: 405 / 400 / 404 / 201`, nhưng thực tế server trả **HTTP `200`** + `Content-Type: text/html` và đặt `responseCode` trong JSON body. Chuẩn nghiệm thu là kiểm tra `HTTP status` hay `body.responseCode`?     | Blocker  | Toàn bộ test API assert `response.status() === 405/400/404` hoặc gọi `response.json()` trực tiếp trên client strict-MIME sẽ fail hàng loạt. | Open   |
| CLR-02 | Request Format         | Spec không nêu rõ payload format cho `POST`/`PUT`/`DELETE` (API 5–13): hệ thống nhận `application/x-www-form-urlencoded`, `multipart/form-data`, hay `application/json`?                                                            | Blocker  | Gửi sai Content-Type (ví dụ gửi JSON khi server chỉ đọc form-data) sẽ gây lỗi `400 missing parameter` giả dù đã truyền đủ field.            | Open   |
| CLR-03 | User CRUD / Validation | Trong 18 tham số của `createAccount` (API 11) và `updateAccount` (API 13), trường nào là **bắt buộc (required)**, trường nào là **tùy chọn (optional)** (ví dụ `company`, `address2`)?                                              | Blocker  | Không thể thiết kế test case Negative (`400`) và Boundary cho từng field khi tạo/cập nhật tài khoản.                                        | Open   |
| CLR-04 | Uniqueness & Duplicate | Khi `createAccount` (API 11) với `email` đã tồn tại (hoặc khác hoa/thường như `Test@a.com` vs `test@a.com`), hệ thống trả mã lỗi nào (`400`, `409`, hay ghi đè)?                                                                    | High     | Dễ gây trùng lặp dữ liệu hoặc không phát hiện lỗi bảo mật/chiếm quyền tài khoản khi đăng ký trùng email.                                    | Open   |
| CLR-05 | Auth & Security        | `updateAccount` (API 13) và `getUserDetailByEmail` (API 14) không có token/session, chỉ nhận `email` (+ `password` ở API 13). Có cơ chế xác thực quyền sở hữu không, hay bất kỳ ai biết `email` đều đọc/sửa được (IDOR / PII leak)? | High     | Rủi ro lộ PII (`getUserDetailByEmail`) và sửa trái phép thông tin người khác nếu thiếu kiểm tra xác thực.                                   | Open   |
| CLR-06 | Search Behavior        | `searchProduct` (API 5) xử lý thế nào với chuỗi rỗng `""`, khoảng trắng `"   "`, ký tự đặc biệt (`%`, `'`), không phân biệt hoa/thường, và trường hợp không có sản phẩm khớp (trả `[]` với `200` hay `404`)?                        | High     | Không xác định được expected result cho search empty/no-result và dễ bỏ sót lỗi crash/SQL injection cơ bản.                                 | Open   |
| CLR-07 | Data Lifecycle         | `deleteAccount` (API 12) là hard delete hay soft delete? Sau khi xóa, `email` cũ có được phép `createAccount` lại ngay không, và `getUserDetailByEmail` trả về gì?                                                                  | High     | Ảnh hưởng trực tiếp đến flow cleanup test data và khả năng tái sử dụng account trong regression suite.                                      | Open   |
| CLR-08 | Update Semantics       | `updateAccount` (API 13) có hành vi `PUT` (ghi đè toàn bộ, thiếu field là thành null/rỗng) hay `PATCH` (chỉ cập nhật field gửi lên)? Có cho phép đổi `email` hoặc `password` không?                                                 | High     | Gửi thiếu optional fields khi update có thể vô tình xóa trắng dữ liệu user cũ.                                                              | Open   |
| CLR-09 | Password & Input Rules | Quy tắc hợp lệ của `email`, `password` (min/max length, ký tự đặc biệt), `title` (chỉ `Mr`/`Mrs`/`Miss` hay tự do?), `birth_date`/`month`/`year`, `mobile_number` là gì?                                                            | Medium   | Thiếu cơ sở viết test Boundary Value Analysis (BVA) và Equivalence Partitioning cho form đăng ký.                                           | Open   |
| CLR-10 | NFR & Testability      | Hệ thống public có giới hạn Rate Limit (`429`) khi chạy song song nhiều worker (`Playwright` parallel) không? Dữ liệu `productsList`/`brandsList` có cố định hay thay đổi bởi người dùng khác?                                      | Medium   | Chạy parallel test suite dễ bị flaky (`429` hoặc timeout) hoặc assert cứng số lượng sản phẩm bị sai lệch.                                   | Open   |

---

## 4. Hidden Edge Cases & Risks Spotted

### A. HTTP Protocol & Contract Risks (Ưu tiên cao nhất)

1. **HTTP Status vs JSON `responseCode` Drift:** Server trả HTTP `200` cho cả case lỗi `405` (đã quan sát thực tế). Nếu test script chỉ check `res.status === 200` mà không parse `body.responseCode`, test sẽ **pass giả** dù API báo lỗi.
2. **Sai lệch `Content-Type` header:** Header trả về `text/html; charset=utf-8` thay vì `application/json`. Một số HTTP client hoặc schema validator chặt chẽ sẽ từ chối parse JSON tự động.
3. **Method không được liệt kê:** Tài liệu chỉ test `POST /productsList`, `PUT /brandsList`, `DELETE /verifyLogin`. Các method khác như `DELETE /productsList`, `PATCH /updateAccount`, `GET /createAccount` chưa có spec rõ ràng.

### B. Catalog & Search Edge Cases (API 1–6)

1. **Dữ liệu trùng lặp trong `brandsList`:** Quan sát thực tế thấy nhiều `id` trùng tên brand (`"Polo"`, `"Madame"`, `"H&M"`). Cần làm rõ đây là bug dữ liệu hay thiết kế theo category/usertype.
2. **Kiểu dữ liệu `price`:** Giá trả về dạng chuỗi `"Rs. 500"` — dễ lỗi nếu client parse trực tiếp sang số để tính toán/sort.
3. **Search boundary:** `search_product` rỗng `""`, toàn khoảng trắng `"   "`, 1 ký tự, chuỗi quá dài (>255 ký tự), ký tự đặc biệt (`<script>`, `' OR 1=1`, `%`), hoặc không có sản phẩm nào khớp.

### C. Auth & Account Lifecycle Edge Cases (API 7–14)

1. **Thiếu `password` ở API 8:** Spec chỉ nhắc case thiếu `email` (`POST verifyLogin` chỉ gửi `password`), chưa có case thiếu `password` hoặc thiếu cả hai, hoặc gửi key sai chính tả.
2. **State transition sau khi Delete:** Gọi `verifyLogin`, `updateAccount`, `getUserDetailByEmail`, hoặc gọi `deleteAccount` lần 2 (idempotency) trên tài khoản vừa bị xóa.
3. **Create -> Update -> Verify Login consistency:** Đổi `password` qua `updateAccount` (API 13) rồi đăng nhập lại bằng `verifyLogin` (API 7) với cả password cũ (phải fail `404`) và password mới (phải pass `200`).
4. **PII Exposure trên `GET /getUserDetailByEmail`:** Cần kiểm tra response JSON có vô tình trả về `password` dạng plain-text hoặc thông tin nhạy cảm không.

---

## 5. Test Approach Split & Testability Notes

| Test Layer            | Phạm vi Scenario khuyến nghị                                                                                                                                                                                                                                                                                                                                                                                                                         | Tags                            | Lý do chọn tầng này                                                                                         |
| :-------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------ | :---------------------------------------------------------------------------------------------------------- |
| **Unit**              | - Helper parse giá tiền (`"Rs. 500"` -> `500`) và validate schema JSON.<br>- Helper kiểm tra dual-status (`HTTP 200` + `body.responseCode`).                                                                                                                                                                                                                                                                                                         | `@unit`                         | Pure logic, chạy tức thì, tránh lỗi parse chuỗi/status lặp lại trong test suite.                            |
| **API / Integration** | - **Smoke:** `GET productsList`, `GET brandsList`, `POST searchProduct` (valid), `POST verifyLogin` (valid), E2E lifecycle `createAccount` -> `getUserDetailByEmail` -> `updateAccount` -> `deleteAccount`.<br>- **Negative & Method Guard:** `405` (API 2, 4, 9), `400` thiếu param (API 6, 8), `404` sai login (API 10).<br>- **Edge & Boundary:** Search rỗng/không khớp, duplicate email, `PUT` thiếu field, delete idempotency (gọi xóa 2 lần). | `@api`, `@smoke`, `@regression` | Toàn bộ 14 yêu cầu đều là API endpoints; kiểm thử trực tiếp ở tầng API cho tốc độ nhanh và độ phủ cao nhất. |
| **UI E2E**            | - Chỉ giữ 1–2 luồng đối chiếu UI-API cốt lõi (ví dụ: tạo user qua API `createAccount` rồi login trên UI, hoặc search trên UI khớp sản phẩm từ `searchProduct`).                                                                                                                                                                                                                                                                                      | `@e2e`, `@smoke`                | Tránh tháp kiểm thử ngược (Inverted Pyramid); không dùng UI để test các case `405`/`400` API.               |
| **Exploratory**       | - Kiểm tra thực tế `Content-Type` chấp nhận của `POST/PUT/DELETE` (form-data vs JSON).<br>- Kiểm tra `getUserDetailByEmail` có lộ password/PII không và test giới hạn concurrency khi chạy nhiều worker.                                                                                                                                                                                                                                             | `@exploratory`                  | Khám phá các quy tắc ẩn chưa được ghi trong `/api_list` trước khi viết automation hàng loạt.                |

### Testability & Data Hygiene Notes

- **Tách dữ liệu test (Data Isolation):** Vì `automationexercise.com` là môi trường public dùng chung, **tuyệt đối không hardcode email cố định** cho `createAccount`/`deleteAccount`. Hãy sinh email động (vd: `qa_hieu_${Date.now()}@example.com`) và luôn bọc `deleteAccount` trong hook `afterEach`/`finally` để tự dọn dẹp.
- **Custom API Wrapper:** Nên viết 1 helper parse response chung xử lý `JSON.parse(await res.text())` (vì header trả `text/html`) và assert cả `res.status()` lẫn `body.responseCode`.

---

## 6. Interactive Practice Hint (Bẫy phổ biến nhất)

> **Cái bẫy #1 mà QA hay dính ở bộ API này:** Viết `expect(response.status()).toBe(405)` (hoặc `pm.response.to.have.status(405)` trong Postman) cho API 2, 4, 6, 8, 9, 10, 11.
>
> **Thực tế:** Server trả **HTTP `200`** cho mọi request (kể cả lỗi `405`/`400`/`404`), còn mã `405` nằm bên trong JSON body (`responseCode: 405`), kèm header `Content-Type: text/html; charset=utf-8`. Nếu chỉ assert HTTP status hoặc tin tưởng auto-JSON parser theo header, bộ test của bạn sẽ fail hoặc pass giả ngay từ bài đầu tiên.
