# Executive Report Writer 3.3.0

経営報告・決裁メモを横型16:10（標準提案書）、A4、横型16:9のPDFに変換します。AIは内容を整理し、配布版に含まれる共通プログラムが10項目の順番、書体、余白、図表、改ページを決めます。**同じ版・同じ承認済みJSON・同じ形式**が再現の単位です。別のAIに原文から要約し直させると、表現や分量は変わります。

## 最初の1枚を作る

標準は経営会議向けの横型提案書（16:10）です。「見本を試す」で受注承認の見直しを題材にした6ページを開けます。要旨では現状と試算、推奨案と期限を並べ、続くページで選択肢、業務フローと根拠、リスクと実施日程、残る決定事項を示します。

1. リポジトリ一式のZIPを展開し、[index.html](index.html) をローカルのChromeで開きます。右上にオフライン対応と表示されます。GitHubのソース表示では動作しません。
2. 「見本を試す」でサンプルを確認します。別の形式に切り替えるには16:10、A4、16:9のいずれかを選び、「確認してPDFを作成」を押します。
3. 「AI用の指示文をコピー」で取得した指示文を、利用が認められたAIに報告材料と一緒に渡します。返ってきたJSONを貼り付けるかファイルを開きます。機密情報は組織のルールに従って扱ってください。
4. 「確認してPDFを作成」を押し、検査結果、結論、数値の根拠、編集メモまで確認します。プレビューが表示されない環境でも「PDFを保存」で開けます。
5. 再配布時は版番号と承認済みJSONを共有してください。PDF照合番号が異なるときは内容・配布版・形式を照合します。元のメモだけでの完全一致は保証しません。

ブラウザアプリは入力をサーバーに送信しません。コピーした指示文から先のAIサービスへの入力は利用者の操作です。サンプルの企業・数値は架空です。

## AIに組み込む場合

見出しは `messages` に4文入れます。最初の文で変化を示し、次に根拠、実行内容、残る判断を順に示してください。見出しの数字もKPI参照で指定します。図の意味は `relation` に設定します。選択基準は[図解と文字組み](design-system.md)にまとめています。

| 環境 | 経路 |
|---|---|
|ファイルと実行機能のあるAI|ディレクトリ一式を同じ階層のまま利用し、[SKILL.md](SKILL.md) の手順で生成|
|チャットのみのAI|[共通指示文](templates/custom-instructions-compact.md) を渡してJSONを受け取り、アプリへ貼り付け|
|定型処理|[入力例](examples/report.json) のキーを維持し、下記CLIで出力|

旧版の短縮指示文を登録済みの場合は、3.3.0の指示文に更新してください。旧HTMLの2つの入口も共通アプリを開きます。旧版の編集可能な見本は[更新前のコミット](https://github.com/fujikento/executive-report-writer/tree/1c15da22c927af52e516b7509024e50547343e3b)に残っています。正式提出物はPDFです。手動の再組版やPowerPointへの再変換は同一性の対象外です。

## コマンドライン

Node.js 22以降を使用します。追加のパッケージのインストールは不要です。入力に `-` を指定すると標準入力から読み取ります。生成先の既存ファイルは上書きしません。

```sh
node scripts/cli.js examples/report.json proposal proposal.pdf
node scripts/cli.js examples/report.json a4 report.pdf
node scripts/cli.js examples/report.json deck deck.pdf
node scripts/portable.js Executive-Report-Writer.html
```

4行目は同じ画面、指示文、フォント、ライセンスとプログラムを1つのHTMLにまとめます。生成されたHTMLは単体で配布できます。CLIは照合用に入力ID、出力のSHA-256、各ページの項目番号を標準出力へ返します。版が異なる入力は受け付けません。更新は旧版のファイルに上書きせず、配布版一式を交換します。

## 品質基準

| 対象 | 合格条件 |
|---|---|
|デザイン|未知の指定を拒否し、基準PDFとバイト単位で照合|
|テンプレート|横型2種、A4、旧URL、単体HTMLとCLIが同一コードを使用|
|フォント|同梱書体の一致と使用文字の有無を確認|
|構成|必須10項目と順番を検査。確認点・保留詳細・編集メモを分離|
|図解|工程、比較表、指標、横棒を固定部品で描画。数値はIDから展開|
|文字量|固定枠の長さを検査し、表の継続ページで見出しを再掲|
|検査|無効データや領域の重複は出力を停止。失敗後に前のPDFを保存させない|
|版管理|入力版、固定配布物、基準PDF、変更時の自動検査を照合|

[組版の詳細](design-system.md) と [テスト](tests/report.test.js) を参照してください。数値の出所、日程の正しさ、AIが作成した文章の意味や公開範囲は人が確認します。標準書体は日本語・英数字を主対象とします。

## 検証と再配布

```sh
shasum -a 256 -c SHA256SUMS
node --test tests/report.test.js
.done/check
```

[配布物一覧](SHA256SUMS) は実行ファイル・入力例・説明と依存素材の照合に使います。PDFを発行する最初の1回は形式ごとに見本を再生成し、基準と一致しているかを検査します。開発時はレイアウト変更を別バージョンに分け、3形式の全ページを確認してから基準値を更新します。

- [jsPDF 4.2.1](https://www.npmjs.com/package/jspdf/v/4.2.1) の配布用UMDを同梱しています。[MITライセンス](assets/jsPDF-LICENSE.txt)と配布物内の各ライセンスに従います。
- [Zen Kaku Gothic New](https://github.com/google/fonts/tree/main/ofl/zenkakugothicnew) は Medium と Bold。Git blob は `032369d12a6955aeba2bb2ae07ca8d7359660c4c` と `e8143e657afdb0a74da509cb07e007592105d271` です。[ライセンス](assets/OFL.txt)
- [Zen Old Mincho](https://github.com/google/fonts/tree/main/ofl/zenoldmincho) は Bold。Git blob は `7eaaeee9edb9f2bbbfd64568f6fdb2691885e71e` です。[ライセンス](assets/ZenOldMincho-OFL.txt)
- [Lato](https://github.com/google/fonts/tree/main/ofl/lato) は Bold。Git blob は `1d23c7066e095b5bff2c373d4064dc4f33659783` です。[ライセンス](assets/Lato-OFL.txt)
- 表紙の幾何図形は [描画コード](assets/cover.js) からPDF内に直接描きます。本文の図表も拡大でき、文字は検索できます。
