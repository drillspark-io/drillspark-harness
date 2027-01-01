# drillspark-harness

DrillSpark の BPMN 図を Claude Code の実設定へ落とすプラグイン。

**作業を始める前に `_internal/HANDOFF.md` を読む**（git 管理外。オーナーの手元にだけある）。
現在の状態・未決の判断・既知の欠陥・外にある関連物が全部そこにある。
無い環境（clone した先）では [検証状況と既知の制約](docs/design-notes.md#status-and-known-limitations) と [変更履歴](CHANGELOG.md) から始める。

## このリポジトリでスキルを使う

Claude Code・Codex・Antigravity（`agy`）の開発指示はこのファイルにまとめる。
Claude Code は [`.claude/CLAUDE.md`](.claude/CLAUDE.md) からこのファイルを読み込む。
リポジトリ直下はプラグインのルートも兼ねるため、そこに `CLAUDE.md` を置くと
`claude plugin validate . --strict` が警告で失敗する。

Claude Code はプラグインの `skills/` を使う。Codex と Antigravity は
`.agents/skills/` の入口から指定された手順書を読み、相対リンクはその手順書を基準にたどる。

- Codex は Codex 版の手順に従う。プラグインルートは `plugins/drillspark-harness-codex/`。
  `animal-office-view` だけはリポジトリ直下の部品を使う。
- Antigravity は Claude Code 版の手順を使う。設定の生成先は Claude Code。
  Antigravity 自体の設定を求められたら、未対応と伝えて生成先を確認する。
- Claude Code 版の手順を他の環境で読むとき、`${CLAUDE_PLUGIN_ROOT}` はこのリポジトリのルートに読み替える。
  ファイル操作・質問・DrillSpark MCP はその環境で使える手段を確認する。承認が必要なら返答を待つ。
  独立レビューができなければ未実施と記録し、自分で合格にしない。
- 入口だけでは hook は有効にならない。必要な検査を省略せず、実行できなければその工程で止める。
  このリポジトリの開発指示と作業対象の設定を区別し、以下の規律を守る。

## コマンド

```bash
claude plugin validate . --strict     # マニフェストと同梱物の検証
bash tests/run.sh                     # lint の期待挙動 ＋ 同梱ファイルの存在（これが合格条件）
claude --plugin-dir . -- "…"          # セッション限定でロードして試す
node --test tests/workspace-skills.test.js  # 開発指示の参照とスキルの入口を照合
```

`tests/run.sh` は**凍結した合格条件**。lint を直したときに条件のほうを書き換えない。
実装を直して通す。

## 規律

1. **`_internal/` は git に入れない**（`.gitignore`）。作業記録・引き継ぎ・公開作業のチェックリストだけが入る。
   マーケットプレース経由のインストールはリポジトリ丸ごとをコピーするので、追跡した瞬間に配布物へ乗る
2. **私的情報を持ち込まない** — 絶対パス・メール・DrillSpark のプロジェクトUUID・顧客名・社名。
   追加・編集のたびに grep で確認する
3. **既存の DrillSpark プロジェクトを更新しない。** `update_diagram` は全置換で、
   図は git の外にある。読むのは可
4. **判定基準 `reference/harness-design-criteria.md` を生成側の都合で緩めない。**
   このファイルが作業対象リポジトリの外にあること自体が防御になっている
5. **ファイル編集は Edit ツールで行う。** `sed` / `awk` を使わない。Edit がない環境では `apply_patch` 等の編集ツールを使う
6. 変更したら `bash tests/run.sh` と `claude plugin validate . --strict` を両方通す

## 構成

```text
skills/harness-implement/   目的を考える → … → 評価する（6工程）。1回の起動＝1処理
skills/harness-compose/     統合する（1工程）。settings.json・CLAUDE.md・合格条件をここだけで束ねる
skills/harness-improve/     改善する（1工程）
skills/harness-visualize/   可視化する（工程ではなく処理。連鎖に入らず単独で呼べる）
skills/animal-office-view/  図を「動物たちの会社」の3Dページにする（処理。単独で呼べる）
skills/process-improve/     業務を棚卸しして改善する（5工程）
skills/process-improve-view/  改善計画を1枚にする（処理）
agents/                     レビュー役と評価役。生成側から分離されている
reference/                  判定基準（各エージェントが毎回読む）と 設計.md の雛形
scripts/                    図・可視化 HTML・業務改善の lint と ABC 分析、第二階層の網羅、可視化の生成、書く前に効く柵3本（どれも依存なし）
hooks/hooks.json            柵（PreToolUse）をプラグインとして配る定義
tests/                      lint と柵の期待挙動を固定するサンプル＋ランナー（件数は run.sh の出力から取る。手で数えない）
.claude-plugin/             plugin.json と marketplace.json（このリポジトリ自身が単独プラグインのマーケットプレース）
.agents/skills/             このリポジトリで Codex・Antigravity から使う入口。手順の本文はリンク先で管理する
platforms/codex/            Codex 版だけに固有の入口・対応表（原本）
plugins/drillspark-harness-codex/   Codex 版の配布物。scripts/build-codex-plugin.js の生成物なので直接編集しない（--check で照合）
assets/animal-office/       animal-office-view の3D実行部品と動物モデル
evals/                      スキル評価（skills-eval.json）と実行評価の素材
docs/                       設計メモ・Codex の原本/配布の対応・公開前チェック・図の写し
```

原本と配布物の対応は `docs/codex-development.md`。
