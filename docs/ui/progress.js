(() => {
  const $ = selector => document.querySelector(selector);
  const filter = $("select");
  const states = new Map([
    ["待开始", "badge-inactive"], ["进行中", "running"], ["已完成", "badge-active"],
    ["待确认", "badge-pending"], ["阻塞", "blocked"], ["暂停", "badge-pending"],
  ]);
  let rows = [];
  let previous;
  for (const name of states.keys()) filter.add(new Option(name, name));
  function append(parent, tag, text, style = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = style;
    parent.append(element);
    return element;
  }
  function draw() {
    const body = $("tbody");
    body.replaceChildren();
    for (const row of rows) {
      if (filter.value && filter.value !== row[2]) continue;
      const tr = body.insertRow();
      row.forEach((value, i) => {
        const cell = tr.insertCell();
        if (i === 2) append(cell, "span", value, "badge " + states.get(value));
        else cell.textContent = value;
      });
    }
    if (!body.children.length) {
      append(body.insertRow(), "td", rows.length ? "没有符合筛选的环节" : "暂无进度记录", "empty-state").colSpan = 5;
    }
  }
  function display(text) {
    const [summary, table] = text.split(/^## 环节进度\s*$/m);
    const lines = table?.trim().split(/\r?\n/).filter(line => line.trim());
    if (text && (!lines || lines.length < 2 || !lines[0].includes("进展与验证"))) throw Error();
    const data = (lines || []).slice(2).map(line => {
      const row = line.trim().slice(1,-1).split("|").map(value => value.trim());
      if (!/^\|.*\|$/.test(line.trim()) || row.length !== 5 || !states.has(row[2])) throw Error();
      return row;
    });
    const details = $("dl");
    details.replaceChildren();
    for (const [,label,value] of summary.matchAll(/^- (当前工作|下一步|阻塞)：(.*)$/gm)) {
      append(details, "dt", label);
      append(details, "dd", value);
    }
    if (!details.children.length) append(details, "dt", "待初始化");
    rows = data;
    const done = rows.filter(row => row[2] === "已完成").length;
    $("#total").textContent = done + " / " + rows.length;
    $("progress").max = rows.length || 1;
    $("progress").value = done;
    draw();
  }
  filter.onchange = draw;
  const refresh = $("#refresh");
  async function load() {
    if (refresh.disabled) return;
    refresh.disabled = true;
    try {
      const response = await fetch("./__progress", { cache: "no-store", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(8000) });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw Error();
      const { markdown } = await response.json();
      if (typeof markdown !== "string") throw Error();
      if (markdown !== previous) display(markdown);
      previous = markdown;
      $("#notice").textContent = "";
      $("#sync").textContent = "已检查 " + new Date().toLocaleTimeString("zh-CN");
    } catch {
      $("#notice").textContent = "未能刷新，请检查本地启动方式和进度表格式。" + (previous ? "当前显示上次读取的记录。" : "");
    } finally { refresh.disabled = false; }
  }
  if (location.protocol !== "http:" || !["localhost","127.0.0.1"].includes(location.hostname)) {
    refresh.hidden = true;
    $("#notice").textContent = "项目进度仅保存在本机，请通过项目启动文件查看。";
    return;
  }
  refresh.onclick = load;
  load();
  setInterval(() => { if (!document.hidden) load(); }, 10000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
