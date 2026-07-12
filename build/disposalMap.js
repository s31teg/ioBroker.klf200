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
var disposalMap_exports = {};
__export(disposalMap_exports, {
  DisposalMap: () => DisposalMap
});
module.exports = __toCommonJS(disposalMap_exports);
class DisposalMap extends Map {
  /**
   * disposeId
   */
  async disposeId(id) {
    var _a;
    const idList = [];
    for (const key of this.keys()) {
      if (key.startsWith(id))
        idList.push(key);
    }
    for (const key of idList) {
      await Promise.resolve((_a = this.get(key)) == null ? void 0 : _a.dispose());
      this.delete(key);
    }
  }
  async disposeAll() {
    for (const disposable of this.values()) {
      await Promise.resolve(disposable.dispose());
    }
    this.clear();
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DisposalMap
});
//# sourceMappingURL=disposalMap.js.map
