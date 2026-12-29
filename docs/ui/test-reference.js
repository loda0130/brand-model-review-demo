(() => {
  "use strict";

  const documents = globalThis.ProjectDocuments;
  const entry = document.querySelector("[data-test-reference]");
  if (!entry) return;
  const columns = {
    id: "用例编号", requirementId: "关联需求", module: "功能模块", type: "测试类型",
    priority: "优先级", title: "测试标题", precondition: "前置条件", data: "测试数据",
    steps: "操作步骤", expected: "预期结果", rule: "业务规则或公式", note: "备注",
  };
  const dialog = document.createElement("dialog");
  dialog.className = "tr-dialog";
  dialog.setAttribute("aria-labelledby", "tr-title");
  dialog.innerHTML = `
    <header class="dialog-heading">
      <h2 id="tr-title">测试参考</h2><span class="tr-version"></span>
      <button class="button button-secondary tr-all">复制全部用例</button>
      <button class="button button-text tr-close">关闭</button>
    </header>
    <div class="tr-controls">
      <label class="field">功能模块<select name="module"></select></label>
      <label class="field">测试类型<select name="type"></select></label>
      <label class="field">优先级<select name="priority"></select></label>
      <label class="field">搜索<input type="search" placeholder="编号、标题或关键词"></label>
      <button class="button button-secondary tr-filtered">复制筛选结果</button>
    </div>
    <div class="tr-message" role="status"></div>
    <div class="tr-list"></div>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const filters = [...dialog.querySelectorAll("select")];
  const search = find("input");
  const list = find(".tr-list");
  const message = find(".tr-message");
  const all = find(".tr-all");
  const filtered = find(".tr-filtered");
  let items = [];
  let visible = [];
  let generation = 0;

  function cell(value) {
    const text = String(value ?? "").replace(/[\r\n\t]+/g, " ").trim();
    return /^[=+@\-＝＋＠－"]/.test(text) ? "'" + text : text;
  }

  async function copy(rows) {
    const lines = rows.map(row => Object.keys(columns).map(key => {
      if (key !== "steps") return cell(row[key]);
      return row.steps.map((step, index) => (index + 1) + ". " + cell(step)).join("  ");
    }).join("\t"));
    try {
      await documents.copy([Object.values(columns).join("\t"), ...lines].join("\r\n"));
      message.textContent = "已复制 " + rows.length + " 条用例，可直接粘贴到 Excel。";
    } catch (error) {
      message.textContent = error.message;
    }
  }

  function element(tag, text, className = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function copyButton(text, rows) {
    const button = element("button", text, "button button-text");
    button.onclick = () => copy(rows);
    return button;
  }

  function addCase(group, item) {
    const row = element("div", "", "tr-row");
    const detail = document.createElement("details");
    const summary = document.createElement("summary");
    for (const key of ["id", "priority", "type", "title"]) {
      summary.append(element("span", item[key], "tr-" + key));
    }
    detail.append(summary);
    const description = document.createElement("dl");
    for (const key of ["requirementId", "precondition", "data", "steps", "expected", "rule", "note"]) {
      if (!item[key]) continue;
      const value = key === "steps" ? item.steps.map((step, i) => (i + 1) + ". " + step).join("\n") : item[key];
      description.append(element("dt", columns[key]), element("dd", value));
    }
    detail.append(description);
    row.append(detail, copyButton("复制", [item]));
    group.append(row);
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    visible = items.filter(item => filters.every(f => !f.value || item[f.name] === f.value)
      && Object.keys(columns).some(key => String(item[key] ?? "").toLowerCase().includes(query)));
    all.disabled = !items.length;
    filtered.disabled = !visible.length;
    message.textContent = visible.length ? "显示 " + visible.length + " / " + items.length + " 条" : "";
    list.replaceChildren();
    if (!visible.length) {
      list.textContent = items.length ? "没有匹配的用例。" : "暂无测试用例。确认产品需求后，可让 Codex 生成测试参考。";
      return;
    }
    const groups = new Map();
    for (const item of visible) {
      if (!groups.has(item.module)) groups.set(item.module, []);
      groups.get(item.module).push(item);
    }
    for (const [name, rows] of groups) {
      const group = document.createElement("details");
      group.open = true;
      const heading = element("summary", name + " · " + rows.length + " 条");
      const moduleRows = items.filter(item => item.module === name);
      const button = copyButton("复制本模块（" + moduleRows.length + "）", moduleRows);
      button.addEventListener("click", event => event.preventDefault());
      heading.append(button);
      group.append(heading);
      for (const item of rows) addCase(group, item);
      list.append(group);
    }
  }

  entry.onclick = async () => {
    const current = ++generation;
    dialog.showModal();
    list.replaceChildren();
    items = [];
    search.value = "";
    find(".tr-version").textContent = "";
    message.textContent = "正在读取测试参考…";
    all.disabled = filtered.disabled = true;
    for (const filter of filters) filter.replaceChildren(new Option("全部", ""));
    find(".tr-controls").hidden = true;
    try {
      const data = await documents.load("TEST_REFERENCE.md");
      if (current !== generation || !dialog.open) return;
      items = data.items.filter(item => item.active !== false);
      find(".tr-version").textContent = data.version ? "需求版本 " + data.version : "";
      for (const filter of filters) {
        const options = new Set(items.map(item => item[filter.name]));
        for (const value of options) filter.add(new Option(value, value));
      }
      find(".tr-controls").hidden = !items.length;
      render();
    } catch (error) {
      message.textContent = "读取失败。" + error.message;
    }
  };
  for (const filter of filters) filter.onchange = render;
  search.oninput = render;
  all.onclick = () => copy(items);
  filtered.onclick = () => copy(visible);
  find(".tr-close").onclick = () => dialog.close();
})();
