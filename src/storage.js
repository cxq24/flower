import { validateState, clone, SCHEMA, migrateState } from "./game.js";
export const KEYS = ["florist.save.a", "florist.save.b"];
export class SaveError extends Error {
  constructor(message, code = "storage") {
    super(message);
    this.code = code;
  }
}
export function checksum(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
export function pack(state, revision) {
  const payload = JSON.stringify(state);
  return JSON.stringify({
    format: 1,
    revision,
    payload,
    checksum: checksum(payload),
  });
}
export function unpack(raw) {
  const e = JSON.parse(raw);
  if (e.format !== 1)
    throw new SaveError("存档来自其他版本，请保留数据并更新工具。", "version");
  if (
    !Number.isSafeInteger(e.revision) ||
    e.revision < 1 ||
    typeof e.payload !== "string" ||
    checksum(e.payload) !== e.checksum
  )
    throw new SaveError("存档校验未通过。");
  const state = JSON.parse(e.payload);
  if (
    state &&
    state.schema !== SCHEMA &&
    state.schema !== 1 &&
    state.schema !== 2 &&
    state.schema !== 3
  )
    throw new SaveError(
      "游戏存档来自其他版本，请保留数据并更新工具。",
      "version",
    );
  let migrated;
  try {
    migrated = migrateState(state);
  } catch (_) {
    throw new SaveError("存档内容校验未通过。");
  }
  if (!validateState(migrated)) throw new SaveError("存档内容校验未通过。");
  return {
    state: migrated,
    revision: e.revision,
    migrated: state.schema !== SCHEMA,
  };
}
export async function platformStorage(scope = window) {
  const xhs = scope.xhs,
    mini = xhs && xhs.miniTool;
  if (!mini)
    throw new SaveError(
      "请在小红书中打开，当前环境未提供进度保存能力。",
      "unavailable",
    );
  let options = xhs.launchOptions;
  if (!validBuild(options) && typeof mini.getLaunchOptions === "function") {
    try {
      options = await mini.getLaunchOptions();
    } catch (_) {
      /* version stays unknown */
    }
  }
  const build = validBuild(options);
  if (build === null)
    throw new SaveError(
      "暂时无法确认客户端版本，请重试。不会覆盖已有进度。",
      "version",
    );
  if (Math.floor(build / 1000) < 9460)
    throw new SaveError(
      "请升级小红书至 9.46.0 或以上，再继续保存进度。",
      "version",
    );
  if (
    typeof mini.getStorage !== "function" ||
    typeof mini.setStorage !== "function"
  )
    throw new SaveError(
      "当前客户端暂不可用存档，请重试或更新小红书。",
      "unavailable",
    );
  return {
    async read(key) {
      const r = await mini.getStorage({ key, encrypt: false });
      if (!r || r.errMsg !== "getStorage:ok")
        throw new SaveError("没有确认读取成功。");
      if (r.data === null || r.data === "") return null;
      if (typeof r.data !== "string") throw new SaveError("存档格式异常。");
      return r.data;
    },
    async write(key, data) {
      const r = await mini.setStorage({ key, data, encrypt: false });
      if (!r || r.errMsg !== "setStorage:ok")
        throw new SaveError("没有确认保存成功。");
    },
  };
}
export async function clientVersion(scope = window) {
  const xhs = scope.xhs,
    mini = xhs && xhs.miniTool;
  let options = xhs && xhs.launchOptions;
  if (
    !validBuild(options) &&
    mini &&
    typeof mini.getLaunchOptions === "function"
  ) {
    try {
      options = await mini.getLaunchOptions();
    } catch (_) {
      return null;
    }
  }
  const build = validBuild(options);
  return build === null ? null : Math.floor(build / 1000);
}
function validBuild(options) {
  const v = options && options.miniToolEnv && options.miniToolEnv.buildVersion;
  if (
    !["number", "string"].includes(typeof v) ||
    !/^[1-9]\d{6,}$/.test(String(v))
  )
    return null;
  const n = Number(v);
  return Number.isSafeInteger(n) ? n : null;
}
export class SaveStore {
  constructor(adapter) {
    this.adapter = adapter;
    this.revision = 0;
    this.currentSlot = -1;
    this.tail = Promise.resolve();
    this.ready = false;
  }
  async load() {
    this.ready = false;
    const slots = await Promise.all(
      KEYS.map(async (key, index) => {
        try {
          const raw = await this.adapter.read(key);
          if (raw === null) return { index, empty: true };
          try {
            return { index, ...unpack(raw) };
          } catch (error) {
            return { index, error, corrupt: true };
          }
        } catch (error) {
          return { index, error };
        }
      }),
    );
    // A failed read is not permission to overwrite a possibly newer record.
    if (slots.some((s) => s.error && !s.corrupt))
      throw new SaveError("未能读取已有进度，请重试。你的存档不会被重置。");
    if (slots.some((s) => s.error && s.error.code === "version"))
      throw new SaveError(
        "发现其他版本存档，请更新工具。不会覆盖已有数据。",
        "version",
      );
    const valid = slots
      .filter((s) => s.state)
      .sort((a, b) => b.revision - a.revision);
    if (!valid.length) {
      if (!slots.every((s) => s.empty))
        throw new SaveError(
          "存档暂时无法恢复，请保留数据并重试。不会自动清空。",
          "corrupt",
        );
      this.ready = true;
      return { state: null, recovered: false };
    }
    const best = valid[0];
    this.revision = best.revision;
    this.currentSlot = best.index;
    this.ready = true;
    return {
      state: clone(best.state),
      recovered: slots.some((s) => s.corrupt),
      migrated: !!best.migrated,
    };
  }
  save(state) {
    const snapshot = clone(state);
    const execute = async () => {
      if (!this.ready) throw new SaveError("请先读取已有进度。");
      if (!validateState(snapshot))
        throw new SaveError("游戏状态校验未通过，已保留上一份进度。");
      const revision = this.revision + 1,
        index = this.currentSlot === 0 ? 1 : 0,
        data = pack(snapshot, revision);
      let writeError;
      try {
        await this.adapter.write(KEYS[index], data);
      } catch (error) {
        writeError = error;
      }
      let readBack;
      try {
        readBack = await this.adapter.read(KEYS[index]);
      } catch (_) {
        throw new SaveError(
          "保存结果尚未确认，请重试。当前进度仍保留在页面中。",
          "uncertain",
        );
      }
      if (readBack !== data)
        throw new SaveError(
          writeError ? "未能保存进度，请重试。" : "保存校验未通过，请重试。",
        );
      // A reported write failure may still have committed; matching read-back confirms it.
      this.revision = revision;
      this.currentSlot = index;
      return revision;
    };
    const result = this.tail.then(execute);
    this.tail = result.catch(() => {});
    return result;
  }
}
