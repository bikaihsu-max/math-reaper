# 高中數學觀念資料庫 Schema（v2 分單元模組架構）

本資料庫以 108 課綱為骨幹、依課本單元編排，所有定義、定理、公式與例題均以標準數學語言重新撰寫，便於未來跨平台 App 上架與擴充至全 10 冊。

## 檔案結構
- `curriculum_108_hs.json`：108 課綱高中 10～12 年級條目與全 10 冊單元目錄。
- `math1/u01.json` ～ `math1/u11.json`：**數學 1**（高一上必修）全 11 單元分單元 JSON 題庫（共 99 筆觀念）。
- `math2/u01.json` ～ `math2/u12.json`：**數學 2**（高一下必修）全 12 單元分單元 JSON 題庫（共 101 筆觀念）。
- `math3a/u01.json` ～ `math3a/u10.json`：**數學 3A**（高二上數 A）全 10 單元分單元 JSON 題庫（共 91 筆觀念）。
- `math3b/u01.json` ～ `math3b/u07.json`：**數學 3B**（高二上數 B）全 7 單元分單元 JSON 題庫（共 63 筆觀念）。
- `math4a/u01.json` ～ `math4a/u10.json`：**數學 4A**（高二下數 A）全 10 單元分單元 JSON 題庫（共 96 筆觀念）。
- `math4b/u01.json` ～ `math4b/u08.json`：**數學 4B**（高二下數 B）全 8 單元分單元 JSON 題庫（共 62 筆觀念）。
- `math_jia_1/u01.json` ～ `math_jia_1/u06.json`：**選修數學甲（上）**（高三選修數甲）全 6 單元分單元 JSON 題庫（共 61 筆觀念）。
- `math_jia_2/u01.json` ～ `math_jia_2/u07.json`：**選修數學甲（下）**（高三選修數甲）全 7 單元分單元 JSON 題庫（共 68 筆觀念）。
- `math_yi_1/u01.json` ～ `math_yi_1/u06.json`：**選修數學乙（上）**（高三選修數乙）全 6 單元分單元 JSON 題庫（共 50 筆觀念）。
- `math_yi_2/u01.json` ～ `math_yi_2/u05.json`：**選修數學乙（下）**（高三選修數乙）全 5 單元分單元 JSON 題庫（共 40 筆觀念）。
- `*_all.json`（全 10 冊）：由驗證腳本 `scripts/validate_db.mjs` 自動驗證 KaTeX 語法後彙整之整冊單檔資料庫。

## 單筆觀念卡欄位說明
| 欄位 | 型別 | 說明 |
| :--- | :--- | :--- |
| `id` | string | 唯一編號，對齊《題庫編碼規範》v0.11：`CON-年級科目-學期-單元-流水號`（如 `CON-10-1-U01-01`、`CON-12P-1-U01-01`） |
| `bookId` / `book` | string | 冊別代碼與顯示名稱（如 `math1` / `數學 1`、`math_jia_1` / `選修數學甲（上）`） |
| `track` | string[] | 分流標籤：`必修`、`數A`、`數B`、`選修數甲`、`選修數乙` |
| `unitNumber` / `unitTitle` | number / string | 單元編號與名稱 |
| `section` | string | 小節名稱 |
| `curriculumCodes` | string[] | 對應 108 課綱學習內容代碼（如 `N-10-1`、`F-12甲-1`） |
| `category` | string | 類型：`定義`、`定理`、`公式`、`性質`、`專有名詞`、`方法` |
| `name` / `enName` | string | 中文與英文標準名稱（中文名稱亦支援 `$...$` KaTeX 行內數學式） |
| `symbol` | string | 代表性符號或核心公式（純 LaTeX，不含 `$`） |
| `statement` | string | 嚴謹數學敘述（行內數學式以 `$...$` 包裹） |
| `conditions` | string | 適用前提／限制條件（觀念防雷核心） |
| `explanation` | string | 白話觀念補充 |
| `example` | string | 原創標準範例 |
| `pitfall` | string | 常見迷思與考試陷阱 |
| `importance` | 1 \| 2 \| 3 | 重要度（3＝核心必考） |
| `quiz` | object | 內建自動出題素材：`mcq*`（選擇題）、`cloze*`（條件填空）、`tf*`（觀念抓錯是非題） |
