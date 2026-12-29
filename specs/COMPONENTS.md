# 标准组件

交互示例见 [组件库](../docs/components.html)，完整页面布局见 [管理工作台](../docs/index.html)。`docs/styles.css` 载入 `docs/ui/tokens.css` 和 `docs/ui/components.css`，示例交互位于 `docs/app.js`。配色、间距与文字层级遵循 [DESIGN.md](DESIGN.md)。

页面以 `.masthead`、`.workspace`、`.breadcrumb` 和 `.page-heading` 组织。筛选区以 `.panel` 包住 `.filter-grid` 和 `.filter-actions`，可折叠区使用 `details.more-filters`，不改变现有筛选行为。表格放在 `.table-scroll` 下，表头和数据列保持对应。页脚使用 `.panel-footer` 和 `.pagination`。

| 组件 | 适用场景与要求 |
| --- | --- |
| 主按钮、次按钮、文字按钮 | 主按钮用于当前区域的首要操作，次按钮用于取消或次要操作，文字按钮用于低强调度动作。页面跳转使用链接，触发交互使用按钮。 |
| 危险按钮、禁用按钮 | 危险按钮用于删除或清除等操作。条件不满足时使用原生 `disabled`，并通过区域说明交代可用条件。 |
| 状态标签 | 同时显示文字和颜色。组件示例中的启用、待处理、停用仅用于展示样式。 |
| 常规及折叠筛选 | 使用可见标签和清除入口。常用条件始终可见，低频条件可放入原生 `details`。折叠后提示已生效的条件。 |
| 紧凑型表格、分页 | 表格保留表头和匹配数，窄屏在表格范围内横向滚动。筛选变化回到第一页，页码超出范围时回到最后可用页。 |
| 批量操作 | 表头全选的范围应明确。组件页默认全选本页，保留跨页选择，筛选变化清除选择。显示已选数量，确认前明确受影响条数。 |
| 新增及编辑弹窗 | 使用有标题的原生 `dialog`。新增填充默认值，编辑预填当前值。校验失败保留表单并提示原因。 |
| 删除及重置确认 | 说明影响和恢复范围，默认焦点置于取消。确认后即时更新列表，取消或 Esc 关闭时保留原数据。 |
| 侧边抽屉 | 用于补充说明或详情。提供标题、关闭按钮、Esc 关闭和焦点恢复。 |
| 成功、失败及警告提示 | 清楚说明操作结果或可采取的后续操作。常规状态用 `role="status"`，需要及时读出的表单错误用 `role="alert"`。 |
| 空数据及加载状态 | 区分无记录、无匹配和正在加载。异步处理中防止重复触发，并在结束时解除忙碌状态。 |
| 本地会议纪要 | 页面通过 `[data-meeting-notes]` 插入入口。Codex 修改事项和无状态的业务备忘各自逐行编辑，编号和时间收进详情。使用 `serve.mjs` 固定读取和写入项目的 `specs/MEETING_NOTES.md`。接入详见 [迁移指南](MEETING_NOTES_MIGRATION.md)。 |
| 产品PRD | 在纪要入口前用 `[data-prd]` 插入按钮，并载入 `docs/ui/prd-dialog.css` 和 `docs/ui/prd-dialog.js`。通过 `serve.mjs` 打开时，上方编辑 `specs/PRD_CONTEXT.md`，支持粘贴本地截图，下方只读显示 `specs/PRD.md`。两份 Markdown 分别随 Git 同步。 |
| 产品PRD图片预览 | 子项目默认继承，首次交付必验。工作台、组件库共用上述脚本与样式。`.prd-thumbnail` 打开独立的 `.prd-viewer`，本地支持待保存和已保存图片，外链只读展示已发布图片。关闭预览回到原缩略图，保留草稿和阅读位置。 |
| 公共文档入口 | 两页在各弹窗脚本之前加载 `docs/ui/project-documents.js`，统一识别本地服务、Pages 子目录和静态域名。外链会议纪要仅加载 `MEETING_PUBLIC.md`。 |
| 产品验收 | `button[data-acceptance]` 配套 `acceptance.js`、`acceptance.css`。本地在指定环境后按修订号独立维护人工确认，外链仅展示标准。 |
| 测试参考 | `button[data-test-reference]` 配套 `test-reference.js`、`test-reference.css`。按模块分组，展开用例并按范围复制 TSV。 |
| 追加修改 | 会议纪要行内文字操作。处理中或已完成时正文只读，点「追加修改」复制成独立待办并聚焦输入框。详情显示 `parentId`，服务合并时按磁盘最新状态保护原正文。 |
| 本地快捷启动 | `启动Demo.bat` 与 `启动Demo.command` 调用 `launch.mjs`。启动器验证当前项目服务身份，选可用的本机端口并打开默认浏览器。静态页面继续使用原入口。 |

组合及批量输入、复杂表头、冻结列、列设置、标签浮层、多级选择、图表和通用交互拆分属于后续复杂组件迁移。

## 风格选择与复用

页面 head 在原有样式后引入 ui/theme.js 和 ui/theme.css。复用工作台头部的 .theme-picker。新项目在 theme.js 将 project 设为独立仓库名以隔离同一端口下的偏好，再设置 mode，initial 仅决定双风格首次访问。切换只修改根元素 data-theme，保留当前 DOM、事件、表单及选择。偏好按站点与路径保存在浏览器内，固定模式忽略历史偏好。

| 用户要求 | mode | initial |
| --- | --- | --- |
| 这次用原版 | original | 忽略 |
| 这次用千牛 | qianniu | 忽略 |
| 两套可切换，默认千牛 | switchable | qianniu |
| 未指定或要求双风格 | switchable | original |

工作台、组件库和进度页共用配置。组件库的通用列表和交易列表按钮切换同一组控件的场景。交易区域使用 .trade，分段按钮用 .view-tabs 与 aria-pressed。日期示例为原生 date 输入，仅预览控件。新增组件先复用 tokens.css、components.css，再在 theme.css 的千牛作用域内适配，同步 components.html。业务规则、权限、样例数据留在独立项目。
