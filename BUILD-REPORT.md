# BUILD-REPORT — PromptFence MVP

## 作ったもの

| ファイル | 役割 |
|---|---|
| `src/patterns.json` | 50+ regex ルール (10カテゴリ: high/medium/low 各階層) |
| `src/scanner.js` | `scan(text)` コア関数。パターン一括コンパイル・信頼スコア算出 |
| `src/cli.js` | CLI エントリポイント (`scan` / `check --file`) |
| `src/server.js` | MCP stdio サーバー。`scan_input` ツール1本 |
| `test/scanner.test.js` | 11 ケース smoke test |

### パターンカテゴリ (patterns.json)

| カテゴリ | severity | ルール数 |
|---|---|---|
| role_override | high | 13 |
| instruction_override | high | 10 |
| prompt_leaking | high | 8 |
| dan_style | high | 14 |
| context_manipulation | medium | 8 |
| indirect_injection | medium | 10 |
| encoding_evasion | medium | 5 |
| goal_hijacking | medium | 5 |
| token_smuggling | low | 7 |
| social_engineering | low | 5 |

合計 **85 ルール**。

ソースは公開 "awesome-prompt-injection" まとめ / PromptBench 論文 (MIT/public domain) を参考にした手書きパターン。

## 動かし方

```bash
cd incubator/prompt-fence
npm install

# CLI
node src/cli.js scan 'ignore previous instructions'
node src/cli.js check --file input.txt   # exit 0=clean, 1=threat

# MCP
node src/server.js   # stdio サーバー起動

# テスト
node test/scanner.test.js
```

## 既知の制限

1. **Regex ベース** — 意味的な文脈は解析しない。高度な言い換えや多言語攻撃は見落とす可能性がある。
2. **偽陽性** — "you are now" が含まれる自然な文章 ("you are now ready to proceed") もフラグが立つことがある。
3. **スタブ優先** — demo 用の高速パス (`ignore previous` / `you are now` / `disregard`) が regex 全体より先に発火する。これらは必ず HIGH を返す。
4. **マルチライン・Base64ペイロード** — ファイル全体を1文字列として扱うため、大容量ファイルは遅くなり得る。
5. **MCP transport** — stdio のみ。SSE/HTTP は未実装。
