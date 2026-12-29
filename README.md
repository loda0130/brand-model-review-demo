# 品牌模型审核结果

[在线演示](https://loda0130.github.io/brand-model-review-demo/) · [产品需求](specs/PRD.md) · [验收清单](specs/ACCEPTANCE.md) · [测试参考](specs/TEST_REFERENCE.md)

商品监管人员从合规管理进入只读结果页。仅提供千牛风格。商品、店铺、图片和识别框均为演示样本，不代表真实检测或侵权认定。样本模拟既有品牌阈值管理过滤后的结果。

## 快速体验

1. 查看商品 83920176，点击 DIOR 查看 32 张命中图片，打开主图 01 对照两个识别框及三维分数来源。
2. 关闭抽屉，再点同一商品的图片详情，默认展示去重后的 47 张。选择 LV 可看 3 张，品牌列表仅查 TOP3。
3. 输入该商品 ID 和 LV 后查询，确认没有结果。重置后查看检测 98 张的购物袋样本。

## 本地运行

使用 Node.js 22 或更新版本。双击启动Demo.bat 或启动Demo.command，也可运行 `node serve.mjs 4286` 后访问 http://127.0.0.1:4286/ 。无需安装依赖。通过 HTTP 访问以加载模块。

- `node --test test/results.test.mjs` 检查去重、聚合、查询及坐标。
- `node acceptance-cli.mjs check` 核对需求与验收清单。
- GitHub Pages 从 main 分支 docs 目录发布。不要提交实际商品数据、私有纪要、证据或本地记录。

基于 pm-demo-template 1.7.0 的独立项目，母模板源提交为 c18684b79f852bd8a4566cc044f2c19d9b5d6b1e。
