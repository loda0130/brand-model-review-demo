# 产品验收

```json
{
  "projectId": "brand-model-review-demo",
  "version": "1.0.0",
  "items": [
    {
      "id": "AC-001",
      "requirementId": "REQ-001",
      "revision": 1,
      "module": "审核结果",
      "title": "只读查询",
      "steps": [
        "进入合规管理 → 品牌模型审核结果"
      ],
      "expected": "能定位命中商品，没有处置、审核提交、阈值配置或风格切换入口。",
      "active": true
    },
    {
      "id": "AC-002",
      "requirementId": "REQ-002",
      "revision": 1,
      "module": "检测口径",
      "title": "沿用既有阈值管理",
      "steps": [
        "在联调环境对照已知规则下生成的历史与新检测样本"
      ],
      "expected": "历史统计保持不变，新结果按检测时规则判断，未达标框不影响命中数或最高分。",
      "active": true
    },
    {
      "id": "AC-003",
      "requirementId": "REQ-003",
      "revision": 1,
      "module": "商品汇总",
      "title": "按去重图数排名",
      "steps": [
        "查询样本商品 83920176（或具备相同命中数据的商品）",
        "核对前三名及其分数"
      ],
      "expected": "按命中图片数展示 DIOR 32、GUCCI 18、CHANEL 9。DIOR 三项分别为 0.99、0.86、0.95。LV 的 3 张不进入列表，重复框不增加数量。",
      "active": true
    },
    {
      "id": "AC-004",
      "requirementId": "REQ-004",
      "revision": 1,
      "module": "结果筛选",
      "title": "同一品牌同时满足",
      "steps": [
        "查询 LV 排第四的商品 83920176",
        "加上 LV 条件查询",
        "重置"
      ],
      "expected": "单独查 ID 可见该商品，加 LV 后无匹配，重置后恢复列表。",
      "active": true
    },
    {
      "id": "AC-005",
      "requirementId": "REQ-005",
      "revision": 1,
      "module": "图片详情",
      "title": "从品牌进入",
      "steps": [
        "点击样本商品 83920176 的 DIOR",
        "核对选中品牌和数量",
        "关闭抽屉"
      ],
      "expected": "抽屉只列出 DIOR 对应的 32 张，关闭后返回原列表位置。",
      "active": true
    },
    {
      "id": "AC-006",
      "requirementId": "REQ-006",
      "revision": 1,
      "module": "图片详情",
      "title": "从商品进入与切换",
      "steps": [
        "点击商品 83920176 的图片详情",
        "选择 LV",
        "回到全部命中并翻页"
      ],
      "expected": "首次打开显示全部命中 47 张，LV 下仅 3 张，切回全部可翻页继续查看。",
      "active": true
    },
    {
      "id": "AC-007",
      "requirementId": "REQ-007",
      "revision": 1,
      "module": "大图核对",
      "title": "定位识别框",
      "steps": [
        "打开有多处命中的图片",
        "选择第二个框并核对右侧结果",
        "缩放并切换识别框显示",
        "切至下一张后返回"
      ],
      "expected": "框与详情编号对应，三项分数均可见，图片切换同步更新详情，返回抽屉仍保留原筛选和页码。",
      "active": true
    }
  ]
}
```
