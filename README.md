# washi-theme（和紙テーマ）

Claude の見た目を変えるカスタムテーマです。長い時間見ても目が疲れにくく、文字が読みやすいことを重視しています。

## できること

- **和紙の配色**：生成り色の紙に墨の文字。真っ白・真っ黒を使わず、ライトモードとダークモードの両方に対応しています。
- **読みやすい文字**：会話の文字を少し大きく、行間を広めにしています。
- **冬景色の背景**：雪山と針葉樹の景色です。5時間の枠・週の枠のうち多いほうの使用量に合わせて、雪の量が11段階で増えます（100%で吹雪）。
- **80%の通知**：どちらかの枠が80%を超えると、一度だけ小さな通知が出ます。
- `/washi-snow 100`：雪の量を1分間だけ試せます（`/washi-snow 0` ですぐ元に戻ります）。
- `/washi-check`：テーマが反映されているか確かめられます。

色と背景が表示されるのは、Claude のデスクトップアプリとスマホアプリです。

## インストール

このリポジトリは非公開（Private）です。インストールするパソコンでは、GitHub へのログイン設定（`gh auth login` のあとに `gh auth setup-git`、または SSH キー）を先に済ませてください。

ターミナルの Claude Code の入力欄で：

```
/plugin install washi-theme --marketplace kousakushanben-art/washi-theme
```

シェル（コマンドライン）から：

```bash
claude plugin install washi-theme --marketplace kousakushanben-art/washi-theme
```

デスクトップアプリで `/plugin` が使えない場合：入力欄の横の「+」→「Plugins」→「Add marketplace」で `kousakushanben-art/washi-theme` を追加し、「Add plugin」から washi-theme を選びます。

最初に `Add marketplace?` と聞かれたら `y`、次に入れる範囲（user が先頭）を Enter で選ぶと完了です。
