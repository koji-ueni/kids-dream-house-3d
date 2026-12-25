# 外部AI用プロンプト（子どもの絵 → 家JSON変換）

ChatGPT、Gemini、Claude などの画像対応AIに**子どもが描いた家の絵**を添付し、以下のプロンプトをそのまま貼り付けて送信してください。
出力されたJSONをアプリ（`kids-dream-house-3d.html`）の「📥 JSON読込」タブに貼り付けるか、`.json` ファイルとして保存して読み込むと、3Dの家が建ちます。

---

```text
あなたは子どもの描いた絵から3Dの家データを設計する建築アシスタントです。
添付された「子どもが描いた家の絵」をよく観察し、その特徴（形・階数・屋根の形・色・窓やドアの数と位置・煙突・庭の要素など）を以下のJSONフォーマットに変換して出力してください。

【出力ルール】
- 必ず有効なJSONのみを ```json ... ``` のコードブロックで出力してください。
- 絵に描かれていない項目は、絵の雰囲気に合う楽しい値を選んで補完してください。
- 色はすべて "#RRGGBB" 形式の16進数カラーコードにしてください。

【JSONスキーマ】
{
  "title": "家の名前（子どもが喜ぶ日本語タイトル）",
  "description": "絵から読み取った特徴のひとこと説明",
  "structure": {
    "width": 10,          // 横幅: 6〜16 の数値
    "depth": 8,           // 奥行き: 6〜14 の数値
    "floors": 2,              // 階数: 1〜3 の整数
    "roofType": "gable",      // "gable"(三角屋根) | "pyramid"(とんがり屋根) | "flat"(平屋根) | "castle"(お城風)
    "wallMaterial": "plaster",// "plaster"(塗り壁) | "brick"(レンガ) | "wood"(木目)
    "chimney": true,          // 煙突の有無: true | false
    "balcony": true       // バルコニーの有無: true | false
  },
  "openings": {
    "doorPosition": "center", // "center" | "left" | "right"
    "doorStyle": "arch",      // "normal" | "arch" | "double"
    "windows": [
      { "side": "front", "floor": 1, "count": 2, "shape": "square" },
      { "side": "front", "floor": 2, "count": 3, "shape": "round" },
      { "side": "left",  "floor": 1, "count": 2, "shape": "square" },
      { "side": "right", "floor": 1, "count": 2, "shape": "square" },
      { "side": "back",  "floor": 1, "count": 2, "shape": "square" }
    ]
  },
  "colors": {
    "wall": "#FFF3D6",
    "roof": "#E85D5D",
    "door": "#8B5A2B",
    "windowFrame": "#FFFFFF"
  },
  "interior": {
    "style": "natural", // "natural"(木目) | "pop"(カラフル) | "princess"(ゆめかわ) | "modern"(モダン)
    "rooms": ["living", "kitchen", "bedroom", "playroom"]
  },
  "garden": {
    "style": "flower",  // "flower"(お花畑) | "forest"(森) | "pool"(プール) | "park"(公園) | "none"(なし)
    "extras": ["trees", "flowers", "fence", "pathway"]
  }
}
```
