(() => {
  "use strict";

  const entry = document.querySelector("button[data-acceptance]");
  if (!entry) return;
  const { local, load, save, copy } = globalThis.ProjectDocuments;
  const aiStates = ["待验收", "验收通过", "验收不通过", "待确认", "暂无法验收"];
  const manualStates = ["未确认", "人工确认通过", "人工确认不通过"];
  const count = element("span", "ac-count");
  entry.append(count);
  entry.setAttribute("aria-haspopup", "dialog");
  const dialog = element("dialog", "ac-dialog");
  dialog.setAttribute("aria-labelledby", "ac-title");
  dialog.innerHTML = `
    <header class="dialog-heading actions">
      <h2 id="ac-title">产品验收</h2>
      ${local ? `<button type="button" class="button button-text ac-copy-all">复制全部问题</button>
        <button type="button" class="button button-text ac-copy-match">复制筛选问题</button>` : ""}
      <button type="button" class="button button-text ac-close" autofocus>关闭</button>
    </header>
    <div class="ac-scroll" hidden>
      <p class="ac-meta"></p>
      ${local ? `<label class="ac-private"><input type="checkbox"> 复制问题时包含环境和私有备注（分享前请脱敏）</label>` : ""}
      <div class="ac-stats actions"></div>
      <div class="ac-filters actions">
        <label class="field"><select class="ac-module" aria-label="功能模块"></select></label>
        <label class="field"><input class="ac-search" type="search" aria-label="搜索验收项" placeholder="编号或关键词"></label>
        <button type="button" class="button button-text ac-reset">重置</button>
      </div>
      <div class="ac-list"></div>
    </div>
    <footer class="actions">
      <p class="ac-message" role="status"></p>
      <button type="button" class="button button-text ac-discard" hidden>放弃草稿并重读</button>
    </footer>`;
  document.body.append(dialog);
  const find = (selector) => dialog.querySelector(selector);
  const scroll = find(".ac-scroll");
  const list = find(".ac-list");
  const search = find(".ac-search");
  const moduleFilter = find(".ac-module");
  const message = find(".ac-message");
  const discard = find(".ac-discard");
  const drafts = new Map();
  const collapsed = new Set();
  let documentData;
  let rows = [];
  let quick = "全部";
  let saving = false;
  let requestId = 0;

  function element(tag, className, text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function action(label, callback) {
    const button = element("button", "button button-text", label);
    button.type = "button";
    button.addEventListener("click", callback);
    return button;
  }

  function statusFilter(className, label, options) {
    const field = element("label", "field");
    const select = element("select", className);
    select.setAttribute("aria-label", label);
    select.add(new Option(label, ""));
    for (const option of options) select.add(new Option(option, option));
    select.addEventListener("change", render);
    field.append(select);
    search.parentElement.before(field);
    return select;
  }

  const aiFilter = local && statusFilter("ac-ai-filter", "全部 AI 状态", aiStates);
  const manualFilter = local && statusFilter("ac-manual-filter", "全部人工状态", manualStates);

  function indexRows(data) {
    const items = data.items.filter(item => item.active !== false);
    if (!local) return items.map(item => ({ item }));
    const indexed = new Map(items.map(item => [item.id, {
      item, ai: { status: "待验收" }, manual: { status: "未确认", note: "", eventId: "" }, history: [],
    }]));
    for (const source of ["ai", "manual"]) {
      for (const record of data[source]) {
        const row = indexed.get(record.id);
        if (!row) continue;
        row.history.push(record);
        if (record.revision === row.item.revision && record.environment === data.environment) {
          row[source] = record;
        }
      }
    }
    return [...indexed.values()];
  }

  function manualOf(row) {
    return drafts.get(row.item.id) ?? row.manual;
  }

  function failed(row) {
    return row.ai.status === "验收不通过" || manualOf(row).status === "人工确认不通过";
  }

  function verdict(row) {
    const ai = row.ai.status;
    const manual = manualOf(row).status;
    if (failed(row)) {
      return ai === "验收通过" || manual === "人工确认通过" ? "结果不一致" : "存在问题";
    }
    if (ai === "验收通过") return manual === "未确认" ? "待人工确认" : "已完成";
    return manual === "未确认" ? ai : "人工已确认，AI " + ai;
  }

  const shortcuts = {
    "全部": () => true,
    "未通过": failed,
    "待验收": row => row.ai.status === "待验收",
    "待确认": row => row.ai.status === "待确认",
    "暂无法验收": row => row.ai.status === "暂无法验收",
    "人工未确认": row => manualOf(row).status === "未确认",
    "已完成": row => verdict(row) === "已完成",
  };

  function matches(row) {
    const { item } = row;
    if (moduleFilter.value && moduleFilter.value !== item.module) return false;
    if (local && (!shortcuts[quick](row) || (aiFilter.value && aiFilter.value !== row.ai.status) ||
      (manualFilter.value && manualFilter.value !== manualOf(row).status))) return false;
    const text = [item.id, item.requirementId, item.title, item.module, item.expected, ...item.steps];
    return text.join(" ").toLowerCase().includes(search.value.trim().toLowerCase());
  }

  function report(text, error = false) {
    message.textContent = text;
    message.classList.toggle("feedback-error", error);
  }

  async function copyIssues(selected) {
    const includeNotes = find(".ac-private input");
    const detailed = includeNotes.checked;
    const issues = selected.filter(failed);
    if (!issues.length) return report("当前范围没有未通过项。");
    const blocks = issues.map(row => {
      const { item, ai } = row;
      const manual = manualOf(row);
      const lines = [item.id + " " + item.title, "所属模块：" + item.module];
      if (item.steps.length) lines.push("操作步骤：" + item.steps.join(" → "));
      lines.push("预期结果：" + item.expected, "AI：" + ai.status + "　人工：" + manual.status);
      if (detailed) {
        if (ai.note) lines.push("实际表现及 AI 备注：" + ai.note);
        if (manual.note) lines.push("人工备注：" + manual.note);
      }
      return lines.join("\n");
    });
    try {
      const header = ["【产品验收问题】", "需求版本：" + documentData.version];
      if (detailed) header.push("验收环境：" + documentData.environment);
      await copy(header.join("\n") + "\n\n" + blocks.join("\n\n"));
      includeNotes.checked = false;
      report(detailed ? "已复制含备注的问题，请在分享前检查敏感内容。" : `已复制 ${issues.length} 条问题摘要，不含私有备注。`);
    } catch (error) {
      report(error.message, true);
    }
  }

  function warn(event) {
    event.preventDefault();
    event.returnValue = "";
  }

  function updateDraft(row, status, note) {
    const { item, manual } = row;
    if (status === manual.status && note === manual.note) drafts.delete(item.id);
    else drafts.set(item.id, { id: item.id, revision: item.revision, base: manual.eventId, status, note });
    if (drafts.size) window.addEventListener("beforeunload", warn);
    else window.removeEventListener("beforeunload", warn);
    report(drafts.size ? `${drafts.size} 项人工改动将在关闭时保存` : "");
  }

  function date(time) {
    return new Date(time).toLocaleString("zh-CN", { hour12: false });
  }

  function renderItem(row) {
    const { item, ai, history } = row;
    const card = element("article", "ac-item");
    card.dataset.id = item.id;
    const title = element("div", "actions");
    title.append(element("span", "ac-muted", item.id), element("strong", "", item.title));
    card.append(title);
    if (item.steps.length) card.append(element("p", "ac-steps", "操作　" + item.steps.join(" → ")));
    card.append(element("p", "ac-expected", "预期　" + item.expected));
    if (!local) return card;

    const manual = manualOf(row);
    const result = verdict(row);
    const badge = element("span", "badge", result);
    if (failed(row)) badge.classList.add("ac-danger");
    else if (result === "已完成") badge.classList.add("badge-active");
    else if (ai.status !== "待验收") badge.classList.add("badge-pending");
    title.append(badge);
    if (failed(row)) {
      title.append(action("复制问题", () => copyIssues([row])));
    }
    const aiResult = element("p", "ac-ai");
    const noteText = ai.note ?? "";
    const shortNote = noteText.split(/\r?\n/, 1)[0].slice(0, 96);
    const summary = element("span", "", shortNote ? "　" + shortNote : "");
    aiResult.append(element("strong", "", "AI　" + ai.status), summary);
    if (shortNote !== noteText) {
      const expand = action("展开备注", () => {
        const expanded = expand.getAttribute("aria-expanded") === "true";
        summary.textContent = "　" + (expanded ? shortNote : noteText);
        expand.setAttribute("aria-expanded", String(!expanded));
        expand.textContent = expanded ? "展开备注" : "收起备注";
      });
      expand.setAttribute("aria-expanded", "false");
      aiResult.append("　", expand);
    }
    card.append(aiResult);
    const controls = element("div", "actions ac-controls");
    const field = element("label", "field");
    const select = element("select", "ac-manual");
    select.setAttribute("aria-label", item.id + " 人工确认");
    for (const status of manualStates) select.add(new Option(status, status));
    select.value = manual.status;
    select.disabled = documentData.environment === "未指定";
    field.append(select);
    const noteField = element("label", "field");
    const note = element("textarea", "ac-note");
    note.rows = 1;
    note.placeholder = "人工备注（可选）";
    note.setAttribute("aria-label", item.id + " 人工备注");
    note.value = manual.note;
    note.disabled = select.disabled;
    noteField.append(note);
    controls.append("人工确认", field, noteField);
    note.addEventListener("input", () => updateDraft(row, select.value, note.value));
    select.addEventListener("change", () => {
      updateDraft(row, select.value, note.value);
      const top = scroll.scrollTop;
      render();
      scroll.scrollTop = top;
      const current = [...list.querySelectorAll(".ac-item")].find(node => node.dataset.id === item.id);
      current?.querySelector("select").focus({ preventScroll: true });
    });
    card.append(controls);
    const details = element("details", "ac-history");
    details.append(element("summary", "", `${item.requirementId} · 修订 ${item.revision} · 历史记录 ${history.length}`));
    for (const event of history.slice().sort((a, b) => Date.parse(b.time) - Date.parse(a.time))) {
      details.append(element("p", "", [date(event.time), event.environment, event.version,
        "修订 " + event.revision, manualStates.includes(event.status) ? "人工" : "AI", event.status, event.note].filter(Boolean).join("　")));
    }
    card.append(details);
    return card;
  }

  function render() {
    const stats = find(".ac-stats");
    stats.replaceChildren();
    if (local) {
      const passed = rows.filter(row => row.ai.status === "验收通过").length;
      const confirmed = rows.filter(row => manualOf(row).status !== "未确认").length;
      stats.append(element("strong", "", `AI 通过 ${passed}/${rows.length}　人工已确认 ${confirmed}/${rows.length}`));
      for (const [label, test] of Object.entries(shortcuts)) {
        const button = action(label + " " + rows.filter(test).length, () => {
          quick = label;
          render();
        });
        button.setAttribute("aria-pressed", String(quick === label));
        stats.append(button);
      }
    }
    const groups = new Map();
    for (const row of rows.filter(matches)) {
      const name = row.item.module;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(row);
    }
    list.replaceChildren();
    if (!groups.size) list.append(element("p", "ac-empty", rows.length ? "没有匹配的验收项" : "暂无产品验收项"));
    for (const [name, group] of groups) {
      const section = element("details", "ac-group");
      section.open = !collapsed.has(name);
      section.ontoggle = () => {
        if (!section.isConnected) return;
        if (section.open) collapsed.delete(name);
        else collapsed.add(name);
      };
      const summary = element("summary", "", name + "　" + group.length + " 项");
      if (local && group.some(failed)) {
        summary.append(action("复制本组问题", () => copyIssues(group)));
      }
      section.append(summary, ...group.map(renderItem));
      list.append(section);
    }
  }

  function reset() {
    quick = "全部";
    search.value = moduleFilter.value = "";
    if (local) aiFilter.value = manualFilter.value = "";
    collapsed.clear();
    render();
    scroll.scrollTop = 0;
  }

  async function refresh(badgeOnly = false) {
    const generation = ++requestId;
    try {
      const data = await load("ACCEPTANCE.md");
      if (generation !== requestId) return;
      const indexed = indexRows(data);
      if (local) count.textContent = indexed.filter(failed).length || "";
      if (badgeOnly) return;
      documentData = data;
      rows = indexed;
      moduleFilter.replaceChildren(new Option("全部模块", ""));
      for (const name of new Set(rows.map(row => row.item.module))) moduleFilter.add(new Option(name, name));
      const info = ["需求版本 " + (data.version || "未指定")];
      if (local) {
        const latest = [...data.ai, ...data.manual].filter(event => event.environment === data.environment)
          .reduce((time, event) => Math.max(time, Date.parse(event.time)), 0);
        info.push("验收环境 " + data.environment, latest ? "最近验收 " + date(latest) : "暂无验收记录");
        if (data.environment === "未指定" && rows.length) {
          info.push("请先告诉 Codex 本次验收的环境，设置后重新打开即可人工确认。");
        }
      } else info.push("只读 · 仅展示验收标准", `共 ${rows.length} 项`);
      find(".ac-meta").textContent = info.join("　");
      reset();
      scroll.hidden = false;
      report("");
    } catch (error) {
      if (!badgeOnly && generation === requestId) report(error.message, true);
    }
  }

  function open() {
    if (local) find(".ac-private input").checked = false;
    scroll.hidden = true;
    discard.hidden = true;
    rows = [];
    list.replaceChildren();
    report("正在读取产品验收清单…");
    if (!dialog.open) dialog.showModal();
    void refresh();
  }

  async function close() {
    if (saving) return;
    if (drafts.size) {
      saving = true;
      scroll.inert = true;
      discard.hidden = true;
      report("正在保存人工确认…");
      try {
        const { projectId, version, environment } = documentData;
        await save({ projectId, version, environment, changes: [...drafts.values()] });
        drafts.clear();
        window.removeEventListener("beforeunload", warn);
      } catch (error) {
        report(`草稿已保留。录入内容尚未保存。${error.message}`, true);
        discard.hidden = false;
        return;
      } finally {
        saving = false;
        scroll.inert = false;
      }
    }
    requestId++;
    dialog.close();
    if (local) void refresh(true);
  }

  if (local) {
    find(".ac-copy-all").onclick = () => copyIssues(rows);
    find(".ac-copy-match").onclick = () => copyIssues(rows.filter(matches));
    void refresh(true);
  }
  discard.onclick = () => {
    if (!confirm("放弃全部未保存的人工改动并读取最新记录？")) return;
    drafts.clear();
    window.removeEventListener("beforeunload", warn);
    open();
  };
  search.addEventListener("input", render);
  moduleFilter.addEventListener("change", render);
  find(".ac-reset").onclick = reset;
  find(".ac-close").onclick = close;
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    void close();
  });
  entry.addEventListener("click", open);
})();
