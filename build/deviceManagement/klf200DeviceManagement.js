"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var klf200DeviceManagement_exports = {};
__export(klf200DeviceManagement_exports, {
  KLF200DeviceManagement: () => KLF200DeviceManagement
});
module.exports = __toCommonJS(klf200DeviceManagement_exports);
var import_dm_utils = require("@iobroker/dm-utils");
var import_assert = __toESM(require("assert"));
var import_klf_200_api = require("klf-200-api");
class KLF200DeviceManagement extends import_dm_utils.DeviceManagement {
  async listDevices() {
    this.adapter.log.debug(`KLF200DeviceManagement: listDevices called.`);
    const devices = [];
    if (this.adapter.Products) {
      for (const product of this.adapter.Products.Products) {
        if (product) {
          devices.push({
            id: `products.${product.NodeID}`,
            name: product.Name,
            actions: [
              {
                id: "deleteProduct",
                icon: "fa-solid fa-trash-can",
                description: await this.adapter.getTranslatedObject("dm-device-product-delete"),
                handler: () => {
                  return { refresh: false };
                }
              },
              {
                id: "renameProduct",
                icon: "fa-solid fa-pen",
                description: await this.adapter.getTranslatedObject("dm-device-product-rename"),
                handler: () => {
                  return { refresh: false };
                }
              },
              {
                id: "winkProduct",
                icon: "fa-solid fa-eye",
                description: await this.adapter.getTranslatedObject("dm-device-product-wink"),
                handler: () => {
                  return { refresh: false };
                }
              }
            ]
          });
        }
      }
    }
    if (this.adapter.Groups) {
      for (const group of this.adapter.Groups.Groups) {
        if (group) {
          devices.push({
            id: `groups.${group.GroupID}`,
            name: group.Name,
            actions: [
              {
                id: "deleteGroup",
                icon: "fa-solid fa-trash-can",
                description: await this.adapter.getTranslatedObject("dm-device-group-delete"),
                handler: () => {
                  return { refresh: false };
                }
              },
              {
                id: "editGroup",
                icon: "fa-solid fa-pen",
                description: await this.adapter.getTranslatedObject("dm-device-group-edit"),
                handler: () => {
                  return { refresh: false };
                }
              }
            ]
          });
        }
      }
    }
    if (this.adapter.Scenes) {
      for (const scene of this.adapter.Scenes.Scenes) {
        if (scene) {
          devices.push({
            id: `scenes.${scene.SceneID}`,
            name: scene.SceneName,
            actions: [
              {
                id: "deleteScene",
                icon: "fa-solid fa-trash-can",
                description: await this.adapter.getTranslatedObject("dm-device-scene-delete"),
                handler: () => {
                  return { refresh: false };
                }
              },
              {
                id: "renameScene",
                icon: "fa-solid fa-pen",
                description: await this.adapter.getTranslatedObject("dm-device-scene-rename"),
                handler: () => {
                  return { refresh: false };
                }
              }
            ]
          });
        }
      }
    }
    this.adapter.log.debug(`KLF200DeviceManagement: listDevices: Returning ${JSON.stringify(devices)}.`);
    return Promise.resolve(devices);
  }
  async getInstanceInfo() {
    this.adapter.log.debug(`KLF200DeviceManagement: getInstanceInfo called.`);
    const instanceDetails = {
      ...await Promise.resolve(super.getInstanceInfo()),
      apiVersion: "v1",
      actions: [
        {
          id: "discover",
          icon: "fas fa-search",
          title: "",
          description: await this.adapter.getTranslatedObject("dm-instance-discover"),
          handler: () => {
            return { refresh: false };
          }
        },
        {
          id: "addGroup",
          icon: "fas fa-link",
          title: "",
          description: await this.adapter.getTranslatedObject("dm-instance-creategroup"),
          handler: () => {
            return { refresh: false };
          }
        },
        {
          id: "addScene",
          icon: "fas fa-play",
          title: "",
          description: await this.adapter.getTranslatedObject("dm-instance-createscene"),
          handler: () => {
            return { refresh: false };
          }
        }
        // {
        // 	id: "sendToRemote",
        // 	icon: "fas fa-upload",
        // 	title: "",
        // 	description: await this.adapter.getTranslatedObject("dm-instance-sendtoremote"),
        // 	handler: () => {
        // 		return { refresh: false };
        // 	},
        // },
        // {
        // 	id: "receiveFromRemote",
        // 	icon: "fas fa-download",
        // 	title: "",
        // 	description: await this.adapter.getTranslatedObject("dm-instance-receivefromremote"),
        // 	handler: () => {
        // 		return { refresh: false };
        // 	},
        // },
      ]
    };
    this.adapter.log.debug(
      `KLF200DeviceManagement: getInstanceInfo: Returning ${JSON.stringify(instanceDetails)}.`
    );
    return Promise.resolve(instanceDetails);
  }
  // protected override getDeviceDetails(id: string): RetVal<DeviceDetails | null | { error: string }> {}
  async handleInstanceAction(actionId, context) {
    switch (actionId) {
      case "discover":
        return this.handleInstanceDiscover(context);
      case "addGroup":
        return this.handleAddGroup(context);
      case "addScene":
        return this.handleAddScene(context);
      case "sendToRemote":
        return this.handleSendToRemote(context);
      case "receiveFromRemote":
        return this.handleReceiveFromRemote(context);
      default:
        throw new Error(`Instance action ${actionId} is unknown.`);
    }
  }
  async handleDeviceAction(deviceId, actionId, context) {
    switch (actionId) {
      case "deleteProduct":
        return this.handleProductDelete(deviceId, context);
      case "renameProduct":
        return this.handleProductRename(deviceId, context);
      case "winkProduct":
        return this.handleProductWink(deviceId, context);
      case "deleteGroup":
        return this.handleGroupDelete(deviceId, context);
      case "editGroup":
        return this.handleEditGroup(deviceId, context);
      case "deleteScene":
        return this.handleSceneDelete(deviceId, context);
      case "renameScene":
        return this.handleSceneRename(deviceId, context);
      default:
        throw new Error(`Device action ${actionId} is unknown.`);
    }
  }
  async handleInstanceDiscover(context) {
    const progressDialog = await (context == null ? void 0 : context.openProgress(
      await this.adapter.translate("dm-instance-discover-progress-title"),
      { indeterminate: true }
    ));
    try {
      try {
        const refresh = await this.adapter.onDiscover();
        return { refresh };
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-instance-discover-progress-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return { refresh: true };
    } finally {
      await (progressDialog == null ? void 0 : progressDialog.close());
    }
  }
  async handleSendToRemote(context) {
    (0, import_assert.default)(context, "handleSendToRemote: Action context shouldn't be null or undefined.");
    await context.showMessage("Not implemented.");
    return { refresh: false };
  }
  async handleReceiveFromRemote(context) {
    (0, import_assert.default)(context, "handleReceiveFromRemote: Action context shouldn't be null or undefined.");
    await context.showMessage("Not implemented.");
    return { refresh: false };
  }
  async handleProductDelete(deviceId, context) {
    const productId = parseInt(deviceId.split(".").reverse()[0]);
    const confirmationDialog = await (context == null ? void 0 : context.showConfirmation(
      await this.adapter.translate("dm-device-product-delete-confirm", { productId: productId.toString() })
    ));
    if (confirmationDialog) {
      try {
        await this.adapter.onRemoveProduct(productId);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-device-product-delete-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return Promise.resolve({ refresh: true });
    } else {
      return Promise.resolve({ refresh: false });
    }
  }
  async handleProductRename(deviceId, context) {
    var _a;
    const productId = parseInt(deviceId.split(".").reverse()[0]);
    const product = (_a = this.adapter.Products) == null ? void 0 : _a.Products[productId];
    if (!product) {
      throw new Error(`Product with ID ${productId} not found in adapter.`);
    }
    const oldName = product.Name;
    (0, import_assert.default)(context, "handleProductRename: Action context shouldn't be null or undefined.");
    const newName = await this.showRenameForm(
      context,
      await this.adapter.getTranslatedObject("dm-device-product-rename-form-title"),
      await this.adapter.getTranslatedObject("dm-device-product-rename-form-label"),
      oldName
    );
    if (newName !== void 0) {
      try {
        await this.adapter.onRenameProduct(productId, newName);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-device-product-rename-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return { refresh: true };
    } else {
      return { refresh: false };
    }
  }
  async handleProductWink(deviceId, context) {
    const productId = parseInt(deviceId.split(".").reverse()[0]);
    try {
      await this.adapter.onWinkProduct(productId);
    } catch (error) {
      await (context == null ? void 0 : context.showMessage(
        `${await this.adapter.translate("dm-device-product-wink-error")}
${this.getErrorMessage(error)}.`
      ));
    }
    return Promise.resolve({ refresh: false });
  }
  async showGroupEditDialog(context, groupEditDialogData) {
    var _a, _b, _c, _d, _e, _f;
    const form = {
      type: "panel",
      items: {
        groupId: {
          type: "text",
          label: "Group ID",
          disabled: "true",
          hidden: "data.groupId === undefined",
          placeholder: await this.adapter.getTranslatedObject(
            "dm-device-group-edit-form-groupId-placeholder"
          )
        },
        groupName: {
          type: "text",
          label: "Group name",
          validator: "data.groupName !== undefined && data.groupName !== ''",
          validatorErrorText: await this.adapter.translate(
            "dm-device-group-edit-form-groupName-validatorErrorText"
          ),
          validatorNoSaveOnError: true
        },
        tableHeaderCB: {
          type: "staticText",
          xs: 2,
          newLine: true,
          text: "ID",
          controlStyle: {}
        },
        tableHeaderProductName: {
          type: "staticText",
          text: await this.adapter.translate("dm-device-group-edit-form-tableHeaderProductName-label"),
          controlStyle: {}
        }
      }
    };
    const formData = {
      groupId: groupEditDialogData.groupId,
      groupName: groupEditDialogData.groupName
    };
    if (this.adapter.Products) {
      const productsByTypeMap = /* @__PURE__ */ new Map();
      for (const product of (_a = this.adapter.Products) == null ? void 0 : _a.Products) {
        if (!productsByTypeMap.has(product.TypeID)) {
          productsByTypeMap.set(product.TypeID, []);
        }
        (_b = productsByTypeMap.get(product.TypeID)) == null ? void 0 : _b.push(`data.cb_${product.NodeID} === true`);
      }
      const conditionsMap = /* @__PURE__ */ new Map();
      for (const actuatorType of productsByTypeMap.keys()) {
        let condition = "";
        for (const otherActuatorType of productsByTypeMap.keys()) {
          if (otherActuatorType === actuatorType)
            continue;
          const addCondition = (_c = productsByTypeMap.get(otherActuatorType)) == null ? void 0 : _c.join(" || ");
          if (addCondition !== void 0 && addCondition !== "") {
            condition = condition === "" ? addCondition : [condition, addCondition].join(" || ");
          }
        }
        if (condition !== "") {
          conditionsMap.set(actuatorType, condition);
        }
      }
      for (const product of (_d = this.adapter.Products) == null ? void 0 : _d.Products) {
        if (product) {
          const cbName = `cb_${product.NodeID}`;
          form.items[cbName] = {
            type: "checkbox",
            xs: 2,
            newLine: true,
            label: `${product.NodeID}`,
            disabled: conditionsMap.get(product.TypeID)
          };
          form.items[`${product.NodeID}_name`] = {
            type: "staticText",
            text: product.Name,
            tooltip: import_klf_200_api.ActuatorType[product.TypeID],
            data: product.TypeID,
            disabled: conditionsMap.get(product.TypeID),
            controlStyle: {}
          };
          formData[cbName] = groupEditDialogData.products.includes(product.NodeID);
          if (!productsByTypeMap.has(product.TypeID)) {
            productsByTypeMap.set(product.TypeID, []);
          }
          (_e = productsByTypeMap.get(product.TypeID)) == null ? void 0 : _e.push(cbName);
        }
      }
    }
    const resultFormData = await context.showForm(form, {
      data: formData,
      title: groupEditDialogData.dialogTitle
    });
    if (resultFormData === void 0)
      return void 0;
    const result = {
      groupId: groupEditDialogData.groupId,
      groupName: resultFormData.groupName,
      products: []
    };
    if (this.adapter.Products) {
      for (const product of (_f = this.adapter.Products) == null ? void 0 : _f.Products) {
        if (product) {
          const cbName = `cb_${product.NodeID}`;
          if (resultFormData[cbName]) {
            result.products.push(product.NodeID);
          }
        }
      }
    }
    return result;
  }
  async handleAddGroup(context) {
    (0, import_assert.default)(context, "handleAddGroup: Action context shouldn't be null or undefined.");
    const newGroup = await this.showGroupEditDialog(context, {
      dialogTitle: await this.adapter.getTranslatedObject("dm-instance-creategroup-form-title"),
      products: []
    });
    if (newGroup === void 0) {
      return { refresh: false };
    } else {
      try {
        await this.adapter.onAddGroup(newGroup.groupName || "", newGroup.products);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-instance-creategroup-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return { refresh: true };
    }
  }
  async handleEditGroup(deviceId, context) {
    var _a;
    const groupId = parseInt(deviceId.split(".").reverse()[0]);
    const group = (_a = this.adapter.Groups) == null ? void 0 : _a.Groups[groupId];
    if (!group) {
      throw new Error(`Group with ID ${groupId} not found in adapter.`);
    }
    (0, import_assert.default)(context, "handleAddGroup: Action context shouldn't be null or undefined.");
    const editGroup = await this.showGroupEditDialog(context, {
      dialogTitle: await this.adapter.getTranslatedObject("dm-device-group-edit-form-title"),
      groupId,
      groupName: group.Name,
      products: group.Nodes
    });
    if (editGroup === void 0) {
      return { refresh: false };
    } else {
      try {
        await this.adapter.onChangeGroup(groupId, editGroup.groupName || "", editGroup.products);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-device-group-edit-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return { refresh: true };
    }
  }
  async handleAddScene(context) {
    var _a;
    (0, import_assert.default)(context, "handleAddScene: Action context shouldn't be null or undefined.");
    const differentNameCondition = `[${(_a = this.adapter.Scenes) == null ? void 0 : _a.Scenes.filter((scene) => scene !== void 0).map((scene) => {
      return `"${scene.SceneName.replace(/(\\|")/g, "\\$1")}"`;
    }).join(",")}]`;
    const newSceneName = await this.showRenameForm(
      context,
      await this.adapter.getTranslatedObject("dm-instance-createscene-form-title"),
      await this.adapter.getTranslatedObject("dm-instance-createscene-form-label"),
      "",
      `data.name !== undefined && data.name.trim() !== ''${differentNameCondition === "" ? "" : ` && !${differentNameCondition}.includes(data.name)`}`,
      differentNameCondition === "" ? void 0 : await this.adapter.translate("dm-instance-createscene-form-unique-name-condition")
    );
    if (newSceneName !== void 0) {
      let dlg;
      try {
        dlg = await context.openProgress("Add scene", {
          indeterminate: true,
          label: await this.adapter.getTranslatedObject("dm-instance-createscene-progress-initialization")
        });
        const failedNodes = await this.adapter.onNewSceneInitialize();
        await (dlg == null ? void 0 : dlg.close());
        dlg = void 0;
        const confirmationDialog = await context.showConfirmation(
          failedNodes.length === 0 ? await this.adapter.getTranslatedObject("dm-instance-createscene-progress-use-remote") : await this.adapter.getTranslatedObject(
            "dm-instance-createscene-progress-use-remote-with-failed-nodes",
            { failedNodes: failedNodes.join(", ") }
          )
        );
        if (!confirmationDialog) {
          await this.adapter.onNewSceneCancel();
        } else {
          await this.adapter.onNewSceneSave(newSceneName);
          return { refresh: true };
        }
      } catch (error) {
        await (dlg == null ? void 0 : dlg.close());
        dlg = void 0;
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-instance-createscene-error")}
${this.getErrorMessage(error)}.`
        ));
        return { refresh: true };
      }
    }
    return { refresh: false };
  }
  async handleGroupDelete(deviceId, context) {
    const groupId = parseInt(deviceId.split(".").reverse()[0]);
    const confirmationDialog = await (context == null ? void 0 : context.showConfirmation(
      await this.adapter.getTranslatedObject("dm-device-group-delete-confirm", { groupId: groupId.toString() })
    ));
    if (confirmationDialog) {
      try {
        await this.adapter.onRemoveGroup(groupId);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-device-group-delete-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return Promise.resolve({ refresh: true });
    } else {
      return Promise.resolve({ refresh: false });
    }
  }
  async handleSceneDelete(deviceId, context) {
    const sceneId = parseInt(deviceId.split(".").reverse()[0]);
    const confirmationDialog = await (context == null ? void 0 : context.showConfirmation(
      await this.adapter.getTranslatedObject("dm-device-scene-delete-confirm", { sceneId: sceneId.toString() })
    ));
    if (confirmationDialog) {
      try {
        await this.adapter.onRemoveScene(sceneId);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-device-scene-delete-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return Promise.resolve({ refresh: true });
    } else {
      return Promise.resolve({ refresh: false });
    }
  }
  async handleSceneRename(deviceId, context) {
    var _a;
    const sceneId = parseInt(deviceId.split(".").reverse()[0]);
    const scene = (_a = this.adapter.Scenes) == null ? void 0 : _a.Scenes[sceneId];
    if (!scene) {
      throw new Error(`Scene with ID ${sceneId} not found in adapter.`);
    }
    const oldName = scene.SceneName;
    (0, import_assert.default)(context, "handleSceneRename: Action context shouldn't be null or undefined.");
    const newName = await this.showRenameForm(
      context,
      await this.adapter.getTranslatedObject("dm-device-scene-rename-form-title"),
      await this.adapter.getTranslatedObject("dm-device-scene-rename-form-label"),
      oldName
    );
    if (newName !== void 0) {
      try {
        await this.adapter.onRenameScene(sceneId, newName);
      } catch (error) {
        await (context == null ? void 0 : context.showMessage(
          `${await this.adapter.translate("dm-device-scene-rename-error")}
${this.getErrorMessage(error)}.`
        ));
      }
      return { refresh: true };
    } else {
      return { refresh: false };
    }
  }
  async showRenameForm(context, title, label, oldValue, validator, validatorErrorText) {
    const formSchema = {
      type: "panel",
      items: {
        name: {
          type: "text",
          label,
          validator,
          validatorErrorText
        }
      }
    };
    const formData = {
      name: oldValue
    };
    const resultForm = await context.showForm(formSchema, {
      data: formData,
      title
    });
    return resultForm == null ? void 0 : resultForm.name;
  }
  getErrorMessage(error) {
    let message;
    if (error instanceof Error) {
      message = error.message;
    } else if (typeof error === "string") {
      message = error;
    } else {
      message = JSON.stringify(error);
    }
    return message;
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  KLF200DeviceManagement
});
//# sourceMappingURL=klf200DeviceManagement.js.map
