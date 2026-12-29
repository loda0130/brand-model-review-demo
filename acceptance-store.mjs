import { randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const specs = resolve(fileURLToPath(new URL("./specs/", import.meta.url)));
const local = resolve(fileURLToPath(new URL("./.local/", import.meta.url)));
const logs = { ai: "ACCEPTANCE_AI.jsonl", manual: "ACCEPTANCE_MANUAL.jsonl" };
const environmentFile = "ACCEPTANCE_ENV.json";
const statuses = {
  ai: ["验收通过", "验收不通过", "暂无法验收", "待确认", "待验收"],
  manual: ["人工确认通过", "人工确认不通过", "未确认"],
};

export class AcceptanceError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}

function ensure(condition, message, status) {
  if (!condition) throw new AcceptanceError(message, status);
}

function text(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function exactKeys(value, keys) {
  return value && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

async function read(directory, name, fallback) {
  try {
    ensure((await lstat(directory)).isDirectory(), "文档目录不能是链接。");
    const path = join(directory, name);
    ensure((await lstat(path)).isFile(), name + " 必须是普通文件。");
    return await readFile(path, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    if (fallback !== undefined) return fallback;
    throw new AcceptanceError("缺少文件 " + name);
  }
}

function parse(raw, name) {
  try {
    return JSON.parse(raw);
  } catch {
    throw new AcceptanceError(name + " 格式错误，请检查 JSON。");
  }
}

async function definition(name) {
  const markdown = await read(specs, name);
  const block = markdown.match(/^`{3}json[ \t]*\r?\n([\s\S]*?)^`{3}[ \t]*\r?$/m);
  const document = parse(block?.[1], name);
  ensure(Array.isArray(document?.items) && typeof document.projectId === "string" &&
    typeof document.version === "string", name + " 缺少项目、版本或清单。");
  if (document.items.length) ensure(text(document.projectId) && text(document.version), "请设置项目编号和需求版本。");
  const ids = new Set();
  for (const item of document.items) {
    ensure(item && [item.id, item.requirementId, item.title, item.module, item.expected].every(text) &&
      !ids.has(item.id), name + " 包含重复编号或缺少必要字段。");
    ids.add(item.id);
    ensure(Array.isArray(item.steps) && item.steps.every(text) && typeof item.active === "boolean",
      item.id + " 的步骤或启用状态无效。");
    if (name === "ACCEPTANCE.md") {
      ensure(Number.isSafeInteger(item.revision) && item.revision > 0, item.id + " 修订号无效。");
    } else {
      ensure(["P0", "P1", "P2"].includes(item.priority) && text(item.type) && item.steps.length &&
        typeof item.precondition === "string" && typeof item.data === "string", item.id + " 用例字段不完整。");
    }
  }
  return document;
}

export function readReference() {
  return definition("TEST_REFERENCE.md");
}

export async function check() {
  const [acceptance, reference, prd] = await Promise.all([
    definition("ACCEPTANCE.md"), readReference(), read(specs, "PRD.md"),
  ]);
  ensure(acceptance.projectId === reference.projectId && acceptance.version === reference.version,
    "产品验收与测试参考的项目或版本不一致。");
  const content = prd.replace(/<!--[\s\S]*?-->/g, "");
  for (const [, label, value] of content.matchAll(/^\|[ \t]*(项目标识|需求版本)(?:（[^|\n]*）)?[ \t]*\|([^|\n]*)\|/gm)) {
    const expected = label === "项目标识" ? acceptance.projectId : acceptance.version;
    ensure(!value.trim() || value.trim() === expected, "PRD 与验收清单的" + label + "不一致。");
  }
  const ids = new Set(content.match(/[A-Za-z0-9_-]+/g));
  for (const item of [...acceptance.items, ...reference.items]) {
    if (item.active) ensure(ids.has(item.requirementId), item.id + " 关联的需求编号未在 PRD 中找到。");
  }
  return { version: acceptance.version, acceptance: acceptance.items.length, reference: reference.items.length };
}

function validateEvent(event, kind, document) {
  const item = document.items.find(row => row.id === event?.id);
  ensure(item && Number.isSafeInteger(event.revision) && event.revision > 0 && event.revision <= item.revision &&
    statuses[kind].includes(event.status) && text(event.eventId) && text(event.environment) && text(event.version) &&
    event.projectId === document.projectId && typeof event.note === "string" && text(event.time) &&
    Number.isFinite(Date.parse(event.time)), "验收记录与项目、编号、修订号或状态不匹配。");
}

async function history(kind, document) {
  const raw = await read(local, logs[kind], "");
  const events = raw.split(/\r?\n/).filter(Boolean).map(line => parse(line, logs[kind]));
  for (const event of events) validateEvent(event, kind, document);
  return events.sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}

export async function readAcceptance() {
  const document = await definition("ACCEPTANCE.md");
  const [ai, manual, raw] = await Promise.all([
    history("ai", document), history("manual", document), read(local, environmentFile, "{}"),
  ]);
  const config = parse(raw, environmentFile);
  ensure(!config.projectId || config.projectId === document.projectId, "本地验收环境属于另一个项目。");
  return { ...document, ai, manual, environment: config.environment || "未指定" };
}

// All local writers, including separate server processes, share the same lock.
async function update(callback) {
  await mkdir(local, { recursive: true, mode: 0o700 });
  ensure((await lstat(local)).isDirectory(), "本地记录目录不能是链接。");
  const lock = join(local, "acceptance.lock");
  try {
    await writeFile(lock, String(process.pid), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new AcceptanceError("验收记录正在写入，请稍后重试。");
  }
  try {
    return await callback(await readAcceptance());
  } finally {
    await unlink(lock);
  }
}

async function replace(name, contents) {
  const stage = join(local, randomUUID() + ".tmp");
  await writeFile(stage, contents, { flag: "wx", mode: 0o600 });
  try {
    await rename(stage, join(local, name));
  } finally {
    await unlink(stage).catch(() => {});
  }
}

function saveLog(kind, events) {
  return replace(logs[kind], events.map(event => JSON.stringify(event) + "\n").join(""));
}

export function latest(state, kind, item) {
  return state[kind].findLast(event => event.id === item.id && event.revision === item.revision &&
    event.environment === state.environment);
}

function append(state, kind, change) {
  const { id, revision, status, note } = change;
  const item = state.items.find(row => row.id === id && row.active && row.revision === revision);
  ensure(item, "验收项已变更，请重新核对。");
  ensure(statuses[kind].includes(status) && typeof note === "string", "验收状态或备注无效。", 400);
  const previous = latest(state, kind, item);
  if (kind === "manual" && (previous?.eventId ?? "") !== change.base) {
    if (previous?.status === status && previous.note === note) return;
    throw new AcceptanceError(id + " 的人工确认已更新，请保留草稿并核对最新记录。");
  }
  const { projectId, version, environment } = state;
  state[kind].push({ projectId, id, revision, status, note, version, environment,
    eventId: randomUUID(), time: new Date().toISOString() });
}

export function saveManual(body) {
  return update(async state => {
    ensure(exactKeys(body, ["projectId", "version", "environment", "changes"]) &&
      Array.isArray(body.changes) && body.changes.length, "仅可提交人工确认。", 400);
    ensure(["projectId", "version", "environment"].every(key => body[key] === state[key]),
      "当前项目、版本或验收环境已变更，请重新核对。");
    ensure(state.environment !== "未指定", "请先指定验收环境。");
    for (const change of body.changes) {
      ensure(exactKeys(change, ["id", "revision", "status", "note", "base"]), "仅可提交人工确认字段。", 400);
      append(state, "manual", change);
    }
    await saveLog("manual", state.manual);
    return state;
  });
}

export function setEnvironment(environment) {
  ensure(text(environment) && environment.trim() !== "未指定", "请指定环境名称。");
  return update(async ({ projectId }) => {
    await replace(environmentFile, JSON.stringify({ projectId, environment }) + "\n");
    return { environment };
  });
}

export function record(id, revision, environment, version, status, note) {
  return update(async state => {
    ensure(environment === state.environment && version === state.version, "验收环境或需求版本已变化，请重新核对。");
    ensure(state.environment !== "未指定" && text(note), "请先指定环境，并填写实际验收备注。");
    append(state, "ai", { id, revision, status, note });
    await saveLog("ai", state.ai);
    return state.ai.at(-1);
  });
}

export function transfer(command, filename) {
  ensure(typeof filename === "string" && /^[\w-]+\.json$/i.test(filename) &&
    filename.toLowerCase() !== environmentFile.toLowerCase(), "请指定 .local 下的英文文件名，如 transfer.json。");
  return update(async state => {
    const { projectId, version, ai, manual } = state;
    ensure(text(projectId) && text(version), "请先设置项目编号及需求版本。");
    if (command === "export") {
      await writeFile(join(local, filename), JSON.stringify({ projectId, version, ai, manual }) + "\n",
        { flag: "wx", mode: 0o600 });
    } else {
      const incoming = parse(await read(local, filename), filename);
      ensure(incoming?.projectId === projectId && incoming.version === version, "导入项目或需求版本不一致。");
      for (const kind of Object.keys(logs)) {
        ensure(Array.isArray(incoming[kind]), "导入文件缺少验收历史。");
        const known = new Map(state[kind].map(event => [event.eventId, event]));
        for (const event of incoming[kind]) {
          validateEvent(event, kind, state);
          const prior = known.get(event.eventId);
          ensure(!prior || isDeepStrictEqual(prior, event), "相同记录编号的内容存在冲突。");
          if (!prior) state[kind].push(event);
          known.set(event.eventId, event);
        }
      }
      // The original package remains available to retry both idempotent merges.
      try {
        await saveLog("ai", ai);
        await saveLog("manual", manual);
      } catch {
        throw new AcceptanceError("导入未完成。请检查文件权限和磁盘空间后重新导入同一文件，已写入的历史会自动去重。");
      }
    }
    return { filename, ai: ai.length, manual: manual.length };
  });
}
