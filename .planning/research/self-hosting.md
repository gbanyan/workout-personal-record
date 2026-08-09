# 個人健身紀錄 App 自建 (Self-Hosting) 最佳實務與架構研究報告

本報告針對在個人 VPS 或 NAS 上部署「個人健身紀錄 App」提出基礎設施與產品架構的最佳實務。重點在於資料主權、隱私安全、低資源消耗，以及無縫的行動裝置體驗。

---

## 1. 核心應用架構

### 1.1 Mobile-first 與 PWA (Progressive Web App)
做為個人健身應用，主要使用場景在健身房。原生 App 開發成本過高且需通過審核，PWA 是自建應用的最佳選擇。
*   **最佳實務**：
    *   實作 Web App Manifest 與 Service Worker。
    *   利用 Service Worker 緩存核心資源 (App Shell 模型)，確保 App 能在網路不穩的健身房環境中「秒開」。
    *   UI 設計必須採用 Mobile-first，優化單手操作與大按鈕（適合運動中點擊）。

### 1.2 Offline-first 與資料同步 (Sync)
健身房深處或地下室經常沒有訊號，應用程式必須在無網際網路連線時 100% 可用。
*   **最佳實務**：
    *   **客戶端儲存**：採用 IndexedDB 或 SQLite (Wasm) 作為主要資料庫（例如透過 RxDB, Dexie.js 或 ElectricSQL/PowerSync）。所有讀寫均直接針對本地資料庫 (Optimistic UI)。
    *   **同步機制**：背景使用 CRDTs (Conflict-free Replicated Data Types) 或 Last-Write-Wins (LWW) 機制，當網路恢復時，自動與後端（如 PostgreSQL）同步。
    *   避免在客戶端存儲與當前用戶無關的資料，以節省設備空間與同步頻寬。

### 1.3 資料庫與 Migration
*   **最佳實務**：
    *   **後端資料庫**：推薦 PostgreSQL 或 SQLite（若為單一使用者，SQLite 足以應付且備份極其簡單）。
    *   **Schema Migration**：使用 ORM（如 Prisma、Drizzle）或專用遷移工具（如 Goose, dbmate），確保資料庫更新能夠在 Docker 容器重啟時自動套用 (`npm run migrate`)，減少手動干預。

---

## 2. 部署與安全防護

### 2.1 Docker 與 Docker Compose
*   **最佳實務**：
    *   使用 `docker-compose.yml` 進行基礎設施宣告式定義。將前端、後端、資料庫、反向代理全部容器化。
    *   網路隔離：為資料庫建立內部 Docker Network，不對外暴露 port（例如僅 App server 可與 DB 溝通）。
    *   使用 `.env` 檔案注入變數，避免將密碼寫死在 Compose 檔中。

### 2.2 反向代理 (Reverse Proxy) 與 TLS
*   **最佳實務**：
    *   **Traefik 或 Caddy** 是首選。它們具備自動化 Let's Encrypt TLS 證書簽發功能。
    *   對於 NAS/個人 VPS，**Caddy** 配置最為直覺簡單 (`Caddyfile`)；**Traefik** 則與 Docker 標籤高度整合。
    *   絕對不要透過 HTTP 傳輸任何健康資料。

### 2.3 認證 (Authentication)
不應將應用程式完全暴露在公網，甚至 App 本身可不做複雜登入系統，交由代理層負責。
*   **最佳實務 (Forward Auth)**：
    *   使用 **Authelia** (輕量) 或 **Authentik** (全功能) 搭配反向代理建立 SSO（單一登入）閘道。
    *   未登入者會被代理層阻擋並導向登入畫面，應用服務本身只需驗證 Header。
    *   對於個人應用，強烈建議啟用 **MFA (多因素認證)** 或 WebAuthn (Passkey) 登入。

### 2.4 Secret 管理
*   **最佳實務**：
    *   在 Docker Swarm 或一般 Compose 中，使用環境變數 (`.env`) 或 Docker Secrets 管理資料庫密碼與 API Key。
    *   絕對不可將 `.env` 提交至 Git 儲存庫。需使用 `.env.example` 提供範本。

---

## 3. 維運與資源考量

### 3.1 NAS 資源限制考量
*   NAS 和低階 VPS（如 1GB RAM 機型）的 CPU 與記憶體有限。
*   **最佳實務**：
    *   選用輕量級語言/框架（如 Go, Rust 或 Node.js 搭配輕量框架）。
    *   在 Docker compose 中設定 `deploy.resources.limits`，避免應用程式記憶體洩漏拖垮整台 NAS。
    *   若使用 SQLite 作為後端資料庫，可大幅減少 PostgreSQL 帶來的記憶體負擔。

### 3.2 備份、還原與災難復原 (Disaster Recovery)
*   **最佳實務**：
    *   使用 Volume 掛載持久化資料。
    *   實作自動備份排程：可使用腳本 (cronjob) 或工具 (如 `restic`、`borg`) 定期將 Docker Volumes 打包並加密上傳至異地（如 AWS S3, Backblaze B2 或另一台 NAS）。
    *   **災難復原演練**：寫下並驗證「從零開始：在新 VPS 執行 `docker-compose up` 並匯入備份資料庫」的完整流程。

