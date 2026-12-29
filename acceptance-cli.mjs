import { check, latest, readAcceptance, record, setEnvironment, transfer } from "./acceptance-store.mjs";

async function run(command, ...args) {
  switch (command) {
    case "check":
      return check();
    case "env":
      return setEnvironment(args[0]);
    case "record":
      return record(args[0], Number(args[1]), args[2], args[3], args[4], args[5]);
    case "resume":
    case "regress": {
      const state = await readAcceptance();
      const items = state.items.filter(item => {
        if (!item.active) return false;
        const ai = latest(state, "ai", item);
        const manual = latest(state, "manual", item);
        if (command === "regress") {
          return ai?.status === "验收不通过" || manual?.status === "人工确认不通过";
        }
        return !ai || ["待验收", "待确认", "暂无法验收"].includes(ai.status);
      });
      return { projectId: state.projectId, version: state.version, environment: state.environment, items };
    }
    case "export":
    case "import":
      return transfer(command, args[0]);
    default:
      throw new Error("用法：node acceptance-cli.mjs check | env <环境> | record <编号> <修订号> <环境> <需求版本> <状态> <备注> | resume | regress | export/import <文件名.json>");
  }
}

try {
  console.log(JSON.stringify(await run(...process.argv.slice(2)), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
