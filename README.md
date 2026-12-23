# Executive Report Writer

上司・経営層・意思決定者に対して、**最初の数行で結論と相談事項（決めてほしいこと）が伝わり、図解と構造化データで一目で判断できるレポート・資料**を作成するための個人標準スキルです。

v2 では、構成・文章・図解の選び方（情報設計）に加えて、**HTML / PDF / スライドとして出力するときの見た目（ビジュアルデザイン）** を追加しました。デザインの方向性は **戦略コンサル王道（McKinsey / BCG 風：白地 × 濃紺 × 極細罫線・角丸なし）** です。配色、文字組み、余白、レイアウト 8 パターン、図形（SVG）、KPI ストリップ、Booktabs スタイルの表、グレーアウト強調グラフ、出力後のビジュアル QA までを扱い、経営会議にそのまま出せる仕上がりを目指します。

## 含まれるファイル

| ファイル | 内容 |
| :--- | :--- |
| `SKILL.md` | 本体スキル（Claude Code / Cursor / Codex / Grok Bot でそのまま利用可能）。セクション 3 にビジュアルデザイン規約の要約を内蔵しているため、単体でも使えます |
| `design-system.md` | 経営層向けビジュアルデザイン体系の詳細版（戦略コンサル王道のデザイン原則と禁止事項、カラーパレット、タイポグラフィ、ヘッダー・表紙、KPI ストリップ、Booktabs 表、図表（Exhibit）、レイアウト 8 パターン、ビジュアル QA チェックリスト） |
| `templates/executive-report-a4.html` | A4 レポート（HTML / PDF）の完成デザインテンプレート。マストヘッド、結論の帯、KPI ストリップ 4 列、判断ブロック＋Booktabs スタイルの選択肢比較表、寸法線付き SVG の Before / After シェブロン図、グレーアウト強調の横棒グラフ、ウォーターフォール、リスク表、次アクション表を収録（3 ページ） |
| `templates/executive-deck-16x9.html` | 16:9（1280×720）スライドの完成デザインテンプレート。表紙、エグゼクティブサマリー（KPI ストリップ 3 列）、選択肢比較、SVG 業務フロー Before / After、グレーアウト強調グラフ＋要点、ロードマップ＆次アクションの 6 枚。← → キーで移動でき、印刷で 1 スライド 1 ページの PDF になります |
| `templates/stakeholder-context.md` | 上司・経営層ごとの「相手プロファイル」1ページテンプレート |
| `templates/custom-instructions-compact.md` | ChatGPT Custom Instructions 向けの短縮版（1,500字以内） |

v4（2026-12-23）では、表紙を左 64% 白地 × 右 36% 濃紺の 2 分割にし、見出しに明朝体、本文に細めのゴシックを使って文字の階層をはっきりさせました。図表は紙面の 60〜70% を使う構成にし、シェブロンとロードマップを描き直し、強調色はコバルト 1 色に絞っています。

テンプレート内の数値・日付・担当はすべて例示用モデルデータです。注記はフッターの `※例示用モデルデータ` 1 か所だけにしています。実際の資料に使うときは実データと実出典に差し替えてください。

| 見本 | 内容 |
| :--- | :--- |
| `examples/executive-deck-16x9.pdf` | v4 の 16:9 スライド見本（6 枚） |
| `examples/executive-report-a4.pdf` | v4 の A4 レポート見本（3 ページ） |
| `examples/previews/` | 各スライド・各ページの PNG |

## 4つのモード

| モード | 用途 | 特徴 |
| :--- | :--- | :--- |
| **Mode A** | 30秒アップデート | チャット・メール向け。変化 / 重要度 / 依頼（誰が・何を・いつまで）＋保留詳細 |
| **Mode B**（既定） | 標準レポート / 決裁・相談メモ | 結論 → 相談事項（Yes/No・A/B/C＋公平な比較表＋期限）→ 図解 → 根拠 → リスク（可逆性）→ 次アクション。HTML / PDF では KPI ストリップ・SVG 図形・グレーアウト強調グラフで、戦略コンサル王道のデザインに仕上げる |
| **Mode C** | スライド資料・プレゼン構成 | ピラミッド原則ストーリーライン先行、2枚目単独サマリー、全見出し Action Title、各スライド図解設計＋ビジュアル設計（レイアウトパターン・KPI ストリップ・図形・グラフ） |
| **Mode D** | 提出前レッドチーム / 想定問答 | 「穴・矛盾・漏れ・過剰」の4観点で忖度なし批判＋経営層の突っ込み想定問答＋口頭ロールプレイ |

## 図解・ビジュアル化ルール

Mode B / C では文章だけで読ませず、論点に応じて図解・表・グラフを自動挿入します。

- 業務フロー・承認ルート・障害原因・Before/After → `flowchart`（HTML / スライドではシェブロンなどの SVG 図形）
- 意思決定分岐 → `flowchart`（意思決定ツリー）＋ 比較表
- 関係者・システム連携 → `sequenceDiagram`
- スケジュール・マイルストーン → `gantt`（HTML / スライドではフェーズ図形＋マイルストーン）
- 優先度・トレードオフの2軸整理 → `quadrantChart`（HTML / スライドでは 2×2 マトリクス図形）
- 主要指標 → KPI ストリップ（罫線で区切った横一列。Markdown では KPI サマリー表）
- 定量根拠 → グレーアウト強調グラフ（比較対象はグレー、伝えたい 1 本だけアクセント色）

## デザインの要点（戦略コンサル王道）

- **角丸・バッジなし**：すべての要素は直角。ピル型バッジ（`推奨` `可逆` `判断待ち` など）、囲みカード、進捗バー、影、グラデーションは使いません。
- **罫線と余白で構成**：セクションを箱で囲まず、極細のヘアライン（0.5px / 1px / 1.5px）と余白で区切ります。
- **配色**：白地 `#FFFFFF`、基調の濃紺 `#051C2C`、アクセントはコバルトブルー `#003A70` の 1 色、本文 `#1E242B`、補助 `#5B6770`、比較対象のグレー `#C2CBD4`。警告インク `#8C1D18` は目標未達・不可逆など重大箇所の文字か細い線だけに使います。
- **KPI ストリップ**：上下の罫線で挟んだ横一列を縦ヘアラインで分け、大きな数値と差分を示します。
- **表**：Booktabs スタイル（上・下の濃紺罫線、縦罫線なし、白背景のヘッダー）。推奨案の行は淡い背景＋左のコバルト線。
- **図表**：図表番号・タイトル・単位・出所を付け、プロセス図には寸法線、グラフには引き出し線の注釈を添えます。
- **文字**：日本語ゴシック体、数値は tabular-nums。
- **ビジュアル QA**：出力後にスクリーンショットや PDF を画像化して、角丸・バッジの残り、はみ出し、重なり、不自然な折り返し、数字の不一致を確認します。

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
