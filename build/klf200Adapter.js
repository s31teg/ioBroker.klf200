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
var klf200Adapter_exports = {};
__export(klf200Adapter_exports, {
  Klf200: () => Klf200
});
module.exports = __toCommonJS(klf200Adapter_exports);
var utils = __toESM(require("@iobroker/adapter-core"));
var import_assert = __toESM(require("assert"));
var fs = __toESM(require("fs/promises"));
var import_klf_200_api = require("klf-200-api");
var import_node_schedule = require("node-schedule");
var import_path = __toESM(require("path"));
var import_process = require("process");
var import_promise_timeout = require("promise-timeout");
var import_klf200DeviceManagement = require("./deviceManagement/klf200DeviceManagement.js");
var import_disposalMap = require("./disposalMap.js");
var import_setup = require("./setup.js");
var import_setupGroups = require("./setupGroups.js");
var import_setupProducts = require("./setupProducts.js");
var import_setupScenes = require("./setupScenes.js");
var import_utils = require("./util/utils.js");
const refreshTimeoutMS = 12e4;
class Klf200 extends utils.Adapter {
  disposables = [];
  connectionWatchDogHandler;
  InShutdown;
  disposalMap = new import_disposalMap.DisposalMap();
  deviceManagement;
  _Connection;
  get Connection() {
    return this._Connection;
  }
  _Gateway;
  get Gateway() {
    return this._Gateway;
  }
  _Groups;
  get Groups() {
    return this._Groups;
  }
  _Scenes;
  get Scenes() {
    return this._Scenes;
  }
  _Products;
  get Products() {
    return this._Products;
  }
  _Setup;
  get Setup() {
    return this._Setup;
  }
  _RebootJob;
  constructor(options = {}) {
    super({
      ...options,
      name: "klf200"
    });
    process.on("unhandledRejection", this.onUnhandledRejection.bind(this));
    process.on("uncaughtException", this.onUnhandledError.bind(this));
    this.on("ready", this.onReady.bind(this));
    this.on("stateChange", this.onStateChange.bind(this));
    this.on("message", this.onMessage.bind(this));
    this.on("unload", this.onUnload.bind(this));
    this.InShutdown = false;
    this.connectionWatchDogHandler = (hadError) => {
      (async () => {
        await this.ConnectionWatchDog(hadError);
      })().catch((reason) => {
        this.log.error(`Error occured in connection watch dog handler: ${JSON.stringify(reason)}`);
      });
    };
  }
  languageFiles;
  /**
   * Loads a language file of a given language into memory.
   *
   * @param language Language key of the language file that should be loaded into memory.
   */
  async loadLanguage(language) {
    if (!this.languageFiles && language !== "en") {
      await this.loadLanguage("en");
    }
    if (this.languageFiles && language in this.languageFiles) {
      return;
    }
    const filePath = `${this.adapterDir}/admin/i18n/${language}/translations.json`;
    try {
      await fs.access(filePath, fs.constants.R_OK);
    } catch (error) {
      throw new Error(`Could not load language file ${filePath}.`, {
        cause: error
      });
    }
    const translations = JSON.parse(await fs.readFile(filePath, { encoding: "utf8", flag: "r" }));
    if (!this.languageFiles) {
      (0, import_assert.default)(
        language === "en",
        `Language 'en' should be loaded first. Instead, it was tried to load ${language}.`
      );
      this.languageFiles = { en: translations };
      return;
    }
    this.languageFiles[language] = translations;
  }
  replaceContext(text, context) {
    return text.replace(/\{(\w+)\}/g, (_, key) => context[key] || "");
  }
  /**
   * Returns the translated text of the given textKey in the given language.
   *
   * @param language Target language into which the text should be translated.
   * @param textKey Key of the text in the i18n json files that should be translated.
   * @param Context Context object that should be used for substitutions in the translation.
   *
   * @example
   * // ./admin/i18n/de/translations.json:
   * // {
   * //     "helloworld": "Hallo Welt!"
   * // }
   * // returns 'Hallo Welt!'
   * await translateTo('de', 'helloworld');
   *
   * @example
   * // ./admin/i18n/de/translations.json:
   * // {
   * //     "helloworld-parameter": "Hallo {who}!"
   * // }
   * // returns 'Hallo Welt!'
   * await translateTo('de', 'helloworld-parameter', { who: 'Welt' });
   */
  async translateTo(language, textKey, context) {
    await this.loadLanguage(language);
    (0, import_assert.default)(this.languageFiles, `At least english language file should be loaded in memory.`);
    (0, import_assert.default)(this.languageFiles[language], `Language file for language ${language} should be loaded in memory.`);
    if (language === "en" && !(textKey in this.languageFiles.en)) {
      throw new Error(`Could not find translation for ${textKey} in ${language}.`);
    }
    if (!(textKey in this.languageFiles[language])) {
      this.log.warn(
        `Could not find translation for ${textKey} in ${language}. Please help translate this adapter into another language and visit https://weblate.iobroker.net/ for more information.`
      );
      return await this.translateTo("en", textKey, context);
    }
    const text = this.languageFiles[language][textKey];
    if (context) {
      return this.replaceContext(text, context);
    } else {
      return text;
    }
  }
  /**
   * Returns the translated text of the given textKey in the system language.
   *
   * @param textKey Key of the text in the i18n json files that should be translated.
   * @param context Context object that should be used for substitutions in the translation.
   *
   * @example
   * // ./admin/i18n/de/translations.json:
   * // {
   * //     "helloworld": "Hallo Welt!"
   * // }
   * // returns 'Hallo Welt!'
   * await translate('helloworld');
   *
   * @example
   * // ./admin/i18n/de/translations.json:
   * // {
   * //     "helloworld-parameter": "Hallo {who}!"
   * // }
   * // returns 'Hallo Welt!'
   * await translate('helloworld-parameter', { who: 'Welt' });
   */
  async translate(textKey, context) {
    var _a;
    return this.translateTo(((_a = this.systemConfig) == null ? void 0 : _a.language) || "en", textKey, context);
  }
  allLanguagesLoaded = false;
  /**
   * Returns an object containing all translations of the given textKey.
   *
   * @param textKey Key of the text in the i18n json files that should be translated.
   * @param context Context object that should be used for substitutions in the translation.
   *
   * @example
   * // ./admin/i18n/en/translations.json:
   * // {
   * //     "helloworld": "Hello World!"
   * // }
   * // ./admin/i18n/de/translations.json:
   * // {
   * //     "helloworld": "Hallo Welt!"
   * // }
   * // returns {
   * //     en: 'Hello World!',
   * //     de: 'Hallo Welt!'
   * // }
   * await getTranslatedObject('helloworld');
   *
   * @example
   * // ./admin/i18n/en/translations.json:
   * // {
   * //     "helloname-parameter": "Hello, {who}!"
   * // }
   * // ./admin/i18n/de/translations.json:
   * // {
   * //     "helloname-parameter": "Hallo, {who}!"
   * // }
   * // returns {
   * //     en: 'Hello, Jane Doe!',
   * //     de: 'Hallo, Jane Doe!'
   * // }
   * await getTranslatedObject('helloname-parameter', { who: 'Jane Doe' });
   */
  async getTranslatedObject(textKey, context) {
    const result = { en: textKey };
    if (!this.allLanguagesLoaded) {
      const readDirResults = await fs.readdir(`${this.adapterDir}/admin/i18n`, {
        withFileTypes: false,
        recursive: false,
        encoding: "utf8"
      });
      for (const readDirResult of readDirResults) {
        await this.loadLanguage(readDirResult);
      }
      this.allLanguagesLoaded = true;
    }
    (0, import_assert.default)(this.languageFiles, "languageFiles must be defined");
    for (const language of Object.keys(this.languageFiles)) {
      result[language] = await this.translateTo(
        language,
        textKey,
        context
      );
    }
    return result;
  }
  /**
   * Is called when databases are connected and adapter received configuration.
   */
  async onReady() {
    var _a;
    try {
      await this.setState("info.connection", false, true);
      if (!this.supportsFeature || !this.supportsFeature("ADAPTER_AUTO_DECRYPT_NATIVE")) {
        this.config.password = this.decrypt(this.config.password);
      }
      try {
        this.log.info(`klf-200-api version: ${await this.getKlfApiVersion()}`);
      } catch (error) {
        this.log.warn(
          `Error occurred when reading the version of the klf-200-api package: ${JSON.stringify(error)}`
        );
      }
      this.log.info(`Host: ${this.config.host}`);
      if (!this.config.advancedSSLConfiguration) {
        this.log.debug("Regular login.");
        this._Connection = new import_klf_200_api.Connection(this.config.host);
      } else if (this.config.SSLConnectionOptions) {
        this.log.debug(
          `Debug login with SSL ConnectionOptions: ${JSON.stringify(this.config.SSLConnectionOptions)}`
        );
        this._Connection = new import_klf_200_api.Connection(this.config.host, this.config.SSLConnectionOptions);
      } else {
        this.log.debug(
          `Advanced login with SSL public key: ${this.config.SSLPublicKey} and fingerprint: ${this.config.SSLFingerprint}`
        );
        this._Connection = new import_klf_200_api.Connection(
          this.config.host,
          Buffer.from(this.config.SSLPublicKey),
          this.config.SSLFingerprint
        );
      }
      const SEND_FRAME_TIMEOUT = import_process.env.SEND_FRAME_TIMEOUT;
      if (SEND_FRAME_TIMEOUT) {
        this.log.debug(`Overwriting sendFrameAsync timeout to ${SEND_FRAME_TIMEOUT}s`);
        const originalSendFrameAsync = this._Connection.sendFrameAsync.bind(this._Connection);
        const sendFrameAsyncOverwritten = /* @__PURE__ */ (() => {
          function sendFrameAsyncOverwritten2(frame, _timeout) {
            return originalSendFrameAsync(frame, Number.parseInt(SEND_FRAME_TIMEOUT));
          }
          return sendFrameAsyncOverwritten2;
        })();
        this._Connection.sendFrameAsync = sendFrameAsyncOverwritten;
      }
      try {
        await ((_a = this.Connection) == null ? void 0 : _a.loginAsync(this.config.password));
      } catch (error) {
        this.log.error(`${error}`);
        this.log.debug(`${error.stack}`);
        this.terminate(`Login to KLF-200 device at ${this.config.host} failed.`);
        return;
      }
      this.log.info("Connected to interface.");
      await this.initializeOnConnection();
      if (this.config.enableAutomaticReboot === true) {
        this.log.info("Automatic reboot enabled in configuration. Planning reboot job.");
        this._RebootJob = (0, import_node_schedule.scheduleJob)(this.config.automaticRebootCronTime, this.onReboot.bind(this));
      } else {
        this.log.info("Automatic reboot disabled in configuration.");
      }
      await this.setState("info.connection", true, true);
      this.deviceManagement = new import_klf200DeviceManagement.KLF200DeviceManagement(this);
    } catch (e) {
      this.log.error(`Error during initialization of the adapter.`);
      const result = (0, import_utils.convertErrorToString)(e);
      this.log.error(result);
      if (e instanceof Error && e.stack) {
        this.log.debug(e.stack);
      }
      this.terminate ? this.terminate(result) : process.exit(1);
    }
  }
  async initializeOnConnection() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m;
    this.log.info(`Setting up notification handler for gateway state...`);
    this.disposables.push(
      this._Connection.on(this.onFrameReceived.bind(this)),
      this._Connection.onFrameSent(this.onFrameSent.bind(this))
    );
    this.log.info(`Reading device information...`);
    this._Gateway = new import_klf_200_api.Gateway(this.Connection);
    this.log.info(`Enabling the house status monitor...`);
    await ((_a = this.Gateway) == null ? void 0 : _a.enableHouseStatusMonitorAsync());
    this.log.info(`Setting UTC clock to the current time.`);
    await ((_b = this.Gateway) == null ? void 0 : _b.setUTCDateTimeAsync());
    this.log.info(`Setting time zone to :GMT+1:GMT+2:0060:(1994)040102-0:110102-0`);
    await ((_c = this.Gateway) == null ? void 0 : _c.setTimeZoneAsync(":GMT+1:GMT+2:0060:(1994)040102-0:110102-0"));
    this.log.info(`Reading scenes...`);
    this._Scenes = await import_klf_200_api.Scenes.createScenesAsync(this.Connection);
    this.log.info(`${(0, import_utils.ArrayCount)(this.Scenes.Scenes)} scenes found.`);
    this.log.info(`Reading groups...`);
    this._Groups = await import_klf_200_api.Groups.createGroupsAsync(this.Connection);
    this.log.info(`${(0, import_utils.ArrayCount)(this.Groups.Groups)} groups found.`);
    this.log.info(`Reading products...`);
    this._Products = await import_klf_200_api.Products.createProductsAsync(this.Connection);
    this.log.info(`${(0, import_utils.ArrayCount)(this.Products.Products)} products found.`);
    this.log.info(`Checking for unresponsive products...`);
    const productLimitationError = /* @__PURE__ */ new Set();
    const responsiveProducts = await this.checkResponsiveProducts(
      this._Products.Products.filter((product) => product).map((product) => product.NodeID)
    );
    for (const product of this._Products.Products) {
      if (product) {
        const responsiveProduct = responsiveProducts.find(
          (responsiveProduct2) => responsiveProduct2.NodeID === product.NodeID
        );
        if (responsiveProduct === void 0) {
          this.log.warn(`Product ${product.NodeID} is not responding.`);
          for (const parameterActive of [
            import_klf_200_api.ParameterActive.MP,
            import_klf_200_api.ParameterActive.FP1,
            import_klf_200_api.ParameterActive.FP2,
            import_klf_200_api.ParameterActive.FP3,
            import_klf_200_api.ParameterActive.FP4
          ]) {
            const productLimitationErrorEntry = JSON.stringify([product.NodeID, parameterActive]);
            productLimitationError.add(productLimitationErrorEntry);
          }
        } else {
          for (const parameterActive of [
            import_klf_200_api.ParameterActive.FP1,
            import_klf_200_api.ParameterActive.FP2,
            import_klf_200_api.ParameterActive.FP3,
            import_klf_200_api.ParameterActive.FP4
          ]) {
            if (!responsiveProduct.FPs.includes(parameterActive)) {
              const productLimitationErrorEntry = JSON.stringify([product.NodeID, parameterActive]);
              productLimitationError.add(productLimitationErrorEntry);
            }
          }
        }
      }
    }
    this.log.info(`Reading product limitations...`);
    for (const product of this._Products.Products) {
      if (product) {
        this.log.info(`Reading limitations for product ${product.NodeID}...`);
        for (const limitationType of [import_klf_200_api.LimitationType.MinimumLimitation, import_klf_200_api.LimitationType.MaximumLimitation]) {
          for (const parameterActive of [
            import_klf_200_api.ParameterActive.MP,
            import_klf_200_api.ParameterActive.FP1,
            import_klf_200_api.ParameterActive.FP2,
            import_klf_200_api.ParameterActive.FP3,
            import_klf_200_api.ParameterActive.FP4
          ]) {
            const productLimitationErrorEntry = JSON.stringify([product.NodeID, parameterActive]);
            if (productLimitationError.has(productLimitationErrorEntry)) {
              continue;
            }
            try {
              this.log.debug(
                `Reading product limitation: ${product.NodeID}:${import_klf_200_api.ParameterActive[parameterActive]}`
              );
              await product.refreshLimitationAsync(limitationType, parameterActive);
            } catch (error) {
              if (error instanceof Error && (error.message.startsWith("Unexpected node ID") || error.message.startsWith("Unexpected parameter ID"))) {
                this.log.debug(
                  `Skipping product limitation for ${product.NodeID}:${import_klf_200_api.ParameterActive[parameterActive]}: ${error.message}`
                );
                productLimitationError.add(productLimitationErrorEntry);
              } else {
                this.log.error(error.toString());
                throw error;
              }
            }
          }
        }
        const sessionId = await ((_d = this.Products) == null ? void 0 : _d.requestStatusAsync(
          product.NodeID,
          import_klf_200_api.StatusType.RequestCurrentPosition,
          [1, 2, 3, 4]
        ));
        try {
          (0, import_assert.default)(this.Connection, "Connection is undefined");
          (0, import_assert.default)(sessionId, "SessionId is undefined");
          await (0, import_utils.waitForSessionFinishedNtfAsync)(this, this.Connection, sessionId);
        } catch (e) {
          if (e instanceof Error && e.message === "Timeout error") {
            this.log.warn(`Failed to refresh product ${product.NodeID} after timeout. Ignoring error.`);
          } else {
            this.log.debug(`Failed to refresh product ${product.NodeID}.`);
            this.log.error(e.toString());
            throw e;
          }
        }
      }
    }
    this._Setup = await import_setup.Setup.setupGlobalAsync(this, this.Gateway);
    this.disposables.push(this._Setup);
    await import_setupScenes.SetupScenes.createScenesAsync(this, this.Scenes, this.disposalMap);
    await import_setupGroups.SetupGroups.createGroupsAsync(
      this,
      (_f = (_e = this.Groups) == null ? void 0 : _e.Groups) != null ? _f : [],
      (_h = (_g = this.Products) == null ? void 0 : _g.Products) != null ? _h : [],
      this.disposalMap
    );
    await import_setupProducts.SetupProducts.createProductsAsync(
      this,
      (_j = (_i = this.Products) == null ? void 0 : _i.Products) != null ? _j : [],
      this.disposalMap,
      productLimitationError
    );
    this.log.info(`Setting up notification handlers for removal...`);
    this.disposables.push(
      this.Scenes.onRemovedScene(this.onRemovedScene.bind(this)),
      this.Products.onRemovedProduct(this.onRemovedProduct.bind(this)),
      this.Groups.onRemovedGroup(this.onRemovedGroup.bind(this))
    );
    this.log.info(`Setting up notification handlers for discovering new objects...`);
    this.disposables.push(
      this.Scenes.onAddedScene(this.onNewScene.bind(this)),
      this.Products.onNewProduct(this.onNewProduct.bind(this)),
      this.Groups.onChangedGroup(this.onNewGroup.bind(this))
    );
    this.log.info(`Adapter is ready for use.`);
    this.log.info(`Starting background state refresher...`);
    (_k = this._Setup) == null ? void 0 : _k.startStateTimer();
    (_m = (_l = this.Connection) == null ? void 0 : _l.KLF200SocketProtocol) == null ? void 0 : _m.socket.on("close", this.connectionWatchDogHandler);
  }
  async checkResponsiveProducts(productIds) {
    var _a;
    const responsiveProducts = [];
    const chunkSize = 20;
    for (let i = 0; i < Math.ceil(productIds.length / chunkSize); i++) {
      let sessionId = -1;
      let handler = void 0;
      const handlerPromise = (0, import_promise_timeout.timeout)(
        new Promise((resolve, reject) => {
          var _a2;
          try {
            handler = (_a2 = this._Connection) == null ? void 0 : _a2.on(
              (event) => {
                var _a3;
                if (event instanceof import_klf_200_api.GW_SESSION_FINISHED_NTF && event.SessionID === sessionId) {
                  handler == null ? void 0 : handler.dispose();
                  handler = void 0;
                  resolve(responsiveProducts);
                } else if (event instanceof import_klf_200_api.GW_STATUS_REQUEST_NTF && event.SessionID === sessionId) {
                  responsiveProducts.push({
                    NodeID: event.NodeID,
                    FPs: ((_a3 = event.ParameterData) == null ? void 0 : _a3.map((parameter) => parameter.ID)) || []
                  });
                }
              },
              [import_klf_200_api.GatewayCommand.GW_SESSION_FINISHED_NTF, import_klf_200_api.GatewayCommand.GW_STATUS_REQUEST_NTF]
            );
          } catch (error) {
            reject(error);
          }
        }),
        3e4
      );
      const statusRequestReq = new import_klf_200_api.GW_STATUS_REQUEST_REQ(
        productIds.slice(i * chunkSize, (i + 1) * chunkSize),
        import_klf_200_api.StatusType.RequestCurrentPosition,
        [1, 2, 3, 4]
      );
      sessionId = statusRequestReq.SessionID;
      const statusRequestCfm = await ((_a = this._Connection) == null ? void 0 : _a.sendFrameAsync(statusRequestReq));
      if ((statusRequestCfm == null ? void 0 : statusRequestCfm.CommandStatus) === import_klf_200_api.CommandStatus.CommandAccepted) {
        await handlerPromise;
      } else {
        return Promise.reject(new Error(statusRequestCfm == null ? void 0 : statusRequestCfm.getError()));
      }
    }
    return responsiveProducts.sort();
  }
  async disposeOnConnectionClosed() {
    var _a, _b;
    this.log.info(`Remove socket listener...`);
    (_b = (_a = this.Connection) == null ? void 0 : _a.KLF200SocketProtocol) == null ? void 0 : _b.socket.off("close", this.connectionWatchDogHandler);
    this.log.info(`Shutting down event handlers...`);
    this.disposables.forEach((disposable) => {
      disposable.dispose();
    });
    await this.disposalMap.disposeAll();
  }
  async ConnectionWatchDog(hadError) {
    var _a, _b;
    (_a = this._Setup) == null ? void 0 : _a.stopStateTimer();
    await this.setState("info.connection", false, true);
    this.log.warn("Lost connection to KLF-200");
    if (hadError === true) {
      this.log.error("The underlying connection has been closed due to some error.");
    }
    await this.disposeOnConnectionClosed();
    this.log.info("Trying to reconnect...");
    let isConnected = false;
    while (!isConnected && !this.InShutdown) {
      try {
        await ((_b = this.Connection) == null ? void 0 : _b.loginAsync(this.config.password));
        isConnected = true;
        this.log.info("Reconnected.");
        await this.initializeOnConnection();
        await this.setState("info.connection", true, true);
      } catch (e) {
        this.log.error(`Login to KLF-200 device at ${this.config.host} failed.`);
        const result = (0, import_utils.convertErrorToString)(e);
        this.log.error(result);
        await this.delay(1e3);
      }
    }
  }
  async refreshObjectCount(arr, stateId) {
    const objectCount = arr ? (0, import_utils.ArrayCount)(arr) : 0;
    await this.setState(stateId, objectCount, true);
  }
  async refreshScenesCount() {
    var _a;
    await this.refreshObjectCount((_a = this.Scenes) == null ? void 0 : _a.Scenes, `scenes.scenesFound`);
  }
  async refreshProductsCount() {
    var _a;
    await this.refreshObjectCount((_a = this.Products) == null ? void 0 : _a.Products, `products.productsFound`);
  }
  async refreshGroupsCount() {
    var _a;
    await this.refreshObjectCount((_a = this.Groups) == null ? void 0 : _a.Groups, `groups.groupsFound`);
  }
  async onRemovedScene(sceneId) {
    const sceneStateId = `scenes.${sceneId}`;
    await this.disposalMap.disposeId(sceneStateId);
    await this.delObjectAsync(sceneStateId, { recursive: true });
    await this.refreshScenesCount();
    this.emit("sceneRemoved", sceneId);
  }
  async onRemovedProduct(productId) {
    const productStateId = `products.${productId}`;
    await this.disposalMap.disposeId(productStateId);
    await this.delObjectAsync(productStateId, { recursive: true });
    await this.refreshProductsCount();
    this.emit("groupRemoved", productId);
  }
  async onRemovedGroup(groupId) {
    const groupStateId = `groups.${groupId}`;
    await this.disposalMap.disposeId(groupStateId);
    await this.delObjectAsync(groupStateId, { recursive: true });
    await this.refreshGroupsCount();
    this.emit("groupRemoved", groupId);
  }
  async onNewScene(sceneId) {
    var _a;
    const newScene = (_a = this._Scenes) == null ? void 0 : _a.Scenes[sceneId];
    if (newScene) {
      await import_setupScenes.SetupScenes.createSceneAsync(this, newScene, this.disposalMap);
      await this.refreshScenesCount();
      this.emit("sceneAdded", newScene);
    }
  }
  async onNewProduct(productId) {
    var _a;
    const newProduct = (_a = this._Products) == null ? void 0 : _a.Products[productId];
    if (newProduct) {
      const productLimitationError = /* @__PURE__ */ new Set();
      for (const limitationType of [import_klf_200_api.LimitationType.MinimumLimitation, import_klf_200_api.LimitationType.MaximumLimitation]) {
        for (const parameterActive of [
          import_klf_200_api.ParameterActive.MP,
          import_klf_200_api.ParameterActive.FP1,
          import_klf_200_api.ParameterActive.FP2,
          import_klf_200_api.ParameterActive.FP3,
          import_klf_200_api.ParameterActive.FP4
        ]) {
          try {
            await newProduct.refreshLimitationAsync(limitationType, parameterActive);
          } catch (error) {
            if (error instanceof Error && (error.message.startsWith("Unexpected node ID") || error.message.startsWith("Unexpected parameter ID"))) {
              productLimitationError.add(JSON.stringify([newProduct.NodeID, parameterActive]));
            } else {
              throw error;
            }
          }
        }
      }
      await import_setupProducts.SetupProducts.createProductAsync(this, newProduct, this.disposalMap, productLimitationError);
      await this.refreshProductsCount();
      this.emit("productAdded", newProduct);
    }
  }
  async onNewGroup(groupId) {
    var _a;
    const newGroup = (_a = this._Groups) == null ? void 0 : _a.Groups[groupId];
    if (newGroup && this._Products) {
      await import_setupGroups.SetupGroups.createGroupAsync(this, newGroup, this._Products.Products, this.disposalMap);
      await this.refreshGroupsCount();
      this.emit("groupAdded", newGroup);
    }
  }
  async onFrameReceived(frame) {
    var _a;
    this.log.debug(`Frame received (${import_klf_200_api.GatewayCommand[frame.Command]}): ${this.stringifyFrame(frame)}`);
    if (!(frame instanceof import_klf_200_api.GW_GET_STATE_CFM) && !(frame instanceof import_klf_200_api.GW_REBOOT_CFM)) {
      await ((_a = this.Setup) == null ? void 0 : _a.stateTimerHandler(this, this.Gateway));
    }
  }
  async onFrameSent(frame) {
    this.log.debug(`Frame sent (${import_klf_200_api.GatewayCommand[frame.Command]}): ${this.stringifyFrame(frame)}`);
    return Promise.resolve();
  }
  stringifyFrame(frame) {
    return JSON.stringify(frame, (key, value) => {
      if (key.match(/password/i)) {
        return "**********";
      } else {
        return value;
      }
    });
  }
  async onReboot() {
    var _a;
    this.log.info("Automatic reboot due to schedule in configuration");
    (_a = this.Setup) == null ? void 0 : _a.stopStateTimer();
    await this.setState(`gateway.RebootGateway`, true, false);
  }
  /**
   * Discover new Products
   * @returns <c>true</c> if changes occured.
   */
  async onDiscover() {
    var _a, _b;
    let onNotificationHandler;
    let resolve, reject;
    try {
      const waitForNotificationPromise = (0, import_promise_timeout.timeout)(
        new Promise((res, rej) => {
          resolve = res;
          reject = rej;
        }),
        refreshTimeoutMS
      );
      const addedProductPromiseMap = /* @__PURE__ */ new Map();
      const removedProductPromiseMap = /* @__PURE__ */ new Map();
      const onNewProductHandler = function(product) {
        var _a2;
        const productId = product.NodeID;
        if (!addedProductPromiseMap.has(productId)) {
          let resolve2, reject2;
          const newProductHandlerPromise = new Promise((res, rej) => {
            resolve2 = res;
            reject2 = rej;
          });
          addedProductPromiseMap.set(productId, {
            promise: newProductHandlerPromise,
            resolve: resolve2,
            reject: reject2
          });
        }
        (_a2 = addedProductPromiseMap.get(productId)) == null ? void 0 : _a2.resolve();
      }.bind(this);
      const onRemovedProductHandler = function(productId) {
        var _a2;
        if (!removedProductPromiseMap.has(productId)) {
          let resolve2, reject2;
          const newProductHandlerPromise = new Promise((res, rej) => {
            resolve2 = res;
            reject2 = rej;
          });
          removedProductPromiseMap.set(productId, {
            promise: newProductHandlerPromise,
            resolve: resolve2,
            reject: reject2
          });
        }
        (_a2 = removedProductPromiseMap.get(productId)) == null ? void 0 : _a2.resolve();
      }.bind(this);
      this.on("productAdded", onNewProductHandler);
      this.on("productRemoved", onRemovedProductHandler);
      try {
        onNotificationHandler = (_a = this.Connection) == null ? void 0 : _a.on(
          (frame) => {
            const notificationFrame = frame;
            try {
              switch (notificationFrame.DiscoverStatus) {
                case import_klf_200_api.DiscoverStatus.OK:
                case import_klf_200_api.DiscoverStatus.PartialOK:
                  if (notificationFrame.AddedNodes.length > 0 || notificationFrame.RemovedNodes.length > 0) {
                    for (const productId of notificationFrame.AddedNodes) {
                      if (!addedProductPromiseMap.has(productId)) {
                        let resolve2, reject2;
                        const newProductHandlerPromise = new Promise((res, rej) => {
                          resolve2 = res;
                          reject2 = rej;
                        });
                        addedProductPromiseMap.set(productId, {
                          promise: newProductHandlerPromise,
                          resolve: resolve2,
                          reject: reject2
                        });
                      }
                    }
                    for (const productId of notificationFrame.RemovedNodes) {
                      if (!removedProductPromiseMap.has(productId)) {
                        let resolve2, reject2;
                        const newProductHandlerPromise = new Promise((res, rej) => {
                          resolve2 = res;
                          reject2 = rej;
                        });
                        removedProductPromiseMap.set(productId, {
                          promise: newProductHandlerPromise,
                          resolve: resolve2,
                          reject: reject2
                        });
                      }
                    }
                    resolve(true);
                  } else {
                    resolve(false);
                  }
                  break;
                case import_klf_200_api.DiscoverStatus.Busy:
                  reject(new Error(`KLF-200 is busy.`));
                  break;
                case import_klf_200_api.DiscoverStatus.Failed:
                  reject(new Error(`KLF-200 is not ready.`));
                  break;
                default:
                  reject(
                    new Error(
                      `Unknown discovery status code ${notificationFrame.DiscoverStatus}.`
                    )
                  );
                  break;
              }
            } finally {
              onNotificationHandler == null ? void 0 : onNotificationHandler.dispose();
              onNotificationHandler = void 0;
            }
          },
          [import_klf_200_api.GatewayCommand.GW_CS_DISCOVER_NODES_NTF]
        );
        await ((_b = this.Connection) == null ? void 0 : _b.sendFrameAsync(new import_klf_200_api.GW_CS_DISCOVER_NODES_REQ()));
        const result = await waitForNotificationPromise;
        await Promise.all(
          [...addedProductPromiseMap.values(), ...removedProductPromiseMap.values()].map((pm) => pm.promise)
        );
        return result;
      } finally {
        this.off("productAdded", onNewProductHandler);
        this.off("productRemoved", onRemovedProductHandler);
      }
    } finally {
      onNotificationHandler == null ? void 0 : onNotificationHandler.dispose();
    }
  }
  async onRemoveProduct(productId) {
    var _a;
    let resolve;
    const removedProductHandlerPromise = new Promise((res) => {
      resolve = res;
    });
    const onRemovedProductHandler = function(productIdInner) {
      if (productIdInner === productId) {
        resolve();
      }
    };
    this.on("productRemoved", onRemovedProductHandler);
    try {
      await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(new import_klf_200_api.GW_CS_REMOVE_NODES_REQ([productId])));
      await removedProductHandlerPromise;
    } finally {
      this.off("productRemoved", onRemovedProductHandler);
    }
  }
  async onWinkProduct(productId) {
    const winkStateId = `products.${productId}.wink`;
    await this.setState(winkStateId, true);
  }
  async onRenameProduct(productId, newName) {
    var _a;
    const product = (_a = this.Products) == null ? void 0 : _a.Products[productId];
    if (!product) {
      throw new Error(`Product with ID ${productId} not found in adapter.`);
    }
    await (product == null ? void 0 : product.setNameAsync(newName));
  }
  async onAddGroup(groupName, products, order, placement, velocity, nodeVariation) {
    var _a;
    let resolve;
    const addGroupHandlerPromise = new Promise((res) => {
      resolve = res;
    });
    const onAddedGroupHandler = function(group) {
      if (group.Name === groupName) {
        resolve();
      }
    };
    this.on("groupAdded", onAddedGroupHandler);
    try {
      const newGroupCfm = await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(
        new import_klf_200_api.GW_NEW_GROUP_REQ(
          groupName,
          import_klf_200_api.GroupType.UserGroup,
          products,
          order,
          placement,
          velocity,
          nodeVariation
        )
      ));
      switch (newGroupCfm.Status) {
        case import_klf_200_api.GW_COMMON_STATUS.INVALID_NODE_ID:
          throw new Error(`Invalid parameter.`);
        case import_klf_200_api.GW_COMMON_STATUS.ERROR:
          throw new Error(`Request failed.`);
        case import_klf_200_api.GW_COMMON_STATUS.SUCCESS:
          await addGroupHandlerPromise;
          return newGroupCfm.GroupID;
        default:
          throw new Error(`Unknown status code: ${newGroupCfm.Status}.`);
      }
    } finally {
      this.off("groupAdded", onAddedGroupHandler);
    }
  }
  async onChangeGroup(groupId, groupName, products, order, placement, velocity, nodeVariation) {
    var _a;
    const group = (_a = this.Groups) == null ? void 0 : _a.Groups[groupId];
    (0, import_assert.default)(group, `Group with ID ${groupId} not found.`);
    await group.changeGroupAsync(
      order !== void 0 ? order : group.Order,
      placement !== void 0 ? placement : group.Placement,
      groupName !== void 0 ? groupName : group.Name,
      velocity !== void 0 ? velocity : group.Velocity,
      nodeVariation !== void 0 ? nodeVariation : group.NodeVariation,
      products
    );
  }
  async onRemoveGroup(groupId) {
    var _a;
    let resolve;
    const removedGroupHandlerPromise = new Promise((res) => {
      resolve = res;
    });
    const onRemovedGroupHandler = function(groupIdInner) {
      if (groupIdInner === groupId) {
        resolve();
      }
    };
    this.on("groupRemoved", onRemovedGroupHandler);
    try {
      const deleteGroupCfm = await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(new import_klf_200_api.GW_DELETE_GROUP_REQ(groupId)));
      switch (deleteGroupCfm.Status) {
        case import_klf_200_api.GW_COMMON_STATUS.INVALID_NODE_ID:
          throw new Error(`Invalid group index.`);
        case import_klf_200_api.GW_COMMON_STATUS.ERROR:
          throw new Error(`Request failed.`);
        case import_klf_200_api.GW_COMMON_STATUS.SUCCESS:
          await removedGroupHandlerPromise;
          break;
        default:
          throw new Error(`Unknown status code: ${deleteGroupCfm.Status}.`);
      }
    } finally {
      this.off("groupRemoved", onRemovedGroupHandler);
    }
  }
  async onRemoveScene(sceneId) {
    var _a;
    let resolve;
    const removedSceneHandlerPromise = new Promise((res) => {
      resolve = res;
    });
    const onRemovedSceneHandler = function(sceneIdInner) {
      if (sceneIdInner === sceneId) {
        resolve();
      }
    };
    this.on("sceneRemoved", onRemovedSceneHandler);
    try {
      const deleteSceneCfm = await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(new import_klf_200_api.GW_DELETE_SCENE_REQ(sceneId)));
      switch (deleteSceneCfm.Status) {
        case import_klf_200_api.GW_COMMON_STATUS.ERROR:
          throw new Error(`Invalid scene ID.`);
        case import_klf_200_api.GW_COMMON_STATUS.SUCCESS:
          await removedSceneHandlerPromise;
          break;
        default:
          throw new Error(`Unknown status code: ${deleteSceneCfm.Status}.`);
      }
      await removedSceneHandlerPromise;
    } finally {
      this.off("sceneRemoved", onRemovedSceneHandler);
    }
  }
  async onRenameScene(sceneId, newName) {
    var _a, _b;
    const scene = (_a = this.Scenes) == null ? void 0 : _a.Scenes[sceneId];
    if (!scene) {
      throw new Error(`Scene with ID ${sceneId} not found in adapter.`);
    }
    const renameSceneCfm = await ((_b = this.Connection) == null ? void 0 : _b.sendFrameAsync(new import_klf_200_api.GW_RENAME_SCENE_REQ(sceneId, newName)));
    switch (renameSceneCfm.Status) {
      case import_klf_200_api.RenameSceneStatus.OK:
        return;
      case import_klf_200_api.RenameSceneStatus.InvalidSceneIndex:
        throw new Error("Invalid scene index.");
      case import_klf_200_api.RenameSceneStatus.NameInUse:
        throw new Error("Name already in use.");
      default:
        throw new Error(`Unknown status code: ${renameSceneCfm.Status}.`);
    }
  }
  async onNewSceneInitialize() {
    var _a;
    let disposable;
    try {
      const sceneInitializationNotificationPromise = new Promise((resolve, reject) => {
        var _a2;
        disposable = (_a2 = this.Connection) == null ? void 0 : _a2.on(
          (frame) => {
            try {
              const notificationFrame = frame;
              switch (notificationFrame.Status) {
                case import_klf_200_api.InitializeSceneNotificationStatus.OK:
                case import_klf_200_api.InitializeSceneNotificationStatus.PartlyOK:
                  resolve(notificationFrame.FailedNodes);
                  break;
                case import_klf_200_api.InitializeSceneNotificationStatus.Error:
                  reject(new Error("No nodes initialized."));
                  break;
                default:
                  reject(new Error(`Unknown status code: ${notificationFrame.Status}.`));
                  break;
              }
            } finally {
              disposable == null ? void 0 : disposable.dispose();
              disposable = void 0;
            }
          },
          [import_klf_200_api.GatewayCommand.GW_INITIALIZE_SCENE_NTF]
        );
      });
      const sceneInitializationCfm = await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(new import_klf_200_api.GW_INITIALIZE_SCENE_REQ()));
      switch (sceneInitializationCfm.Status) {
        case import_klf_200_api.InitializeSceneConfirmationStatus.OK:
          break;
        case import_klf_200_api.InitializeSceneConfirmationStatus.EmptySystemTable:
          throw new Error("System table is empty. Please add at least one product before defining a scene.");
        case import_klf_200_api.InitializeSceneConfirmationStatus.OutOfStorage:
          throw new Error("Can't store more scenes.");
        default:
          throw new Error(`Unknown status code: ${sceneInitializationCfm.Status}.`);
      }
      return await (0, import_promise_timeout.timeout)(sceneInitializationNotificationPromise, 12e4);
    } finally {
      disposable == null ? void 0 : disposable.dispose();
      disposable = void 0;
    }
  }
  async onNewSceneCancel() {
    var _a;
    const cancelSceneInitializationCfm = await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(new import_klf_200_api.GW_INITIALIZE_SCENE_CANCEL_REQ()));
    switch (cancelSceneInitializationCfm.Status) {
      case import_klf_200_api.GW_COMMON_STATUS.SUCCESS:
        return;
      case import_klf_200_api.GW_COMMON_STATUS.ERROR:
        throw new Error("Not in scene recoding status.");
      default:
        throw new Error(`Unknown status code: ${cancelSceneInitializationCfm.Status}.`);
    }
  }
  async onNewSceneSave(sceneName) {
    var _a, _b;
    let disposable;
    try {
      const sceneNotificationReceivedPromise = new Promise((resolve, reject) => {
        var _a2;
        disposable = (_a2 = this.Connection) == null ? void 0 : _a2.on(
          (frame) => {
            try {
              switch (frame.Status) {
                case import_klf_200_api.RecordSceneStatus.OK:
                  resolve(frame.SceneID);
                  break;
                case import_klf_200_api.RecordSceneStatus.RequestFailed:
                  reject(new Error("Request failed.", { cause: frame }));
                  break;
                case import_klf_200_api.RecordSceneStatus.NoProductStimulation:
                  reject(new Error("No product stimulation.", { cause: frame }));
                  break;
                case import_klf_200_api.RecordSceneStatus.OutOfStorage:
                  reject(new Error("Out of storage.", { cause: frame }));
                  break;
                default:
                  reject(
                    new Error(
                      `Unknown status code: ${frame.Status}.`,
                      {
                        cause: frame
                      }
                    )
                  );
                  break;
              }
            } finally {
              disposable == null ? void 0 : disposable.dispose();
              disposable = void 0;
            }
          },
          [import_klf_200_api.GatewayCommand.GW_RECORD_SCENE_NTF]
        );
      });
      const newSceneAddedPromise = new Promise((resolve, reject) => {
        const onNewSceneHandler = (() => {
          try {
            this.off("sceneAdded", onNewSceneHandler);
            resolve();
          } catch (error) {
            reject(error);
          }
        }).bind(this);
        this.on("sceneAdded", onNewSceneHandler);
      });
      const recordSceneCfm = await ((_a = this.Connection) == null ? void 0 : _a.sendFrameAsync(new import_klf_200_api.GW_RECORD_SCENE_REQ(sceneName)));
      switch (recordSceneCfm.Status) {
        case import_klf_200_api.GW_COMMON_STATUS.SUCCESS:
          break;
        case import_klf_200_api.GW_COMMON_STATUS.ERROR:
          throw new Error("Not in scene recoding status.");
        default:
          throw new Error(`Unknown status code: ${recordSceneCfm.Status}.`);
      }
      const sceneId = await (0, import_promise_timeout.timeout)(sceneNotificationReceivedPromise, 12e4);
      await ((_b = this.Scenes) == null ? void 0 : _b.refreshScenesAsync());
      await newSceneAddedPromise;
      return sceneId;
    } finally {
      disposable == null ? void 0 : disposable.dispose();
      disposable = void 0;
    }
  }
  /**
   * Retrieves the version of the klf-200-api module.
   *
   * @return {string} The version of the klf-200-api module.
   */
  async getKlfApiVersion() {
    let klf200ModulePath = require.resolve("klf-200-api");
    this.log.debug(`klf-200-api found in path ${klf200ModulePath}`);
    while (import_path.default.basename(klf200ModulePath) !== "klf-200-api") {
      klf200ModulePath = import_path.default.dirname(klf200ModulePath);
    }
    const klf200PackageJsonPath = import_path.default.join(klf200ModulePath, "package.json");
    const moduleInfo = JSON.parse(await fs.readFile(klf200PackageJsonPath, "utf8"));
    return moduleInfo.version;
  }
  /**
   * Is called when adapter shuts down - callback has to be called under any circumstances!
   */
  async onUnload(callback) {
    var _a;
    try {
      this.InShutdown = true;
      await this.setState("info.connection", false, true);
      await this.disposeOnConnectionClosed();
      this.log.info(`Disconnecting from the KLF-200...`);
      await ((_a = this.Connection) == null ? void 0 : _a.logoutAsync());
      this.log.info("Cleaned everything up...");
      callback();
    } catch (e) {
      this.log.error(`Error during unload: ${JSON.stringify(e)}`);
      callback();
    }
  }
  // /**
  //  * Is called if a subscribed object changes
  //  */
  // private onObjectChange(id: string, obj: ioBroker.Object | null | undefined): void {
  // 	if (obj) {
  // 		// The object was changed
  // 		this.log.info(`object ${id} changed: ${JSON.stringify(obj)}`);
  // 	} else {
  // 		// The object was deleted
  // 		this.log.info(`object ${id} deleted`);
  // 	}
  // }
  /**
   * Is called if a subscribed state changes
   */
  onStateChange(id, state) {
    if (state) {
      this.log.debug(`state ${id} changed: ${state.val} (ack = ${state.ack})`);
    } else {
      this.log.debug(`state ${id} deleted`);
    }
  }
  /**
   * Some message was sent to this instance over message box. Used by email, pushover, text2speech, ...
   * Using this method requires "common.message" property to be set to true in io-package.json
   */
  onMessage(obj) {
    this.log.debug(`Message received: ${JSON.stringify(obj)}`);
  }
  getErrorMessage(err) {
    if (err == null)
      return "undefined";
    if (typeof err === "string")
      return err;
    if (err.message != null)
      return err.message;
    if (err.name != null)
      return err.name;
    return err.toString();
  }
  onUnhandledRejection(reason, promise) {
    (this && this.log || console).error(
      `Unhandled promise rejection detected. reason: ${JSON.stringify(reason)}, promise: ${JSON.stringify(
        promise
      )}`
    );
    this.terminate("unhandled promise rejection", 1);
  }
  onUnhandledError(error) {
    (this && this.log || console).error(`Unhandled exception occured: ${JSON.stringify(error)}`);
    this.terminate("unhandled exception", 1);
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Klf200
});
//# sourceMappingURL=klf200Adapter.js.map
