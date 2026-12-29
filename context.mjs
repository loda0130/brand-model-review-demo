// Run from the checkout. Only this CLI's two Markdown files are writable.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join, relative, isAbsolute, resolve } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));
const [command, ...args] = process.argv.slice(2);
const local = args.includes("--local");
const dir = local ? join(root, ".local") : root;
const name = "PROJECT_CONTEXT.md";
const file = join(dir, name);
const lock = file + ".lock";
const hash = s => createHash("sha256").update(s).digest("hex");
const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore","pipe","pipe"] }).trim();
const headers = ["项目与入口","当前工作","关键决策与约束","待确认与阻塞","验证与验收"];
const stamp = /^最近有效更新：.*$/m;
const scope = /^<!-- scope: [a-f0-9]{64} -->\n/m;
const normalize = s => s.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trimEnd() + "\n";
const body = s => normalize(s).replace(stamp, "最近有效更新：—").replace(scope, "");
function ensure(ok, message) {
  if (!ok) throw new Error(message);
}
function stat(path) {
  return fs.lstatSync(path, { throwIfNoEntry: false });
}
function read() {
  const entry = stat(file);
  if (!entry) return "";
  ensure(entry.isFile() && entry.nlink === 1, "摘要必须是独立普通文件");
  const raw = fs.readFileSync(file, "utf8");
  ensure(raw.trim(), "已有空文件，请先核对");
  return raw;
}
function branch() {
  let ref = git("branch", "--show-current");
  if (!ref) ref = git("rev-parse", "HEAD");
  return "<!-- scope: " + hash(ref) + " -->\n";
}
function protect() {
  const entry = stat(dir);
  ensure(!entry || entry.isDirectory(), "目录不能为链接");
  if (!local) return;
  ensure(!git("rev-parse", "--show-prefix"), "请在独立仓库使用私有摘要");
  ensure(!git("ls-files", "--", ".local/"), ".local 已有跟踪内容");
  for (const p of [name, name+".lock", name+".sample.tmp"]) {
    ensure(git("check-ignore", "--", ".local/"+p), "私有文件未忽略");
  }
}
function blank() {
  const version = fs.readFileSync(join(root, "TEMPLATE_VERSION"), "utf8").trim();
  return "# 项目上下文\n\n最近有效更新：—\n项目：待初始化\n用途：待确认\n项目版本：未指定\n母模板版本："+version+
    "\n\n## 项目与入口\n\n- 启动：[本地运行](README.md#本地运行)\n- 页面：[工作台](docs/index.html)、[组件库](docs/components.html)\n- 需求：[产品 PRD](specs/PRD.md)\n\n## 当前工作\n\n当前无进行中任务。\n\n## 关键决策与约束\n\n遵循 [项目规范](AGENTS.md)。\n\n## 待确认与阻塞\n\n当前无待确认事项，无阻塞事项。\n\n## 验证与验收\n\n未开始。见 [验收标准](specs/ACCEPTANCE.md)。\n";
}
function inspect(s) {
  ensure(s.startsWith("# 项目上下文\n") && !s.includes("\0"), "摘要标题或编码异常");
  const sections = s.split(/^## /m);
  ensure(sections.length === 6 && headers.every((h,i) => sections[i+1].startsWith(h+"\n") && sections[i+1].slice(h.length).trim()), "五个区块缺失、为空或顺序错误");
  for (const key of ["最近有效更新","项目","用途","项目版本","母模板版本"]) {
    const lines = s.split("\n").filter(l => l.startsWith(key+"："));
    ensure(lines.length === 1 && lines[0].slice(key.length+1).trim(), "检查字段 "+key);
  }
  ensure(!/^(?:<<<<<<<|=======|>>>>>>>)/m.test(s), "存在未合并内容");
  ensure(!/(?:-----BEGIN [\w ]*PRIVATE KEY|(?:password|密码|cookie|authorization|token|api[_-]?key|secret)["']?\s*[:=：]\s*\S|bearer\s+\S+|gh[pousr]_\w{12}|github_pat_|sk-[\w-]{12})/i.test(s), "疑似凭证，禁止写入");
  if (!local) ensure(!/(?:\.local[\\/]|https?:\/\/|[a-z]:[\\/]|\/(?:home|Users)\/|[\w.+-]+@[\w.-]+\.\w+|1[3-9]\d{9})/i.test(s), "共享摘要含私有路径、网址或疑似个人信息");
  const warnings = [];
  if (s.length > 2000 || s.split("\n").length > 80) warnings.push("建议精简或改为索引");
  if (!s.includes("\n母模板版本："+fs.readFileSync(join(root,"TEMPLATE_VERSION"),"utf8").trim()+"\n")) warnings.push("核对模板版本");
  // Match only the PRD metadata table. No historical records or results are loaded.
  const prd = join(root, "specs", "PRD.md");
  if (stat(prd)?.isFile()) {
    const fd = fs.openSync(prd, "r");
    const header = Buffer.alloc(4096);
    try { fs.readSync(fd, header); } finally { fs.closeSync(fd); }
    const version = header.toString("utf8")
      .match(/^\|[ \t]*需求版本(?:（[^|\n]*）)?[ \t]*\|([^|\n]*)\|/m)?.[1].trim();
    if (version && !s.includes("\n项目版本："+version+"\n")) warnings.push("核对 PRD 需求版本与项目版本");
  }
  for (const [,link] of s.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    const path = resolve(root, link);
    const rel = relative(root, path);
    ensure(!isAbsolute(link) && !isAbsolute(rel) && !rel.startsWith("..") && !link.includes("://"), "仅支持项目相对索引");
    if (!stat(path)?.isFile()) warnings.push("索引目标缺失，请核对");
  }
  return warnings;
}
function run() {
  const values = args.filter(a => a !== "--local");
  ensure(["init","check","update"].includes(command) && values.length === Number(command === "update"), "用法：node context.mjs init | check | update <sha256> [--local]");
  protect();
  const current = read();
  const rev = current ? hash(current) : "missing";
  const old = normalize(current);
  const marker = local ? branch() : "";
  if (current) ensure(local ? old.startsWith("# 项目上下文\n"+marker) : !scope.test(old), "摘要范围不符，请核对分支，保留原文件");
  if (command === "check" || (command === "init" && current)) {
    ensure(current, "尚未初始化");
    return {rev, changed:false, chars:old.length, warnings:inspect(old)};
  }
  let next = blank();
  if (command === "update") {
    ensure(current && values[0] === rev, "内容已变化，请重新读取合并");
    const input = normalize(fs.readFileSync(0,"utf8"));
    ensure(!input.includes("<!-- scope:") || (local && input.startsWith("# 项目上下文\n"+marker) && !input.replace(scope,"").includes("<!-- scope:")), "不能跨范围复制私有摘要");
    inspect(input);
    next = body(input);
    if (next === body(old)) return {rev, changed:false, warnings:inspect(old)};
    next = next.replace(stamp, "最近有效更新："+new Date().toISOString());
  }
  next = next.replace("# 项目上下文\n", "# 项目上下文\n"+marker);
  const warnings = inspect(next);
  if (local) fs.mkdirSync(dir,{recursive:true, mode:0o700});
  protect();
  const tmp = file+"."+randomUUID()+".tmp";
  fs.writeFileSync(lock,"",{flag:"wx",mode:0o600});
  try {
    fs.writeFileSync(tmp,next,{flag:"wx",mode:0o600});
    protect();
    ensure(read() === current && (!local || branch() === marker), "写入冲突，请重新核对");
    if (current) fs.renameSync(tmp,file);
    else fs.linkSync(tmp,file);
  } finally {
    try { if (stat(tmp)) fs.unlinkSync(tmp); } finally { fs.unlinkSync(lock); }
  }
  return {rev:hash(next), changed:true, warnings};
}
try { console.log(JSON.stringify(run())); }
catch (e) {
  console.error(e.code || e.status ? "操作失败，检查 Git 忽略规则、文件权限和并发锁 "+(e.code || "") : e.message);
  process.exitCode = 1;
}
