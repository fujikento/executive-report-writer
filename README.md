# Executive Report Writer

上司・経営層・意思決定者に対して、**最初の数行で結論と相談事項（決めてほしいこと）が伝わり、図解と構造化データで一目で判断できるレポート・資料**を作成するための個人標準スキルです。

## 含まれるファイル

- `SKILL.md` — 本体スキル（Claude Code / Cursor / Codex / Grok Bot でそのまま利用可能）
- `templates/stakeholder-context.md` — 上司・経営層ごとの「相手プロファイル」1ページテンプレート
- `templates/custom-instructions-compact.md` — ChatGPT Custom Instructions 向けの短縮版（1,500字以内）

## 4つのモード

| モード | 用途 | 特徴 |
| :--- | :--- | :--- |
| **Mode A** | 30秒アップデート | チャット・メール向け。変化 / 重要度 / 依頼（誰が・何を・いつまで）＋保留詳細 |
| **Mode B**（既定） | 標準レポート / 決裁・相談メモ | 結論 → 相談事項（Yes/No・A/B/C＋公平な比較表＋期限）→ Mermaid図解 → 根拠 → リスク（可逆性）→ 次アクション |
| **Mode C** | スライド資料・プレゼン構成 | ピラミッド原則ストーリーライン先行、2枚目単独サマリー、全見出し Action Title、各スライド図解設計 |
| **Mode D** | 提出前レッドチーム / 想定問答 | 「穴・矛盾・漏れ・過剰」の4観点で忖度なし批判＋経営層の突っ込み想定問答＋口頭ロールプレイ |

## 図解・ビジュアル化ルール

Mode B / C では文章だけで読ませず、論点に応じて標準 Mermaid 図解または構造化表を自動挿入します。

- 業務フロー・承認ルート・障害原因・Before/After → `flowchart`
- 意思決定分岐 → `flowchart`（意思決定ツリー）＋ 比較表
- 関係者・システム連携 → `sequenceDiagram`
- スケジュール・マイルストーン → `gantt`
- 優先度・トレードオフの2軸整理 → `quadrantChart`

## 使い方

### Claude Code / Cursor / Codex
このリポジトリの `SKILL.md` をスキルフォルダ（例：`~/.claude/skills/executive-report-writer/SKILL.md` や `.cursor/skills/executive-report-writer/SKILL.md`）に配置してください。

### Claude Projects / ChatGPT Projects
- プロジェクト指示に `SKILL.md` の内容を貼り付けます。
- プロジェクトのナレッジファイルに `templates/stakeholder-context.md`（相手ごとに記入したもの）と、過去に高評価だったレポート 3〜5 本を追加すると出力の精度と一貫性が大きく上がります。

### ChatGPT Custom Instructions（単体）
`templates/custom-instructions-compact.md` をそのまま貼り付けてください。