### 3.3 Observability (可觀測性)
*   對於個人專案，過度複雜的 ELK 或 Prometheus 堆疊會消耗過多 NAS 資源。
*   **最佳實務**：
    *   **Log**：依賴 Docker 預設的 json-file logging，並配置 `max-size` 防止硬碟撐爆。使用 `Dozzle` 等輕量容器進行日誌查看。
    *   **Uptime**：使用 **Uptime Kuma** 進行外部/內部服務存活監控，並在服務掛掉時推播 Telegram/Discord 通知。

---

## 4. 隱私與資料主權

### 4.1 威脅模型 (Threat Model) 與最小化暴露
*   **資產**：個人運動數據、體重、可能的 GPS 跑步路線、生理指數。
*   **威脅來源**：
    *   外部：端口掃描機器人、勒索軟體。
    *   網路層：未加密連線被中間人攻擊 (MITM)。
    *   設備層：手機遺失。
*   **緩解措施與最小化**：
    *   **VPN-only 存取 (進階)**：如果不需要隨時隨地公開同步，可關閉公網入口，僅透過 WireGuard 或 Tailscale 存取自建服務。
    *   **資料庫加密**：利用 NAS 的全機硬碟加密 (LUKS)，確保實體機器被竊時資料安全。
    *   **功能最小化**：若非必要，不要記錄精確 GPS，僅紀錄運動類型與時長。

### 4.2 匯出與可攜性
*   身為自我託管應用的核心精神：使用者應隨時能帶走資料。
*   **最佳實務**：
    *   提供單鍵匯出 (Export) 功能，格式應為開放標準（如 JSON 格式、CSV 格式）。
    *   可支援匯出為 Apple Health 或 Google Fit 可讀取的格式，確保未來轉移至其他生態系的自由度。

---

## 5. 建議路線圖 (MVP vs. 延後階段)

### 🚀 第一階段：MVP (Minimum Viable Product) 必做
1.  **Mobile-first PWA**：提供響應式 UI 與添加到主畫面功能。
2.  **基本 Offline-first**：支援無網路時記錄，恢復連線時透過簡單 API 覆蓋或上傳。
3.  **Docker Compose**：使用 Docker 打包應用程式，掛載 Volume。
4.  **反向代理與 TLS**：配置 Caddy 自動取得 HTTPS。
5.  **簡單 Auth**：應用程式內建基礎的帳號密碼登入或使用 Authelia 前置驗證。
6.  **自動備份腳本**：Cronjob 定期 dump 資料庫並保留 7 天。

### 🛠 第二階段：優化與延後 (Post-MVP)
1.  **進階 Sync Engine**：導入 CRDTs (如 RxDB 或 PowerSync) 處理多裝置無縫即時同步。
2.  **Uptime 監控**：建置 Uptime Kuma 與 Dozzle。
3.  **單鍵匯出功能**：實作 JSON 匯出工具。
4.  **OIDC / Passkey 登入**：升級認證機制為硬體金鑰登入。
5.  **異地備份**：整合 Restic 加密上傳至雲端空間。

---

## 6. 驗證清單 (Validation Checklist)

- [ ] UI 在手機瀏覽器上是否能單手操作，無水平滾動條？
- [ ] 關閉手機 Wi-Fi/4G 後，App 仍能打開並顯示緩存資料？
- [ ] 離線新增一筆健身記錄，開啟網路後是否能成功同步至伺服器？
- [ ] 使用 `docker-compose up -d` 是否能不報錯直接啟動整套環境？
- [ ] 對外開放的端口是否僅有 80 (HTTP 導向 HTTPS) 和 443 (HTTPS)？
- [ ] 服務器是否取得有效的 Let's Encrypt TLS 證書？
- [ ] 未經授權的連線是否會被正確阻擋並轉向登入畫面？
- [ ] DB Volume 是否有定期備份機制？
- [ ] 嘗試從備份檔案還原資料庫，確認應用程式功能正常？

---

## 7. 參考來源 (Sources)
1.  **Offline-first Architecture**: [OpenReplay - Building Offline-First Web Apps](https://blog.openreplay.com/building-offline-first-web-apps/)
2.  **Sync Engines**: [PowerSync](https://www.powersync.com/), [ElectricSQL](https://electric-sql.com/)
3.  **Self-Hosted Reverse Proxy**: [Caddy Server Documentation](https://caddyserver.com/docs/), [Traefik](https://traefik.io/)
4.  **Forward Authentication**: [Authelia Documentation](https://www.authelia.com/), [Authentik](https://goauthentik.io/)
5.  **Threat Modeling & Privacy**: General self-hosting security principles (VPNs like WireGuard/Tailscale, Reverse Proxies). 
6.  **NAS Constraints & Docker**: [LinuxServer.io](https://docs.linuxserver.io/) docker compose best practices.
