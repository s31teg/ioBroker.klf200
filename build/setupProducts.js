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
var setupProducts_exports = {};
__export(setupProducts_exports, {
  SetupProducts: () => SetupProducts
});
module.exports = __toCommonJS(setupProducts_exports);
var import_klf_200_api = require("klf-200-api");
var import_converter = require("./util/converter");
var import_propertyLink = require("./util/propertyLink");
var import_stateHelper = require("./util/stateHelper");
var import_utils = require("./util/utils");
class SetupProducts {
  static async createProductsAsync(adapter, products, disposalMap, productLimitationError) {
    const currentProductsList = await adapter.getChannelsOfAsync(`products`);
    adapter.log.debug(`Current Product List: ${JSON.stringify(currentProductsList)}`);
    const channelsToRemove = currentProductsList.filter(
      (channel) => !products.some((product) => {
        return product && product.NodeID === Number.parseInt(channel._id.split(".").reverse()[0]);
      })
    );
    for (const channel of channelsToRemove) {
      const channelId = channel._id.split(".").reverse()[0];
      const productId = `products.${channelId}`;
      await disposalMap.disposeId(productId);
      await adapter.delObjectAsync(productId, { recursive: true });
    }
    if (channelsToRemove.length !== 0) {
      adapter.log.info(`${channelsToRemove.length} unknown products removed.`);
    }
    for (const product of products) {
      if (product) {
        await SetupProducts.createProductAsync(adapter, product, disposalMap, productLimitationError);
      }
    }
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.productsFound`,
      {
        name: "Number of products found",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        def: 0,
        desc: "Number of products connected to the interface"
      },
      {},
      (0, import_utils.ArrayCount)(products)
    );
  }
  static async createProductAsync(adapter, product, disposalMap, productLimitationError) {
    adapter.log.info(`Setup objects for product ${product.Name}.`);
    const states = {};
    for (let pct = 0; pct <= 100; pct++) {
      states[`${51200 / 100 * pct}`] = `${pct}%`;
    }
    for (let pct = -100; pct <= 100; pct++) {
      states[`${2e3 / 200 * (pct + 100) + 51456}`] = `${pct < 0 ? "" : "+"}${pct}%`;
    }
    states[`${53504}`] = "Target";
    states[`${53760}`] = "Current";
    states[`${54016}`] = "Default";
    states[`${54272}`] = "Ignore";
    const statesReverse = {};
    for (let pct = 0; pct <= 100; pct++) {
      statesReverse[`${51200 / 100 * (100 - pct)}`] = `${pct}%`;
    }
    for (let pct = -100; pct <= 100; pct++) {
      statesReverse[`${2e3 / 200 * (-pct + 100) + 51456}`] = `${pct < 0 ? "" : "+"}${pct}%`;
    }
    statesReverse[`${53504}`] = "Target";
    statesReverse[`${53760}`] = "Current";
    statesReverse[`${54016}`] = "Default";
    statesReverse[`${54272}`] = "Ignore";
    const InverseProductTypes = [
      import_klf_200_api.ActuatorType.WindowOpener,
      import_klf_200_api.ActuatorType.Light,
      import_klf_200_api.ActuatorType.OnOffSwitch,
      import_klf_200_api.ActuatorType.VentilationPoint,
      import_klf_200_api.ActuatorType.ExteriorHeating
    ];
    const statesLimitationTimeRaw = {};
    for (let value = 0; value <= 252; value++) {
      statesLimitationTimeRaw[`${value}`] = `${import_klf_200_api.LockTime.lockTimeValueToLockTimeForLimitation(value)} seconds`;
    }
    statesLimitationTimeRaw["253"] = "Forever";
    await adapter.extendObject(`products.${product.NodeID}`, {
      type: "channel",
      common: {
        name: product.Name,
        role: import_converter.roleConverter.convert(product.TypeID)
      },
      native: {}
    });
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.category`,
      {
        name: "category",
        role: import_converter.roleConverter.convert(product.TypeID),
        type: "string",
        read: true,
        write: false,
        desc: "Category of the registered product"
      },
      {},
      product.Category
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.currentPosition`,
      {
        name: "currentPosition",
        role: import_converter.levelConverter.convert(product.TypeID),
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 100,
        unit: "%",
        desc: "Opening level in percent"
      },
      {},
      Math.round(product.CurrentPosition * 100)
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.currentPositionRaw`,
      {
        name: "currentPositionRaw",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        desc: "Raw value of current position"
      },
      {},
      product.CurrentPositionRaw
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.FP1CurrentPositionRaw`,
      {
        name: "FP1CurrentPositionRaw",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        desc: "Raw value of current position of functional parameter 1"
      },
      {},
      product.FP1CurrentPositionRaw
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.FP2CurrentPositionRaw`,
      {
        name: "FP2CurrentPositionRaw",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        desc: "Raw value of current position of functional parameter 2"
      },
      {},
      product.FP2CurrentPositionRaw
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.FP3CurrentPositionRaw`,
      {
        name: "FP3CurrentPositionRaw",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        desc: "Raw value of current position of functional parameter 3"
      },
      {},
      product.FP3CurrentPositionRaw
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.FP4CurrentPositionRaw`,
      {
        name: "FP4CurrentPositionRaw",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        desc: "Raw value of current position of functional parameter 4"
      },
      {},
      product.FP4CurrentPositionRaw
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.nodeVariation`,
      {
        name: "nodeVariation",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 255,
        desc: "Node Variation",
        states: {
          "0": "NotSet",
          "1": "TopHung",
          "2": "Kip",
          "3": "FlatRoof",
          "4": "SkyLight"
        }
      },
      {},
      product.NodeVariation
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.order`,
      {
        name: "order",
        role: "value",
        type: "number",
        read: true,
        write: true,
        min: 0,
        max: 65535,
        desc: "Custom order of products"
      },
      {},
      product.Order
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.placement`,
      {
        name: "placement",
        role: "value",
        type: "number",
        read: true,
        write: true,
        min: 0,
        max: 255,
        desc: "Placement (house = 0 or room number)"
      },
      {},
      product.Placement
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.powerSaveMode`,
      {
        name: "powerSaveMode",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 255,
        desc: "Power save mode",
        states: {
          "0": "AlwaysAlive",
          "1": "LowPowerMode"
        }
      },
      {},
      product.PowerSaveMode
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.productType`,
      {
        name: "productType",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        desc: "Product type"
      },
      {},
      product.ProductType
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.remainingTime`,
      {
        name: "remainingTime",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 65535,
        unit: "s",
        desc: "Remaining time of current operation in seconds"
      },
      {},
      product.RemainingTime
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.runStatus`,
      {
        name: "runStatus",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 255,
        desc: "Current run status",
        states: {
          "0": "ExecutionCompleted",
          "1": "ExecutionFailed",
          "2": "ExecutionActive"
        }
      },
      {},
      product.RunStatus
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.serialNumber`,
      {
        name: "serialNumber",
        role: "value",
        type: "string",
        read: true,
        write: false,
        desc: "Serial number"
      },
      {},
      `${product.SerialNumber.toString("hex").replace(/(..)/g, ":$1").slice(1)}`
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.state`,
      {
        name: "state",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 255,
        desc: "Operating state",
        states: {
          "0": "NonExecuting",
          "1": "Error",
          "2": "NotUsed",
          "3": "WaitingForPower",
          "4": "Executing",
          "5": "Done",
          "255": "Unknown"
        }
      },
      {},
      product.State
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.statusReply`,
      {
        name: "statusReply",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 255,
        desc: "Status reply",
        states: {
          "0": "Unknown",
          "1": "Ok",
          "2": "NoContact",
          "3": "ManuallyOperated",
          "4": "Blocked",
          "5": "WrongSystemKey",
          "6": "PriorityLevelLocked",
          "7": "ReachedWrongPosition",
          "8": "ErrorDuringExecution",
          "9": "NoExecution",
          "10": "Calibrating",
          "11": "PowerConsumptionTooHigh",
          "12": "PowerConsumptionTooLow",
          "13": "LockPositionOpen",
          "14": "MotionTimeTooLongCommunicationEnded",
          "15": "ThermalProtection",
          "16": "ProductNotOperational",
          "17": "FilterMaintenanceNeeded",
          "18": "BatteryLevel",
          "19": "TargetModified",
          "20": "ModeNotImplemented",
          "21": "CommandIncompatibleToMovement",
          "22": "UserAction",
          "23": "DeadBoltError",
          "24": "AutomaticCycleEngaged",
          "25": "WrongLoadConnected",
          "26": "ColourNotReachable",
          "27": "TargetNotReachable",
          "28": "BadIndexReceived",
          "29": "CommandOverruled",
          "30": "NodeWaitingForPower",
          "223": "InformationCode",
          "224": "ParameterLimited",
          "225": "LimitationByLocalUser",
          "226": "LimitationByUser",
          "227": "LimitationByRain",
          "228": "LimitationByTimer",
          "230": "LimitationByUps",
          "231": "LimitationByUnknownDevice",
          "234": "LimitationBySAAC",
          "235": "LimitationByWind",
          "236": "LimitationByMyself",
          "237": "LimitationByAutomaticCycle",
          "238": "LimitationByEmergency"
        }
      },
      {},
      product.StatusReply
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.subType`,
      {
        name: "subType",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 63,
        desc: ""
      },
      {},
      product.SubType
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.targetPosition`,
      {
        name: "targetPosition",
        role: import_converter.levelConverter.convert(product.TypeID),
        type: "number",
        read: true,
        write: true,
        min: 0,
        max: 100,
        unit: "%",
        desc: "Target opening level in percent. Set this value to move the product to that value, e.g. open a window, move a roller shutter."
      },
      {},
      Math.round(product.TargetPosition * 100)
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.targetPositionRaw`,
      {
        name: "targetPositionRaw",
        role: "value",
        type: "number",
        read: true,
        write: true,
        min: 0,
        max: 65535,
        desc: "Target position raw value",
        states: InverseProductTypes.indexOf(product.TypeID) === -1 ? states : statesReverse
      },
      {},
      product.TargetPositionRaw
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.timestamp`,
      {
        name: "timestamp",
        role: "value",
        type: "string",
        read: true,
        write: false,
        desc: "Timestamp of the last data"
      },
      {},
      product.TimeStamp.toString()
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.typeID`,
      {
        name: "typeID",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 1023,
        desc: "Product type",
        states: {
          "0": "NO_TYPE",
          "1": "VenetianBlind",
          "2": "RollerShutter",
          "3": "Awning",
          "4": "WindowOpener",
          "5": "GarageOpener",
          "6": "Light",
          "7": "GateOpener",
          "8": "RollingDoorOpener",
          "9": "Lock",
          "10": "Blind",
          "12": "Beacon",
          "13": "DualShutter",
          "14": "HeatingTemperatureInterface",
          "15": "OnOffSwitch",
          "16": "HorizontalAwning",
          "17": "ExternalVentianBlind",
          "18": "LouvreBlind",
          "19": "CurtainTrack",
          "20": "VentilationPoint",
          "21": "ExteriorHeating",
          "22": "HeatPump",
          "23": "IntrusionAlarm",
          "24": "SwingingShutter"
        }
      },
      {},
      product.TypeID
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.velocity`,
      {
        name: "velocity",
        role: "value",
        type: "number",
        read: true,
        write: false,
        min: 0,
        max: 255,
        desc: "Velocity of the product",
        states: {
          "0": "Default",
          "1": "Silent",
          "2": "Fast",
          "255": "NotAvailable"
        }
      },
      {},
      product.Velocity
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.stop`,
      {
        name: "stop",
        role: "button.play",
        type: "boolean",
        read: false,
        write: true,
        desc: "Set to true to stop the current operation"
      },
      {},
      false
    );
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.wink`,
      {
        name: "wink",
        role: "button.play",
        type: "boolean",
        read: false,
        write: true,
        desc: "Set to true to let the product wink"
      },
      {},
      false
    );
    for (const parameterCounter of [1, 2, 3, 4]) {
      const stateName = `targetFP${parameterCounter}Raw`;
      const common = {
        name: stateName,
        role: "value",
        type: "number",
        read: false,
        write: true,
        min: 0,
        max: 65535,
        desc: "Target position raw value",
        def: 54272,
        // Ignore value
        states
      };
      await import_stateHelper.StateHelper.createAndSetStateAsync(
        adapter,
        `products.${product.NodeID}.${stateName}`,
        common,
        {},
        54272
      );
    }
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.refreshProduct`,
      {
        name: "refreshProduct",
        role: "button.play",
        type: "boolean",
        read: false,
        write: true,
        desc: "Set to true to re-read the state of the product from the KLF-200"
      },
      {},
      false
    );
    for (const parameter of [
      import_klf_200_api.ParameterActive.MP,
      import_klf_200_api.ParameterActive.FP1,
      import_klf_200_api.ParameterActive.FP2,
      import_klf_200_api.ParameterActive.FP3,
      import_klf_200_api.ParameterActive.FP4
    ]) {
      if (!productLimitationError.has(JSON.stringify([product.NodeID, parameter]))) {
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}MinRaw`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}MinRaw`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            max: 65535,
            desc: `Min limitation of ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`} raw value`,
            states: InverseProductTypes.indexOf(product.TypeID) === -1 ? states : statesReverse
          },
          {},
          product.getLimitationMinRaw(parameter)
        );
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}MaxRaw`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}MaxRaw`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            max: 65535,
            desc: `Max limitation of ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`} raw value`,
            states: InverseProductTypes.indexOf(product.TypeID) === -1 ? states : statesReverse
          },
          {},
          product.getLimitationMaxRaw(parameter)
        );
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Min`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}Min`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            max: 100,
            unit: "%",
            desc: `Min limitation of ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`} in percent`
          },
          {},
          Math.round(product.getLimitationMin(parameter) * 100)
        );
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Max`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}Max`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            max: 100,
            unit: "%",
            desc: `Max limitation of ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`} in percent`
          },
          {},
          Math.round(product.getLimitationMax(parameter) * 100)
        );
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Originator`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}Originator`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            max: 255,
            desc: `Origin of the limitation for ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`}`,
            states: {
              "1": "User remote control",
              "2": "Rain sensor",
              "3": "Timer controlled",
              "5": "UPS unit",
              "8": "Stand alone automatic controls (SAAC)",
              "9": "Wind sensor",
              "11": "Electric load shed",
              "12": "Local light sensor",
              "13": "Unspecified environment sensor",
              "255": "Emergency controlled"
            }
          },
          {},
          product.getLimitationOriginator(parameter)
        );
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}TimeRaw`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}TimeRaw`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            max: 255,
            desc: `Limitation time raw value of ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`}`,
            states: statesLimitationTimeRaw
          },
          {},
          product.getLimitationTimeRaw(parameter)
        );
        let limitationTime = NaN;
        try {
          limitationTime = product.getLimitationTime(parameter);
        } catch (error) {
          if (error instanceof Error && error.message === "Lock time value out of range.") {
            limitationTime = NaN;
          }
        }
        await import_stateHelper.StateHelper.createAndSetStateAsync(
          adapter,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Time`,
          {
            name: `limitation${import_klf_200_api.ParameterActive[parameter]}Time`,
            role: "value",
            type: "number",
            read: true,
            write: false,
            min: 0,
            desc: `Limitation time of ${parameter === import_klf_200_api.ParameterActive.MP ? "main parameter" : `functional parameter ${parameter.valueOf()}`} in seconds`
          },
          {},
          limitationTime
        );
      } else {
        for (const state of [
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}MinRaw`,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}MaxRaw`,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Min`,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Max`,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Originator`,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}TimeRaw`,
          `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Time`
        ]) {
          await adapter.delObjectAsync(state);
        }
      }
    }
    await import_stateHelper.StateHelper.createAndSetStateAsync(
      adapter,
      `products.${product.NodeID}.refreshLimitation`,
      {
        name: "refresLimitation",
        role: "button.play",
        type: "boolean",
        read: false,
        write: true,
        desc: "Set to true to re-read the limitations of the product from the KLF-200"
      },
      {},
      false
    );
    adapter.log.debug(`Setup change event listeners for product ${product.Name}.`);
    disposalMap.set(
      `products.${product.NodeID}.property.name`,
      new import_propertyLink.ComplexPropertyChangedHandler(adapter, "Name", product, async (newValue) => {
        await adapter.extendObject(`products.${product.NodeID}`, {
          common: {
            name: newValue
          }
        });
      })
    );
    disposalMap.set(
      `products.${product.NodeID}.property.nodeVariation`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.nodeVariation`,
        "NodeVariation",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.order`,
      new import_propertyLink.SimplePropertyChangedHandler(adapter, `products.${product.NodeID}.order`, "Order", product)
    );
    disposalMap.set(
      `products.${product.NodeID}.property.placement`,
      new import_propertyLink.SimplePropertyChangedHandler(adapter, `products.${product.NodeID}.placement`, "Placement", product)
    );
    disposalMap.set(
      `products.${product.NodeID}.property.state`,
      new import_propertyLink.SimplePropertyChangedHandler(adapter, `products.${product.NodeID}.state`, "State", product)
    );
    disposalMap.set(
      `products.${product.NodeID}.property.currentPositionRaw`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.currentPositionRaw`,
        "CurrentPositionRaw",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.currentPosition`,
      new import_propertyLink.PercentagePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.currentPosition`,
        "CurrentPosition",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.targetPositionRaw`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.targetPositionRaw`,
        "TargetPositionRaw",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.targetPosition`,
      new import_propertyLink.PercentagePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.targetPosition`,
        "TargetPosition",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.FP1CurrentPositionRaw`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.FP1CurrentPositionRaw`,
        "FP1CurrentPositionRaw",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.FP2CurrentPositionRaw`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.FP2CurrentPositionRaw`,
        "FP2CurrentPositionRaw",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.FP3CurrentPositionRaw`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.FP3CurrentPositionRaw`,
        "FP3CurrentPositionRaw",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.FP4CurrentPositionRaw`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.FP4CurrentPositionRaw`,
        "FP4CurrentPositionRaw",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.remainingTime`,
      new import_propertyLink.SimplePropertyChangedHandler(
        adapter,
        `products.${product.NodeID}.remainingTime`,
        "RemainingTime",
        product
      )
    );
    disposalMap.set(
      `products.${product.NodeID}.property.timestamp`,
      new import_propertyLink.SimplePropertyChangedHandler(adapter, `products.${product.NodeID}.timestamp`, "TimeStamp", product)
    );
    disposalMap.set(
      `products.${product.NodeID}.property.runStatus`,
      new import_propertyLink.SimplePropertyChangedHandler(adapter, `products.${product.NodeID}.runStatus`, "RunStatus", product)
    );
    disposalMap.set(
      `products.${product.NodeID}.property.statusReply`,
      new import_propertyLink.SimplePropertyChangedHandler(adapter, `products.${product.NodeID}.statusReply`, "StatusReply", product)
    );
    disposalMap.set(
      `products.${product.NodeID}.property.limitationMinRaw`,
      new import_propertyLink.ComplexPropertyChangedHandler(adapter, "LimitationMinRaw", product, async (_newValue) => {
        for (const parameter of [
          import_klf_200_api.ParameterActive.MP,
          import_klf_200_api.ParameterActive.FP1,
          import_klf_200_api.ParameterActive.FP2,
          import_klf_200_api.ParameterActive.FP3,
          import_klf_200_api.ParameterActive.FP4
        ]) {
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}MinRaw`,
            product.getLimitationMinRaw(parameter),
            true
          );
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Min`,
            Math.round(product.getLimitationMin(parameter) * 100),
            true
          );
        }
      })
    );
    disposalMap.set(
      `products.${product.NodeID}.property.limitationMaxRaw`,
      new import_propertyLink.ComplexPropertyChangedHandler(adapter, "LimitationMaxRaw", product, async (_newValue) => {
        for (const parameter of [
          import_klf_200_api.ParameterActive.MP,
          import_klf_200_api.ParameterActive.FP1,
          import_klf_200_api.ParameterActive.FP2,
          import_klf_200_api.ParameterActive.FP3,
          import_klf_200_api.ParameterActive.FP4
        ]) {
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}MaxRaw`,
            product.getLimitationMaxRaw(parameter),
            true
          );
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Max`,
            Math.round(product.getLimitationMax(parameter) * 100),
            true
          );
        }
      })
    );
    disposalMap.set(
      `products.${product.NodeID}.property.limitationOriginator`,
      new import_propertyLink.ComplexPropertyChangedHandler(adapter, "LimitationOriginator", product, async (_newValue) => {
        for (const parameter of [
          import_klf_200_api.ParameterActive.MP,
          import_klf_200_api.ParameterActive.FP1,
          import_klf_200_api.ParameterActive.FP2,
          import_klf_200_api.ParameterActive.FP3,
          import_klf_200_api.ParameterActive.FP4
        ]) {
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Originator`,
            product.getLimitationOriginator(parameter),
            true
          );
        }
      })
    );
    disposalMap.set(
      `products.${product.NodeID}.property.limitationTimeRaw`,
      new import_propertyLink.ComplexPropertyChangedHandler(adapter, "LimitationTimeRaw", product, async (_newValue) => {
        for (const parameter of [
          import_klf_200_api.ParameterActive.MP,
          import_klf_200_api.ParameterActive.FP1,
          import_klf_200_api.ParameterActive.FP2,
          import_klf_200_api.ParameterActive.FP3,
          import_klf_200_api.ParameterActive.FP4
        ]) {
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}TimeRaw`,
            product.getLimitationTimeRaw(parameter),
            true
          );
          let limitationTime = NaN;
          try {
            limitationTime = Math.round(product.getLimitationTime(parameter) * 100);
          } catch (error) {
            if (error instanceof Error && error.message === "Lock time value out of range.") {
              limitationTime = NaN;
            }
          }
          await adapter.setStateChangedAsync(
            `products.${product.NodeID}.limitation${import_klf_200_api.ParameterActive[parameter]}Time`,
            limitationTime,
            true
          );
        }
      })
    );
    adapter.log.debug(`Setup state change listeners for product ${product.Name}.`);
    const nodeVariationStateId = `products.${product.NodeID}.nodeVariation`;
    const nodeVariationHandler = new import_propertyLink.SimpleStateChangeHandler(
      adapter,
      nodeVariationStateId,
      "NodeVariation",
      product
    );
    await nodeVariationHandler.Initialize();
    disposalMap.set(nodeVariationStateId, nodeVariationHandler);
    const orderStateId = `products.${product.NodeID}.order`;
    const orderHandler = new import_propertyLink.SimpleStateChangeHandler(adapter, orderStateId, "Order", product);
    await orderHandler.Initialize();
    disposalMap.set(orderStateId, orderHandler);
    const placementStateId = `products.${product.NodeID}.placement`;
    const placementHandler = new import_propertyLink.SimpleStateChangeHandler(adapter, placementStateId, "Placement", product);
    await placementHandler.Initialize();
    disposalMap.set(placementStateId, placementHandler);
    const targetPositionStateId = `products.${product.NodeID}.targetPosition`;
    const targetPositionHandler = new import_propertyLink.ComplexStateChangeHandler(adapter, targetPositionStateId, async (state) => {
      if (state !== void 0 && (state == null ? void 0 : state.val) !== void 0) {
        let functionalParameters = void 0;
        for (const parameterCounter of [1, 2, 3, 4]) {
          const stateFP = await adapter.getStateAsync(
            `products.${product.NodeID}.targetFP${parameterCounter}Raw`
          );
          if ((stateFP == null ? void 0 : stateFP.val) !== void 0 && stateFP.val !== 54272) {
            functionalParameters = functionalParameters || [];
            functionalParameters.push({
              ID: parameterCounter,
              Value: stateFP.val
            });
          }
        }
        await product.setTargetPositionAsync(
          state.val / 100,
          void 0,
          void 0,
          void 0,
          functionalParameters
        );
      }
    });
    await targetPositionHandler.Initialize();
    disposalMap.set(targetPositionStateId, targetPositionHandler);
    const targetPositionRawStateId = `products.${product.NodeID}.targetPositionRaw`;
    const targetPositionRawHandler = new import_propertyLink.ComplexStateChangeHandler(
      adapter,
      targetPositionRawStateId,
      async (state) => {
        if (state !== void 0 && (state == null ? void 0 : state.val) !== void 0) {
          let functionalParameters = void 0;
          for (const parameterCounter of [1, 2, 3, 4]) {
            const stateFP = await adapter.getStateAsync(
              `products.${product.NodeID}.targetFP${parameterCounter}Raw`
            );
            if ((stateFP == null ? void 0 : stateFP.val) !== void 0 && stateFP.val !== 54272) {
              functionalParameters = functionalParameters || [];
              functionalParameters.push({
                ID: parameterCounter,
                Value: stateFP.val
              });
            }
          }
          await product.setTargetPositionRawAsync(
            state.val,
            void 0,
            void 0,
            void 0,
            functionalParameters
          );
        }
      }
    );
    await targetPositionRawHandler.Initialize();
    disposalMap.set(targetPositionRawStateId, targetPositionRawHandler);
    const stopStateId = `products.${product.NodeID}.stop`;
    const stopListener = new import_propertyLink.ComplexStateChangeHandler(adapter, stopStateId, async (state) => {
      if (state !== void 0) {
        if ((state == null ? void 0 : state.val) === true) {
          await adapter.setState(`products.${product.NodeID}.stop`, state, true);
          await product.stopAsync();
          await adapter.setState(`products.${product.NodeID}.stop`, false, true);
        }
      }
    });
    await stopListener.Initialize();
    disposalMap.set(stopStateId, stopListener);
    const winkStateId = `products.${product.NodeID}.wink`;
    const winkListener = new import_propertyLink.ComplexStateChangeHandler(adapter, winkStateId, async (state) => {
      if (state !== void 0) {
        if ((state == null ? void 0 : state.val) === true) {
          await adapter.setState(`products.${product.NodeID}.wink`, state, true);
          await product.winkAsync();
          await adapter.setState(`products.${product.NodeID}.wink`, false, true);
        }
      }
    });
    await winkListener.Initialize();
    disposalMap.set(winkStateId, winkListener);
    for (const parameterCounter of [1, 2, 3, 4]) {
      const targetFPRawStateId = `products.${product.NodeID}.targetFP${parameterCounter}Raw`;
      const targetFPRawHandler = new import_propertyLink.EchoStateChangeHandler(adapter, targetFPRawStateId);
      await targetFPRawHandler.Initialize();
      disposalMap.set(targetFPRawStateId, targetFPRawHandler);
    }
    const refreshProductStateId = `products.${product.NodeID}.refreshProduct`;
    const refreshProductListener = new import_propertyLink.ComplexStateChangeHandler(adapter, refreshProductStateId, async (state) => {
      if (state !== void 0) {
        if ((state == null ? void 0 : state.val) === true) {
          await adapter.setState(refreshProductStateId, state, true);
          const sessionId = await adapter.Products.requestStatusAsync(
            product.NodeID,
            import_klf_200_api.StatusType.RequestCurrentPosition,
            [1, 2, 3, 4]
          );
          try {
            await (0, import_utils.waitForSessionFinishedNtfAsync)(
              adapter,
              adapter.Connection,
              sessionId
            );
          } catch (e) {
            if (e != "TimeoutError") {
              throw e;
            }
          }
          await adapter.setState(refreshProductStateId, false, true);
        }
      }
    });
    await refreshProductListener.Initialize();
    disposalMap.set(refreshProductStateId, refreshProductListener);
    const refreshLimitationStateId = `products.${product.NodeID}.refreshLimitation`;
    const refreshLimitationListener = new import_propertyLink.ComplexStateChangeHandler(
      adapter,
      refreshLimitationStateId,
      async (state) => {
        if (state !== void 0) {
          if ((state == null ? void 0 : state.val) === true) {
            await adapter.setState(refreshLimitationStateId, state, true);
            const parameters = [];
            for (const [key, value] of [
              [import_klf_200_api.ParameterActive.MP, "limitationMPMaxRaw"],
              [import_klf_200_api.ParameterActive.FP1, "limitationFP1MaxRaw"],
              [import_klf_200_api.ParameterActive.FP2, "limitationFP2MaxRaw"],
              [import_klf_200_api.ParameterActive.FP3, "limitationFP3MaxRaw"],
              [import_klf_200_api.ParameterActive.FP4, "limitationFP4MaxRaw"]
            ]) {
              const existingState = await adapter.objectExists(`products.${product.NodeID}.${value}`);
              if (existingState) {
                parameters.push(key);
              }
            }
            for await (const parameter of parameters) {
              for await (const limitationType of [
                import_klf_200_api.LimitationType.MinimumLimitation,
                import_klf_200_api.LimitationType.MaximumLimitation
              ]) {
                await product.refreshLimitationAsync(limitationType, parameter);
              }
            }
            await adapter.setState(refreshLimitationStateId, false, true);
          }
        }
      }
    );
    await refreshLimitationListener.Initialize();
    disposalMap.set(refreshLimitationStateId, refreshLimitationListener);
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SetupProducts
});
//# sourceMappingURL=setupProducts.js.map
