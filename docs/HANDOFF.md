# se-uppsagning 接手紀錄

## 專案總覽與分類
- **Slug／目錄**：`se-uppsagning`（`C:\projects\webApp\se-uppsagning`）
- **顯示名稱**：SE LAS Notice & Lease Date（中文：瑞典 LAS 解僱期與退租日曆）
- **地區與分類**：`(A) 類` 硬法規地區限定 App，`data-region="SE"`（Sweden）
- **目前版本**：`v001 · Beta`（`version.js`：`RELEASE = 'v001'`）
- **發布狀態**：已完成本機建置、硬防線與評審團 2.1 驗收並完成乾淨本機 `git commit`，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**。

## 驗收與評審紀錄（2026-12-27）
- **`node --test tools/verify.mjs`**：20 / 20 通過（含 `LAW_META`、LAS 1–6 月年資級距、`Lag 1930:173` 潤年與月底夾緊、`JB 12 kap.` 三個月 *månadsskifte*、整數 öre 計算、起迄日倒置防呆、`[sv, en]` 語系回退、18 語公開名稱與離線單檔一致性）。
- **`stability-lint.mjs se-uppsagning --strict`**：0 error(s), 0 warn(s)。
- **`stability-smoke.mjs se-uppsagning`**：8 / 8 gates 通過（含 `Browser.setDownloadBehavior: { behavior: 'deny' }` 隔離與雙端溢位／遮擋檢查）。
- **獨立唯讀「評審團 2.1」最終評分**：**94 / 100**（R1 81 → R2 89 → R3 終審 **94 / 100**，0 項 P0/P1/P2 阻礙；R105 / R110 / R099 / R127 / R053 / R130 / R132 / R203 全數 Pass）。
- **實機視口量測**：
  - 桌機 `1280×800`：`headerHeight: 44px`、`scrollHeight: 820px`、`shRatio: 1.02`、`overflowX: false`
  - 手機 `390×844` Tab 1：`headerHeight: 44px`、`scrollHeight: 844px`、`shRatio: 1.00`、`overflowX: false`
  - 手機 `390×844` Tab 3：`headerHeight: 44px`、`scrollHeight: 965px`、`shRatio: 1.14`、`overflowX: false`

## Beta 轉正待辦（不阻礙本輪首發）
- 摘除 `Beta` 轉正式版前，依 `AUDIT.md` 與 `languages.md` 補齊全部 18 語系 UI 外殼，並過 `PERSONA-QA.md` 實機測項（Safari / Android 主畫面、實機列印 PDF 與離線單檔驗證）。
- 法規年度複核日 `LAW_META.reviewDue = '2027-01-01'`（已實作過期低調黃條警示並維持開放試算）。

## 18 語系一句話自然簡介草稿（R040 · 對應 `tools/directory-names.json`）

| 語言 | 一句話自然簡介草稿 |
| --- | --- |
| `en` | Calculate Swedish LAS § 11 statutory employment notice (1–6 months by tenure) and 3-calendar-month apartment lease end dates in Sweden, 100% offline. |
| `zh-TW` | 試算瑞典《僱傭保護法》LAS 第 11 條 1–6 個月解僱預告期與住宅租約 3 個日曆月退租日（適用瑞典），附可列印瑞典文退租函與重疊租金估算。 |
| `zh-CN` | 计算瑞典《雇佣保护法》LAS 第 11 条 1–6 个月解雇预告期与公寓租约 3 个日历月退租日（适用瑞典），附可打印瑞典语退租信与重叠租金估算。 |
| `ja` | スウェーデンの雇用保護法（LAS 第11条・1〜6か月）の解雇予告期間と住居賃貸契約（3暦月・月末起算）の終了日を計算するオフライン対応ツール。 |
| `ko` | 스웨덴 고용보호법(LAS 제11조) 해고 예고 기간(1~6개월)과 아파트 임대 3역월 해지일을 계산하고 스웨덴어 해지 통지서를 출력합니다(스웨덴 전용). |
| `es` | Calcula el preaviso laboral sueco según LAS § 11 (1–6 meses) y los 3 meses naturales de preaviso de alquiler residencial en Suecia, 100 % sin conexión. |
| `pt` | Calcule o aviso prévio trabalhista sueco pela lei LAS § 11 (1–6 meses) e o prazo de 3 meses civis para encerrar aluguel residencial na Suécia, 100% offline. |
| `fr` | Calculez le préavis légal suédois LAS § 11 (1 à 6 mois) et le préavis locatif de 3 mois calendaires en Suède, avec modèle de résiliation prêt à imprimer. |
| `de` | Berechnet schwedische Kündigungsfristen nach LAS § 11 (1–6 Monate) sowie die 3-Kalendermonate-Frist für Wohnungsmietverträge in Schweden, komplett offline. |
| `it` | Calcola il preavviso lavorativo svedese secondo la legge LAS § 11 (1–6 mesi) e i 3 mesi di calendario per la disdetta dell’affitto in Svezia, 100% offline. |
| `ru` | Расчёт сроков увольнения по шведскому закону LAS § 11 (1–6 месяцев) и 3 календарных месяцев уведомления о расторжении аренды жилья в Швеции, офлайн. |
| `tr` | İsveç LAS § 11 yasal işten çıkış süresini (1–6 ay) ve konut kirası 3 takvim ayı fesih tarihini hesaplayın, çevrimdışı A4 fesih mektubu oluşturun (İsveç). |
| `ar` | احسب مهلة إنهاء العمل القانونية في السويد (LAS § 11 من شهر إلى 6 أشهر) وتاريخ انتهاء إيجار الشقة بثلاثة أشهر ميلادية مع خطاب فسخ جاهز للطباعة (السويد). |
| `hi` | स्वीडन के LAS § 11 वैधानिक नौकरी नोटिस (1–6 माह) और अपार्टमेंट लीज़ के 3 कैलेंडर माह समाप्ति तिथि की गणना करें, प्रिंट योग्य स्वीडिश पत्र के साथ (स्वीडन)। |
| `bn` | সুইডেনের LAS § 11 অনুযায়ী চাকরির নোটিশ (১–৬ মাস) ও বাসা ভাড়ার ৩ ক্যালেন্ডার মাস ছাড়ার তারিখ হিসাব করুন, অফলাইন ও প্রিন্টযোগ্য চিঠিসহ (সুইডেন)। |
| `id` | Hitung masa pemberitahuan kerja LAS § 11 Swedia (1–6 bulan) dan batas akhir sewa apartemen 3 bulan kalender di Swedia, lengkap dengan draf surat cetak A4. |
| `vi` | Tính thời hạn báo trước nghỉ việc theo luật LAS § 11 Thụy Điển (1–6 tháng) và hạn trả nhà 3 tháng dương lịch (áp dụng tại Thụy Điển), dùng ngoại tuyến. |
| `th` | คำนวณระยะเวลาแจ้งเลิกจ้างตามกฎหมาย LAS § 11 ของสวีเดน (1–6 เดือน) และวันสิ้นสุดสัญญาเช่าห้องพัก 3 เดือนปฏิทิน พร้อมแบบฟอร์มหนังสือบอกเลิกภาษาสวีเดน (สวีเดน) |

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:35:06.205Z
- **GitHub 儲存庫**：https://github.com/peterkuo/se-uppsagning（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/se-uppsagning/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs se-uppsagning --sync --queue` 投遞至 `webApps` 待合批收錄。
