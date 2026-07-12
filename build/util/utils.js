"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var utils_exports = {};
__export(utils_exports, {
  ArrayCount: () => ArrayCount,
  convertErrorToString: () => convertErrorToString,
  waitForSessionFinishedNtfAsync: () => waitForSessionFinishedNtfAsync
});
module.exports = __toCommonJS(utils_exports);
var import_klf_200_api = require("klf-200-api");
function ArrayCount(arr) {
  return arr.map((element) => element !== null && element !== void 0 ? 1 : 0).reduce((previousValue, currentValue) => previousValue + currentValue, 0);
}
function convertErrorToString(e) {
  let result = "";
  if (typeof e === "string") {
    result = e;
  } else if (e instanceof Error) {
    result = e.toString();
  }
  return result;
}
function waitForSessionFinishedNtfAsync(adapter, connection, sessionId, timeout = 3e3) {
  return new Promise((resolve, reject) => {
    let sessionHandler = void 0;
    const timeoutHandle = adapter.setTimeout(() => {
      sessionHandler == null ? void 0 : sessionHandler.dispose();
      sessionHandler = void 0;
      reject(new Error("Timeout error"));
    }, timeout);
    sessionHandler = connection.on(
      (event) => {
        if (event.SessionID === sessionId) {
          adapter.clearTimeout(timeoutHandle);
          sessionHandler == null ? void 0 : sessionHandler.dispose();
          resolve();
        }
      },
      [import_klf_200_api.GatewayCommand.GW_SESSION_FINISHED_NTF]
    );
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ArrayCount,
  convertErrorToString,
  waitForSessionFinishedNtfAsync
});
//# sourceMappingURL=utils.js.map
