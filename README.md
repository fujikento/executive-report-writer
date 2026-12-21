# Executive Report Writer

上司・経営層・意思決定者に対して、**最初の数行で結論と相談事項（決めてほしいこと）が伝わり、図解と構造化データで一目で判断できるレポート・資料**を作成するための個人標準スキルです。

v2 では、構成・文章・図解の選び方（情報設計）に加えて、**HTML / PDF / スライドとして出力するときの見た目（ビジュアルデザイン）** を追加しました。配色、文字組み、余白、レイアウト 8 パターン、図形（SVG）、KPI カード、グレーアウト強調グラフ、出力後のビジュアル QA までを扱い、経営層にそのまま出せる仕上がりを目指します。

## 含まれるファイル

| ファイル | 内容 |
| :--- | :--- |
| `SKILL.md` | 本体スキル（Claude Code / Cursor / Codex / Grok Bot でそのまま利用可能）。セクション 3 にビジュアルデザイン規約の要約を内蔵しているため、単体でも使えます |
| `design-system.md` | 経営層向けビジュアルデザイン体系の詳細版（カラーシステム、タイポグラフィ、余白・グリッド、レイアウト 8 パターン、図形・SVG、KPI カード、グラフ、表、ビジュアル QA チェックリスト） |
| `templates/executive-report-a4.html` | A4 レポート（HTML / PDF）の完成デザインテンプレート。結論ボックス、KPI カード 4 枚、判断ボックス＋選択肢比較表、SVG の Before / After シェブロン図、グレーアウト強調の横棒グラフ、ウォーターフォール、リスク表、次アクション表を収録（3 ページ） |
| `templates/executive-deck-16x9.html` | 16:9（1280×720）スライドの完成デザインテンプレート。表紙、エグゼクティブサマリー（KPI カード 3 枚）、選択肢比較、SVG 業務フロー Before / After、グレーアウト強調グラフ＋要点、ロードマップ＆次アクションの 6 枚。← → キーで移動でき、印刷で 1 スライド 1 ページの PDF になります |
| `templates/stakeholder-context.md` | 上司・経営層ごとの「相手プロファイル」1ページテンプレート |
| `templates/custom-instructions-compact.md` | ChatGPT Custom Instructions 向けの短縮版（1,500字以内） |

テンプレート内の数値・日付・担当はすべて `[サンプルデータ]` / `[例]` です。実際の資料に使うときは実データに差し替えてください。

## 4つのモード

| モード | 用途 | 特徴 |
| :--- | :--- | :--- |
| **Mode A** | 30秒アップデート | チャット・メール向け。変化 / 重要度 / 依頼（誰が・何を・いつまで）＋保留詳細 |
| **Mode B**（既定） | 標準レポート / 決裁・相談メモ | 結論 → 相談事項（Yes/No・A/B/C＋公平な比較表＋期限）→ 図解 → 根拠 → リスク（可逆性）→ 次アクション。HTML / PDF では KPI カード・SVG 図形・グレーアウト強調グラフで仕上げる |
| **Mode C** | スライド資料・プレゼン構成 | ピラミッド原則ストーリーライン先行、2枚目単独サマリー、全見出し Action Title、各スライド図解設計＋ビジュアル設計（レイアウトパターン・KPI カード・図形・グラフ） |
| **Mode D** | 提出前レッドチーム / 想定問答 | 「穴・矛盾・漏れ・過剰」の4観点で忖度なし批判＋経営層の突っ込み想定問答＋口頭ロールプレイ |

## 図解・ビジュアル化ルール

Mode B / C では文章だけで読ませず、論点に応じて図解・表・グラフを自動挿入します。

- 業務フロー・承認ルート・障害原因・Before/After → `flowchart`（HTML / スライドではシェブロンなどの SVG 図形）
- 意思決定分岐 → `flowchart`（意思決定ツリー）＋ 比較表
- 関係者・システム連携 → `sequenceDiagram`
- スケジュール・マイルストーン → `gantt`（HTML / スライドではフェーズ図形＋マイルストーン）
- 優先度・トレードオフの2軸整理 → `quadrantChart`（HTML / スライドでは 2×2 マトリクス図形）
- 主要指標 → KPI カード（Markdown では KPI サマリー表）
- 定量根拠 → グレーアウト強調グラフ（比較対象はグレー、伝えたい 1 本だけアクセント色）

## デザインの要点

- **配色**：Consulting Navy（`#0F2537` ＋ アクセント `#1D4ED8` 1 色 ＋ グレー）。状態色（緑・橙・赤）は意味があるときだけ使います。代替として Minimal Charcoal も用意しています。
- **文字**：日本語ゴシック体、数値は tabular-nums。最小サイズはスライド 12pt、A4 9.5pt。
- **図形優先**：手順はシェブロン、状態はピル型バッジ、結論は左アクセントバー付きコールアウト。
- **ビジュアル QA**：出力後にスクリーンショットや PDF を画像化して、はみ出し・重なり・数字の不一致を確認します。

## プレビューと PDF 出力

テンプレートをブラウザで開くと、そのまま見た目を確認できます。PDF は headless Chrome で出力できます。

```bash
# A4 レポート PDF
google-chrome --headless --no-pdf-header-footer   --print-to-pdf=executive-report-a4.pdf templates/executive-report-a4.html

# 16:9 スライド PDF（1 スライド 1 ページ）
google-chrome --headless --no-pdf-header-footer   --print-to-pdf=executive-deck-16x9.pdf templates/executive-deck-16x9.html

# ビジュアル QA 用に PDF を PNG 画像化（poppler-utils）
pdftoppm -png -r 120 executive-report-a4.pdf preview-a4
pdftoppm -png -r 96  executive-deck-16x9.pdf preview-deck
```

ブラウザの印刷ダイアログから保存する場合は、「背景のグラフィック」を有効にしてください。スライドは `templates/executive-deck-16x9.html#3` のように URL の末尾で開始スライドを指定できます。

## 使い方

### Claude Code / Cursor / Codex
このリポジトリの `SKILL.md` をスキルフォルダ（例：`~/.claude/skills/executive-report-writer/SKILL.md` や `.cursor/skills/executive-report-writer/SKILL.md`）に配置してください。`design-system.md` と `templates/` も同じフォルダに置くと、詳細なデザイン規約と完成テンプレートを参照して HTML / PDF / スライドを仕上げられます。

### Claude Projects / ChatGPT Projects
- プロジェクト指示に `SKILL.md` の内容を貼り付けます。
- プロジェクトのナレッジファイルに `design-system.md`、`templates/` の各ファイル、`templates/stakeholder-context.md`（相手ごとに記入したもの）と、過去に高評価だったレポート 3〜5 本を追加すると出力の精度と一貫性が大きく上がります。

### ChatGPT Custom Instructions（単体）
`templates/custom-instructions-compact.md` をそのまま貼り付けてください。
