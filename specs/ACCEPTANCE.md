# 产品验收

```json
{
  "projectId": "brand-model-review-demo",
  "version": "1.2.3",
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
      "revision": 2,
      "module": "商品汇总",
      "title": "按去重图数排名",
      "steps": [
        "查询样本商品 83920176（或具备相同命中数据的商品）",
        "核对前两名及其分数，再筛选 CHANEL"
      ],
      "expected": "默认展示 DIOR 32、GUCCI 18。筛选 CHANEL 后显示第 3 名 CHANEL 9 张。DIOR 三项分别为 0.99、0.86、0.95。LV 的 3 张不进入列表，重复框不增加数量。",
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
    },
    {
      "id": "AC-008",
      "requirementId": "REQ-008",
      "revision": 1,
      "module": "结果筛选",
      "title": "批量查询商家",
      "steps": [
        "查看商品 83920176 的商家 ID",
        "将 51001 和另一商家的 ID 分行输入并查询"
      ],
      "expected": "示例显示商家 51001，结果包含所填两家商家的命中商品，不包含其他商家。",
      "active": true
    },
    {
      "id": "AC-009",
      "requirementId": "REQ-009",
      "revision": 1,
      "module": "结果筛选",
      "title": "批量查询商品",
      "steps": [
        "分行输入 83920176、83920165 后查询",
        "再加商家 51001 查询"
      ],
      "expected": "先返回两件，叠加商家后只剩 83920176。",
      "active": true
    },
    {
      "id": "AC-010",
      "requirementId": "REQ-010",
      "revision": 2,
      "module": "结果筛选",
      "title": "完整类目路径与任意层级查询",
      "steps": [
        "查看商品 83920176 的类目",
        "分别单独查询箱包、女包、手提包、帆布手提包"
      ],
      "expected": "显示箱包 > 女包 > 手提包 > 帆布手提包。四次都能查到该商品，结果不包含所选节点之外的商品。",
      "active": true
    },
    {
      "id": "AC-011",
      "requirementId": "REQ-011",
      "revision": 2,
      "module": "商品汇总",
      "title": "列表相似度进度条",
      "steps": [
        "查看 83920176 的 DIOR 三项相似度并比较条长与颜色"
      ],
      "expected": "0.99 绿色最长，0.86 红色最短，0.95 黄色居中，三个数值均保留。",
      "active": true
    },
    {
      "id": "AC-012",
      "requirementId": "REQ-012",
      "revision": 2,
      "module": "结果筛选",
      "title": "相似度双向比较",
      "steps": [
        "查询商品 83920176 和 DIOR，设置文字下限 0.99、图形上限 0.86、组合上限 0.95",
        "将组合上限改成 0.94 再查"
      ],
      "expected": "首次匹配，收紧组合上限后不匹配。",
      "active": true
    },
    {
      "id": "AC-013",
      "requirementId": "REQ-013",
      "revision": 1,
      "module": "结果筛选",
      "title": "审核时间范围",
      "steps": [
        "查看样本的审核时间",
        "用审核当天作为起止日期查询",
        "改用送审当天查询审核时间"
      ],
      "expected": "审核当日可查到，前一天送审但尚未审核的日期查不到这件商品。",
      "active": true
    },
    {
      "id": "AC-014",
      "requirementId": "REQ-014",
      "revision": 2,
      "module": "图片详情",
      "title": "图片相似度进度条",
      "steps": [
        "点击商品 83920176 的 DIOR",
        "核对第一张图的三项数字和进度条"
      ],
      "expected": "可见 0.99、0.86、0.93，条色依次为绿、红、黄，长度按本图数值变化。",
      "active": true
    },
    {
      "id": "AC-015",
      "requirementId": "REQ-015",
      "revision": 1,
      "module": "列表导出",
      "title": "模拟导出任务",
      "steps": [
        "查询有多页匹配的商品",
        "切换到第二页后点击导出"
      ],
      "expected": "显示模拟任务 ID，范围覆盖查询结果全部页，仅含列表数据字段，无图片明细或文件下载。",
      "active": true
    },
    {
      "id": "AC-016",
      "requirementId": "REQ-016",
      "revision": 1,
      "module": "结果筛选",
      "title": "送审时间展示和查询",
      "steps": [
        "用样本送审当日作为起止日查询",
        "同时指定实际审核日期",
        "将送审结束日单独改为送审前一天并清空开始日"
      ],
      "expected": "列表显示送审时间。前两次均匹配，最后一次排除此商品。",
      "active": true
    },
    {
      "id": "AC-017",
      "requirementId": "REQ-017",
      "revision": 2,
      "module": "结果筛选",
      "title": "相似度区间",
      "steps": [
        "任务 920001 文字上下限均填 0.99，图形分别填 0.8 和 0.86，组合分别填 0.9 和 0.95，查询后颠倒组合上下限，再尝试输入负数和 1.1。"
      ],
      "expected": "首次命中 DIOR，反向区间提示错误，越界数值不能填入。",
      "active": true
    },
    {
      "id": "AC-018",
      "requirementId": "REQ-018",
      "revision": 1,
      "module": "审核结果",
      "title": "任务 ID 批量查询",
      "steps": [
        "查询商品 83920165，再分行填入任务 920001 和 920014，查询后打开详情。"
      ],
      "expected": "先有两条任务，交集仅保留 920014，详情显示该任务的 PRADA 结果。",
      "active": true
    },
    {
      "id": "AC-019",
      "requirementId": "REQ-019",
      "revision": 1,
      "module": "图片详情",
      "title": "OCR 问题",
      "steps": [
        "核对 920001 列表与首图、大图，查看 920002 和 920003 的全部命中。"
      ],
      "expected": "920001 分别为 7、4、3 张，首图三类同时出现且仅有两个品牌框。920002 无问题，920003 第三页首图仅有 OCR 问题。",
      "active": true
    },
    {
      "id": "AC-020",
      "requirementId": "REQ-020",
      "revision": 1,
      "module": "结果筛选",
      "title": "OCR 问题多选",
      "steps": [
        "任务 ID 分行填入 920004、920005、920006、920007",
        "勾选含中文和含网址查询，再加选无查询",
        "重置"
      ],
      "expected": "勾选含中文和含网址时只返回 920004、920007。加选无后增加 920005。重置恢复全部任务。",
      "active": true
    },
    {
      "id": "AC-021",
      "requirementId": "REQ-021",
      "revision": 1,
      "module": "审核结果",
      "title": "ID 复制",
      "steps": [
        "在列表及图片详情分别复制商品、任务、商家 ID，每次粘贴核对",
        "导出列表，复制导出任务 ID 并粘贴核对"
      ],
      "expected": "粘贴内容与所点 ID 完全一致，不含标签或空格，不打开其他弹窗。",
      "active": true
    }
  ]
}
```
