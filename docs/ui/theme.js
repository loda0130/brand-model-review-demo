// 新项目只改这里。mode 可选 original、qianniu、switchable。
(() => {
  const mode = "qianniu";
  const initial = "qianniu";
  const root = document.documentElement;
  const project = "brand-model-review-demo";
  const key = "pm-theme:" + project + ":" + new URL("../", document.currentScript.src).pathname;
  const choices = { original: "原版", qianniu: "千牛" };
  let theme = mode === "switchable" ? initial : mode;
  if (mode === "switchable") {
    try {
      const saved = localStorage.getItem(key);
      if (Object.hasOwn(choices, saved)) theme = saved;
    } catch {}
  }
  root.dataset.theme = theme;
  if (mode !== "switchable") return;
  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.querySelector(".theme-picker");
    if (!picker) return;
    function select(value) {
      root.dataset.theme = value;
      for (const button of picker.children) {
        button.setAttribute("aria-pressed", String(button.value === value));
      }
    }
    for (const [value, label] of Object.entries(choices)) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.value = value;
      button.onclick = () => {
        select(value);
        try { localStorage.setItem(key, value); } catch {}
      };
      picker.append(button);
    }
    select(theme);
  });
})();
