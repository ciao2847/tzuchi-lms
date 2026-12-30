# 慈濟醫療志業學習網（前端）

慈濟醫療志業學習網的 React 前端，提供首頁、快速選課、課程與學程資訊、個人學習行事曆、外訓資料等功能，並以嵌入方式整合既有 LMS 的管理頁面。介面支援繁體中文與英文。

## 技術

React 18、React Router 6、Redux Toolkit、Tailwind CSS 3、SCSS、FullCalendar、Webpack 5

## 開始開發

需要 Node.js 22.11 以上（`sass-loader` 的版本要求），並能連線到院內 LMS 主機。

```bash
npm ci
npm run dev
```

開發伺服器會開啟 <http://localhost:3000/tzuchi/elearning/>，並把 API 與舊版 LMS 頁面的請求轉送到院內主機。

## 設定

| 要修改的內容 | 位置 |
| --- | --- |
| LMS 主機、Port、API 路徑 | `config/lms-host.cjs` |
| 網站子目錄（`BASE_PATH`）、網站標題、GA 代碼 | `.env.development`、`.env.staging`、`.env.production` |

更換網站子目錄時，也要同步修改 `public/.htaccess` 的 `RewriteBase` 和 Apache 設定。設定修改後需重新建置。

## 建置

macOS、Linux 或 Git Bash：

```bash
NODE_ENV=production node node_modules/webpack/bin/webpack.js --config config/webpack.prod.babel.js
```

Windows PowerShell：

```powershell
$env:NODE_ENV = 'production'
node .\node_modules\webpack\bin\webpack.js --config config/webpack.prod.babel.js
```

正式版輸出到 `dist/`。測試站改用 `NODE_ENV=staging` 與 `config/webpack.stag.babel.js`，輸出到 `staging/`。

## 部署

1. 將 `dist/` 的全部內容上傳到網站的前端目錄，包含隱藏檔 `.htaccess`。
2. Apache 需啟用 `mod_rewrite`，並允許該目錄使用 `.htaccess`。
3. 確認網站同來源的 `/tzuchi/api`、`/speech/sp.json`、`/tzuchi/sdm.json` 可正常回應。
4. 直接開啟並重新整理 `/tzuchi/elearning/dashboard`，確認沒有出現 404。

完整步驟請見 [Apache 部署說明](docs/apache-deployment.md)。

## 目錄結構

```text
config/      Webpack 與 LMS 主機設定
public/      HTML 範本、圖片、字型等靜態檔案
src/
  adapters/    將 API 回應轉換成畫面使用的格式
  api/         API 請求與資料 hooks
  components/  共用元件
  contexts/    登入、學習資料等共用狀態
  layout/      頁首、頁尾與版面
  locales/     翻譯文字
  views/       各頁面
  Routes.js    路由設定
styles/      全站樣式與 Tailwind
scripts/     測試腳本
docs/        部署與 API 文件
dist/        正式版建置結果
```

## 測試

測試是獨立的 Node 腳本，可逐一執行，例如：

```bash
node scripts/test-course-info.cjs
```

各腳本透過 `scripts/register-src.cjs` 載入 `src/` 的模組。修改畫面或流程後，請一併更新對應的測試。

## 相關文件

- [Apache 部署](docs/apache-deployment.md)
- [學術演講資料來源](docs/speech-proxy.md)
- [個人學習歷程與課程 API](docs/dashboard-api.md)
- [API 串接檢查](docs/api-integration-audit.md)
- [Moodle 登入／登出待確認事項](docs/moodle-backend-questions.md)
- [API 與欄位需求](API_REQUIREMENTS.txt)
- [前端架構規範](ARCHITECTURE_RULES.md)
- [正式上版與首頁區塊交接（Word）](docs/LMS正式上版與首頁區塊交接.docx)
