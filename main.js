/*!
MIT License

Copyright (c) 2026 cgx

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


# Third-party notices

The Feishu document and image interoperability implementation references
Lark CLI (https://github.com/larksuite/cli), especially its `shortcuts/doc`
implementation and document format references. The TypeScript implementation
in this repository adapts those request formats and image placeholder/binding
steps; it does not bundle or execute the CLI. Its upstream license is retained
below. Plugin-specific conversion rules and sync behavior differ from the CLI.

Source: https://github.com/larksuite/cli/blob/main/LICENSE

MIT License

Copyright (c) 2026 Lark Technologies Pte. Ltd.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Obsidian and Electron are supplied by the host application. Build tools and
type declarations are development dependencies, recorded in package-lock.json;
they are not distributed in the plugin bundle.

*/
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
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

// src/sync/types.ts
function countUnsyncedLeafNodes(entries, syncedObjTypes) {
  const parentTokens = /* @__PURE__ */ new Set();
  for (const entry of entries) {
    if (entry.parentNodeToken)
      parentTokens.add(entry.parentNodeToken);
  }
  const counts = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    if (syncedObjTypes.includes(entry.objType))
      continue;
    if (parentTokens.has(entry.nodeToken))
      continue;
    counts.set(entry.objType, (counts.get(entry.objType) ?? 0) + 1);
  }
  return [...counts.entries()].map(([objType, count]) => ({ objType, count })).sort((a, b) => b.count - a.count);
}
function emptyState() {
  return { records: {}, folders: {}, conflicts: {}, docRecords: {}, images: {}, imageUploads: {} };
}
function ensureOAuthScopes(scope) {
  const scopes = scope.split(/\s+/).filter(Boolean);
  for (const required of REQUIRED_OAUTH_SCOPES) {
    if (!scopes.includes(required))
      scopes.push(required);
  }
  return scopes.join(" ");
}
function summarize(items) {
  const counts = {};
  for (const item3 of items) {
    counts[item3.action] = (counts[item3.action] ?? 0) + 1;
  }
  return counts;
}
function dirnameOf(relPath) {
  const index = relPath.lastIndexOf("/");
  return index === -1 ? "" : relPath.slice(0, index);
}
function basenameOf(relPath) {
  const index = relPath.lastIndexOf("/");
  return index === -1 ? relPath : relPath.slice(index + 1);
}
function joinPath(dir, name) {
  return dir ? `${dir}/${name}` : name;
}
function normalizeLocalFolder(folder) {
  return folder.trim().replace(/\\/g, "/").replace(/\/+$/g, "");
}
function prefixLocalPath(folder, relPath) {
  const prefix = normalizeLocalFolder(folder);
  return prefix ? joinPath(prefix, relPath) : relPath;
}
function stripLocalFolder(folder, relPath) {
  const prefix = normalizeLocalFolder(folder);
  if (!prefix)
    return relPath;
  if (relPath === prefix)
    return "";
  const marker = `${prefix}/`;
  return relPath.startsWith(marker) ? relPath.slice(marker.length) : relPath;
}
var OBJ_TYPE_LABELS, ACTION_LABELS, REQUIRED_OAUTH_SCOPES, CONFLICT_DIR, DEFAULT_SETTINGS;
var init_types = __esm({
  "src/sync/types.ts"() {
    "use strict";
    OBJ_TYPE_LABELS = {
      docx: "\u98DE\u4E66\u6587\u6863",
      doc: "\u65E7\u7248\u6587\u6863",
      sheet: "\u7535\u5B50\u8868\u683C",
      bitable: "\u591A\u7EF4\u8868\u683C",
      mindnote: "\u601D\u7EF4\u7B14\u8BB0",
      slides: "\u5E7B\u706F\u7247",
      file: "\u6587\u4EF6"
    };
    ACTION_LABELS = {
      skip: "\u5DF2\u540C\u6B65",
      push: "\u4E0A\u4F20\u8986\u76D6",
      "create-remote": "\u4E0A\u4F20\u65B0\u5EFA",
      pull: "\u62C9\u53D6\u8986\u76D6",
      "create-local": "\u62C9\u53D6\u65B0\u5EFA",
      link: "\u5EFA\u7ACB\u6620\u5C04",
      conflict: "\u51B2\u7A81",
      "delete-remote": "\u5220\u9664\u8FDC\u7AEF",
      "delete-local": "\u5220\u9664\u672C\u5730",
      "local-deleted": "\u672C\u5730\u5DF2\u5220\u9664",
      "remote-deleted": "\u8FDC\u7AEF\u5DF2\u5220\u9664",
      "empty-local": "\u8DF3\u8FC7\u7A7A\u6587\u4EF6",
      "dirty-editor": "\u8DF3\u8FC7\uFF08\u7F16\u8F91\u4E2D\uFF09",
      forget: "\u6E05\u7406\u6620\u5C04"
    };
    REQUIRED_OAUTH_SCOPES = ["wiki:node:read", "wiki:node:retrieve", "board:whiteboard:node:read"];
    CONFLICT_DIR = ".obsidian/feishu-sync/conflicts";
    DEFAULT_SETTINGS = {
      authMode: "user",
      appId: "",
      appSecret: "",
      oauthScope: ensureOAuthScopes("drive:drive wiki:wiki docs:document.media:download docs:document.media:upload docx:document offline_access"),
      redirectUri: "http://localhost:7634/callback",
      spaceId: "",
      rootNodeToken: "",
      rootPageTitle: "",
      includeRootPage: true,
      localFolder: "",
      restoreLocalDeleted: false,
      syncMode: "md",
      folderMode: "nodes",
      flatSeparator: "__",
      excludePatterns: ".trash/**",
      recreateRemoteIfDeleted: false,
      propagateLocalDelete: false,
      propagateRemoteDelete: false,
      attachmentFolder: "attachments",
      docVerifyRemoteByContent: false,
      attachmentLinkStyle: "shortest",
      showPlanBeforeSync: true,
      autoSyncMinutes: 0,
      debugLog: false,
      state: emptyState(),
      syncDirection: "both",
      conflictPolicy: "keep-both"
    };
  }
});

// src/sync/profileStore.ts
var profileStore_exports = {};
__export(profileStore_exports, {
  activateProfile: () => activateProfile,
  activeProfile: () => activeProfile,
  conflictPolicyLabel: () => conflictPolicyLabel,
  createAndActivateProfile: () => createAndActivateProfile,
  deleteProfile: () => deleteProfile,
  directionLabel: () => directionLabel,
  ensureProfilesMigrated: () => ensureProfilesMigrated,
  findFolderConflict: () => findFolderConflict,
  newProfileId: () => newProfileId,
  parseWikiInput: () => parseWikiInput,
  sanitizeDirName: () => sanitizeDirName,
  suggestLocalFolder: () => suggestLocalFolder,
  syncSettingsIntoActiveProfile: () => syncSettingsIntoActiveProfile
});
function newProfileId() {
  return `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
function snapshotTarget(settings) {
  return {
    spaceId: settings.spaceId,
    rootNodeToken: settings.rootNodeToken,
    rootPageTitle: settings.rootPageTitle,
    includeRootPage: settings.includeRootPage,
    localFolder: settings.localFolder,
    syncMode: settings.syncMode,
    folderMode: settings.folderMode,
    flatSeparator: settings.flatSeparator,
    excludePatterns: settings.excludePatterns,
    attachmentFolder: settings.attachmentFolder,
    attachmentLinkStyle: settings.attachmentLinkStyle,
    docVerifyRemoteByContent: settings.docVerifyRemoteByContent,
    restoreLocalDeleted: settings.restoreLocalDeleted,
    recreateRemoteIfDeleted: settings.recreateRemoteIfDeleted,
    propagateLocalDelete: settings.propagateLocalDelete,
    propagateRemoteDelete: settings.propagateRemoteDelete,
    showPlanBeforeSync: settings.showPlanBeforeSync
  };
}
function applyTarget(settings, target) {
  for (const key of TARGET_FIELD_KEYS) {
    settings[key] = target[key];
  }
}
function defaultProfileName(settings) {
  if (settings.localFolder)
    return settings.localFolder.split("/").filter(Boolean).pop();
  if (settings.spaceId)
    return `\u7A7A\u95F4 ${settings.spaceId}`;
  return "\u9ED8\u8BA4\u76EE\u6807";
}
function ensureProfilesMigrated(settings) {
  if (settings.profiles && settings.activeProfileId && settings.profiles.some((item3) => item3.id === settings.activeProfileId)) {
    return false;
  }
  const existing = settings.profiles ?? [];
  const profile = {
    id: "default",
    name: defaultProfileName(settings),
    direction: settings.syncDirection ?? "both",
    conflictPolicy: settings.conflictPolicy ?? "keep-both",
    target: snapshotTarget(settings),
    state: settings.state,
    docSource: settings.docSource
  };
  const merged = existing.some((item3) => item3.id === "default") ? existing.map((item3) => item3.id === "default" ? profile : item3) : [profile, ...existing];
  settings.profiles = merged;
  settings.activeProfileId = "default";
  settings.syncDirection = profile.direction;
  settings.conflictPolicy = profile.conflictPolicy;
  return true;
}
function activeProfile(settings) {
  return settings.profiles?.find((item3) => item3.id === settings.activeProfileId);
}
function syncSettingsIntoActiveProfile(settings) {
  const profile = activeProfile(settings);
  if (!profile)
    return;
  profile.target = snapshotTarget(settings);
  profile.state = settings.state;
  profile.direction = settings.syncDirection ?? profile.direction;
  profile.conflictPolicy = settings.conflictPolicy ?? profile.conflictPolicy;
  profile.docSource = settings.docSource;
}
function activateProfile(settings, profileId) {
  const profiles = settings.profiles ?? [];
  const next = profiles.find((item3) => item3.id === profileId);
  if (!next)
    return false;
  if (next.id === settings.activeProfileId)
    return true;
  syncSettingsIntoActiveProfile(settings);
  applyTarget(settings, next.target);
  settings.state = next.state ?? emptyState();
  settings.activeProfileId = next.id;
  settings.syncDirection = next.direction;
  settings.conflictPolicy = next.conflictPolicy;
  settings.docSource = next.docSource;
  return true;
}
function createAndActivateProfile(settings, profile) {
  const created = { ...profile, state: profile.state ?? emptyState() };
  settings.profiles = [...settings.profiles ?? [], created];
  settings.activeProfileId = created.id;
  applyTarget(settings, created.target);
  settings.state = created.state;
  settings.syncDirection = created.direction;
  settings.conflictPolicy = created.conflictPolicy;
  settings.docSource = created.docSource;
  return created;
}
function findFolderConflict(settings, folder, excludeProfileId) {
  const candidate = normalizeLocalFolder(folder);
  for (const profile of settings.profiles ?? []) {
    if (excludeProfileId && profile.id === excludeProfileId)
      continue;
    const other = normalizeLocalFolder(profile.target.localFolder);
    if (candidate === other)
      return profile.name;
    if (!candidate && other)
      return profile.name;
    if (candidate && other && (candidate.startsWith(`${other}/`) || other.startsWith(`${candidate}/`))) {
      return profile.name;
    }
  }
  return void 0;
}
function deleteProfile(settings, profileId) {
  const profiles = settings.profiles ?? [];
  const remaining = profiles.filter((item3) => item3.id !== profileId);
  if (remaining.length === profiles.length)
    return false;
  settings.profiles = remaining;
  if (settings.activeProfileId !== profileId)
    return true;
  const fallback = remaining[0];
  if (fallback) {
    activateProfile(settings, fallback.id);
  } else {
    settings.activeProfileId = "default";
    settings.syncDirection = "both";
    settings.conflictPolicy = "keep-both";
    settings.docSource = void 0;
    settings.state = emptyState();
    applyTarget(settings, { ...snapshotTarget(settings), spaceId: "", rootNodeToken: "", localFolder: "" });
  }
  return true;
}
function parseWikiInput(raw) {
  const value = raw.trim();
  if (!value)
    return { kind: "invalid", reason: "\u8BF7\u5148\u7C98\u8D34\u77E5\u8BC6\u5E93\u94FE\u63A5\u6216\u8282\u70B9\u4EE4\u724C" };
  if (/^https?:\/\//i.test(value) || value.includes("/wiki/") || value.includes("/docx/")) {
    const docxMatch = /\/docx\/([A-Za-z0-9]+)/.exec(value);
    if (docxMatch)
      return { kind: "docx", documentId: docxMatch[1] };
    const spaceMatch = /\/wiki\/space\/([0-9]+)/.exec(value);
    if (spaceMatch)
      return { kind: "space", spaceId: spaceMatch[1] };
    const nodeMatch = /\/wiki\/([A-Za-z0-9_-]+)/.exec(value);
    if (nodeMatch && nodeMatch[1] !== "space")
      return { kind: "node", token: nodeMatch[1] };
    return { kind: "invalid", reason: "\u65E0\u6CD5\u4ECE\u94FE\u63A5\u91CC\u8BC6\u522B\u8282\u70B9\u6216\u7A7A\u95F4\uFF0C\u8BF7\u786E\u8BA4\u590D\u5236\u7684\u662F /wiki/ \u9875\u9762\u6216 /docx/ \u6587\u6863\u94FE\u63A5" };
  }
  if (/\s/.test(value) || value.length < 8)
    return { kind: "invalid", reason: "\u5185\u5BB9\u4E0D\u50CF\u8282\u70B9\u4EE4\u724C\uFF0C\u8BF7\u7C98\u8D34 /wiki/ \u9875\u9762\u94FE\u63A5" };
  return { kind: "node", token: value };
}
function sanitizeDirName(name) {
  return name.replace(ILLEGAL_DIR_CHARS, "").replace(/\s+/g, " ").trim();
}
function suggestLocalFolder(currentLocalFolder, knowledgeBaseName) {
  const cleanName = sanitizeDirName(knowledgeBaseName) || "\u77E5\u8BC6\u5E93";
  const segments = currentLocalFolder.split("/").filter(Boolean);
  const base = segments.length > 0 ? segments[0] : "\u98DE\u4E66\u540C\u6B65";
  return `${base}/${cleanName}`;
}
function directionLabel(direction) {
  return direction === "pull" ? "\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09" : direction === "push" ? "\u4EC5\u63A8\u9001" : "\u53CC\u5411\u534F\u4F5C";
}
function conflictPolicyLabel(policy) {
  return policy === "remote-wins" ? "\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u672C\u5730\u65E7\u7248\u53E6\u5B58\u526F\u672C\uFF09" : "\u4FDD\u7559\u53CC\u65B9";
}
var TARGET_FIELD_KEYS, ILLEGAL_DIR_CHARS;
var init_profileStore = __esm({
  "src/sync/profileStore.ts"() {
    "use strict";
    init_types();
    TARGET_FIELD_KEYS = [
      "spaceId",
      "rootNodeToken",
      "rootPageTitle",
      "includeRootPage",
      "localFolder",
      "syncMode",
      "folderMode",
      "flatSeparator",
      "excludePatterns",
      "attachmentFolder",
      "attachmentLinkStyle",
      "docVerifyRemoteByContent",
      "restoreLocalDeleted",
      "recreateRemoteIfDeleted",
      "propagateLocalDelete",
      "propagateRemoteDelete",
      "showPlanBeforeSync"
    ];
    ILLEGAL_DIR_CHARS = /[\\/:*?"<>|#^[\]]/g;
  }
});

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => FeishuWikiSyncPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian14 = require("obsidian");
var import_crypto2 = require("crypto");

// src/feishu/client.ts
var import_obsidian = require("obsidian");
var API_BASE = "https://open.feishu.cn";
var AUTH_CODES = /* @__PURE__ */ new Set([99991661, 99991663, 99991664, 99991668, 99991677, 20005]);
var RETRY_CODES = /* @__PURE__ */ new Set([99991400, 1061045, 233523001]);
var MAX_ATTEMPTS = 4;
var REQUEST_TIMEOUT_MS = 6e4;
var SLOW_REQUEST_TIMEOUT_MS = 5 * 6e4;
var SLOW_PATH_PREFIX = "/open-apis/docs_ai/";
var RequestTimeoutError = class extends Error {
};
var budgetOverrideForTest;
function requestBudget(path, multipart) {
  if (budgetOverrideForTest !== void 0)
    return budgetOverrideForTest;
  return multipart || path.startsWith(SLOW_PATH_PREFIX) ? SLOW_REQUEST_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
}
async function requestWithBudget(options, budgetMs = budgetOverrideForTest ?? REQUEST_TIMEOUT_MS) {
  let timer;
  try {
    return await Promise.race([
      (0, import_obsidian.requestUrl)(options),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new RequestTimeoutError(`\u8D85\u8FC7 ${Math.round(budgetMs / 1e3)} \u79D2\u6CA1\u6709\u54CD\u5E94`)),
          budgetMs
        );
      })
    ]);
  } finally {
    if (timer !== void 0)
      clearTimeout(timer);
  }
}
var FeishuError = class extends Error {
  constructor(message, init) {
    super(message);
    this.name = "FeishuError";
    this.code = init.code ?? -1;
    this.status = init.status ?? 0;
    this.endpoint = init.endpoint;
    this.logId = init.logId;
    this.authRelated = this.status === 401 || AUTH_CODES.has(this.code);
  }
  describe() {
    const parts = [this.message];
    if (this.code !== -1)
      parts.push(`code=${this.code}`);
    if (this.status)
      parts.push(`HTTP ${this.status}`);
    if (this.logId)
      parts.push(`log_id=${this.logId}`);
    return parts.join(" \xB7 ");
  }
};
var FeishuAuthRequiredError = class extends Error {
  constructor(message = "\u98DE\u4E66\u6388\u6743\u5DF2\u5931\u6548\uFF0C\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u91CD\u65B0\u6388\u6743") {
    super(message);
    this.name = "FeishuAuthRequiredError";
  }
};
function buildUrl(path, query) {
  const url = new URL(path.startsWith("http") ? path : `${API_BASE}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === void 0)
        continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}
function encodeSegment(segment) {
  return encodeURIComponent(segment);
}
function pathSegment(segment) {
  return encodeSegment(segment);
}
function concatChunks(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}
function escapeMultipartValue(value) {
  return value.replace(/"/g, '\\"').replace(/\r/g, "").replace(/\n/g, " ");
}
function sanitizeMultipartFieldValue(value) {
  return value.replace(/\r/g, "").replace(/\n/g, " ");
}
function buildMultipart(spec) {
  const boundary = `----obsidianfeishu${Math.random().toString(16).slice(2)}${Date.now().toString(16)}`;
  const encoder = new TextEncoder();
  const chunks = [];
  for (const [name, value] of Object.entries(spec.fields)) {
    chunks.push(
      encoder.encode(`--${boundary}\r
Content-Disposition: form-data; name="${escapeMultipartValue(name)}"\r
\r
${sanitizeMultipartFieldValue(value)}\r
`)
    );
  }
  chunks.push(
    encoder.encode(
      `--${boundary}\r
Content-Disposition: form-data; name="file"; filename="${escapeMultipartValue(spec.file.name)}"\r
Content-Type: application/octet-stream\r
\r
`
    )
  );
  chunks.push(new Uint8Array(spec.file.data));
  chunks.push(encoder.encode(`\r
--${boundary}--\r
`));
  return { body: concatChunks(chunks).buffer, contentType: `multipart/form-data; boundary=${boundary}` };
}
function parseEnvelope(text) {
  if (!text)
    return void 0;
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null) {
      return parsed;
    }
    return void 0;
  } catch {
    return void 0;
  }
}
function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
var FeishuClient = class {
  constructor(getToken, log) {
    this.getToken = getToken;
    this.log = log;
  }
  async json(method, path, options = {}) {
    const response = await this.send(method, path, options);
    if (response.status >= 400 || response.payload && response.payload.code !== 0) {
      throw this.buildError(path, response);
    }
    const payload = response.payload;
    if (!payload) {
      throw new FeishuError(`${path} \u8FD4\u56DE\u4E86\u975E JSON \u54CD\u5E94\uFF08HTTP ${response.status}\uFF09\uFF1A${(response.text || "").slice(0, 120)}`, {
        status: response.status,
        endpoint: path
      });
    }
    return payload.data ?? payload;
  }
  async binary(path, query) {
    return (await this.binaryResponse(path, query)).data;
  }
  /** 下载类请求需要 Content-Type / Content-Disposition 来推断扩展名（图片素材没有文件名）。 */
  async binaryResponse(path, query) {
    const response = await this.send("GET", path, { query });
    if (response.status < 200 || response.status >= 300) {
      throw this.buildError(path, response);
    }
    const payload = response.payload;
    if (payload && typeof payload.code === "number" && payload.code !== 0) {
      throw this.buildError(path, response);
    }
    const headers = response.headers ?? {};
    const contentTypeKey = Object.keys(headers).find((key) => key.toLowerCase() === "content-type");
    return { data: response.arrayBuffer, headers, contentType: contentTypeKey ? headers[contentTypeKey] : void 0 };
  }
  buildError(path, response) {
    const payload = response.payload;
    const code = typeof payload?.code === "number" ? payload.code : void 0;
    const message = typeof payload?.msg === "string" && payload.msg || (response.text || "").slice(0, 300) || "\u8BF7\u6C42\u5931\u8D25";
    return new FeishuError(`${path} \u8FD4\u56DE\u9519\u8BEF\uFF1A${message}`, {
      code,
      status: response.status,
      endpoint: path,
      logId: typeof payload?.log_id === "string" ? payload.log_id : void 0
    });
  }
  async send(method, path, options) {
    const url = buildUrl(path, options.query);
    let lastError;
    let refreshToken = false;
    const canRetryUncertain = method === "GET" || path.endsWith("/fetch") || path === "/open-apis/drive/v1/metas/batch_query";
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      let headers;
      let body;
      try {
        headers = { Authorization: `Bearer ${await this.getToken(refreshToken)}` };
        refreshToken = false;
      } catch (error) {
        throw error;
      }
      if (options.multipart) {
        const built = buildMultipart(options.multipart);
        headers["Content-Type"] = built.contentType;
        body = built.body;
      } else if (options.body !== void 0) {
        headers["Content-Type"] = "application/json; charset=utf-8";
        body = JSON.stringify(options.body);
      }
      try {
        const response = await requestWithBudget(
          { url, method, headers, body, throw: false },
          requestBudget(path, options.multipart !== void 0)
        );
        const raw = {
          status: response.status,
          text: response.text,
          arrayBuffer: response.arrayBuffer,
          headers: response.headers ?? {},
          payload: parseEnvelope(response.text)
        };
        const code = typeof raw.payload?.code === "number" ? raw.payload.code : void 0;
        const authRelated = raw.status === 401 || code !== void 0 && AUTH_CODES.has(code);
        if (authRelated && attempt < 2) {
          this.log.debug(`${path} \u547D\u4E2D\u9274\u6743\u9519\u8BEF\uFF0C\u5237\u65B0 token \u540E\u91CD\u8BD5`);
          refreshToken = true;
          continue;
        }
        const refusedRetry = raw.status === 429 || code !== void 0 && RETRY_CODES.has(code);
        const retryable = refusedRetry || raw.status >= 500 && canRetryUncertain;
        if (retryable && attempt < MAX_ATTEMPTS) {
          const delay = Math.min(8e3, 400 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 200);
          this.log.debug(`${path} \u547D\u4E2D\u53EF\u91CD\u8BD5\u9519\u8BEF\uFF08status=${raw.status} code=${code}\uFF09\uFF0C${delay}ms \u540E\u91CD\u8BD5`);
          await sleep(delay);
          continue;
        }
        return raw;
      } catch (error) {
        lastError = error;
        if (!canRetryUncertain) {
          const message = error instanceof RequestTimeoutError ? "\u8BF7\u6C42\u8D85\u65F6" : "\u5199\u8BF7\u6C42\u7ED3\u679C\u4E0D\u786E\u5B9A";
          throw new FeishuError(`${path} ${message}\uFF1A${String(error)}`, { endpoint: path });
        }
        if (canRetryUncertain && attempt < MAX_ATTEMPTS) {
          const delay = Math.min(8e3, 400 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 200);
          this.log.debug(`${path} \u7F51\u7EDC\u5F02\u5E38\uFF0C${delay}ms \u540E\u91CD\u8BD5\uFF1A${String(error)}`);
          await sleep(delay);
          continue;
        }
      }
    }
    throw new FeishuError(`${path} \u8BF7\u6C42\u5931\u8D25\uFF1A${String(lastError)}`, { endpoint: path });
  }
};

// src/feishu/auth.ts
var AUTHORIZE_URL = "https://accounts.feishu.cn/open-apis/authen/v1/authorize";
var TOKEN_URL = "https://accounts.feishu.cn/oauth/v3/token";
var REFRESH_MARGIN_MS = 12e4;
function oauthErrorHint(code, message) {
  const hints = {
    20010: "\u5F53\u524D\u98DE\u4E66\u8D26\u53F7\u4E0D\u5728\u8FD9\u4E2A\u5E94\u7528\u7684\u53EF\u7528\u8303\u56F4\u5185\uFF1A\u8BF7\u5230\u5F00\u53D1\u8005\u540E\u53F0\u7684\u300C\u5E94\u7528\u53D1\u5E03 \u2192 \u7248\u672C\u7BA1\u7406\u4E0E\u53D1\u5E03\u300D\u628A\u53EF\u7528\u8303\u56F4\u8BBE\u4E3A\u5168\u5458\u6216\u5305\u542B\u4F60\u81EA\u5DF1\uFF0C\u5E76\u53D1\u5E03\u7248\u672C",
    20027: "\u8BF7\u6C42\u4E86\u5E94\u7528\u5C1A\u672A\u5F00\u901A\u7684\u6743\u9650\uFF1A\u8BF7\u5230\u5F00\u53D1\u8005\u540E\u53F0\u300C\u6743\u9650\u7BA1\u7406\u300D\u5F00\u901A drive:drive\u3001wiki:wiki\u3001wiki:node:read\u3001wiki:node:retrieve\u3001docs:document.media:download\u3001offline_access\uFF0C\u5E76\u786E\u8BA4\u63D2\u4EF6\u91CC\u7684\u6388\u6743\u8303\u56F4\u4E0E\u4E4B\u4E00\u81F4",
    20029: "\u91CD\u5B9A\u5411 URL \u4E0D\u5339\u914D\uFF1A\u8BF7\u786E\u8BA4\u5F00\u53D1\u8005\u540E\u53F0\u300C\u5B89\u5168\u8BBE\u7F6E \u2192 \u91CD\u5B9A\u5411 URL\u300D\u91CC\u767B\u8BB0\u7684\u5730\u5740\u4E0E\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u7684\u5B8C\u5168\u4E00\u81F4"
  };
  const hinted = code === void 0 ? void 0 : hints[code];
  const hint = hinted ?? (/revoked|invalid_grant/i.test(message) ? "refresh token \u4E00\u6B21\u6027\u6709\u6548\uFF1A\u901A\u5E38\u662F\u540C\u4E00\u4E2A\u98DE\u4E66\u5E94\u7528\u5728\u522B\u5904\uFF08\u53E6\u4E00\u53F0\u8BBE\u5907\u3001\u53E6\u4E00\u4E2A Obsidian \u5B9E\u4F8B\uFF0C\u6216\u547D\u4EE4\u884C\u5DE5\u5177\uFF09\u5237\u65B0\u8FC7 token\uFF0C\u5BFC\u81F4\u8FD9\u91CC\u8FD9\u4EFD\u88AB\u4F5C\u5E9F\u3002\u91CD\u65B0\u6388\u6743\u5373\u53EF" : void 0);
  return hint ? `${message}\uFF08${hint}\uFF09` : message;
}
function loadHttp() {
  const requireFn = globalThis.require;
  if (!requireFn)
    return null;
  try {
    return requireFn("http");
  } catch {
    return null;
  }
}
function openExternal(url) {
  const requireFn = globalThis.require;
  try {
    const electron = requireFn?.("electron");
    if (electron?.shell?.openExternal) {
      electron.shell.openExternal(url);
      return;
    }
  } catch {
  }
  window.open(url);
}
var AuthManager = class {
  constructor(config, readTokens, writeTokens, log) {
    this.config = config;
    this.readTokens = readTokens;
    this.writeTokens = writeTokens;
    this.log = log;
  }
  hasValidUserGrant() {
    const tokens = this.readTokens();
    if (!tokens?.refreshToken)
      return false;
    return tokens.refreshExpiresAt > Date.now();
  }
  async getToken(forceRefresh = false) {
    const config = this.config();
    if (!config.appId || !config.appSecret) {
      throw new FeishuAuthRequiredError("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
    }
    return config.mode === "tenant" ? this.tenantToken(forceRefresh) : this.userToken(forceRefresh);
  }
  async tenantToken(forceRefresh) {
    const now = Date.now();
    const config = this.config();
    const key = `${config.appId}:${config.appSecret}`;
    if (!forceRefresh && this.tenantKey === key && this.tenant && this.tenant.expiresAt - REFRESH_MARGIN_MS > now) {
      return this.tenant.token;
    }
    const response = await requestWithBudget({
      url: `${API_BASE}/open-apis/auth/v3/tenant_access_token/internal`,
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ app_id: config.appId, app_secret: config.appSecret }),
      throw: false
    });
    const payload = parseEnvelope(response.text);
    if (response.status >= 400 || !payload || payload.code !== 0 || !payload.tenant_access_token) {
      throw new FeishuAuthRequiredError(`\u83B7\u53D6 tenant_access_token \u5931\u8D25\uFF1A${payload?.msg ?? `HTTP ${response.status}`}`);
    }
    const expiresIn = payload.expire ?? 7200;
    this.tenant = { token: payload.tenant_access_token, expiresAt: Date.now() + expiresIn * 1e3 };
    this.tenantKey = key;
    return this.tenant.token;
  }
  async userToken(forceRefresh) {
    if (this.userRefresh)
      return this.userRefresh;
    const tokens = this.readTokens();
    if (!tokens?.refreshToken) {
      throw new FeishuAuthRequiredError("\u5C1A\u672A\u5B8C\u6210\u7528\u6237\u6388\u6743\uFF0C\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u70B9\u51FB\u300C\u6388\u6743\u98DE\u4E66\u8D26\u53F7\u300D");
    }
    const now = Date.now();
    if (!forceRefresh && tokens.accessToken && tokens.accessExpiresAt - REFRESH_MARGIN_MS > now) {
      return tokens.accessToken;
    }
    if (tokens.refreshExpiresAt - REFRESH_MARGIN_MS <= now) {
      throw new FeishuAuthRequiredError("\u7528\u6237\u6388\u6743\u7684 refresh token \u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u6388\u6743");
    }
    this.userRefresh = this.refreshUserToken(tokens);
    try {
      return await this.userRefresh;
    } finally {
      this.userRefresh = void 0;
    }
  }
  async refreshUserToken(tokens) {
    const config = this.config();
    const payload = await this.postToken({
      grant_type: "refresh_token",
      client_id: config.appId,
      client_secret: config.appSecret,
      refresh_token: tokens.refreshToken
    });
    const refreshed = this.toTokens(payload, tokens);
    if (this.readTokens() !== tokens || this.config().appId !== config.appId || this.config().appSecret !== config.appSecret) {
      throw new FeishuAuthRequiredError("\u6388\u6743\u914D\u7F6E\u5728\u5237\u65B0\u671F\u95F4\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u6388\u6743");
    }
    await this.writeTokens(refreshed);
    this.log.debug("\u5DF2\u5237\u65B0 user_access_token");
    return refreshed.accessToken;
  }
  buildAuthorizeUrl(state) {
    const config = this.config();
    const url = new URL(AUTHORIZE_URL);
    url.searchParams.set("client_id", config.appId);
    url.searchParams.set("redirect_uri", config.redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("state", state);
    if (config.oauthScope.trim())
      url.searchParams.set("scope", config.oauthScope.trim());
    return url.toString();
  }
  async exchangeCode(code) {
    const config = this.config();
    const payload = await this.postToken({
      grant_type: "authorization_code",
      client_id: config.appId,
      client_secret: config.appSecret,
      code,
      redirect_uri: config.redirectUri
    });
    const tokens = this.toTokens(payload, void 0);
    await this.writeTokens(tokens);
    return tokens;
  }
  startCallbackServer(expectedState) {
    this.cancelAuthorization();
    const http = loadHttp();
    if (!http) {
      throw new Error("\u5F53\u524D\u73AF\u5883\u65E0\u6CD5\u542F\u52A8\u672C\u5730\u56DE\u8C03\u670D\u52A1\uFF0C\u8BF7\u4F7F\u7528\u300C\u624B\u52A8\u7C98\u8D34\u6388\u6743\u7801\u300D\u65B9\u5F0F");
    }
    const config = this.config();
    const redirect = new URL(config.redirectUri);
    if (redirect.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(redirect.hostname)) {
      throw new Error("\u81EA\u52A8\u6388\u6743\u9700\u8981 http://localhost\u3001127.0.0.1 \u6216 [::1] \u56DE\u8C03\u5730\u5740\uFF1B\u5176\u4ED6\u5730\u5740\u8BF7\u7528\u624B\u52A8\u6388\u6743");
    }
    const port = redirect.port ? Number(redirect.port) : 80;
    const expectedPath = redirect.pathname || "/callback";
    let resolveCode;
    let rejectCode;
    const codePromise = new Promise((resolve, reject) => {
      resolveCode = resolve;
      rejectCode = reject;
    });
    void codePromise.catch(() => void 0);
    const server = http.createServer((req, res) => {
      const requestUrlValue = req.url ?? "/";
      const parsed = new URL(requestUrlValue, `http://localhost:${port}`);
      if (parsed.pathname !== expectedPath) {
        res.writeHead(404).end("not found");
        return;
      }
      const code = parsed.searchParams.get("code");
      const error = parsed.searchParams.get("error");
      const receivedState = parsed.searchParams.get("state");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      if (expectedState && receivedState !== expectedState) {
        res.end("<html><body><h3>\u6388\u6743\u5931\u8D25\uFF1Astate \u6821\u9A8C\u4E0D\u901A\u8FC7\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u6388\u6743\u3002</h3></body></html>");
        rejectCode(new Error("\u6388\u6743\u5931\u8D25\uFF1Astate \u6821\u9A8C\u4E0D\u901A\u8FC7"));
        return;
      }
      if (code) {
        res.end("<html><body><h3>\u6388\u6743\u6210\u529F\uFF0C\u53EF\u4EE5\u5173\u95ED\u672C\u9875\u9762\u5E76\u56DE\u5230 Obsidian\u3002</h3></body></html>");
        resolveCode(code);
      } else {
        res.end("<html><body><h3>\u6388\u6743\u672A\u5B8C\u6210\uFF0C\u8BF7\u8FD4\u56DE Obsidian \u67E5\u770B\u9519\u8BEF\u3002</h3></body></html>");
        rejectCode(new Error(`\u6388\u6743\u5931\u8D25\uFF1A${error ?? "\u672A\u6536\u5230 code"}`));
      }
    });
    const timeout = window.setTimeout(() => rejectCode(new Error("\u7B49\u5F85\u6388\u6743\u8D85\u65F6\uFF085 \u5206\u949F\uFF09\uFF0C\u8BF7\u91CD\u8BD5")), 5 * 60 * 1e3);
    server.on("error", (error) => rejectCode(error instanceof Error ? error : new Error(String(error))));
    let closed = false;
    const close = () => {
      if (closed)
        return;
      closed = true;
      window.clearTimeout(timeout);
      server.close();
      rejectCode(new Error("\u6388\u6743\u5DF2\u53D6\u6D88"));
    };
    server.listen(port, redirect.hostname === "[::1]" ? "::1" : redirect.hostname);
    this.callbackServer = { close };
    return {
      waitForCode: async () => {
        try {
          return await codePromise;
        } finally {
          close();
        }
      },
      close
    };
  }
  closeCallbackServer() {
    this.callbackServer?.close();
    this.callbackServer = void 0;
  }
  cancelAuthorization() {
    this.closeCallbackServer();
  }
  async postToken(body) {
    const form = new URLSearchParams(body).toString();
    const response = await requestWithBudget({
      url: TOKEN_URL,
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=utf-8" },
      body: form,
      throw: false
    });
    const parsed = parseEnvelope(response.text) ?? {};
    const merged = parsed.data ?? parsed;
    if (response.status >= 400 || typeof parsed.code === "number" && parsed.code !== 0 || !merged.access_token) {
      const code = typeof parsed.code === "number" ? parsed.code : void 0;
      const reason = parsed.error_description ?? parsed.error ?? parsed.msg ?? `HTTP ${response.status}`;
      throw new FeishuAuthRequiredError(`\u83B7\u53D6\u7528\u6237\u6388\u6743\u5931\u8D25\uFF1A${oauthErrorHint(code, reason)}`);
    }
    return merged;
  }
  toTokens(payload, previous) {
    const now = Date.now();
    return {
      accessToken: payload.access_token ?? "",
      refreshToken: payload.refresh_token ?? previous?.refreshToken ?? "",
      accessExpiresAt: now + (payload.expires_in ?? 7200) * 1e3,
      refreshExpiresAt: payload.refresh_token_expires_in ? now + payload.refresh_token_expires_in * 1e3 : previous?.refreshExpiresAt ?? now + 30 * 24 * 3600 * 1e3,
      scope: payload.scope ?? previous?.scope
    };
  }
};

// src/log.ts
var import_obsidian2 = require("obsidian");
var LOG_DIR = ".obsidian/feishu-sync";
var LOG_PATH = `${LOG_DIR}/sync.log`;
var MAX_LOG_BYTES = 256 * 1024;
function describeError(error) {
  if (error instanceof Error) {
    const candidate = error;
    return typeof candidate.describe === "function" ? candidate.describe() : error.message;
  }
  return String(error);
}
var Logger = class {
  constructor(app, verbose) {
    this.app = app;
    this.verbose = verbose;
    this.pending = [];
  }
  info(message) {
    this.write("INFO", message);
  }
  warn(message) {
    this.write("WARN", message);
    console.warn("[feishu-sync-double]", message);
  }
  error(message) {
    this.write("ERROR", message);
    console.error("[feishu-sync-double]", message);
  }
  debug(message) {
    if (this.verbose())
      this.write("DEBUG", message);
  }
  write(level, message) {
    const line = `${(/* @__PURE__ */ new Date()).toISOString()} ${level} ${message}`;
    if (this.verbose()) {
      if (level !== "WARN" && level !== "ERROR")
        console.debug("[feishu-sync-double]", line);
      this.pending.push(line);
    }
  }
  async flush() {
    if (!this.verbose() || this.pending.length === 0) {
      this.pending = [];
      return;
    }
    const lines = this.pending;
    this.pending = [];
    const adapter = this.app().vault.adapter;
    try {
      await ensureFolder(adapter, LOG_DIR);
      const path = (0, import_obsidian2.normalizePath)(LOG_PATH);
      const existing = await adapter.exists(path) ? await adapter.read(path) : "";
      const merged = `${existing}${lines.join("\n")}
`;
      await adapter.write(path, merged.length > MAX_LOG_BYTES ? merged.slice(merged.length - MAX_LOG_BYTES) : merged);
    } catch (error) {
      console.warn("[feishu-sync-double] failed to write log", error);
    }
  }
};
async function ensureFolder(adapter, folderPath) {
  const segments = (0, import_obsidian2.normalizePath)(folderPath).split("/").filter(Boolean);
  let current = "";
  for (const segment of segments) {
    current = current ? `${current}/${segment}` : segment;
    if (!await adapter.exists(current)) {
      try {
        await adapter.mkdir(current);
      } catch (error) {
        if (!await adapter.exists(current))
          throw error;
      }
    }
  }
}

// src/settings-tab.ts
var import_obsidian5 = require("obsidian");
init_types();

// src/convert/rules.ts
var import_obsidian4 = require("obsidian");

// src/feishu/docImages.ts
var IMAGE_BLOCK_TYPE = 27;
var MAX_SINGLE_PART_UPLOAD_BYTES = 20 * 1024 * 1024;
function asRecord(value) {
  return value && typeof value === "object" ? value : void 0;
}
function readString(source, key) {
  const value = source?.[key];
  if (typeof value === "string" && value)
    return value;
  if (typeof value === "number")
    return String(value);
  return void 0;
}
function readNewBlocks(data) {
  const document = asRecord(asRecord(data)?.document);
  const blocks = document?.new_blocks;
  if (!Array.isArray(blocks))
    return [];
  const out = [];
  for (const raw of blocks) {
    const block = asRecord(raw);
    const blockId = readString(block, "block_id");
    if (!blockId)
      continue;
    out.push({ blockId, blockToken: readString(block, "block_token"), blockType: block?.block_type });
  }
  return out;
}
function readRevisionId(data) {
  const document = asRecord(asRecord(data)?.document);
  const value = document?.revision_id;
  if (typeof value === "number")
    return value;
  if (typeof value === "string" && /^\d+$/.test(value))
    return Number(value);
  return void 0;
}
function isImageBlock(blockType) {
  if (typeof blockType === "number")
    return blockType === IMAGE_BLOCK_TYPE;
  if (typeof blockType === "string") {
    const trimmed = blockType.trim();
    if (/^\d+$/.test(trimmed))
      return Number(trimmed) === IMAGE_BLOCK_TYPE;
    return trimmed.toLowerCase() === "image";
  }
  return false;
}
function correlateImageBlocks(blocks, markers) {
  const wanted = new Set(markers);
  const byMarker = /* @__PURE__ */ new Map();
  for (const block of blocks) {
    if (!block.blockToken || !wanted.has(block.blockToken))
      continue;
    const list = byMarker.get(block.blockToken) ?? [];
    list.push(block);
    byMarker.set(block.blockToken, list);
  }
  const result = /* @__PURE__ */ new Map();
  for (const marker of markers) {
    const matches = (byMarker.get(marker) ?? []).filter((block) => isImageBlock(block.blockType));
    if (matches.length === 1)
      result.set(marker, matches[0].blockId);
  }
  return result;
}
function randomHex(bytes) {
  const buffer = new Uint8Array(bytes);
  const cryptoObj = globalThis.crypto;
  if (cryptoObj?.getRandomValues) {
    cryptoObj.getRandomValues(buffer);
  } else {
    for (let index = 0; index < buffer.length; index += 1)
      buffer[index] = Math.floor(Math.random() * 256);
  }
  return Array.from(buffer, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function newImageMarker() {
  return `@lcli_img_${randomHex(16)}`;
}
function newClientToken() {
  const hex = randomHex(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
async function uploadDocImage(client, options) {
  if (options.bytes.byteLength > MAX_SINGLE_PART_UPLOAD_BYTES) {
    throw new Error(`\u56FE\u7247 ${options.fileName} \u8D85\u8FC7 20MB\uFF0C\u5355\u6B21\u4E0A\u4F20\u63A5\u53E3\u4E0D\u652F\u6301\uFF08\u5B98\u65B9 CLI \u8D70\u5206\u7247\u4E0A\u4F20\uFF0C\u672C\u63D2\u4EF6\u6682\u672A\u5B9E\u73B0\uFF09`);
  }
  const data = await client.json("POST", "/open-apis/drive/v1/medias/upload_all", {
    multipart: {
      fields: {
        file_name: options.fileName,
        parent_type: "docx_image",
        parent_node: options.blockId,
        size: String(options.bytes.byteLength),
        extra: JSON.stringify({ drive_route_token: options.documentId })
      },
      file: { name: options.fileName, data: options.bytes }
    }
  });
  const fileToken = readString(data, "file_token");
  if (!fileToken)
    throw new Error(`\u4E0A\u4F20\u56FE\u7247 ${options.fileName} \u540E\u6CA1\u6709\u62FF\u5230 file_token`);
  return fileToken;
}
async function bindDocImages(client, documentId, requests) {
  if (requests.length === 0)
    return;
  await client.json(
    "PATCH",
    `/open-apis/docx/v1/documents/${pathSegment(documentId)}/blocks/batch_update`,
    {
      query: { client_token: newClientToken() },
      body: { requests: requests.map((item3) => ({ block_id: item3.blockId, replace_image: { token: item3.fileToken } })) }
    }
  );
}
async function getDocBlockToken(client, documentId, blockId) {
  const data = await client.json(
    "GET",
    `/open-apis/docx/v1/documents/${pathSegment(documentId)}/blocks/${pathSegment(blockId)}`
  );
  const block = asRecord(data?.block);
  if (!block)
    return void 0;
  const image = asRecord(block.image);
  return readString(image, "token") ?? readString(block, "token");
}
async function deleteDocBlocks(client, documentId, blockIds, revisionId) {
  if (blockIds.length === 0)
    return;
  await client.json("PUT", `/open-apis/docs_ai/v1/documents/${pathSegment(documentId)}`, {
    body: {
      format: "xml",
      command: "block_delete",
      block_id: blockIds.join(","),
      revision_id: revisionId ?? -1
    }
  });
}
async function listDocImageBlocks(client, documentId) {
  const blocks = [];
  let pageToken;
  do {
    const data = await client.json(
      "GET",
      `/open-apis/docx/v1/documents/${pathSegment(documentId)}/blocks`,
      { query: { page_size: 500, document_revision_id: -1, page_token: pageToken } }
    );
    for (const raw of data?.items ?? []) {
      const block = asRecord(raw);
      if (!block || !isImageBlock(block.block_type))
        continue;
      const image = asRecord(block.image);
      blocks.push({
        blockId: readString(block, "block_id") ?? "",
        fileToken: readString(image, "token"),
        marker: readString(block, "block_token")
      });
    }
    pageToken = data?.has_more ? data.page_token : void 0;
  } while (pageToken);
  return blocks;
}
async function downloadDocMedia(client, fileToken) {
  const endpoint = `/open-apis/drive/v1/medias/${pathSegment(fileToken)}/download`;
  let downloadError;
  try {
    const response = await client.binaryResponse(endpoint);
    if (response.data.byteLength === 0) {
      throw new FeishuError(`\u7D20\u6750 ${fileToken} \u4E0B\u8F7D\u5F97\u5230 0 \u5B57\u8282\uFF0C\u5DF2\u653E\u5F03`, { endpoint });
    }
    return { bytes: response.data, contentType: response.contentType };
  } catch (error) {
    downloadError = error;
  }
  try {
    const preview = await client.binaryResponse(`/open-apis/drive/v1/medias/${pathSegment(fileToken)}/preview_download`, {
      preview_type: 16
    });
    if (preview.data.byteLength === 0) {
      throw new FeishuError(`\u7D20\u6750 ${fileToken} \u9884\u89C8\u515C\u5E95\u5F97\u5230 0 \u5B57\u8282\uFF0C\u5DF2\u653E\u5F03`, {
        endpoint: `/open-apis/drive/v1/medias/${fileToken}/preview_download`
      });
    }
    return { bytes: preview.data, contentType: preview.contentType };
  } catch {
    throw downloadError;
  }
}

// src/convert/markdown.ts
function escapedAt(text, pos) {
  let count = 0;
  for (let i = pos - 1; i >= 0 && text[i] === "\\"; i -= 1)
    count += 1;
  return count % 2 === 1;
}
function codeLineMask(lines, includeIndentedCode = true) {
  let fence;
  let frontmatter = lines[0]?.replace(/\r$/, "") === "---";
  return lines.map((line, index) => {
    if (frontmatter) {
      if (index > 0 && /^(---|\.\.\.)\r?$/.test(line))
        frontmatter = false;
      return true;
    }
    const unquoted = line.replace(/^(?:[\t ]*>[\t ]?)+/, "");
    const match = /^[\t ]*(`{3,}|~{3,})(.*)$/.exec(unquoted.replace(/\r$/, ""));
    if (fence) {
      if (match && match[1][0] === fence[0] && match[1].length >= fence.length && !match[2].trim())
        fence = void 0;
      return true;
    }
    if (match) {
      fence = match[1];
      return true;
    }
    return includeIndentedCode && /^(?: {4}|\t)/.test(unquoted);
  });
}
function mathSpans(text) {
  const lines = text.split("\n");
  const code = codeLineMask(lines);
  const spans = [];
  let offset = 0;
  let blockStart;
  let xmlUntil = 0;
  for (let row = 0; row < lines.length; row += 1) {
    const line = lines[row];
    if (code[row] && blockStart === void 0) {
      offset += line.length + 1;
      continue;
    }
    if (blockStart !== void 0 && /^[\t ]*(`{3,}|~{3,})/.test(line)) {
      blockStart = void 0;
      offset += line.length + 1;
      continue;
    }
    for (let i = 0; i < line.length; ) {
      if (offset + i < xmlUntil) {
        i = Math.min(line.length, xmlUntil - offset);
        continue;
      }
      if (blockStart === void 0 && line.startsWith("<latex>", i) && !escapedAt(line, i)) {
        const close2 = text.indexOf("</latex>", offset + i + 7);
        if (close2 !== -1) {
          xmlUntil = close2 + 8;
          continue;
        }
      }
      if (blockStart === void 0 && line[i] === "`" && !escapedAt(line, i)) {
        const ticks = /^`+/.exec(line.slice(i))[0];
        let close2 = text.indexOf(ticks, offset + i + ticks.length);
        while (close2 !== -1 && (text[close2 - 1] === "`" || text[close2 + ticks.length] === "`"))
          close2 = text.indexOf(ticks, close2 + ticks.length);
        if (close2 !== -1)
          xmlUntil = close2 + ticks.length;
        i += ticks.length;
        continue;
      }
      if (blockStart === void 0 && line.startsWith("](", i)) {
        let depth = 1;
        let end = i + 2;
        for (; end < line.length && depth > 0; end += 1) {
          if (escapedAt(line, end))
            continue;
          if (line[end] === "(")
            depth += 1;
          if (line[end] === ")")
            depth -= 1;
        }
        if (depth === 0) {
          i = end;
          continue;
        }
      }
      if (blockStart === void 0 && line.startsWith("[[", i)) {
        const end = line.indexOf("]]", i + 2);
        if (end !== -1) {
          i = end + 2;
          continue;
        }
      }
      if (line[i] !== "$" || escapedAt(line, i)) {
        i += 1;
        continue;
      }
      const dollarRun = /^\$+/.exec(line.slice(i))[0].length;
      if (dollarRun > 2) {
        i += dollarRun;
        continue;
      }
      if (line.startsWith("$$", i)) {
        if (blockStart === void 0)
          blockStart = offset + i;
        else {
          spans.push({ start: blockStart, end: offset + i + 2, body: text.slice(blockStart + 2, offset + i), block: true });
          blockStart = void 0;
        }
        i += 2;
        continue;
      }
      if (blockStart !== void 0) {
        i += 1;
        continue;
      }
      let close = i + 1;
      while (close < line.length && (line[close] !== "$" || escapedAt(line, close)))
        close += 1;
      const body = line.slice(i + 1, close);
      const amount = /^-?\d[\d,.]*(.*)$/.exec(body);
      if (amount && /[\p{L};；]/u.test(amount[1]) && !/[\\^_=<>+*/{}()-]/.test(amount[1])) {
        i += 1;
        continue;
      }
      if (close < line.length && close > i + 1 && line[close + 1] !== "$" && !/\d/.test(line[close + 1] ?? "")) {
        spans.push({ start: offset + i, end: offset + close + 1, body, block: false });
        i = close + 1;
      } else
        i += 1;
    }
    offset += line.length + 1;
  }
  return spans;
}
function trimInlineMathBody(body) {
  let end = body.length;
  while (end > 0 && /\s/.test(body[end - 1])) {
    if (body[end - 1] === " " && escapedAt(body, end - 1)) {
      return body.slice(0, end - 2).trimStart() + "\\space{}";
    }
    end -= 1;
  }
  return body.slice(0, end).trimStart();
}
function mapMath(text, rewrite) {
  const out = [];
  let from = 0;
  for (const span of mathSpans(text)) {
    out.push(text.slice(from, span.start), rewrite(span));
    from = span.end;
  }
  out.push(text.slice(from));
  return out.join("");
}
function mapNativeMath(text, rewrite) {
  const lines = text.split("\n");
  const code = codeLineMask(lines);
  const protectedRanges = [];
  let offset = 0;
  for (let row = 0; row < lines.length; row += 1) {
    if (code[row])
      protectedRanges.push({ start: offset, end: offset + lines[row].length });
    offset += lines[row].length + 1;
  }
  const ticks = /`+/g;
  let tick;
  while (tick = ticks.exec(text)) {
    if (escapedAt(text, tick.index) || protectedRanges.some((r) => tick.index >= r.start && tick.index < r.end))
      continue;
    let close = text.indexOf(tick[0], ticks.lastIndex);
    while (close !== -1 && (text[close - 1] === "`" || text[close + tick[0].length] === "`"))
      close = text.indexOf(tick[0], close + tick[0].length);
    if (close !== -1) {
      protectedRanges.push({ start: tick.index, end: close + tick[0].length });
      ticks.lastIndex = close + tick[0].length;
    }
  }
  return text.replace(
    /<p align="center">\s*<latex>([\s\S]*?)<\/latex>\s*<\/p>|<latex>([\s\S]*?)<\/latex>/g,
    (raw, blockBody, inlineBody, start) => {
      if (escapedAt(text, start) || protectedRanges.some((r) => start < r.end && start + raw.length > r.start))
        return raw;
      return rewrite(blockBody ?? inlineBody ?? "", blockBody !== void 0);
    }
  );
}
function decodeXmlText(text) {
  return text.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (entity) => {
    const named = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };
    if (entity[1] !== "#")
      return named[entity.toLowerCase()] ?? entity;
    const value = entity[2].toLowerCase() === "x" ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10);
    return value > 0 && value <= 1114111 && !(value >= 55296 && value <= 57343) ? String.fromCodePoint(value) : entity;
  });
}
function encodeFeishuMath(markdown) {
  const compensate = (body) => body.replace(/\\(?=[#$*_~\[\]&:<>+=`-])/g, "\\\\");
  const native = mapNativeMath(markdown, (body, block) => {
    const value = compensate(decodeXmlText(body));
    const escaped = block ? value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : value;
    const latex = `<latex>${escaped}</latex>`;
    return block ? `<p align="center">${latex}</p>` : latex;
  });
  return mapMath(native, (span) => {
    const delimiter = span.block ? "$$" : "$";
    return `${delimiter}${compensate(span.body)}${delimiter}`;
  });
}

// src/sync/scanner.ts
var import_obsidian3 = require("obsidian");
init_types();
var ALWAYS_EXCLUDED = [".obsidian/**", ".trash/**", `${CONFLICT_DIR}/**`, "**/.DS_Store"];
function assertSafeVaultPath(relPath) {
  if (!relPath || /[\\\x00-\x1f:]/.test(relPath) || relPath.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error(`\u65E0\u6548\u7684\u4ED3\u5E93\u76F8\u5BF9\u8DEF\u5F84\uFF1A${relPath}`);
  }
}
function sanitizeVaultSegment(segment) {
  return segment.replace(/[\\\x00-\x1f]/g, "").replace(/:/g, "\uFF1A").replace(/\*/g, "\uFF0A").replace(/\?/g, "\uFF1F").replace(/"/g, "\uFF02").replace(/</g, "\uFF1C").replace(/>/g, "\uFF1E").replace(/\|/g, "\uFF5C").replace(/[. ]+$/g, "");
}
function globToRegExp(pattern) {
  let source = "^";
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === "*") {
      if (pattern[index + 1] === "*") {
        if (pattern[index + 2] === "/") {
          source += "(?:.*/)?";
          index += 2;
        } else {
          source += ".*";
          index += 1;
        }
      } else {
        source += "[^/]*";
      }
    } else if (char === "?") {
      source += "[^/]";
    } else if ("\\^$.|+()[]{}".includes(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  return new RegExp(`${source}$`);
}
var PathFilter = class {
  constructor(userPatterns) {
    const raw = userPatterns.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#")).map((line) => line.endsWith("/") ? `${line}**` : line).map((line) => line.replace(/^\.\//, "").replace(/^\//, ""));
    this.patterns = [...ALWAYS_EXCLUDED, ...raw].map(globToRegExp);
  }
  isExcluded(relPath) {
    return this.patterns.some((pattern) => pattern.test(relPath));
  }
};
function scanLocalNotes(app, filter, localFolder = "") {
  const notes = /* @__PURE__ */ new Map();
  const prefix = localFolder ? `${localFolder.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")}/` : "";
  for (const file of app.vault.getMarkdownFiles()) {
    if (prefix && !file.path.startsWith(prefix))
      continue;
    if (filter.isExcluded(file.path))
      continue;
    const stat = file.stat;
    notes.set(file.path, { relPath: file.path, size: stat?.size ?? 0, mtime: stat?.mtime ?? 0 });
  }
  return notes;
}
async function readLocalBytes(app, relPath) {
  const file = app.vault.getAbstractFileByPath(relPath);
  if (!(file instanceof import_obsidian3.TFile)) {
    throw new Error(`\u627E\u4E0D\u5230\u672C\u5730\u6587\u4EF6\uFF1A${relPath}`);
  }
  return app.vault.readBinary(file);
}
function localStat(app, relPath) {
  const file = app.vault.getAbstractFileByPath(relPath);
  if (!(file instanceof import_obsidian3.TFile))
    return { size: 0, mtime: 0 };
  return { size: file.stat?.size ?? 0, mtime: file.stat?.mtime ?? 0 };
}
async function writeLocalBytes(app, relPath, data) {
  assertSafeVaultPath(relPath);
  const existing = app.vault.getAbstractFileByPath(relPath);
  if (existing instanceof import_obsidian3.TFile) {
    await app.vault.modifyBinary(existing, data);
    return;
  }
  const dir = relPath.includes("/") ? relPath.slice(0, relPath.lastIndexOf("/")) : "";
  if (dir && !app.vault.getAbstractFileByPath(dir)) {
    await app.vault.createFolder(dir).catch(() => void 0);
  }
  await app.vault.createBinary(relPath, data);
}

// src/convert/rules.ts
var RULES_PATH = ".obsidian/feishu-sync/rules.json";
var RULES_VERSION = 3;
var PUBLISH_RULES_REVISION = 3;
var IMAGE_LINK = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
var FENCE = /^\s*(```|~~~)/;
var WIKI_IMAGE = /!\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g;
var MARKDOWN_IMAGE = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
var XML_IMAGE = /<img\b[^>]*\/?>/gi;
var HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
function mapOutsideFences(text, transform) {
  const lines = text.split("\n");
  const code = codeLineMask(lines, false);
  return lines.map((line, index) => code[index] ? line : transform(line)).join("\n");
}
var imageRefNormalize = {
  id: "image-ref-normalize",
  description: "\u4E0A\u884C\uFF1A\u628A\u6807\u51C6 Markdown \u56FE\u7247 ![alt](\u76F8\u5BF9\u8DEF\u5F84) \u6362\u6210 Obsidian \u7684 ![[\u76F8\u5BF9\u8DEF\u5F84]]\u3002\u5B9E\u6D4B\u6807\u51C6\u56FE\u7247\u5F15\u7528\u4F1A\u88AB\u98DE\u4E66\u6574\u884C\u4E22\u5F03\uFF0C![[...]] \u80FD\u539F\u6837\u4FDD\u7559\u3002http(s) \u56FE\u7247\u5730\u5740\u4E0D\u6539\u3002",
  defaultEnabled: true,
  apply: (input) => mapOutsideFences(
    input,
    (line) => line.replace(IMAGE_LINK, (raw, target) => /^[a-z][a-z0-9+.-]*:\/\//i.test(target) ? raw : `![[${target}]]`)
  )
};
var tabIndentToSpaces = {
  id: "tab-indent-to-spaces",
  description: "\u4E0A\u884C\uFF1A\u884C\u9996 Tab \u6309 2 \u7A7A\u683C\u6362\u7B97\u3002\u5B9E\u6D4B\u98DE\u4E66\u4F1A\u628A Tab \u7F29\u8FDB\u89C4\u8303\u6210\u7A7A\u683C\uFF0C\u5148\u8F6C\u8FC7\u6765\u80FD\u51CF\u5C11\u300C\u53D1\u51FA vs \u53D6\u56DE\u300D\u7684\u65E0\u8C13\u5DEE\u5F02\u3002\u56F4\u680F\u4EE3\u7801\u5757\u5185\u90E8\u4E0D\u52A8\u3002",
  defaultEnabled: true,
  apply: (input) => mapOutsideFences(input, (line) => {
    const match = /^[\t ]+/.exec(line);
    if (!match || !match[0].includes("	"))
      return line;
    return match[0].replace(/\t/g, "  ") + line.slice(match[0].length);
  })
};
var MATH_LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s/;
var MATH_TABLE_ROW = /^\s*\|/;
var MATH_STRUCTURED_LINE = /^(?:[\t ]|>|#{1,6}\s)/;
function rewriteMathBodies(input, rewrite) {
  return mapMath(input, (span) => {
    const delimiter = span.block ? "$$" : "$";
    return `${delimiter}${rewrite(span.body, span.block)}${delimiter}`;
  });
}
var mathEscapeHash = {
  id: "math-escape-hash",
  description: "\u53CC\u5411\uFF1A\u6570\u5B66\u73AF\u5883\u91CC\u7684\u88F8 # \u5199\u6210 \\#\uFF0C\u907F\u514D\u516C\u5F0F\u6E32\u67D3\u5931\u8D25\uFF1B\u5DF2\u8F6C\u4E49\u7684 # \u4E0D\u91CD\u590D\u8F6C\u4E49\uFF0C\u4EE3\u7801\u793A\u4F8B\u4E0D\u52A8\uFF0C\u8DE8\u884C\u7684 $$ \u516C\u5F0F\u540C\u6837\u5904\u7406\u3002",
  defaultEnabled: true,
  apply: (input) => rewriteMathBodies(input, (body) => body.replace(/#/g, (_char, index) => escapedAt(body, index) ? "#" : "\\#"))
};
var mathTrimInlineSpaces = {
  id: "math-trim-inline-spaces",
  description: "\u53CC\u5411\uFF1A\u53EA\u6E05\u7406\u884C\u5185\u516C\u5F0F\u5B9A\u754C\u7B26\u5185\u4FA7\u7684\u7A7A\u767D\uFF08$ x $ \u2192 $x$\uFF09\uFF0C\u786E\u4FDD Obsidian \u53EF\u8BC6\u522B\u3002\u4FDD\u7559\u516C\u5F0F\u6B63\u6587\u3001\\text{Agent Memory} \u5185\u7684\u7A7A\u683C\uFF0C\u4EE5\u53CA\u5757\u7EA7 $$...$$ \u7684\u7A7A\u683C\u548C\u6362\u884C\uFF1B\u4EE3\u7801\u3001\u4EF7\u683C\u4E0E\u8F6C\u4E49\u7F8E\u5143\u7B26\u53F7\u4E0D\u52A8\u3002",
  defaultEnabled: true,
  apply: (input) => rewriteMathBodies(input, (body, block) => block || !body.trim() ? body : trimInlineMathBody(body))
};
var FORMULA_TAIL_CONNECTOR = /^(?:和|与|及|以及|或者|或|还是|暨|and|or)[\s。，、；：！？.,;:!?]*$/i;
var inlineFormulaToBlock = {
  id: "inline-formula-to-block",
  description: "\u4E0A\u884C\uFF1A\u666E\u901A\u6BB5\u843D\u4E2D\u72EC\u5360\u4E00\u884C\u7684\u884C\u5185\u516C\u5F0F\u6539\u6210\u5757\u7EA7\u516C\u5F0F\uFF1B\u5C3E\u968F\u8FDE\u63A5\u8BCD\u53E6\u8D77\u4E00\u6BB5\u3002\u4FDD\u7559\u6B63\u6587\u3001\u6807\u70B9\u548C\u5217\u8868/\u5F15\u7528/\u4EE3\u7801\u7ED3\u6784\u3002",
  defaultEnabled: true,
  apply: (input) => mapMath(input, (span) => {
    if (span.block)
      return input.slice(span.start, span.end);
    const lineStart = input.lastIndexOf("\n", span.start - 1) + 1;
    const newline = input.indexOf("\n", span.end);
    const lineEnd = newline === -1 ? input.length : newline;
    const prefix = input.slice(lineStart, span.start);
    const tail = input.slice(span.end, lineEnd).trim();
    if (prefix !== "" || tail && !FORMULA_TAIL_CONNECTOR.test(tail))
      return input.slice(span.start, span.end);
    return `$$
${span.body.trim()}
$$${tail ? "\n\n" : ""}`;
  })
};
var blockFormulaOwnParagraph = {
  id: "block-formula-own-paragraph",
  description: "\u4E0A\u884C\uFF1A\u666E\u901A\u6B63\u6587\u91CC\u7684\u5757\u7EA7\u516C\u5F0F\u72EC\u5360\u6BB5\u843D\uFF0C\u524D\u540E\u7559\u7A7A\u884C\uFF1B\u5217\u8868\u3001\u8868\u683C\u3001\u5F15\u7528\u548C\u7F29\u8FDB\u7ED3\u6784\u91CC\u7684\u516C\u5F0F\u4FDD\u7559\u4F4D\u7F6E\u5E76\u63D0\u793A\u3002",
  defaultEnabled: true,
  apply: (input, ctx) => {
    const out = [];
    let from = 0;
    for (const span of mathSpans(input)) {
      if (!span.block)
        continue;
      const lineStart = input.lastIndexOf("\n", span.start - 1) + 1;
      const prefix = input.slice(lineStart, span.start);
      if (MATH_STRUCTURED_LINE.test(prefix) || MATH_LIST_ITEM.test(prefix) || MATH_TABLE_ROW.test(prefix)) {
        ctx.warnings?.push(`\u7B2C ${input.slice(0, span.start).split("\n").length} \u884C\u7684\u5757\u7EA7\u516C\u5F0F\u5728\u7F29\u8FDB/\u5217\u8868\u9879/\u8868\u683C/\u5F15\u7528/\u6807\u9898\u91CC\uFF0C\u672A\u62C6\u6210\u72EC\u7ACB\u6BB5\u843D`);
        continue;
      }
      const before = input.slice(from, span.start).replace(/[ \t]+$/, "");
      out.push(before);
      const joined = out.join("");
      if (joined && !joined.endsWith("\n\n"))
        out.push(joined.endsWith("\n") ? "\n" : "\n\n");
      out.push(input.slice(span.start, span.end));
      from = span.end;
      while (input[from] === " " || input[from] === "	")
        from += 1;
      if (from < input.length && !input.slice(from).startsWith("\n\n"))
        out.push(input[from] === "\n" ? "\n" : "\n\n");
    }
    out.push(input.slice(from));
    return out.join("");
  }
};
var nativeMath = {
  id: "native-math",
  description: "\u4E0A\u884C\uFF1A\u516C\u5F0F\u4F7F\u7528\u98DE\u4E66\u539F\u751F <latex> \u6807\u7B7E\uFF1B\u72EC\u7ACB\u5757\u7EA7\u516C\u5F0F\u653E\u5165\u5C45\u4E2D\u6BB5\u843D\uFF0C\u4FDD\u7559\u516C\u5F0F\u4E0E\u6B63\u6587\u7684\u8FB9\u754C\u3002",
  defaultEnabled: true,
  apply: (input) => mapMath(input, (span) => {
    if (!span.body.trim())
      return input.slice(span.start, span.end);
    const body = span.body.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const latex = `<latex>${body}</latex>`;
    if (!span.block)
      return latex;
    const before = input.slice(input.lastIndexOf("\n", span.start - 1) + 1, span.start);
    const end = input.indexOf("\n", span.end);
    const after = input.slice(span.end, end === -1 ? input.length : end);
    return !before.trim() && !after.trim() ? `<p align="center">${latex}</p>` : latex;
  })
};
var restoreNativeMath = {
  id: "restore-native-math",
  description: "\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u6B8B\u7559\u7684\u539F\u751F\u516C\u5F0F\u6807\u7B7E\u8FD8\u539F\u4E3A Obsidian \u6570\u5B66\u8BED\u6CD5\uFF1B\u5C45\u4E2D\u516C\u5F0F\u7528 $$...$$\uFF0C\u884C\u5185\u516C\u5F0F\u7528 $...$\uFF0C\u4E0D\u628A XML \u6807\u7B7E\u5199\u5165\u7B14\u8BB0\u3002",
  defaultEnabled: true,
  apply: (input) => mapNativeMath(input, (body, block) => {
    const decoded = decodeXmlText(body);
    return block ? `$$
${decoded}
$$` : `$${trimInlineMathBody(decoded) || "{}"}$`;
  })
};
var listExitAfterHardbreak = {
  id: "list-exit-after-hardbreak",
  description: "\u4E0A\u884C\uFF1A\u5217\u8868\u9879\u4EE5\u4E24\u4E2A\u7A7A\u683C\u786C\u6362\u884C\u7ED3\u675F\uFF0C\u4E0B\u4E00\u884C\u53C8\u662F\u65E0\u7F29\u8FDB\u6B63\u6587\u65F6\uFF0C\u8865\u7A7A\u884C\u7ED3\u675F\u5217\u8868\uFF1B\u7F29\u8FDB\u7684\u7EED\u884C\u3001\u5B50\u5217\u8868\u548C\u4EE3\u7801\u4FDD\u6301\u539F\u6837\u3002",
  defaultEnabled: true,
  apply: (input) => {
    const lines = input.split("\n");
    const code = codeLineMask(lines);
    return lines.map((line, index) => {
      if (!index || code[index] || code[index - 1])
        return line;
      const previous = lines[index - 1];
      const list = /^[ \t]*(?:[-*+]|\d+[.)])\s/.test(previous);
      const hardbreak = / {2,}\r?$/.test(previous);
      const plain = /^[^\s>#|`~]/.test(line) && !/^(?:[-*+]|\d+[.)])\s/.test(line);
      return list && hardbreak && plain ? `
${line}` : line;
    }).join("\n");
  }
};
function sourceFormatWarnings(input) {
  const lines = input.split("\n");
  const code = codeLineMask(lines);
  const masked = mapMath(input, (span) => input.slice(span.start, span.end).replace(/[^\n]/g, " ")).split("\n");
  const warnings = [];
  let previousHeading = 0;
  for (let row = 0; row < lines.length; row += 1) {
    if (!code[row]) {
      const outside = masked[row];
      const label = `\u539F\u7A3F\u7B2C ${row + 1} \u884C`;
      if (/^\\\$\\\$/.test(outside.trim()))
        warnings.push(`${label}\uFF1A\u5757\u7EA7\u516C\u5F0F\u5B9A\u754C\u7B26\u5DF2\u88AB\u8F6C\u4E49\uFF0C\u4F1A\u663E\u793A\u4E3A\u5B57\u9762 $$\uFF1B\u8BF7\u786E\u8BA4\u539F\u7A3F\uFF0C\u672A\u81EA\u52A8\u53CD\u8F6C\u4E49`);
      if (/^(?:#{1,6}\s+)?(?:[A-Za-z]\\?_\{|\\(?:text|rightarrow|left|frac)\b)/.test(outside.trim()))
        warnings.push(`${label}\uFF1ALaTeX \u7591\u4F3C\u843D\u5728\u516C\u5F0F\u73AF\u5883\u5916\uFF0C\u5C06\u663E\u793A\u6E90\u7801\uFF1B\u8BF7\u4FEE\u590D\u539F\u7A3F\u4E2D\u7684\u5B9A\u754C\u7B26`);
      const heading = /^(#{1,6})\s/.exec(outside);
      if (heading) {
        const level = heading[1].length;
        if (!previousHeading && level > 1 || level > previousHeading + 1)
          warnings.push(`${label}\uFF1A\u6807\u9898\u5C42\u7EA7\u8DF3\u5230 H${level}\uFF1B\u4FDD\u7559\u539F\u7A3F\u5C42\u7EA7\uFF0C\u8BF7\u68C0\u67E5\u6587\u7AE0\u7ED3\u6784`);
        if (level === 1 && previousHeading > 1)
          warnings.push(`${label}\uFF1A\u6B63\u6587\u4E2D\u51FA\u73B0 H1 \u5927\u6807\u9898\uFF0C\u8BF7\u786E\u8BA4\u662F\u5426\u8BEF\u52A0\u4E86 #`);
        previousHeading = level;
      }
      if (/(^|[^\\])\$\$/.test(outside))
        warnings.push(`${label}\uFF1A\u516C\u5F0F\u5B9A\u754C\u7B26\u4E0D\u5B8C\u6574\uFF0C\u5DF2\u4FDD\u7559\u539F\u6587`);
    }
    if (warnings.length >= 30) {
      warnings.push("\u539F\u7A3F\u683C\u5F0F\u63D0\u793A\u8FC7\u591A\uFF0C\u5DF2\u7701\u7565\u540E\u7EED\u63D0\u793A");
      break;
    }
  }
  return warnings;
}
var sourceDiagnostics = {
  id: "source-format-diagnostics",
  description: "\u4E0A\u884C\uFF1A\u53EF\u9009\u7684\u539F\u7A3F\u683C\u5F0F\u68C0\u67E5\uFF0C\u9ED8\u8BA4\u5173\u95ED\u3002\u5F00\u542F\u540E\u63D0\u793A\u8F6C\u4E49\u7684\u516C\u5F0F\u5B9A\u754C\u7B26\u3001\u7591\u4F3C\u88F8\u9732 LaTeX\u3001\u6807\u9898\u8DF3\u7EA7\u7B49\u95EE\u9898\uFF1B\u53EA\u63D0\u793A\uFF0C\u4E0D\u731C\u6D4B\u6216\u6539\u5199\u539F\u610F\u3002",
  defaultEnabled: false,
  apply: (input, ctx) => {
    ctx.warnings?.push(...sourceFormatWarnings(input));
    return input;
  }
};
var footnoteDowngrade = {
  id: "footnote-downgrade",
  description: "\u4E0A\u884C\uFF1A\u811A\u6CE8\u964D\u7EA7\u6210\u666E\u901A\u6587\u672C\u2014\u2014\u5F15\u7528\u6807\u8BB0 [^x] \u5220\u6389\uFF0C\u5B9A\u4E49\u884C [^x]: \u6B63\u6587 \u53D8\u6210\u300C\u811A\u6CE8 x\uFF1A\u6B63\u6587\u300D\u3002\u5B9E\u6D4B\u98DE\u4E66\u4F1A\u4E22\u6389\u811A\u6CE8\uFF0C\u9ED8\u8BA4\u5173\u95ED\uFF1A\u5173\u7740\u65F6\u811A\u6CE8\u4F1A\u539F\u6837\u53D1\u51FA\u53BB\uFF08\u98DE\u4E66\u4FA7\u4ECD\u4F1A\u4E22\uFF09\uFF0C\u5F00\u7740\u5219\u81F3\u5C11\u6B63\u6587\u80FD\u7559\u5728\u98DE\u4E66\u91CC\uFF0C\u4F46\u56DE\u5199\u65F6\u65E0\u6CD5\u8FD8\u539F\u6210\u811A\u6CE8\u8BED\u6CD5\u3002",
  defaultEnabled: false,
  apply: (input) => {
    const definitions = /* @__PURE__ */ new Set();
    for (const line of input.split("\n")) {
      const match = /^\[\^([^\]]+)\]:/.exec(line);
      if (match)
        definitions.add(match[1]);
    }
    return input.split("\n").map((line) => {
      const definition = /^\[\^([^\]]+)\]:\s*(.*)$/.exec(line);
      if (definition)
        return `\u811A\u6CE8 ${definition[1]}\uFF1A${definition[2]}`;
      return line.replace(/\[\^([^\]]+)\]/g, (raw, id) => definitions.has(id) ? "" : raw);
    }).join("\n");
  }
};
var dropTitleHeading = {
  id: "drop-title-heading",
  description: "\u4E0B\u884C\uFF1A\u53D6\u56DE\u5185\u5BB9\u9996\u884C\u82E5\u662F\u300C# \u6587\u6863\u6807\u9898\u300D\u5C31\u5220\u6389\u2014\u2014\u98DE\u4E66\u628A <title> \u53D6\u56DE\u6210\u4E86\u9996\u884C H1\uFF0C\u76F4\u63A5\u5199\u56DE\u4F1A\u628A\u6807\u9898\u5F53\u6B63\u6587\u590D\u5236\u8FDB\u7B14\u8BB0\u3002\u672C\u5730\u73B0\u6709\u5185\u5BB9\u672C\u6765\u5C31\u4EE5\u8FD9\u884C\u5F00\u5934\u65F6\u4FDD\u7559\uFF08\u8BF4\u660E\u6807\u9898\u672C\u6765\u5C31\u662F\u7B14\u8BB0\u6B63\u6587\u7684\u4E00\u90E8\u5206\uFF09\u3002",
  defaultEnabled: true,
  apply: (input, ctx) => {
    const title = ctx.documentTitle.trim();
    if (!title)
      return input;
    const heading = `# ${title}`;
    const xmlTitle = /^<title>([\s\S]*?)<\/title>(?:\r?\n)?(?:\r?\n)?/.exec(input);
    const sameTitle = (value) => sanitizeVaultSegment(decodeXmlText(value).trim()) === sanitizeVaultSegment(title);
    if (xmlTitle && sameTitle(xmlTitle[1]))
      return input.slice(xmlTitle[0].length);
    const lines = input.split("\n");
    const firstHeading = /^#\s+(.*?)\s*$/.exec((lines[0] ?? "").trim());
    if (!firstHeading || !sameTitle(firstHeading[1]))
      return input;
    if ((ctx.localContent.split("\n")[0] ?? "").trim() === heading)
      return input;
    const rest = lines.slice(1);
    if (rest.length > 0 && rest[0].trim() === "")
      rest.shift();
    return rest.join("\n");
  }
};
var restoreImageRef = {
  id: "restore-image-ref",
  description: "\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u4FA7\u7684\u56FE\u7247\u8FD8\u539F\u6210\u6807\u51C6 Markdown \u56FE\u7247\u5F15\u7528\u3002\u7B49\u56FE\u7247\u4E0A\u4F20\u94FE\u8DEF\uFF08medias/upload_all + reference_map\uFF09\u505A\u597D\u540E\u518D\u542F\u7528\uFF0C\u73B0\u5728\u6253\u5F00\u4E5F\u662F\u7A7A\u64CD\u4F5C\u3002",
  defaultEnabled: false,
  apply: (input) => input
};
var bookmarkToLink = {
  id: "bookmark-to-link",
  description: "\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u7684 bookmark \u7F51\u9875\u4E66\u7B7E\u5757\u8F6C\u6210\u6807\u51C6 Markdown \u94FE\u63A5 [\u6807\u9898](\u7F51\u5740)\u2014\u2014\u76F4\u63A5\u5199\u56DE\u672C\u5730\u4F1A\u6B8B\u7559 <bookmark \u2026> \u6807\u7B7E\uFF0CObsidian \u91CC\u663E\u793A\u6210\u4E00\u6BB5\u574F\u4EE3\u7801\u3002\u6CA1\u6709\u6807\u9898\u65F6\u7528\u7F51\u5740\u672C\u8EAB\uFF1B\u6CA1\u6709 href \u7684\u4E66\u7B7E\u4FDD\u6301\u539F\u6837\u3002",
  defaultEnabled: true,
  apply: (input) => mapOutsideFences(
    input,
    (line) => line.replace(/<bookmark\b([^>]*?)(?:\/>|><\/bookmark\s*>)/gi, (raw, attrs) => {
      const href = decodeXmlText(/(?:\bhref\s*=\s*)["']([^"']*)["']/i.exec(attrs)?.[1] ?? "").trim();
      if (!href)
        return raw;
      const name = decodeXmlText(/(?:\bname\s*=\s*)["']([^"']*)["']/i.exec(attrs)?.[1] ?? "").trim();
      return `[${name || href}](${href})`;
    })
  )
};
function escapeXmlAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&#34;");
}
function isLocalImageTarget(target) {
  const value = target.trim();
  if (!value)
    return false;
  if (HAS_SCHEME.test(value))
    return false;
  return true;
}
function rewriteLocalImageLine(line, ctx) {
  const resolve = ctx.resolveImage;
  const uploads = ctx.imageUploads;
  if (!resolve || !uploads)
    return line;
  const replaceWith = (raw, target, caption) => {
    if (!isLocalImageTarget(target))
      return raw;
    const linkpath = target.trim().replace(/^<|>$/g, "");
    const resolved = resolve(linkpath, ctx.relPath);
    if (!resolved) {
      ctx.warnings?.push(`\u56FE\u7247 ${linkpath} \u5728 vault \u91CC\u627E\u4E0D\u5230\uFF0C\u5DF2\u539F\u6837\u4FDD\u7559`);
      return raw;
    }
    const marker = newImageMarker();
    uploads.push({
      raw,
      marker,
      vaultPath: resolved.path,
      fileName: linkpath.split("/").filter(Boolean).pop() ?? "image",
      size: resolved.size
    });
    const captionAttr = caption.trim() ? ` caption="${escapeXmlAttr(caption.trim())}"` : "";
    return `<img path="${marker}"${captionAttr}/>`;
  };
  let out = line.replace(WIKI_IMAGE, (raw, linkpath) => replaceWith(raw, linkpath, "")).replace(MARKDOWN_IMAGE, (raw, alt, target) => replaceWith(raw, target, alt));
  return out;
}
var imageUpload = {
  id: "image-upload",
  description: "\u4E0A\u884C\uFF1A\u628A vault \u5185\u7684\u672C\u5730\u56FE\u7247\uFF08![[x.png]] \u6216 ![alt](attachments/x.png)\uFF09\u6362\u6210\u5B98\u65B9\u7684\u5360\u4F4D\u6807\u8BB0\uFF0C\u5EFA/\u66F4\u65B0\u6587\u6863\u540E\u4E0A\u4F20\u7D20\u6750\u5E76\u7ED1\u5B9A\u6210\u771F\u6B63\u7684\u56FE\u7247\u5757\u3002\u9700\u8981 docs:document.media:upload \u6743\u9650\uFF1Bhttp(s) \u5916\u94FE\u4E0E vault \u91CC\u627E\u4E0D\u5230\u7684\u6587\u4EF6\u4FDD\u6301\u539F\u6837\uFF08\u4F1A\u5728\u62A5\u544A\u91CC\u5217\u51FA\uFF09\u3002",
  defaultEnabled: true,
  apply: (input, ctx) => mapOutsideFences(input, (line) => rewriteLocalImageLine(line, ctx))
};
function extractMediaToken(rawUrl) {
  let url = rawUrl.trim();
  try {
    url = decodeURIComponent(url);
  } catch {
  }
  const patterns = [
    /\/file\/([A-Za-z0-9_-]+)/,
    /\/medias\/([A-Za-z0-9_-]+)\/(?:download|preview_download)/,
    /[?&]file_token=([A-Za-z0-9_-]+)/,
    /\/medias\/([A-Za-z0-9_-]+)(?:[?#/]|$)/
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(url);
    if (match?.[1])
      return match[1];
  }
  return void 0;
}
function collectRemoteImages(content) {
  const refs = [];
  const lines = content.split("\n");
  let fenced = false;
  for (const line of lines) {
    if (FENCE.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced)
      continue;
    MARKDOWN_IMAGE.lastIndex = 0;
    let match = MARKDOWN_IMAGE.exec(line);
    while (match) {
      const url = match[2];
      refs.push({ raw: match[0], url, token: extractMediaToken(url), alt: match[1], index: refs.length });
      match = MARKDOWN_IMAGE.exec(line);
    }
    XML_IMAGE.lastIndex = 0;
    let xml = XML_IMAGE.exec(line);
    while (xml) {
      const tag = xml[0];
      const url = /(?:href|src|url)="([^"]*)"/.exec(tag)?.[1] ?? "";
      const token = /token="([^"]*)"/.exec(tag)?.[1] ?? (url ? extractMediaToken(url) : void 0);
      if (url || token) {
        const alt = /(?:caption|alt)="([^"]*)"/.exec(tag)?.[1] ?? "";
        refs.push({ raw: tag, url, token: token || void 0, alt, index: refs.length });
      }
      xml = XML_IMAGE.exec(line);
    }
  }
  return refs;
}
function normalizeRemoteImageUrls(content) {
  let out = content;
  for (const ref of collectRemoteImages(content)) {
    if (!ref.token)
      continue;
    out = out.split(ref.raw).join(ref.raw.replace(ref.url, `media:${ref.token}`));
  }
  return out;
}
var FIGURE_BLOCK = /<figure\b[^>]*>\s*<source\b[^>]*\/>\s*<\/figure>/gi;
function collectRemoteFileAttachments(content) {
  const refs = [];
  const lines = content.split("\n");
  let fenced = false;
  const scan = (chunk) => {
    FIGURE_BLOCK.lastIndex = 0;
    let match = FIGURE_BLOCK.exec(chunk);
    while (match) {
      const raw = match[0];
      const attrs = raw;
      const name = decodeXmlText(/(?:\bname\s*=\s*)"([^"]*)"/i.exec(attrs)?.[1] ?? "").trim();
      const token = /(?:\btoken\s*=\s*)"([^"]*)"/i.exec(attrs)?.[1] ?? "";
      const mime = /(?:\bmime\s*=\s*)"([^"]*)"/i.exec(attrs)?.[1] ?? "";
      if (token)
        refs.push({ raw, name: name || token, token, mime });
      match = FIGURE_BLOCK.exec(chunk);
    }
  };
  let buffer = "";
  for (const line of lines) {
    if (FENCE.test(line)) {
      fenced = !fenced;
      scan(buffer);
      buffer = "";
      continue;
    }
    if (fenced)
      continue;
    buffer += `${line}
`;
  }
  scan(buffer);
  return refs;
}
function normalizeImagesForCompare(content) {
  const slot = (token) => `{{img:${token.slice(-8)}}}`;
  const withImages = content.replace(MARKDOWN_IMAGE, (raw, _alt, url) => {
    const token = extractMediaToken(url);
    return token ? slot(token) : raw;
  }).replace(WIKI_IMAGE, (raw, linkpath) => {
    const match = /(?:^|\/)image-([A-Za-z0-9_-]+)\.[A-Za-z0-9]+$/i.exec(linkpath.trim());
    return match ? slot(match[1]) : raw;
  });
  return withImages.replace(WHITEBOARD_BLOCK, (_raw, token) => `{{wb:${token.slice(-8)}}}`).replace(FIGURE_BLOCK, (raw) => {
    const name = /(?:\bname\s*=\s*)"([^"]*)"/i.exec(raw)?.[1];
    return name ? `{{file:${decodeXmlText(name).trim()}}}` : raw;
  }).replace(/\[([^\]\n]+)\]\(\s*<?(?:attachments\/)?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (raw, label, target) => {
    if (/^https?:\/\//i.test(target))
      return raw;
    if (!/^(attachments\/)?[^/]+$/.test(target))
      return raw;
    return `{{file:${decodeXmlText(label).trim()}}}`;
  }).replace(/\[\[([^\]|]+?)(?:\|[^\]]*)?\]\]/g, (raw, linkpath) => {
    const base = linkpath.trim().split("/").pop() ?? linkpath.trim();
    const wbMatch = /^whiteboard-([A-Za-z0-9_-]+)\.svg$/i.exec(base);
    if (wbMatch)
      return `{{wb:${wbMatch[1]}}}`;
    return /\.[A-Za-z0-9]+$/.test(base) ? `{{file:${base}}}` : raw;
  });
}
var unescapeImageMarkup = {
  id: "unescape-image-markup",
  description: "\u4E0B\u884C\uFF1A\u98DE\u4E66\u628A\u5B83\u89E3\u6790\u4E0D\u4E86\u7684\u56FE\u7247\u5F15\u7528\u8F6C\u4E49\u6210 !\\[\\](\u8DEF\u5F84) \u8FD9\u6837\u7684\u5F62\u6001\uFF0C\u76F4\u63A5\u5199\u56DE\u672C\u5730\u4F1A\u53D8\u6210\u6E32\u67D3\u4E0D\u51FA\u6765\u7684\u574F\u5F15\u7528\u3002\u8FD9\u6761\u89C4\u5219\u628A\u56FE\u7247\u5F15\u7528\u91CC\u7684\u8F6C\u4E49\u65B9\u62EC\u53F7\u8FD8\u539F\uFF08\u53EA\u5904\u7406\u56FE\u7247\u8BED\u6CD5\uFF0C\u4E0D\u52A8\u666E\u901A\u94FE\u63A5\u4E0E\u6B63\u6587\uFF09\u3002",
  defaultEnabled: true,
  apply: (input) => input.replace(/!\\\[\\\[([^\]]*?)\\\]\\\]/g, "![[$1]]").replace(/!\\\[\\\]\(/g, "![](")
};
var feishuCalloutConvert = {
  id: "feishu-callout-convert",
  description: '\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u9AD8\u4EAE\u5757 <callout emoji="\u2026">\u2026</callout> \u8F6C\u6210 Obsidian \u6807\u51C6 callout\uFF08> [!info] emoji\uFF0C\u6B63\u6587\u9010\u884C\u52A0\u5F15\u7528\u524D\u7F00\uFF09\u3002\u5173\u95ED\u65F6\u9AD8\u4EAE\u5757\u4EE5\u539F\u59CB\u6807\u7B7E\u4FDD\u7559\u3002\u5355\u7BC7\u4E91\u6587\u6863\u91CC\u5E38\u89C1\u3002',
  defaultEnabled: true,
  apply: (input) => input.replace(/<callout\b([^>]*)>([\s\S]*?)<\/callout>/g, (_match, attrs, inner) => {
    const emoji = /emoji="([^"]*)"/.exec(attrs)?.[1]?.trim() ?? "\u{1F4A1}";
    const lines = inner.replace(/^\n+/, "").replace(/\s+$/, "").split("\n");
    if (lines.length === 1 && lines[0]?.trim() === "")
      return "";
    const quoted = lines.map((line) => `> ${line.trimEnd()}`).join("\n");
    return `> [!info] ${emoji}
${quoted}`;
  })
};
var feishuCiteConvert = {
  id: "feishu-cite-convert",
  description: '\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u6587\u6863\u5F15\u7528\u5757 <cite doc-id="\u2026">\u2026</cite> \u8F6C\u6210\u6307\u5411\u539F\u6587\u7684\u5F15\u7528\u884C\uFF08https://feishu.cn/docx/<id>\uFF09\u3002\u5173\u95ED\u65F6\u5F15\u7528\u5757\u4EE5\u539F\u59CB\u6807\u7B7E\u4FDD\u7559\u3002\u5355\u7BC7\u4E91\u6587\u6863\u91CC\u5E38\u89C1\u3002',
  defaultEnabled: true,
  apply: (input) => {
    const paired = input.replace(
      /<cite\b[^>]*doc-id="([^"]*)"[^>]*>([\s\S]*?)<\/cite>/g,
      (_match, docId, inner) => {
        const label = inner.trim();
        return `> [!quote] \u98DE\u4E66\u5F15\u7528\u6587\u6863\uFF1A${label ? `${label} \xB7 ` : ""}[\u6253\u5F00\u539F\u6587](https://feishu.cn/docx/${docId})`;
      }
    );
    return paired.replace(
      /<cite\b[^>]*doc-id="([^"]*)"[^>]*\/?>/g,
      (_match, docId) => `> [!quote] \u98DE\u4E66\u5F15\u7528\u6587\u6863\uFF1A[\u6253\u5F00\u539F\u6587](https://feishu.cn/docx/${docId})`
    );
  }
};
var imageDownload = {
  id: "image-download",
  description: "\u4E0B\u884C\uFF1A\u628A\u53D6\u56DE\u5185\u5BB9\u91CC\u7684\u98DE\u4E66\u56FE\u7247\u4E0B\u8F7D\u5230\u672C\u5730\u9644\u4EF6\u76EE\u5F55\uFF0C\u5E76\u628A\u5F15\u7528\u6539\u5199\u6210 ![[\u9644\u4EF6\u76EE\u5F55/\u6587\u4EF6\u540D]]\u3002\u9700\u8981 docs:document.media:download \u6743\u9650\uFF1B\u4E0B\u8F7D\u5931\u8D25\u65F6\u4FDD\u7559\u539F\u59CB\u5F15\u7528\u5E76\u5728\u62A5\u544A\u91CC\u8BF4\u660E\uFF0C\u4E0D\u4F1A\u8BA9\u6574\u6B21\u62C9\u53D6\u5931\u8D25\u3002",
  defaultEnabled: true,
  apply: (input, ctx) => {
    const downloads = ctx.imageDownloads;
    if (!downloads || downloads.size === 0)
      return input;
    let out = input;
    for (const [raw, localPath] of downloads) {
      if (!localPath)
        continue;
      const target = ctx.attachmentLinkStyle === "path" ? localPath : localPath.split("/").pop() ?? localPath;
      out = out.split(raw).join(`![[${target}]]`);
    }
    return out;
  }
};
var feishuFileAttachment = {
  id: "feishu-file-attachment",
  description: '\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u7684\u6587\u4EF6\u9644\u4EF6\u5757 <figure><source name="\u2026" token="\u2026"/></figure> \u4E0B\u8F7D\u5230\u672C\u5730\u9644\u4EF6\u76EE\u5F55\uFF0C\u5E76\u6539\u5199\u6210\u53EF\u70B9\u51FB\u7684\u94FE\u63A5 [\u6587\u4EF6\u540D](\u9644\u4EF6\u8DEF\u5F84)\u3002\u9700\u8981 docs:document.media:download \u6743\u9650\uFF1B\u4E0B\u8F7D\u5931\u8D25\u65F6\u4FDD\u7559\u539F\u59CB\u5757\u5E76\u5728\u62A5\u544A\u91CC\u8BF4\u660E\uFF0C\u4E0D\u4F1A\u8BA9\u6574\u6B21\u62C9\u53D6\u5931\u8D25\u3002',
  defaultEnabled: true,
  apply: (input, ctx) => {
    const downloads = ctx.fileDownloads;
    if (!downloads || downloads.size === 0)
      return input;
    let out = input;
    for (const [raw, localPath] of downloads) {
      if (!localPath)
        continue;
      const label = /(?:\bname\s*=\s*)"([^"]*)"/i.exec(raw)?.[1] ?? localPath.split("/").pop() ?? localPath;
      out = out.split(raw).join(`[${decodeXmlText(label)}](${encodeURI(localPath)})`);
    }
    return out;
  }
};
var WHITEBOARD_BLOCK = /<whiteboard\b[^>]*token="([^"]*)"[^>]*>(?:[\s\S]*?<\/whiteboard>)?/gi;
function collectRemoteWhiteboards(content) {
  const refs = [];
  const seen = /* @__PURE__ */ new Set();
  const scan = (chunk) => {
    WHITEBOARD_BLOCK.lastIndex = 0;
    let match = WHITEBOARD_BLOCK.exec(chunk);
    while (match) {
      const raw = match[0];
      const token = match[1];
      if (token && !seen.has(token)) {
        seen.add(token);
        refs.push({ raw, token });
      }
      match = WHITEBOARD_BLOCK.exec(chunk);
    }
  };
  let fenced = false;
  let buffer = "";
  for (const line of content.split("\n")) {
    if (FENCE.test(line)) {
      fenced = !fenced;
      scan(buffer);
      buffer = "";
      continue;
    }
    if (fenced)
      continue;
    buffer += `${line}
`;
  }
  scan(buffer);
  return refs;
}
var feishuWhiteboardRender = {
  id: "feishu-whiteboard-render",
  description: '\u4E0B\u884C\uFF1A\u628A\u98DE\u4E66\u753B\u677F\u5757 <whiteboard token="\u2026">\uFF08\u5E38\u4E3A\u6D41\u7A0B\u56FE\uFF09\u6E32\u67D3\u6210\u672C\u5730 SVG \u5E76\u5D4C\u5165\u7B14\u8BB0\u3002\u9700\u8981 board:whiteboard:node:read \u6388\u6743\uFF1B\u672A\u6388\u6743\u6216\u753B\u677F\u65E0\u6CD5\u6E32\u67D3\u65F6\uFF0C\u9000\u5316\u4E3A\u53EF\u89C1\u7684\u5360\u4F4D\u63D0\u793A\u884C\uFF08\u4E0D\u4F1A\u9690\u5F62\uFF09\u3002',
  defaultEnabled: true,
  apply: (input, ctx) => {
    const downloads = ctx.whiteboardDownloads;
    return input.replace(WHITEBOARD_BLOCK, (raw) => {
      const localPath = downloads?.get(raw);
      if (localPath)
        return `![[${localPath.split("/").pop() ?? localPath}]]`;
      return "> [!info] \u{1F4D0} \u6B64\u5904\u6709\u98DE\u4E66\u753B\u677F\uFF08\u6D41\u7A0B\u56FE\uFF09\uFF0C\u6682\u672A\u5BFC\u51FA\uFF1A\u8BF7\u5230\u98DE\u4E66\u539F\u6587\u67E5\u770B";
    });
  }
};
var BUILT_IN_RULES = {
  toFeishu: [
    sourceDiagnostics,
    imageRefNormalize,
    tabIndentToSpaces,
    mathEscapeHash,
    mathTrimInlineSpaces,
    inlineFormulaToBlock,
    blockFormulaOwnParagraph,
    listExitAfterHardbreak,
    nativeMath,
    footnoteDowngrade,
    imageUpload
  ],
  toObsidian: [feishuCalloutConvert, feishuCiteConvert, unescapeImageMarkup, dropTitleHeading, bookmarkToLink, restoreNativeMath, mathEscapeHash, mathTrimInlineSpaces, imageDownload, feishuFileAttachment, feishuWhiteboardRender, restoreImageRef]
};
function entryOf(rule) {
  return { id: rule.id, enabled: rule.defaultEnabled, description: rule.description };
}
function defaultRulesFile() {
  return {
    version: RULES_VERSION,
    toFeishu: BUILT_IN_RULES.toFeishu.map(entryOf),
    toObsidian: BUILT_IN_RULES.toObsidian.map(entryOf)
  };
}
function mergeDirection(direction, raw, warnings) {
  const builtIns = BUILT_IN_RULES[direction];
  const byId = new Map(builtIns.map((rule) => [rule.id, rule]));
  const merged = [];
  const seen = /* @__PURE__ */ new Set();
  if (Array.isArray(raw)) {
    for (const item3 of raw) {
      const id = typeof item3?.id === "string" ? item3.id : "";
      if (!id)
        continue;
      const builtIn = byId.get(id);
      if (!builtIn) {
        warnings.push(`\u89C4\u5219\u6587\u4EF6\u91CC ${direction} \u7684 "${id}" \u4E0D\u662F\u5185\u7F6E\u89C4\u5219\uFF0C\u5DF2\u5FFD\u7565`);
        continue;
      }
      if (seen.has(id))
        continue;
      seen.add(id);
      const enabled = typeof item3.enabled === "boolean" ? item3.enabled : builtIn.defaultEnabled;
      merged.push({ id, enabled, description: builtIn.description });
    }
  }
  for (const rule of builtIns) {
    if (seen.has(rule.id))
      continue;
    warnings.push(`\u89C4\u5219\u6587\u4EF6\u91CC ${direction} \u7F3A\u5C11 "${rule.id}"\uFF0C\u5DF2\u6309\u9ED8\u8BA4\u503C\uFF08${rule.defaultEnabled ? "\u5F00" : "\u5173"}\uFF09\u8865\u4E0A`);
    merged.push(entryOf(rule));
  }
  return merged;
}
function mergeRulesFile(raw, warnings = []) {
  const source = raw ?? {};
  return {
    version: typeof source.version === "number" ? source.version : RULES_VERSION,
    toFeishu: mergeDirection("toFeishu", source.toFeishu, warnings),
    toObsidian: mergeDirection("toObsidian", source.toObsidian, warnings)
  };
}
function parseRulesFile(text, warnings = []) {
  return mergeRulesFile(JSON.parse(text), warnings);
}
async function writeRulesFile(adapter, rules) {
  const path = (0, import_obsidian4.normalizePath)(RULES_PATH);
  const dir = path.slice(0, path.lastIndexOf("/"));
  if (dir)
    await ensureFolder(adapter, dir);
  await adapter.write(path, `${JSON.stringify(rules, null, 2)}
`);
}
async function loadRules(adapter, logger) {
  const path = (0, import_obsidian4.normalizePath)(RULES_PATH);
  if (!await adapter.exists(path)) {
    const rules = defaultRulesFile();
    try {
      await writeRulesFile(adapter, rules);
      logger?.info(`\u5DF2\u5199\u5165\u9ED8\u8BA4\u8F6C\u6362\u89C4\u5219\uFF1A${RULES_PATH}`);
    } catch (error) {
      logger?.warn(`\u5199\u5165\u9ED8\u8BA4\u8F6C\u6362\u89C4\u5219\u5931\u8D25\uFF08\u7EE7\u7EED\u7528\u5185\u7F6E\u9ED8\u8BA4\u503C\uFF09\uFF1A${String(error)}`);
    }
    return rules;
  }
  try {
    const warnings = [];
    const rules = parseRulesFile(await adapter.read(path), warnings);
    for (const warning of warnings)
      logger?.warn(`\u8F6C\u6362\u89C4\u5219\uFF1A${warning}`);
    if (warnings.some((warning) => warning.includes("\u7F3A\u5C11"))) {
      try {
        await writeRulesFile(adapter, rules);
        logger?.info(`\u8F6C\u6362\u89C4\u5219\u6587\u4EF6\u5DF2\u8865\u5145\u65B0\u589E\u7684\u5185\u7F6E\u89C4\u5219\uFF1A${RULES_PATH}`);
      } catch (error) {
        logger?.warn(`\u56DE\u5199\u8F6C\u6362\u89C4\u5219\u6587\u4EF6\u5931\u8D25\uFF08\u672C\u8F6E\u89C4\u5219\u5DF2\u751F\u6548\uFF09\uFF1A${String(error)}`);
      }
    }
    return rules;
  } catch (error) {
    logger?.warn(`\u8F6C\u6362\u89C4\u5219\u6587\u4EF6\u65E0\u6CD5\u89E3\u6790\uFF0C\u672C\u6B21\u4F7F\u7528\u5185\u7F6E\u9ED8\u8BA4\u503C\uFF08\u6587\u4EF6\u672A\u6539\u52A8\uFF09\uFF1A${String(error)}`);
    return defaultRulesFile();
  }
}
function applyRules(direction, input, ctx, rules) {
  const enabled = new Set(rules[direction].filter((entry) => entry.enabled).map((entry) => entry.id));
  let output = input;
  for (const rule of BUILT_IN_RULES[direction]) {
    if (!enabled.has(rule.id))
      continue;
    output = rule.apply(output, ctx);
  }
  return output;
}
var COSMETIC_PUBLISH_RULE_IDS = [
  "math-escape-hash",
  "math-trim-inline-spaces",
  "inline-formula-to-block",
  "block-formula-own-paragraph",
  "list-exit-after-hardbreak",
  "native-math"
];
function sameAfterCosmeticRules(a, b, ctx, rules) {
  const enabled = new Set(rules.toFeishu.filter((entry) => entry.enabled).map((entry) => entry.id));
  const normalize = (text) => {
    let output = text;
    for (const rule of BUILT_IN_RULES.toFeishu) {
      if (!COSMETIC_PUBLISH_RULE_IDS.includes(rule.id) || !enabled.has(rule.id))
        continue;
      output = rule.apply(output, ctx);
    }
    return output;
  };
  return normalize(a) === normalize(b);
}
function ruleEnabled(rules, direction, id) {
  return rules[direction].some((entry) => entry.id === id && entry.enabled);
}
function normalizeObsidianMath(input, rules) {
  let out = input;
  for (const rule of [restoreNativeMath, mathEscapeHash, mathTrimInlineSpaces]) {
    if (ruleEnabled(rules, "toObsidian", rule.id))
      out = rule.apply(out, { relPath: "", documentTitle: "", localContent: input });
  }
  return out;
}
function publishRulesFingerprint(rules) {
  const enabled = new Set(rules.toFeishu.filter((entry) => entry.enabled).map((entry) => entry.id));
  return JSON.stringify([PUBLISH_RULES_REVISION, BUILT_IN_RULES.toFeishu.filter((rule) => rule.id !== "source-format-diagnostics" && enabled.has(rule.id)).map((rule) => rule.id)]);
}
function pullRulesFingerprint(rules) {
  const enabled = new Set(rules.toObsidian.filter((entry) => entry.enabled).map((entry) => entry.id));
  return JSON.stringify([1, BUILT_IN_RULES.toObsidian.filter((rule) => enabled.has(rule.id)).map((rule) => rule.id)]);
}

// src/settings-tab.ts
init_profileStore();
var SpacePickerModal = class extends import_obsidian5.FuzzySuggestModal {
  constructor(app, spaces, onChoose) {
    super(app);
    this.spaces = spaces;
    this.onChoose = onChoose;
    this.setPlaceholder("\u9009\u62E9\u8981\u540C\u6B65\u7684\u77E5\u8BC6\u7A7A\u95F4");
  }
  getItems() {
    return this.spaces;
  }
  getItemText(space) {
    return `${space.name} \xB7 ${space.space_id}`;
  }
  onChooseItem(space) {
    this.onChoose(space);
  }
};
var FeishuWikiSyncSettingTab = class extends import_obsidian5.PluginSettingTab {
  constructor(app, host) {
    super(app, host);
    this.host = host;
  }
  display() {
    const { containerEl } = this;
    const settings = this.host.settings;
    containerEl.empty();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u5C06\u5F53\u524D\u4ED3\u5E93\u7684 Markdown \u7B14\u8BB0\u4E0E\u98DE\u4E66\u77E5\u8BC6\u5E93\u540C\u6B65\u3002\u6587\u6863\u6A21\u5F0F\u4FBF\u4E8E\u5728\u98DE\u4E66\u9605\u8BFB\u4E0E\u7F16\u8F91\uFF1B\u6587\u4EF6\u955C\u50CF\u6A21\u5F0F\u4FDD\u7559\u539F\u59CB Markdown\u3002\u70B9\u72B6\u6001\u680F\u53EF\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F\u3002"
    });
    const authUsable = this.isAuthUsable(settings);
    if (!authUsable) {
      const banner = containerEl.createDiv({ cls: "feishu-auth-warning" });
      banner.createEl("span", {
        text: "\u98DE\u4E66\u6388\u6743\u672A\u5B8C\u6210\u6216\u5DF2\u5931\u6548\uFF1A\u540C\u6B65\u4E0E\u66F4\u65B0\u68C0\u67E5\u90FD\u4E0D\u53EF\u7528\u3002\u70B9\u53F3\u4FA7\u6309\u94AE\u91CD\u65B0\u6388\u6743\uFF0C\u6216\u5728\u4E0B\u65B9\u62BD\u5C49\u91CC\u914D\u7F6E\u5E94\u7528\u4E0E\u6388\u6743\u3002"
      });
      const fix = banner.createEl("button", { text: "\u91CD\u65B0\u6388\u6743", cls: "mod-cta" });
      fix.onclick = () => {
        void this.host.startAuthorization().then(() => this.display()).catch((error) => new import_obsidian5.Notice(`\u6388\u6743\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, 8e3));
      };
    }
    this.renderTargetAndProfile(containerEl, settings);
    this.renderTarget(containerEl, settings);
    this.drawer(containerEl, "\u540C\u6B65\u6A21\u5F0F\u4E0E\u884C\u4E3A", false, (body) => {
      this.renderSyncMode(body, settings);
      this.renderBehaviour(body, settings);
    });
    this.drawer(containerEl, "\u98DE\u4E66\u5E94\u7528\u4E0E\u6388\u6743", !authUsable, (body) => this.renderAuth(body, settings));
    this.drawer(containerEl, "\u8F6C\u6362\u89C4\u5219\uFF08\u6587\u6863\u6A21\u5F0F\uFF09", false, (body) => this.renderRules(body));
    this.drawer(containerEl, "\u72B6\u6001\u4E0E\u8BCA\u65AD", false, (body) => this.renderState(body, settings));
  }
  /** 二开：授权是否可用（应用凭证 + 用户刷新令牌）。决定警示条与授权抽屉的展开状态。 */
  isAuthUsable(settings) {
    if (!settings.appId || !settings.appSecret)
      return false;
    if (settings.authMode !== "user")
      return true;
    const tokens = settings.userTokens;
    if (!tokens?.refreshToken)
      return false;
    return tokens.refreshExpiresAt > Date.now();
  }
  /** 二开：可折叠分区（抽屉）。标题行点击展开/收起；内容始终渲染，靠样式隐藏。 */
  drawer(container, title, open, render) {
    const wrap = container.createDiv({ cls: `feishu-drawer${open ? " is-open" : ""}` });
    const header = wrap.createDiv({ cls: "feishu-drawer-header" });
    header.createEl("span", { text: title, cls: "feishu-drawer-title" });
    const arrow = header.createEl("span", { text: open ? "\u25BE" : "\u25B8", cls: "feishu-drawer-arrow" });
    header.onclick = () => {
      const willOpen = !wrap.hasClass("is-open");
      wrap.toggleClass("is-open", willOpen);
      arrow.setText(willOpen ? "\u25BE" : "\u25B8");
    };
    render(wrap.createDiv({ cls: "feishu-drawer-body" }));
  }
  /** 二开：目标切换、档位与冲突策略。 */
  renderTargetAndProfile(containerEl, settings) {
    const profiles = settings.profiles ?? [];
    const active = profiles.find((item3) => item3.id === settings.activeProfileId);
    const direction = settings.syncDirection ?? "both";
    new import_obsidian5.Setting(containerEl).setName("\u77E5\u8BC6\u5E93").setHeading();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u4E00\u4E2A\u77E5\u8BC6\u5E93\u6761\u76EE = \u4E00\u4E2A\u98DE\u4E66\u77E5\u8BC6\u5E93\uFF08\u7A7A\u95F4/\u6839\u8282\u70B9\uFF09+ \u4E00\u4E2A\u672C\u5730\u76EE\u5F55 + \u4E00\u79CD\u540C\u6B65\u65B9\u5F0F\u3002\u8981\u8DDF\u8BFB\u6216\u7BA1\u7406\u65B0\u7684\u77E5\u8BC6\u5E93\uFF0C\u6DFB\u52A0\u4E00\u4E2A\u5373\u53EF\uFF0C\u4E0D\u7528\u6765\u56DE\u6539\u914D\u7F6E\u3002"
    });
    const switchSetting = new import_obsidian5.Setting(containerEl).setName("\u5F53\u524D\u77E5\u8BC6\u5E93");
    if (profiles.length > 1) {
      switchSetting.addDropdown((dropdown) => {
        for (const profile of profiles) {
          dropdown.addOption(profile.id, `${profile.name}\uFF08${directionLabel(profile.direction)}\uFF09`);
        }
        dropdown.setValue(settings.activeProfileId ?? profiles[0]?.id ?? "");
        dropdown.onChange(async (value) => {
          if (value === settings.activeProfileId)
            return;
          await this.activateById(value);
        });
      });
    }
    switchSetting.addButton(
      (button) => button.setButtonText("\u7BA1\u7406\u77E5\u8BC6\u5E93\u2026").onClick(() => this.host.openWikiPanel())
    );
    switchSetting.addButton((button) => button.setButtonText("\u2795 \u6DFB\u52A0\u77E5\u8BC6\u5E93").setCta().onClick(() => this.host.openAddWikiWizard()));
    new import_obsidian5.Setting(containerEl).setName("\u540C\u6B65\u65B9\u5F0F\uFF08\u65B9\u5411\uFF09").setDesc(
      "\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09\uFF1A\u53EA\u628A\u8FDC\u7AEF\u5185\u5BB9\u62C9\u5230\u672C\u5730\uFF0C\u51B2\u7A81\u9ED8\u8BA4\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u672C\u5730\u65E7\u7248\u81EA\u52A8\u53E6\u5B58\u526F\u672C\uFF09\uFF0C\u9002\u5408\u5B66\u4E60\u522B\u4EBA\u7684\u77E5\u8BC6\u5E93\uFF1B\u53CC\u5411\u534F\u4F5C\uFF1A\u4E24\u8FB9\u4E92\u76F8\u540C\u6B65\uFF0C\u51B2\u7A81\u4FDD\u7559\u53CC\u65B9\uFF1B\u4EC5\u63A8\u9001\uFF1A\u5B9A\u671F\u628A\u672C\u5730\u5185\u5BB9\u53D1\u5E03\u5230\u8FDC\u7AEF\u3002\u72B6\u6001\u680F\u4E0E\u4FA7\u680F\u6309\u94AE\u6309\u540C\u6B65\u65B9\u5F0F\u6267\u884C\u3002"
    ).addDropdown(
      (dropdown) => dropdown.addOption("pull", "\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09").addOption("both", "\u53CC\u5411\u534F\u4F5C").addOption("push", "\u4EC5\u63A8\u9001").setValue(direction).onChange(async (value) => {
        settings.syncDirection = value === "pull" ? "pull" : value === "push" ? "push" : "both";
        if (active && settings.syncDirection === "pull") {
          active.conflictPolicy = "remote-wins";
          settings.conflictPolicy = "remote-wins";
          settings.restoreLocalDeleted = active.target.restoreLocalDeleted = true;
          settings.propagateLocalDelete = active.target.propagateLocalDelete = false;
          settings.propagateRemoteDelete = active.target.propagateRemoteDelete = false;
        }
        if (active)
          active.direction = settings.syncDirection;
        await this.host.saveSettings();
        this.host.updateStatusBar();
        this.display();
      })
    );
    if (direction === "pull") {
      new import_obsidian5.Setting(containerEl).setName("\u53EA\u8BFB\u6863\u51B2\u7A81\u7B56\u7565").setDesc(
        "\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF1A\u672C\u5730\u662F\u8FDC\u7AEF\u7684\u53EA\u8BFB\u955C\u50CF\uFF0C\u51B2\u7A81\u65F6\u4EE5\u8FDC\u7AEF\u4E3A\u51C6\uFF0C\u672C\u5730\u6539\u52A8\u81EA\u52A8\u53E6\u5B58\u5230 .obsidian/feishu-sync/conflicts/\u3002\u4FDD\u7559\u53CC\u65B9\uFF1A\u6CBF\u7528\u4E0A\u6E38\u884C\u4E3A\uFF0C\u751F\u6210\u51B2\u7A81\u526F\u672C\u7B49\u5F85\u4EBA\u5DE5\u5904\u7406\u3002"
      ).addDropdown(
        (dropdown) => dropdown.addOption("remote-wins", "\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u63A8\u8350\uFF09").addOption("keep-both", "\u4FDD\u7559\u53CC\u65B9").setValue(settings.conflictPolicy ?? "remote-wins").onChange(async (value) => {
          const policy = value === "keep-both" ? "keep-both" : "remote-wins";
          settings.conflictPolicy = policy;
          if (active)
            active.conflictPolicy = policy;
          await this.host.saveSettings();
        })
      );
    }
    if (active) {
      new import_obsidian5.Setting(containerEl).setName("\u77E5\u8BC6\u5E93\u540D\u79F0").setDesc("\u4EC5\u7528\u4E8E\u5728\u77E5\u8BC6\u5E93\u5217\u8868\u91CC\u8FA8\u8BA4").addText(
        (text) => text.setValue(active.name).onChange(async (value) => {
          active.name = value.trim() || active.name;
          await this.host.saveSettings();
        })
      );
    }
  }
  async activateById(profileId) {
    const { activateProfile: activateProfile2 } = (init_profileStore(), __toCommonJS(profileStore_exports));
    if (activateProfile2(this.host.settings, profileId)) {
      await this.host.saveSettings();
      this.host.updateStatusBar();
      this.host.refreshAutoSync();
      this.display();
    }
  }
  renderSyncMode(containerEl, settings) {
    new import_obsidian5.Setting(containerEl).setName("\u540C\u6B65\u6A21\u5F0F").setHeading();
    new import_obsidian5.Setting(containerEl).setName("\u7B14\u8BB0\u540C\u6B65\u5F62\u6001").setDesc(
      "\u6587\u4EF6\u955C\u50CF\u4FDD\u7559\u539F\u59CB Markdown\uFF1B\u6587\u6863\u6A21\u5F0F\u751F\u6210\u53EF\u7F16\u8F91\u7684\u98DE\u4E66\u65B0\u7248\u6587\u6863\uFF0C\u652F\u6301\u56FE\u7247\u3001\u5217\u8868\u3001\u4EE3\u7801\u3001\u8868\u683C\u548C\u516C\u5F0F\u3002\u6587\u6863\u6A21\u5F0F\u4F1A\u8F6C\u6362\u6392\u7248\uFF0C\u4E0D\u80FD\u4FDD\u8BC1\u6E90\u7801\u9010\u5B57\u4E0D\u53D8\uFF1B\u5207\u6362\u6A21\u5F0F\u4F1A\u91CD\u65B0\u5BF9\u63A5\uFF0C\u540C\u540D\u4F46\u5185\u5BB9\u4E0D\u540C\u5219\u4FDD\u7559\u53CC\u65B9\u5E76\u62A5\u544A\u51B2\u7A81\u3002"
    ).addDropdown(
      (dropdown) => dropdown.addOption("md", "\u6587\u4EF6\u955C\u50CF\uFF08\u539F\u751F Markdown\uFF09").addOption("doc", "\u6587\u6863\u6A21\u5F0F\uFF08\u98DE\u4E66\u65B0\u7248\u6587\u6863\uFF09").setValue(settings.syncMode).onChange(async (value) => {
        const next = value === "doc" ? "doc" : "md";
        if (next === settings.syncMode)
          return;
        settings.syncMode = next;
        await this.host.saveSettings();
        this.host.refreshAutoSync();
        new import_obsidian5.Notice(
          next === "doc" ? "\u5DF2\u5207\u5230\u6587\u6863\u6A21\u5F0F\uFF1A\u4E0B\u4E00\u6B21\u540C\u6B65\u6309\u300C\u9996\u6B21\u5BF9\u63A5\u300D\u5224\u5B9A\uFF0C\u4E0D\u4F1A\u76F4\u63A5\u8986\u76D6\u672C\u5730" : "\u5DF2\u5207\u5230\u6587\u4EF6\u955C\u50CF\u6A21\u5F0F\uFF1A\u4E0B\u4E00\u6B21\u540C\u6B65\u6309\u300C\u9996\u6B21\u5BF9\u63A5\u300D\u5224\u5B9A\uFF0C\u4E0D\u4F1A\u76F4\u63A5\u8986\u76D6\u672C\u5730"
        );
        this.display();
      })
    );
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: `\u5F53\u524D\uFF1A${settings.syncMode === "doc" ? "\u6587\u6863\u6A21\u5F0F\uFF08\u98DE\u4E66\u65B0\u7248\u6587\u6863 docx\uFF09" : "\u6587\u4EF6\u955C\u50CF\uFF08\u539F\u751F Markdown \u6587\u4EF6\uFF09"} \xB7 \u6587\u6863\u6A21\u5F0F\u7684\u8F6C\u6362\u89C4\u5219\u5728 ${RULES_PATH}`
    });
  }
  renderRules(containerEl) {
    new import_obsidian5.Setting(containerEl).setName("\u8F6C\u6362\u89C4\u5219\uFF08\u6587\u6863\u6A21\u5F0F\uFF09").setHeading();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: `\u89C4\u5219\u6587\u4EF6\uFF1A${RULES_PATH}\uFF0C\u6BCF\u6761\u89C4\u5219\u90FD\u6709 enabled \u5F00\u5173\u4E0E description \u8BF4\u660E\u3002\u4E0A\u884C\u89C4\u5219\u5728\u53D1\u7ED9\u98DE\u4E66\u4E4B\u524D\u4F5C\u7528\u4E8E\u672C\u5730 Markdown\uFF0C\u4E0B\u884C\u89C4\u5219\u5728\u5199\u56DE\u672C\u5730\u4E4B\u524D\u4F5C\u7528\u4E8E\u53D6\u56DE\u7684 Markdown\u3002\u6587\u4EF6\u4E0D\u5B58\u5728\u65F6\u4F1A\u81EA\u52A8\u5199\u5165\u4E00\u4EFD\u5B8C\u6574\u9ED8\u8BA4\u89C4\u5219\uFF1B\u52A0\u8F7D\u65F6\u4E0E\u5185\u7F6E\u9ED8\u8BA4\u6309 id \u5408\u5E76\uFF0C\u6539\u8FC7\u7684\u4EE5\u6587\u4EF6\u4E3A\u51C6\u3002\u4E0A\u884C\u89C4\u5219\u66F4\u65B0\u540E\uFF0C\u65E7\u6587\u6863\u4F1A\u8FDB\u5165\u5237\u65B0\u8BA1\u5212\uFF1B\u98DE\u4E66\u6709\u65B0\u6539\u52A8\u65F6\u4F18\u5148\u5904\u7406\u6539\u52A8\u3002\u539F\u7A3F\u683C\u5F0F\u63D0\u793A\u9ED8\u8BA4\u5173\u95ED\uFF0C\u53EF\u901A\u8FC7 source-format-diagnostics \u5F00\u542F\u3002`
    });
    new import_obsidian5.Setting(containerEl).setName("\u6253\u5F00\u89C4\u5219\u6587\u4EF6").setDesc("\u7528\u7CFB\u7EDF\u9ED8\u8BA4\u7A0B\u5E8F\u6253\u5F00 rules.json\uFF0C\u6539\u5B8C\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u540C\u6B65\u751F\u6548").addButton(
      (button) => button.setButtonText("\u6253\u5F00").onClick(async () => {
        const adapter = this.host.app.vault.adapter;
        const path = (0, import_obsidian5.normalizePath)(RULES_PATH);
        try {
          if (!await adapter.exists(path))
            await writeRulesFile(adapter, defaultRulesFile());
          if (adapter instanceof import_obsidian5.FileSystemAdapter) {
            const { shell } = require("electron");
            const error = await shell.openPath(adapter.getFullPath(path));
            if (error)
              throw new Error(error);
          } else {
            new import_obsidian5.Notice(`\u8BF7\u5728\u6587\u4EF6\u7CFB\u7EDF\u91CC\u6253\u5F00 ${path}`);
          }
        } catch (error) {
          new import_obsidian5.Notice(`\u6253\u5F00\u89C4\u5219\u6587\u4EF6\u5931\u8D25\uFF1A${String(error)}\u3002\u6587\u4EF6\u4F4D\u7F6E\uFF1A${path}`, 8e3);
        }
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u91CD\u5EFA\u4E3A\u9ED8\u8BA4\u89C4\u5219").setDesc("\u7528\u5185\u7F6E\u9ED8\u8BA4\u89C4\u5219\u8986\u76D6 rules.json\uFF08\u4F1A\u4E22\u6389\u4F60\u5728\u6587\u4EF6\u91CC\u7684\u6539\u52A8\uFF09\uFF0C\u5E76\u505A\u4E00\u6B21\u89E3\u6790\u68C0\u67E5").addButton(
      (button) => button.setButtonText("\u91CD\u5EFA").onClick(async () => {
        try {
          const adapter = this.host.app.vault.adapter;
          await writeRulesFile(adapter, defaultRulesFile());
          const rules = await loadRules(adapter, this.host.logger);
          const enabled = (list) => list.filter((entry) => entry.enabled).length;
          new import_obsidian5.Notice(
            `\u5DF2\u91CD\u5EFA ${RULES_PATH}\uFF1A\u4E0A\u884C ${enabled(rules.toFeishu)} \u6761\u3001\u4E0B\u884C ${enabled(rules.toObsidian)} \u6761\u89C4\u5219\u5F00\u542F`,
            8e3
          );
          this.display();
        } catch (error) {
          new import_obsidian5.Notice(`\u91CD\u5EFA\u89C4\u5219\u6587\u4EF6\u5931\u8D25\uFF1A${String(error)}`, 8e3);
        }
      })
    );
  }
  renderAuth(containerEl, settings) {
    new import_obsidian5.Setting(containerEl).setName("\u98DE\u4E66\u5E94\u7528\u4E0E\u6388\u6743").setHeading();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u9700\u8981\u4E00\u4E2A\u98DE\u4E66\u4F01\u4E1A\u81EA\u5EFA\u5E94\u7528\u3002\u9ED8\u8BA4\u6388\u6743\u8303\u56F4\uFF1Adrive:drive\u3001wiki:wiki\u3001wiki:node:read\u3001wiki:node:retrieve\u3001docx:document\u3001docs:document.media:download\u3001docs:document.media:upload\uFF1B\u8BE6\u89C1 README \u7684\u914D\u7F6E\u6B65\u9AA4\u3002\u7528\u300C\u7528\u6237\u6388\u6743\u300D\u65F6\u8FD8\u8981\u5728\u5F00\u653E\u5E73\u53F0\u767B\u8BB0\u4E0B\u65B9\u91CD\u5B9A\u5411\u5730\u5740\uFF0C\u5E76\u5305\u542B offline_access \u4EE5\u81EA\u52A8\u7EED\u671F\u3002"
    });
    new import_obsidian5.Setting(containerEl).setName("\u8EAB\u4EFD\u6A21\u5F0F").setDesc("\u7528\u6237\u6388\u6743\uFF1A\u4EE5\u4F60\u672C\u4EBA\u7684\u8EAB\u4EFD\u8BBF\u95EE\u4E2A\u4EBA\u77E5\u8BC6\u5E93\uFF08\u63A8\u8350\uFF09\u3002\u5E94\u7528\u8EAB\u4EFD\uFF1A\u9700\u8981\u628A\u5E94\u7528\u6DFB\u52A0\u4E3A\u77E5\u8BC6\u5E93\u6210\u5458\u3002").addDropdown(
      (dropdown) => dropdown.addOption("user", "\u7528\u6237\u6388\u6743\uFF08user_access_token\uFF09").addOption("tenant", "\u5E94\u7528\u8EAB\u4EFD\uFF08tenant_access_token\uFF09").setValue(settings.authMode).onChange(async (value) => {
        settings.authMode = value;
        await this.host.saveSettings();
        this.display();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("App ID").setDesc("\u98DE\u4E66\u5F00\u653E\u5E73\u53F0 \u2192 \u51ED\u8BC1\u4E0E\u57FA\u7840\u4FE1\u606F").addText(
      (text) => text.setValue(settings.appId).onChange(async (value) => {
        if (settings.appId !== value.trim())
          settings.userTokens = void 0;
        settings.appId = value.trim();
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("App Secret").setDesc("\u4FDD\u5B58\u5728\u63D2\u4EF6\u7684 data.json \u91CC\uFF0C\u8BF7\u52FF\u628A\u8BE5\u6587\u4EF6\u540C\u6B65\u5230\u516C\u5F00\u4ED3\u5E93").addText((text) => {
      text.inputEl.type = "password";
      text.setValue(settings.appSecret).onChange(async (value) => {
        if (settings.appSecret !== value.trim())
          settings.userTokens = void 0;
        settings.appSecret = value.trim();
        await this.host.saveSettings();
      });
    });
    if (settings.authMode === "user") {
      new import_obsidian5.Setting(containerEl).setName("\u91CD\u5B9A\u5411\u5730\u5740").setDesc("\u9700\u8981\u4E0E\u5F00\u653E\u5E73\u53F0\u91CC\u767B\u8BB0\u7684\u56DE\u8C03\u5730\u5740\u5B8C\u5168\u4E00\u81F4").addText(
        (text) => text.setValue(settings.redirectUri).onChange(async (value) => {
          settings.redirectUri = value.trim();
          await this.host.saveSettings();
        })
      );
      new import_obsidian5.Setting(containerEl).setName("\u6388\u6743\u8303\u56F4").setDesc("\u7A7A\u683C\u5206\u9694\uFF0C\u5FC5\u987B\u90FD\u662F\u5E94\u7528\u5DF2\u5F00\u901A\u7684\u6743\u9650\uFF1B\u77E5\u8BC6\u5E93\u516C\u5F00\u94FE\u63A5\u9700\u8981 wiki:node:read \u4E0E wiki:node:retrieve\uFF1Boffline_access \u7528\u4E8E\u81EA\u52A8\u7EED\u671F").addText(
        (text) => text.setValue(settings.oauthScope).onChange(async (value) => {
          settings.oauthScope = value.trim();
          await this.host.saveSettings();
        })
      );
      const tokens = settings.userTokens;
      new import_obsidian5.Setting(containerEl).setName("\u6388\u6743\u72B6\u6001").setDesc(
        tokens?.refreshToken ? `\u5DF2\u6388\u6743\uFF0Crefresh token \u6709\u6548\u81F3 ${new Date(tokens.refreshExpiresAt).toLocaleString()}` : "\u5C1A\u672A\u6388\u6743"
      ).addButton(
        (button) => button.setButtonText(tokens?.refreshToken ? "\u91CD\u65B0\u6388\u6743" : "\u6388\u6743\u98DE\u4E66\u8D26\u53F7").setCta().onClick(async () => {
          try {
            await this.host.startAuthorization();
            this.display();
          } catch (error) {
            new import_obsidian5.Notice(`\u6388\u6743\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
          }
        })
      ).addButton(
        (button) => button.setButtonText("\u624B\u52A8\u7C98\u8D34\u6388\u6743\u7801").onClick(async () => {
          try {
            await this.host.startManualAuthorization();
            this.display();
          } catch (error) {
            new import_obsidian5.Notice(`\u6388\u6743\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
          }
        })
      ).addButton(
        (button) => button.setButtonText("\u64A4\u9500\u6388\u6743").onClick(async () => {
          await this.host.revokeAuthorization();
          this.display();
        })
      );
    }
    new import_obsidian5.Setting(containerEl).setName("\u8FDE\u63A5\u6D4B\u8BD5").setDesc("\u62C9\u53D6\u5F53\u524D\u8EAB\u4EFD\u53EF\u89C1\u7684\u77E5\u8BC6\u7A7A\u95F4\u5217\u8868").addButton(
      (button) => button.setButtonText("\u6D4B\u8BD5").onClick(async () => {
        try {
          const spaces = await this.host.engine.listSpaces();
          new import_obsidian5.Notice(spaces.length > 0 ? `\u8FDE\u63A5\u6210\u529F\uFF0C\u53EF\u89C1\u77E5\u8BC6\u7A7A\u95F4 ${spaces.length} \u4E2A` : "\u8FDE\u63A5\u6210\u529F\uFF0C\u4F46\u6CA1\u6709\u53EF\u89C1\u7684\u77E5\u8BC6\u7A7A\u95F4");
        } catch (error) {
          new import_obsidian5.Notice(`\u8FDE\u63A5\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, 8e3);
        }
      })
    );
  }
  renderTarget(containerEl, settings) {
    new import_obsidian5.Setting(containerEl).setName("\u77E5\u8BC6\u5E93\u4F4D\u7F6E").setHeading();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u672C\u5730 vault \u6839\u76EE\u5F55 \u2194 \u77E5\u8BC6\u7A7A\u95F4\u3002\u53EA\u6709 .md \u6587\u4EF6\u53C2\u4E0E\u540C\u6B65\uFF1B\u540C\u6B65\u4F1A\u5728\u77E5\u8BC6\u5E93\u91CC\u6309\u672C\u5730\u76EE\u5F55\u5C42\u7EA7\u521B\u5EFA\u9875\u9762\u3002"
    });
    new import_obsidian5.Setting(containerEl).setName("\u77E5\u8BC6\u7A7A\u95F4 space_id").setDesc("\u63A8\u8350\u7528\u300C\u62C9\u53D6\u5217\u8868\u300D\u9009\u62E9\u3002\u82E5\u5DF2\u586B\u5199\u53EF\u8BBF\u95EE\u7684 /wiki/ \u6839\u8282\u70B9\u94FE\u63A5\uFF0C\u8FD0\u884C\u540C\u6B65\u65F6\u4F1A\u81EA\u52A8\u89E3\u6790\u5E76\u5207\u6362\u5230\u8BE5\u8282\u70B9\u6240\u5C5E\u7684\u77E5\u8BC6\u7A7A\u95F4").addText(
      (text) => text.setValue(settings.spaceId).onChange(async (value) => {
        settings.spaceId = value.trim();
        await this.host.saveSettings();
      })
    ).addButton(
      (button) => button.setButtonText("\u62C9\u53D6\u5217\u8868").onClick(async () => {
        try {
          const spaces = await this.host.engine.listSpaces();
          if (spaces.length === 0) {
            new import_obsidian5.Notice("\u5F53\u524D\u8EAB\u4EFD\u770B\u4E0D\u5230\u4EFB\u4F55\u77E5\u8BC6\u7A7A\u95F4");
            return;
          }
          new SpacePickerModal(this.app, spaces, async (space) => {
            settings.spaceId = space.space_id;
            await this.host.saveSettings();
            new import_obsidian5.Notice(`\u5DF2\u9009\u62E9\u77E5\u8BC6\u7A7A\u95F4\uFF1A${space.name}`);
            this.display();
          }).open();
        } catch (error) {
          new import_obsidian5.Notice(`\u62C9\u53D6\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, 8e3);
        }
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u540C\u6B65\u6839\u8282\u70B9\uFF08\u53EF\u7559\u7A7A\uFF09").setDesc(
      "\u7559\u7A7A = \u4EE5\u77E5\u8BC6\u7A7A\u95F4\u9876\u5C42\u4E3A\u540C\u6B65\u6839\uFF1Avault \u7684\u4E00\u7EA7\u76EE\u5F55\u4F1A\u53D8\u6210\u77E5\u8BC6\u5E93\u91CC\u7684\u4E00\u7EA7\u9875\u9762\uFF08vault \u6839\u76EE\u5F55\u4E0B\u7684\u6563\u88C5\u7B14\u8BB0\u4F1A\u653E\u8FDB\u4E0B\u65B9\u90A3\u4E2A\u9876\u5C42\u9875\u9762\u91CC\uFF09\u3002\u586B\u8282\u70B9\u94FE\u63A5\u6216 node_token \u5219\u6240\u6709\u5185\u5BB9\u90FD\u6302\u5230\u8BE5\u8282\u70B9\u4E0B\u9762\uFF0C\u98DE\u4E66\u4FA7\u4E0D\u4F1A\u591A\u51FA\u4E00\u4E2A\u6839\u9875\u9762\uFF1B\u6587\u6863\u6A21\u5F0F\u53EF\u7528\u4E0B\u65B9\u5F00\u5173\u628A\u6839\u9875\u9762\u6B63\u6587\u62C9\u53D6\u5230\u672C\u5730\u3002\u6CE8\u610F\uFF1A\u7559\u7A7A\u65F6\uFF0C\u77E5\u8BC6\u5E93\u9876\u5C42\u5DF2\u6709\u7684 .md \u6587\u4EF6\u4F1A\u88AB\u62C9\u53D6\u5230\u4F60\u7684 vault \u6839\u76EE\u5F55\u3002"
    ).addText(
      (text) => text.setValue(settings.rootNodeToken).onChange(async (value) => {
        settings.rootNodeToken = value.trim();
        await this.host.saveSettings();
        this.display();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u672C\u5730\u540C\u6B65\u76EE\u5F55\uFF08\u53EF\u7559\u7A7A\uFF09").setDesc("\u76F8\u5BF9 vault \u6839\u76EE\u5F55\u586B\u5199\uFF0C\u4F8B\u5982 \u98DE\u4E66\u540C\u6B65 \u6216 \u6587\u6863/\u98DE\u4E66\uFF1B\u7559\u7A7A\u65F6\u76F4\u63A5\u653E\u5728 vault \u6839\u76EE\u5F55\u3002\u5207\u6362\u6B64\u76EE\u5F55\u540E\u4F1A\u6309\u65B0\u76EE\u5F55\u91CD\u65B0\u5BF9\u63A5\uFF0C\u4E0D\u4F1A\u79FB\u52A8\u65E7\u6587\u4EF6\u3002\u4E0D\u80FD\u4E0E\u5176\u4ED6\u77E5\u8BC6\u5E93\u7684\u76EE\u5F55\u91CD\u53E0\u3002").addText(
      (text) => text.setValue(settings.localFolder).onChange(async (value) => {
        const next = normalizeLocalFolder(value);
        const conflictName = findFolderConflict(settings, next, settings.activeProfileId);
        if (conflictName) {
          new import_obsidian5.Notice(`\u672C\u5730\u76EE\u5F55\u4E0E\u77E5\u8BC6\u5E93\u300C${conflictName}\u300D\u91CD\u53E0\uFF0C\u4E24\u4E2A\u77E5\u8BC6\u5E93\u4F1A\u4E92\u76F8\u8986\u76D6\u3002\u672A\u4FDD\u5B58\uFF0C\u8BF7\u6362\u4E00\u4E2A\u76EE\u5F55\u3002`, 8e3);
          text.setValue(settings.localFolder);
          return;
        }
        settings.localFolder = next;
        await this.host.saveSettings();
      })
    );
    if (settings.rootNodeToken.trim() && settings.syncMode === "doc") {
      new import_obsidian5.Setting(containerEl).setName("\u62C9\u53D6\u6839\u9875\u9762\u6B63\u6587").setDesc("\u5F00\u542F\u540E\uFF0C\u586B\u5199\u7684 /wiki/... \u6839\u9875\u9762\u672C\u8EAB\u4E5F\u4F1A\u62C9\u53D6\u4E3A\u540C\u540D Markdown \u7B14\u8BB0\uFF1B\u5173\u95ED\u65F6\u53EA\u62C9\u53D6\u6839\u9875\u9762\u4E0B\u9762\u7684\u5B50\u6587\u6863\u3002").addToggle(
        (toggle) => toggle.setValue(settings.includeRootPage).onChange(async (value) => {
          settings.includeRootPage = value;
          await this.host.saveSettings();
          this.display();
        })
      );
    }
    if (!settings.rootNodeToken.trim()) {
      new import_obsidian5.Setting(containerEl).setName("\u6839\u76EE\u5F55\u9875\u9762\u6807\u9898").setDesc("\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7B14\u8BB0\u7684\u90A3\u4E2A\u77E5\u8BC6\u5E93\u4E00\u7EA7\u9875\u9762\u7684\u540D\u79F0\uFF0C\u7559\u7A7A\u5219\u7528 vault \u7684\u540D\u5B57\uFF08\u5F53\u524D\uFF1A" + this.app.vault.getName() + "\uFF09").addText(
        (text) => text.setValue(settings.rootPageTitle).onChange(async (value) => {
          settings.rootPageTitle = value.trim();
          await this.host.saveSettings();
        })
      );
    }
  }
  renderBehaviour(containerEl, settings) {
    new import_obsidian5.Setting(containerEl).setName("\u540C\u6B65\u884C\u4E3A").setHeading();
    new import_obsidian5.Setting(containerEl).setName("\u9644\u4EF6\u76EE\u5F55").setDesc("\u6587\u6863\u6A21\u5F0F\u4E0B\u884C\u65F6\uFF0C\u4ECE\u98DE\u4E66\u4E0B\u8F7D\u7684\u56FE\u7247\u653E\u5230\u8FD9\u4E2A\u76EE\u5F55\uFF08\u76F8\u5BF9 vault \u6839\uFF0C\u586B attachments \u8FD9\u7C7B\u76F8\u5BF9\u8DEF\u5F84\uFF1B\u76EE\u5F55\u4E0D\u5B58\u5728\u4F1A\u81EA\u52A8\u521B\u5EFA\uFF09\u3002").addText(
      (text) => text.setValue(settings.attachmentFolder).onChange(async (value) => {
        settings.attachmentFolder = value.trim() || "attachments";
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u9644\u4EF6\u94FE\u63A5\u5199\u6CD5").setDesc("\u4ECE\u98DE\u4E66\u4E0B\u8F7D\u56FE\u7247\u540E\uFF0C\u7B14\u8BB0\u91CC\u5F15\u7528\u5199\u6210\u54EA\u79CD\u5F62\u5F0F\u3002\u6700\u77ED\u8DEF\u5F84 = \u53EA\u5199\u6587\u4EF6\u540D\uFF08\u5982 ![[image-xxx.png]]\uFF0C\u4E0E Obsidian\u300C\u6700\u77ED\u8DEF\u5F84\u300D\u94FE\u63A5\u683C\u5F0F\u4E00\u81F4\uFF09\uFF1B\u5E26\u76EE\u5F55 = \u5199 ![[\u9644\u4EF6\u76EE\u5F55/\u6587\u4EF6\u540D]]\u3002").addDropdown(
      (dropdown) => dropdown.addOption("shortest", "\u53EA\u5199\u6587\u4EF6\u540D\uFF08\u6700\u77ED\u8DEF\u5F84\uFF09").addOption("path", "\u5E26\u9644\u4EF6\u76EE\u5F55\u524D\u7F00").setValue(settings.attachmentLinkStyle).onChange(async (value) => {
        settings.attachmentLinkStyle = value;
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u76EE\u5F55\u5C42\u7EA7").setDesc("\u955C\u50CF\u76EE\u5F55\uFF1A\u4E3A\u6BCF\u4E2A\u672C\u5730\u6587\u4EF6\u5939\u5EFA\u4E00\u4E2A\u77E5\u8BC6\u5E93\u8282\u70B9\uFF08\u4F1A\u591A\u51FA\u4E00\u4E9B\u7A7A\u6587\u6863\u9875\uFF09\u3002\u6241\u5E73\uFF1A\u6240\u6709\u7B14\u8BB0\u6302\u5728\u6839\u8282\u70B9\u4E0B\uFF0C\u6587\u4EF6\u540D\u7528\u5206\u9694\u7B26\u7F16\u7801\u8DEF\u5F84\u3002").addDropdown(
      (dropdown) => dropdown.addOption("nodes", "\u955C\u50CF\u76EE\u5F55\uFF08\u63A8\u8350\uFF09").addOption("flat", "\u6241\u5E73\u5316").setValue(settings.folderMode).onChange(async (value) => {
        settings.folderMode = value;
        await this.host.saveSettings();
        this.display();
      })
    );
    if (settings.folderMode === "flat") {
      new import_obsidian5.Setting(containerEl).setName("\u6241\u5E73\u5206\u9694\u7B26").setDesc("\u7528\u8BE5\u5B57\u7B26\u4E32\u66FF\u6362\u8DEF\u5F84\u91CC\u7684 /").addText(
        (text) => text.setValue(settings.flatSeparator).onChange(async (value) => {
          settings.flatSeparator = value || "__";
          await this.host.saveSettings();
        })
      );
    }
    new import_obsidian5.Setting(containerEl).setName("\u6392\u9664\u89C4\u5219").setDesc("\u6BCF\u884C\u4E00\u6761 glob\uFF0C\u652F\u6301 * \u4E0E **\u3002.obsidian/ \u4E0E .trash/ \u59CB\u7EC8\u6392\u9664\uFF0C\u51B2\u7A81\u526F\u672C\u76EE\u5F55\u4E5F\u59CB\u7EC8\u6392\u9664\u3002").addTextArea((area) => {
      area.setValue(settings.excludePatterns).onChange(async (value) => {
        settings.excludePatterns = value;
        await this.host.saveSettings();
      });
      area.inputEl.rows = 4;
    });
    new import_obsidian5.Setting(containerEl).setName("\u8FDC\u7AEF\u5DF2\u5220\u9664\u65F6\u81EA\u52A8\u91CD\u5EFA").setDesc("\u5173\u95ED\u65F6\uFF08\u63A8\u8350\uFF09\u53EA\u4F1A\u63D0\u793A\uFF0C\u4E0D\u4F1A\u628A\u672C\u5730\u6709\u4FEE\u6539\u7684\u7B14\u8BB0\u91CD\u65B0\u4F20\u4E0A\u53BB").addToggle(
      (toggle) => toggle.setValue(settings.recreateRemoteIfDeleted).onChange(async (value) => {
        settings.recreateRemoteIfDeleted = value;
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u672C\u5730\u7F3A\u5931\u65F6\u4ECE\u8FDC\u7AEF\u6062\u590D").setDesc("\u5F00\u542F\u540E\uFF0C\u672C\u5730\u6587\u4EF6\u88AB\u5220\u9664\u800C\u8FDC\u7AEF\u4ECD\u5B58\u5728\u65F6\uFF0C\u4F1A\u751F\u6210\u201C\u62C9\u53D6\u65B0\u5EFA\u201D\u4EE5\u6062\u590D\u8FDC\u7AEF\u6700\u65B0\u5185\u5BB9\uFF0C\u53EF\u7528\u201C\u4EC5\u62C9\u53D6\u201D\u6062\u590D\u3002\u5F00\u542F\u4F1A\u5173\u95ED\u201C\u672C\u5730\u5220\u9664\u540E\u540C\u65F6\u5220\u9664\u8FDC\u7AEF\u201D\u3002").addToggle(
      (toggle) => toggle.setValue(settings.restoreLocalDeleted).onChange(async (value) => {
        settings.restoreLocalDeleted = value;
        if (value)
          settings.propagateLocalDelete = false;
        await this.host.saveSettings();
        this.display();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u6587\u6863\u6A21\u5F0F\uFF1A\u6BCF\u8F6E\u53D6\u56DE\u5168\u6587\u6821\u9A8C").setDesc(
      "\u5173\u95ED\uFF08\u9ED8\u8BA4\uFF09\uFF1A\u5148\u7528\u98DE\u4E66\u8FD4\u56DE\u7684\u300C\u6700\u540E\u4FEE\u6539\u65F6\u95F4\u300D\uFF08\u79D2\u7EA7\uFF09\u5224\u65AD\u8FDC\u7AEF\u6709\u6CA1\u6709\u53D8\uFF0C\u6CA1\u53D8\u5C31\u4E0D\u53D6\u56DE\u5168\u6587\uFF0C\u4E00\u8F6E\u53EA\u591A\u4E00\u6B21\u6279\u91CF\u5143\u6570\u636E\u8BF7\u6C42\u3002\u4EE3\u4EF7\u662F\u7406\u8BBA\u4E0A\u5B58\u5728\u6781\u7AEF\u60C5\u51B5\u2014\u2014\u540C\u4E00\u79D2\u5185\u7684\u8FDC\u7AEF\u6539\u52A8\u53EF\u80FD\u88AB\u6F0F\u5224\u5230\u4E0B\u4E00\u6B21\u65F6\u95F4\u6233\u53D8\u5316\u3002\u6253\u5F00\uFF1A\u5FFD\u7565\u65F6\u95F4\u6233\uFF0C\u6BCF\u8F6E\u5BF9\u6BCF\u7BC7\u5DF2\u8BB0\u5F55\u6587\u6863\u90FD\u53D6\u56DE\u5168\u6587\u9010\u7BC7\u6821\u9A8C\uFF0C\u6700\u7A33\uFF0C\u4F46\u8BF7\u6C42\u6570\u4E0E\u6D41\u91CF\u660E\u663E\u66F4\u9AD8\u3002"
    ).addToggle(
      (toggle) => toggle.setValue(settings.docVerifyRemoteByContent).onChange(async (value) => {
        settings.docVerifyRemoteByContent = value;
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u5220\u9664\u4F20\u64AD\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09").setHeading();
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u4E24\u4E2A\u5F00\u5173\u90FD\u5173\u7740\u65F6\uFF0C\u4EFB\u4F55\u4E00\u8FB9\u5220\u9664\u90FD\u53EA\u5728\u540C\u6B65\u7ED3\u679C\u91CC\u63D0\u793A\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u5220\u53E6\u4E00\u8FB9\u3002\u6253\u5F00\u540E\u5220\u9664\u4F1A\u51FA\u73B0\u5728\u8BA1\u5212\u9884\u89C8\u7684\u72EC\u7ACB\u5206\u7EC4\u91CC\uFF0C\u9700\u8981\u4F60\u5728\u9884\u89C8\u6846\u91CC\u786E\u8BA4\u624D\u4F1A\u6267\u884C\u3002"
    });
    new import_obsidian5.Setting(containerEl).setName("\u672C\u5730\u5220\u9664\u540E\u540C\u65F6\u5220\u9664\u8FDC\u7AEF").setDesc(
      "\u672C\u5730\u5220\u6389\u7684\u7B14\u8BB0\uFF0C\u540C\u6B65\u65F6\u628A\u8FDC\u7AEF\u5BF9\u5E94\u7684\u6587\u4EF6/\u6587\u6863\u4E00\u8D77\u5220\u6389\uFF08\u8D70\u4E91\u7A7A\u95F4\u63A5\u53E3\uFF0C\u5220\u9664\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u4EE5\u6062\u590D\uFF09\u3002\u5F00\u542F\u4F1A\u5173\u95ED\u201C\u672C\u5730\u7F3A\u5931\u65F6\u4ECE\u8FDC\u7AEF\u6062\u590D\u201D\u3002\u8FDC\u7AEF\u81EA\u4E0A\u6B21\u540C\u6B65\u540E\u88AB\u6539\u8FC7\u3001\u6216\u8BE5\u8DEF\u5F84\u547D\u4E2D\u6392\u9664\u89C4\u5219\u65F6\uFF0C\u90FD\u4E0D\u4F1A\u5220\uFF0C\u4ECD\u7136\u6309\u51B2\u7A81/\u5FFD\u7565\u5904\u7406\u3002\u5220\u9664\u59CB\u7EC8\u9700\u8981\u624B\u52A8\u540C\u6B65\u786E\u8BA4\uFF1B\u5B9A\u65F6\u540C\u6B65\u53EA\u63D0\u793A\u5F85\u5220\u9664\u9879\u3002"
    ).addToggle(
      (toggle) => toggle.setValue(settings.propagateLocalDelete).onChange(async (value) => {
        settings.propagateLocalDelete = value;
        if (value)
          settings.restoreLocalDeleted = false;
        await this.host.saveSettings();
        this.display();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u8FDC\u7AEF\u5220\u9664\u540E\u540C\u65F6\u5220\u9664\u672C\u5730").setDesc(
      "\u8FDC\u7AEF\u5220\u6389\u7684\u6587\u4EF6/\u6587\u6863\uFF0C\u540C\u6B65\u65F6\u628A\u672C\u5730\u7B14\u8BB0\u79FB\u8FDB vault \u7684 .trash\uFF08\u4E0D\u662F\u6C38\u4E45\u5220\u9664\uFF09\uFF0C\u5E76\u6E05\u6389\u6620\u5C04\u5173\u7CFB\u3002\u672C\u5730\u81EA\u4E0A\u6B21\u540C\u6B65\u540E\u88AB\u6539\u8FC7\u65F6\u4E0D\u4F1A\u5220\uFF0C\u53EA\u4F1A\u63D0\u793A\u3002\u6CE8\u610F\uFF1A\u8FD9\u6761\u4F1A\u771F\u7684\u52A8\u4F60\u672C\u5730\u7684\u6587\u4EF6\uFF0C\u540C\u6837\u4F1A\u5728\u8BA1\u5212\u9884\u89C8\u91CC\u5355\u72EC\u5217\u51FA\u7B49\u4F60\u786E\u8BA4\u3002"
    ).addToggle(
      (toggle) => toggle.setValue(settings.propagateRemoteDelete).onChange(async (value) => {
        settings.propagateRemoteDelete = value;
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u540C\u6B65\u524D\u9884\u89C8\u8BA1\u5212").setDesc("\u6BCF\u6B21\u540C\u6B65\u5148\u5F39\u51FA\u8BA1\u5212\u786E\u8BA4\u6846").addToggle(
      (toggle) => toggle.setValue(settings.showPlanBeforeSync).onChange(async (value) => {
        settings.showPlanBeforeSync = value;
        await this.host.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u5B9A\u65F6\u68C0\u67E5\u66F4\u65B0\uFF08\u53EF\u9009\uFF0C\u9ED8\u8BA4\u5173\u95ED\uFF09").setDesc("\u5355\u4F4D\u5206\u949F\uFF0C0 \u8868\u793A\u5173\u95ED\u3002\u5230\u70B9\u53EA\u505A\u53EA\u8BFB\u63A2\u6D4B\uFF08\u76F8\u5F53\u4E8E git fetch\uFF09\uFF1A\u5728\u72B6\u6001\u680F\u6807\u8BB0\u54EA\u4E9B\u77E5\u8BC6\u5E93\u6709\u66F4\u65B0\uFF0C\u7EDD\u4E0D\u81EA\u52A8\u62C9\u53D6\u3002\u63A2\u6D4B\u8981\u904D\u5386\u5404\u77E5\u8BC6\u5E93\u7684\u76EE\u5F55\u6811\uFF0C\u77E5\u8BC6\u5E93\u591A\u65F6\u5EFA\u8BAE\u4FDD\u6301\u5173\u95ED\uFF0C\u7528\u77E5\u8BC6\u5E93\u9762\u677F\u91CC\u7684\u300C\u68C0\u67E5\u5168\u90E8\u66F4\u65B0\u300D\u6309\u94AE\u624B\u52A8\u68C0\u67E5\u3002").addText(
      (text) => text.setValue(String(settings.autoSyncMinutes)).onChange(async (value) => {
        const parsed = Number.parseInt(value, 10);
        settings.autoSyncMinutes = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        await this.host.saveSettings();
        this.host.refreshAutoSync();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u8C03\u8BD5\u65E5\u5FD7").setDesc(`\u5199\u5165 .obsidian/feishu-sync/sync.log`).addToggle(
      (toggle) => toggle.setValue(settings.debugLog).onChange(async (value) => {
        settings.debugLog = value;
        await this.host.saveSettings();
      })
    );
  }
  renderState(containerEl, settings) {
    new import_obsidian5.Setting(containerEl).setName("\u72B6\u6001").setHeading();
    const records = Object.keys(settings.syncMode === "doc" ? settings.state.docRecords : settings.state.records).length;
    const folders = Object.keys(settings.state.folders).length;
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: `\u4E0A\u6B21\u540C\u6B65\uFF1A${settings.state.lastSyncAt ? new Date(settings.state.lastSyncAt).toLocaleString() : "\u4ECE\u672A\u540C\u6B65"} \xB7 \u5DF2\u6620\u5C04\u7B14\u8BB0 ${records} \u7BC7 \xB7 \u5DF2\u5EFA\u76EE\u5F55\u8282\u70B9 ${folders} \u4E2A`
    });
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: `\u51B2\u7A81\u526F\u672C\u76EE\u5F55\uFF1A${CONFLICT_DIR}/\uFF08\u672C\u5730\u4E0E\u8FDC\u7AEF\u90FD\u4E0D\u6539\u52A8\uFF0C\u526F\u672C\u4EC5\u4F5C\u53C2\u8003\uFF09`
    });
    new import_obsidian5.Setting(containerEl).setName("\u6E05\u7A7A\u540C\u6B65\u72B6\u6001").setDesc("\u6E05\u6389\u4E24\u79CD\u6A21\u5F0F\u7684\u6620\u5C04\u3001\u56FE\u7247\u7F13\u5B58\u4E0E\u540C\u6B65\u65F6\u95F4\uFF0C\u4FDD\u7559\u8D26\u53F7\u3001\u89C4\u5219\u548C\u7B14\u8BB0\u3002\u4E0B\u6B21\u6309\u9996\u6B21\u5BF9\u63A5\u5224\u5B9A\uFF1B\u540C\u540D\u4F46\u5185\u5BB9\u4E0D\u540C\u4F1A\u62A5\u544A\u51B2\u7A81\u3002").addButton(
      (button) => button.setWarning().setButtonText("\u6E05\u7A7A").onClick(async () => {
        if (this.host.isSyncBusy()) {
          new import_obsidian5.Notice("\u540C\u6B65\u6B63\u5728\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7B49\u5B83\u7ED3\u675F\u540E\u518D\u6E05\u7A7A\u72B6\u6001");
          return;
        }
        settings.state = emptyState();
        await this.host.saveSettings();
        new import_obsidian5.Notice("\u540C\u6B65\u72B6\u6001\u5DF2\u6E05\u7A7A");
        this.display();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u5DF2\u77E5\u8FB9\u754C").setHeading();
    const list = containerEl.createEl("ul", { cls: "setting-item-description" });
    list.createEl("li", { text: "\u98DE\u4E66\u4E0D\u63A5\u53D7 0 \u5B57\u8282 Markdown\uFF0C\u7A7A\u6587\u4EF6\u5728\u6587\u4EF6\u955C\u50CF\u6A21\u5F0F\u4E0B\u4F1A\u88AB\u8DF3\u8FC7\u5E76\u63D0\u793A\uFF1B\u6587\u6863\u6A21\u5F0F\u4E0B\u7A7A\u7B14\u8BB0\u4E5F\u4F1A\u540C\u6B65\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF0C\u98DE\u4E66\u4FA7\u53EA\u6709\u6807\u9898\uFF09\u3002" });
    list.createEl("li", { text: "\u6587\u6863\u6A21\u5F0F\u4F1A\u4E0A\u4F20\u672C\u5730\u56FE\u7247\uFF08\u5199\u8FDB\u6587\u6863\u7684\u56FE\u7247\u5757\uFF09\u5E76\u4E0B\u8F7D\u98DE\u4E66\u91CC\u7684\u56FE\u7247\u5230\u9644\u4EF6\u76EE\u5F55\uFF1B\u89C4\u5219\u6587\u4EF6\u91CC image-upload / image-download \u53EF\u5173\u3002\u6587\u4EF6\u955C\u50CF\u6A21\u5F0F\u4E0D\u505A\u56FE\u7247\u5904\u7406\uFF0C\u56FE\u7247\u53EA\u662F\u7B14\u8BB0\u91CC\u7684\u6587\u672C\u3002" });
    list.createEl("li", { text: "\u5220\u9664\u9ED8\u8BA4\u4E0D\u4F1A\u4F20\u64AD\uFF0C\u53EA\u5728\u7ED3\u679C\u91CC\u63D0\u793A\uFF1B\u8981\u4F20\u64AD\u5C31\u5728\u4E0A\u9762\u6253\u5F00\u5BF9\u5E94\u7684\u5220\u9664\u5F00\u5173\uFF08\u8FDC\u7AEF\u5220\u9664\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u672C\u5730\u5220\u9664\u8FDB .trash\uFF09\u3002" });
    list.createEl("li", { text: "\u4E24\u8FB9\u540C\u65F6\u4FEE\u6539\u540C\u4E00\u7BC7\u65F6\u6309\u51B2\u7A81\u5904\u7406\uFF1A\u8FDC\u7AEF\u7248\u672C\u53E6\u5B58\u4E3A\u526F\u672C\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u90FD\u4E0D\u52A8\u3002" });
    list.createEl("li", { text: "\u8FDC\u7AEF\u91CC\u4E0D\u53C2\u4E0E\u5F53\u524D\u6A21\u5F0F\u7684\u5185\u5BB9\uFF08\u7535\u5B50\u8868\u683C\u3001\u591A\u7EF4\u8868\u683C\u3001\u9644\u4EF6\u6587\u4EF6\u7B49\uFF09\u4E0D\u4F1A\u88AB\u540C\u6B65\u6216\u5220\u9664\uFF1B\u5B83\u4EEC\u7684\u6570\u91CF\u4F1A\u5728\u8BA1\u5212\u4E0E\u62A5\u544A\u91CC\u6309\u7C7B\u578B\u6C47\u603B\u63D0\u793A\u3002" });
  }
};

// src/sync/guards.ts
var import_crypto = require("crypto");
var import_obsidian6 = require("obsidian");
init_types();

// src/feishu/wiki.ts
var PAGE_SIZE = 50;
var MAX_DEPTH = 20;
function nextPage(page, seen) {
  if (!Array.isArray(page.items))
    throw new Error("\u77E5\u8BC6\u5E93\u5217\u8868\u54CD\u5E94\u7F3A\u5C11 items\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65\uFF0C\u907F\u514D\u8BEF\u5224\u8FDC\u7AEF\u5220\u9664");
  if (!page.has_more)
    return void 0;
  if (!page.page_token || seen.has(page.page_token))
    throw new Error("\u77E5\u8BC6\u5E93\u5206\u9875\u6E38\u6807\u7F3A\u5931\u6216\u91CD\u590D\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65");
  seen.add(page.page_token);
  return page.page_token;
}
async function listSpaces(client) {
  const spaces = [];
  const seen = /* @__PURE__ */ new Set();
  let pageToken;
  do {
    const page = await client.json("GET", "/open-apis/wiki/v2/spaces", {
      query: { page_size: PAGE_SIZE, page_token: pageToken }
    });
    spaces.push(...page.items ?? []);
    pageToken = nextPage(page, seen);
  } while (pageToken);
  return spaces;
}
async function listNodes(client, spaceId, parentNodeToken) {
  const nodes = [];
  const seen = /* @__PURE__ */ new Set();
  let pageToken;
  do {
    const page = await client.json("GET", `/open-apis/wiki/v2/spaces/${pathSegment(spaceId)}/nodes`, {
      query: { page_size: PAGE_SIZE, parent_node_token: parentNodeToken, page_token: pageToken }
    });
    nodes.push(...page.items ?? []);
    pageToken = nextPage(page, seen);
  } while (pageToken);
  return nodes;
}
async function getNodeByToken(client, token, objType) {
  const data = await client.json("GET", "/open-apis/wiki/v2/spaces/node_by_token", {
    query: { token, obj_type: objType }
  });
  return data?.node;
}
async function resolveWikiRoot(client, token) {
  const node = await getNodeByToken(client, token, "wiki");
  if (!node)
    return void 0;
  const spaceId = (node.node_type === "shortcut" ? node.origin_space_id : node.space_id)?.trim() ?? "";
  const nodeToken = (node.node_type === "shortcut" ? node.origin_node_token : node.node_token)?.trim() ?? "";
  const objToken = node.obj_token?.trim() ?? "";
  if (!spaceId || !nodeToken || !objToken)
    return void 0;
  return {
    spaceId,
    nodeToken,
    objToken,
    objType: node.obj_type,
    title: (node.title ?? "").trim(),
    parentNodeToken: node.parent_node_token
  };
}
async function walkWikiTree(client, spaceId, rootNodeToken, options = {}) {
  const entries = options.rootEntry ? [options.rootEntry] : [];
  const queue = [{ nodeToken: rootNodeToken, relDir: "", depth: 0 }];
  const visited = new Set(rootNodeToken ? [rootNodeToken] : []);
  const onProgress = options.onProgress;
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.depth > MAX_DEPTH)
      throw new Error(`\u77E5\u8BC6\u5E93\u76EE\u5F55\u8D85\u8FC7 ${MAX_DEPTH} \u5C42\uFF0C\u8BF7\u9009\u62E9\u66F4\u5C0F\u7684\u540C\u6B65\u6839\u8282\u70B9\uFF1B\u672A\u6267\u884C\u540C\u6B65`);
    const nodes = await listNodes(client, spaceId, current.nodeToken);
    for (const node of nodes) {
      const title = sanitizeVaultSegment((node.title ?? "").trim());
      if (node.node_type === "shortcut")
        continue;
      if (visited.has(node.node_token))
        continue;
      visited.add(node.node_token);
      if (node.obj_type === "file") {
        if (!/\.md$/i.test(title)) {
          options.onSkippedNonMarkdown?.(node);
          continue;
        }
        entries.push({
          nodeToken: node.node_token,
          objToken: node.obj_token,
          objType: node.obj_type,
          parentNodeToken: node.parent_node_token,
          title,
          relDir: current.relDir,
          depth: current.depth + 1
        });
        continue;
      }
      const childDir = node.node_token === options.rootContainerNode ? "" : current.relDir ? `${current.relDir}/${title}` : title;
      entries.push({
        nodeToken: node.node_token,
        objToken: node.obj_token,
        objType: node.obj_type,
        parentNodeToken: node.parent_node_token,
        title,
        relDir: current.relDir,
        depth: current.depth + 1
      });
      if (node.has_child === false)
        continue;
      queue.push({ nodeToken: node.node_token, relDir: childDir, depth: current.depth + 1 });
    }
    onProgress?.(entries.length, current.relDir);
  }
  return entries;
}
async function createContainerNode(client, spaceId, parentNodeToken, title) {
  const body = {
    obj_type: "docx",
    node_type: "origin",
    title
  };
  if (parentNodeToken)
    body.parent_node_token = parentNodeToken;
  const data = await client.json("POST", `/open-apis/wiki/v2/spaces/${pathSegment(spaceId)}/nodes`, { body });
  if (!data?.node?.node_token) {
    throw new Error(`\u521B\u5EFA\u77E5\u8BC6\u5E93\u8282\u70B9\u5931\u8D25\uFF1A${title}`);
  }
  return data.node;
}
async function moveDocToWiki(client, spaceId, parentNodeToken, objToken, objType) {
  const body = {
    obj_type: objType,
    obj_token: objToken,
    apply: true
  };
  if (parentNodeToken)
    body.parent_wiki_token = parentNodeToken;
  await client.json("POST", `/open-apis/wiki/v2/spaces/${pathSegment(spaceId)}/nodes/move_docs_to_wiki`, { body });
}

// src/sync/guards.ts
async function assertRemoteAbsent(client, spaceId, rootNodeToken, token) {
  if (!token)
    throw new Error("\u7F3A\u5C11\u539F\u6709\u8FDC\u7AEF\u6620\u5C04\uFF0C\u672A\u5220\u9664\u672C\u5730\u7B14\u8BB0");
  const entries = await walkWikiTree(client, spaceId, rootNodeToken);
  if (entries.some((entry) => entry.objToken === token)) {
    throw new Error("\u8FDC\u7AEF\u7B14\u8BB0\u5728\u9884\u89C8\u540E\u5DF2\u6062\u590D\uFF0C\u672A\u5220\u9664\u672C\u5730\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
  }
}
function planFingerprint(settings) {
  const { state, userTokens: _tokens, debugLog: _debug, autoSyncMinutes: _timer, showPlanBeforeSync: _preview, ...config } = settings;
  const { lastSyncAt: _lastRun, ...mappings } = state;
  return (0, import_crypto.createHash)("sha256").update(JSON.stringify([config, mappings])).digest("hex");
}
function validateSettings(settings) {
  assertSafeVaultPath(settings.attachmentFolder);
  if (settings.attachmentFolder.startsWith(".obsidian") || settings.attachmentFolder.startsWith(".trash")) {
    throw new Error("\u9644\u4EF6\u76EE\u5F55\u4E0D\u80FD\u653E\u5728 .obsidian \u6216 .trash \u4E2D");
  }
  settings.localFolder = normalizeLocalFolder(settings.localFolder);
  if (settings.localFolder)
    assertSafeVaultPath(settings.localFolder);
  if (settings.localFolder && (settings.localFolder === ".obsidian" || settings.localFolder.startsWith(".obsidian/") || settings.localFolder === ".trash" || settings.localFolder.startsWith(".trash/"))) {
    throw new Error("\u672C\u5730\u540C\u6B65\u76EE\u5F55\u4E0D\u80FD\u653E\u5728 .obsidian \u6216 .trash \u4E2D");
  }
  if (settings.folderMode === "flat" && (!settings.flatSeparator || /[\\/:\x00-\x1f]/.test(settings.flatSeparator))) {
    throw new Error("\u6241\u5E73\u5206\u9694\u7B26\u4E0D\u80FD\u4E3A\u7A7A\uFF0C\u4E5F\u4E0D\u80FD\u5305\u542B\u8DEF\u5F84\u5206\u9694\u7B26");
  }
  if (/\/wiki\//i.test(settings.spaceId))
    throw new Error("space_id \u9700\u8981\u77E5\u8BC6\u7A7A\u95F4 ID\uFF1B\u8BF7\u7528\u300C\u62C9\u53D6\u5217\u8868\u300D\u9009\u62E9\uFF0C\u9875\u9762\u94FE\u63A5\u586B\u5165\u540C\u6B65\u6839\u8282\u70B9");
}
function validateLocalPaths(paths, settings) {
  for (const path of paths) {
    assertSafeVaultPath(path);
    if (settings.folderMode === "flat" && stripLocalFolder(settings.localFolder, path).includes(settings.flatSeparator)) {
      throw new Error(`\u7B14\u8BB0\u8DEF\u5F84\u5305\u542B\u6241\u5E73\u5206\u9694\u7B26 ${settings.flatSeparator}\uFF0C\u65E0\u6CD5\u65E0\u6B67\u4E49\u8FD8\u539F\uFF1A${path}\uFF1B\u8BF7\u4F7F\u7528\u955C\u50CF\u76EE\u5F55\u6A21\u5F0F`);
    }
  }
}
function assertPlanCurrent(plan, settings) {
  if (plan.settingsFingerprint !== planFingerprint(settings)) {
    throw new Error("\u9884\u89C8\u540E\u540C\u6B65\u8BBE\u7F6E\u6216\u6620\u5C04\u72B6\u6001\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8\u540C\u6B65\u8BA1\u5212");
  }
}
function prepareTarget(settings, spaceId, rootNodeToken, syncMode) {
  const previous = settings.state.target;
  const changed = !!previous && (previous.spaceId !== spaceId || previous.rootNodeToken !== rootNodeToken || (previous.syncMode ?? "md") !== syncMode || (previous.includeRootPage ?? true) !== settings.includeRootPage || (previous.localFolder ?? "") !== settings.localFolder || previous.folderMode !== void 0 && previous.folderMode !== settings.folderMode || previous.flatSeparator !== void 0 && previous.flatSeparator !== settings.flatSeparator || previous.rootPageTitle !== void 0 && previous.rootPageTitle !== settings.rootPageTitle);
  if (changed)
    settings.state = emptyState();
  settings.state.target = {
    spaceId,
    rootNodeToken,
    syncMode,
    folderMode: settings.folderMode,
    flatSeparator: settings.flatSeparator,
    rootPageTitle: settings.rootPageTitle,
    includeRootPage: settings.includeRootPage,
    localFolder: settings.localFolder
  };
  return changed;
}
function filterPlan(plan, mode) {
  if (mode === "both")
    return plan;
  const items = plan.items.filter((entry) => mode === "pull" ? !["push", "create-remote", "delete-remote"].includes(entry.action) : !["pull", "create-local", "delete-local"].includes(entry.action));
  return { ...plan, items, counts: summarize(items) };
}
async function isEditorDirty(app, relPath) {
  for (const leaf of app.workspace.getLeavesOfType("markdown")) {
    const view = leaf.view;
    if (view?.file?.path !== relPath || !view.editor)
      continue;
    const file = app.vault.getAbstractFileByPath(relPath);
    const disk = file instanceof import_obsidian6.TFile ? await app.vault.read(file) : "";
    if (view.editor.getValue() !== disk)
      return true;
  }
  return false;
}
function deferDeletes(plan, allowDeletes = true) {
  if (allowDeletes)
    return plan;
  const items = plan.items.map((entry) => entry.action === "delete-local" || entry.action === "delete-remote" ? {
    ...entry,
    action: entry.action === "delete-local" ? "remote-deleted" : "local-deleted",
    reason: "\u5220\u9664\u7B49\u5F85\u624B\u52A8\u540C\u6B65\u786E\u8BA4\uFF0C\u5B9A\u65F6\u540C\u6B65\u672A\u6267\u884C\u5220\u9664"
  } : entry);
  return { ...plan, items, counts: summarize(items) };
}

// src/feishu/files.ts
var META_CHUNK = 50;
function pickString(source, keys) {
  if (!source)
    return void 0;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value)
      return value;
    if (typeof value === "number")
      return String(value);
  }
  return void 0;
}
async function batchQueryMetas(client, tokens, docType = "file") {
  const result = /* @__PURE__ */ new Map();
  for (let index = 0; index < tokens.length; index += META_CHUNK) {
    const chunk = tokens.slice(index, index + META_CHUNK);
    const data = await client.json("POST", "/open-apis/drive/v1/metas/batch_query", {
      body: {
        request_docs: chunk.map((token) => ({ doc_token: token, doc_type: docType })),
        with_url: true
      }
    });
    for (const meta of data?.metas ?? []) {
      const token = pickString(meta, ["doc_token", "token"]);
      if (!token)
        continue;
      result.set(token, {
        token,
        title: pickString(meta, ["title", "name"]),
        url: pickString(meta, ["url"]),
        modifiedTime: pickString(meta, ["latest_modify_time", "modified_time", "latest_modify_time_ms"])
      });
    }
  }
  return result;
}
async function uploadMarkdown(client, options) {
  const fields = {
    file_name: options.fileName,
    parent_type: options.parentType,
    parent_node: options.parentNode,
    size: String(options.data.byteLength)
  };
  if (options.fileToken)
    fields.file_token = options.fileToken;
  const data = await client.json("POST", "/open-apis/drive/v1/files/upload_all", {
    multipart: { fields, file: { name: options.fileName, data: options.data } }
  });
  const fileToken = pickString(data, ["file_token"]) ?? options.fileToken;
  if (!fileToken)
    throw new Error(`\u4E0A\u4F20 ${options.fileName} \u540E\u672A\u8FD4\u56DE file_token`);
  return { fileToken, version: pickString(data, ["version"]) };
}
async function downloadFile(client, fileToken, version) {
  const bytes = await client.binary(`/open-apis/drive/v1/medias/${pathSegment(fileToken)}/preview_download`, version ? { version } : void 0);
  if (bytes.byteLength === 0) {
    throw new Error(`\u8FDC\u7AEF ${fileToken} \u8FD4\u56DE\u4E86\u7A7A\u5185\u5BB9\uFF0C\u5DF2\u653E\u5F03\u672C\u6B21\u8986\u76D6`);
  }
  return bytes;
}
async function deleteDriveFile(client, token, type) {
  await client.json("DELETE", `/open-apis/drive/v1/files/${pathSegment(token)}`, { query: { type } });
}
async function uploadMarkdownToWiki(client, options, onFallback) {
  const driveThenMove = async () => {
    const uploaded = await uploadMarkdown(client, {
      fileName: options.fileName,
      data: options.data,
      parentType: "explorer",
      parentNode: ""
    });
    await moveDocToWiki(client, options.spaceId, options.parentNode, uploaded.fileToken, "file");
    return uploaded;
  };
  if (!options.fileToken && !options.parentNode) {
    return driveThenMove();
  }
  try {
    return await uploadMarkdown(client, {
      fileName: options.fileName,
      data: options.data,
      parentType: "wiki",
      parentNode: options.parentNode ?? "",
      fileToken: options.fileToken
    });
  } catch (error) {
    if (error instanceof FeishuError && error.authRelated)
      throw error;
    if (options.fileToken)
      throw error;
    if (!(error instanceof FeishuError) || ![200, 400].includes(error.status) || ![1061002, 1061006].includes(error.code))
      throw error;
    onFallback?.(error instanceof Error ? error.message : String(error));
    return driveThenMove();
  }
}

// src/sync/executor.ts
var import_obsidian7 = require("obsidian");

// src/sync/hash.ts
function loadNodeCrypto() {
  const requireFn = globalThis.require;
  if (!requireFn)
    return null;
  try {
    return requireFn("crypto");
  } catch {
    return null;
  }
}
function toHex(bytes) {
  let out = "";
  for (const byte of bytes)
    out += byte.toString(16).padStart(2, "0");
  return out;
}
async function sha256Hex(data) {
  const nodeCrypto = loadNodeCrypto();
  if (nodeCrypto) {
    return nodeCrypto.createHash("sha256").update(new Uint8Array(data)).digest("hex");
  }
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const digest = await subtle.digest("SHA-256", data);
    return toHex(new Uint8Array(digest));
  }
  throw new Error("\u5F53\u524D\u73AF\u5883\u6CA1\u6709\u53EF\u7528\u7684 SHA-256 \u5B9E\u73B0");
}

// src/sync/executor.ts
init_types();
function two(value) {
  return String(value).padStart(2, "0");
}
function conflictCopyRelPath(relPath) {
  const now = /* @__PURE__ */ new Date();
  const stamp = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}-${String(now.getMilliseconds()).padStart(3, "0")}`;
  const base = relPath.replace(/\.md$/i, "");
  return `${CONFLICT_DIR}/${base}.${stamp}.md`;
}
function existsLocally(app, relPath) {
  return app.vault.getAbstractFileByPath(relPath) instanceof import_obsidian7.TFile;
}
async function hashLocalFile(app, relPath) {
  return sha256Hex(await readLocalBytes(app, relPath));
}
async function executePlan(plan, ctx, options) {
  const reports = [];
  const { state, settings } = ctx;
  const folderNodes = /* @__PURE__ */ new Map();
  let rootContainerToken;
  const ensureRootContainer = async () => {
    if (ctx.rootNodeToken)
      return ctx.rootNodeToken;
    if (rootContainerToken)
      return rootContainerToken;
    const cached = state.folders[""];
    if (cached?.nodeToken) {
      rootContainerToken = cached.nodeToken;
      return rootContainerToken;
    }
    const title = settings.rootPageTitle.trim() || ctx.app.vault.getName();
    const topLevel = await listNodes(ctx.client, ctx.spaceId);
    const found = topLevel.find((node2) => node2.title === title && node2.obj_type !== "file");
    if (found?.node_token) {
      state.folders[""] = { nodeToken: found.node_token };
      rootContainerToken = found.node_token;
      ctx.logger.info(`\u590D\u7528\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762\u300C${title}\u300D\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0`);
      return rootContainerToken;
    }
    const node = await createContainerNode(ctx.client, ctx.spaceId, void 0, title);
    state.folders[""] = { nodeToken: node.node_token };
    rootContainerToken = node.node_token;
    ctx.logger.info(`\u5728\u77E5\u8BC6\u5E93\u9876\u5C42\u521B\u5EFA\u9875\u9762\u300C${title}\u300D\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0`);
    return rootContainerToken;
  };
  const resolveFolderNode = async (relDir, needFileParent) => {
    const remoteRelDir = stripLocalFolder(settings.localFolder, relDir);
    if (settings.folderMode === "flat" || remoteRelDir === "") {
      return needFileParent ? ensureRootContainer() : ctx.rootNodeToken;
    }
    const cached = folderNodes.get(relDir);
    if (cached)
      return cached;
    const existing = state.folders[relDir];
    if (existing?.nodeToken) {
      folderNodes.set(relDir, existing.nodeToken);
      return existing.nodeToken;
    }
    const parentDir = dirnameOf(relDir);
    const parentNode = await resolveFolderNode(parentDir, false);
    const node = await createContainerNode(ctx.client, ctx.spaceId, parentNode, basenameOf(relDir));
    state.folders[relDir] = { nodeToken: node.node_token, parentNodeToken: parentNode };
    folderNodes.set(relDir, node.node_token);
    ctx.logger.info(`\u521B\u5EFA\u77E5\u8BC6\u5E93\u76EE\u5F55\u8282\u70B9 ${relDir} -> ${node.node_token}`);
    return node.node_token;
  };
  const remoteFileName = (relPath) => settings.folderMode === "flat" ? stripLocalFolder(settings.localFolder, relPath).split("/").join(settings.flatSeparator) : basenameOf(relPath);
  const writeConflictCopy = async (relPath, bytes, localHash, remoteHash) => {
    const copyPath = conflictCopyRelPath(relPath);
    const adapter = ctx.app.vault.adapter;
    await ensureFolder(adapter, dirnameOf(copyPath));
    await adapter.writeBinary(copyPath, bytes);
    state.conflicts[relPath] = { remoteHash, localHash, copyPath, at: Date.now() };
    return copyPath;
  };
  const pushes = plan.items.filter((entry) => entry.action === "push" || entry.action === "create-remote");
  const pulls = plan.items.filter((entry) => entry.action === "pull" || entry.action === "create-local");
  const links = plan.items.filter((entry) => entry.action === "link");
  const conflicts = plan.items.filter((entry) => entry.action === "conflict");
  const remoteDeletes = plan.items.filter((entry) => entry.action === "delete-remote");
  const localDeletes = plan.items.filter((entry) => entry.action === "delete-local");
  const observed = plan.items.filter(
    (entry) => ["local-deleted", "remote-deleted", "empty-local", "dirty-editor", "forget"].includes(entry.action)
  );
  const steps = [];
  let stepIndex = 0;
  const totalSteps = (options.allowPush ? pushes.length + remoteDeletes.length : 0) + (options.allowPull ? pulls.length + localDeletes.length : 0) + links.length + conflicts.length;
  const tick = (message) => {
    stepIndex += 1;
    options.onProgress?.(message, stepIndex, totalSteps);
  };
  if (options.allowPush) {
    for (const entry of pushes) {
      steps.push(async () => {
        try {
          const statBefore = localStat(ctx.app, entry.relPath);
          const bytes = await readLocalBytes(ctx.app, entry.relPath);
          if (await options.isEditorDirty(entry.relPath) || entry.localHash !== void 0 && await sha256Hex(bytes) !== entry.localHash) {
            throw new Error("\u9884\u89C8\u540E\u672C\u5730\u6B63\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u4FDD\u5B58\u540E\u91CD\u65B0\u9884\u89C8");
          }
          if (entry.action === "push") {
            const previous = state.records[entry.relPath];
            const token = entry.fileToken ?? previous?.fileToken;
            if (!token || await sha256Hex(await downloadFile(ctx.client, token)) !== (entry.remoteHash ?? previous?.baseHash)) {
              throw new Error("\u9884\u89C8\u540E\u98DE\u4E66\u6B63\u6587\u5DF2\u6539\u53D8\uFF0C\u5DF2\u505C\u6B62\u8986\u76D6\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
            }
          }
          const parentNode = await resolveFolderNode(entry.parentDir, true);
          const record = state.records[entry.relPath];
          const previousToken = entry.action === "push" ? record?.fileToken : void 0;
          const result = await uploadMarkdownToWiki(
            ctx.client,
            {
              spaceId: ctx.spaceId,
              parentNode,
              fileName: remoteFileName(entry.relPath),
              data: bytes,
              fileToken: previousToken
            },
            (reason) => ctx.logger.warn(`\u76F4\u63A5\u4E0A\u4F20\u5230\u77E5\u8BC6\u5E93\u8282\u70B9\u5931\u8D25\uFF0C\u6539\u7528\u4E91\u7A7A\u95F4\u4E2D\u8F6C\uFF1A${reason}`)
          );
          const hash = await sha256Hex(bytes);
          const statAfter = localStat(ctx.app, entry.relPath);
          const stable = statAfter.size === statBefore.size && statAfter.mtime === statBefore.mtime;
          let nodeToken = record?.nodeToken;
          if (result.fileToken !== record?.fileToken) {
            const node = await getNodeByToken(ctx.client, result.fileToken, "file").catch(() => void 0);
            nodeToken = node?.node_token;
          }
          state.records[entry.relPath] = {
            fileToken: result.fileToken,
            nodeToken,
            parentNodeToken: parentNode,
            baseHash: hash,
            localSize: stable ? statAfter.size : -1,
            localMtime: stable ? statAfter.mtime : -1,
            remoteModifiedTime: void 0,
            remoteVersion: result.version,
            lastSyncedAt: Date.now()
          };
          delete state.conflicts[entry.relPath];
          reports.push({ relPath: entry.relPath, action: entry.action, ok: true });
          tick(`\u4E0A\u4F20 ${entry.relPath}`);
        } catch (error) {
          ctx.logger.error(`\u4E0A\u4F20 ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: describeError(error) });
          tick(`\u4E0A\u4F20\u5931\u8D25 ${entry.relPath}`);
        }
      });
    }
  }
  if (options.allowPull) {
    for (const entry of pulls) {
      steps.push(async () => {
        const record = state.records[entry.relPath];
        const fileToken = entry.fileToken ?? record?.fileToken;
        if (!fileToken) {
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF file_token" });
          tick(`\u8DF3\u8FC7 ${entry.relPath}`);
          return;
        }
        try {
          const present = existsLocally(ctx.app, entry.relPath);
          if (entry.action === "pull" && !present) {
            reports.push({
              relPath: entry.relPath,
              action: entry.action,
              ok: true,
              message: "\u751F\u6210\u8BA1\u5212\u540E\u672C\u5730\u6587\u4EF6\u5DF2\u88AB\u5220\u9664\uFF0C\u672A\u91CD\u65B0\u521B\u5EFA\uFF08\u5982\u9700\u6062\u590D\u8BF7\u518D\u8DD1\u4E00\u6B21\u540C\u6B65\uFF09"
            });
            tick(`\u8DF3\u8FC7 ${entry.relPath}`);
            return;
          }
          if (present && (entry.localSize !== void 0 || entry.localMtime !== void 0)) {
            const before = localStat(ctx.app, entry.relPath);
            const movedSincePlan = before.size !== entry.localSize || before.mtime !== entry.localMtime;
            if (movedSincePlan) {
              const remoteBytes = await downloadFile(ctx.client, fileToken);
              const remoteHash = await sha256Hex(remoteBytes);
              const currentLocalHash = await hashLocalFile(ctx.app, entry.relPath);
              if (currentLocalHash !== remoteHash) {
                const copyPath = await writeConflictCopy(entry.relPath, remoteBytes, currentLocalHash, remoteHash);
                reports.push({
                  relPath: entry.relPath,
                  action: "conflict",
                  ok: true,
                  message: "\u8BA1\u5212\u751F\u6210\u540E\u672C\u5730\u53C8\u6709\u65B0\u6539\u52A8\uFF0C\u5DF2\u6539\u4E3A\u4FDD\u7559\u53CC\u65B9\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u90FD\u672A\u6539\u52A8",
                  copyPath
                });
                ctx.logger.warn(`\u62C9\u53D6\u524D\u53D1\u73B0\u672C\u5730\u5DF2\u6539\u52A8\uFF0C\u8F6C\u4E3A\u51B2\u7A81\uFF1A${entry.relPath}`);
                tick(`\u51B2\u7A81 ${entry.relPath}`);
                return;
              }
              state.records[entry.relPath] = {
                fileToken,
                nodeToken: entry.nodeToken ?? record?.nodeToken,
                parentNodeToken: record?.parentNodeToken,
                baseHash: currentLocalHash,
                localSize: before.size,
                localMtime: before.mtime,
                remoteModifiedTime: entry.remoteModifiedTime ?? record?.remoteModifiedTime,
                remoteVersion: record?.remoteVersion,
                lastSyncedAt: Date.now()
              };
              delete state.conflicts[entry.relPath];
              reports.push({ relPath: entry.relPath, action: "link", ok: true, message: "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u66F4\u65B0\u4E86\u57FA\u7EBF" });
              tick(`\u5EFA\u7ACB\u6620\u5C04 ${entry.relPath}`);
              return;
            }
          }
          if (present && await options.isEditorDirty(entry.relPath)) {
            reports.push({ relPath: entry.relPath, action: "dirty-editor", ok: true, message: "\u6587\u4EF6\u6B63\u5728\u7F16\u8F91\u4E14\u672A\u4FDD\u5B58\uFF0C\u672A\u8986\u76D6" });
            tick(`\u8DF3\u8FC7\u7F16\u8F91\u4E2D\u7684 ${entry.relPath}`);
            return;
          }
          const bytes = await downloadFile(ctx.client, fileToken);
          if (entry.action === "create-local" && present) {
            const currentLocalHash = await hashLocalFile(ctx.app, entry.relPath);
            const remoteHash = await sha256Hex(bytes);
            if (currentLocalHash !== remoteHash) {
              const copyPath = await writeConflictCopy(entry.relPath, bytes, currentLocalHash, remoteHash);
              reports.push({
                relPath: entry.relPath,
                action: "conflict",
                ok: true,
                message: "\u672C\u5730\u5728\u8BA1\u5212\u751F\u6210\u540E\u51FA\u73B0\u4E86\u540C\u540D\u6587\u4EF6\u4E14\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9",
                copyPath
              });
              tick(`\u51B2\u7A81 ${entry.relPath}`);
              return;
            }
          }
          const presentNow = existsLocally(ctx.app, entry.relPath);
          if (presentNow !== present || presentNow && (await options.isEditorDirty(entry.relPath) || entry.localHash !== void 0 && await hashLocalFile(ctx.app, entry.relPath) !== entry.localHash)) {
            throw new Error("\u4E0B\u8F7D\u671F\u95F4\u672C\u5730\u7B14\u8BB0\u5DF2\u6539\u53D8\uFF0C\u672A\u8986\u76D6\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
          }
          await writeLocalBytes(ctx.app, entry.relPath, bytes);
          const hash = await sha256Hex(bytes);
          const stat = localStat(ctx.app, entry.relPath);
          state.records[entry.relPath] = {
            fileToken,
            nodeToken: entry.nodeToken ?? record?.nodeToken,
            parentNodeToken: record?.parentNodeToken,
            baseHash: hash,
            localSize: stat.size,
            localMtime: stat.mtime,
            remoteModifiedTime: entry.remoteModifiedTime ?? record?.remoteModifiedTime,
            remoteVersion: record?.remoteVersion,
            lastSyncedAt: Date.now()
          };
          delete state.conflicts[entry.relPath];
          reports.push({ relPath: entry.relPath, action: entry.action, ok: true });
          tick(`\u4E0B\u8F7D ${entry.relPath}`);
        } catch (error) {
          ctx.logger.error(`\u4E0B\u8F7D ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: describeError(error) });
          tick(`\u4E0B\u8F7D\u5931\u8D25 ${entry.relPath}`);
        }
      });
    }
  }
  for (const entry of links) {
    steps.push(async () => {
      try {
        const statBefore = localStat(ctx.app, entry.relPath);
        const bytes = await readLocalBytes(ctx.app, entry.relPath);
        const hash = await sha256Hex(bytes);
        const statAfter = localStat(ctx.app, entry.relPath);
        const stable = statAfter.size === statBefore.size && statAfter.mtime === statBefore.mtime;
        const existing = state.records[entry.relPath];
        const fileToken = entry.fileToken ?? existing?.fileToken;
        if (!fileToken || await options.isEditorDirty(entry.relPath) || hash !== entry.localHash || await sha256Hex(await downloadFile(ctx.client, fileToken)) !== entry.remoteHash) {
          throw new Error("\u9884\u89C8\u540E\u5185\u5BB9\u5DF2\u6539\u53D8\uFF0C\u672A\u66F4\u65B0\u6620\u5C04\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        state.records[entry.relPath] = {
          fileToken: entry.fileToken ?? existing?.fileToken ?? "",
          nodeToken: entry.nodeToken ?? existing?.nodeToken,
          parentNodeToken: existing?.parentNodeToken,
          baseHash: hash,
          localSize: stable ? statAfter.size : -1,
          localMtime: stable ? statAfter.mtime : -1,
          remoteModifiedTime: entry.remoteModifiedTime,
          remoteVersion: entry.remoteVersion ?? existing?.remoteVersion,
          lastSyncedAt: Date.now()
        };
        delete state.conflicts[entry.relPath];
        reports.push({ relPath: entry.relPath, action: entry.action, ok: true, message: entry.reason });
        tick(`\u5EFA\u7ACB\u6620\u5C04 ${entry.relPath}`);
      } catch (error) {
        reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: describeError(error) });
        tick(`\u5EFA\u7ACB\u6620\u5C04\u5931\u8D25 ${entry.relPath}`);
      }
    });
  }
  for (const entry of conflicts) {
    steps.push(async () => {
      const record = state.records[entry.relPath];
      const fileToken = entry.fileToken ?? record?.fileToken;
      const previous = state.conflicts[entry.relPath];
      if (entry.duplicateConflict && previous) {
        reports.push({
          relPath: entry.relPath,
          action: "conflict",
          ok: true,
          message: "\u4ECD\u662F\u4E0A\u6B21\u672A\u5904\u7406\u7684\u51B2\u7A81\uFF0C\u672A\u91CD\u590D\u751F\u6210\u526F\u672C",
          copyPath: previous.copyPath
        });
        tick(`\u51B2\u7A81 ${entry.relPath}`);
        return;
      }
      if (!fileToken) {
        reports.push({ relPath: entry.relPath, action: "conflict", ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF file_token\uFF0C\u65E0\u6CD5\u53D6\u51FA\u51B2\u7A81\u7248\u672C" });
        tick(`\u51B2\u7A81 ${entry.relPath}`);
        return;
      }
      try {
        const bytes = await downloadFile(ctx.client, fileToken);
        const remoteHash = await sha256Hex(bytes);
        const present = existsLocally(ctx.app, entry.relPath);
        const localHash = present ? await hashLocalFile(ctx.app, entry.relPath) : "";
        if (previous && previous.remoteHash === remoteHash && previous.localHash === localHash) {
          reports.push({
            relPath: entry.relPath,
            action: "conflict",
            ok: true,
            message: "\u4ECD\u662F\u4E0A\u6B21\u672A\u5904\u7406\u7684\u51B2\u7A81\uFF0C\u672A\u91CD\u590D\u751F\u6210\u526F\u672C",
            copyPath: previous.copyPath
          });
          tick(`\u51B2\u7A81 ${entry.relPath}`);
          return;
        }
        const copyPath = await writeConflictCopy(entry.relPath, bytes, localHash, remoteHash);
        reports.push({
          relPath: entry.relPath,
          action: "conflict",
          ok: true,
          message: "\u8FDC\u7AEF\u7248\u672C\u5DF2\u53E6\u5B58\u4E3A\u526F\u672C\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u90FD\u672A\u6539\u52A8",
          copyPath
        });
        ctx.logger.warn(`\u51B2\u7A81\uFF1A${entry.relPath} -> ${copyPath}`);
        tick(`\u51B2\u7A81 ${entry.relPath}`);
      } catch (error) {
        reports.push({ relPath: entry.relPath, action: "conflict", ok: false, message: describeError(error) });
        tick(`\u51B2\u7A81\u5904\u7406\u5931\u8D25 ${entry.relPath}`);
      }
    });
  }
  for (const step of steps) {
    await step();
  }
  if (options.allowPush) {
    for (const entry of remoteDeletes) {
      const record = state.records[entry.relPath];
      const fileToken = entry.fileToken ?? record?.fileToken;
      const title = entry.remoteTitle ?? entry.relPath;
      if (!fileToken) {
        reports.push({ relPath: entry.relPath, action: "delete-remote", ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF file_token\uFF0C\u672A\u5220\u9664" });
        tick(`\u8DF3\u8FC7\u5220\u9664 ${entry.relPath}`);
        continue;
      }
      try {
        if (existsLocally(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\u6216\u6B63\u5728\u7F16\u8F91\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
        }
        const remoteHashNow = await sha256Hex(await downloadFile(ctx.client, fileToken));
        if (!record || remoteHashNow !== record.baseHash) {
          throw new Error("\u98DE\u4E66\u5185\u5BB9\u5728\u9884\u89C8\u540E\u5DF2\u6539\u53D8\uFF0C\u672A\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        if (existsLocally(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u68C0\u67E5\u671F\u95F4\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF");
        }
        await deleteDriveFile(ctx.client, fileToken, "file");
        delete state.records[entry.relPath];
        delete state.conflicts[entry.relPath];
        ctx.logger.info(`\u5DF2\u5220\u9664\u8FDC\u7AEF\u6587\u4EF6 ${title}\uFF08${fileToken}\uFF09\uFF0C\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\u53EF\u6062\u590D`);
        reports.push({
          relPath: entry.relPath,
          action: "delete-remote",
          ok: true,
          message: `\u5DF2\u5220\u9664\u8FDC\u7AEF\u300C${title}\u300D\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09`
        });
        tick(`\u5220\u9664\u8FDC\u7AEF ${entry.relPath}`);
      } catch (error) {
        ctx.logger.error(`\u5220\u9664\u8FDC\u7AEF ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
        reports.push({ relPath: entry.relPath, action: "delete-remote", ok: false, message: describeError(error) });
        tick(`\u5220\u9664\u8FDC\u7AEF\u5931\u8D25 ${entry.relPath}`);
      }
    }
  }
  if (options.allowPull) {
    for (const entry of localDeletes) {
      try {
        const file = existsLocally(ctx.app, entry.relPath) ? ctx.app.vault.getAbstractFileByPath(entry.relPath) : null;
        if (file) {
          await assertRemoteAbsent(ctx.client, ctx.spaceId, ctx.rootNodeToken, state.records[entry.relPath]?.fileToken);
          if (await options.isEditorDirty(entry.relPath) || !entry.localHash || await hashLocalFile(ctx.app, entry.relPath) !== entry.localHash) {
            throw new Error("\u672C\u5730\u7B14\u8BB0\u5728\u9884\u89C8\u540E\u5DF2\u6539\u53D8\uFF0C\u672A\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
          }
          await ctx.app.vault.trash(file, false);
        }
        delete state.records[entry.relPath];
        delete state.conflicts[entry.relPath];
        reports.push({
          relPath: entry.relPath,
          action: "delete-local",
          ok: true,
          message: file ? "\u8FDC\u7AEF\u5DF2\u5220\u9664\uFF0C\u672C\u5730\u7B14\u8BB0\u5DF2\u79FB\u5165 .trash" : "\u8FDC\u7AEF\u5DF2\u5220\u9664\uFF0C\u672C\u5730\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF0C\u53EA\u6E05\u7406\u4E86\u6620\u5C04"
        });
        tick(`\u5220\u9664\u672C\u5730 ${entry.relPath}`);
      } catch (error) {
        ctx.logger.error(`\u5220\u9664\u672C\u5730 ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
        reports.push({ relPath: entry.relPath, action: "delete-local", ok: false, message: describeError(error) });
        tick(`\u5220\u9664\u672C\u5730\u5931\u8D25 ${entry.relPath}`);
      }
    }
  }
  if (options.allowPush && pushes.length > 0) {
    await refreshRemoteModifiedTime(ctx, pushes);
  }
  for (const entry of observed) {
    if (entry.action === "forget") {
      delete state.records[entry.relPath];
      delete state.conflicts[entry.relPath];
    }
    reports.push({ relPath: entry.relPath, action: entry.action, ok: true, message: entry.reason });
  }
  state.lastSyncAt = Date.now();
  return reports;
}
async function refreshRemoteModifiedTime(ctx, entries) {
  const tokens = [];
  for (const entry of entries) {
    const record = ctx.state.records[entry.relPath];
    if (record?.fileToken)
      tokens.push(record.fileToken);
  }
  if (tokens.length === 0)
    return;
  try {
    const metas = await batchQueryMetas(ctx.client, tokens);
    for (const entry of entries) {
      const record = ctx.state.records[entry.relPath];
      if (!record)
        continue;
      const meta = metas.get(record.fileToken);
      if (meta?.modifiedTime)
        record.remoteModifiedTime = meta.modifiedTime;
    }
  } catch (error) {
    ctx.logger.warn(`\u5237\u65B0\u8FDC\u7AEF\u5143\u6570\u636E\u5931\u8D25\uFF08\u4E0B\u6B21\u540C\u6B65\u4F1A\u91CD\u65B0\u6821\u9A8C\u5185\u5BB9\uFF09\uFF1A${describeError(error)}`);
  }
}

// src/sync/planner.ts
init_types();
function item(relPath, action, reason, extra = {}) {
  return { relPath, action, reason, parentDir: dirnameOf(relPath), ...extra };
}
function remoteFields(remote) {
  return {
    remoteTitle: remote.entry.title,
    fileToken: remote.entry.objToken,
    nodeToken: remote.entry.nodeToken,
    remoteModifiedTime: remote.modifiedTime
  };
}
function conflictItem(relPath, state, reason, extra, localHash, remoteHash) {
  const previous = state.conflicts[relPath];
  const duplicate = !!previous && previous.remoteHash === remoteHash && previous.localHash === localHash;
  return item(relPath, "conflict", duplicate ? "\u4E0E\u4E0A\u6B21\u76F8\u540C\u7684\u51B2\u7A81\uFF0C\u672A\u91CD\u590D\u751F\u6210\u526F\u672C" : reason, {
    ...extra,
    localHash,
    remoteHash,
    duplicateConflict: duplicate
  });
}
async function buildPlan(input) {
  const { state, local, remote } = input;
  const items = [];
  const relPaths = /* @__PURE__ */ new Set([...local.keys(), ...remote.keys(), ...Object.keys(state.records)]);
  for (const relPath of Array.from(relPaths).sort()) {
    if (input.isExcluded(relPath))
      continue;
    const localNote = local.get(relPath);
    const remoteNote = remote.get(relPath);
    const record = state.records[relPath];
    if (!record) {
      if (localNote && remoteNote) {
        if (localNote.size === 0) {
          items.push(item(relPath, "empty-local", "\u7A7A\u6587\u4EF6\u4E0D\u4F1A\u88AB\u4E0A\u4F20\uFF08\u98DE\u4E66\u4E0D\u63A5\u53D7 0 \u5B57\u8282 Markdown\uFF09", remoteFields(remoteNote)));
          continue;
        }
        const [localHash2, remoteHash2] = await Promise.all([
          input.hashLocal(relPath),
          input.hashRemote(remoteNote.entry.objToken)
        ]);
        if (localHash2 === remoteHash2) {
          items.push(item(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u5EFA\u7ACB\u6620\u5C04", { ...remoteFields(remoteNote), localHash: localHash2, remoteHash: remoteHash2 }));
        } else {
          items.push(
            conflictItem(relPath, state, "\u9996\u6B21\u5BF9\u63A5\uFF1A\u540C\u540D\u6587\u4EF6\u4E24\u8FB9\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", remoteFields(remoteNote), localHash2, remoteHash2)
          );
        }
        continue;
      }
      if (localNote) {
        if (localNote.size === 0) {
          items.push(item(relPath, "empty-local", "\u7A7A\u6587\u4EF6\u4E0D\u4F1A\u88AB\u4E0A\u4F20\uFF08\u98DE\u4E66\u4E0D\u63A5\u53D7 0 \u5B57\u8282 Markdown\uFF09"));
        } else {
          items.push(item(relPath, "create-remote"));
        }
        continue;
      }
      if (remoteNote) {
        items.push(item(relPath, "create-local", void 0, remoteFields(remoteNote)));
      }
      continue;
    }
    if (!localNote && !remoteNote) {
      items.push(item(relPath, "forget", "\u4E24\u8FB9\u90FD\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6E05\u7406\u6620\u5C04"));
      continue;
    }
    if (!localNote) {
      if (!remoteNote) {
        items.push(item(relPath, "forget", "\u4E24\u8FB9\u90FD\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6E05\u7406\u6620\u5C04"));
        continue;
      }
      if (input.restoreLocalDeleted) {
        items.push(item(relPath, "create-local", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u4ECE\u8FDC\u7AEF\u6062\u590D\u6700\u65B0\u5185\u5BB9", remoteFields(remoteNote)));
        continue;
      }
      const remoteState2 = await checkRemoteChanged(input, record, remoteNote);
      if (remoteState2.changed) {
        items.push(
          conflictItem(
            relPath,
            state,
            "\u672C\u5730\u5DF2\u5220\u9664\u3001\u8FDC\u7AEF\u88AB\u4FEE\u6539\uFF1A\u4E3A\u907F\u514D\u4E22\u5185\u5BB9\uFF0C\u672A\u81EA\u52A8\u5904\u7406",
            { ...remoteFields(remoteNote), fileToken: record.fileToken },
            "",
            remoteState2.hash ?? ""
          )
        );
      } else if (input.propagateLocalDelete) {
        items.push(
          item(relPath, "delete-remote", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u5220\u9664\u8FDC\u7AEF\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09", {
            ...remoteFields(remoteNote),
            fileToken: record.fileToken
          })
        );
      } else {
        items.push(item(relPath, "local-deleted", "\u672C\u5730\u5DF2\u5220\u9664\u3001\u8FDC\u7AEF\u672A\u53D8\uFF08\u672A\u81EA\u52A8\u5220\u9664\u8FDC\u7AEF\uFF09", remoteFields(remoteNote)));
      }
      continue;
    }
    if (!remoteNote) {
      const localChanged2 = await isLocalChanged(input, record, localNote);
      if (!localChanged2) {
        if (input.propagateRemoteDelete) {
          items.push(item(relPath, "delete-local", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u4E14\u672C\u5730\u672A\u53D8\uFF0C\u6309\u8BBE\u7F6E\u628A\u672C\u5730\u7B14\u8BB0\u79FB\u8FDB .trash", {
            fileToken: record.fileToken,
            localSize: localNote.size,
            localMtime: localNote.mtime
          }));
        } else {
          items.push(item(relPath, "remote-deleted", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u3001\u672C\u5730\u672A\u53D8\uFF08\u672A\u81EA\u52A8\u5220\u9664\u672C\u5730\uFF09"));
        }
      } else if (input.recreateRemoteIfDeleted) {
        items.push(item(relPath, "create-remote", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u4F46\u672C\u5730\u6709\u4FEE\u6539\uFF0C\u6309\u8BBE\u7F6E\u91CD\u65B0\u4E0A\u4F20"));
      } else {
        items.push(item(relPath, "remote-deleted", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u3001\u672C\u5730\u6709\u4FEE\u6539\uFF1A\u4E3A\u907F\u514D\u8BEF\u6062\u590D\uFF0C\u672A\u81EA\u52A8\u91CD\u5EFA"));
      }
      continue;
    }
    if (localNote.size === 0) {
      items.push(item(relPath, "empty-local", "\u7A7A\u6587\u4EF6\u4E0D\u53C2\u4E0E\u540C\u6B65", remoteFields(remoteNote)));
      continue;
    }
    const localChanged = await isLocalChanged(input, record, localNote);
    const remoteState = await checkRemoteChanged(input, record, remoteNote);
    const remoteChanged = remoteState.changed;
    if (!localChanged && !remoteChanged) {
      items.push(item(relPath, "skip"));
      continue;
    }
    if (localChanged && !remoteChanged) {
      items.push(item(relPath, "push", void 0, remoteFields(remoteNote)));
      continue;
    }
    if (!localChanged && remoteChanged) {
      items.push(item(relPath, "pull", void 0, { ...remoteFields(remoteNote), localSize: localNote.size, localMtime: localNote.mtime }));
      continue;
    }
    const [localHash, remoteHash] = await Promise.all([input.hashLocal(relPath), input.hashRemote(remoteNote.entry.objToken)]);
    if (localHash === remoteHash) {
      items.push(item(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u66F4\u65B0\u57FA\u7EBF", { ...remoteFields(remoteNote), localHash, remoteHash }));
      continue;
    }
    if (localHash === record.baseHash) {
      items.push(
        item(relPath, "pull", "\u672C\u5730\u5185\u5BB9\u672A\u53D8\uFF0C\u8FDC\u7AEF\u624D\u662F\u65B0\u7248\u672C", {
          ...remoteFields(remoteNote),
          localHash,
          remoteHash,
          localSize: localNote.size,
          localMtime: localNote.mtime
        })
      );
      continue;
    }
    if (remoteHash === record.baseHash) {
      items.push(item(relPath, "push", "\u8FDC\u7AEF\u5185\u5BB9\u672A\u53D8\uFF0C\u672C\u5730\u624D\u662F\u65B0\u7248\u672C", { ...remoteFields(remoteNote), localHash, remoteHash }));
      continue;
    }
    items.push(
      conflictItem(relPath, state, "\u4E24\u8FB9\u90FD\u6539\u8FC7\u4E14\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", remoteFields(remoteNote), localHash, remoteHash)
    );
  }
  for (const entry of items) {
    const note = local.get(entry.relPath);
    if (!note || entry.action === "skip")
      continue;
    entry.localSize = note.size;
    entry.localMtime = note.mtime;
    entry.localHash = await input.hashLocal(entry.relPath);
  }
  return {
    items,
    counts: summarize(items),
    localNoteCount: local.size,
    remoteNoteCount: remote.size
  };
}
async function isLocalChanged(input, record, localNote) {
  if (record.localSize === localNote.size && record.localMtime === localNote.mtime && record.baseHash) {
    return false;
  }
  const hash = await input.hashLocal(localNote.relPath);
  return hash !== record.baseHash;
}
async function checkRemoteChanged(input, record, remoteNote) {
  if (record.remoteModifiedTime && remoteNote.modifiedTime && record.remoteModifiedTime === remoteNote.modifiedTime) {
    return { changed: false };
  }
  const hash = await input.hashRemote(remoteNote.entry.objToken);
  return { changed: hash !== record.baseHash, hash };
}

// src/sync/engine.ts
init_types();
function parseTokenFromInput(input) {
  const value = input.trim();
  if (!value)
    return "";
  if (!/^https?:\/\//i.test(value))
    return value;
  try {
    const url = new URL(value);
    const segments = url.pathname.split("/").filter(Boolean);
    return segments.length > 0 ? segments[segments.length - 1] : value;
  } catch {
    return value;
  }
}
var SyncEngine = class {
  constructor(deps) {
    this.deps = deps;
    this.syncing = false;
  }
  isSyncing() {
    return this.syncing;
  }
  createClient() {
    return new FeishuClient((force) => this.deps.auth.getToken(force), this.deps.logger);
  }
  async listSpaces() {
    const client = this.createClient();
    return listSpaces(client);
  }
  /** 二开：按节点令牌解析知识库节点（添加知识库向导用）。 */
  async resolveWikiNode(token) {
    return getNodeByToken(this.createClient(), token, "wiki");
  }
  async run(options) {
    if (this.syncing)
      throw new Error("\u5DF2\u6709\u540C\u6B65\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
    this.syncing = true;
    try {
      return await this.runInternal(options);
    } finally {
      this.syncing = false;
    }
  }
  async runInternal(options) {
    const settings = this.deps.getSettings();
    validateSettings(settings);
    let spaceId = parseTokenFromInput(settings.spaceId);
    let rootNodeToken = parseTokenFromInput(settings.rootNodeToken) || void 0;
    const client = this.createClient();
    const logger = this.deps.logger;
    if (options.preApprovedPlan)
      assertPlanCurrent(options.preApprovedPlan, settings);
    if (rootNodeToken) {
      const resolved = await resolveWikiRoot(client, rootNodeToken);
      if (resolved) {
        if (spaceId !== resolved.spaceId) {
          logger.info(`\u6309\u6839\u8282\u70B9\u81EA\u52A8\u5207\u6362\u77E5\u8BC6\u7A7A\u95F4\uFF1A${spaceId || "\u672A\u8BBE\u7F6E"} -> ${resolved.spaceId}`);
          spaceId = resolved.spaceId;
          settings.spaceId = resolved.spaceId;
          await this.deps.saveSettings();
        }
        if (rootNodeToken !== resolved.nodeToken) {
          logger.info("\u6839\u8282\u70B9\u662F\u5FEB\u6377\u65B9\u5F0F\uFF0C\u5DF2\u6539\u7528\u5176\u539F\u59CB\u77E5\u8BC6\u5E93\u8282\u70B9");
          rootNodeToken = resolved.nodeToken;
        }
      } else {
        logger.debug("\u6839\u8282\u70B9\u67E5\u8BE2\u6CA1\u6709\u8FD4\u56DE\u7A7A\u95F4\u4FE1\u606F\uFF0C\u7EE7\u7EED\u4F7F\u7528\u8BBE\u7F6E\u91CC\u7684 space_id");
      }
    }
    if (!spaceId)
      throw new Error("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u77E5\u8BC6\u5E93 space_id\uFF0C\u6216\u63D0\u4F9B\u53EF\u8BBF\u95EE\u7684 /wiki/ \u6839\u8282\u70B9\u94FE\u63A5");
    const filter = new PathFilter(settings.excludePatterns);
    if (prepareTarget(settings, spaceId, rootNodeToken ?? "", "md")) {
      logger.warn("\u540C\u6B65\u76EE\u6807\u6216\u6A21\u5F0F\u5DF2\u53D8\u66F4\uFF0C\u5DF2\u6E05\u7A7A\u65E7\u6620\u5C04\uFF0C\u672C\u8F6E\u6309\u9996\u6B21\u5BF9\u63A5\u5224\u5B9A");
    }
    try {
      let plan;
      if (options.preApprovedPlan) {
        plan = filterPlan(options.preApprovedPlan, options.mode);
      } else {
        if (!rootNodeToken && !settings.state.folders[""]?.nodeToken) {
          const title = settings.rootPageTitle.trim() || this.deps.app.vault.getName();
          try {
            const topLevel = await listNodes(client, spaceId);
            const found = topLevel.find((node) => node.title === title && node.obj_type !== "file");
            if (found?.node_token) {
              settings.state.folders[""] = { nodeToken: found.node_token };
              logger.info(`\u8BC6\u522B\u5230\u5DF2\u6709\u7684\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762\u300C${title}\u300D\uFF0C\u590D\u7528\u5B83\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0`);
            }
          } catch (error) {
            throw new Error(`\u8BFB\u53D6\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762\u5931\u8D25\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65\u4EE5\u907F\u514D\u91CD\u590D\u521B\u5EFA\uFF1A${String(error)}`);
          }
        }
        options.onProgress?.("\u626B\u63CF\u672C\u5730\u7B14\u8BB0\u2026");
        const local = scanLocalNotes(this.deps.app, filter, settings.localFolder);
        validateLocalPaths(local.keys(), settings);
        options.onProgress?.("\u8BFB\u53D6\u98DE\u4E66\u77E5\u8BC6\u5E93\u8282\u70B9\u6811\u2026");
        const skippedNonMarkdown = [];
        const tree = await walkWikiTree(client, spaceId, rootNodeToken, {
          rootContainerNode: settings.state.folders[""]?.nodeToken,
          onProgress: (visited) => {
            if (visited % 50 === 0)
              options.onProgress?.(`\u8BFB\u53D6\u98DE\u4E66\u77E5\u8BC6\u5E93\u8282\u70B9\u6811\u2026\uFF08\u5DF2\u89C1 ${visited} \u4E2A\u8282\u70B9\uFF09`);
          },
          onSkippedNonMarkdown: (node) => skippedNonMarkdown.push(node)
        });
        const unsyncedCounts = /* @__PURE__ */ new Map();
        for (const group of countUnsyncedLeafNodes(tree, ["file"])) {
          unsyncedCounts.set(group.objType, group.count);
        }
        if (skippedNonMarkdown.length > 0) {
          unsyncedCounts.set("file", (unsyncedCounts.get("file") ?? 0) + skippedNonMarkdown.length);
        }
        const unsynced = [...unsyncedCounts.entries()].map(([objType, count]) => ({ objType, count })).sort((a, b) => b.count - a.count);
        const remote = /* @__PURE__ */ new Map();
        const seenPaths = /* @__PURE__ */ new Map();
        for (const entry of tree) {
          if (entry.objType !== "file")
            continue;
          if (entry.relDir && filter.isExcluded(entry.relDir))
            continue;
          const raw = joinPath(entry.relDir, entry.title);
          const remoteRelPath = settings.folderMode === "flat" ? raw.split(settings.flatSeparator).join("/") : raw;
          const relPath = prefixLocalPath(settings.localFolder, remoteRelPath);
          if (filter.isExcluded(relPath))
            continue;
          assertSafeVaultPath(relPath);
          if (relPath.split("/").some((segment) => segment === ".." || segment === "." || segment === "")) {
            logger.warn(`\u8FDC\u7AEF\u6807\u9898\u5305\u542B\u975E\u6CD5\u8DEF\u5F84\u7247\u6BB5\uFF0C\u5DF2\u8DF3\u8FC7\uFF1A${raw}`);
            continue;
          }
          const normalized = relPath.normalize("NFC").toLowerCase();
          const clash = seenPaths.get(normalized);
          if (clash === relPath) {
            throw new Error(`\u8FDC\u7AEF\u5B58\u5728\u591A\u4E2A\u540C\u540D\u8282\u70B9\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65\uFF0C\u8BF7\u5148\u5728\u77E5\u8BC6\u5E93\u4E2D\u5904\u7406\uFF1A${relPath}`);
          }
          if (clash && clash !== relPath) {
            throw new Error(`\u8FDC\u7AEF\u8DEF\u5F84\u5B58\u5728\u5927\u5C0F\u5199\u6216 Unicode \u6B67\u4E49\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65\uFF1A${relPath} / ${clash}`);
          }
          seenPaths.set(normalized, relPath);
          remote.set(relPath, { relPath, entry });
        }
        const modifiedTimes = /* @__PURE__ */ new Map();
        if (remote.size > 0) {
          options.onProgress?.("\u8BFB\u53D6\u8FDC\u7AEF\u5143\u6570\u636E\u2026");
          const tokens = Array.from(remote.values()).map((note) => note.entry.objToken);
          try {
            const metas = await batchQueryMetas(client, tokens);
            for (const [token, meta] of metas) {
              if (meta.modifiedTime)
                modifiedTimes.set(token, meta.modifiedTime);
            }
          } catch (error) {
            logger.warn(`\u6279\u91CF\u8BFB\u53D6\u8FDC\u7AEF\u5143\u6570\u636E\u5931\u8D25\uFF0C\u5C06\u9010\u6587\u4EF6\u6821\u9A8C\u5185\u5BB9\uFF1A${String(error)}`);
          }
        }
        for (const note of remote.values()) {
          note.modifiedTime = modifiedTimes.get(note.entry.objToken);
        }
        const localHashCache = /* @__PURE__ */ new Map();
        const remoteHashCache = /* @__PURE__ */ new Map();
        plan = await buildPlan({
          state: settings.state,
          local,
          remote,
          isExcluded: (relPath) => filter.isExcluded(relPath),
          recreateRemoteIfDeleted: settings.recreateRemoteIfDeleted,
          propagateLocalDelete: settings.propagateLocalDelete,
          propagateRemoteDelete: settings.propagateRemoteDelete,
          restoreLocalDeleted: settings.restoreLocalDeleted,
          hashLocal: async (relPath) => {
            const cached = localHashCache.get(relPath);
            if (cached)
              return cached;
            const bytes = await readLocalBytes(this.deps.app, relPath);
            const hash = await sha256Hex(bytes);
            localHashCache.set(relPath, hash);
            return hash;
          },
          hashRemote: async (fileToken) => {
            const cached = remoteHashCache.get(fileToken);
            if (cached)
              return cached;
            const bytes = await downloadFile(client, fileToken);
            const hash = await sha256Hex(bytes);
            remoteHashCache.set(fileToken, hash);
            return hash;
          }
        });
        plan.unsynced = unsynced.length > 0 ? unsynced : void 0;
        plan = filterPlan(plan, options.mode);
      }
      plan = deferDeletes(plan, options.allowDeletes);
      plan.settingsFingerprint = planFingerprint(settings);
      if (options.dryRun) {
        return { plan, report: [], executed: false };
      }
      let allowPush = options.mode !== "pull";
      const allowPull = options.mode !== "push";
      let planForRun = plan;
      if (options.confirm) {
        const decision = await options.confirm(plan);
        if (decision === "cancel")
          return { plan, report: [], executed: false };
        if (decision === "pull-only") {
          allowPush = false;
          planForRun = filterPlan(plan, "pull");
        }
      }
      assertPlanCurrent(plan, settings);
      try {
        const report = await executePlan(
          planForRun,
          {
            app: this.deps.app,
            client,
            settings,
            state: settings.state,
            logger,
            spaceId,
            rootNodeToken
          },
          {
            allowPush,
            allowPull,
            isEditorDirty: (relPath) => isEditorDirty(this.deps.app, relPath),
            onProgress: (message, done, total) => options.onProgress?.(`${message}\uFF08${done}/${total}\uFF09`)
          }
        );
        return { plan: planForRun, report, executed: true };
      } finally {
        await this.deps.saveSettings();
      }
    } catch (error) {
      await this.deps.saveSettings();
      throw error;
    }
  }
};

// src/feishu/docs.ts
var CREATE_EXTRA_PARAM = '{"open_create_async":true}';
var FETCH_EXTRA_PARAM = '{"enable_user_cite_reference_map":true,"include_comments":true,"return_html5_block_data":true}';
var ASYNC_MAX_WAIT_MS = 10 * 60 * 1e3;
var ASYNC_DEFAULT_POLL_MS = 3e3;
var ASYNC_MIN_POLL_MS = 100;
var ASYNC_MAX_POLL_MS = 1e4;
function sleep2(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
function readString2(source, key) {
  const value = source?.[key];
  if (typeof value === "string" && value)
    return value;
  if (typeof value === "number")
    return String(value);
  return void 0;
}
function escapeTitleText(title) {
  return title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&#34;").replace(/'/g, "&#39;").replace(/\t/g, "&#x9;").replace(/\n/g, "&#xA;").replace(/\r/g, "&#xD;");
}
function buildMarkdownContent(title, markdown) {
  const tag = `<title>${escapeTitleText(title.trim())}</title>`;
  return markdown === "" ? tag : `${tag}
${encodeFeishuMath(markdown)}`;
}
function warningsText(data) {
  const warnings = data?.warnings;
  if (!Array.isArray(warnings) || warnings.length === 0)
    return "";
  return `\uFF1B\u670D\u52A1\u7AEF warnings\uFF1A${warnings.map((item3) => String(item3)).join(" / ")}`;
}
function assertOperationSucceeded(endpoint, data) {
  if (typeof data?.result === "string" && data.result.toLowerCase() === "failed") {
    throw new FeishuError(`docs_ai ${endpoint} \u8FD4\u56DE result=failed${warningsText(data)}`, { endpoint });
  }
}
function pollInterval(pollAfterMs) {
  if (!pollAfterMs || pollAfterMs <= 0)
    return ASYNC_DEFAULT_POLL_MS;
  return Math.min(ASYNC_MAX_POLL_MS, Math.max(ASYNC_MIN_POLL_MS, pollAfterMs));
}
function decodeTaskResult(endpoint, task) {
  const raw = task.result?.create_document;
  if (typeof raw !== "string" || raw.trim() === "") {
    throw new FeishuError(`docs_ai ${endpoint} \u7684\u5F02\u6B65\u4EFB\u52A1\u6210\u529F\u4F46\u7F3A\u5C11 result.create_document`, { endpoint });
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object")
      throw new Error("\u4E0D\u662F JSON \u5BF9\u8C61");
    return parsed;
  } catch (error) {
    throw new FeishuError(`docs_ai ${endpoint} \u7684 result.create_document \u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${String(error)}`, { endpoint });
  }
}
async function waitForAsyncTask(client, task, options) {
  const taskId = (task.task_id ?? "").trim();
  if (!taskId) {
    throw new FeishuError(`docs_ai ${options.endpoint} \u8FD4\u56DE\u4E86\u6CA1\u6709 task_id \u7684\u5F02\u6B65\u4EFB\u52A1`, { endpoint: options.endpoint });
  }
  const path = `/open-apis/docs_ai/v1/async_tasks/${pathSegment(taskId)}`;
  const deadline = Date.now() + ASYNC_MAX_WAIT_MS;
  let current = task;
  let delay = 0;
  let polls = 0;
  for (; ; ) {
    const status = (current.status ?? "").trim().toLowerCase();
    if (status === "succeeded")
      return decodeTaskResult(options.endpoint, current);
    if (status === "failed" || status === "expired") {
      const code = current.failure?.code ? `\uFF08code: ${current.failure.code}\uFF09` : "";
      const message = current.failure?.message || status;
      throw new FeishuError(`docs_ai \u6587\u6863\u5904\u7406\u5931\u8D25\uFF1A${message}${code}`, { endpoint: path });
    }
    if (status !== "" && status !== "processing") {
      throw new FeishuError(`docs_ai ${path} \u8FD4\u56DE\u4E86\u672A\u77E5\u4EFB\u52A1\u72B6\u6001 ${current.status}`, { endpoint: path });
    }
    if (Date.now() >= deadline) {
      throw new FeishuError(`docs_ai \u7B49\u5F85\u6587\u6863\u5904\u7406\u8D85\u8FC7 ${Math.round(ASYNC_MAX_WAIT_MS / 6e4)} \u5206\u949F\uFF0C\u8BF7\u7A0D\u540E\u7528\u300C\u53D6\u56DE\u300D\u91CD\u8BD5`, {
        endpoint: path
      });
    }
    if (delay > 0)
      await sleep2(delay);
    polls += 1;
    options.onProgress?.(`\u7B49\u5F85\u98DE\u4E66\u5904\u7406\u6587\u6863\uFF08\u7B2C ${polls} \u6B21\u8F6E\u8BE2\uFF09\u2026`);
    const data = await client.json("GET", path);
    const next = data?.task;
    if (!next)
      throw new FeishuError(`docs_ai ${path} \u7684\u54CD\u5E94\u91CC\u6CA1\u6709 task`, { endpoint: path });
    const returnedId = (next.task_id ?? "").trim();
    if (returnedId && returnedId !== taskId) {
      throw new FeishuError(`docs_ai ${path} \u8FD4\u56DE\u7684 task_id \u4E0E\u8BF7\u6C42\u4E0D\u4E00\u81F4`, { endpoint: path });
    }
    current = next;
    delay = pollInterval(current.poll_after_ms);
  }
}
async function createDocumentFromMarkdown(client, options) {
  const title = options.title.trim();
  if (!title)
    throw new Error("\u521B\u5EFA\u6587\u6863\u9700\u8981\u975E\u7A7A\u6807\u9898");
  const path = "/open-apis/docs_ai/v1/documents";
  const body = {
    format: "markdown",
    content: buildMarkdownContent(title, options.markdown),
    extra_param: CREATE_EXTRA_PARAM
  };
  if (options.parentToken)
    body.parent_token = options.parentToken;
  options.onProgress?.("\u521B\u5EFA\u98DE\u4E66\u6587\u6863\u2026");
  const initial = await client.json("POST", path, { body });
  assertOperationSucceeded(path, initial);
  const taskId = (initial?.task?.task_id ?? "").trim();
  const ready = taskId ? await waitForAsyncTask(client, initial.task, { endpoint: path, onProgress: options.onProgress }) : initial;
  assertOperationSucceeded(path, ready);
  const created = ready?.document;
  const asRecord2 = ready;
  const documentId = readString2(created, "document_id") ?? readString2(asRecord2, "document_id");
  if (!documentId) {
    throw new FeishuError(`docs_ai \u521B\u5EFA\u6587\u6863\u6210\u529F\u4F46\u6CA1\u6709\u8FD4\u56DE document_id`, { endpoint: path });
  }
  return {
    documentId,
    url: readString2(created, "url") ?? readString2(asRecord2, "url"),
    newBlocks: readNewBlocks(ready),
    revisionId: readRevisionId(ready)
  };
}
async function updateDocumentFromMarkdown(client, documentId, options) {
  const id = documentId.trim();
  if (!id)
    throw new Error("\u66F4\u65B0\u6587\u6863\u9700\u8981 document_id");
  const path = `/open-apis/docs_ai/v1/documents/${pathSegment(id)}`;
  const content = options.includeTitle === false ? encodeFeishuMath(options.markdown) : buildMarkdownContent(options.title, options.markdown);
  const data = await client.json("PUT", path, {
    body: { format: "markdown", command: "overwrite", revision_id: -1, content }
  });
  assertOperationSucceeded(path, data);
  return { newBlocks: readNewBlocks(data), revisionId: readRevisionId(data) };
}
async function fetchDocumentMarkdown(client, documentId) {
  const id = documentId.trim();
  if (!id)
    throw new Error("\u53D6\u56DE\u6587\u6863\u9700\u8981 document_id");
  const path = `/open-apis/docs_ai/v1/documents/${pathSegment(id)}/fetch`;
  const data = await client.json("POST", path, {
    body: {
      format: "markdown",
      extra_param: FETCH_EXTRA_PARAM,
      // CLI 默认 --detail simple：不导出 block id / 样式属性
      export_option: { export_block_id: false, export_style_attrs: false, export_cite_extra_data: false }
    }
  });
  const content = data?.document?.content;
  if (typeof content !== "string") {
    throw new FeishuError(`docs_ai \u53D6\u56DE\u6587\u6863 ${id} \u7684\u54CD\u5E94\u91CC\u6CA1\u6709 document.content`, { endpoint: path });
  }
  return content;
}

// src/sync/docPlanner.ts
init_types();
function documentTitleFor(relPath, settings) {
  const name = basenameOf(relPath).replace(/\.md$/i, "");
  if (settings.folderMode !== "flat")
    return name;
  const dir = stripLocalFolder(settings.localFolder ?? "", dirnameOf(relPath));
  if (!dir)
    return name;
  return `${dir.split("/").join(settings.flatSeparator)}${settings.flatSeparator}${name}`;
}
function uniqueDocumentTitle(title, taken) {
  if (!taken.has(title))
    return { title, renamed: false };
  let candidate = `${title} (note)`;
  let index = 2;
  while (taken.has(candidate)) {
    candidate = `${title} (note ${index})`;
    index += 1;
  }
  return { title: candidate, renamed: true };
}
function illegalSegments(relPath) {
  return relPath.split("/").some((segment) => segment === ".." || segment === "." || segment === "");
}
function deriveRelPath(entry, options, warnings, containerDoc = false) {
  if (options.folderMode === "flat") {
    const relPath2 = prefixLocalPath(options.localFolder ?? "", `${entry.title.split(options.flatSeparator).join("/")}.md`);
    if (illegalSegments(relPath2)) {
      warnings.push(`\u8FDC\u7AEF\u6807\u9898\u91CC\u7684\u8DEF\u5F84\u7247\u6BB5\u975E\u6CD5\uFF0C\u5DF2\u8DF3\u8FC7\uFF1A${entry.title}`);
      return void 0;
    }
    return relPath2;
  }
  const baseDir = containerDoc ? joinPath(entry.relDir, entry.title) : entry.relDir;
  const relPath = prefixLocalPath(options.localFolder ?? "", joinPath(baseDir, `${entry.title.replace(/\.md$/i, "")}.md`));
  if (illegalSegments(relPath)) {
    warnings.push(`\u8FDC\u7AEF\u6807\u9898\u5305\u542B\u975E\u6CD5\u8DEF\u5F84\u7247\u6BB5\uFF0C\u5DF2\u8DF3\u8FC7\uFF1A${entry.title}`);
    return void 0;
  }
  return relPath;
}
function buildDocRemoteIndex(options) {
  const warnings = [];
  const containerTokens = /* @__PURE__ */ new Set();
  for (const folder of Object.values(options.state.folders)) {
    if (folder.nodeToken)
      containerTokens.add(folder.nodeToken);
  }
  if (options.rootContainerNode)
    containerTokens.add(options.rootContainerNode);
  const parentTokens = /* @__PURE__ */ new Set();
  for (const entry of options.entries) {
    if (entry.parentNodeToken)
      parentTokens.add(entry.parentNodeToken);
  }
  for (const entry of options.entries) {
    if (entry.objType === "file")
      continue;
    if (entry.nodeToken === options.rootDocumentNode)
      continue;
    if (containerTokens.has(entry.nodeToken) || parentTokens.has(entry.nodeToken))
      containerTokens.add(entry.nodeToken);
  }
  const containers = /* @__PURE__ */ new Map();
  const containerTitles = /* @__PURE__ */ new Set();
  for (const entry of options.entries) {
    if (entry.nodeToken === options.rootDocumentNode)
      continue;
    if (!containerTokens.has(entry.nodeToken))
      continue;
    const remoteRelDir = entry.nodeToken === options.rootContainerNode ? "" : joinPath(entry.relDir, entry.title);
    const relDir = prefixLocalPath(options.localFolder ?? "", remoteRelDir);
    if (options.folderMode === "nodes" && !containers.has(relDir)) {
      containers.set(relDir, { nodeToken: entry.nodeToken, title: entry.title, parentNodeToken: entry.parentNodeToken });
    }
    containerTitles.add(entry.title);
  }
  const knownDocumentPaths = /* @__PURE__ */ new Map();
  for (const [relPath, record] of Object.entries(options.state.docRecords)) {
    knownDocumentPaths.set(record.documentId, relPath);
  }
  const notes = /* @__PURE__ */ new Map();
  for (const entry of options.entries) {
    if (entry.objType !== "docx")
      continue;
    const isContainerDoc = containerTokens.has(entry.nodeToken) && entry.nodeToken !== options.rootDocumentNode;
    const containerUnverified = isContainerDoc && !knownDocumentPaths.has(entry.objToken);
    const relPath = knownDocumentPaths.get(entry.objToken) ?? deriveRelPath(entry, options, warnings, isContainerDoc);
    if (!relPath)
      continue;
    assertSafeVaultPath(relPath);
    if (options.isExcluded(relPath))
      continue;
    const note = {
      relPath,
      documentId: entry.objToken,
      nodeToken: entry.nodeToken,
      parentNodeToken: entry.parentNodeToken,
      title: entry.title
    };
    if (containerUnverified)
      note.containerUnverified = true;
    notes.set(relPath, note);
  }
  return { notes, containers, containerTitles, warnings };
}
function resolveDocNotePathClashes(notes) {
  const warnings = [];
  const seenPaths = /* @__PURE__ */ new Map();
  for (const note of [...notes.values()]) {
    const normalized = note.relPath.normalize("NFC").toLowerCase();
    const clash = seenPaths.get(normalized);
    if (clash === void 0) {
      seenPaths.set(normalized, note.relPath);
      continue;
    }
    notes.delete(note.relPath);
    if (clash === note.relPath) {
      warnings.push(`\u8FDC\u7AEF\u5B58\u5728\u591A\u4E2A\u540C\u540D\u6587\u6863\uFF0C\u53EA\u5904\u7406\u5176\u4E2D\u4E00\u4E2A\uFF1A${note.relPath}`);
    } else {
      warnings.push(`\u8FDC\u7AEF\u5B58\u5728\u4EC5\u5927\u5C0F\u5199\u6216 Unicode \u5F62\u5F0F\u4E0D\u540C\u7684\u540C\u540D\u6587\u6863\uFF0C\u5DF2\u8DF3\u8FC7\u5176\u4E2D\u4E00\u4E2A\uFF1A${note.relPath}\uFF08\u4E0E ${clash} \u51B2\u7A81\uFF09`);
    }
  }
  return warnings;
}
function isEmptyDocumentMarkdown(text, title) {
  const body = text.replace(/<title>[\s\S]*?<\/title>/g, "").trim();
  if (body.length === 0)
    return true;
  if (title) {
    const first = body.split("\n", 1)[0] ?? "";
    const heading = /^#\s+(.*?)\s*$/.exec(first);
    if (heading && sanitizeVaultSegment(heading[1].trim()) === sanitizeVaultSegment(title.trim())) {
      const rest = body.split("\n").slice(1).join("\n").trim();
      if (rest.length === 0)
        return true;
    }
  }
  return false;
}
async function pruneEmptyContainerNotes(options) {
  const { notes, state, modifyTimes, cache, fetcher } = options;
  for (const note of [...notes.values()]) {
    if (!note.containerUnverified)
      continue;
    const cachedTime = state.docEmptyContainers?.[note.documentId];
    const currentTime = modifyTimes.get(note.documentId);
    if (cachedTime !== void 0 && currentTime !== void 0 && cachedTime === currentTime) {
      notes.delete(note.relPath);
      continue;
    }
    if (cachedTime === null) {
      notes.delete(note.relPath);
      continue;
    }
    let fetched = cache.fetched.get(note.documentId);
    if (fetched === void 0) {
      fetched = await fetcher(note.documentId);
      cache.fetched.set(note.documentId, fetched);
      cache.fetchCount += 1;
    }
    if (isEmptyDocumentMarkdown(fetched, note.title)) {
      if (currentTime !== void 0) {
        state.docEmptyContainers ??= {};
        state.docEmptyContainers[note.documentId] = currentTime;
      }
      notes.delete(note.relPath);
    } else {
      if (state.docEmptyContainers)
        delete state.docEmptyContainers[note.documentId];
      delete note.containerUnverified;
    }
  }
}
function createDocPlanCache() {
  return {
    localText: /* @__PURE__ */ new Map(),
    localHash: /* @__PURE__ */ new Map(),
    fetched: /* @__PURE__ */ new Map(),
    fetchedHash: /* @__PURE__ */ new Map(),
    pulled: /* @__PURE__ */ new Map(),
    fetchCount: 0
  };
}
function item2(relPath, action, reason, extra = {}) {
  return { relPath, action, reason, parentDir: dirnameOf(relPath), ...extra };
}
function conflictItem2(relPath, state, reason, extra, localHash, remoteHash) {
  const previous = state.conflicts[relPath];
  const duplicate = !!previous && previous.remoteHash === remoteHash && previous.localHash === localHash;
  return item2(relPath, "conflict", duplicate ? "\u4E0E\u4E0A\u6B21\u76F8\u540C\u7684\u51B2\u7A81\uFF0C\u672A\u91CD\u590D\u751F\u6210\u526F\u672C" : reason, {
    ...extra,
    localHash,
    remoteHash,
    duplicateConflict: duplicate
  });
}
async function readLocalCached(input, relPath) {
  const cached = input.cache.localText.get(relPath);
  if (cached !== void 0)
    return cached;
  const text = await input.readLocal(relPath);
  input.cache.localText.set(relPath, text);
  return text;
}
async function hashLocalCached(input, relPath) {
  const cached = input.cache.localHash.get(relPath);
  if (cached !== void 0)
    return cached;
  const hash = await input.hashText(await readLocalCached(input, relPath));
  input.cache.localHash.set(relPath, hash);
  return hash;
}
async function fetchCached(input, documentId) {
  const cached = input.cache.fetched.get(documentId);
  if (cached !== void 0)
    return cached;
  input.cache.fetchCount += 1;
  const text = await input.fetchMarkdown(documentId);
  input.cache.fetched.set(documentId, text);
  return text;
}
async function remoteChangedState(input, record, documentId, verifyContent = false) {
  const metaTime = input.remoteModifiedTimes.get(documentId);
  if (!verifyContent && !input.verifyRemoteByContent && record.remoteModifiedTime) {
    if (metaTime !== void 0 && metaTime === record.remoteModifiedTime)
      return { changed: false, metaTime };
  }
  const hash = await fetchedHash(input, documentId);
  return { changed: hash !== record.baseRemoteHash, hash, metaTime };
}
async function fetchedHash(input, documentId) {
  const cached = input.cache.fetchedHash.get(documentId);
  if (cached !== void 0)
    return cached;
  const hash = await input.hashFetched(await fetchCached(input, documentId));
  input.cache.fetchedHash.set(documentId, hash);
  return hash;
}
async function pulledContent(input, relPath, remoteNote, localNote) {
  const cached = input.cache.pulled.get(relPath);
  if (cached !== void 0)
    return cached;
  const fetched = await fetchCached(input, remoteNote.documentId);
  const localText = localNote ? await readLocalCached(input, relPath) : "";
  const pulled = applyRules(
    "toObsidian",
    fetched,
    { relPath, documentTitle: documentTitleFor(relPath, input.settings), localContent: localText },
    input.rules
  );
  input.cache.pulled.set(relPath, pulled);
  return pulled;
}
async function isLocalChanged2(input, record, localNote) {
  if (record.localSize === localNote.size && record.localMtime === localNote.mtime && record.baseLocalHash) {
    return false;
  }
  const hash = await hashLocalCached(input, localNote.relPath);
  return hash !== record.baseLocalHash;
}
async function buildDocPlan(input) {
  const { state, local, remote } = input;
  const items = [];
  const fingerprint = publishRulesFingerprint(input.rules);
  const warnings = [];
  const relPaths = /* @__PURE__ */ new Set([...local.keys(), ...remote.notes.keys(), ...Object.keys(state.docRecords)]);
  for (const relPath of Array.from(relPaths).sort()) {
    if (input.isExcluded(relPath))
      continue;
    const localNote = local.get(relPath);
    const remoteNote = remote.notes.get(relPath);
    const record = state.docRecords[relPath];
    if (localNote && ruleEnabled(input.rules, "toFeishu", "source-format-diagnostics")) {
      for (const message of sourceFormatWarnings(await readLocalCached(input, relPath)))
        warnings.push({ relPath, message });
    }
    const remoteFields2 = remoteNote ? { remoteTitle: remoteNote.title, nodeToken: remoteNote.nodeToken, documentId: remoteNote.documentId } : {};
    if (input.forcePush && localNote && localNote.size > 0) {
      items.push(
        item2(relPath, remoteNote ? "push" : "create-remote", "\u5F3A\u5236\u91CD\u63A8\uFF1A\u5FFD\u7565\u57FA\u7EBF", {
          ...remoteFields2,
          remoteHash: remoteNote ? await fetchedHash(input, remoteNote.documentId) : void 0,
          localSize: localNote.size,
          localMtime: localNote.mtime
        })
      );
      continue;
    }
    if (!record) {
      if (localNote && remoteNote) {
        const [pulled2, localText2, localHash2, hash2] = await Promise.all([
          pulledContent(input, relPath, remoteNote, localNote),
          readLocalCached(input, relPath),
          hashLocalCached(input, relPath),
          fetchedHash(input, remoteNote.documentId)
        ]);
        const extra2 = { ...remoteFields2, localHash: localHash2, remoteHash: hash2, localSize: localNote.size, localMtime: localNote.mtime };
        if (pulled2 === localText2 || normalizeImagesForCompare(pulled2) === normalizeImagesForCompare(localText2)) {
          items.push(item2(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u5EFA\u7ACB\u6620\u5C04", extra2));
        } else if (input.conflictPolicy === "remote-wins") {
          items.push(
            item2(relPath, "pull", "\u53EA\u8BFB\u6863\uFF1A\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u672C\u5730\u65E7\u7248\u5DF2\u53E6\u5B58\u526F\u672C\uFF09", { ...extra2, backupLocal: true })
          );
        } else {
          items.push(conflictItem2(relPath, state, "\u9996\u6B21\u5BF9\u63A5\uFF1A\u540C\u540D\u6587\u6863\u4E24\u8FB9\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", extra2, localHash2, hash2));
        }
        continue;
      }
      if (localNote) {
        items.push(
          item2(
            relPath,
            "create-remote",
            localNote.size === 0 ? "\u7A7A\u7B14\u8BB0\u5728\u6587\u6863\u6A21\u5F0F\u4E0B\u4E5F\u4F1A\u540C\u6B65\uFF08<title> \u4FDD\u8BC1 content \u975E\u7A7A\uFF09" : void 0
          )
        );
        continue;
      }
      if (remoteNote) {
        items.push(item2(relPath, "create-local", void 0, remoteFields2));
      }
      continue;
    }
    if (!localNote && !remoteNote) {
      items.push(item2(relPath, "forget", "\u4E24\u8FB9\u90FD\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6E05\u7406\u6620\u5C04"));
      continue;
    }
    if (!localNote) {
      if (input.restoreLocalDeleted) {
        items.push(item2(relPath, "create-local", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u4ECE\u8FDC\u7AEF\u6062\u590D\u6700\u65B0\u5185\u5BB9", remoteFields2));
        continue;
      }
      const remoteState2 = await remoteChangedState(input, record, remoteNote.documentId);
      const hash2 = remoteState2.hash ?? record.baseRemoteHash;
      const stamp = remoteState2.metaTime ? { remoteModifiedTime: remoteState2.metaTime } : {};
      if (remoteState2.changed) {
        if (input.conflictPolicy === "remote-wins") {
          items.push(
            item2(relPath, "create-local", "\u53EA\u8BFB\u6863\uFF1A\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u8FDC\u7AEF\u4E3A\u552F\u4E00\u4E8B\u5B9E\u6E90\uFF0C\u6062\u590D\u6700\u65B0\u5185\u5BB9", { ...remoteFields2, remoteHash: hash2 })
          );
        } else {
          items.push(
            conflictItem2(
              relPath,
              state,
              "\u672C\u5730\u5DF2\u5220\u9664\u3001\u8FDC\u7AEF\u88AB\u4FEE\u6539\uFF1A\u4E3A\u907F\u514D\u4E22\u5185\u5BB9\uFF0C\u672A\u81EA\u52A8\u5904\u7406",
              { ...remoteFields2, localHash: "", remoteHash: hash2 },
              "",
              hash2
            )
          );
        }
      } else if (input.propagateLocalDelete) {
        items.push(
          item2(relPath, "delete-remote", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u5220\u9664\u8FDC\u7AEF\u6587\u6863\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09", {
            ...remoteFields2,
            ...stamp
          })
        );
      } else {
        items.push(item2(relPath, "local-deleted", "\u672C\u5730\u5DF2\u5220\u9664\u3001\u8FDC\u7AEF\u672A\u53D8\uFF08\u672A\u81EA\u52A8\u5220\u9664\u8FDC\u7AEF\uFF09", { ...remoteFields2, ...stamp }));
      }
      continue;
    }
    if (!remoteNote) {
      const localChanged2 = await isLocalChanged2(input, record, localNote);
      if (!localChanged2) {
        if (input.propagateRemoteDelete) {
          items.push(
            item2(relPath, "delete-local", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u4E14\u672C\u5730\u672A\u53D8\uFF0C\u6309\u8BBE\u7F6E\u628A\u672C\u5730\u7B14\u8BB0\u79FB\u8FDB .trash", {
              localSize: localNote.size,
              localMtime: localNote.mtime
            })
          );
        } else {
          items.push(item2(relPath, "remote-deleted", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u3001\u672C\u5730\u672A\u53D8\uFF08\u672A\u81EA\u52A8\u5220\u9664\u672C\u5730\uFF09"));
        }
      } else if (input.recreateRemoteIfDeleted) {
        items.push(item2(relPath, "create-remote", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u4F46\u672C\u5730\u6709\u4FEE\u6539\uFF0C\u6309\u8BBE\u7F6E\u91CD\u65B0\u4E0A\u4F20"));
      } else {
        items.push(item2(relPath, "remote-deleted", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u3001\u672C\u5730\u6709\u4FEE\u6539\uFF1A\u4E3A\u907F\u514D\u8BEF\u6062\u590D\uFF0C\u672A\u81EA\u52A8\u91CD\u5EFA"));
      }
      continue;
    }
    const localChanged = await isLocalChanged2(input, record, localNote);
    const rulesChanged = record.publishRulesFingerprint !== fingerprint;
    const remoteState = await remoteChangedState(input, record, remoteNote.documentId, rulesChanged);
    const remoteChanged = remoteState.changed;
    const hash = remoteState.hash;
    const localHash = await hashLocalCached(input, relPath);
    const extra = {
      ...remoteFields2,
      localHash,
      remoteHash: hash,
      localSize: localNote.size,
      localMtime: localNote.mtime,
      remoteModifiedTime: remoteState.metaTime
    };
    if (!localChanged && !remoteChanged) {
      items.push(rulesChanged ? item2(relPath, "push", "\u8F6C\u6362\u89C4\u5219\u5DF2\u66F4\u65B0\uFF1A\u5237\u65B0\u98DE\u4E66\u6392\u7248\uFF0C\u672C\u5730\u6B63\u6587\u4E0D\u53D8", { ...extra, rulesRefresh: true }) : item2(relPath, "skip", void 0, extra));
      continue;
    }
    if (localChanged && !remoteChanged) {
      items.push(item2(relPath, "push", void 0, extra));
      continue;
    }
    if (!localChanged && remoteChanged) {
      items.push(item2(relPath, "pull", void 0, extra));
      continue;
    }
    const [pulled, localText] = await Promise.all([
      pulledContent(input, relPath, remoteNote, localNote),
      readLocalCached(input, relPath)
    ]);
    if (pulled === localText || normalizeImagesForCompare(pulled) === normalizeImagesForCompare(localText)) {
      items.push(item2(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u66F4\u65B0\u57FA\u7EBF", extra));
      continue;
    }
    if (input.conflictPolicy === "remote-wins") {
      items.push(item2(relPath, "pull", "\u53EA\u8BFB\u6863\uFF1A\u4E24\u8FB9\u90FD\u6539\u8FC7\uFF0C\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u672C\u5730\u65E7\u7248\u5DF2\u53E6\u5B58\u526F\u672C\uFF09", { ...extra, backupLocal: true }));
      continue;
    }
    items.push(conflictItem2(relPath, state, "\u4E24\u8FB9\u90FD\u6539\u8FC7\u4E14\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", extra, localHash, hash ?? localHash));
  }
  for (const entry of items) {
    const note = local.get(entry.relPath);
    if (!note || entry.action === "skip")
      continue;
    entry.localSize = note.size;
    entry.localMtime = note.mtime;
    entry.localHash = await hashLocalCached(input, entry.relPath);
  }
  return {
    items,
    counts: summarize(items),
    localNoteCount: local.size,
    remoteNoteCount: remote.notes.size,
    publishRulesFingerprint: fingerprint,
    pullRulesFingerprint: pullRulesFingerprint(input.rules),
    warnings
  };
}

// src/sync/docExecutor.ts
var import_obsidian8 = require("obsidian");

// src/convert/whiteboard.ts
function num(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function textOf(node) {
  const raw = node.text;
  if (typeof raw === "string")
    return raw;
  if (raw && typeof raw === "object") {
    const holder = raw;
    if (typeof holder.text === "string")
      return holder.text;
    if (Array.isArray(holder.elements)) {
      return holder.elements.map((element) => typeof element?.text === "string" ? element.text : "").join("");
    }
  }
  return "";
}
function linesOf(value) {
  return value.replace(/\r/g, "").split("\n").map((line) => line.trimEnd()).filter((line) => line.length > 0).slice(0, 12);
}
function shapeElement(shapeType, box, fill, stroke, dash) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const w = Math.max(2, box.w);
  const h = Math.max(2, box.h);
  const dashAttr = dash ? ` stroke-dasharray="${dash}"` : "";
  const strokeAttr = stroke === "none" ? ' stroke="none"' : ` stroke="${stroke}" stroke-width="1.5"${dashAttr}`;
  if (shapeType.includes("ellipse") || shapeType.includes("circle") || shapeType.includes("oval")) {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${fill}"${strokeAttr} />`;
  }
  if (shapeType.includes("diamond")) {
    return `<polygon points="${cx},${box.y} ${box.x + box.w},${cy} ${cx},${box.y + box.h} ${box.x},${cy}" fill="${fill}"${strokeAttr} />`;
  }
  if (shapeType.includes("triangle")) {
    return `<polygon points="${cx},${box.y} ${box.x + box.w},${box.y + box.h} ${box.x},${box.y + box.h}" fill="${fill}"${strokeAttr} />`;
  }
  const radius = Math.min(12, w / 4, h / 4);
  return `<rect x="${box.x}" y="${box.y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"${strokeAttr} />`;
}
function borderDashOf(style) {
  const value = String(style?.border_style ?? "solid").toLowerCase();
  if (value === "dash" || value === "dashed")
    return "6 4";
  if (value === "dot" || value === "dotted")
    return "2 3";
  return void 0;
}
function textStyleOf(node, fallbackFontSize) {
  const raw = node.text;
  const value = textOf(node);
  const fontSize = num(raw?.font_size) ?? fallbackFontSize;
  const color = typeof raw?.text_color === "string" && raw.text_color ? raw.text_color : "#1f2329";
  const weight = typeof raw?.font_weight === "string" ? raw.font_weight : "regular";
  const align = raw?.horizontal_align === "center" ? "middle" : "start";
  const vertical = raw?.vertical_align === "middle" || raw?.vertical_align === "center" ? "middle" : "top";
  return { lines: linesOf(value), fontSize, color, bold: weight === "bold", align, vertical };
}
function textSpans(lines, anchorX, startY, lineHeight, style) {
  const weight = style.bold ? ' font-weight="bold"' : "";
  const tspans = lines.map((line, index) => `<tspan x="${anchorX}" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`).join("");
  return `<text font-size="${style.fontSize}" fill="${escapeXml(style.color)}"${weight} text-anchor="${style.align}">${tspans}</text>`;
}
function renderMindMapSvg(nodes, mindMaps) {
  const byId = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    if (node.id)
      byId.set(node.id, node);
  }
  const childrenOf = /* @__PURE__ */ new Map();
  const isChild = /* @__PURE__ */ new Set();
  for (const node of mindMaps) {
    const children = node.mind_map_node?.children;
    if (!Array.isArray(children))
      continue;
    const ids = children.filter((id) => typeof id === "string" && byId.has(id));
    childrenOf.set(node.id ?? "", ids);
    for (const id of ids)
      isChild.add(id);
  }
  const roots = mindMaps.map((node) => node.id ?? "").filter((id) => byId.has(id) && !isChild.has(id));
  if (roots.length === 0)
    return void 0;
  const NODE_HEIGHT = 34;
  const NODE_GAP = 10;
  const LEVEL_WIDTH = 250;
  const FONT = 13;
  const positioned = [];
  const edges = [];
  const measure = (id, depth, cursor2) => {
    const node = byId.get(id);
    const label = textOf(node);
    const children = childrenOf.get(id) ?? [];
    const width2 = Math.max(90, Math.min(360, label.length * FONT * 0.92 + 28));
    const x = depth * LEVEL_WIDTH;
    if (children.length === 0) {
      const y2 = cursor2.y;
      cursor2.y += NODE_HEIGHT + NODE_GAP;
      positioned.push({ x, y: y2, w: width2, h: NODE_HEIGHT, label, bold: depth === 0, color: depth === 0 ? "#4e83fd" : "#1f2329" });
      return { x, y: y2, bottom: y2 + NODE_HEIGHT };
    }
    const childAnchors = [];
    let firstY = 0;
    let lastBottom = cursor2.y;
    for (const childId of children) {
      const placed = measure(childId, depth + 1, cursor2);
      childAnchors.push({ x: placed.x, y: placed.y + NODE_HEIGHT / 2 });
      if (firstY === 0)
        firstY = placed.y;
      lastBottom = placed.bottom;
    }
    const y = (firstY + lastBottom) / 2 - NODE_HEIGHT / 2;
    positioned.push({ x, y, w: width2, h: NODE_HEIGHT, label, bold: depth === 0, color: depth === 0 ? "#4e83fd" : "#1f2329" });
    const center = { x: x + width2, y: y + NODE_HEIGHT / 2 };
    for (const anchor of childAnchors) {
      edges.push({ x1: center.x, y1: center.y, x2: anchor.x, y2: anchor.y });
    }
    return { x, y, bottom: lastBottom };
  };
  const cursor = { y: 20 };
  for (const root of roots) {
    measure(root, 0, cursor);
    cursor.y += 30;
  }
  if (positioned.length === 0)
    return void 0;
  const parts = [];
  for (const edge of edges) {
    const midX = (edge.x1 + edge.x2) / 2;
    parts.push(`<path d="M${edge.x1},${edge.y1} C${midX},${edge.y1} ${midX},${edge.y2} ${edge.x2},${edge.y2}" fill="none" stroke="#8c9cb5" stroke-width="1.2" />`);
  }
  for (const item3 of positioned) {
    const stroke = item3.bold ? "#4e83fd" : "#a8b8cc";
    const fill = item3.bold ? "#eef4ff" : "#ffffff";
    parts.push(shapeElement("rect", { x: item3.x, y: item3.y, w: item3.w, h: item3.h }, fill, stroke));
    const style = { lines: linesOf(item3.label), fontSize: FONT, color: item3.color, bold: item3.bold, align: "start", vertical: "middle" };
    parts.push(textSpans(style.lines, item3.x + 10, item3.y + item3.h / 2 - (style.lines.length - 1) * FONT * 1.35 / 2 + FONT * 0.95, FONT * 1.35, style));
  }
  const allPoints = [];
  for (const item3 of positioned)
    allPoints.push({ x: item3.x, y: item3.y }, { x: item3.x + item3.w, y: item3.y + item3.h });
  const minX = Math.min(...allPoints.map((point) => point.x)) - 20;
  const minY = Math.min(...allPoints.map((point) => point.y)) - 20;
  const maxX = Math.max(...allPoints.map((point) => point.x)) + 20;
  const maxY = Math.max(...allPoints.map((point) => point.y)) + 20;
  const width = Math.max(120, maxX - minX);
  const height = Math.max(80, maxY - minY);
  const shift = `translate(${-minX},${-minY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}"><g transform="${shift}">${parts.join("")}</g></svg>`;
}
function renderWhiteboardSvg(nodes) {
  if (!Array.isArray(nodes) || nodes.length === 0)
    return void 0;
  const mindMaps = nodes.filter((node) => String(node.type ?? "").toLowerCase() === "mind_map");
  if (mindMaps.length >= 3) {
    const treeSvg = renderMindMapSvg(nodes, mindMaps);
    if (treeSvg)
      return treeSvg;
  }
  const ordered = [...nodes].filter((node) => node && typeof node === "object").sort((a, b) => (num(a.z_index) ?? 0) - (num(b.z_index) ?? 0));
  const boxes = /* @__PURE__ */ new Map();
  for (const node of ordered) {
    const x = num(node.x) ?? num(node.origin_coordinate?.x);
    const y = num(node.y) ?? num(node.origin_coordinate?.y);
    const w = num(node.width) ?? 0;
    const h = num(node.height) ?? 0;
    if (x === void 0 || y === void 0)
      continue;
    if (node.id)
      boxes.set(node.id, { id: node.id, x, y, w, h, z: num(node.z_index) ?? 0 });
  }
  const parts = [];
  const connectorSegments = [];
  for (const node of ordered) {
    const type = String(node.type ?? "").toLowerCase();
    const box = node.id ? boxes.get(node.id) : void 0;
    if (!box)
      continue;
    if (type === "connector") {
      const connector = node.connector ?? {};
      const resolveEndpoint = (endpoint) => {
        if (!endpoint)
          return void 0;
        const attachedId = endpoint.attached_object?.id;
        if (attachedId && endpoint.attached_object?.position) {
          const target = boxes.get(attachedId);
          if (target) {
            return {
              x: target.x + (num(endpoint.attached_object.position.x) ?? 0.5) * target.w,
              y: target.y + (num(endpoint.attached_object.position.y) ?? 0.5) * target.h
            };
          }
        }
        const x = num(endpoint.position?.x);
        const y = num(endpoint.position?.y);
        return x !== void 0 && y !== void 0 ? { x, y } : void 0;
      };
      const from = resolveEndpoint(connector.start);
      const to = resolveEndpoint(connector.end);
      if (!from || !to)
        continue;
      const points = (connector.turning_points ?? []).map((point) => ({ x: num(point.x), y: num(point.y) })).filter((point) => point.x !== void 0 && point.y !== void 0).map((point) => ({ x: box.x + point.x, y: box.y + point.y }));
      const color = typeof node.style?.border_color === "string" && node.style.border_color ? node.style.border_color : "#4C6B8A";
      const dash = borderDashOf(node.style);
      connectorSegments.push({
        from,
        to,
        points,
        arrowEnd: String(connector.end?.arrow_style ?? "").includes("arrow"),
        arrowStart: String(connector.start?.arrow_style ?? "").includes("arrow"),
        color,
        dash
      });
      continue;
    }
    if (type === "text_shape" || type === "text") {
      const style2 = textStyleOf(node, 14);
      if (style2.lines.length === 0)
        continue;
      const lineHeight = style2.fontSize * 1.35;
      const anchorX = box.x + 2;
      const startY = box.y + style2.fontSize;
      parts.push(textSpans(style2.lines, anchorX, startY, lineHeight, style2));
      continue;
    }
    if (type === "image") {
      const tokenValue = typeof node.image?.token === "string" ? node.image.token : "";
      if (tokenValue.includes("<svg")) {
        const start = tokenValue.indexOf("<svg");
        const end = tokenValue.lastIndexOf("</svg>");
        if (start !== -1 && end !== -1) {
          let inner2 = tokenValue.slice(start, end + 6);
          inner2 = inner2.replace(/\swidth="[^"]*"/, ` x="${box.x}" y="${box.y}" width="${box.w}"`);
          inner2 = inner2.replace(/\sheight="[^"]*"/, ` height="${box.h}"`);
          parts.push(inner2);
        }
      }
      continue;
    }
    const shapeType = String(node.composite_shape?.type ?? node.shape_type ?? node.shape ?? "rect").toLowerCase();
    if (type && type !== "shape" && !node.composite_shape && !node.shape_type && !node.shape) {
      continue;
    }
    const style = node.style;
    const fill = typeof style?.fill_color === "string" && style.fill_color && style.fill_color !== "none" ? style.fill_color : style?.fill_opacity === 0 ? "none" : "none";
    const stroke = typeof style?.border_color === "string" && style.border_color ? style.border_color : "#4C6B8A";
    parts.push(shapeElement(shapeType, box, fill, stroke, borderDashOf(style)));
    const inner = textStyleOf(node, 14);
    if (inner.lines.length > 0) {
      const lineHeight = inner.fontSize * 1.35;
      const anchorX = inner.align === "middle" ? box.x + box.w / 2 : box.x + 8;
      const blockHeight = inner.lines.length * lineHeight;
      const startY = inner.vertical === "middle" ? box.y + box.h / 2 - blockHeight / 2 + inner.fontSize : box.y + inner.fontSize + 4;
      parts.push(textSpans(inner.lines, anchorX, startY, lineHeight, inner));
    }
  }
  const connectorMarkup = connectorSegments.map((segment) => {
    const points = [segment.from, ...segment.points, segment.to];
    const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
    const markerEnd = segment.arrowEnd ? ' marker-end="url(#feishu-wb-arrow)"' : "";
    const markerStart = segment.arrowStart ? ' marker-start="url(#feishu-wb-arrow-rev)"' : "";
    const dash = segment.dash ? ` stroke-dasharray="${segment.dash}"` : "";
    return `<path d="${path}" fill="none" stroke="${escapeXml(segment.color)}" stroke-width="1.5"${dash}${markerEnd}${markerStart} />`;
  });
  if (parts.length === 0 && connectorMarkup.length === 0)
    return void 0;
  const allPoints = [];
  for (const box of boxes.values()) {
    if (box.w === 0 && box.h === 0)
      continue;
    allPoints.push({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h });
  }
  for (const segment of connectorSegments) {
    allPoints.push(segment.from, segment.to, ...segment.points);
  }
  if (allPoints.length === 0)
    return void 0;
  const minX = Math.min(...allPoints.map((point) => point.x)) - 24;
  const minY = Math.min(...allPoints.map((point) => point.y)) - 24;
  const maxX = Math.max(...allPoints.map((point) => point.x)) + 24;
  const maxY = Math.max(...allPoints.map((point) => point.y)) + 24;
  const width = Math.max(80, maxX - minX);
  const height = Math.max(60, maxY - minY);
  const markers = '<defs><marker id="feishu-wb-arrow" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto"><polygon points="0 0, 9 3.5, 0 7" fill="#4C6B8A" /></marker><marker id="feishu-wb-arrow-rev" markerWidth="9" markerHeight="7" refX="1" refY="3.5" orient="auto"><polygon points="9 0, 0 3.5, 9 7" fill="#4C6B8A" /></marker></defs>';
  const shift = `translate(${-minX},${-minY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}">${markers}<g transform="${shift}">${parts.join("")}${connectorMarkup.join("")}</g></svg>`;
}

// src/feishu/board.ts
async function fetchWhiteboardNodes(client, boardToken) {
  const nodes = [];
  let pageToken;
  for (let page = 0; page < 10; page += 1) {
    const data = await client.json(
      "GET",
      `/open-apis/board/v1/whiteboards/${encodeURIComponent(boardToken)}/nodes`,
      { query: { page_size: 500, ...pageToken ? { page_token: pageToken } : {} } }
    );
    const batch = Array.isArray(data?.nodes) ? data.nodes : [];
    nodes.push(...batch);
    if (!data?.has_more || !data?.page_token)
      break;
    pageToken = data.page_token;
  }
  return nodes;
}

// src/sync/docExecutor.ts
init_types();
function two2(value) {
  return String(value).padStart(2, "0");
}
function conflictCopyRelPath2(relPath) {
  const now = /* @__PURE__ */ new Date();
  const stamp = `${now.getFullYear()}${two2(now.getMonth() + 1)}${two2(now.getDate())}-${two2(now.getHours())}${two2(now.getMinutes())}${two2(now.getSeconds())}-${String(now.getMilliseconds()).padStart(3, "0")}`;
  const base = relPath.replace(/\.md$/i, "");
  return `${CONFLICT_DIR}/${base}.${stamp}.md`;
}
function encodeText(text) {
  return new TextEncoder().encode(text).buffer;
}
async function readLocalText(app, relPath) {
  const file = app.vault.getAbstractFileByPath(relPath);
  if (!(file instanceof import_obsidian8.TFile))
    throw new Error(`\u627E\u4E0D\u5230\u672C\u5730\u6587\u4EF6\uFF1A${relPath}`);
  return app.vault.read(file);
}
function existsLocally2(app, relPath) {
  return app.vault.getAbstractFileByPath(relPath) instanceof import_obsidian8.TFile;
}
async function executeDocPlan(plan, ctx, options) {
  const reports = [];
  const { state, settings } = ctx;
  const folderNodes = /* @__PURE__ */ new Map();
  let rootContainerToken;
  const markEmptyContainer = (node) => {
    if (!node?.obj_token)
      return;
    state.docEmptyContainers ??= {};
    state.docEmptyContainers[node.obj_token] = null;
  };
  const ensureRootContainer = async () => {
    if (ctx.rootNodeToken)
      return ctx.rootNodeToken;
    if (rootContainerToken)
      return rootContainerToken;
    const cached = state.folders[""];
    if (cached?.nodeToken) {
      rootContainerToken = cached.nodeToken;
      return rootContainerToken;
    }
    const title = settings.rootPageTitle.trim() || ctx.app.vault.getName();
    const topLevel = await listNodes(ctx.client, ctx.spaceId);
    const found = topLevel.find((node2) => node2.title === title && node2.obj_type !== "file");
    if (found?.node_token) {
      state.folders[""] = { nodeToken: found.node_token };
      rootContainerToken = found.node_token;
      ctx.logger.info(`\u590D\u7528\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762\u300C${title}\u300D\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0`);
      return rootContainerToken;
    }
    const node = await createContainerNode(ctx.client, ctx.spaceId, void 0, title);
    markEmptyContainer(node);
    state.folders[""] = { nodeToken: node.node_token };
    rootContainerToken = node.node_token;
    ctx.logger.info(`\u5728\u77E5\u8BC6\u5E93\u9876\u5C42\u521B\u5EFA\u9875\u9762\u300C${title}\u300D\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0`);
    return rootContainerToken;
  };
  const resolveFolderNode = async (relDir, needNoteParent) => {
    const remoteRelDir = stripLocalFolder(settings.localFolder, relDir);
    if (settings.folderMode === "flat" || remoteRelDir === "") {
      return needNoteParent ? ensureRootContainer() : ctx.rootNodeToken;
    }
    const cached = folderNodes.get(relDir);
    if (cached)
      return cached;
    const existing = state.folders[relDir];
    if (existing?.nodeToken) {
      folderNodes.set(relDir, existing.nodeToken);
      return existing.nodeToken;
    }
    const parentDir = dirnameOf(relDir);
    const parentNode = await resolveFolderNode(parentDir, false);
    const node = await createContainerNode(ctx.client, ctx.spaceId, parentNode, basenameOf(relDir));
    markEmptyContainer(node);
    state.folders[relDir] = { nodeToken: node.node_token, parentNodeToken: parentNode };
    folderNodes.set(relDir, node.node_token);
    ctx.logger.info(`\u521B\u5EFA\u77E5\u8BC6\u5E93\u76EE\u5F55\u8282\u70B9 ${relDir} -> ${node.node_token}`);
    return node.node_token;
  };
  const fetchFresh = async (documentId) => {
    const fetched = await fetchDocumentMarkdown(ctx.client, documentId);
    ctx.cache.fetched.set(documentId, fetched);
    ctx.cache.fetchedHash.set(documentId, await ctx.hashFetched(fetched));
    return fetched;
  };
  const fetchedFor = async (documentId) => {
    const cached = ctx.cache.fetched.get(documentId);
    if (cached !== void 0)
      return cached;
    return fetchFresh(documentId);
  };
  const writeConflictCopy = async (relPath, remoteText, localHash, remoteHash) => {
    const copyPath = conflictCopyRelPath2(relPath);
    await ensureFolder(ctx.app.vault.adapter, dirnameOf(copyPath));
    await ctx.app.vault.adapter.write(copyPath, remoteText);
    state.conflicts[relPath] = { remoteHash, localHash, copyPath, at: Date.now() };
    return copyPath;
  };
  const backupLocalVersion = async (relPath, localText) => {
    const copyPath = conflictCopyRelPath2(relPath);
    await ensureFolder(ctx.app.vault.adapter, dirnameOf(copyPath));
    await ctx.app.vault.adapter.write(copyPath, localText);
    state.conflicts[relPath] = {
      remoteHash: "",
      localHash: await ctx.hashText(localText),
      copyPath,
      at: Date.now()
    };
    return copyPath;
  };
  const pulls = plan.items.filter((entry) => entry.action === "pull" || entry.action === "create-local");
  const pushes = plan.items.filter((entry) => entry.action === "push" || entry.action === "create-remote");
  const links = plan.items.filter((entry) => entry.action === "link");
  const conflicts = plan.items.filter((entry) => entry.action === "conflict");
  const remoteDeletes = plan.items.filter((entry) => entry.action === "delete-remote");
  const localDeletes = plan.items.filter((entry) => entry.action === "delete-local");
  const observed = plan.items.filter(
    (entry) => ["local-deleted", "remote-deleted", "dirty-editor", "forget"].includes(entry.action)
  );
  const steps = [];
  let stepIndex = 0;
  const totalSteps = (options.allowPush ? pushes.length + remoteDeletes.length : 0) + (options.allowPull ? pulls.length + localDeletes.length : 0) + links.length + conflicts.length;
  const tick = (message) => {
    stepIndex += 1;
    options.onProgress?.(message, stepIndex, totalSteps);
  };
  const reportProgress = (message) => options.onProgress?.(message, stepIndex, totalSteps);
  if (options.allowPush) {
    for (const entry of pushes) {
      steps.push(async () => {
        try {
          const statBefore = localStat(ctx.app, entry.relPath);
          const localText = await readLocalText(ctx.app, entry.relPath);
          const record = state.docRecords[entry.relPath];
          if (await options.isEditorDirty(entry.relPath))
            throw new Error("\u7B14\u8BB0\u6B63\u5728\u7F16\u8F91\uFF0C\u8BF7\u4FDD\u5B58\u540E\u91CD\u65B0\u9884\u89C8");
          if (entry.localHash !== void 0 && await ctx.hashText(localText) !== entry.localHash) {
            throw new Error("\u9884\u89C8\u540E\u672C\u5730\u6B63\u6587\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
          }
          const existingDocumentId = entry.action === "push" ? entry.documentId ?? record?.documentId : void 0;
          if (existingDocumentId) {
            const remoteNow = await fetchFresh(existingDocumentId);
            if (await ctx.hashFetched(remoteNow) !== (entry.remoteHash ?? record?.baseRemoteHash)) {
              throw new Error("\u9884\u89C8\u540E\u98DE\u4E66\u6B63\u6587\u5DF2\u6539\u53D8\uFF0C\u5DF2\u505C\u6B62\u8986\u76D6\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65\u5904\u7406\u8FDC\u7AEF\u6539\u52A8");
            }
          }
          const decided = record?.documentTitle ? { title: record.documentTitle, renamed: false } : uniqueDocumentTitle(documentTitleFor(entry.relPath, settings), ctx.containerTitles);
          const ruleContext = {
            relPath: entry.relPath,
            documentTitle: decided.title,
            localContent: localText,
            resolveImage: ctx.resolveImage,
            imageUploads: [],
            attachmentLinkStyle: settings.attachmentLinkStyle,
            warnings: []
          };
          const sent = applyRules("toFeishu", localText, ruleContext, ctx.rules);
          const parentNode = await resolveFolderNode(entry.parentDir, true);
          let documentId;
          let newBlocks = [];
          let revisionId;
          if (existingDocumentId) {
            const updated = await updateDocumentFromMarkdown(ctx.client, existingDocumentId, { title: decided.title, markdown: sent });
            documentId = existingDocumentId;
            newBlocks = updated.newBlocks;
            revisionId = updated.revisionId;
          } else {
            const created = await createDocumentFromMarkdown(ctx.client, {
              title: decided.title,
              markdown: sent,
              onProgress: reportProgress
            });
            await moveDocToWiki(ctx.client, ctx.spaceId, parentNode, created.documentId, "docx");
            documentId = created.documentId;
            newBlocks = created.newBlocks;
            revisionId = created.revisionId;
            if (decided.renamed) {
              ctx.logger.info(`\u7B14\u8BB0 ${entry.relPath} \u4E0E\u540C\u540D\u76EE\u5F55\u649E\u540D\uFF0C\u6587\u6863\u6807\u9898\u6539\u4E3A\u300C${decided.title}\u300D`);
            }
          }
          const images = await finalizeDocumentImages(ctx, {
            relPath: entry.relPath,
            documentId,
            newBlocks,
            revisionId,
            uploads: ruleContext.imageUploads ?? []
          });
          for (const warning of ruleContext.warnings ?? [])
            ctx.logger.warn(`\u8F6C\u6362\uFF1A${entry.relPath} ${warning}`);
          const fetched = await fetchFresh(documentId);
          const remoteHash = await ctx.hashFetched(fetched);
          ctx.logger.debug(
            `${entry.relPath}: \u53D6\u56DE\u5F62\u6001\u4E0E\u53D1\u9001\u5F62\u6001${fetched === buildMarkdownContent(decided.title, sent) ? "\u4E00\u81F4" : "\u4E0D\u540C\uFF08\u98DE\u4E66\u505A\u4E86\u683C\u5F0F\u5316\uFF0C\u57FA\u7EBF\u4EE5\u53D6\u56DE\u5F62\u6001\u4E3A\u51C6\uFF09"}`
          );
          const statAfter = localStat(ctx.app, entry.relPath);
          const stable = statAfter.size === statBefore.size && statAfter.mtime === statBefore.mtime;
          const nodeToken = record?.nodeToken ?? (await getNodeByToken(ctx.client, documentId, "docx").catch(() => void 0))?.node_token;
          state.docRecords[entry.relPath] = {
            documentId,
            nodeToken,
            parentNodeToken: parentNode,
            documentTitle: decided.title,
            baseLocalHash: await ctx.hashText(localText),
            baseRemoteHash: remoteHash,
            publishRulesFingerprint: images.failures.length ? void 0 : publishRulesFingerprint(ctx.rules),
            remoteModifiedTime: void 0,
            localSize: stable ? statAfter.size : -1,
            localMtime: stable ? statAfter.mtime : -1,
            lastSyncedAt: Date.now()
          };
          delete state.conflicts[entry.relPath];
          reports.push({
            relPath: entry.relPath,
            action: entry.action,
            ok: images.failures.length === 0,
            message: buildUploadMessage(localText, images, ruleContext.warnings ?? [])
          });
          tick(`\u4E0A\u4F20 ${entry.relPath}`);
        } catch (error) {
          ctx.logger.error(`\u4E0A\u4F20 ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: describeError(error) });
          tick(`\u4E0A\u4F20\u5931\u8D25 ${entry.relPath}`);
        }
      });
    }
  }
  if (options.allowPull) {
    for (const entry of pulls) {
      steps.push(async () => {
        const record = state.docRecords[entry.relPath];
        const documentId = entry.documentId ?? record?.documentId;
        if (!documentId) {
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF document_id" });
          tick(`\u8DF3\u8FC7 ${entry.relPath}`);
          return;
        }
        try {
          const present = existsLocally2(ctx.app, entry.relPath);
          if (entry.action === "pull" && !present) {
            reports.push({
              relPath: entry.relPath,
              action: entry.action,
              ok: true,
              message: "\u751F\u6210\u8BA1\u5212\u540E\u672C\u5730\u6587\u4EF6\u5DF2\u88AB\u5220\u9664\uFF0C\u672A\u91CD\u65B0\u521B\u5EFA\uFF08\u5982\u9700\u6062\u590D\u8BF7\u518D\u8DD1\u4E00\u6B21\u540C\u6B65\uFF09"
            });
            tick(`\u8DF3\u8FC7 ${entry.relPath}`);
            return;
          }
          const fetched = await fetchedFor(documentId);
          const localTextBefore = present ? await readLocalText(ctx.app, entry.relPath) : "";
          const imageWarnings = [];
          const imageDownloads = await prepareRemoteImages(ctx, fetched, {
            documentId,
            relPath: entry.relPath,
            warnings: imageWarnings
          });
          const fileDownloads = await prepareRemoteFileAttachments(ctx, fetched, {
            warnings: imageWarnings
          });
          const whiteboardDownloads = await prepareRemoteWhiteboards(ctx, fetched, {
            warnings: imageWarnings
          });
          const pulled = applyRules(
            "toObsidian",
            fetched,
            {
              relPath: entry.relPath,
              documentTitle: record?.documentTitle ?? documentTitleFor(entry.relPath, settings),
              localContent: localTextBefore,
              attachmentLinkStyle: settings.attachmentLinkStyle,
              imageDownloads,
              fileDownloads,
              whiteboardDownloads,
              warnings: imageWarnings
            },
            ctx.rules
          );
          const remoteHash = await ctx.hashFetched(fetched);
          for (const warning of imageWarnings)
            ctx.logger.warn(`\u56FE\u7247\uFF1A${entry.relPath} ${warning}`);
          const mirrorWins = ctx.conflictPolicy === "remote-wins" || entry.backupLocal === true;
          if (present && (entry.localSize !== void 0 || entry.localMtime !== void 0)) {
            const before = localStat(ctx.app, entry.relPath);
            const movedSincePlan = before.size !== entry.localSize || before.mtime !== entry.localMtime;
            if (movedSincePlan && !mirrorWins) {
              const currentText = await readLocalText(ctx.app, entry.relPath);
              if (currentText !== pulled) {
                const copyPath = await writeConflictCopy(
                  entry.relPath,
                  fetched,
                  await ctx.hashText(currentText),
                  remoteHash
                );
                reports.push({
                  relPath: entry.relPath,
                  action: "conflict",
                  ok: true,
                  message: "\u8BA1\u5212\u751F\u6210\u540E\u672C\u5730\u53C8\u6709\u65B0\u6539\u52A8\uFF0C\u5DF2\u6539\u4E3A\u4FDD\u7559\u53CC\u65B9\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u90FD\u672A\u6539\u52A8",
                  copyPath
                });
                ctx.logger.warn(`\u62C9\u53D6\u524D\u53D1\u73B0\u672C\u5730\u5DF2\u6539\u52A8\uFF0C\u8F6C\u4E3A\u51B2\u7A81\uFF1A${entry.relPath}`);
                tick(`\u51B2\u7A81 ${entry.relPath}`);
                return;
              }
              state.docRecords[entry.relPath] = {
                documentId,
                nodeToken: entry.nodeToken ?? record?.nodeToken,
                parentNodeToken: record?.parentNodeToken,
                documentTitle: record?.documentTitle ?? documentTitleFor(entry.relPath, settings),
                baseLocalHash: await ctx.hashText(currentText),
                baseRemoteHash: remoteHash,
                publishRulesFingerprint: publishRulesFingerprint(ctx.rules),
                remoteModifiedTime: entry.remoteModifiedTime ?? record?.remoteModifiedTime,
                localSize: before.size,
                localMtime: before.mtime,
                lastSyncedAt: Date.now()
              };
              delete state.conflicts[entry.relPath];
              reports.push({ relPath: entry.relPath, action: "link", ok: true, message: "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u66F4\u65B0\u4E86\u57FA\u7EBF" });
              tick(`\u5EFA\u7ACB\u6620\u5C04 ${entry.relPath}`);
              return;
            }
          }
          if (present && await options.isEditorDirty(entry.relPath)) {
            reports.push({ relPath: entry.relPath, action: "dirty-editor", ok: true, message: "\u6587\u4EF6\u6B63\u5728\u7F16\u8F91\u4E14\u672A\u4FDD\u5B58\uFF0C\u672A\u8986\u76D6" });
            tick(`\u8DF3\u8FC7\u7F16\u8F91\u4E2D\u7684 ${entry.relPath}`);
            return;
          }
          const presentNow = existsLocally2(ctx.app, entry.relPath);
          if (presentNow !== present || presentNow && (await options.isEditorDirty(entry.relPath) || !mirrorWins && entry.localHash !== void 0 && await ctx.hashText(await readLocalText(ctx.app, entry.relPath)) !== entry.localHash)) {
            throw new Error("\u4E0B\u8F7D\u671F\u95F4\u672C\u5730\u7B14\u8BB0\u5DF2\u6539\u53D8\uFF0C\u672A\u8986\u76D6\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
          }
          if (present && localTextBefore !== pulled && sameAfterCosmeticRules(
            localTextBefore,
            pulled,
            {
              relPath: entry.relPath,
              documentTitle: record?.documentTitle ?? documentTitleFor(entry.relPath, settings),
              localContent: localTextBefore
            },
            ctx.rules
          )) {
            const localText = normalizeObsidianMath(localTextBefore, ctx.rules);
            const repaired = localText !== localTextBefore;
            if (repaired)
              await writeLocalBytes(ctx.app, entry.relPath, encodeText(localText));
            const stat2 = localStat(ctx.app, entry.relPath);
            state.docRecords[entry.relPath] = {
              documentId,
              nodeToken: entry.nodeToken ?? record?.nodeToken,
              parentNodeToken: record?.parentNodeToken,
              documentTitle: record?.documentTitle ?? documentTitleFor(entry.relPath, settings),
              baseLocalHash: await ctx.hashText(localText),
              baseRemoteHash: remoteHash,
              publishRulesFingerprint: publishRulesFingerprint(ctx.rules),
              remoteModifiedTime: entry.remoteModifiedTime ?? record?.remoteModifiedTime,
              localSize: stat2.size,
              localMtime: stat2.mtime,
              lastSyncedAt: Date.now()
            };
            delete state.conflicts[entry.relPath];
            reports.push({
              relPath: entry.relPath,
              action: repaired ? "pull" : "link",
              ok: true,
              message: repaired ? "\u5DF2\u4FEE\u590D Obsidian \u516C\u5F0F\u5B9A\u754C\u7B26\u5185\u4FA7\u7A7A\u767D\u6216\u8F6C\u4E49\uFF0C\u4FDD\u7559\u672C\u5730\u6BB5\u843D\u6392\u7248" : "\u8FDC\u7AEF\u5DEE\u5F02\u53EA\u662F\u6392\u7248\u5F52\u4E00\u5316\uFF0C\u672C\u5730\u672A\u6539\u52A8"
            });
            tick(`${repaired ? "\u4FEE\u590D\u516C\u5F0F" : "\u8DF3\u8FC7"} ${entry.relPath}`);
            return;
          }
          if (entry.action === "create-local" && present && !mirrorWins) {
            const currentText = await readLocalText(ctx.app, entry.relPath);
            if (currentText !== pulled) {
              const copyPath = await writeConflictCopy(
                entry.relPath,
                fetched,
                await ctx.hashText(currentText),
                remoteHash
              );
              reports.push({
                relPath: entry.relPath,
                action: "conflict",
                ok: true,
                message: "\u672C\u5730\u5728\u8BA1\u5212\u751F\u6210\u540E\u51FA\u73B0\u4E86\u540C\u540D\u6587\u4EF6\u4E14\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9",
                copyPath
              });
              tick(`\u51B2\u7A81 ${entry.relPath}`);
              return;
            }
          }
          let localBackupPath;
          if (present && mirrorWins) {
            const currentText = await readLocalText(ctx.app, entry.relPath);
            if (currentText !== pulled) {
              localBackupPath = await backupLocalVersion(entry.relPath, currentText);
              ctx.logger.warn(`\u53EA\u8BFB\u6863\uFF1A${entry.relPath} \u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF0C\u672C\u5730\u65E7\u7248\u5DF2\u53E6\u5B58\u526F\u672C ${localBackupPath}`);
            }
          }
          await writeLocalBytes(ctx.app, entry.relPath, encodeText(pulled));
          const stat = localStat(ctx.app, entry.relPath);
          state.docRecords[entry.relPath] = {
            documentId,
            nodeToken: entry.nodeToken ?? record?.nodeToken,
            parentNodeToken: record?.parentNodeToken,
            documentTitle: record?.documentTitle ?? documentTitleFor(entry.relPath, settings),
            baseLocalHash: await ctx.hashText(pulled),
            baseRemoteHash: remoteHash,
            publishRulesFingerprint: publishRulesFingerprint(ctx.rules),
            remoteModifiedTime: entry.remoteModifiedTime ?? record?.remoteModifiedTime,
            localSize: stat.size,
            localMtime: stat.mtime,
            lastSyncedAt: Date.now()
          };
          delete state.conflicts[entry.relPath];
          reports.push({
            relPath: entry.relPath,
            action: entry.action,
            ok: true,
            message: localBackupPath ? `${imageWarnings.length > 0 ? imageWarnings.join("\uFF1B") + "\uFF1B" : ""}\u53EA\u8BFB\u6863\u5DF2\u7528\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF0C\u672C\u5730\u65E7\u7248\u526F\u672C\uFF1A${localBackupPath}` : imageWarnings.length > 0 ? imageWarnings.join("\uFF1B") : void 0
          });
          tick(`\u4E0B\u8F7D ${entry.relPath}`);
        } catch (error) {
          ctx.logger.error(`\u4E0B\u8F7D ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: describeError(error) });
          tick(`\u4E0B\u8F7D\u5931\u8D25 ${entry.relPath}`);
        }
      });
    }
  }
  for (const entry of links) {
    steps.push(async () => {
      try {
        const statBefore = localStat(ctx.app, entry.relPath);
        const localText = await readLocalText(ctx.app, entry.relPath);
        const statAfter = localStat(ctx.app, entry.relPath);
        const stable = statAfter.size === statBefore.size && statAfter.mtime === statBefore.mtime;
        const existing = state.docRecords[entry.relPath];
        const documentId = entry.documentId ?? existing?.documentId ?? "";
        if (await options.isEditorDirty(entry.relPath) || await ctx.hashText(localText) !== entry.localHash || await ctx.hashFetched(await fetchFresh(documentId)) !== entry.remoteHash) {
          throw new Error("\u9884\u89C8\u540E\u5185\u5BB9\u5DF2\u6539\u53D8\uFF0C\u672A\u66F4\u65B0\u6620\u5C04\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        state.docRecords[entry.relPath] = {
          documentId,
          nodeToken: entry.nodeToken ?? existing?.nodeToken,
          parentNodeToken: existing?.parentNodeToken,
          documentTitle: existing?.documentTitle ?? documentTitleFor(entry.relPath, settings),
          baseLocalHash: entry.localHash ?? await ctx.hashText(localText),
          baseRemoteHash: entry.remoteHash ?? existing?.baseRemoteHash ?? "",
          publishRulesFingerprint: publishRulesFingerprint(ctx.rules),
          remoteModifiedTime: entry.remoteModifiedTime ?? existing?.remoteModifiedTime,
          localSize: stable ? statAfter.size : -1,
          localMtime: stable ? statAfter.mtime : -1,
          lastSyncedAt: Date.now()
        };
        delete state.conflicts[entry.relPath];
        reports.push({ relPath: entry.relPath, action: entry.action, ok: true, message: entry.reason });
        tick(`\u5EFA\u7ACB\u6620\u5C04 ${entry.relPath}`);
      } catch (error) {
        reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: describeError(error) });
        tick(`\u5EFA\u7ACB\u6620\u5C04\u5931\u8D25 ${entry.relPath}`);
      }
    });
  }
  for (const entry of conflicts) {
    steps.push(async () => {
      const record = state.docRecords[entry.relPath];
      const documentId = entry.documentId ?? record?.documentId;
      const previous = state.conflicts[entry.relPath];
      if (entry.duplicateConflict && previous) {
        reports.push({
          relPath: entry.relPath,
          action: "conflict",
          ok: true,
          message: "\u4ECD\u662F\u4E0A\u6B21\u672A\u5904\u7406\u7684\u51B2\u7A81\uFF0C\u672A\u91CD\u590D\u751F\u6210\u526F\u672C",
          copyPath: previous.copyPath
        });
        tick(`\u51B2\u7A81 ${entry.relPath}`);
        return;
      }
      if (!documentId) {
        reports.push({ relPath: entry.relPath, action: "conflict", ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF document_id\uFF0C\u65E0\u6CD5\u53D6\u51FA\u51B2\u7A81\u7248\u672C" });
        tick(`\u51B2\u7A81 ${entry.relPath}`);
        return;
      }
      try {
        const fetched = await fetchedFor(documentId);
        const remoteHash = await ctx.hashFetched(fetched);
        const present = existsLocally2(ctx.app, entry.relPath);
        const localText = present ? await readLocalText(ctx.app, entry.relPath) : "";
        const localHash = present ? await ctx.hashText(localText) : "";
        if (previous && previous.remoteHash === remoteHash && previous.localHash === localHash) {
          reports.push({
            relPath: entry.relPath,
            action: "conflict",
            ok: true,
            message: "\u4ECD\u662F\u4E0A\u6B21\u672A\u5904\u7406\u7684\u51B2\u7A81\uFF0C\u672A\u91CD\u590D\u751F\u6210\u526F\u672C",
            copyPath: previous.copyPath
          });
          tick(`\u51B2\u7A81 ${entry.relPath}`);
          return;
        }
        const copyPath = await writeConflictCopy(entry.relPath, fetched, localHash, remoteHash);
        if (record)
          record.conflict = true;
        reports.push({
          relPath: entry.relPath,
          action: "conflict",
          ok: true,
          message: "\u8FDC\u7AEF\u7248\u672C\u5DF2\u53E6\u5B58\u4E3A\u526F\u672C\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u90FD\u672A\u6539\u52A8",
          copyPath
        });
        ctx.logger.warn(`\u51B2\u7A81\uFF1A${entry.relPath} -> ${copyPath}`);
        tick(`\u51B2\u7A81 ${entry.relPath}`);
      } catch (error) {
        reports.push({ relPath: entry.relPath, action: "conflict", ok: false, message: describeError(error) });
        tick(`\u51B2\u7A81\u5904\u7406\u5931\u8D25 ${entry.relPath}`);
      }
    });
  }
  for (const step of steps) {
    await step();
  }
  if (options.allowPush) {
    for (const entry of remoteDeletes) {
      const record = state.docRecords[entry.relPath];
      const documentId = entry.documentId ?? record?.documentId;
      const title = entry.remoteTitle ?? record?.documentTitle ?? entry.relPath;
      if (!documentId) {
        reports.push({ relPath: entry.relPath, action: "delete-remote", ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF document_id\uFF0C\u672A\u5220\u9664" });
        tick(`\u8DF3\u8FC7\u5220\u9664 ${entry.relPath}`);
        continue;
      }
      try {
        if (existsLocally2(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\u6216\u6B63\u5728\u7F16\u8F91\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
        }
        const remoteHashNow = await ctx.hashFetched(await fetchFresh(documentId));
        if (!record || remoteHashNow !== record.baseRemoteHash) {
          throw new Error("\u98DE\u4E66\u5185\u5BB9\u5728\u9884\u89C8\u540E\u5DF2\u6539\u53D8\uFF0C\u672A\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        if (existsLocally2(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u68C0\u67E5\u671F\u95F4\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF");
        }
        await deleteDriveFile(ctx.client, documentId, "docx");
        delete state.docRecords[entry.relPath];
        delete state.conflicts[entry.relPath];
        ctx.logger.info(`\u5DF2\u5220\u9664\u8FDC\u7AEF\u6587\u6863 ${title}\uFF08${documentId}\uFF09\uFF0C\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\u53EF\u6062\u590D`);
        reports.push({
          relPath: entry.relPath,
          action: "delete-remote",
          ok: true,
          message: `\u5DF2\u5220\u9664\u8FDC\u7AEF\u6587\u6863\u300C${title}\u300D\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09`
        });
        tick(`\u5220\u9664\u8FDC\u7AEF ${entry.relPath}`);
      } catch (error) {
        ctx.logger.error(`\u5220\u9664\u8FDC\u7AEF ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
        reports.push({ relPath: entry.relPath, action: "delete-remote", ok: false, message: describeError(error) });
        tick(`\u5220\u9664\u8FDC\u7AEF\u5931\u8D25 ${entry.relPath}`);
      }
    }
  }
  if (options.allowPull) {
    for (const entry of localDeletes) {
      try {
        const file = existsLocally2(ctx.app, entry.relPath) ? ctx.app.vault.getAbstractFileByPath(entry.relPath) : null;
        if (file) {
          await assertRemoteAbsent(ctx.client, ctx.spaceId, ctx.rootNodeToken, state.docRecords[entry.relPath]?.documentId);
          if (await options.isEditorDirty(entry.relPath) || !entry.localHash || await ctx.hashText(await readLocalText(ctx.app, entry.relPath)) !== entry.localHash) {
            throw new Error("\u672C\u5730\u7B14\u8BB0\u5728\u9884\u89C8\u540E\u5DF2\u6539\u53D8\uFF0C\u672A\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
          }
          await ctx.app.vault.trash(file, false);
        }
        delete state.docRecords[entry.relPath];
        delete state.conflicts[entry.relPath];
        reports.push({
          relPath: entry.relPath,
          action: "delete-local",
          ok: true,
          message: file ? "\u8FDC\u7AEF\u5DF2\u5220\u9664\uFF0C\u672C\u5730\u7B14\u8BB0\u5DF2\u79FB\u5165 .trash" : "\u8FDC\u7AEF\u5DF2\u5220\u9664\uFF0C\u672C\u5730\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF0C\u53EA\u6E05\u7406\u4E86\u6620\u5C04"
        });
        tick(`\u5220\u9664\u672C\u5730 ${entry.relPath}`);
      } catch (error) {
        ctx.logger.error(`\u5220\u9664\u672C\u5730 ${entry.relPath} \u5931\u8D25\uFF1A${describeError(error)}`);
        reports.push({ relPath: entry.relPath, action: "delete-local", ok: false, message: describeError(error) });
        tick(`\u5220\u9664\u672C\u5730\u5931\u8D25 ${entry.relPath}`);
      }
    }
  }
  for (const entry of observed) {
    if (entry.action === "forget") {
      delete state.docRecords[entry.relPath];
      delete state.conflicts[entry.relPath];
    }
    reports.push({ relPath: entry.relPath, action: entry.action, ok: true, message: entry.reason });
  }
  state.lastSyncAt = Date.now();
  for (const entry of plan.items) {
    const record = state.docRecords[entry.relPath];
    if (entry.action === "skip" && record && entry.remoteModifiedTime && entry.remoteHash === record.baseRemoteHash) {
      record.remoteModifiedTime = entry.remoteModifiedTime;
    }
  }
  return reports;
}
var REMOTE_IMAGE_MAX_BYTES = 20 * 1024 * 1024;
var IMAGE_MIME_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/gif": ".gif",
  "image/bmp": ".bmp",
  "image/webp": ".webp",
  "image/tiff": ".tiff",
  "image/svg+xml": ".svg"
};
async function finalizeDocumentImages(ctx, options) {
  const result = { uploaded: 0, reused: 0, failures: [], cleaned: 0 };
  if (options.uploads.length === 0)
    return result;
  const byMarker = correlateImageBlocks(options.newBlocks, options.uploads.map((upload) => upload.marker));
  const failedBlocks = [];
  for (const upload of options.uploads) {
    const blockId = byMarker.get(upload.marker);
    if (!blockId) {
      result.failures.push(`${upload.fileName}\uFF1A\u670D\u52A1\u7AEF\u6CA1\u6709\u8FD4\u56DE\u5BF9\u5E94\u7684\u56FE\u7247\u5360\u4F4D\u5757`);
      continue;
    }
    try {
      const bytes = await ctx.readBinary(upload.vaultPath);
      const hash = await ctx.hashBytes(bytes);
      const cacheKey = `${hash}:${options.documentId}`;
      const cached = ctx.state.imageUploads[cacheKey];
      if (cached?.fileToken) {
        try {
          await bindDocImages(ctx.client, options.documentId, [{ blockId, fileToken: cached.fileToken }]);
          const bound = await getDocBlockToken(ctx.client, options.documentId, blockId);
          if (bound === cached.fileToken) {
            result.reused += 1;
            continue;
          }
          ctx.logger.warn(`\u56FE\u7247 ${upload.fileName} \u590D\u7528\u5DF2\u4E0A\u4F20\u7D20\u6750\u5931\u8D25\uFF08\u56DE\u8BFB\u5230\u7684 token \u4E0D\u4E00\u81F4\uFF09\uFF0C\u6539\u4E3A\u91CD\u65B0\u4E0A\u4F20`);
        } catch (error) {
          ctx.logger.warn(`\u56FE\u7247 ${upload.fileName} \u590D\u7528\u5DF2\u4E0A\u4F20\u7D20\u6750\u62A5\u9519\uFF0C\u6539\u4E3A\u91CD\u65B0\u4E0A\u4F20\uFF1A${describeError(error)}`);
        }
        delete ctx.state.imageUploads[cacheKey];
      }
      const fileToken = await uploadDocImage(ctx.client, {
        documentId: options.documentId,
        blockId,
        fileName: upload.fileName,
        bytes
      });
      await bindDocImages(ctx.client, options.documentId, [{ blockId, fileToken }]);
      ctx.state.imageUploads[cacheKey] = { fileToken, documentId: options.documentId, hash, path: upload.vaultPath, at: Date.now() };
      ctx.state.images[fileToken] = { path: upload.vaultPath, token: fileToken, hash, at: Date.now() };
      result.uploaded += 1;
    } catch (error) {
      ctx.logger.error(`\u56FE\u7247 ${upload.fileName} \u4E0A\u4F20/\u7ED1\u5B9A\u5931\u8D25\uFF1A${describeError(error)}`);
      result.failures.push(`${upload.fileName}\uFF1A${describeError(error)}`);
      failedBlocks.push(blockId);
    }
  }
  if (failedBlocks.length > 0) {
    try {
      await deleteDocBlocks(ctx.client, options.documentId, failedBlocks, options.revisionId);
      result.cleaned = failedBlocks.length;
      ctx.logger.warn(`\u5DF2\u6E05\u7406 ${failedBlocks.length} \u4E2A\u56FE\u7247\u5360\u4F4D\u5757\uFF08\u5BF9\u5E94\u56FE\u7247\u6CA1\u4E0A\u4F20\u6210\u529F\uFF0C\u672C\u5730\u5F15\u7528\u4E0D\u53D7\u5F71\u54CD\uFF09`);
    } catch (error) {
      ctx.logger.warn(`\u6E05\u7406\u56FE\u7247\u5360\u4F4D\u5757\u5931\u8D25\uFF0C\u6587\u6863\u91CC\u53EF\u80FD\u6B8B\u7559\u5360\u4F4D\uFF1A${describeError(error)}`);
    }
  }
  return result;
}
function buildUploadMessage(localText, images, warnings) {
  const parts = [];
  if (localText.length === 0)
    parts.push("\u7A7A\u7B14\u8BB0\u5728\u6587\u6863\u6A21\u5F0F\u4E5F\u4F1A\u540C\u6B65\uFF1A\u6B63\u6587\u4E3A\u7A7A\uFF0C\u98DE\u4E66\u4FA7\u53EA\u6709\u6807\u9898\uFF08md \u6A21\u5F0F\u4F1A\u8DF3\u8FC7\u7A7A\u6587\u4EF6\uFF09");
  if (images.uploaded > 0 || images.reused > 0)
    parts.push(`\u56FE\u7247\uFF1A\u65B0\u4E0A\u4F20 ${images.uploaded} \u5F20\u3001\u590D\u7528\u5DF2\u4E0A\u4F20 ${images.reused} \u5F20`);
  if (images.failures.length > 0) {
    parts.push(`\u56FE\u7247\u5931\u8D25 ${images.failures.length} \u5F20\uFF08\u5DF2\u6E05\u7406\u5360\u4F4D\u5757 ${images.cleaned} \u4E2A\uFF09\uFF1A${images.failures.join("\uFF1B")}`);
  }
  if (warnings.length > 0)
    parts.push(warnings.join("\uFF1B"));
  return parts.length > 0 ? parts.join(" \xB7 ") : void 0;
}
function extensionFor(contentType, url, alt) {
  const mime = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (IMAGE_MIME_EXT[mime])
    return IMAGE_MIME_EXT[mime];
  for (const candidate of [url, alt]) {
    const match = /\.(png|jpe?g|gif|bmp|webp|tiff?|svg)(?:[?#]|$)/i.exec(candidate);
    if (match)
      return `.${match[1].toLowerCase().replace(/^jpeg$/, "jpg")}`;
  }
  return ".png";
}
function bytesEqual(left, right) {
  if (left.byteLength !== right.byteLength)
    return false;
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index])
      return false;
  }
  return true;
}
function attachmentName(token, alt, ext) {
  const altName = alt.trim();
  if (altName && !/[\\/:\x00-\x1f\[\]|]/.test(altName) && /\.(png|jpe?g|gif|bmp|webp|tiff?|svg)$/i.test(altName))
    return altName;
  return `image-${token.slice(-8)}${ext}`;
}
function withSuffix(name, index) {
  const match = /^(.*?)(\.[^.]*)?$/.exec(name);
  const stem = match?.[1] ?? name;
  const suffix = match?.[2] ?? "";
  return `${stem}-${index}${suffix}`;
}
async function resolveAttachmentPath(ctx, folder, name, bytes) {
  const join = (fileName) => folder ? `${folder}/${fileName}` : fileName;
  const primary = join(name);
  if (!existsLocally2(ctx.app, primary))
    return primary;
  try {
    if (bytesEqual(await ctx.readBinary(primary), bytes))
      return primary;
  } catch (error) {
    ctx.logger.warn(`\u8BFB\u53D6\u5DF2\u6709\u9644\u4EF6 ${primary} \u5931\u8D25\uFF0C\u6309\u65B0\u6587\u4EF6\u5904\u7406\uFF1A${describeError(error)}`);
  }
  for (let index = 1; index < 100; index += 1) {
    const candidate = join(withSuffix(name, index));
    if (!existsLocally2(ctx.app, candidate))
      return candidate;
  }
  return void 0;
}
async function knownImagePath(ctx, hash) {
  for (const record of [...Object.values(ctx.state.images), ...Object.values(ctx.state.imageUploads)]) {
    if (record.hash === hash && record.path && existsLocally2(ctx.app, record.path) && await ctx.hashBytes(await ctx.readBinary(record.path)) === hash)
      return record.path;
  }
  return void 0;
}
async function downloadRemoteImage(ctx, options) {
  try {
    const downloaded = await downloadDocMedia(ctx.client, options.token);
    if (downloaded.bytes.byteLength > REMOTE_IMAGE_MAX_BYTES) {
      options.warnings.push(`\u7D20\u6750 ${options.token} \u8D85\u8FC7 20MB\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u5F15\u7528\u4FDD\u6301\u539F\u6837\uFF09`);
      return void 0;
    }
    const hash = await ctx.hashBytes(downloaded.bytes);
    const known = await knownImagePath(ctx, hash);
    if (known) {
      ctx.state.images[options.token] = { path: known, token: options.token, hash, at: Date.now() };
      ctx.logger.debug(`\u8FDC\u7AEF\u56FE\u7247 ${options.token} \u4E0E\u672C\u5730\u5DF2\u6709\u6587\u4EF6\u5185\u5BB9\u4E00\u81F4\uFF0C\u590D\u7528 ${known}`);
      return known;
    }
    const folder = prefixLocalPath(
      ctx.settings.localFolder ?? "",
      ctx.settings.attachmentFolder.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
    );
    const ext = extensionFor(downloaded.contentType, options.url, options.alt);
    const name = attachmentName(options.token, options.alt, ext);
    const path = await resolveAttachmentPath(ctx, folder, name, downloaded.bytes);
    if (!path) {
      options.warnings.push(`\u9644\u4EF6 ${name} \u540C\u540D\u6587\u4EF6\u8FC7\u591A\uFF0C\u672A\u843D\u76D8\uFF08\u5F15\u7528\u4FDD\u6301\u539F\u6837\uFF09`);
      return void 0;
    }
    if (!existsLocally2(ctx.app, path))
      await writeLocalBytes(ctx.app, path, downloaded.bytes);
    ctx.state.images[options.token] = { path, token: options.token, hash, at: Date.now() };
    ctx.logger.info(`\u5DF2\u4E0B\u8F7D\u8FDC\u7AEF\u56FE\u7247 ${options.token} \u2192 ${path}`);
    return path;
  } catch (error) {
    ctx.logger.warn(`\u4E0B\u8F7D\u7D20\u6750 ${options.token} \u5931\u8D25\uFF1A${describeError(error)}`);
    options.warnings.push(`\u7B2C ${options.token} \u5F20\u56FE\u4E0B\u8F7D\u5931\u8D25\uFF08${describeError(error)}\uFF09\uFF0C\u5F15\u7528\u4FDD\u6301\u539F\u6837`);
    return void 0;
  }
}
async function prepareRemoteImages(ctx, fetched, options) {
  const map = /* @__PURE__ */ new Map();
  if (!ruleEnabled(ctx.rules, "toObsidian", "image-download"))
    return map;
  const refs = collectRemoteImages(fetched);
  if (refs.length === 0)
    return map;
  let blocks;
  if (refs.some((ref) => !ref.token)) {
    try {
      const listed = await listDocImageBlocks(ctx.client, options.documentId);
      if (listed.length === refs.length) {
        blocks = listed;
      } else {
        options.warnings.push(
          `\u53D6\u56DE\u5185\u5BB9\u91CC\u6709 ${refs.length} \u5F20\u56FE\uFF0C\u4F46\u6587\u6863\u91CC\u8BFB\u5230 ${listed.length} \u4E2A\u56FE\u7247\u5757\uFF0C\u6570\u91CF\u4E0D\u4E00\u81F4\uFF0C\u672A\u6309\u987A\u5E8F\u5339\u914D\uFF08\u8FD9\u4E9B\u56FE\u7247\u4FDD\u6301\u539F\u6837\uFF09`
        );
      }
    } catch (error) {
      options.warnings.push(`\u8BFB\u53D6\u6587\u6863\u56FE\u7247\u5757\u5931\u8D25\uFF0C\u65E0\u6CD5\u89E3\u6790\u56FE\u7247\u7D20\u6750\uFF1A${describeError(error)}`);
    }
  }
  const pathByToken = /* @__PURE__ */ new Map();
  for (const ref of refs) {
    const token = ref.token ?? blocks?.[ref.index]?.fileToken;
    if (!token) {
      options.warnings.push(`\u7B2C ${ref.index + 1} \u5F20\u56FE\u62FF\u4E0D\u5230\u7D20\u6750 token\uFF0C\u5F15\u7528\u4FDD\u6301\u539F\u6837`);
      continue;
    }
    let localPath = pathByToken.get(token);
    if (!localPath) {
      const known = ctx.state.images[token];
      if (known?.hash && existsLocally2(ctx.app, known.path) && await ctx.hashBytes(await ctx.readBinary(known.path)) === known.hash) {
        localPath = known.path;
      } else {
        localPath = await downloadRemoteImage(ctx, { token, alt: ref.alt, url: ref.url, warnings: options.warnings });
      }
      if (localPath)
        pathByToken.set(token, localPath);
    }
    if (localPath)
      map.set(ref.raw, localPath);
  }
  return map;
}
async function prepareRemoteWhiteboards(ctx, fetched, options) {
  const map = /* @__PURE__ */ new Map();
  if (!ruleEnabled(ctx.rules, "toObsidian", "feishu-whiteboard-render"))
    return map;
  const refs = collectRemoteWhiteboards(fetched);
  if (refs.length === 0)
    return map;
  const folder = prefixLocalPath(
    ctx.settings.localFolder ?? "",
    ctx.settings.attachmentFolder.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
  );
  for (const ref of refs) {
    try {
      const nodes = await fetchWhiteboardNodes(ctx.client, ref.token);
      const svg = renderWhiteboardSvg(nodes);
      if (!svg) {
        options.warnings.push(`\u753B\u677F ${ref.token} \u6CA1\u6709\u53EF\u6E32\u67D3\u7684\u8282\u70B9\uFF08\u672A\u6388\u6743\u6216\u4E3A\u7A7A\uFF09\uFF0C\u5DF2\u7528\u5360\u4F4D\u63D0\u793A`);
        continue;
      }
      const candidate = await resolveAttachmentPath(ctx, folder, `whiteboard-${ref.token.slice(-8)}.svg`, encodeText(svg));
      if (!candidate) {
        options.warnings.push(`\u753B\u677F SVG whiteboard-${ref.token.slice(-8)}.svg \u540C\u540D\u6587\u4EF6\u8FC7\u591A\uFF0C\u672A\u843D\u76D8\uFF08\u5DF2\u7528\u5360\u4F4D\u63D0\u793A\uFF09`);
        continue;
      }
      if (!existsLocally2(ctx.app, candidate))
        await writeLocalBytes(ctx.app, candidate, encodeText(svg));
      ctx.state.images[`wb_${ref.token}`] = { path: candidate, token: ref.token, hash: await ctx.hashText(svg), at: Date.now() };
      ctx.logger.info(`\u753B\u677F\u5DF2\u6E32\u67D3\u4E3A SVG\uFF1A${candidate}`);
      map.set(ref.raw, candidate);
    } catch (error) {
      options.warnings.push(`\u753B\u677F ${ref.token} \u6E32\u67D3\u5931\u8D25\uFF08${describeError(error)}\uFF09\uFF0C\u5DF2\u7528\u5360\u4F4D\u63D0\u793A`);
    }
  }
  return map;
}
function attachmentFileName(rawName, token) {
  const clean = rawName.replace(/[\\/:*?"<>|\x00-\x1f]/g, "").trim();
  return clean || `attachment-${token.slice(-8)}`;
}
async function prepareRemoteFileAttachments(ctx, fetched, options) {
  const map = /* @__PURE__ */ new Map();
  if (!ruleEnabled(ctx.rules, "toObsidian", "feishu-file-attachment"))
    return map;
  const refs = collectRemoteFileAttachments(fetched);
  if (refs.length === 0)
    return map;
  const folder = prefixLocalPath(
    ctx.settings.localFolder ?? "",
    ctx.settings.attachmentFolder.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
  );
  const seenTokens = /* @__PURE__ */ new Set();
  for (const ref of refs) {
    if (seenTokens.has(ref.token)) {
      const known = map.get([...map.keys()].find((raw) => raw.includes(`token="${ref.token}"`)) ?? "");
      if (known)
        map.set(ref.raw, known);
      continue;
    }
    seenTokens.add(ref.token);
    try {
      const downloaded = await downloadDocMedia(ctx.client, ref.token);
      if (downloaded.bytes.byteLength > REMOTE_IMAGE_MAX_BYTES) {
        options.warnings.push(`\u9644\u4EF6 ${ref.name} \u8D85\u8FC7 20MB\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u5F15\u7528\u4FDD\u6301\u539F\u6837\uFF09`);
        continue;
      }
      const hash = await ctx.hashBytes(downloaded.bytes);
      const known = await knownImagePath(ctx, hash);
      let localPath;
      if (known) {
        localPath = known;
        ctx.logger.debug(`\u9644\u4EF6 ${ref.name} \u4E0E\u672C\u5730\u5DF2\u6709\u6587\u4EF6\u5185\u5BB9\u4E00\u81F4\uFF0C\u590D\u7528 ${known}`);
      } else {
        const name = attachmentFileName(ref.name, ref.token);
        const candidate = await resolveAttachmentPath(ctx, folder, name, downloaded.bytes);
        if (!candidate) {
          options.warnings.push(`\u9644\u4EF6 ${name} \u540C\u540D\u6587\u4EF6\u8FC7\u591A\uFF0C\u672A\u843D\u76D8\uFF08\u5F15\u7528\u4FDD\u6301\u539F\u6837\uFF09`);
          continue;
        }
        if (!existsLocally2(ctx.app, candidate))
          await writeLocalBytes(ctx.app, candidate, downloaded.bytes);
        localPath = candidate;
      }
      ctx.state.images[ref.token] = { path: localPath, token: ref.token, hash, at: Date.now() };
      ctx.logger.info(`\u5DF2\u4E0B\u8F7D\u8FDC\u7AEF\u9644\u4EF6 ${ref.name} \u2192 ${localPath}`);
      map.set(ref.raw, localPath);
    } catch (error) {
      options.warnings.push(`\u9644\u4EF6 ${ref.name} \u4E0B\u8F7D\u5931\u8D25\uFF08${describeError(error)}\uFF09\uFF0C\u5F15\u7528\u4FDD\u6301\u539F\u6837`);
    }
  }
  return map;
}

// src/sync/docEngine.ts
init_types();
init_profileStore();
var DocSyncEngine = class {
  constructor(deps) {
    this.deps = deps;
    this.syncing = false;
  }
  isSyncing() {
    return this.syncing;
  }
  createClient() {
    return new FeishuClient((force) => this.deps.auth.getToken(force), this.deps.logger);
  }
  async listSpaces() {
    return listSpaces(this.createClient());
  }
  /** 二开：按节点令牌解析知识库节点（添加知识库向导用）。 */
  async resolveWikiNode(token) {
    return getNodeByToken(this.createClient(), token, "wiki");
  }
  async run(options) {
    if (this.syncing)
      throw new Error("\u5DF2\u6709\u540C\u6B65\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
    this.syncing = true;
    try {
      return await this.runInternal(options);
    } finally {
      this.syncing = false;
    }
  }
  async runInternal(options) {
    const settings = this.deps.getSettings();
    const logger = this.deps.logger;
    validateSettings(settings);
    if (settings.docSource?.documentId) {
      return await this.runSingleDoc(options, settings.docSource.documentId);
    }
    let spaceId = parseTokenFromInput(settings.spaceId);
    let rootNodeToken = parseTokenFromInput(settings.rootNodeToken) || void 0;
    let resolvedRoot;
    if (options.preApprovedPlan)
      assertPlanCurrent(options.preApprovedPlan, settings);
    const client = this.createClient();
    if (rootNodeToken) {
      resolvedRoot = await resolveWikiRoot(client, rootNodeToken);
      if (resolvedRoot) {
        if (spaceId !== resolvedRoot.spaceId) {
          logger.info(`\u6309\u6839\u8282\u70B9\u81EA\u52A8\u5207\u6362\u77E5\u8BC6\u7A7A\u95F4\uFF1A${spaceId || "\u672A\u8BBE\u7F6E"} -> ${resolvedRoot.spaceId}`);
          spaceId = resolvedRoot.spaceId;
          settings.spaceId = resolvedRoot.spaceId;
          await this.deps.saveSettings();
        }
        if (rootNodeToken !== resolvedRoot.nodeToken) {
          logger.info("\u6839\u8282\u70B9\u662F\u5FEB\u6377\u65B9\u5F0F\uFF0C\u5DF2\u6539\u7528\u5176\u539F\u59CB\u77E5\u8BC6\u5E93\u8282\u70B9");
          rootNodeToken = resolvedRoot.nodeToken;
        }
      } else {
        logger.debug("\u6839\u8282\u70B9\u67E5\u8BE2\u6CA1\u6709\u8FD4\u56DE\u7A7A\u95F4\u4FE1\u606F\uFF0C\u7EE7\u7EED\u4F7F\u7528\u8BBE\u7F6E\u91CC\u7684 space_id");
      }
    }
    if (!spaceId)
      throw new Error("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u77E5\u8BC6\u5E93 space_id\uFF0C\u6216\u63D0\u4F9B\u53EF\u8BBF\u95EE\u7684 /wiki/ \u6839\u8282\u70B9\u94FE\u63A5");
    const filter = new PathFilter(settings.excludePatterns);
    if (prepareTarget(settings, spaceId, rootNodeToken ?? "", "doc")) {
      logger.warn("\u540C\u6B65\u76EE\u6807\u6216\u6A21\u5F0F\u5DF2\u53D8\u66F4\uFF0C\u5DF2\u6E05\u7A7A\u65E7\u6620\u5C04\uFF0C\u672C\u8F6E\u6309\u9996\u6B21\u5BF9\u63A5\u5224\u5B9A");
    }
    try {
      const rules = await this.rules();
      if (options.preApprovedPlan) {
        if (options.preApprovedPlan.publishRulesFingerprint !== publishRulesFingerprint(rules) || options.preApprovedPlan.pullRulesFingerprint !== pullRulesFingerprint(rules)) {
          throw new Error("\u9884\u89C8\u540E\u8F6C\u6362\u89C4\u5219\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8\u540C\u6B65\u8BA1\u5212");
        }
        const plan2 = filterPlan(options.preApprovedPlan, options.mode);
        return await this.execute(plan2, options, { settings, client, spaceId, rootNodeToken, filter, rules });
      }
      if (!rootNodeToken && !settings.state.folders[""]?.nodeToken) {
        const title = settings.rootPageTitle.trim() || this.deps.app.vault.getName();
        try {
          const topLevel = await listNodes(client, spaceId);
          const found = topLevel.find((node) => node.title === title && node.obj_type !== "file");
          if (found?.node_token) {
            settings.state.folders[""] = { nodeToken: found.node_token };
            logger.info(`\u8BC6\u522B\u5230\u5DF2\u6709\u7684\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762\u300C${title}\u300D\uFF0C\u590D\u7528\u5B83\u5B58\u653E vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0`);
          }
        } catch (error) {
          throw new Error(`\u8BFB\u53D6\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762\u5931\u8D25\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65\u4EE5\u907F\u514D\u91CD\u590D\u521B\u5EFA\uFF1A${String(error)}`);
        }
      }
      options.onProgress?.("\u626B\u63CF\u672C\u5730\u7B14\u8BB0\u2026");
      const local = scanLocalNotes(this.deps.app, filter, settings.localFolder);
      validateLocalPaths(local.keys(), settings);
      options.onProgress?.("\u8BFB\u53D6\u98DE\u4E66\u77E5\u8BC6\u5E93\u8282\u70B9\u6811\u2026");
      const skippedNonMarkdown = [];
      const rootEntry = settings.includeRootPage && resolvedRoot && resolvedRoot.objType === "docx" && resolvedRoot.title ? {
        nodeToken: resolvedRoot.nodeToken,
        objToken: resolvedRoot.objToken,
        objType: resolvedRoot.objType,
        parentNodeToken: resolvedRoot.parentNodeToken,
        title: sanitizeVaultSegment(resolvedRoot.title),
        relDir: "",
        depth: 0
      } : void 0;
      const entries = await walkWikiTree(client, spaceId, rootNodeToken, {
        rootContainerNode: settings.state.folders[""]?.nodeToken,
        rootEntry,
        onProgress: (visited) => {
          if (visited % 50 === 0)
            options.onProgress?.(`\u8BFB\u53D6\u98DE\u4E66\u77E5\u8BC6\u5E93\u8282\u70B9\u6811\u2026\uFF08\u5DF2\u89C1 ${visited} \u4E2A\u8282\u70B9\uFF09`);
        },
        onSkippedNonMarkdown: (node) => skippedNonMarkdown.push(node)
      });
      const unsyncedCounts = /* @__PURE__ */ new Map();
      for (const group of countUnsyncedLeafNodes(entries, ["docx"])) {
        unsyncedCounts.set(group.objType, group.count);
      }
      if (skippedNonMarkdown.length > 0) {
        unsyncedCounts.set("file", (unsyncedCounts.get("file") ?? 0) + skippedNonMarkdown.length);
      }
      const unsynced = [...unsyncedCounts.entries()].map(([objType, count]) => ({ objType, count })).sort((a, b) => b.count - a.count);
      const index = buildDocRemoteIndex({
        entries,
        state: settings.state,
        folderMode: settings.folderMode,
        flatSeparator: settings.flatSeparator,
        rootContainerNode: settings.state.folders[""]?.nodeToken,
        rootDocumentNode: rootEntry?.nodeToken,
        localFolder: settings.localFolder,
        isExcluded: (relPath) => filter.isExcluded(relPath)
      });
      if (index.warnings.length)
        throw new Error(`\u8FDC\u7AEF\u8DEF\u5F84\u5B58\u5728\u6B67\u4E49\uFF0C\u8BF7\u5148\u5904\u7406\u518D\u540C\u6B65\uFF1A${index.warnings.join("\uFF1B")}`);
      const cache = createDocPlanCache();
      const containerDocIds = [...index.notes.values()].filter((note) => note.containerUnverified).map((note) => note.documentId);
      options.onProgress?.("\u8BFB\u53D6\u8FDC\u7AEF\u6587\u6863\u5143\u6570\u636E\u2026");
      const remoteModifiedTimes = settings.docVerifyRemoteByContent ? /* @__PURE__ */ new Map() : await this.batchDocumentModifyTimes(client, settings.state, containerDocIds);
      if (remoteModifiedTimes.size === 0 && Object.keys(settings.state.docRecords).length > 0) {
        logger.debug("\u6587\u6863\u6A21\u5F0F\uFF1A\u6CA1\u62FF\u5230\u53EF\u7528\u7684\u8FDC\u7AEF\u4FEE\u6539\u65F6\u95F4\uFF0C\u672C\u8F6E\u9000\u56DE\u9010\u7BC7\u53D6\u56DE\u6821\u9A8C");
      }
      if (settings.docVerifyRemoteByContent) {
        logger.debug("\u6587\u6863\u6A21\u5F0F\uFF1A\u5DF2\u6253\u5F00\u300C\u6BCF\u8F6E\u53D6\u56DE\u5168\u6587\u6821\u9A8C\u300D\uFF0C\u672C\u8F6E\u5FFD\u7565\u4FEE\u6539\u65F6\u95F4\u6233");
      }
      if (containerDocIds.length > 0) {
        options.onProgress?.("\u6821\u9A8C\u76EE\u5F55\u9875\u9762\u662F\u5426\u5E26\u6B63\u6587\u2026");
        await pruneEmptyContainerNotes({
          notes: index.notes,
          state: settings.state,
          modifyTimes: remoteModifiedTimes,
          cache,
          fetcher: (documentId) => this.fetchMarkdown(client, documentId)
        });
      }
      const clashWarnings = resolveDocNotePathClashes(index.notes);
      if (clashWarnings.length)
        throw new Error(`\u8FDC\u7AEF\u8DEF\u5F84\u5B58\u5728\u6B67\u4E49\uFF0C\u8BF7\u5148\u5904\u7406\u518D\u540C\u6B65\uFF1A${clashWarnings.join("\uFF1B")}`);
      if (settings.folderMode === "nodes") {
        for (const [relDir, container] of index.containers) {
          const known = settings.state.folders[relDir];
          if (!known || known.nodeToken !== container.nodeToken) {
            settings.state.folders[relDir] = { nodeToken: container.nodeToken, parentNodeToken: container.parentNodeToken };
          }
        }
      }
      logger.info(
        `\u6587\u6863\u6A21\u5F0F\uFF1A\u8FDC\u7AEF\u8BC6\u522B\u5230 ${index.notes.size} \u7BC7\u6587\u6863\u3001${index.containers.size} \u4E2A\u76EE\u5F55\u8282\u70B9\uFF1B\u672C\u5730 ${local.size} \u7BC7\u7B14\u8BB0`
      );
      const planned = await buildDocPlan({
        state: settings.state,
        local,
        remote: index,
        settings,
        rules,
        isExcluded: (relPath) => filter.isExcluded(relPath),
        recreateRemoteIfDeleted: settings.recreateRemoteIfDeleted,
        propagateLocalDelete: settings.propagateLocalDelete,
        propagateRemoteDelete: settings.propagateRemoteDelete,
        restoreLocalDeleted: settings.restoreLocalDeleted,
        cache,
        forcePush: options.forcePush === true,
        remoteModifiedTimes,
        verifyRemoteByContent: settings.docVerifyRemoteByContent,
        conflictPolicy: settings.conflictPolicy ?? "keep-both",
        readLocal: (relPath) => readLocalText(this.deps.app, relPath),
        hashText: (text) => this.hashText(text),
        hashFetched: (text) => this.hashFetched(text),
        fetchMarkdown: (documentId) => this.fetchMarkdown(client, documentId)
      });
      logger.debug(
        `\u6587\u6863\u6A21\u5F0F\uFF1A\u672C\u8F6E fetch \u6587\u6863 ${cache.fetchCount} \u6B21\u3001\u6279\u91CF\u5143\u6570\u636E ${remoteModifiedTimes.size > 0 ? "\u547D\u4E2D" : "\u672A\u547D\u4E2D"}\uFF08${settings.docVerifyRemoteByContent ? "\u5B89\u5168\u9600\u6253\u5F00\uFF1A\u6BCF\u8F6E\u5168\u6587\u6821\u9A8C" : "\u65F6\u95F4\u6233\u5FEB\u8DEF\u5F84"}\uFF09`
      );
      planned.unsynced = unsynced.length > 0 ? unsynced : void 0;
      const plan = deferDeletes(filterPlan(planned, options.mode), options.allowDeletes);
      plan.settingsFingerprint = planFingerprint(settings);
      if (options.dryRun) {
        return { plan, report: [], executed: false };
      }
      return await this.execute(plan, options, { settings, client, spaceId, rootNodeToken, filter, rules, cache, index });
    } catch (error) {
      await this.deps.saveSettings();
      throw error;
    }
  }
  /**
   * 二开：单篇云文档源（/docx/ 链接）的同步。
   * 不走知识库树：文档本身就是唯一的"远端笔记"。复用既有的四态判定（buildDocPlan）与
   * 执行器（executeDocPlan），因此图片下载、下行规则、只读档覆盖策略、冲突副本全部照常生效。
   * 仅拉取：推送与远端删除在此路径上一律过滤。
   */
  async runSingleDoc(options, documentId) {
    const settings = this.deps.getSettings();
    const client = this.createClient();
    const filter = new PathFilter(settings.excludePatterns);
    if (options.preApprovedPlan)
      assertPlanCurrent(options.preApprovedPlan, settings);
    try {
      const rules = await this.rules();
      options.onProgress?.("\u8BFB\u53D6\u5355\u7BC7\u6587\u6863\u4FE1\u606F\u2026");
      const metas = await batchQueryMetas(client, [documentId], "docx");
      const meta = metas.get(documentId);
      if (!meta) {
        throw new Error(`\u53D6\u4E0D\u5230\u6587\u6863\u4FE1\u606F\uFF08documentId=${documentId}\uFF09\u3002\u8BF7\u786E\u8BA4\u94FE\u63A5\u662F\u65B0\u7248\u6587\u6863\uFF08/docx/\uFF09\u4E14\u4F60\u7684\u8D26\u53F7\u6709\u8BFB\u53D6\u6743\u9650\u3002`);
      }
      const title = meta.title?.trim() || documentId;
      const existing = Object.entries(settings.state.docRecords).find(([, record]) => record.documentId === documentId);
      const safeTitle = sanitizeDirName(title);
      const baseName = safeTitle && safeTitle !== "." && safeTitle !== ".." ? safeTitle : documentId;
      const relPath = existing?.[0] ?? prefixLocalPath(settings.localFolder, `${baseName}.md`);
      if (filter.isExcluded(relPath)) {
        throw new Error(`\u5355\u7BC7\u6587\u6863\u7684\u843D\u4F4D\u8DEF\u5F84\u547D\u4E2D\u6392\u9664\u89C4\u5219\uFF1A${relPath}\uFF1B\u8BF7\u8C03\u6574\u6392\u9664\u89C4\u5219\u6216\u672C\u5730\u540C\u6B65\u76EE\u5F55`);
      }
      this.deps.logger.info(`\u5355\u7BC7\u6587\u6863\u6A21\u5F0F\uFF1A${title} \u2192 ${relPath}`);
      const index = {
        notes: /* @__PURE__ */ new Map([[relPath, { relPath, documentId, nodeToken: "", title }]]),
        containers: /* @__PURE__ */ new Map(),
        containerTitles: /* @__PURE__ */ new Set(),
        warnings: []
      };
      const local = scanLocalNotes(this.deps.app, filter, settings.localFolder);
      const cache = createDocPlanCache();
      const remoteModifiedTimes = /* @__PURE__ */ new Map();
      if (meta.modifiedTime)
        remoteModifiedTimes.set(documentId, meta.modifiedTime);
      const planned = await buildDocPlan({
        state: settings.state,
        local,
        remote: index,
        settings,
        rules,
        isExcluded: (relPath2) => filter.isExcluded(relPath2),
        recreateRemoteIfDeleted: false,
        propagateLocalDelete: false,
        propagateRemoteDelete: false,
        restoreLocalDeleted: true,
        cache,
        forcePush: false,
        remoteModifiedTimes,
        verifyRemoteByContent: settings.docVerifyRemoteByContent,
        conflictPolicy: settings.conflictPolicy ?? "keep-both",
        readLocal: (relPath2) => readLocalText(this.deps.app, relPath2),
        hashText: (text) => this.hashText(text),
        hashFetched: (text) => this.hashFetched(text),
        fetchMarkdown: (documentId2) => this.fetchMarkdown(client, documentId2)
      });
      const plan = deferDeletes(filterPlan(planned, "pull"), options.allowDeletes);
      plan.settingsFingerprint = planFingerprint(settings);
      if (options.dryRun) {
        return { plan, report: [], executed: false };
      }
      return await this.execute(plan, options, { settings, client, spaceId: "", rootNodeToken: void 0, filter, rules, cache, index });
    } catch (error) {
      await this.deps.saveSettings();
      throw error;
    }
  }
  async rules() {
    return loadRules(this.deps.app.vault.adapter, this.deps.logger);
  }
  async hashText(text) {
    return sha256Hex(new TextEncoder().encode(text).buffer);
  }
  /** 远端基线用"取回形态 + 图片 URL 归一化"：图片 URL 里可能带会过期的签名，不归一化会天天判成远端变了。 */
  async hashFetched(text) {
    return this.hashText(normalizeRemoteImageUrls(text));
  }
  async hashBytes(bytes) {
    return sha256Hex(bytes);
  }
  /** 上行：用 Obsidian 的链接解析把 ![[x.png]] / ![](path) 还原成 vault 里的真实文件 */
  imageResolver() {
    return (linkpath, sourcePath) => {
      const cache = this.deps.app.metadataCache;
      const target = cache?.getFirstLinkpathDest?.(linkpath, sourcePath);
      if (!target)
        return void 0;
      return { path: target.path, size: target.stat?.size ?? 0 };
    };
  }
  async fetchMarkdown(client, documentId) {
    return fetchDocumentMarkdown(client, documentId);
  }
  async execute(plan, options, context) {
    let allowPush = options.mode !== "pull";
    const allowPull = options.mode !== "push";
    let planForRun = plan;
    if (options.confirm) {
      const decision = await options.confirm(plan);
      if (decision === "cancel")
        return { plan, report: [], executed: false };
      if (decision === "pull-only") {
        allowPush = false;
        planForRun = filterPlan(plan, "pull");
      }
    }
    assertPlanCurrent(plan, context.settings);
    const cache = context.cache ?? createDocPlanCache();
    const local = scanLocalNotes(this.deps.app, context.filter, context.settings.localFolder);
    const containerTitles = new Set(context.index?.containerTitles ?? []);
    for (const relDir of Object.keys(context.settings.state.folders)) {
      const remoteDir = stripLocalFolder(context.settings.localFolder, relDir);
      if (remoteDir)
        containerTitles.add(basenameOf(remoteDir));
    }
    for (const relPath of local.keys()) {
      for (const segment of stripLocalFolder(context.settings.localFolder, dirnameOf(relPath)).split("/").filter(Boolean))
        containerTitles.add(segment);
    }
    const execContext = {
      app: this.deps.app,
      client: context.client,
      settings: context.settings,
      state: context.settings.state,
      logger: this.deps.logger,
      spaceId: context.spaceId,
      rootNodeToken: context.rootNodeToken,
      rules: context.rules,
      cache,
      containerTitles,
      hashText: (text) => this.hashText(text),
      hashFetched: (text) => this.hashFetched(text),
      hashBytes: (bytes) => this.hashBytes(bytes),
      resolveImage: this.imageResolver(),
      readBinary: (vaultPath) => readLocalBytes(this.deps.app, vaultPath),
      conflictPolicy: context.settings.conflictPolicy ?? "keep-both"
    };
    try {
      const report = await executeDocPlan(planForRun, execContext, {
        allowPush,
        allowPull,
        isEditorDirty: (relPath) => isEditorDirty(this.deps.app, relPath),
        onProgress: (message, done, total) => options.onProgress?.(`${message}\uFF08${done}/${total}\uFF09`)
      });
      const touched = touchedRelPaths(report);
      if (touched.size > 0)
        await this.refreshDocumentModifyTimes(context.client, context.settings.state, touched);
      return { plan: planForRun, report, executed: true };
    } finally {
      await this.deps.saveSettings();
    }
  }
  /** 批量取「最后修改时间」（Unix 秒字符串）：文档 id → 时间戳。取不到就返回空，调用方退回逐篇取回。 */
  async batchDocumentModifyTimes(client, state, extraTokens = []) {
    const tokens = Array.from(
      /* @__PURE__ */ new Set([...Object.values(state.docRecords).map((record) => record.documentId), ...extraTokens])
    ).filter(Boolean);
    if (tokens.length === 0)
      return /* @__PURE__ */ new Map();
    try {
      const metas = await batchQueryMetas(client, tokens, "docx");
      const times = /* @__PURE__ */ new Map();
      for (const [token, meta] of metas) {
        if (meta.modifiedTime)
          times.set(token, meta.modifiedTime);
      }
      return times;
    } catch (error) {
      this.deps.logger.warn(`\u6279\u91CF\u8BFB\u53D6\u8FDC\u7AEF\u6587\u6863\u5143\u6570\u636E\u5931\u8D25\uFF0C\u672C\u8F6E\u9000\u56DE\u9010\u7BC7\u53D6\u56DE\u6821\u9A8C\uFF1A${String(error)}`);
      return /* @__PURE__ */ new Map();
    }
  }
  async refreshDocumentModifyTimes(client, state, relPaths) {
    const tokens = Array.from(
      new Set([...relPaths].map((relPath) => state.docRecords[relPath]?.documentId).filter((token) => Boolean(token)))
    );
    if (tokens.length === 0)
      return;
    try {
      const metas = await batchQueryMetas(client, tokens, "docx");
      for (const record of Object.values(state.docRecords)) {
        const meta = metas.get(record.documentId);
        if (meta?.modifiedTime)
          record.remoteModifiedTime = meta.modifiedTime;
      }
    } catch (error) {
      this.deps.logger.warn(`\u5237\u65B0\u8FDC\u7AEF\u6587\u6863\u4FEE\u6539\u65F6\u95F4\u5931\u8D25\uFF08\u4E0B\u4E00\u8F6E\u4F1A\u9000\u56DE\u9010\u7BC7\u53D6\u56DE\uFF09\uFF1A${String(error)}`);
    }
  }
};
function touchedRelPaths(report) {
  const touched = /* @__PURE__ */ new Set();
  for (const entry of report) {
    if (!entry.ok)
      continue;
    if (["push", "create-remote", "pull", "create-local", "link"].includes(entry.action))
      touched.add(entry.relPath);
  }
  return touched;
}

// src/main.ts
init_types();

// src/ui/auth-modal.ts
var import_obsidian9 = require("obsidian");
var AuthCodeModal = class extends import_obsidian9.Modal {
  constructor(app, authorizeUrl, onSubmit, onCancel) {
    super(app);
    this.authorizeUrl = authorizeUrl;
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.value = "";
    this.submitted = false;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "\u624B\u52A8\u5B8C\u6210\u98DE\u4E66\u6388\u6743" });
    contentEl.createEl("p", {
      text: "\u5982\u679C\u672C\u5730\u56DE\u8C03\u670D\u52A1\u4E0D\u53EF\u7528\uFF0C\u53EF\u4EE5\u624B\u52A8\u5B8C\u6210\u6388\u6743\uFF1A\u5728\u6D4F\u89C8\u5668\u91CC\u6253\u5F00\u4E0B\u9762\u7684\u94FE\u63A5\u5E76\u540C\u610F\u6388\u6743\uFF0C\u9875\u9762\u53EF\u80FD\u663E\u793A\u65E0\u6CD5\u8BBF\u95EE\uFF0C\u4F46\u5730\u5740\u680F\u91CC\u5E26\u6709 code \u53C2\u6570\uFF0C\u628A\u6574\u6761\u5730\u5740\u6216 code \u7C98\u8D34\u5230\u4E0B\u9762\u5373\u53EF\u3002"
    });
    const link = contentEl.createEl("div", { cls: "feishu-sync-path" });
    link.createEl("a", { text: this.authorizeUrl, href: this.authorizeUrl });
    new import_obsidian9.Setting(contentEl).setName("\u6388\u6743\u7801\u6216\u56DE\u8C03\u5730\u5740").setDesc("\u7C98\u8D34 code \u53C2\u6570\uFF0C\u6216\u76F4\u63A5\u7C98\u8D34\u6D4F\u89C8\u5668\u5730\u5740\u680F\u91CC\u7684\u5B8C\u6574\u56DE\u8C03\u5730\u5740").addText(
      (text) => text.onChange((value) => {
        this.value = value;
      })
    );
    new import_obsidian9.Setting(contentEl).addButton(
      (button) => button.setButtonText("\u53D6\u6D88").onClick(() => {
        this.close();
      })
    ).addButton(
      (button) => button.setButtonText("\u63D0\u4EA4\u6388\u6743\u7801").setCta().onClick(async () => {
        const raw = this.value.trim();
        if (!raw)
          return;
        if (this.submitted)
          return;
        this.submitted = true;
        const code = extractCode(raw);
        await this.onSubmit(code);
        this.close();
      })
    );
  }
  onClose() {
    if (!this.submitted)
      this.onCancel();
    this.contentEl.empty();
  }
};
function extractCode(input) {
  const value = input.trim();
  if (!/^https?:\/\//i.test(value))
    return value;
  try {
    const url = new URL(value);
    return url.searchParams.get("code") ?? value;
  } catch {
    return value;
  }
}

// src/ui/plan-modal.ts
var import_obsidian10 = require("obsidian");
init_types();

// src/ui/format-warnings.ts
init_types();
function renderFormatWarnings(container, plan) {
  if (!plan.warnings?.length)
    return;
  const section = container.createEl("div", { cls: "feishu-sync-section" });
  section.createEl("h4", { text: `\u539F\u7A3F\u683C\u5F0F\u63D0\u793A\uFF08${plan.warnings.length}\uFF09` });
  for (const warning of plan.warnings.slice(0, 100)) {
    section.createEl("div", { cls: "feishu-sync-reason", text: `${warning.relPath}\uFF1A${warning.message}` });
  }
  if (plan.warnings.length > 100)
    section.createEl("div", { text: "\u4EC5\u663E\u793A\u524D 100 \u6761\u683C\u5F0F\u63D0\u793A" });
}
var UNSYNC_HINTS = {
  docx: "\u6587\u6863\u6A21\u5F0F\u53EF\u540C\u6B65\u98DE\u4E66\u6587\u6863",
  file: "\u6587\u4EF6\u955C\u50CF\u6A21\u5F0F\u53EF\u540C\u6B65 .md \u6587\u4EF6\u8282\u70B9"
};
function renderUnsyncedSummary(container, plan) {
  const groups = plan.unsynced;
  if (!groups?.length)
    return;
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  const detail = groups.map((group) => `${OBJ_TYPE_LABELS[group.objType] ?? group.objType} ${group.count}`).join(" \xB7 ");
  const hints = groups.map((group) => UNSYNC_HINTS[group.objType]).filter((hint) => Boolean(hint));
  const suffix = hints.length > 0 ? `\uFF08${hints.join("\uFF1B")}\uFF09` : "";
  container.createEl("div", {
    cls: "feishu-sync-reason",
    text: `\u53E6\u6709 ${total} \u4E2A\u8FDC\u7AEF\u5185\u5BB9\u4E0D\u53C2\u4E0E\u6B64\u6A21\u5F0F\u540C\u6B65\uFF1A${detail}${suffix}`
  });
}

// src/ui/plan-modal.ts
var GROUPS = [
  { key: "push", title: "\u4F1A\u4E0A\u4F20\u5230\u98DE\u4E66", actions: ["push", "create-remote"] },
  { key: "pull", title: "\u4F1A\u62C9\u53D6\u5230\u672C\u5730", actions: ["pull", "create-local"] },
  { key: "delete-remote", title: "\u4F1A\u5220\u9664\u8FDC\u7AEF\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09", actions: ["delete-remote"] },
  { key: "delete-local", title: "\u4F1A\u5220\u9664\u672C\u5730\u6587\u4EF6\uFF08\u79FB\u5165 .trash\uFF09", actions: ["delete-local"] },
  { key: "conflict", title: "\u51B2\u7A81\uFF08\u4FDD\u7559\u53CC\u65B9\uFF0C\u4E0D\u81EA\u52A8\u8986\u76D6\uFF09", actions: ["conflict"] },
  { key: "link", title: "\u53EA\u5EFA\u7ACB\u6620\u5C04", actions: ["link"] },
  { key: "observe", title: "\u4EC5\u63D0\u793A\uFF0C\u4E0D\u4F1A\u6539\u52A8\u4EFB\u4F55\u4E00\u8FB9", actions: ["local-deleted", "remote-deleted", "empty-local", "dirty-editor", "forget"] }
];
var PlanModal = class extends import_obsidian10.Modal {
  constructor(app, plan, resolve, titleSuffix = "") {
    super(app);
    this.plan = plan;
    this.resolve = resolve;
    this.titleSuffix = titleSuffix;
    this.decided = false;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: `\u98DE\u4E66\u540C\u6B65\u8BA1\u5212${this.titleSuffix}` });
    const summary = contentEl.createEl("div", { cls: "feishu-sync-summary" });
    const counts = Object.entries(this.plan.counts).filter(([action]) => action !== "skip").map(([action, count]) => `${ACTION_LABELS[action] ?? action} ${count}`).join(" \xB7 ");
    summary.createEl("div", {
      text: `\u672C\u5730 ${this.plan.localNoteCount} \u7BC7 \xB7 \u8FDC\u7AEF ${this.plan.remoteNoteCount} \u7BC7${counts ? ` \xB7 ${counts}` : " \xB7 \u65E0\u5F85\u5904\u7406\u6539\u52A8"}`
    });
    const skipped = this.plan.counts.skip ?? 0;
    if (skipped > 0) {
      summary.createEl("div", { text: `\u5DF2\u540C\u6B65\u4E14\u65E0\u53D8\u5316\uFF1A${skipped} \u7BC7`, cls: "feishu-sync-reason" });
    }
    renderUnsyncedSummary(summary, this.plan);
    renderFormatWarnings(contentEl, this.plan);
    for (const group of GROUPS) {
      const items = this.plan.items.filter((entry) => group.actions.includes(entry.action));
      if (items.length === 0)
        continue;
      const section = contentEl.createEl("div", { cls: "feishu-sync-section" });
      section.createEl("h4", { text: `${group.title}\uFF08${items.length}\uFF09` });
      const list = section.createEl("div", { cls: "feishu-sync-list" });
      for (const entry of items.slice(0, 200)) {
        renderItem(list, entry);
      }
      if (items.length > 200) {
        list.createEl("div", { text: `\u2026\u8FD8\u6709 ${items.length - 200} \u9879`, cls: "feishu-sync-reason" });
      }
    }
    new import_obsidian10.Setting(contentEl).addButton(
      (button) => button.setButtonText("\u53D6\u6D88").onClick(() => {
        this.decide("cancel");
        this.close();
      })
    ).addButton(
      (button) => button.setButtonText("\u4EC5\u62C9\u53D6\uFF08\u4E0D\u63A8\u9001\uFF09").onClick(() => {
        this.decide("pull-only");
        this.close();
      })
    ).addButton(
      (button) => button.setButtonText("\u6267\u884C\u5168\u90E8").setCta().onClick(() => {
        this.decide("all");
        this.close();
      })
    );
  }
  onClose() {
    this.contentEl.empty();
    this.decide("cancel");
  }
  decide(decision) {
    if (this.decided)
      return;
    this.decided = true;
    this.resolve(decision);
  }
};
function renderItem(container, entry) {
  const row = container.createEl("div", { cls: "feishu-sync-plan-item" });
  const badge = row.createEl("span", { cls: `feishu-sync-badge is-${badgeClass(entry.action)}`, text: ACTION_LABELS[entry.action] ?? entry.action });
  badge.setAttr("title", entry.action);
  row.createEl("span", { cls: "feishu-sync-path", text: entry.relPath });
  if (entry.reason) {
    row.createEl("span", { cls: "feishu-sync-reason", text: entry.reason });
  }
}
function badgeClass(action) {
  if (action === "push" || action === "create-remote")
    return "push";
  if (action === "pull" || action === "create-local")
    return "pull";
  if (action === "conflict")
    return "conflict";
  if (action === "delete-remote" || action === "delete-local")
    return "delete";
  return "other";
}

// src/ui/report-modal.ts
var import_obsidian11 = require("obsidian");
init_types();
var ReportModal = class extends import_obsidian11.Modal {
  constructor(app, plan, report, executed, titleSuffix = "") {
    super(app);
    this.plan = plan;
    this.report = report;
    this.executed = executed;
    this.titleSuffix = titleSuffix;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: `${this.executed ? "\u98DE\u4E66\u540C\u6B65\u7ED3\u679C" : "\u98DE\u4E66\u540C\u6B65\u8BA1\u5212\uFF08\u672A\u6267\u884C\uFF09"}${this.titleSuffix}` });
    const failed = this.report.filter((entry) => !entry.ok);
    const conflicts = this.report.filter((entry) => entry.action === "conflict");
    const changed = this.report.filter((entry) => entry.ok && isChange(entry.action));
    const summary = contentEl.createEl("div", { cls: "feishu-sync-summary" });
    summary.createEl("div", { text: `\u53D8\u66F4 ${changed.length} \u9879 \xB7 \u51B2\u7A81 ${conflicts.length} \u9879 \xB7 \u5931\u8D25 ${failed.length} \u9879` });
    const planCounts = Object.entries(this.plan.counts).filter(([action, count]) => action !== "skip" && count > 0).map(([action, count]) => `${ACTION_LABELS[action] ?? action} ${count}`).join(" \xB7 ");
    if (planCounts) {
      summary.createEl("div", { cls: "feishu-sync-reason", text: `\u672C\u6B21\u8BA1\u5212\uFF1A${planCounts}` });
    }
    renderUnsyncedSummary(summary, this.plan);
    renderFormatWarnings(contentEl, this.plan);
    renderSection(contentEl, "\u51B2\u7A81\u526F\u672C\uFF08\u672C\u5730\u4E0E\u8FDC\u7AEF\u5747\u672A\u6539\u52A8\uFF0C\u526F\u672C\u5728 .obsidian/feishu-sync/conflicts/\uFF09", conflicts, true);
    renderSection(contentEl, "\u5DF2\u6267\u884C", changed, false);
    renderSection(contentEl, "\u9700\u8981\u6CE8\u610F\uFF08\u672A\u81EA\u52A8\u5904\u7406\uFF09", this.report.filter((entry) => !isChange(entry.action) && entry.action !== "conflict"), false);
    renderSection(contentEl, "\u5931\u8D25", failed, false);
    new import_obsidian11.Setting(contentEl).addButton((button) => button.setButtonText("\u5173\u95ED").setCta().onClick(() => this.close()));
  }
  onClose() {
    this.contentEl.empty();
  }
};
function isChange(action) {
  return ["push", "create-remote", "pull", "create-local", "link", "delete-remote", "delete-local"].includes(action);
}
function renderSection(container, title, entries, isConflict) {
  if (entries.length === 0)
    return;
  const section = container.createEl("div", { cls: "feishu-sync-section" });
  section.createEl("h4", { text: `${title}\uFF08${entries.length}\uFF09` });
  const list = section.createEl("div", { cls: "feishu-sync-list" });
  for (const entry of entries.slice(0, 300)) {
    const row = list.createEl("div", { cls: "feishu-sync-plan-item" });
    const badge = row.createEl("span", {
      cls: `feishu-sync-badge is-${isConflict ? "conflict" : entry.ok ? "push" : "conflict"}`,
      text: entry.ok ? ACTION_LABELS[entry.action] ?? entry.action : "\u5931\u8D25"
    });
    badge.setAttr("title", entry.action);
    row.createEl("span", { cls: "feishu-sync-path", text: entry.relPath });
    if (entry.copyPath)
      row.createEl("span", { cls: "feishu-sync-reason", text: `\u526F\u672C\uFF1A${entry.copyPath}` });
    if (entry.message)
      row.createEl("span", { cls: "feishu-sync-reason", text: entry.message });
  }
  if (entries.length > 300) {
    list.createEl("div", { text: `\u2026\u8FD8\u6709 ${entries.length - 300} \u9879`, cls: "feishu-sync-reason" });
  }
}

// src/ui/add-wiki-modal.ts
var import_obsidian12 = require("obsidian");
init_profileStore();
var AddWikiModal = class extends import_obsidian12.Modal {
  constructor(app, deps) {
    super(app);
    this.resolved = null;
    this.scopeChoice = "node";
    this.direction = "pull";
    this.syncModeChoice = "doc";
    this.localFolder = "";
    this.busy = false;
    this.deps = deps;
  }
  onOpen() {
    this.titleEl.setText("\u6DFB\u52A0\u98DE\u4E66\u77E5\u8BC6\u5E93");
    this.contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u7C98\u8D34\u77E5\u8BC6\u5E93\u91CC\u4EFB\u610F\u9875\u9762\u7684 /wiki/ \u94FE\u63A5\u3001\u522B\u4EBA\u5206\u4EAB\u7684\u5355\u7BC7\u6587\u6863 /docx/ \u94FE\u63A5\uFF0C\u6216 /wiki/space/<id> \u7A7A\u95F4\u9875\u94FE\u63A5\u3002\u63D2\u4EF6\u4F1A\u81EA\u52A8\u89E3\u6790\u51FA\u7A7A\u95F4\u4E0E\u76EE\u5F55\uFF0C\u4E0D\u9700\u8981\u4F60\u53BB\u627E space_id\u3002"
    });
    const inputRow = new import_obsidian12.Setting(this.contentEl).setName("\u77E5\u8BC6\u5E93\u5730\u5740").setHeading();
    inputRow.addText((text) => {
      text.setPlaceholder("https://xxx.feishu.cn/wiki/\u2026 \u6216 /docx/\u2026 \u6216 /wiki/space/\u2026").onChange(() => {
        this.resolved = null;
        this.renderResult();
      });
      this.urlInput = text.inputEl;
    });
    inputRow.addButton((button) => button.setButtonText("\u89E3\u6790").setCta().onClick(() => void this.resolveInput()));
    this.resultEl = this.contentEl.createDiv();
    this.renderResult();
  }
  renderResult() {
    this.resultEl.empty();
    if (!this.resolved)
      return;
    const target = this.resolved;
    const summary = this.resultEl.createDiv({ cls: "setting-item-description" });
    if (target.documentId) {
      summary.createEl("div", { text: `\u5355\u7BC7\u6587\u6863\uFF1A${target.name}` });
      summary.createEl("div", { text: "\u8FD9\u662F\u4E0D\u5728\u4EFB\u4F55\u77E5\u8BC6\u5E93\u91CC\u7684\u72EC\u7ACB\u4E91\u6587\u6863\uFF0C\u53EA\u540C\u6B65\u8FD9\u4E00\u7BC7\uFF08\u4EC5\u62C9\u53D6\uFF09\u3002\u4F5C\u8005\u66F4\u65B0\u540E\uFF0C\u7528\u300C\u68C0\u67E5\u66F4\u65B0\u300D\u5373\u53EF\u8DDF\u8FDB\u3002" });
    } else {
      summary.createEl("div", { text: `\u7A7A\u95F4\uFF1A${target.name}\uFF08${target.spaceId}\uFF09` });
      if (target.nodeTitle) {
        summary.createEl("div", { text: `\u8282\u70B9\uFF1A${target.nodeTitle}${target.hasChildren ? "\uFF08\u542B\u5B50\u9875\u9762\uFF09" : "\uFF08\u65E0\u5B50\u9875\u9762\uFF09"}` });
      }
    }
    const scopeArea = this.resultEl.createDiv();
    if (target.documentId) {
    } else {
      new import_obsidian12.Setting(scopeArea).setName("\u540C\u6B65\u8303\u56F4").setHeading();
      if (target.spaceOnly) {
        scopeArea.createEl("div", { cls: "setting-item-description", text: "\u7A7A\u95F4\u9875\u94FE\u63A5\uFF1A\u4EE5\u6574\u4E2A\u7A7A\u95F4\u9876\u5C42\u4E3A\u540C\u6B65\u6839\uFF08\u8BE5\u5F62\u6001\u6CA1\u6709\u5355\u8282\u70B9\u6982\u5FF5\uFF09\u3002" });
        this.scopeChoice = "space";
      } else {
        const preferSpace = !target.hasChildren;
        this.scopeChoice = preferSpace ? "space" : "node";
        const options = [
          { value: "node", label: "\u4EC5\u8BE5\u8282\u70B9\u5B50\u6811", hint: "\u628A\u8FD9\u4E2A\u9875\u9762\uFF08\u542B\u6B63\u6587\uFF0C\u53EF\u9009\uFF09\u548C\u5B83\u7684\u5B50\u9875\u9762\u62C9\u5230\u672C\u5730\uFF1B\u63A8\u9001\u4E5F\u53EA\u53D1\u751F\u5728\u8FD9\u4E2A\u5B50\u6811\u91CC" },
          { value: "space", label: "\u6574\u4E2A\u7A7A\u95F4\u9876\u5C42", hint: "\u4EE5\u7A7A\u95F4\u9876\u5C42\u4E3A\u540C\u6B65\u6839\uFF1B\u9875\u9762\u672C\u8EAB\u662F\u9996\u9875\u6216\u6CA1\u6709\u5B50\u9875\u9762\u65F6\u66F4\u5408\u9002" }
        ];
        for (const option of options) {
          const row = scopeArea.createDiv({ cls: "feishu-wiki-option-row" });
          const radio = row.createEl("input", { type: "radio" });
          radio.name = "feishu-add-scope";
          radio.value = option.value;
          radio.checked = this.scopeChoice === option.value;
          radio.addEventListener("change", () => {
            if (radio.checked)
              this.scopeChoice = option.value;
          });
          const box = row.createDiv();
          box.createEl("div", { text: option.label });
          box.createEl("div", { cls: "setting-item-description", text: option.hint });
        }
        if (preferSpace) {
          scopeArea.createEl("div", {
            cls: "setting-item-description",
            text: "\u63D0\u793A\uFF1A\u8BE5\u8282\u70B9\u6CA1\u6709\u5B50\u9875\u9762\uFF0C\u4EE5\u5B83\u4E3A\u6839\u4F1A\u62C9\u5230\u7A7A\u5185\u5BB9\uFF0C\u5DF2\u9ED8\u8BA4\u9009\u300C\u6574\u4E2A\u7A7A\u95F4\u9876\u5C42\u300D\u3002"
          });
        }
      }
    }
    this.localFolder = suggestLocalFolder(this.deps.settings().localFolder, target.name);
    new import_obsidian12.Setting(this.resultEl).setName("\u672C\u5730\u540C\u6B65\u76EE\u5F55").setDesc("\u76F8\u5BF9 vault \u6839\u76EE\u5F55\uFF1B\u76EE\u5F55\u5DF2\u6709\u5185\u5BB9\u65F6\uFF0C\u9996\u6B21\u540C\u6B65\u4F1A\u6309\u300C\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\u624D\u5EFA\u6620\u5C04\u300D\u5904\u7406").addText((text) => {
      text.setValue(this.localFolder).onChange((value) => {
        this.localFolder = value.trim();
      });
    });
    new import_obsidian12.Setting(this.resultEl).setName("\u540C\u6B65\u65B9\u5F0F").setHeading();
    if (target.documentId) {
      this.direction = "pull";
      this.syncModeChoice = "doc";
      this.resultEl.createEl("div", {
        cls: "setting-item-description",
        text: "\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09\uFF1A\u628A\u8FD9\u7BC7\u6587\u6863\u62C9\u5230\u672C\u5730\u5E76\u8DDF\u8FDB\u4F5C\u8005\u66F4\u65B0\u3002\u5355\u7BC7\u5206\u4EAB\u6587\u6863\u4E0D\u652F\u6301\u63A8\u9001\u3002"
      });
    } else {
      this.syncModeChoice = "doc";
      const modeRow = this.resultEl.createDiv({ cls: "feishu-wiki-option-row" });
      const modeRadio = modeRow.createEl("input", { type: "radio" });
      modeRadio.name = "feishu-add-syncmode";
      modeRadio.checked = true;
      const modeBox = modeRow.createDiv();
      modeBox.createEl("div", { text: "\u6587\u6863\u6A21\u5F0F\uFF08\u63A8\u8350\uFF09" });
      modeBox.createEl("div", {
        cls: "setting-item-description",
        text: "\u628A\u98DE\u4E66\u65B0\u7248\u6587\u6863\u62C9\u6210\u672C\u5730 Markdown\uFF0C\u56FE\u7247/\u9644\u4EF6/\u753B\u677F\u81EA\u52A8\u5904\u7406\uFF1B\u8BFE\u7A0B\u5E93\u3001\u5206\u4EAB\u5E93\u90FD\u662F\u8FD9\u79CD"
      });
      modeRadio.addEventListener("change", () => {
        if (modeRadio.checked)
          this.syncModeChoice = "doc";
      });
      const mdRow = this.resultEl.createDiv({ cls: "feishu-wiki-option-row" });
      const mdRadio = mdRow.createEl("input", { type: "radio" });
      mdRadio.name = "feishu-add-syncmode";
      const mdBox = mdRow.createDiv();
      mdBox.createEl("div", { text: "\u6587\u4EF6\u955C\u50CF\uFF08\u539F\u751F Markdown\uFF09" });
      mdBox.createEl("div", {
        cls: "setting-item-description",
        text: "\u53EA\u540C\u6B65\u77E5\u8BC6\u5E93\u91CC\u771F\u6B63\u7684 .md \u6587\u4EF6\u8282\u70B9\uFF1B\u98DE\u4E66\u6587\u6863\u4E0D\u4F1A\u88AB\u62C9\u53D6"
      });
      mdRadio.addEventListener("change", () => {
        if (mdRadio.checked)
          this.syncModeChoice = "md";
      });
      const directionOptions = [
        { value: "pull", label: "\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09", hint: "\u53EA\u628A\u8FDC\u7AEF\u5185\u5BB9\u62C9\u5230\u672C\u5730\u5B66\u4E60\uFF1B\u51B2\u7A81\u9ED8\u8BA4\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF0C\u672C\u5730\u65E7\u7248\u81EA\u52A8\u53E6\u5B58\u526F\u672C" },
        { value: "both", label: "\u53CC\u5411\u534F\u4F5C", hint: "\u672C\u5730\u4E0E\u8FDC\u7AEF\u4E92\u76F8\u540C\u6B65\uFF1B\u9002\u5408\u4F60\u81EA\u5DF1\u6709\u7F16\u8F91\u6743\u9650\u3001\u4E24\u8FB9\u90FD\u8981\u5199\u7684\u5E93" },
        { value: "push", label: "\u4EC5\u63A8\u9001", hint: "\u628A\u672C\u5730\u5185\u5BB9\u5B9A\u671F\u53D1\u5E03\u5230\u8FDC\u7AEF\uFF1B\u4E0D\u62C9\u53D6\u8FDC\u7AEF\u6539\u52A8" }
      ];
      this.direction = "pull";
      for (const option of directionOptions) {
        const row = this.resultEl.createDiv({ cls: "feishu-wiki-option-row" });
        const radio = row.createEl("input", { type: "radio" });
        radio.name = "feishu-add-direction";
        radio.value = option.value;
        radio.checked = this.direction === option.value;
        radio.addEventListener("change", () => {
          if (radio.checked)
            this.direction = option.value;
        });
        const box = row.createDiv();
        box.createEl("div", { text: option.label });
        box.createEl("div", { cls: "setting-item-description", text: option.hint });
      }
      this.resultEl.createEl("div", {
        cls: "setting-item-description",
        text: "\u4E0D\u786E\u5B9A\u6743\u9650\u65F6\u9009\u300C\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09\u300D\u6700\u5B89\u5168\uFF1A\u5982\u679C\u4E4B\u540E\u53D1\u73B0\u6709\u7F16\u8F91\u6743\u9650\uFF0C\u968F\u65F6\u53EF\u4EE5\u5728\u8BBE\u7F6E\u91CC\u6539\u6210\u53CC\u5411\u534F\u4F5C\u3002"
      });
    }
    new import_obsidian12.Setting(this.resultEl).addButton(
      (button) => button.setButtonText("\u5B8C\u6210\u5E76\u5F00\u59CB\u9996\u6B21\u540C\u6B65\uFF08\u9884\u89C8\uFF09").setCta().onClick(() => void this.confirm())
    ).addExtraButton((button) => button.setIcon("cross").setTooltip("\u53D6\u6D88").onClick(() => this.close()));
  }
  async resolveInput() {
    if (this.busy)
      return;
    const parsed = parseWikiInput(this.urlInput?.value ?? "");
    if (parsed.kind === "invalid") {
      new import_obsidian12.Notice(parsed.reason, 5e3);
      return;
    }
    this.busy = true;
    try {
      const client = this.deps.createClient();
      if (parsed.kind === "docx") {
        const metas = await batchQueryMetas(client, [parsed.documentId], "docx");
        const meta = metas.get(parsed.documentId);
        if (!meta) {
          new import_obsidian12.Notice("\u89E3\u6790\u5931\u8D25\uFF1A\u53D6\u4E0D\u5230\u8FD9\u7BC7\u6587\u6863\u7684\u4FE1\u606F\u3002\u8BF7\u786E\u8BA4\u94FE\u63A5\u662F\u65B0\u7248\u6587\u6863\uFF08/docx/\uFF09\u4E14\u4F60\u7684\u8D26\u53F7\u6709\u8BFB\u53D6\u6743\u9650\uFF08\u5148\u5728\u98DE\u4E66\u91CC\u6253\u5F00\u4E00\u6B21\u518D\u8BD5\uFF09\u3002", 8e3);
          return;
        }
        this.resolved = {
          spaceId: "",
          nodeToken: "",
          name: meta.title?.trim() || `\u6587\u6863 ${parsed.documentId}`,
          nodeTitle: "",
          hasChildren: false,
          spaceOnly: false,
          documentId: parsed.documentId
        };
        this.renderResult();
        return;
      }
      if (parsed.kind === "node") {
        const node = await getNodeByToken(client, parsed.token, "wiki");
        const spaceId = ((node?.node_type === "shortcut" ? node?.origin_space_id : node?.space_id) ?? "").trim();
        if (!spaceId) {
          new import_obsidian12.Notice("\u89E3\u6790\u5931\u8D25\uFF1A\u5F53\u524D\u8D26\u53F7\u53EF\u80FD\u65E0\u6743\u8BBF\u95EE\u8BE5\u8282\u70B9\u3002\u8BF7\u5148\u5728\u98DE\u4E66\u91CC\u6253\u5F00\u4E00\u6B21\u8FD9\u4E2A\u9875\u9762\uFF0C\u518D\u56DE\u6765\u91CD\u8BD5\u3002", 8e3);
          return;
        }
        const nodeToken = ((node?.node_type === "shortcut" ? node?.origin_node_token : node?.node_token) ?? "").trim();
        const nodeTitle = (node?.title ?? "").trim();
        let spaceName = "";
        try {
          const spaces = await listSpaces(client);
          spaceName = spaces.find((item3) => item3.space_id === spaceId)?.name ?? "";
        } catch {
        }
        this.resolved = {
          spaceId,
          nodeToken,
          name: spaceName || nodeTitle || `\u7A7A\u95F4 ${spaceId}`,
          nodeTitle,
          hasChildren: node?.has_child === true,
          spaceOnly: false
        };
      } else {
        let spaceName = "";
        try {
          const spaces = await listSpaces(client);
          spaceName = spaces.find((item3) => item3.space_id === parsed.spaceId)?.name ?? "";
        } catch {
        }
        this.resolved = {
          spaceId: parsed.spaceId,
          nodeToken: "",
          name: spaceName || `\u7A7A\u95F4 ${parsed.spaceId}`,
          nodeTitle: "",
          hasChildren: false,
          spaceOnly: true
        };
      }
      this.renderResult();
    } catch (error) {
      new import_obsidian12.Notice(`\u89E3\u6790\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, 8e3);
    } finally {
      this.busy = false;
    }
  }
  async confirm() {
    if (!this.resolved) {
      new import_obsidian12.Notice("\u8BF7\u5148\u89E3\u6790\u77E5\u8BC6\u5E93\u5730\u5740");
      return;
    }
    const settings = this.deps.settings();
    const cleanDir = sanitizeDirName(this.localFolder);
    if (this.localFolder && cleanDir !== this.localFolder) {
      this.localFolder = this.localFolder.split("/").map((segment) => sanitizeDirName(segment)).filter(Boolean).join("/");
    }
    const name = this.resolved.name;
    const conflictName = findFolderConflict(settings, this.localFolder);
    if (conflictName) {
      new import_obsidian12.Notice(`\u672C\u5730\u76EE\u5F55\u4E0E\u77E5\u8BC6\u5E93\u300C${conflictName}\u300D\u91CD\u53E0\uFF0C\u4E24\u4E2A\u77E5\u8BC6\u5E93\u4F1A\u4E92\u76F8\u8986\u76D6\u3002\u8BF7\u6362\u4E00\u4E2A\u76EE\u5F55\u518D\u6DFB\u52A0\u3002`, 8e3);
      return;
    }
    const profileId = newProfileId();
    const isSingleDoc = Boolean(this.resolved.documentId);
    createAndActivateProfile(settings, {
      id: profileId,
      name,
      direction: isSingleDoc ? "pull" : this.direction,
      conflictPolicy: isSingleDoc || this.direction === "pull" ? "remote-wins" : "keep-both",
      docSource: this.resolved.documentId ? { documentId: this.resolved.documentId } : void 0,
      target: {
        spaceId: isSingleDoc ? "" : this.resolved.spaceId,
        rootNodeToken: !isSingleDoc && this.scopeChoice === "node" ? this.resolved.nodeToken : "",
        rootPageTitle: "",
        includeRootPage: !isSingleDoc && this.scopeChoice === "node",
        localFolder: this.localFolder,
        syncMode: isSingleDoc ? "doc" : this.syncModeChoice,
        folderMode: settings.folderMode,
        flatSeparator: settings.flatSeparator,
        excludePatterns: settings.excludePatterns,
        attachmentFolder: settings.attachmentFolder,
        attachmentLinkStyle: settings.attachmentLinkStyle,
        docVerifyRemoteByContent: settings.docVerifyRemoteByContent,
        restoreLocalDeleted: isSingleDoc || this.direction === "pull" ? true : settings.restoreLocalDeleted,
        recreateRemoteIfDeleted: false,
        propagateLocalDelete: false,
        propagateRemoteDelete: false,
        showPlanBeforeSync: true
      }
    });
    await this.deps.onFinish?.({ profileId, direction: isSingleDoc ? "pull" : this.direction });
    this.close();
  }
};

// src/ui/wiki-panel-modal.ts
var import_obsidian13 = require("obsidian");
init_profileStore();

// src/sync/updateCheck.ts
init_profileStore();
init_types();
async function resolveSpace(client, settings) {
  let spaceId = parseTokenFromInput(settings.spaceId);
  let rootNodeToken = parseTokenFromInput(settings.rootNodeToken) || void 0;
  let root;
  if (rootNodeToken) {
    try {
      root = await resolveWikiRoot(client, rootNodeToken);
    } catch {
    }
    if (root) {
      if (!spaceId)
        spaceId = root.spaceId;
      rootNodeToken = root.nodeToken;
    }
  }
  if (!spaceId)
    throw new Error("\u77E5\u8BC6\u5E93\u7F3A\u5C11 space_id\uFF0C\u65E0\u6CD5\u68C0\u67E5\u66F4\u65B0");
  return { spaceId, rootNodeToken, root };
}
function hasBaselineChange(baseline, latest) {
  return Boolean(baseline && latest && baseline !== latest);
}
async function countMdChanges(client, settings, logger) {
  const { spaceId, rootNodeToken } = await resolveSpace(client, settings);
  const filter = new PathFilter(settings.excludePatterns);
  const entries = await walkWikiTree(client, spaceId, rootNodeToken, {});
  let added = 0;
  const relPathByToken = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    if (entry.objType !== "file")
      continue;
    if (entry.relDir && filter.isExcluded(entry.relDir))
      continue;
    const raw = joinPath(entry.relDir, entry.title);
    const remoteRelPath = settings.folderMode === "flat" ? raw.split(settings.flatSeparator).join("/") : raw;
    const relPath = prefixLocalPath(settings.localFolder, remoteRelPath);
    if (filter.isExcluded(relPath))
      continue;
    const record = settings.state.records[relPath];
    if (record?.fileToken)
      relPathByToken.set(record.fileToken, relPath);
    else
      added += 1;
  }
  let changed = 0;
  if (relPathByToken.size > 0) {
    try {
      const metas = await batchQueryMetas(client, [...relPathByToken.keys()]);
      for (const [token, meta] of metas) {
        const relPath = relPathByToken.get(token);
        const record = relPath ? settings.state.records[relPath] : void 0;
        if (hasBaselineChange(record?.remoteModifiedTime, meta.modifiedTime))
          changed += 1;
      }
    } catch (error) {
      logger.debug(`\u66F4\u65B0\u68C0\u67E5\uFF1A\u8BFB\u53D6\u5143\u6570\u636E\u5931\u8D25\uFF0C\u672C\u8F6E\u53EA\u7EDF\u8BA1\u65B0\u589E\uFF08${String(error)}\uFF09`);
    }
  }
  return { changed, added, at: Date.now() };
}
async function countDocChanges(client, settings, logger) {
  const { spaceId, rootNodeToken, root } = await resolveSpace(client, settings);
  const filter = new PathFilter(settings.excludePatterns);
  const rootEntry = settings.includeRootPage && root && root.objType === "docx" && root.title ? {
    nodeToken: root.nodeToken,
    objToken: root.objToken,
    objType: root.objType,
    parentNodeToken: root.parentNodeToken,
    title: root.title,
    relDir: "",
    depth: 0
  } : void 0;
  const entries = await walkWikiTree(client, spaceId, rootNodeToken, { rootEntry });
  const index = buildDocRemoteIndex({
    entries,
    state: settings.state,
    folderMode: settings.folderMode,
    flatSeparator: settings.flatSeparator,
    rootContainerNode: settings.state.folders[""]?.nodeToken,
    rootDocumentNode: rootEntry?.nodeToken,
    localFolder: settings.localFolder,
    isExcluded: (relPath) => filter.isExcluded(relPath)
  });
  let added = 0;
  const knownIds = [];
  for (const note of index.notes.values()) {
    const record = settings.state.docRecords[note.relPath];
    if (record?.documentId)
      knownIds.push(record.documentId);
    else if (!note.containerUnverified)
      added += 1;
  }
  let changed = 0;
  if (knownIds.length > 0) {
    try {
      const metas = await batchQueryMetas(client, knownIds, "docx");
      for (const [token, meta] of metas) {
        const record = Object.values(settings.state.docRecords).find((item3) => item3.documentId === token);
        if (hasBaselineChange(record?.remoteModifiedTime, meta.modifiedTime))
          changed += 1;
      }
    } catch (error) {
      logger.debug(`\u66F4\u65B0\u68C0\u67E5\uFF1A\u8BFB\u53D6\u6587\u6863\u5143\u6570\u636E\u5931\u8D25\uFF0C\u672C\u8F6E\u53EA\u7EDF\u8BA1\u65B0\u589E\uFF08${String(error)}\uFF09`);
    }
  }
  return { changed, added, at: Date.now() };
}
async function countSingleDocChanges(client, settings) {
  const documentId = settings.docSource.documentId;
  const record = Object.values(settings.state.docRecords).find((item3) => item3.documentId === documentId);
  if (!record)
    return { changed: 0, added: 1, at: Date.now() };
  try {
    const metas = await batchQueryMetas(client, [documentId], "docx");
    const meta = metas.get(documentId);
    return { changed: hasBaselineChange(record.remoteModifiedTime, meta?.modifiedTime) ? 1 : 0, added: 0, at: Date.now() };
  } catch {
    return { changed: 0, added: 0, at: Date.now() };
  }
}
async function checkOneKnowledgeBase(settings, profileId, deps) {
  const profile = (settings.profiles ?? []).find((item3) => item3.id === profileId);
  if (!profile)
    return void 0;
  activateProfile(settings, profileId);
  const client = deps.createClient();
  const info = settings.docSource?.documentId ? await countSingleDocChanges(client, settings) : settings.syncMode === "doc" ? await countDocChanges(client, settings, deps.logger) : await countMdChanges(client, settings, deps.logger);
  profile.updateInfo = info;
  return info;
}
async function checkAllKnowledgeBases(settings, deps, options = {}) {
  const profiles = settings.profiles ?? [];
  if (profiles.length === 0)
    return { profilesWithUpdates: 0, totalUpdates: 0, failures: 0 };
  const originalId = settings.activeProfileId;
  let profilesWithUpdates = 0;
  let totalUpdates = 0;
  let failures = 0;
  let index = 0;
  for (const profile of profiles) {
    index += 1;
    options.onProgress?.(`\u68C0\u67E5\u66F4\u65B0\uFF08${index}/${profiles.length}\uFF09\uFF1A${profile.name}`);
    try {
      const info = await checkOneKnowledgeBase(settings, profile.id, deps);
      if (info && info.changed + info.added > 0) {
        profilesWithUpdates += 1;
        totalUpdates += info.changed + info.added;
      }
    } catch (error) {
      failures += 1;
      profile.updateInfo = void 0;
      deps.logger.warn(`\u66F4\u65B0\u68C0\u67E5\u5931\u8D25\uFF08${profile.name}\uFF09\uFF1A${String(error)}`);
    }
  }
  if (originalId && profiles.some((profile) => profile.id === originalId)) {
    activateProfile(settings, originalId);
  }
  await deps.saveSettings();
  return { profilesWithUpdates, totalUpdates, failures };
}
function profileUpdateCount(profile) {
  return profile.updateInfo ? profile.updateInfo.changed + profile.updateInfo.added : 0;
}

// src/ui/wiki-panel-modal.ts
var ACTION_VERB = { pull: "\u62C9\u53D6", push: "\u63A8\u9001", both: "\u540C\u6B65" };
var WikiPanelModal = class extends import_obsidian13.Modal {
  constructor(app, deps) {
    super(app);
    this.deps = deps;
    this.armedDelete = /* @__PURE__ */ new Set();
  }
  onOpen() {
    this.titleEl.setText("\u98DE\u4E66\u77E5\u8BC6\u5E93");
    this.renderContent();
  }
  onClose() {
    this.contentEl.empty();
    this.armedDelete.clear();
  }
  renderContent() {
    const { contentEl } = this;
    contentEl.empty();
    const profiles = this.deps.getProfiles();
    const pending = this.deps.pendingAction;
    const hint = pending ? `\u9009\u62E9\u8981${ACTION_VERB[pending]}\u7684\u77E5\u8BC6\u5E93\uFF1A\u70B9\u51FB\u884C\u5148\u9884\u89C8\u8BA1\u5212\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u6267\u884C\uFF1B\u4E5F\u53EF\u4EE5\u53EA\u70B9\u300C\u68C0\u67E5\u66F4\u65B0\u300D\u3002` : "\u7BA1\u7406\u77E5\u8BC6\u5E93\uFF1A\u70B9\u51FB\u884C\u6309\u5176\u540C\u6B65\u65B9\u5F0F\u6267\u884C\uFF08\u5148\u9884\u89C8\uFF09\uFF0C\u6216\u53EA\u68C0\u67E5\u66F4\u65B0\u3001\u5220\u9664\u77E5\u8BC6\u5E93\u3002";
    contentEl.createEl("p", { cls: "setting-item-description", text: hint });
    if (profiles.length === 0) {
      contentEl.createEl("p", {
        cls: "setting-item-description",
        text: "\u8FD8\u6CA1\u6709\u7BA1\u7406\u4EFB\u4F55\u77E5\u8BC6\u5E93\u3002\u70B9\u4E0B\u9762\u7684\u300C\u2795 \u6DFB\u52A0\u77E5\u8BC6\u5E93\u300D\uFF0C\u7C98\u8D34\u98DE\u4E66\u9875\u9762\u94FE\u63A5\u5373\u53EF\u3002"
      });
    } else {
      const list = contentEl.createDiv({ cls: "feishu-wiki-list" });
      for (const profile of profiles) {
        this.buildRow(list, profile);
      }
    }
    const footer = contentEl.createDiv({ cls: "feishu-wiki-footer" });
    const pullable = profiles.filter((profile) => profileUpdateCount(profile) > 0 && profile.direction !== "push");
    if (pullable.length > 0) {
      const pullAllBtn = footer.createEl("button", {
        text: `\u2B07 \u4E00\u952E\u62C9\u53D6\u5168\u90E8\u66F4\u65B0\uFF08${pullable.length}\u5E93\uFF09`,
        cls: "mod-cta"
      });
      pullAllBtn.disabled = this.deps.isBusy();
      pullAllBtn.onclick = () => {
        this.close();
        new BatchPullConfirmModal(
          this.app,
          pullable.map((profile) => ({ profile, count: profileUpdateCount(profile) })),
          () => this.deps.onPullAll(pullable.map((profile) => profile.id))
        ).open();
      };
    }
    const addBtn = footer.createEl("button", { text: "\u2795 \u6DFB\u52A0\u77E5\u8BC6\u5E93" });
    addBtn.onclick = () => {
      this.close();
      this.deps.onAdd();
    };
    const checkBtn = footer.createEl("button", { text: "\u68C0\u67E5\u5168\u90E8\u66F4\u65B0" });
    checkBtn.disabled = this.deps.isBusy();
    checkBtn.onclick = () => void this.runCheck(() => this.deps.onCheckAll());
    const settingsBtn = footer.createEl("button", { text: "\u8BBE\u7F6E" });
    settingsBtn.onclick = () => {
      this.close();
      this.deps.onOpenSettings();
    };
  }
  async runCheck(check) {
    if (this.deps.isBusy()) {
      return;
    }
    (this.contentEl.querySelector(".feishu-wiki-footer button:nth-child(2)") ?? null)?.setAttribute("disabled", "true");
    try {
      await check();
    } finally {
      this.renderContent();
    }
  }
  buildRow(container, profile) {
    const active = profile.id === this.deps.getActiveId();
    const updates = profileUpdateCount(profile);
    const row = container.createDiv({ cls: `feishu-wiki-row${active ? " is-active" : ""}` });
    const info = row.createDiv({ cls: "feishu-wiki-row-info" });
    const titleLine = info.createDiv({ cls: "feishu-wiki-row-title" });
    titleLine.createEl("span", { text: profile.name, cls: "feishu-wiki-row-name" });
    titleLine.createEl("span", { text: directionLabel(profile.direction), cls: "feishu-wiki-row-direction" });
    if (active)
      titleLine.createEl("span", { text: "\u5F53\u524D", cls: "feishu-wiki-row-active" });
    const meta = [];
    meta.push(profile.target.localFolder || "vault \u6839\u76EE\u5F55");
    meta.push(profile.docSource?.documentId ? "\u5355\u7BC7\u6587\u6863\uFF08\u53EA\u8BFB\uFF09" : profile.target.syncMode === "doc" ? "\u6587\u6863\u6A21\u5F0F" : "\u6587\u4EF6\u955C\u50CF");
    const last = profile.state?.lastSyncAt ? new Date(profile.state.lastSyncAt).toLocaleString(void 0, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "\u4ECE\u672A\u540C\u6B65";
    meta.push(`\u4E0A\u6B21\u540C\u6B65 ${last}`);
    info.createDiv({ cls: "feishu-wiki-row-meta", text: meta.join(" \xB7 ") });
    if (updates > 0 && profile.updateInfo) {
      const parts = [];
      if (profile.updateInfo.added > 0)
        parts.push(`\u65B0\u589E ${profile.updateInfo.added}`);
      if (profile.updateInfo.changed > 0)
        parts.push(`\u66F4\u65B0 ${profile.updateInfo.changed}`);
      const badge = info.createDiv({ cls: "feishu-wiki-row-updates", text: `\u2B07 \u6709\u66F4\u65B0 ${updates} \u7BC7\uFF08${parts.join(" \xB7 ")}\uFF09` });
      badge.setAttr("title", `\u68C0\u67E5\u4E8E ${new Date(profile.updateInfo.at).toLocaleString()}\uFF1B\u70B9\u300C\u62C9\u53D6\u300D\u5148\u9884\u89C8\u518D\u6267\u884C`);
    }
    const actions = row.createDiv({ cls: "feishu-wiki-row-actions" });
    const primaryAction = profile.direction === "pull" ? "pull" : profile.direction === "push" ? "push" : "both";
    const primaryLabel = profile.direction === "pull" ? "\u62C9\u53D6" : profile.direction === "push" ? "\u63A8\u9001" : "\u540C\u6B65";
    const primaryBtn = actions.createEl("button", { text: primaryLabel, cls: "mod-cta" });
    primaryBtn.disabled = this.deps.isBusy();
    primaryBtn.onclick = () => {
      this.close();
      this.deps.onRun(profile.id, primaryAction);
    };
    if (profile.direction === "both") {
      const pullBtn = actions.createEl("button", { text: "\u4EC5\u62C9\u53D6" });
      pullBtn.disabled = this.deps.isBusy();
      pullBtn.onclick = () => {
        this.close();
        this.deps.onRun(profile.id, "pull");
      };
    }
    const checkBtn = actions.createEl("button", { text: "\u68C0\u67E5\u66F4\u65B0" });
    checkBtn.disabled = this.deps.isBusy();
    checkBtn.onclick = () => void this.runCheck(() => this.deps.onCheckOne(profile.id));
    const deleteBtn = actions.createEl("button", { text: "\u5220\u9664", cls: "feishu-wiki-row-delete" });
    deleteBtn.onclick = () => {
      if (!this.armedDelete.has(profile.id)) {
        this.armedDelete.add(profile.id);
        deleteBtn.textContent = "\u786E\u8BA4\u5220\u9664";
        deleteBtn.addClass("mod-warning");
        return;
      }
      this.close();
      this.deps.onDelete(profile.id);
    };
    row.onclick = (event) => {
      if (event.target instanceof Element && event.target.closest("button"))
        return;
      this.close();
      this.deps.onRun(profile.id, primaryAction);
    };
  }
};
var BatchPullConfirmModal = class extends import_obsidian13.Modal {
  constructor(app, entries, onConfirm) {
    super(app);
    this.entries = entries;
    this.onConfirm = onConfirm;
  }
  onOpen() {
    this.titleEl.setText("\u4E00\u952E\u62C9\u53D6\u66F4\u65B0");
    const total = this.entries.reduce((sum, entry) => sum + entry.count, 0);
    this.contentEl.createEl("p", {
      cls: "setting-item-description",
      text: `\u5C06\u5BF9 ${this.entries.length} \u4E2A\u77E5\u8BC6\u5E93\u6267\u884C\u4EC5\u62C9\u53D6\uFF0C\u5171\u7EA6 ${total} \u7BC7\uFF1A`
    });
    const list = this.contentEl.createDiv({ cls: "feishu-sync-list" });
    for (const entry of this.entries) {
      const row = list.createDiv({ cls: "feishu-sync-plan-item" });
      row.createEl("span", { cls: "feishu-sync-badge is-pull", text: `\u2B07 ${entry.count}` });
      row.createEl("span", { cls: "feishu-sync-path", text: entry.profile.name });
      row.createEl("span", { cls: "feishu-sync-reason", text: directionLabel(entry.profile.direction) });
    }
    this.contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u9010\u5E93\u62C9\u53D6\u5230\u5404\u81EA\u76EE\u5F55\uFF0C\u4E0D\u4F1A\u5220\u9664\u4EFB\u4F55\u5185\u5BB9\u3001\u4E0D\u4F1A\u63A8\u9001\uFF1B\u672C\u5730\u6709\u6539\u52A8\u7684\u7B14\u8BB0\u4F1A\u53E6\u5B58\u526F\u672C\uFF08\u53EA\u8BFB\u5E93\uFF09\u6216\u751F\u6210\u51B2\u7A81\u526F\u672C\uFF08\u53CC\u5411\u5E93\uFF09\u3002"
    });
    new import_obsidian13.Setting(this.contentEl).addButton((button) => button.setButtonText("\u53D6\u6D88").onClick(() => this.close())).addButton(
      (button) => button.setButtonText(`\u62C9\u53D6 ${this.entries.length} \u4E2A\u77E5\u8BC6\u5E93`).setCta().onClick(() => {
        this.close();
        this.onConfirm();
      })
    );
  }
};
var BatchPullResultModal = class extends import_obsidian13.Modal {
  constructor(app, outcomes) {
    super(app);
    this.outcomes = outcomes;
  }
  onOpen() {
    this.titleEl.setText("\u4E00\u952E\u62C9\u53D6\u7ED3\u679C");
    const totalUpdated = this.outcomes.reduce((sum, item3) => sum + item3.updated, 0);
    const failed = this.outcomes.filter((item3) => !item3.ok).length;
    this.contentEl.createEl("p", {
      cls: "setting-item-description",
      text: `\u5171\u66F4\u65B0 ${totalUpdated} \u7BC7 \xB7 ${failed > 0 ? `${failed} \u4E2A\u77E5\u8BC6\u5E93\u6709\u5931\u8D25\u9879` : "\u5168\u90E8\u6210\u529F"}`
    });
    const list = this.contentEl.createDiv({ cls: "feishu-sync-list" });
    for (const outcome of this.outcomes) {
      const row = list.createDiv({ cls: "feishu-sync-plan-item" });
      row.createEl("span", {
        cls: `feishu-sync-badge is-${outcome.ok ? "pull" : "conflict"}`,
        text: outcome.ok ? "\u5B8C\u6210" : "\u5931\u8D25"
      });
      const text = [`\u66F4\u65B0 ${outcome.updated} \u7BC7`];
      if (outcome.conflicts > 0)
        text.push(`\u51B2\u7A81\u526F\u672C ${outcome.conflicts}`);
      if (outcome.failures > 0)
        text.push(`\u5931\u8D25 ${outcome.failures}`);
      if (outcome.message)
        text.push(outcome.message);
      const body = row.createEl("span", { cls: "feishu-sync-path", text: `${outcome.name}\uFF1A${text.join(" \xB7 ")}` });
      body.setAttr("style", "font-family: var(--font-interface);");
    }
    this.contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "\u51B2\u7A81\u526F\u672C\u5728 .obsidian/feishu-sync/conflicts/ \u4E0B\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u5185\u5BB9\u90FD\u672A\u88AB\u6539\u52A8\u3002"
    });
    new import_obsidian13.Setting(this.contentEl).addButton((button) => button.setButtonText("\u5173\u95ED").setCta().onClick(() => this.close()));
  }
};

// src/main.ts
init_profileStore();
var CHANGE_ACTIONS = /* @__PURE__ */ new Set(["push", "create-remote", "pull", "create-local", "link", "delete-remote", "delete-local"]);
function setNoticeMessage(notice, message) {
  const candidate = notice;
  if (typeof candidate.setMessage === "function")
    candidate.setMessage(message);
}
var FeishuWikiSyncPlugin = class extends import_obsidian14.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    this.statusBar = null;
    this.autoSyncHandle = null;
    this.syncInFlight = false;
  }
  /** 按设置里的同步模式选引擎，4 条命令与侧栏按钮都走这里。 */
  get engine() {
    return this.settings.syncMode === "doc" ? this.docEngine : this.mdEngine;
  }
  async onload() {
    await this.loadSettings();
    if (ensureProfilesMigrated(this.settings))
      await this.saveSettings();
    this.logger = new Logger(
      () => this.app,
      () => this.settings.debugLog
    );
    this.auth = new AuthManager(
      () => ({
        mode: this.settings.authMode,
        appId: this.settings.appId,
        appSecret: this.settings.appSecret,
        oauthScope: this.settings.oauthScope,
        redirectUri: this.settings.redirectUri
      }),
      () => this.settings.userTokens,
      async (tokens) => {
        this.settings.userTokens = tokens;
        await this.saveSettings();
      },
      this.logger
    );
    this.mdEngine = new SyncEngine({
      app: this.app,
      getSettings: () => this.settings,
      saveSettings: () => this.saveSettings(),
      auth: this.auth,
      logger: this.logger
    });
    this.docEngine = new DocSyncEngine({
      app: this.app,
      getSettings: () => this.settings,
      saveSettings: () => this.saveSettings(),
      auth: this.auth,
      logger: this.logger
    });
    this.statusBar = this.addStatusBarItem();
    this.statusBar.addClass("mod-clickable");
    this.registerDomEvent(this.statusBar, "click", () => this.openWikiPanel());
    this.updateStatusBar();
    this.addSettingTab(new FeishuWikiSyncSettingTab(this.app, this));
    this.addCommand({ id: "preview-plan", name: "\u7BA1\u7406\u77E5\u8BC6\u5E93\uFF08\u5217\u8868\u3001\u68C0\u67E5\u66F4\u65B0\u4E0E\u64CD\u4F5C\uFF09", callback: () => this.openWikiPanel() });
    this.addCommand({ id: "sync-both", name: "\u540C\u6B65\u77E5\u8BC6\u5E93\uFF08\u5148\u9009\u77E5\u8BC6\u5E93\uFF0C\u9884\u89C8\u786E\u8BA4\u540E\u6267\u884C\uFF09", callback: () => this.openWikiPanel("both") });
    this.addCommand({ id: "sync-pull", name: "\u4ECE\u98DE\u4E66\u62C9\u53D6\u5230\u672C\u5730\uFF08\u5148\u9009\u77E5\u8BC6\u5E93\uFF09", callback: () => this.openWikiPanel("pull") });
    this.addCommand({ id: "sync-push", name: "\u628A\u672C\u5730\u63A8\u9001\u5230\u98DE\u4E66\uFF08\u5148\u9009\u77E5\u8BC6\u5E93\uFF09", callback: () => this.openWikiPanel("push") });
    this.addCommand({
      id: "force-push",
      name: "\u5F3A\u5236\u91CD\u63A8\uFF08\u5FFD\u7565\u57FA\u7EBF\uFF0C\u5237\u65B0\u6240\u6709\u672C\u5730\u7B14\u8BB0\uFF09",
      callback: () => void this.runSync("push", { forcePush: true })
    });
    this.addCommand({
      id: "check-updates",
      name: "\u68C0\u67E5\u5168\u90E8\u77E5\u8BC6\u5E93\u7684\u66F4\u65B0\uFF08\u53EA\u63A2\u6D4B\uFF0C\u4E0D\u62C9\u53D6\uFF09",
      callback: () => void this.checkAllUpdates()
    });
    this.addCommand({
      id: "reauthorize",
      name: "\u91CD\u65B0\u6388\u6743\u98DE\u4E66\u8D26\u53F7",
      callback: () => void this.reauthorize()
    });
    this.addCommand({
      id: "add-wiki",
      name: "\u6DFB\u52A0\u77E5\u8BC6\u5E93\uFF08\u7C98\u8D34\u94FE\u63A5\uFF0C\u81EA\u52A8\u89E3\u6790\u7A7A\u95F4/\u76EE\u5F55/\u6863\u4F4D\uFF09",
      callback: () => this.openAddWikiWizard()
    });
    this.addCommand({
      id: "switch-target",
      name: "\u7BA1\u7406\u77E5\u8BC6\u5E93\uFF08\u5217\u8868\u3001\u68C0\u67E5\u66F4\u65B0\u4E0E\u64CD\u4F5C\uFF09",
      callback: () => this.openWikiPanel()
    });
    this.addRibbonIcon("list", "Feishu Wiki Sync\uFF1A\u77E5\u8BC6\u5E93\u9762\u677F", () => this.openWikiPanel());
    this.refreshAutoSync();
  }
  onunload() {
    if (this.autoSyncHandle !== null)
      window.clearInterval(this.autoSyncHandle);
    this.autoSyncHandle = null;
    this.statusBar = null;
    this.auth?.cancelAuthorization();
  }
  async loadSettings() {
    const raw = await this.loadData();
    const state = raw?.state ?? {};
    const rawScope = typeof raw?.oauthScope === "string" ? raw.oauthScope : DEFAULT_SETTINGS.oauthScope;
    const oauthScope = ensureOAuthScopes(rawScope);
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...raw ?? {},
      oauthScope,
      state: {
        records: state.records ?? {},
        folders: state.folders ?? {},
        conflicts: state.conflicts ?? {},
        docRecords: state.docRecords ?? {},
        images: state.images ?? {},
        imageUploads: state.imageUploads ?? {},
        target: state.target,
        lastSyncAt: state.lastSyncAt
      }
    };
    if (oauthScope !== rawScope && this.settings.authMode === "user" && this.settings.userTokens) {
      this.settings.userTokens = void 0;
    }
    if (oauthScope !== rawScope || !raw)
      await this.saveSettings();
  }
  isSyncBusy() {
    return this.syncInFlight || this.mdEngine?.isSyncing() || this.docEngine?.isSyncing();
  }
  async saveSettings() {
    syncSettingsIntoActiveProfile(this.settings);
    await this.saveData(this.settings);
  }
  refreshAutoSync() {
    if (this.autoSyncHandle !== null) {
      window.clearInterval(this.autoSyncHandle);
      this.autoSyncHandle = null;
    }
    const minutes = this.settings.autoSyncMinutes;
    if (!minutes || minutes <= 0)
      return;
    this.autoSyncHandle = this.registerInterval(window.setInterval(() => {
      if (this.isSyncBusy())
        return;
      if (this.settings.authMode === "user" && !this.auth.hasValidUserGrant())
        return;
      void this.checkAllUpdates({ quiet: true });
    }, minutes * 6e4));
  }
  async startAuthorization() {
    const state = (0, import_crypto2.randomBytes)(24).toString("hex");
    const server = this.auth.startCallbackServer(state);
    const authorizeUrl = this.auth.buildAuthorizeUrl(state);
    openExternal(authorizeUrl);
    new import_obsidian14.Notice("\u5DF2\u6253\u5F00\u6D4F\u89C8\u5668\uFF0C\u8BF7\u5728\u98DE\u4E66\u91CC\u5B8C\u6210\u6388\u6743");
    try {
      const code = await server.waitForCode();
      await this.auth.exchangeCode(code);
      new import_obsidian14.Notice("\u98DE\u4E66\u6388\u6743\u6210\u529F");
    } catch (error) {
      server.close();
      throw error;
    }
  }
  async startManualAuthorization() {
    const state = (0, import_crypto2.randomBytes)(24).toString("hex");
    const authorizeUrl = this.auth.buildAuthorizeUrl(state);
    openExternal(authorizeUrl);
    await new Promise((resolve) => {
      new AuthCodeModal(
        this.app,
        authorizeUrl,
        async (codeOrUrl) => {
          try {
            await this.auth.exchangeCode(codeOrUrl);
            new import_obsidian14.Notice("\u98DE\u4E66\u6388\u6743\u6210\u529F");
          } catch (error) {
            new import_obsidian14.Notice(`\u6388\u6743\u5931\u8D25\uFF1A${describeError(error)}`, 1e4);
          }
          resolve();
        },
        () => resolve()
      ).open();
    });
  }
  async revokeAuthorization() {
    this.settings.userTokens = void 0;
    await this.saveSettings();
    new import_obsidian14.Notice("\u5DF2\u6E05\u9664\u672C\u5730\u4FDD\u5B58\u7684\u98DE\u4E66\u6388\u6743");
  }
  /** 二开：重新授权快捷入口（命令面板/警示条共用）。自动授权失败时回落手动粘贴授权码。 */
  async reauthorize() {
    if (!this.settings.appId || !this.settings.appSecret) {
      new import_obsidian14.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
      return;
    }
    try {
      await this.startAuthorization();
      this.updateStatusBar();
    } catch {
      new import_obsidian14.Notice("\u81EA\u52A8\u6388\u6743\u672A\u5B8C\u6210\uFF0C\u6539\u7528\u624B\u52A8\u7C98\u8D34\u6388\u6743\u7801\u6D41\u7A0B", 6e3);
      await this.startManualAuthorization();
      this.updateStatusBar();
    }
  }
  async runSync(requestedMode, options = {}) {
    if (this.engine.isSyncing() || this.syncInFlight) {
      new import_obsidian14.Notice("\u98DE\u4E66\u540C\u6B65\uFF1A\u5DF2\u6709\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
      return;
    }
    if (!this.settings.appId || !this.settings.appSecret) {
      new import_obsidian14.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
      return;
    }
    let mode = requestedMode;
    const direction = this.settings.syncDirection ?? "both";
    const quiet = options.quiet === true;
    if (direction === "pull") {
      if (options.forcePush) {
        new import_obsidian14.Notice("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u300C\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09\u300D\uFF0C\u5F3A\u5236\u91CD\u63A8\u4E0D\u53EF\u7528\uFF1B\u5982\u786E\u9700\u63A8\u9001\u8BF7\u5148\u5728\u8BBE\u7F6E\u91CC\u6539\u56DE\u53CC\u5411\u534F\u4F5C");
        return;
      }
      if (mode === "push") {
        new import_obsidian14.Notice("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u300C\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09\u300D\uFF0C\u5DF2\u8DF3\u8FC7\u63A8\u9001");
        return;
      }
      if (mode === "both") {
        mode = "pull";
        if (!quiet)
          new import_obsidian14.Notice("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u300C\u4EC5\u62C9\u53D6\uFF08\u53EA\u8BFB\uFF09\u300D\uFF0C\u5DF2\u6309\u4EC5\u62C9\u53D6\u6267\u884C", 4e3);
      }
    } else if (direction === "push") {
      if (mode === "pull") {
        new import_obsidian14.Notice("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u300C\u4EC5\u63A8\u9001\u300D\uFF0C\u5DF2\u8DF3\u8FC7\u62C9\u53D6");
        return;
      }
      if (mode === "both") {
        mode = "push";
        if (!quiet)
          new import_obsidian14.Notice("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u300C\u4EC5\u63A8\u9001\u300D\uFF0C\u5DF2\u6309\u4EC5\u63A8\u9001\u6267\u884C", 4e3);
      }
    }
    if (options.forcePush && this.settings.docSource?.documentId) {
      new import_obsidian14.Notice("\u5355\u7BC7\u4E91\u6587\u6863\u4EC5\u652F\u6301\u53EA\u8BFB\u62C9\u53D6\uFF0C\u4E0D\u9002\u7528\u5F3A\u5236\u91CD\u63A8\uFF1B\u5982\u9700\u5237\u65B0\u8BF7\u76F4\u63A5\u6267\u884C\u62C9\u53D6");
      return;
    }
    if (options.forcePush && this.settings.syncMode !== "doc") {
      new import_obsidian14.Notice("\u5F3A\u5236\u91CD\u63A8\u4EC5\u7528\u4E8E\u6587\u6863\u6A21\u5F0F\uFF1B\u6587\u4EF6\u955C\u50CF\u6A21\u5F0F\u8BF7\u4F7F\u7528\u666E\u901A\u540C\u6B65");
      return;
    }
    this.syncInFlight = true;
    const engine = this.engine;
    const label = this.settings.syncMode === "doc" ? "\u98DE\u4E66\u6587\u6863\u540C\u6B65" : "\u98DE\u4E66\u6587\u4EF6\u540C\u6B65";
    const activeProfile2 = (this.settings.profiles ?? []).find((item3) => item3.id === this.settings.activeProfileId);
    const titleSuffix = activeProfile2 ? ` \u2014 ${activeProfile2.name}\uFF08${directionLabel(activeProfile2.direction)}\uFF09` : "";
    const wantPreview = !options.quiet && (this.settings.propagateLocalDelete || this.settings.propagateRemoteDelete || options.forcePush === true || (options.preview ?? this.settings.showPlanBeforeSync));
    const forcePush = options.forcePush === true;
    const notice = new import_obsidian14.Notice(`${label}\uFF1A\u51C6\u5907\u4E2D\u2026`, 0);
    let running;
    const progress = (message) => setNoticeMessage(notice, `${label}\uFF1A${message}`);
    try {
      if (wantPreview) {
        const preview = await engine.run({ mode, dryRun: true, forcePush, onProgress: progress });
        notice.hide();
        const decision = await new Promise((resolve) => new PlanModal(this.app, preview.plan, resolve, titleSuffix).open());
        if (decision === "cancel")
          return;
        running = new import_obsidian14.Notice(`${label}\uFF1A\u6267\u884C\u4E2D\u2026`, 0);
        const result2 = await engine.run({
          mode,
          preApprovedPlan: preview.plan,
          onProgress: (message) => setNoticeMessage(running, `${label}\uFF1A${message}`),
          confirm: async () => decision
        });
        running.hide();
        new ReportModal(this.app, result2.plan, result2.report, result2.executed, titleSuffix).open();
        return;
      }
      const result = await engine.run({ mode, forcePush, allowDeletes: !options.quiet, onProgress: progress, confirm: async () => "all" });
      notice.hide();
      const failures = result.report.filter((entry) => !entry.ok).length;
      const conflicts = result.report.filter((entry) => entry.action === "conflict").length;
      const changes = result.report.filter((entry) => entry.ok && CHANGE_ACTIONS.has(entry.action)).length;
      const pendingDeletes = result.report.some((entry) => entry.action === "local-deleted" || entry.action === "remote-deleted");
      if (options.quiet && failures === 0 && conflicts === 0 && !pendingDeletes && !result.plan.warnings?.length) {
        if (changes > 0)
          new import_obsidian14.Notice(`${label}\u5B8C\u6210\uFF1A${changes} \u9879\u53D8\u66F4`);
      } else {
        new ReportModal(this.app, result.plan, result.report, result.executed, titleSuffix).open();
      }
    } catch (error) {
      notice.hide();
      this.logger.error(`\u540C\u6B65\u5931\u8D25\uFF1A${describeError(error)}`);
      const authRequired = error instanceof FeishuAuthRequiredError || error instanceof FeishuError && error.authRelated;
      new import_obsidian14.Notice(
        authRequired ? "\u98DE\u4E66\u6388\u6743\u5DF2\u5931\u6548\uFF1A\u8FD0\u884C\u547D\u4EE4\u300C\u91CD\u65B0\u6388\u6743\u98DE\u4E66\u8D26\u53F7\u300D\uFF0C\u6216\u70B9\u72B6\u6001\u680F\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F\u3002" : `${label}\u5931\u8D25\uFF1A${describeError(error)}`,
        12e3
      );
    } finally {
      running?.hide();
      notice.hide();
      this.syncInFlight = false;
      await this.logger.flush();
      this.updateStatusBar();
    }
  }
  updateStatusBar() {
    if (!this.statusBar)
      return;
    const last = this.settings.state.lastSyncAt;
    const docMode = this.settings.syncMode === "doc";
    const count = Object.keys(docMode ? this.settings.state.docRecords : this.settings.state.records).length;
    const stamp = last ? new Date(last).toLocaleString(void 0, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "\u672A\u540C\u6B65";
    const direction = this.settings.syncDirection ?? "both";
    const profileName = this.settings.localFolder ? this.settings.localFolder.split("/").filter(Boolean).pop() : "";
    const suffix = direction === "pull" ? " \u2193" : direction === "push" ? " \u2191" : "";
    const nameSuffix = profileName ? ` \xB7 ${profileName}` : "";
    const withUpdates = (this.settings.profiles ?? []).filter((profile) => profileUpdateCount(profile) > 0).length;
    const updateSuffix = withUpdates > 0 ? ` \xB7 \u2B07${withUpdates}\u5E93\u6709\u66F4\u65B0` : "";
    this.statusBar.setText(`\u98DE\u4E66${docMode ? "\u6587\u6863" : ""}${suffix} ${stamp} \xB7 ${count} \u7BC7${nameSuffix}${updateSuffix}`);
    this.statusBar.setAttr("aria-label", "\u70B9\u51FB\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F\uFF1A\u67E5\u770B\u66F4\u65B0\u3001\u9009\u62E9\u77E5\u8BC6\u5E93\u6267\u884C\u62C9\u53D6/\u63A8\u9001/\u9884\u89C8");
  }
  /** 二开：添加知识库向导（粘贴链接 → 解析空间/范围/目录/档位 → 建目标并可选首次同步）。 */
  openAddWikiWizard() {
    if (!this.settings.appId || !this.settings.appSecret) {
      new import_obsidian14.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
      return;
    }
    new AddWikiModal(this.app, {
      settings: () => this.settings,
      createClient: () => this.engine.createClient(),
      onFinish: async (result) => {
        this.updateStatusBar();
        this.refreshAutoSync();
        await this.runSync(result.direction, { preview: true });
      }
    }).open();
  }
  /** 二开：知识库功能面板（列表、更新标识、拉取/推送/预览/删除）。状态栏与同步命令的入口。 */
  openWikiPanel(pendingAction) {
    if (!this.settings.appId || !this.settings.appSecret) {
      new import_obsidian14.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
      return;
    }
    const profiles = this.settings.profiles ?? [];
    if (profiles.length === 0 && !pendingAction) {
      this.openAddWikiWizard();
      return;
    }
    new WikiPanelModal(this.app, {
      getProfiles: () => this.settings.profiles ?? [],
      getActiveId: () => this.settings.activeProfileId ?? "",
      isBusy: () => this.isSyncBusy(),
      pendingAction,
      onRun: (profileId, action) => void this.runForProfile(profileId, action),
      onCheckOne: async (profileId) => {
        await this.checkUpdatesFor([profileId]);
      },
      onCheckAll: () => this.checkAllUpdates(),
      onPullAll: (profileIds) => void this.pullAllUpdates(profileIds),
      onAdd: () => this.openAddWikiWizard(),
      onDelete: (profileId) => void this.deleteKnowledgeBase(profileId),
      onOpenSettings: () => this.app.setting.open()
    }).open();
  }
  /** 二开：选中某个知识库执行某个方向的同步（先激活目标，再走带预览的 runSync）。 */
  async runForProfile(profileId, action) {
    const profile = (this.settings.profiles ?? []).find((item3) => item3.id === profileId);
    if (!profile)
      return;
    if (this.isSyncBusy()) {
      new import_obsidian14.Notice("\u98DE\u4E66\u540C\u6B65\uFF1A\u5DF2\u6709\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
      return;
    }
    activateProfile(this.settings, profileId);
    await this.saveSettings();
    this.updateStatusBar();
    this.refreshAutoSync();
    await this.runSync(action, { preview: true });
  }
  /** 二开：检查知识库更新（git fetch 语义：只探测并标记，绝不拉取正文）。 */
  async checkAllUpdates(options = {}) {
    if (this.isSyncBusy()) {
      new import_obsidian14.Notice("\u98DE\u4E66\u540C\u6B65\uFF1A\u5DF2\u6709\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
      return;
    }
    if (!this.settings.appId || !this.settings.appSecret) {
      new import_obsidian14.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
      return;
    }
    if (this.settings.authMode === "user" && !this.auth.hasValidUserGrant()) {
      new import_obsidian14.Notice("\u98DE\u4E66\u6388\u6743\u5DF2\u5931\u6548\uFF1A\u8FD0\u884C\u547D\u4EE4\u300C\u91CD\u65B0\u6388\u6743\u98DE\u4E66\u8D26\u53F7\u300D\u540E\u518D\u68C0\u67E5\u66F4\u65B0");
      return;
    }
    const notice = new import_obsidian14.Notice("\u98DE\u4E66\uFF1A\u68C0\u67E5\u77E5\u8BC6\u5E93\u66F4\u65B0\u2026", 0);
    try {
      const result = await checkAllKnowledgeBases(
        this.settings,
        {
          createClient: () => this.engine.createClient(),
          logger: this.logger,
          saveSettings: () => this.saveSettings()
        },
        { onProgress: (message) => setNoticeMessage(notice, `\u98DE\u4E66\uFF1A${message}`) }
      );
      this.updateStatusBar();
      if (result.totalUpdates > 0) {
        new import_obsidian14.Notice(`\u68C0\u67E5\u5B8C\u6210\uFF1A${result.profilesWithUpdates} \u4E2A\u77E5\u8BC6\u5E93\u6709\u66F4\u65B0\uFF08\u5171 ${result.totalUpdates} \u7BC7\uFF09\u3002\u70B9\u72B6\u6001\u680F\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F\u9009\u62E9\u62C9\u53D6\u3002`, 8e3);
      } else if (!options.quiet) {
        new import_obsidian14.Notice(result.failures > 0 ? "\u68C0\u67E5\u5B8C\u6210\uFF1A\u6CA1\u6709\u53D1\u73B0\u66F4\u65B0\uFF08\u90E8\u5206\u77E5\u8BC6\u5E93\u68C0\u67E5\u5931\u8D25\uFF0C\u8BE6\u89C1\u65E5\u5FD7\uFF09" : "\u68C0\u67E5\u5B8C\u6210\uFF1A\u6240\u6709\u77E5\u8BC6\u5E93\u90FD\u662F\u6700\u65B0", 6e3);
      }
      if (result.failures > 0 && result.totalUpdates > 0) {
        new import_obsidian14.Notice(`\u53E6\u6709 ${result.failures} \u4E2A\u77E5\u8BC6\u5E93\u68C0\u67E5\u5931\u8D25\uFF0C\u8BE6\u89C1\u65E5\u5FD7`, 8e3);
      }
    } catch (error) {
      new import_obsidian14.Notice(`\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A${describeError(error)}`, 8e3);
    } finally {
      notice.hide();
      await this.logger.flush();
    }
  }
  /** 二开：只检查指定知识库（面板行内按钮）。 */
  async checkUpdatesFor(profileIds) {
    if (this.isSyncBusy()) {
      new import_obsidian14.Notice("\u98DE\u4E66\u540C\u6B65\uFF1A\u5DF2\u6709\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
      return;
    }
    const notice = new import_obsidian14.Notice("\u98DE\u4E66\uFF1A\u68C0\u67E5\u66F4\u65B0\u2026", 0);
    let updated = 0;
    try {
      for (const profileId of profileIds) {
        const info = await checkOneKnowledgeBase(this.settings, profileId, {
          createClient: () => this.engine.createClient(),
          logger: this.logger,
          saveSettings: () => this.saveSettings()
        });
        if (info && info.changed + info.added > 0)
          updated += 1;
      }
      await this.saveSettings();
      this.updateStatusBar();
      new import_obsidian14.Notice(updated > 0 ? `\u6709 ${updated} \u4E2A\u77E5\u8BC6\u5E93\u5B58\u5728\u66F4\u65B0\uFF0C\u5DF2\u5728\u9762\u677F\u4E2D\u6807\u8BB0` : "\u6CA1\u6709\u53D1\u73B0\u66F4\u65B0", 5e3);
    } catch (error) {
      new import_obsidian14.Notice(`\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A${describeError(error)}`, 8e3);
    } finally {
      notice.hide();
      await this.logger.flush();
    }
  }
  /**
   * 二开：一键拉取全部有更新的知识库。
   * 范围：只读库与双向库（推送库的"更新"方向是推送，不参与）；逐库执行仅拉取；
   * 不做逐库预览（面板的汇总确认就是这一步的确认），但保留全部执行期安全检查：
   * 写盘前复核本地改动、只读库远端覆盖前另存副本、双向库生成冲突副本、不执行任何删除。
   */
  async pullAllUpdates(profileIds) {
    if (this.isSyncBusy()) {
      new import_obsidian14.Notice("\u98DE\u4E66\u540C\u6B65\uFF1A\u5DF2\u6709\u4EFB\u52A1\u5728\u6267\u884C\u4E2D");
      return;
    }
    if (!this.settings.appId || !this.settings.appSecret) {
      new import_obsidian14.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u98DE\u4E66\u5E94\u7528\u7684 App ID \u4E0E App Secret");
      return;
    }
    if (this.settings.authMode === "user" && !this.auth.hasValidUserGrant()) {
      new import_obsidian14.Notice("\u98DE\u4E66\u6388\u6743\u5DF2\u5931\u6548\uFF1A\u8FD0\u884C\u547D\u4EE4\u300C\u91CD\u65B0\u6388\u6743\u98DE\u4E66\u8D26\u53F7\u300D\u540E\u518D\u8BD5");
      return;
    }
    const profiles = this.settings.profiles ?? [];
    const targets = profileIds.map((id) => profiles.find((item3) => item3.id === id)).filter((item3) => Boolean(item3) && item3.direction !== "push");
    if (targets.length === 0) {
      new import_obsidian14.Notice("\u6CA1\u6709\u53EF\u62C9\u53D6\u7684\u77E5\u8BC6\u5E93\uFF08\u63A8\u9001\u7C7B\u77E5\u8BC6\u5E93\u4E0D\u53C2\u4E0E\u4E00\u952E\u62C9\u53D6\uFF09");
      return;
    }
    const originalId = this.settings.activeProfileId;
    const outcomes = [];
    const notice = new import_obsidian14.Notice("\u98DE\u4E66\uFF1A\u4E00\u952E\u62C9\u53D6\u66F4\u65B0\u2026", 0);
    let index = 0;
    for (const profile of targets) {
      index += 1;
      setNoticeMessage(notice, `\u98DE\u4E66\uFF1A\u4E00\u952E\u62C9\u53D6\uFF08${index}/${targets.length}\uFF09\uFF1A${profile.name}\u2026`);
      activateProfile(this.settings, profile.id);
      await this.saveSettings();
      this.updateStatusBar();
      try {
        const result = await this.engine.run({
          mode: "pull",
          allowDeletes: false,
          onProgress: (message) => setNoticeMessage(notice, `\u98DE\u4E66\uFF1A${profile.name} ${message}`),
          confirm: async () => "all"
        });
        const updated = result.report.filter((entry) => entry.ok && ["pull", "create-local", "link"].includes(entry.action)).length;
        const conflicts = result.report.filter((entry) => entry.action === "conflict").length;
        const failures = result.report.filter((entry) => !entry.ok).length;
        outcomes.push({ name: profile.name, ok: failures === 0, updated, conflicts, failures });
        if (failures === 0) {
          const pulled = profiles.find((item3) => item3.id === profile.id);
          if (pulled)
            pulled.updateInfo = void 0;
        }
      } catch (error) {
        this.logger.error(`\u4E00\u952E\u62C9\u53D6 ${profile.name} \u5931\u8D25\uFF1A${describeError(error)}`);
        outcomes.push({ name: profile.name, ok: false, updated: 0, conflicts: 0, failures: 0, message: describeError(error) });
      }
    }
    if (originalId && profiles.some((item3) => item3.id === originalId)) {
      activateProfile(this.settings, originalId);
    }
    await this.saveSettings();
    this.updateStatusBar();
    notice.hide();
    await this.logger.flush();
    new BatchPullResultModal(this.app, outcomes).open();
  }
  /** 二开：删除一个知识库条目（只清配置与映射，不动本地文件）。 */
  async deleteKnowledgeBase(profileId) {
    const profile = (this.settings.profiles ?? []).find((item3) => item3.id === profileId);
    if (!profile)
      return;
    const removed = deleteProfile(this.settings, profileId);
    if (removed) {
      await this.saveSettings();
      this.updateStatusBar();
      this.refreshAutoSync();
      new import_obsidian14.Notice(`\u5DF2\u79FB\u9664\u77E5\u8BC6\u5E93\u300C${profile.name}\u300D\uFF08\u672C\u5730\u6587\u4EF6\u4E0E\u98DE\u4E66\u5185\u5BB9\u90FD\u4E0D\u53D7\u5F71\u54CD\uFF09`);
    }
  }
};
