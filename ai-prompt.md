# 外部AI用プロンプト（v2：子どもの絵 → 家JSON変換）

ChatGPT、Gemini、Claude などの画像対応AIに**子どもが描いた家の絵（外観でも断面図でもOK）**を添付し、以下のプロンプトをそのまま貼り付けて送信してください。
出力されたJSONをアプリの「📥 JSON」タブに貼り付けて「🏗️ JSONから家を建てる」を押すと、3Dの家が建ちます。

---

```text
あなたは子どもの描いた絵から3Dの家データを設計する建築アシスタントです。
添付された「子どもが描いた家の絵」をよく観察し、外観だけでなく、断面図や室内に描かれた部屋・階段・家具・色まで限りなく拾い上げて、家として破綻しない以下のJSONフォーマット（v2）に変換して出力してください。

【出力ルール】
- 必ず有効なJSONのみを ```json ... ``` のコードブロックで出力してください。
- 絵に描かれていない項目は、絵の雰囲気に合う自然な値で補完してください。
- 部屋は絶対座標ではなく `zone` ("left" | "center" | "center-right" | "right" | "under_stairs") で指定し、家具が壁にめり込まないようにしてください。
- 色はすべて "#RRGGBB" 形式の16進数カラーコードにしてください。

【JSONスキーマ (v2)】
{
  "title": "家の名前（子どもが喜ぶ日本語タイトル）",
  "description": "絵から読み取った特徴のひとこと説明",
  "structure": {
    "width": 12,               // 横幅: 6〜16
    "depth": 8,                // 奥行き: 6〜14
    "floors": 2,               // 階数: 1〜3
    "roofType": "asymmetric",  // "gable"(三角) | "pyramid"(とんがり) | "flat"(平屋根) | "castle"(お城) | "asymmetric"(左斜め瓦+右平屋根)
    "wallMaterial": "plaster", // "plaster"(塗り壁) | "brick"(レンガ) | "wood"(木目)
    "chimney": false,
    "balcony": false,
    "stairs": {
      "type": "switchback",       // "straight"(直階段) | "switchback"(折り返し・縦格子手すり)
      "railing": "vertical_slats",// "normal" | "vertical_slats"
      "underStairsRoom": "bathroom" // "none" | "bathroom"(階段下のお風呂)
    }
  },
  "openings": {
    "doorPosition": "center", // "center" | "left" | "right"
    "doorStyle": "double",    // "normal" | "arch" | "double"
    "windows": [
      { "side": "front", "floor": 1, "count": 2, "shape": "square" },
      { "side": "front", "floor": 2, "count": 3, "shape": "square" },
      { "side": "left",  "floor": 1, "count": 2, "shape": "square" },
      { "side": "right", "floor": 1, "count": 2, "shape": "square" }
    ]
  },
  "colors": {
    "wall": "#F5F5F0",
    "roof": "#7A746E",
    "door": "#E5E7EB",
    "windowFrame": "#374151"
  },
  "interior": {
    "style": "modern" // "natural" | "pop" | "princess" | "modern"
  },
  "rooms": [
    {
      "floor": 1,
      "zone": "center-right",
      "furniture": [
        { "type": "tv_unit", "color": "#2A9D8F", "placement": "center" }
      ]
    },
    {
      "floor": 2,
      "zone": "left",
      "furniture": [
        { "type": "study_desk", "placement": "left" },
        { "type": "bed", "placement": "right" }
      ]
    },
    {
      "floor": 2,
      "zone": "center",
      "furniture": [
        { "type": "chair", "color": "#DC2626", "count": 2, "placement": "center" }
      ]
    },
    {
      "floor": 2,
      "zone": "right",
      "furniture": [
        { "type": "kitchen", "placement": "back" }
      ]
    }
  ],
  "garden": {
    "style": "flower", // "flower" | "forest" | "pool" | "park" | "none"
    "extras": ["trees", "flowers", "fence", "pathway"]
  }
}

【使える家具 type 一覧】
"sofa", "table", "tv_unit", "bed", "study_desk", "chair", "kitchen", "bathtub", "bookshelf", "plant", "lamp", "blocks"
```
