(() => {
  "use strict";

  const root = new URL("../", document.currentScript.src);
  const local = location.protocol === "http:" && ["localhost", "127.0.0.1"].includes(location.hostname);
  const owner = root.hostname.match(/^([a-z0-9-]+)\.github\.io$/i)?.[1];
  const repository = root.pathname.split("/")[1] || root.hostname;
  const specs = owner
    ? new URL("https://raw.githubusercontent.com/" + owner + "/" + repository + "/main/specs/")
    : new URL("specs/", root);
  const routes = new Map([
    ["ACCEPTANCE.md", "__acceptance"],
    ["TEST_REFERENCE.md", "__test-reference"],
  ]);

  async function read(name) {
    if (!routes.has(name) && !["PRD_CONTEXT.md", "PRD.md", "MEETING_PUBLIC.md"].includes(name)) {
      throw new Error("该文件不在公开文档范围内。");
    }
    const response = await fetch(new URL(name, specs), {
      credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
      cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || response.headers.get("content-type")?.includes("text/html")) {
      throw new Error("暂时无法读取已发布的文档。");
    }
    return response.text();
  }

  async function request(route, options) {
    if (!local) throw new Error("仅本地工作台可访问验收记录。");
    const response = await fetch(new URL(route, root), {
      mode: "same-origin", cache: "no-store", redirect: "error", ...options,
    });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("请通过项目启动文件打开本地工作台。");
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "读取或保存失败，请重试。");
    return result;
  }

  async function load(name) {
    if (!routes.has(name)) throw new Error("文档名称无效。");
    if (local) return request(routes.get(name));
    if (location.protocol === "file:") throw new Error("请通过项目启动文件打开本地工作台。");
    const text = await read(name);
    const block = text.match(/^```json\s*\n([\s\S]*?)^```\s*$/m);
    const data = JSON.parse(block?.[1] || "null");
    if (!Array.isArray(data?.items)) throw new Error("请核对公开清单格式。");
    return { projectId: data.projectId, version: data.version, items: data.items };
  }

  function save(payload) {
    return request("__acceptance", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const field = document.createElement("textarea");
      field.value = text;
      field.readOnly = true;
      field.style.cssText = "position:fixed;left:-10000px;top:0";
      const previous = document.activeElement;
      (previous.closest("dialog") || document.body).append(field);
      try {
        field.select();
        if (!document.execCommand("copy")) throw new Error("复制失败，请允许访问剪贴板。");
      } finally {
        field.remove();
        previous.focus({ preventScroll: true });
      }
    }
  }

  globalThis.ProjectDocuments = { local, specs, read, load, save, copy };
  if (local || location.protocol === "file:") return;
  for (const slot of document.querySelectorAll("[data-meeting-notes]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-secondary mn-entry";
    button.setAttribute("aria-haspopup", "dialog");
    button.textContent = "会议纪要";
    slot.append(button);
    const dialog = document.createElement("dialog");
    dialog.className = "mn-dialog";
    dialog.setAttribute("aria-label", "会议纪要");
    dialog.innerHTML = '<header class="mn-header"><h2>会议纪要 · 只读</h2><button class="button button-text">关闭</button></header><div class="mn-scroll"><pre class="prd-document"></pre></div>';
    document.body.append(dialog);
    dialog.querySelector("button").onclick = () => dialog.close();
    const body = dialog.querySelector("pre");
    button.onclick = async () => {
      body.textContent = "正在读取…";
      dialog.showModal();
      try {
        body.textContent = (await read("MEETING_PUBLIC.md")).replace(/^# 会议纪要\s*/, "").replace(/^## /gm, "");
      } catch {
        body.textContent = "暂时无法读取公开纪要，请核对发布文件。";
      }
    };
  }
})();
