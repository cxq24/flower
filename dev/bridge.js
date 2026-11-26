/* Development-only platform double. Never copied into dist/ or the upload ZIP. */
(function () {
  "use strict";
  window.__FLORIST_DEMO__ = true;
  const prefix = "florist.demo.";
  window.xhs = {
    launchOptions: { miniToolEnv: { buildVersion: 9550000 } },
    miniTool: {
      getLaunchOptions: async function () {
        return window.xhs.launchOptions;
      },
      getStorage: async function (o) {
        if (window.__SAVE_FAIL__ === "read") throw new Error("演示读取失败");
        return {
          errMsg: "getStorage:ok",
          data: localStorage.getItem(prefix + o.key) || "",
        };
      },
      setStorage: async function (o) {
        if (window.__SAVE_FAIL__ === "write") throw new Error("演示写入失败");
        localStorage.setItem(prefix + o.key, o.data);
        return { errMsg: "setStorage:ok" };
      },
      getStorageInfo: async function () {
        return {
          keys: Object.keys(localStorage).filter(
            (k) => k.indexOf(prefix) === 0,
          ),
          usedBytes: 0,
          limitBytes: 10485760,
        };
      },
    },
  };
})();
