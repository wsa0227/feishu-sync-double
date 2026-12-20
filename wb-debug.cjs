"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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

// tests/e2e-fake-feishu.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_os = __toESM(require("node:os"), 1);
var import_node_path = __toESM(require("node:path"), 1);

// tests/obsidian-stub.ts
var handler;
function __setRequestUrlHandler(next) {
  handler = next;
}
async function requestUrl(param) {
  if (!handler)
    throw new Error("obsidian-stub: \u8FD8\u6CA1\u6709\u6CE8\u5165 requestUrl handler");
  const options = typeof param === "string" ? { url: param } : param;
  const response2 = await handler(options);
  if (options.throw !== false && response2.status >= 400) {
    throw new Error(`obsidian-stub: requestUrl \u8FD4\u56DE HTTP ${response2.status}\uFF08${options.url}\uFF09`);
  }
  return response2;
}
var TFile = class {
  constructor() {
    this.path = "";
    this.name = "";
    this.basename = "";
    this.extension = "";
    this.stat = { size: 0, mtime: 0, ctime: 0 };
    this.parent = null;
    this.vault = null;
  }
};
function normalizePath(path2) {
  return path2;
}
var globalScope = globalThis;
if (!globalScope.window) {
  globalScope.window = { setTimeout, clearTimeout, setInterval, clearInterval };
}

// src/feishu/client.ts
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
function setRequestBudgetForTest(ms) {
  budgetOverrideForTest = ms;
}
function requestBudget(path2, multipart) {
  if (budgetOverrideForTest !== void 0)
    return budgetOverrideForTest;
  return multipart || path2.startsWith(SLOW_PATH_PREFIX) ? SLOW_REQUEST_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
}
async function requestWithBudget(options, budgetMs = budgetOverrideForTest ?? REQUEST_TIMEOUT_MS) {
  let timer;
  try {
    return await Promise.race([
      requestUrl(options),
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
function buildUrl(path2, query) {
  const url = new URL(path2.startsWith("http") ? path2 : `${API_BASE}${path2}`);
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
  async json(method, path2, options = {}) {
    const response2 = await this.send(method, path2, options);
    if (response2.status >= 400 || response2.payload && response2.payload.code !== 0) {
      throw this.buildError(path2, response2);
    }
    const payload = response2.payload;
    if (!payload) {
      throw new FeishuError(`${path2} \u8FD4\u56DE\u4E86\u975E JSON \u54CD\u5E94\uFF08HTTP ${response2.status}\uFF09\uFF1A${(response2.text || "").slice(0, 120)}`, {
        status: response2.status,
        endpoint: path2
      });
    }
    return payload.data ?? payload;
  }
  async binary(path2, query) {
    return (await this.binaryResponse(path2, query)).data;
  }
  /** 下载类请求需要 Content-Type / Content-Disposition 来推断扩展名（图片素材没有文件名）。 */
  async binaryResponse(path2, query) {
    const response2 = await this.send("GET", path2, { query });
    if (response2.status < 200 || response2.status >= 300) {
      throw this.buildError(path2, response2);
    }
    const payload = response2.payload;
    if (payload && typeof payload.code === "number" && payload.code !== 0) {
      throw this.buildError(path2, response2);
    }
    const headers = response2.headers ?? {};
    const contentTypeKey = Object.keys(headers).find((key) => key.toLowerCase() === "content-type");
    return { data: response2.arrayBuffer, headers, contentType: contentTypeKey ? headers[contentTypeKey] : void 0 };
  }
  buildError(path2, response2) {
    const payload = response2.payload;
    const code = typeof payload?.code === "number" ? payload.code : void 0;
    const message = typeof payload?.msg === "string" && payload.msg || (response2.text || "").slice(0, 300) || "\u8BF7\u6C42\u5931\u8D25";
    return new FeishuError(`${path2} \u8FD4\u56DE\u9519\u8BEF\uFF1A${message}`, {
      code,
      status: response2.status,
      endpoint: path2,
      logId: typeof payload?.log_id === "string" ? payload.log_id : void 0
    });
  }
  async send(method, path2, options) {
    const url = buildUrl(path2, options.query);
    let lastError;
    let refreshToken = false;
    const canRetryUncertain = method === "GET" || path2.endsWith("/fetch") || path2 === "/open-apis/drive/v1/metas/batch_query";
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
        const response2 = await requestWithBudget(
          { url, method, headers, body, throw: false },
          requestBudget(path2, options.multipart !== void 0)
        );
        const raw = {
          status: response2.status,
          text: response2.text,
          arrayBuffer: response2.arrayBuffer,
          headers: response2.headers ?? {},
          payload: parseEnvelope(response2.text)
        };
        const code = typeof raw.payload?.code === "number" ? raw.payload.code : void 0;
        const authRelated = raw.status === 401 || code !== void 0 && AUTH_CODES.has(code);
        if (authRelated && attempt < 2) {
          this.log.debug(`${path2} \u547D\u4E2D\u9274\u6743\u9519\u8BEF\uFF0C\u5237\u65B0 token \u540E\u91CD\u8BD5`);
          refreshToken = true;
          continue;
        }
        const refusedRetry = raw.status === 429 || code !== void 0 && RETRY_CODES.has(code);
        const retryable = refusedRetry || raw.status >= 500 && canRetryUncertain;
        if (retryable && attempt < MAX_ATTEMPTS) {
          const delay = Math.min(8e3, 400 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 200);
          this.log.debug(`${path2} \u547D\u4E2D\u53EF\u91CD\u8BD5\u9519\u8BEF\uFF08status=${raw.status} code=${code}\uFF09\uFF0C${delay}ms \u540E\u91CD\u8BD5`);
          await sleep(delay);
          continue;
        }
        return raw;
      } catch (error) {
        lastError = error;
        if (!canRetryUncertain) {
          const message = error instanceof RequestTimeoutError ? "\u8BF7\u6C42\u8D85\u65F6" : "\u5199\u8BF7\u6C42\u7ED3\u679C\u4E0D\u786E\u5B9A";
          throw new FeishuError(`${path2} ${message}\uFF1A${String(error)}`, { endpoint: path2 });
        }
        if (canRetryUncertain && attempt < MAX_ATTEMPTS) {
          const delay = Math.min(8e3, 400 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 200);
          this.log.debug(`${path2} \u7F51\u7EDC\u5F02\u5E38\uFF0C${delay}ms \u540E\u91CD\u8BD5\uFF1A${String(error)}`);
          await sleep(delay);
          continue;
        }
      }
    }
    throw new FeishuError(`${path2} \u8BF7\u6C42\u5931\u8D25\uFF1A${String(lastError)}`, { endpoint: path2 });
  }
};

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
async function bindDocImages(client, documentId2, requests) {
  if (requests.length === 0)
    return;
  await client.json(
    "PATCH",
    `/open-apis/docx/v1/documents/${pathSegment(documentId2)}/blocks/batch_update`,
    {
      query: { client_token: newClientToken() },
      body: { requests: requests.map((item3) => ({ block_id: item3.blockId, replace_image: { token: item3.fileToken } })) }
    }
  );
}
async function getDocBlockToken(client, documentId2, blockId) {
  const data = await client.json(
    "GET",
    `/open-apis/docx/v1/documents/${pathSegment(documentId2)}/blocks/${pathSegment(blockId)}`
  );
  const block = asRecord(data?.block);
  if (!block)
    return void 0;
  const image = asRecord(block.image);
  return readString(image, "token") ?? readString(block, "token");
}
async function deleteDocBlocks(client, documentId2, blockIds, revisionId) {
  if (blockIds.length === 0)
    return;
  await client.json("PUT", `/open-apis/docs_ai/v1/documents/${pathSegment(documentId2)}`, {
    body: {
      format: "xml",
      command: "block_delete",
      block_id: blockIds.join(","),
      revision_id: revisionId ?? -1
    }
  });
}
async function listDocImageBlocks(client, documentId2) {
  const blocks = [];
  let pageToken;
  do {
    const data = await client.json(
      "GET",
      `/open-apis/docx/v1/documents/${pathSegment(documentId2)}/blocks`,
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
    const response2 = await client.binaryResponse(endpoint);
    if (response2.data.byteLength === 0) {
      throw new FeishuError(`\u7D20\u6750 ${fileToken} \u4E0B\u8F7D\u5F97\u5230 0 \u5B57\u8282\uFF0C\u5DF2\u653E\u5F03`, { endpoint });
    }
    return { bytes: response2.data, contentType: response2.contentType };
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

// src/log.ts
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
async function ensureFolder(adapter, folderPath) {
  const segments = normalizePath(folderPath).split("/").filter(Boolean);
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
var REQUIRED_OAUTH_SCOPES = ["wiki:node:read", "wiki:node:retrieve", "board:whiteboard:node:read"];
function ensureOAuthScopes(scope) {
  const scopes = scope.split(/\s+/).filter(Boolean);
  for (const required of REQUIRED_OAUTH_SCOPES) {
    if (!scopes.includes(required))
      scopes.push(required);
  }
  return scopes.join(" ");
}
var CONFLICT_DIR = ".obsidian/feishu-sync/conflicts";
var DEFAULT_SETTINGS = {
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

// src/sync/scanner.ts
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
  if (!(file instanceof TFile)) {
    throw new Error(`\u627E\u4E0D\u5230\u672C\u5730\u6587\u4EF6\uFF1A${relPath}`);
  }
  return app.vault.readBinary(file);
}
function localStat(app, relPath) {
  const file = app.vault.getAbstractFileByPath(relPath);
  if (!(file instanceof TFile))
    return { size: 0, mtime: 0 };
  return { size: file.stat?.size ?? 0, mtime: file.stat?.mtime ?? 0 };
}
async function writeLocalBytes(app, relPath, data) {
  assertSafeVaultPath(relPath);
  const existing = app.vault.getAbstractFileByPath(relPath);
  if (existing instanceof TFile) {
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
function collectRemoteImages(content2) {
  const refs = [];
  const lines = content2.split("\n");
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
function normalizeRemoteImageUrls(content2) {
  let out = content2;
  for (const ref of collectRemoteImages(content2)) {
    if (!ref.token)
      continue;
    out = out.split(ref.raw).join(ref.raw.replace(ref.url, `media:${ref.token}`));
  }
  return out;
}
var FIGURE_BLOCK = /<figure\b[^>]*>\s*<source\b[^>]*\/>\s*<\/figure>/gi;
function collectRemoteFileAttachments(content2) {
  const refs = [];
  const lines = content2.split("\n");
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
function normalizeImagesForCompare(content2) {
  const slot = (token) => `{{img:${token.slice(-8)}}}`;
  const withImages = content2.replace(MARKDOWN_IMAGE, (raw, _alt, url) => {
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
function collectRemoteWhiteboards(content2) {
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
  for (const line of content2.split("\n")) {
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
  const path2 = normalizePath(RULES_PATH);
  const dir = path2.slice(0, path2.lastIndexOf("/"));
  if (dir)
    await ensureFolder(adapter, dir);
  await adapter.write(path2, `${JSON.stringify(rules, null, 2)}
`);
}
async function loadRules(adapter, logger) {
  const path2 = normalizePath(RULES_PATH);
  if (!await adapter.exists(path2)) {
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
    const rules = parseRulesFile(await adapter.read(path2), warnings);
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

// src/sync/guards.ts
var import_crypto = require("crypto");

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
  for (const path2 of paths) {
    assertSafeVaultPath(path2);
    if (settings.folderMode === "flat" && stripLocalFolder(settings.localFolder, path2).includes(settings.flatSeparator)) {
      throw new Error(`\u7B14\u8BB0\u8DEF\u5F84\u5305\u542B\u6241\u5E73\u5206\u9694\u7B26 ${settings.flatSeparator}\uFF0C\u65E0\u6CD5\u65E0\u6B67\u4E49\u8FD8\u539F\uFF1A${path2}\uFF1B\u8BF7\u4F7F\u7528\u955C\u50CF\u76EE\u5F55\u6A21\u5F0F`);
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
    const disk = file instanceof TFile ? await app.vault.read(file) : "";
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
  const path2 = `/open-apis/docs_ai/v1/async_tasks/${pathSegment(taskId)}`;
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
      throw new FeishuError(`docs_ai \u6587\u6863\u5904\u7406\u5931\u8D25\uFF1A${message}${code}`, { endpoint: path2 });
    }
    if (status !== "" && status !== "processing") {
      throw new FeishuError(`docs_ai ${path2} \u8FD4\u56DE\u4E86\u672A\u77E5\u4EFB\u52A1\u72B6\u6001 ${current.status}`, { endpoint: path2 });
    }
    if (Date.now() >= deadline) {
      throw new FeishuError(`docs_ai \u7B49\u5F85\u6587\u6863\u5904\u7406\u8D85\u8FC7 ${Math.round(ASYNC_MAX_WAIT_MS / 6e4)} \u5206\u949F\uFF0C\u8BF7\u7A0D\u540E\u7528\u300C\u53D6\u56DE\u300D\u91CD\u8BD5`, {
        endpoint: path2
      });
    }
    if (delay > 0)
      await sleep2(delay);
    polls += 1;
    options.onProgress?.(`\u7B49\u5F85\u98DE\u4E66\u5904\u7406\u6587\u6863\uFF08\u7B2C ${polls} \u6B21\u8F6E\u8BE2\uFF09\u2026`);
    const data = await client.json("GET", path2);
    const next = data?.task;
    if (!next)
      throw new FeishuError(`docs_ai ${path2} \u7684\u54CD\u5E94\u91CC\u6CA1\u6709 task`, { endpoint: path2 });
    const returnedId = (next.task_id ?? "").trim();
    if (returnedId && returnedId !== taskId) {
      throw new FeishuError(`docs_ai ${path2} \u8FD4\u56DE\u7684 task_id \u4E0E\u8BF7\u6C42\u4E0D\u4E00\u81F4`, { endpoint: path2 });
    }
    current = next;
    delay = pollInterval(current.poll_after_ms);
  }
}
async function createDocumentFromMarkdown(client, options) {
  const title = options.title.trim();
  if (!title)
    throw new Error("\u521B\u5EFA\u6587\u6863\u9700\u8981\u975E\u7A7A\u6807\u9898");
  const path2 = "/open-apis/docs_ai/v1/documents";
  const body = {
    format: "markdown",
    content: buildMarkdownContent(title, options.markdown),
    extra_param: CREATE_EXTRA_PARAM
  };
  if (options.parentToken)
    body.parent_token = options.parentToken;
  options.onProgress?.("\u521B\u5EFA\u98DE\u4E66\u6587\u6863\u2026");
  const initial = await client.json("POST", path2, { body });
  assertOperationSucceeded(path2, initial);
  const taskId = (initial?.task?.task_id ?? "").trim();
  const ready = taskId ? await waitForAsyncTask(client, initial.task, { endpoint: path2, onProgress: options.onProgress }) : initial;
  assertOperationSucceeded(path2, ready);
  const created = ready?.document;
  const asRecord2 = ready;
  const documentId2 = readString2(created, "document_id") ?? readString2(asRecord2, "document_id");
  if (!documentId2) {
    throw new FeishuError(`docs_ai \u521B\u5EFA\u6587\u6863\u6210\u529F\u4F46\u6CA1\u6709\u8FD4\u56DE document_id`, { endpoint: path2 });
  }
  return {
    documentId: documentId2,
    url: readString2(created, "url") ?? readString2(asRecord2, "url"),
    newBlocks: readNewBlocks(ready),
    revisionId: readRevisionId(ready)
  };
}
async function updateDocumentFromMarkdown(client, documentId2, options) {
  const id = documentId2.trim();
  if (!id)
    throw new Error("\u66F4\u65B0\u6587\u6863\u9700\u8981 document_id");
  const path2 = `/open-apis/docs_ai/v1/documents/${pathSegment(id)}`;
  const content2 = options.includeTitle === false ? encodeFeishuMath(options.markdown) : buildMarkdownContent(options.title, options.markdown);
  const data = await client.json("PUT", path2, {
    body: { format: "markdown", command: "overwrite", revision_id: -1, content: content2 }
  });
  assertOperationSucceeded(path2, data);
  return { newBlocks: readNewBlocks(data), revisionId: readRevisionId(data) };
}
async function fetchDocumentMarkdown(client, documentId2) {
  const id = documentId2.trim();
  if (!id)
    throw new Error("\u53D6\u56DE\u6587\u6863\u9700\u8981 document_id");
  const path2 = `/open-apis/docs_ai/v1/documents/${pathSegment(id)}/fetch`;
  const data = await client.json("POST", path2, {
    body: {
      format: "markdown",
      extra_param: FETCH_EXTRA_PARAM,
      // CLI 默认 --detail simple：不导出 block id / 样式属性
      export_option: { export_block_id: false, export_style_attrs: false, export_cite_extra_data: false }
    }
  });
  const content2 = data?.document?.content;
  if (typeof content2 !== "string") {
    throw new FeishuError(`docs_ai \u53D6\u56DE\u6587\u6863 ${id} \u7684\u54CD\u5E94\u91CC\u6CA1\u6709 document.content`, { endpoint: path2 });
  }
  return content2;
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

// src/sync/docPlanner.ts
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
function item(relPath, action, reason, extra = {}) {
  return { relPath, action, reason, parentDir: dirnameOf(relPath), ...extra };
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
async function fetchCached(input, documentId2) {
  const cached = input.cache.fetched.get(documentId2);
  if (cached !== void 0)
    return cached;
  input.cache.fetchCount += 1;
  const text = await input.fetchMarkdown(documentId2);
  input.cache.fetched.set(documentId2, text);
  return text;
}
async function remoteChangedState(input, record, documentId2, verifyContent = false) {
  const metaTime = input.remoteModifiedTimes.get(documentId2);
  if (!verifyContent && !input.verifyRemoteByContent && record.remoteModifiedTime) {
    if (metaTime !== void 0 && metaTime === record.remoteModifiedTime)
      return { changed: false, metaTime };
  }
  const hash = await fetchedHash(input, documentId2);
  return { changed: hash !== record.baseRemoteHash, hash, metaTime };
}
async function fetchedHash(input, documentId2) {
  const cached = input.cache.fetchedHash.get(documentId2);
  if (cached !== void 0)
    return cached;
  const hash = await input.hashFetched(await fetchCached(input, documentId2));
  input.cache.fetchedHash.set(documentId2, hash);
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
async function isLocalChanged(input, record, localNote) {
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
        item(relPath, remoteNote ? "push" : "create-remote", "\u5F3A\u5236\u91CD\u63A8\uFF1A\u5FFD\u7565\u57FA\u7EBF", {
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
          items.push(item(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u5EFA\u7ACB\u6620\u5C04", extra2));
        } else if (input.conflictPolicy === "remote-wins") {
          items.push(
            item(relPath, "pull", "\u53EA\u8BFB\u6863\uFF1A\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u672C\u5730\u65E7\u7248\u5DF2\u53E6\u5B58\u526F\u672C\uFF09", { ...extra2, backupLocal: true })
          );
        } else {
          items.push(conflictItem(relPath, state, "\u9996\u6B21\u5BF9\u63A5\uFF1A\u540C\u540D\u6587\u6863\u4E24\u8FB9\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", extra2, localHash2, hash2));
        }
        continue;
      }
      if (localNote) {
        items.push(
          item(
            relPath,
            "create-remote",
            localNote.size === 0 ? "\u7A7A\u7B14\u8BB0\u5728\u6587\u6863\u6A21\u5F0F\u4E0B\u4E5F\u4F1A\u540C\u6B65\uFF08<title> \u4FDD\u8BC1 content \u975E\u7A7A\uFF09" : void 0
          )
        );
        continue;
      }
      if (remoteNote) {
        items.push(item(relPath, "create-local", void 0, remoteFields2));
      }
      continue;
    }
    if (!localNote && !remoteNote) {
      items.push(item(relPath, "forget", "\u4E24\u8FB9\u90FD\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6E05\u7406\u6620\u5C04"));
      continue;
    }
    if (!localNote) {
      if (input.restoreLocalDeleted) {
        items.push(item(relPath, "create-local", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u4ECE\u8FDC\u7AEF\u6062\u590D\u6700\u65B0\u5185\u5BB9", remoteFields2));
        continue;
      }
      const remoteState2 = await remoteChangedState(input, record, remoteNote.documentId);
      const hash2 = remoteState2.hash ?? record.baseRemoteHash;
      const stamp = remoteState2.metaTime ? { remoteModifiedTime: remoteState2.metaTime } : {};
      if (remoteState2.changed) {
        if (input.conflictPolicy === "remote-wins") {
          items.push(
            item(relPath, "create-local", "\u53EA\u8BFB\u6863\uFF1A\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u8FDC\u7AEF\u4E3A\u552F\u4E00\u4E8B\u5B9E\u6E90\uFF0C\u6062\u590D\u6700\u65B0\u5185\u5BB9", { ...remoteFields2, remoteHash: hash2 })
          );
        } else {
          items.push(
            conflictItem(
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
          item(relPath, "delete-remote", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u5220\u9664\u8FDC\u7AEF\u6587\u6863\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09", {
            ...remoteFields2,
            ...stamp
          })
        );
      } else {
        items.push(item(relPath, "local-deleted", "\u672C\u5730\u5DF2\u5220\u9664\u3001\u8FDC\u7AEF\u672A\u53D8\uFF08\u672A\u81EA\u52A8\u5220\u9664\u8FDC\u7AEF\uFF09", { ...remoteFields2, ...stamp }));
      }
      continue;
    }
    if (!remoteNote) {
      const localChanged2 = await isLocalChanged(input, record, localNote);
      if (!localChanged2) {
        if (input.propagateRemoteDelete) {
          items.push(
            item(relPath, "delete-local", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u4E14\u672C\u5730\u672A\u53D8\uFF0C\u6309\u8BBE\u7F6E\u628A\u672C\u5730\u7B14\u8BB0\u79FB\u8FDB .trash", {
              localSize: localNote.size,
              localMtime: localNote.mtime
            })
          );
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
    const localChanged = await isLocalChanged(input, record, localNote);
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
      items.push(rulesChanged ? item(relPath, "push", "\u8F6C\u6362\u89C4\u5219\u5DF2\u66F4\u65B0\uFF1A\u5237\u65B0\u98DE\u4E66\u6392\u7248\uFF0C\u672C\u5730\u6B63\u6587\u4E0D\u53D8", { ...extra, rulesRefresh: true }) : item(relPath, "skip", void 0, extra));
      continue;
    }
    if (localChanged && !remoteChanged) {
      items.push(item(relPath, "push", void 0, extra));
      continue;
    }
    if (!localChanged && remoteChanged) {
      items.push(item(relPath, "pull", void 0, extra));
      continue;
    }
    const [pulled, localText] = await Promise.all([
      pulledContent(input, relPath, remoteNote, localNote),
      readLocalCached(input, relPath)
    ]);
    if (pulled === localText || normalizeImagesForCompare(pulled) === normalizeImagesForCompare(localText)) {
      items.push(item(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u66F4\u65B0\u57FA\u7EBF", extra));
      continue;
    }
    if (input.conflictPolicy === "remote-wins") {
      items.push(item(relPath, "pull", "\u53EA\u8BFB\u6863\uFF1A\u4E24\u8FB9\u90FD\u6539\u8FC7\uFF0C\u8FDC\u7AEF\u8986\u76D6\u672C\u5730\uFF08\u672C\u5730\u65E7\u7248\u5DF2\u53E6\u5B58\u526F\u672C\uFF09", { ...extra, backupLocal: true }));
      continue;
    }
    items.push(conflictItem(relPath, state, "\u4E24\u8FB9\u90FD\u6539\u8FC7\u4E14\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", extra, localHash, hash ?? localHash));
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

// src/convert/whiteboard.ts
function num(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function coordOf(node) {
  const x = num(node.origin_coordinate?.x) ?? num(node.x);
  const y = num(node.origin_coordinate?.y) ?? num(node.y);
  if (x === void 0 || y === void 0)
    return void 0;
  return { x, y };
}
function textOf(node) {
  const raw = node.text;
  if (typeof raw === "string")
    return raw;
  if (raw && typeof raw === "object") {
    const elements = raw.elements;
    if (Array.isArray(elements)) {
      return elements.map((element) => typeof element?.text === "string" ? element.text : "").join("");
    }
  }
  return "";
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function textLines(value) {
  return value.replace(/\r/g, "").split("\n").map((line) => line.trim()).filter((line) => line.length > 0).slice(0, 8);
}
function shapePath(shapeType, box) {
  const shape = (shapeType ?? "").toLowerCase();
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  if (shape.includes("ellipse") || shape.includes("circle") || shape.includes("oval")) {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${Math.max(2, box.w / 2)}" ry="${Math.max(2, box.h / 2)}" />`;
  }
  if (shape.includes("diamond")) {
    const points = `${cx},${box.y} ${box.x + box.w},${cy} ${cx},${box.y + box.h} ${box.x},${cy}`;
    return `<polygon points="${points}" />`;
  }
  if (shape.includes("triangle")) {
    const points = `${cx},${box.y} ${box.x + box.w},${box.y + box.h} ${box.x},${box.y + box.h}`;
    return `<polygon points="${points}" />`;
  }
  const radius = Math.min(10, box.w / 4, box.h / 4);
  return `<rect x="${box.x}" y="${box.y}" width="${Math.max(2, box.w)}" height="${Math.max(2, box.h)}" rx="${radius}" />`;
}
function centerOf(boxes, id, fallback) {
  if (id) {
    const box = boxes.get(id);
    if (box)
      return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  }
  return fallback;
}
function renderWhiteboardSvg(nodes) {
  if (!Array.isArray(nodes) || nodes.length === 0)
    return void 0;
  const boxes = /* @__PURE__ */ new Map();
  const shapes = [];
  const texts = [];
  const connectors = [];
  for (const node of nodes) {
    if (!node || typeof node !== "object")
      continue;
    const type = (node.type ?? "").toLowerCase();
    const coordinate = coordOf(node);
    const width2 = num(node.width) ?? 0;
    const height2 = num(node.height) ?? 0;
    if (type === "connector" || type === "line" || type === "arrow") {
      connectors.push(node);
      continue;
    }
    if (!coordinate)
      continue;
    if (type === "group")
      continue;
    const box = {
      x: coordinate.x,
      y: coordinate.y,
      w: width2 > 0 ? width2 : 120,
      h: height2 > 0 ? height2 : 44,
      node
    };
    if (node.id)
      boxes.set(node.id, box);
    if (type === "text" || !type && textOf(node) && width2 === 0 && height2 === 0) {
      texts.push({ node, box: { ...box, w: width2 > 0 ? width2 : 200, h: height2 > 0 ? height2 : 24 } });
    } else {
      shapes.push({ node, box });
    }
  }
  if (shapes.length === 0 && texts.length === 0 && connectors.length === 0)
    return void 0;
  const parts = [];
  for (const { node, box } of shapes) {
    const fill = typeof node.fill_color === "string" && node.fill_color ? node.fill_color : "#EAF2FF";
    const stroke = typeof node.stroke_color === "string" && node.stroke_color ? node.stroke_color : "#4C6B8A";
    parts.push(`<g fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="1.5">${shapePath(node.shape_type ?? node.shape, box)}</g>`);
    const label = textOf(node);
    const lines = textLines(label);
    if (lines.length > 0) {
      const cx = box.x + box.w / 2;
      const lineHeight = 14;
      const startY = box.y + box.h / 2 - (lines.length - 1) * lineHeight / 2 + 4;
      const tspans = lines.map((line, index) => `<tspan x="${cx}" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`).join("");
      parts.push(`<text font-size="12" fill="#1F2933" text-anchor="middle">${tspans}</text>`);
    }
  }
  for (const { node, box } of texts) {
    const label = textLines(textOf(node));
    if (label.length === 0)
      continue;
    const lineHeight = 16;
    const startY = box.y + (box.h > 24 ? box.h / 2 - (label.length - 1) * lineHeight / 2 + 5 : 12);
    const tspans = label.map((line, index) => `<tspan x="${box.x + 4}" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`).join("");
    parts.push(`<text font-size="13" fill="#1F2933" text-anchor="start">${tspans}</text>`);
  }
  const markers = `<defs><marker id="feishu-wb-arrow" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto"><polygon points="0 0, 9 3.5, 0 7" fill="#4C6B8A" /></marker></defs>`;
  const connectorParts = [];
  for (const node of connectors) {
    const endpoints = Array.isArray(node.endpoints) ? node.endpoints : [];
    if (endpoints.length < 2)
      continue;
    const start = endpoints[0] ?? {};
    const end = endpoints[endpoints.length - 1] ?? {};
    const startCoord = { x: num(start.coordinate?.x) ?? 0, y: num(start.coordinate?.y) ?? 0 };
    const endCoord = { x: num(end.coordinate?.x) ?? 0, y: num(end.coordinate?.y) ?? 0 };
    const from = centerOf(boxes, start.attach_id ?? start.id, startCoord);
    const to = centerOf(boxes, end.attach_id ?? end.id, endCoord);
    const stroke = typeof node.stroke_color === "string" && node.stroke_color ? node.stroke_color : "#4C6B8A";
    connectorParts.push(
      `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${escapeXml(stroke)}" stroke-width="1.5" marker-end="url(#feishu-wb-arrow)" />`
    );
  }
  const allPoints = [];
  for (const { box } of shapes)
    allPoints.push({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h });
  for (const { box } of texts)
    allPoints.push({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h });
  for (const part of connectorParts) {
    const match = /x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/.exec(part);
    if (match) {
      allPoints.push({ x: Number(match[1]), y: Number(match[2]) }, { x: Number(match[3]), y: Number(match[4]) });
    }
  }
  if (allPoints.length === 0)
    return void 0;
  const minX = Math.min(...allPoints.map((point) => point.x)) - 24;
  const minY = Math.min(...allPoints.map((point) => point.y)) - 24;
  const maxX = Math.max(...allPoints.map((point) => point.x)) + 24;
  const maxY = Math.max(...allPoints.map((point) => point.y)) + 24;
  const width = Math.max(80, maxX - minX);
  const height = Math.max(60, maxY - minY);
  const shift = `translate(${-minX},${-minY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}">${markers}<g transform="${shift}">${connectorParts.join("")}${parts.join("")}</g></svg>`;
}

// src/feishu/board.ts
async function fetchWhiteboardNodes(client, boardToken) {
  const nodes = [];
  let pageToken;
  for (let page = 0; page < 10; page += 1) {
    const data = await client.json(
      "GET",
      `/board/v1/whiteboards/${encodeURIComponent(boardToken)}/nodes`,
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
function two(value) {
  return String(value).padStart(2, "0");
}
function conflictCopyRelPath(relPath) {
  const now = /* @__PURE__ */ new Date();
  const stamp = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}-${String(now.getMilliseconds()).padStart(3, "0")}`;
  const base = relPath.replace(/\.md$/i, "");
  return `${CONFLICT_DIR}/${base}.${stamp}.md`;
}
function encodeText(text) {
  return new TextEncoder().encode(text).buffer;
}
async function readLocalText(app, relPath) {
  const file = app.vault.getAbstractFileByPath(relPath);
  if (!(file instanceof TFile))
    throw new Error(`\u627E\u4E0D\u5230\u672C\u5730\u6587\u4EF6\uFF1A${relPath}`);
  return app.vault.read(file);
}
function existsLocally(app, relPath) {
  return app.vault.getAbstractFileByPath(relPath) instanceof TFile;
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
  const fetchFresh = async (documentId2) => {
    const fetched = await fetchDocumentMarkdown(ctx.client, documentId2);
    ctx.cache.fetched.set(documentId2, fetched);
    ctx.cache.fetchedHash.set(documentId2, await ctx.hashFetched(fetched));
    return fetched;
  };
  const fetchedFor = async (documentId2) => {
    const cached = ctx.cache.fetched.get(documentId2);
    if (cached !== void 0)
      return cached;
    return fetchFresh(documentId2);
  };
  const writeConflictCopy = async (relPath, remoteText, localHash, remoteHash) => {
    const copyPath = conflictCopyRelPath(relPath);
    await ensureFolder(ctx.app.vault.adapter, dirnameOf(copyPath));
    await ctx.app.vault.adapter.write(copyPath, remoteText);
    state.conflicts[relPath] = { remoteHash, localHash, copyPath, at: Date.now() };
    return copyPath;
  };
  const backupLocalVersion = async (relPath, localText) => {
    const copyPath = conflictCopyRelPath(relPath);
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
          let documentId2;
          let newBlocks = [];
          let revisionId;
          if (existingDocumentId) {
            const updated = await updateDocumentFromMarkdown(ctx.client, existingDocumentId, { title: decided.title, markdown: sent });
            documentId2 = existingDocumentId;
            newBlocks = updated.newBlocks;
            revisionId = updated.revisionId;
          } else {
            const created = await createDocumentFromMarkdown(ctx.client, {
              title: decided.title,
              markdown: sent,
              onProgress: reportProgress
            });
            await moveDocToWiki(ctx.client, ctx.spaceId, parentNode, created.documentId, "docx");
            documentId2 = created.documentId;
            newBlocks = created.newBlocks;
            revisionId = created.revisionId;
            if (decided.renamed) {
              ctx.logger.info(`\u7B14\u8BB0 ${entry.relPath} \u4E0E\u540C\u540D\u76EE\u5F55\u649E\u540D\uFF0C\u6587\u6863\u6807\u9898\u6539\u4E3A\u300C${decided.title}\u300D`);
            }
          }
          const images = await finalizeDocumentImages(ctx, {
            relPath: entry.relPath,
            documentId: documentId2,
            newBlocks,
            revisionId,
            uploads: ruleContext.imageUploads ?? []
          });
          for (const warning of ruleContext.warnings ?? [])
            ctx.logger.warn(`\u8F6C\u6362\uFF1A${entry.relPath} ${warning}`);
          const fetched = await fetchFresh(documentId2);
          const remoteHash = await ctx.hashFetched(fetched);
          ctx.logger.debug(
            `${entry.relPath}: \u53D6\u56DE\u5F62\u6001\u4E0E\u53D1\u9001\u5F62\u6001${fetched === buildMarkdownContent(decided.title, sent) ? "\u4E00\u81F4" : "\u4E0D\u540C\uFF08\u98DE\u4E66\u505A\u4E86\u683C\u5F0F\u5316\uFF0C\u57FA\u7EBF\u4EE5\u53D6\u56DE\u5F62\u6001\u4E3A\u51C6\uFF09"}`
          );
          const statAfter = localStat(ctx.app, entry.relPath);
          const stable = statAfter.size === statBefore.size && statAfter.mtime === statBefore.mtime;
          const nodeToken = record?.nodeToken ?? (await getNodeByToken(ctx.client, documentId2, "docx").catch(() => void 0))?.node_token;
          state.docRecords[entry.relPath] = {
            documentId: documentId2,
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
        const documentId2 = entry.documentId ?? record?.documentId;
        if (!documentId2) {
          reports.push({ relPath: entry.relPath, action: entry.action, ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF document_id" });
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
          const fetched = await fetchedFor(documentId2);
          const localTextBefore = present ? await readLocalText(ctx.app, entry.relPath) : "";
          const imageWarnings = [];
          const imageDownloads = await prepareRemoteImages(ctx, fetched, {
            documentId: documentId2,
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
                documentId: documentId2,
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
          const presentNow = existsLocally(ctx.app, entry.relPath);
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
              documentId: documentId2,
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
            documentId: documentId2,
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
        const documentId2 = entry.documentId ?? existing?.documentId ?? "";
        if (await options.isEditorDirty(entry.relPath) || await ctx.hashText(localText) !== entry.localHash || await ctx.hashFetched(await fetchFresh(documentId2)) !== entry.remoteHash) {
          throw new Error("\u9884\u89C8\u540E\u5185\u5BB9\u5DF2\u6539\u53D8\uFF0C\u672A\u66F4\u65B0\u6620\u5C04\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        state.docRecords[entry.relPath] = {
          documentId: documentId2,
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
      const documentId2 = entry.documentId ?? record?.documentId;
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
      if (!documentId2) {
        reports.push({ relPath: entry.relPath, action: "conflict", ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF document_id\uFF0C\u65E0\u6CD5\u53D6\u51FA\u51B2\u7A81\u7248\u672C" });
        tick(`\u51B2\u7A81 ${entry.relPath}`);
        return;
      }
      try {
        const fetched = await fetchedFor(documentId2);
        const remoteHash = await ctx.hashFetched(fetched);
        const present = existsLocally(ctx.app, entry.relPath);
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
      const documentId2 = entry.documentId ?? record?.documentId;
      const title = entry.remoteTitle ?? record?.documentTitle ?? entry.relPath;
      if (!documentId2) {
        reports.push({ relPath: entry.relPath, action: "delete-remote", ok: false, message: "\u7F3A\u5C11\u8FDC\u7AEF document_id\uFF0C\u672A\u5220\u9664" });
        tick(`\u8DF3\u8FC7\u5220\u9664 ${entry.relPath}`);
        continue;
      }
      try {
        if (existsLocally(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\u6216\u6B63\u5728\u7F16\u8F91\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
        }
        const remoteHashNow = await ctx.hashFetched(await fetchFresh(documentId2));
        if (!record || remoteHashNow !== record.baseRemoteHash) {
          throw new Error("\u98DE\u4E66\u5185\u5BB9\u5728\u9884\u89C8\u540E\u5DF2\u6539\u53D8\uFF0C\u672A\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        if (existsLocally(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u68C0\u67E5\u671F\u95F4\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF");
        }
        await deleteDriveFile(ctx.client, documentId2, "docx");
        delete state.docRecords[entry.relPath];
        delete state.conflicts[entry.relPath];
        ctx.logger.info(`\u5DF2\u5220\u9664\u8FDC\u7AEF\u6587\u6863 ${title}\uFF08${documentId2}\uFF09\uFF0C\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\u53EF\u6062\u590D`);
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
        const file = existsLocally(ctx.app, entry.relPath) ? ctx.app.vault.getAbstractFileByPath(entry.relPath) : null;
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
  if (!existsLocally(ctx.app, primary))
    return primary;
  try {
    if (bytesEqual(await ctx.readBinary(primary), bytes))
      return primary;
  } catch (error) {
    ctx.logger.warn(`\u8BFB\u53D6\u5DF2\u6709\u9644\u4EF6 ${primary} \u5931\u8D25\uFF0C\u6309\u65B0\u6587\u4EF6\u5904\u7406\uFF1A${describeError(error)}`);
  }
  for (let index = 1; index < 100; index += 1) {
    const candidate = join(withSuffix(name, index));
    if (!existsLocally(ctx.app, candidate))
      return candidate;
  }
  return void 0;
}
async function knownImagePath(ctx, hash) {
  for (const record of [...Object.values(ctx.state.images), ...Object.values(ctx.state.imageUploads)]) {
    if (record.hash === hash && record.path && existsLocally(ctx.app, record.path) && await ctx.hashBytes(await ctx.readBinary(record.path)) === hash)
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
    const path2 = await resolveAttachmentPath(ctx, folder, name, downloaded.bytes);
    if (!path2) {
      options.warnings.push(`\u9644\u4EF6 ${name} \u540C\u540D\u6587\u4EF6\u8FC7\u591A\uFF0C\u672A\u843D\u76D8\uFF08\u5F15\u7528\u4FDD\u6301\u539F\u6837\uFF09`);
      return void 0;
    }
    if (!existsLocally(ctx.app, path2))
      await writeLocalBytes(ctx.app, path2, downloaded.bytes);
    ctx.state.images[options.token] = { path: path2, token: options.token, hash, at: Date.now() };
    ctx.logger.info(`\u5DF2\u4E0B\u8F7D\u8FDC\u7AEF\u56FE\u7247 ${options.token} \u2192 ${path2}`);
    return path2;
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
      if (known?.hash && existsLocally(ctx.app, known.path) && await ctx.hashBytes(await ctx.readBinary(known.path)) === known.hash) {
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
  const enabled = ruleEnabled(ctx.rules, "toObsidian", "feishu-whiteboard-render");
  const refs = collectRemoteWhiteboards(fetched);
  console.error(`[wb-debug] enabled=${enabled} refs=${refs.length} fetchedHasTag=${fetched.includes("<whiteboard")}`);
  console.error(`[wb-debug] \u6D41\u7A0B\u884C: ${JSON.stringify(fetched.split("\n").find((line) => line.includes("\u6D41\u7A0B\u5982\u4E0B") || line.includes("\u7B2C\u4E8C\u5F20")) ?? "(\u672A\u627E\u5230)")}`);
  if (!enabled)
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
      if (!existsLocally(ctx.app, candidate))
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
        if (!existsLocally(ctx.app, candidate))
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
function two2(value) {
  return String(value).padStart(2, "0");
}
function conflictCopyRelPath2(relPath) {
  const now = /* @__PURE__ */ new Date();
  const stamp = `${now.getFullYear()}${two2(now.getMonth() + 1)}${two2(now.getDate())}-${two2(now.getHours())}${two2(now.getMinutes())}${two2(now.getSeconds())}-${String(now.getMilliseconds()).padStart(3, "0")}`;
  const base = relPath.replace(/\.md$/i, "");
  return `${CONFLICT_DIR}/${base}.${stamp}.md`;
}
function existsLocally2(app, relPath) {
  return app.vault.getAbstractFileByPath(relPath) instanceof TFile;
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
    const copyPath = conflictCopyRelPath2(relPath);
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
          const presentNow = existsLocally2(ctx.app, entry.relPath);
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
        const present = existsLocally2(ctx.app, entry.relPath);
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
        if (existsLocally2(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
          throw new Error("\u672C\u5730\u7B14\u8BB0\u5DF2\u6062\u590D\u6216\u6B63\u5728\u7F16\u8F91\uFF0C\u672A\u5220\u9664\u8FDC\u7AEF\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8");
        }
        const remoteHashNow = await sha256Hex(await downloadFile(ctx.client, fileToken));
        if (!record || remoteHashNow !== record.baseHash) {
          throw new Error("\u98DE\u4E66\u5185\u5BB9\u5728\u9884\u89C8\u540E\u5DF2\u6539\u53D8\uFF0C\u672A\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u540C\u6B65");
        }
        if (existsLocally2(ctx.app, entry.relPath) || await options.isEditorDirty(entry.relPath)) {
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
        const file = existsLocally2(ctx.app, entry.relPath) ? ctx.app.vault.getAbstractFileByPath(entry.relPath) : null;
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
function item2(relPath, action, reason, extra = {}) {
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
          items.push(item2(relPath, "empty-local", "\u7A7A\u6587\u4EF6\u4E0D\u4F1A\u88AB\u4E0A\u4F20\uFF08\u98DE\u4E66\u4E0D\u63A5\u53D7 0 \u5B57\u8282 Markdown\uFF09", remoteFields(remoteNote)));
          continue;
        }
        const [localHash2, remoteHash2] = await Promise.all([
          input.hashLocal(relPath),
          input.hashRemote(remoteNote.entry.objToken)
        ]);
        if (localHash2 === remoteHash2) {
          items.push(item2(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u5EFA\u7ACB\u6620\u5C04", { ...remoteFields(remoteNote), localHash: localHash2, remoteHash: remoteHash2 }));
        } else {
          items.push(
            conflictItem2(relPath, state, "\u9996\u6B21\u5BF9\u63A5\uFF1A\u540C\u540D\u6587\u4EF6\u4E24\u8FB9\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", remoteFields(remoteNote), localHash2, remoteHash2)
          );
        }
        continue;
      }
      if (localNote) {
        if (localNote.size === 0) {
          items.push(item2(relPath, "empty-local", "\u7A7A\u6587\u4EF6\u4E0D\u4F1A\u88AB\u4E0A\u4F20\uFF08\u98DE\u4E66\u4E0D\u63A5\u53D7 0 \u5B57\u8282 Markdown\uFF09"));
        } else {
          items.push(item2(relPath, "create-remote"));
        }
        continue;
      }
      if (remoteNote) {
        items.push(item2(relPath, "create-local", void 0, remoteFields(remoteNote)));
      }
      continue;
    }
    if (!localNote && !remoteNote) {
      items.push(item2(relPath, "forget", "\u4E24\u8FB9\u90FD\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6E05\u7406\u6620\u5C04"));
      continue;
    }
    if (!localNote) {
      if (!remoteNote) {
        items.push(item2(relPath, "forget", "\u4E24\u8FB9\u90FD\u5DF2\u4E0D\u5B58\u5728\uFF0C\u6E05\u7406\u6620\u5C04"));
        continue;
      }
      if (input.restoreLocalDeleted) {
        items.push(item2(relPath, "create-local", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u4ECE\u8FDC\u7AEF\u6062\u590D\u6700\u65B0\u5185\u5BB9", remoteFields(remoteNote)));
        continue;
      }
      const remoteState2 = await checkRemoteChanged(input, record, remoteNote);
      if (remoteState2.changed) {
        items.push(
          conflictItem2(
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
          item2(relPath, "delete-remote", "\u672C\u5730\u5DF2\u5220\u9664\uFF0C\u6309\u8BBE\u7F6E\u5220\u9664\u8FDC\u7AEF\uFF08\u8FDB\u98DE\u4E66\u56DE\u6536\u7AD9\uFF0C\u53EF\u6062\u590D\uFF09", {
            ...remoteFields(remoteNote),
            fileToken: record.fileToken
          })
        );
      } else {
        items.push(item2(relPath, "local-deleted", "\u672C\u5730\u5DF2\u5220\u9664\u3001\u8FDC\u7AEF\u672A\u53D8\uFF08\u672A\u81EA\u52A8\u5220\u9664\u8FDC\u7AEF\uFF09", remoteFields(remoteNote)));
      }
      continue;
    }
    if (!remoteNote) {
      const localChanged2 = await isLocalChanged2(input, record, localNote);
      if (!localChanged2) {
        if (input.propagateRemoteDelete) {
          items.push(item2(relPath, "delete-local", "\u8FDC\u7AEF\u5DF2\u5220\u9664\u4E14\u672C\u5730\u672A\u53D8\uFF0C\u6309\u8BBE\u7F6E\u628A\u672C\u5730\u7B14\u8BB0\u79FB\u8FDB .trash", {
            fileToken: record.fileToken,
            localSize: localNote.size,
            localMtime: localNote.mtime
          }));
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
    if (localNote.size === 0) {
      items.push(item2(relPath, "empty-local", "\u7A7A\u6587\u4EF6\u4E0D\u53C2\u4E0E\u540C\u6B65", remoteFields(remoteNote)));
      continue;
    }
    const localChanged = await isLocalChanged2(input, record, localNote);
    const remoteState = await checkRemoteChanged(input, record, remoteNote);
    const remoteChanged = remoteState.changed;
    if (!localChanged && !remoteChanged) {
      items.push(item2(relPath, "skip"));
      continue;
    }
    if (localChanged && !remoteChanged) {
      items.push(item2(relPath, "push", void 0, remoteFields(remoteNote)));
      continue;
    }
    if (!localChanged && remoteChanged) {
      items.push(item2(relPath, "pull", void 0, { ...remoteFields(remoteNote), localSize: localNote.size, localMtime: localNote.mtime }));
      continue;
    }
    const [localHash, remoteHash] = await Promise.all([input.hashLocal(relPath), input.hashRemote(remoteNote.entry.objToken)]);
    if (localHash === remoteHash) {
      items.push(item2(relPath, "link", "\u4E24\u8FB9\u5185\u5BB9\u4E00\u81F4\uFF0C\u53EA\u66F4\u65B0\u57FA\u7EBF", { ...remoteFields(remoteNote), localHash, remoteHash }));
      continue;
    }
    if (localHash === record.baseHash) {
      items.push(
        item2(relPath, "pull", "\u672C\u5730\u5185\u5BB9\u672A\u53D8\uFF0C\u8FDC\u7AEF\u624D\u662F\u65B0\u7248\u672C", {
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
      items.push(item2(relPath, "push", "\u8FDC\u7AEF\u5185\u5BB9\u672A\u53D8\uFF0C\u672C\u5730\u624D\u662F\u65B0\u7248\u672C", { ...remoteFields(remoteNote), localHash, remoteHash }));
      continue;
    }
    items.push(
      conflictItem2(relPath, state, "\u4E24\u8FB9\u90FD\u6539\u8FC7\u4E14\u5185\u5BB9\u4E0D\u540C\uFF0C\u5DF2\u4FDD\u7559\u53CC\u65B9", remoteFields(remoteNote), localHash, remoteHash)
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
async function isLocalChanged2(input, record, localNote) {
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

// src/sync/profileStore.ts
var ILLEGAL_DIR_CHARS = /[\\/:*?"<>|#^[\]]/g;
function sanitizeDirName(name) {
  return name.replace(ILLEGAL_DIR_CHARS, "").replace(/\s+/g, " ").trim();
}

// src/sync/docEngine.ts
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
          fetcher: (documentId2) => this.fetchMarkdown(client, documentId2)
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
        fetchMarkdown: (documentId2) => this.fetchMarkdown(client, documentId2)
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
  async runSingleDoc(options, documentId2) {
    const settings = this.deps.getSettings();
    const client = this.createClient();
    const filter = new PathFilter(settings.excludePatterns);
    if (options.preApprovedPlan)
      assertPlanCurrent(options.preApprovedPlan, settings);
    try {
      const rules = await this.rules();
      options.onProgress?.("\u8BFB\u53D6\u5355\u7BC7\u6587\u6863\u4FE1\u606F\u2026");
      const metas = await batchQueryMetas(client, [documentId2], "docx");
      const meta = metas.get(documentId2);
      if (!meta) {
        throw new Error(`\u53D6\u4E0D\u5230\u6587\u6863\u4FE1\u606F\uFF08documentId=${documentId2}\uFF09\u3002\u8BF7\u786E\u8BA4\u94FE\u63A5\u662F\u65B0\u7248\u6587\u6863\uFF08/docx/\uFF09\u4E14\u4F60\u7684\u8D26\u53F7\u6709\u8BFB\u53D6\u6743\u9650\u3002`);
      }
      const title = meta.title?.trim() || documentId2;
      const existing = Object.entries(settings.state.docRecords).find(([, record]) => record.documentId === documentId2);
      const safeTitle = sanitizeDirName(title);
      const baseName = safeTitle && safeTitle !== "." && safeTitle !== ".." ? safeTitle : documentId2;
      const relPath = existing?.[0] ?? prefixLocalPath(settings.localFolder, `${baseName}.md`);
      if (filter.isExcluded(relPath)) {
        throw new Error(`\u5355\u7BC7\u6587\u6863\u7684\u843D\u4F4D\u8DEF\u5F84\u547D\u4E2D\u6392\u9664\u89C4\u5219\uFF1A${relPath}\uFF1B\u8BF7\u8C03\u6574\u6392\u9664\u89C4\u5219\u6216\u672C\u5730\u540C\u6B65\u76EE\u5F55`);
      }
      this.deps.logger.info(`\u5355\u7BC7\u6587\u6863\u6A21\u5F0F\uFF1A${title} \u2192 ${relPath}`);
      const index = {
        notes: /* @__PURE__ */ new Map([[relPath, { relPath, documentId: documentId2, nodeToken: "", title }]]),
        containers: /* @__PURE__ */ new Map(),
        containerTitles: /* @__PURE__ */ new Set(),
        warnings: []
      };
      const local = scanLocalNotes(this.deps.app, filter, settings.localFolder);
      const cache = createDocPlanCache();
      const remoteModifiedTimes = /* @__PURE__ */ new Map();
      if (meta.modifiedTime)
        remoteModifiedTimes.set(documentId2, meta.modifiedTime);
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
        fetchMarkdown: (documentId3) => this.fetchMarkdown(client, documentId3)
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
  async fetchMarkdown(client, documentId2) {
    return fetchDocumentMarkdown(client, documentId2);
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

// tests/e2e-fake-feishu.ts
var TMP_ROOT = import_node_fs.default.mkdtempSync(import_node_path.default.join(import_node_os.default.tmpdir(), "feishu-e2e-"));
var VAULT_ROOT = import_node_path.default.join(TMP_ROOT, "vault");
var CONFLICT_DIR_REL = ".obsidian/feishu-sync/conflicts";
var SPACE_ID = "spc_test";
var ROOT_NODE = "wikcn_root";
var VAULT_NAME = "TestVault";
var PUSH_TARGET = "\u4F1A\u8BAE&\u5206\u4EAB/\u4E0A\u4F20\u6837\u4F8B.md";
var PULL_TARGET = "\u7814\u7A76/\u4E0B\u8F7D\u6837\u4F8B.md";
var CONFLICT_TARGET = "\u8BBA\u6587/\u9879\u76EE/\u51B2\u7A81\u6837\u4F8B.md";
var EMPTY_DOWNLOAD_TARGET = "\u8D44\u6599/\u914D\u7F6E/\u7A7A\u54CD\u5E94\u6837\u4F8B.md";
function ok(condition, message) {
  if (!condition)
    throw new Error(message);
}
function eq(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label} \u4E0D\u5339\u914D\uFF1A\u671F\u671B ${JSON.stringify(expected)}\uFF0C\u5B9E\u9645 ${JSON.stringify(actual)}`);
  }
}
function toArrayBuffer(buffer) {
  const copy = new Uint8Array(buffer.byteLength);
  copy.set(buffer);
  return copy.buffer;
}
function formatCounts(counts) {
  const entries = Object.entries(counts).filter(([, value]) => value !== 0);
  if (entries.length === 0)
    return "\uFF08\u7A7A\uFF09";
  return entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([key, value]) => `${key}=${value}`).join(", ");
}
function tally(values) {
  const counts = {};
  for (const value of values)
    counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}
function headerOf(options, name) {
  const headers = options.headers ?? {};
  const key = Object.keys(headers).find((item3) => item3.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : "";
}
function docTitleOf(content2) {
  const match = /<title>([\s\S]*?)<\/title>/.exec(content2);
  return match ? match[1] : "";
}
function parseMultipart(body, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!match)
    throw new Error(`upload_all \u7684 Content-Type \u91CC\u6CA1\u6709 boundary\uFF1A${JSON.stringify(contentType)}`);
  const boundary = (match[1] ?? match[2]).trim();
  const delimiter = Buffer.from(`--${boundary}`, "latin1");
  const fields = {};
  let file;
  let cursor = body.indexOf(delimiter);
  if (cursor === -1)
    throw new Error("multipart body \u91CC\u627E\u4E0D\u5230 boundary \u5206\u9694\u7B26");
  while (cursor !== -1) {
    const start = cursor + delimiter.length;
    if (body.subarray(start, start + 2).toString("latin1") === "--")
      break;
    const next = body.indexOf(delimiter, start);
    if (next === -1)
      break;
    let part = body.subarray(start, next);
    if (part.subarray(0, 2).toString("latin1") === "\r\n")
      part = part.subarray(2);
    if (part.subarray(part.length - 2).toString("latin1") === "\r\n")
      part = part.subarray(0, part.length - 2);
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd === -1)
      throw new Error("multipart \u5206\u6BB5\u91CC\u6CA1\u6709\u627E\u5230\u5934\u90E8\u7ED3\u675F\u6807\u8BB0");
    const headerText = part.subarray(0, headerEnd).toString("utf8");
    const payload = part.subarray(headerEnd + 4);
    const nameMatch = /\bname="([^"]*)"/i.exec(headerText);
    if (!nameMatch)
      throw new Error(`multipart \u5206\u6BB5\u7F3A\u5C11 name\uFF1A${headerText}`);
    const name = nameMatch[1];
    if (/filename=/i.test(headerText))
      file = Buffer.from(payload);
    else
      fields[name] = payload.toString("utf8");
    cursor = next;
  }
  return { fields, file };
}
var FakeFeishu = class {
  constructor(options = {}) {
    this.nodes = /* @__PURE__ */ new Map();
    this.files = /* @__PURE__ */ new Map();
    this.uploads = [];
    this.duplicateTitles = [];
    this.emptyDownloadTokens = /* @__PURE__ */ new Set();
    this.metaRequests = [];
    /** 二开：画板 token → 节点列表；boardsDenied 里的 token 模拟未授权 */
    this.boards = /* @__PURE__ */ new Map();
    this.boardsDenied = /* @__PURE__ */ new Set();
    /** POST /nodes 建容器节点的请求记录（含是否带 parent_node_token） */
    this.nodeCreations = [];
    /** 置 true 后，parent_type=wiki 的直传会返回错误，用来触发云空间中转兜底路径。 */
    this.rejectWikiUploads = false;
    this.unknownRoutes = [];
    this.counters = {
      spaces: 0,
      uploadAll: 0,
      download: 0,
      meta: 0,
      nodeList: 0,
      nodeCreate: 0,
      nodeByToken: 0,
      move: 0,
      docsCreate: 0,
      docsUpdate: 0,
      docsFetch: 0,
      docsTaskPoll: 0,
      deleteFile: 0,
      mediaUpload: 0,
      mediaDownload: 0,
      blockBind: 0,
      blockDelete: 0
    };
    /** DELETE /drive/v1/files/{token} 的请求记录 */
    this.deleteRequests = [];
    /** 素材上传记录（校验 parent_type / parent_node / extra.drive_route_token） */
    this.mediaUploads = [];
    /** 绑定请求记录（requests[].block_id + replace_image.token） */
    this.bindRequests = [];
    /** 素材池：file_token → 字节 */
    this.media = /* @__PURE__ */ new Map();
    /** 置 true 后素材下载返回 403，用来验证"下载失败保留引用、不中断拉取" */
    this.rejectMediaDownload = false;
    /** 置 true 后素材预览端点（preview_download）也返回 403，验证两条路都不通时的兜底语义 */
    this.rejectMediaPreview = false;
    /** 置 true 后图片 URL 里不带素材 token，逼客户端走文档块顺序兜底 */
    this.docImagePlainUrl = false;
    /** 置 true 后 drive/v1/metas/batch_query 返回错误，用来验证"元数据失败退回逐篇取回" */
    this.rejectMetaQuery = false;
    /** 文档「最后修改时间」的假时钟（Unix 秒） */
    this.docClock = 1790004891;
    /** 置 true 后所有删除请求都失败，用来验证"删除失败保留映射、下次重试" */
    this.rejectDeletes = false;
    /** docs_ai 建出来的文档 */
    this.documents = /* @__PURE__ */ new Map();
    /** docs_ai 请求记录（往返转换实测要核对请求形状） */
    this.docsRequests = [];
    /** 创建是否返回 task_id：true 走异步轮询路径 */
    this.docsCreateAsync = true;
    /** 模拟转换损失：取回时丢掉这几行（待办勾选、callout、frontmatter、图片） */
    this.docsFidelityLoss = true;
    /** 模拟实测的格式规范化：<title> 变成首行 H1、行首 Tab 变空格（文档模式场景用） */
    this.docsNormalize = false;
    /** 模拟更新路径不稳定：第二次取回时多出一行 */
    this.docsDriftOnSecondFetch = false;
    this.docsFetches = 0;
    this.docTasks = /* @__PURE__ */ new Map();
    /** move_docs_to_wiki 的请求记录（要核对 obj_type=docx） */
    this.moveRequests = [];
    this.seq = 0;
    this.clock = 1e3;
    // ---- 请求入口
    this.handler = (options) => this.handle(options);
    const seed = options.seedRootNode !== false;
    this.rootToken = seed ? ROOT_NODE : void 0;
    if (seed) {
      this.nodes.set(ROOT_NODE, {
        nodeToken: ROOT_NODE,
        objToken: "doxcn_root",
        objType: "docx",
        parentNodeToken: void 0,
        title: "Work",
        nodeType: "origin"
      });
    }
  }
  tickDocTime() {
    this.docClock += 1;
    return String(this.docClock);
  }
  /** 当前存着的文档内容（发送形态，带 <title> 标签） */
  docContent(documentId2) {
    return this.documents.get(documentId2)?.content;
  }
  /** 模拟"有人在飞书那边删掉了这篇文档"：文档与节点一起消失 */
  removeDocumentNode(documentId2) {
    const document = this.documents.get(documentId2);
    if (document?.nodeToken)
      this.nodes.delete(document.nodeToken);
    this.documents.delete(documentId2);
  }
  /** 文档当前的「最后修改时间」（断言用） */
  docModifyTimeOf(documentId2) {
    return this.documents.get(documentId2)?.modifyTime;
  }
  /** 取回形态的 Markdown（与 fetch 端点给客户端的完全一致），断言用 */
  docMarkdown(documentId2) {
    const document = this.documents.get(documentId2);
    if (!document)
      throw new Error(`\u672A\u77E5 document_id\uFF1A${documentId2}`);
    return this.convertToMarkdown(document);
  }
  /** 文档里的图片块（含远端直接插入的），断言用 */
  docImageBlocks(documentId2) {
    const document = this.documents.get(documentId2);
    if (!document)
      throw new Error(`\u672A\u77E5 document_id\uFF1A${documentId2}`);
    return this.allImageBlocks(document).map((block) => ({ blockId: block.blockId, caption: block.caption, fileToken: block.fileToken }));
  }
  /** 模拟"有人在飞书里插了一张图"：素材先进池子，再作为远端图片块追加到文档末尾 */
  insertRemoteImage(documentId2, options) {
    const document = this.documents.get(documentId2);
    if (!document)
      throw new Error(`\u672A\u77E5 document_id\uFF1A${documentId2}`);
    const fileToken = this.nextToken("imgToken");
    this.media.set(fileToken, { bytes: options.bytes, fileName: options.fileName });
    document.remoteImages.push({ blockId: this.nextToken("blkImg"), marker: "", caption: options.caption, fileToken });
    document.revision += 1;
    document.modifyTime = this.tickDocTime();
    return fileToken;
  }
  /** 模拟"有人在飞书那边删掉了这篇 md 文件"：文件与节点一起消失 */
  setDocContent(documentId2, content2) {
    const document = this.documents.get(documentId2);
    if (!document)
      throw new Error(`\u672A\u77E5 document_id\uFF1A${documentId2}`);
    document.content = content2;
    document.title = docTitleOf(content2) || document.title;
    document.revision += 1;
    document.modifyTime = this.tickDocTime();
  }
  /** 二开场景：预置一篇不在任何知识库里的独立云文档（/docx/ 单篇同步用） */
  seedStandaloneDoc(documentId2, title, content2) {
    this.documents.set(documentId2, {
      documentId: documentId2,
      title,
      content: content2,
      revision: 1,
      modifyTime: this.tickDocTime(),
      url: `https://example.feishu.cn/docx/${documentId2}`,
      blocks: this.placeholderBlocks(content2),
      remoteImages: []
    });
  }
  /** 只改内容、不动「最后修改时间」：用来复现"同一秒内的改动被时间戳快路径漏判"这一极端情况 */
  editDocContentWithoutTimeBump(documentId2, content2) {
    const document = this.documents.get(documentId2);
    if (!document)
      throw new Error(`\u672A\u77E5 document_id\uFF1A${documentId2}`);
    document.content = content2;
    document.title = docTitleOf(content2) || document.title;
    document.revision += 1;
  }
  // ---- 内部工具
  nextToken(prefix) {
    this.seq += 1;
    return `${prefix}_${this.seq}`;
  }
  tick() {
    this.clock += 1;
    return this.clock;
  }
  ok(data) {
    const text = JSON.stringify({ code: 0, msg: "ok", data, log_id: "t" });
    return { status: 200, headers: { "content-type": "application/json" }, text, arrayBuffer: toArrayBuffer(Buffer.from(text, "utf8")) };
  }
  fail(status, code, msg) {
    const text = JSON.stringify({ code, msg, log_id: "t" });
    return { status, headers: { "content-type": "application/json" }, text, arrayBuffer: toArrayBuffer(Buffer.from(text, "utf8")) };
  }
  hasChild(nodeToken) {
    for (const node of this.nodes.values())
      if (node.parentNodeToken === nodeToken)
        return true;
    return false;
  }
  createNode(input) {
    const siblings = [...this.nodes.values()].filter(
      (node) => node.parentNodeToken === input.parentNodeToken && node.title === input.title && node.nodeToken !== input.nodeToken
    );
    if (siblings.length > 0) {
      this.duplicateTitles.push({
        parentNodeToken: String(input.parentNodeToken),
        title: input.title,
        objType: input.objType,
        nodeTokens: [...siblings.map((node) => node.nodeToken), input.nodeToken]
      });
    }
    this.nodes.set(input.nodeToken, input);
    return input;
  }
  wireNode(node) {
    return {
      node_token: node.nodeToken,
      obj_token: node.objToken,
      obj_type: node.objType,
      parent_node_token: node.parentNodeToken,
      node_type: node.nodeType,
      title: node.title,
      has_child: this.hasChild(node.nodeToken)
    };
  }
  /**
   * 节点在知识库里的相对路径。
   * - 老模式：不含预置根节点的标题；
   * - 新模式：不含"存放 vault 根目录笔记的顶层页面"（rootContainerNode），与 walkWikiTree 的路径口径一致。
   */
  relPathOfNode(nodeToken, rootContainerNode = this.rootContainerNode) {
    const parts = [];
    let current = this.nodes.get(nodeToken);
    while (current) {
      if (current.nodeToken === this.rootToken)
        break;
      if (rootContainerNode && current.nodeToken === rootContainerNode)
        break;
      parts.unshift(current.title);
      current = current.parentNodeToken ? this.nodes.get(current.parentNodeToken) : void 0;
    }
    return parts.join("/");
  }
  /** 空间一级节点（parent_node_token 为空）。 */
  topLevelNodes() {
    return [...this.nodes.values()].filter((node) => !node.parentNodeToken && node.objType !== "file");
  }
  topLevelNodesTitled(title) {
    return this.topLevelNodes().filter((node) => node.title === title);
  }
  childrenOf(nodeToken) {
    return [...this.nodes.values()].filter((node) => node.parentNodeToken === nodeToken);
  }
  // ---- 对外断言用辅助
  fileNodes() {
    return [...this.nodes.values()].filter((node) => node.objType === "file");
  }
  fileNodeAt(relPath) {
    return this.fileNodes().find((node) => this.relPathOfNode(node.nodeToken) === relPath);
  }
  entryAt(relPath) {
    const node = this.fileNodeAt(relPath);
    return node ? this.files.get(node.objToken) : void 0;
  }
  remoteText(relPath) {
    const entry = this.entryAt(relPath);
    ok(entry, `\u5047\u670D\u52A1\u5668\u91CC\u627E\u4E0D\u5230\u8FDC\u7AEF\u6587\u4EF6\uFF1A${relPath}`);
    return entry.bytes.toString("utf8");
  }
  /** 模拟"有人在飞书那边改了"：改内容 + 递增 version / latest_modify_time。 */
  editRemote(relPath, newText) {
    const node = this.fileNodeAt(relPath);
    ok(node, `editRemote\uFF1A\u8FDC\u7AEF\u4E0D\u5B58\u5728 ${relPath}`);
    const entry = this.files.get(node.objToken);
    ok(entry, `editRemote\uFF1A\u627E\u4E0D\u5230 ${relPath} \u7684\u6587\u4EF6\u8BB0\u5F55`);
    entry.bytes = Buffer.from(newText, "utf8");
    entry.version += 1;
    entry.modifiedTime = this.tick();
  }
  /**
   * 模拟"有人在飞书知识库里新建了一篇笔记"：缺的容器节点一并补上。
   * `options.inRootContainer` = true 时挂到 rootContainerNode（顶层根页面）下面，
   * 用来模拟"别人把笔记建在了那个存放 vault 根目录笔记的页面里"。
   */
  addRemoteFile(relPath, text, options = {}) {
    const segments = relPath.split("/");
    const fileName = segments.pop();
    let parent = this.rootToken;
    if (options.insideRootContainer) {
      ok(this.rootContainerNode, "addRemoteFile\uFF1A\u8FD8\u6CA1\u6709\u9876\u5C42\u6839\u9875\u9762");
      parent = this.rootContainerNode;
    }
    for (const segment of segments) {
      let node = [...this.nodes.values()].find((item3) => item3.parentNodeToken === parent && item3.title === segment);
      if (!node) {
        const containerObjToken = this.nextToken("doxcn");
        node = this.createNode({
          nodeToken: this.nextToken("wikcn"),
          objToken: containerObjToken,
          objType: "docx",
          parentNodeToken: parent,
          title: segment,
          nodeType: "origin"
        });
        const document = {
          documentId: containerObjToken,
          title: segment,
          content: `<title>${segment}</title>`,
          revision: 1,
          modifyTime: this.tickDocTime(),
          url: `https://example.feishu.cn/docx/${containerObjToken}`,
          blocks: [],
          remoteImages: []
        };
        this.documents.set(containerObjToken, document);
        document.nodeToken = node.nodeToken;
      }
      parent = node.nodeToken;
    }
    const objToken = this.nextToken("fldcn");
    const entry = {
      token: objToken,
      title: fileName,
      bytes: Buffer.from(text, "utf8"),
      version: 1,
      modifiedTime: this.tick(),
      nodeToken: this.nextToken("wikcn")
    };
    this.files.set(objToken, entry);
    this.createNode({
      nodeToken: entry.nodeToken,
      objToken,
      objType: "file",
      parentNodeToken: parent,
      title: fileName,
      nodeType: "origin"
    });
  }
  /** 模拟"有人在飞书知识库里删掉了这篇笔记"。 */
  removeRemoteFile(relPath) {
    const node = this.fileNodeAt(relPath);
    ok(node, `removeRemoteFile\uFF1A\u8FDC\u7AEF\u4E0D\u5B58\u5728 ${relPath}`);
    this.files.delete(node.objToken);
    this.nodes.delete(node.nodeToken);
  }
  /** 二开测试辅助：模拟"知识库里已存在一篇 docx 文档"（可挂子页面、可带正文），节点与文档一次建好。 */
  seedWikiDocument(options) {
    const documentId2 = this.nextToken("doxcnSeed");
    const nodeToken = this.nextToken("wikcnSeed");
    const document = {
      documentId: documentId2,
      title: docTitleOf(options.content) || options.title,
      content: options.content,
      revision: 1,
      modifyTime: this.tickDocTime(),
      url: `https://example.feishu.cn/docx/${documentId2}`,
      blocks: this.placeholderBlocks(options.content),
      remoteImages: []
    };
    this.documents.set(documentId2, document);
    document.nodeToken = nodeToken;
    this.createNode({
      nodeToken,
      objToken: documentId2,
      objType: "docx",
      parentNodeToken: options.parentNodeToken,
      title: options.title,
      nodeType: "origin"
    });
    return { nodeToken, documentId: documentId2 };
  }
  fileTokenAt(relPath) {
    const node = this.fileNodeAt(relPath);
    ok(node, `\u8FDC\u7AEF\u6CA1\u6709 ${relPath}`);
    return node.objToken;
  }
  async handle(options) {
    const url = new URL(options.url);
    const method = (options.method ?? "GET").toUpperCase();
    const segments = url.pathname.split("/").filter(Boolean).map((segment) => decodeURIComponent(segment));
    if (segments[0] !== "open-apis")
      return this.fail(404, 1e3, `\u672A\u77E5\u8DEF\u5F84 ${url.pathname}`);
    const route = segments.slice(1).join("/");
    if (route === "drive/v1/files/upload_all" && method === "POST") {
      this.counters.uploadAll += 1;
      return this.uploadAll(options);
    }
    if (route.startsWith("drive/v1/medias/") && route.endsWith("/preview_download") && method === "GET") {
      this.counters.download += 1;
      return this.previewDownload(segments[4]);
    }
    if (route === "drive/v1/metas/batch_query" && method === "POST") {
      this.counters.meta += 1;
      return this.batchQuery(JSON.parse(String(options.body)));
    }
    if (route.startsWith("board/v1/whiteboards/") && route.endsWith("/nodes") && method === "GET") {
      const boardToken = segments[4];
      const denied = this.boardsDenied.has(boardToken);
      if (denied)
        return this.fail(400, 99991679, "Unauthorized. You do not have permission to perform the requested operation on the resource.");
      const nodes = this.boards.get(boardToken);
      if (!nodes)
        return this.fail(404, 1214050, "\u753B\u677F\u4E0D\u5B58\u5728");
      return this.ok({ nodes, has_more: false, page_token: "" });
    }
    if (/^drive\/v1\/files\/[^/]+$/.test(route) && method === "DELETE") {
      this.counters.deleteFile += 1;
      return this.deleteDriveObject(segments[4], url.searchParams.get("type") ?? "");
    }
    if (route === "wiki/v2/spaces" && method === "GET") {
      this.counters.spaces += 1;
      return this.ok({
        items: [{ space_id: SPACE_ID, name: "E2E \u6D4B\u8BD5\u7A7A\u95F4", description: "\u5047\u670D\u52A1\u5668", space_type: "team", visibility: "private" }],
        has_more: false
      });
    }
    if (route === "wiki/v2/spaces/node_by_token" && method === "GET") {
      this.counters.nodeByToken += 1;
      return this.nodeByToken(url.searchParams.get("token") ?? "", url.searchParams.get("obj_type") ?? void 0);
    }
    if (/^wiki\/v2\/spaces\/[^/]+\/nodes$/.test(route)) {
      if (method === "GET") {
        this.counters.nodeList += 1;
        return this.listNodes(url);
      }
      if (method === "POST") {
        this.counters.nodeCreate += 1;
        return this.createContainerNode(JSON.parse(String(options.body)));
      }
    }
    if (/^wiki\/v2\/spaces\/[^/]+\/nodes\/move_docs_to_wiki$/.test(route) && method === "POST") {
      this.counters.move += 1;
      return this.moveDocsToWiki(JSON.parse(String(options.body)));
    }
    if (route === "drive/v1/medias/upload_all" && method === "POST") {
      this.counters.mediaUpload += 1;
      return this.mediaUploadAll(options);
    }
    if (/^drive\/v1\/medias\/[^/]+\/download$/.test(route) && method === "GET") {
      this.counters.mediaDownload += 1;
      return this.mediaDownload(segments[4]);
    }
    if (/^docx\/v1\/documents\/[^/]+\/blocks\/batch_update$/.test(route) && method === "PATCH") {
      this.counters.blockBind += 1;
      return this.docBlockBatchUpdate(segments[4], JSON.parse(String(options.body)));
    }
    if (/^docx\/v1\/documents\/[^/]+\/blocks$/.test(route) && method === "GET") {
      return this.docBlockList(segments[4]);
    }
    if (/^docx\/v1\/documents\/[^/]+\/blocks\/[^/]+$/.test(route) && method === "GET") {
      return this.docBlockGet(segments[4], segments[6]);
    }
    if (route === "docs_ai/v1/documents" && method === "POST") {
      this.counters.docsCreate += 1;
      return this.docsCreate(JSON.parse(String(options.body)));
    }
    if (/^docs_ai\/v1\/async_tasks\/[^/]+$/.test(route) && method === "GET") {
      this.counters.docsTaskPoll += 1;
      return this.docsAsyncTask(segments[4]);
    }
    if (/^docs_ai\/v1\/documents\/[^/]+\/fetch$/.test(route) && method === "POST") {
      this.counters.docsFetch += 1;
      return this.docsFetch(segments[4], JSON.parse(String(options.body)));
    }
    if (/^docs_ai\/v1\/documents\/[^/]+$/.test(route) && method === "PUT") {
      this.counters.docsUpdate += 1;
      return this.docsUpdate(segments[4], JSON.parse(String(options.body)));
    }
    this.unknownRoutes.push(`${method} ${url.pathname}`);
    return this.fail(404, 1e3, `\u5047\u670D\u52A1\u5668\u672A\u5B9E\u73B0 ${method} ${url.pathname}`);
  }
  // ---- docs_ai（往返转换实测）
  /** 假转换：把 markdown 原样存下来，顺便留一份"转换前"的原文，取回时再按需做有损改写。 */
  docsCreate(body) {
    this.docsRequests.push({ label: "POST /open-apis/docs_ai/v1/documents", body: { ...body } });
    const content2 = String(body.content ?? "");
    const documentId2 = this.nextToken("doxcnP");
    const document = {
      documentId: documentId2,
      title: docTitleOf(content2),
      content: content2,
      revision: 1,
      modifyTime: this.tickDocTime(),
      url: `https://example.feishu.cn/docx/${documentId2}`,
      blocks: this.placeholderBlocks(content2),
      remoteImages: []
    };
    this.documents.set(documentId2, document);
    if (this.docsCreateAsync) {
      const taskId = this.nextToken("task");
      this.docTasks.set(taskId, { documentId: documentId2, polls: 0 });
      return this.ok({ task: { task_id: taskId, status: "processing", stage: "converting", poll_after_ms: 1 } });
    }
    return this.ok({ document: { document_id: documentId2, url: document.url, new_blocks: this.wireNewBlocks(document) } });
  }
  docsAsyncTask(taskId) {
    const task = this.docTasks.get(taskId);
    if (!task)
      return this.fail(200, 1770003, `\u672A\u77E5 task_id\uFF1A${taskId}`);
    task.polls += 1;
    if (task.polls < 2) {
      return this.ok({ task: { task_id: taskId, status: "processing", stage: "converting", poll_after_ms: 1 } });
    }
    const document = this.documents.get(task.documentId);
    if (!document)
      return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${task.documentId}`);
    return this.ok({
      task: {
        task_id: taskId,
        status: "succeeded",
        // 真实接口里 create_document 是 JSON 字符串
        result: {
          create_document: JSON.stringify({
            document: { document_id: document.documentId, url: document.url, new_blocks: this.wireNewBlocks(document) }
          })
        }
      }
    });
  }
  docsUpdate(documentId2, body) {
    this.docsRequests.push({ label: `PUT /open-apis/docs_ai/v1/documents/${documentId2}`, body: { ...body } });
    const document = this.documents.get(documentId2);
    if (!document)
      return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${documentId2}`);
    if (String(body.command ?? "") === "block_delete") {
      const targets = new Set(String(body.block_id ?? "").split(",").filter(Boolean));
      const before = document.blocks.length + document.remoteImages.length;
      document.blocks = document.blocks.filter((block) => !targets.has(block.blockId));
      document.remoteImages = document.remoteImages.filter((block) => !targets.has(block.blockId));
      if (before === document.blocks.length + document.remoteImages.length && targets.size > 0) {
        return this.fail(200, 1770004, `block_delete \u6CA1\u627E\u5230\u8981\u5220\u7684\u5757\uFF1A${String(body.block_id)}`);
      }
      this.counters.blockDelete += targets.size;
      document.revision += 1;
      document.modifyTime = this.tickDocTime();
      return this.ok({ document: { document_id: documentId2 }, revision_id: document.revision });
    }
    document.content = String(body.content ?? "");
    document.title = docTitleOf(document.content) || document.title;
    document.blocks = this.placeholderBlocks(document.content);
    document.revision += 1;
    document.modifyTime = this.tickDocTime();
    return this.ok({
      document: { document_id: documentId2, new_blocks: this.wireNewBlocks(document) },
      revision_id: document.revision
    });
  }
  /**
   * 解析 content 里的 <img path="@lcli_img_<hex>" caption="…"/> 占位：每个标记对应一个图片块，
   * 覆盖写入时块 id 会重新生成（等价于飞书重建了占位块）。
   */
  placeholderBlocks(content2) {
    const blocks = [];
    const pattern = /<img\s+path="(@lcli_img_[0-9a-f]{32})"(?:\s+caption="([^"]*)")?\s*\/>/g;
    let match = pattern.exec(content2);
    while (match) {
      blocks.push({ blockId: this.nextToken("blkImg"), marker: match[1], caption: match[2] ?? "" });
      match = pattern.exec(content2);
    }
    return blocks;
  }
  wireNewBlocks(document) {
    return document.blocks.map((block) => ({
      block_id: block.blockId,
      block_token: block.marker,
      block_type: "image"
    }));
  }
  allImageBlocks(document) {
    return [...document.blocks, ...document.remoteImages];
  }
  /** 图片在取回 Markdown 里的地址形态：默认带素材 token，docImagePlainUrl 时不带（逼出顺序兜底）。 */
  imageUrl(fileToken) {
    if (this.docImagePlainUrl)
      return "https://internal.example/space/api/box/stream/download/v2/cover/?size=1024";
    return `https://open.feishu.cn/open-apis/drive/v1/medias/${fileToken}/download`;
  }
  mediaUploadAll(options) {
    const contentType = headerOf(options, "content-type");
    const rawBody = typeof options.body === "string" ? Buffer.from(options.body, "utf8") : Buffer.from(options.body);
    const { fields, file } = parseMultipart(rawBody, contentType);
    if (fields.parent_type !== "docx_image")
      return this.fail(200, 1061008, `\u7D20\u6750 parent_type \u5FC5\u987B\u662F docx_image\uFF0C\u6536\u5230 ${fields.parent_type ?? ""}`);
    let routeToken = "";
    try {
      routeToken = String(JSON.parse(fields.extra ?? "{}").drive_route_token ?? "");
    } catch {
      return this.fail(200, 1061009, `\u7D20\u6750 extra \u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${fields.extra ?? ""}`);
    }
    const document = this.documents.get(routeToken);
    if (!document)
      return this.fail(200, 1770001, `\u7D20\u6750 extra.drive_route_token \u4E0D\u662F\u5DF2\u77E5\u6587\u6863\uFF1A${routeToken}`);
    const block = this.allImageBlocks(document).find((item3) => item3.blockId === fields.parent_node);
    if (!block)
      return this.fail(200, 1770002, `\u7D20\u6750 parent_node \u4E0D\u662F\u8BE5\u6587\u6863\u7684\u56FE\u7247\u5757\uFF1A${fields.parent_node ?? ""}`);
    if (!file)
      return this.fail(200, 1061010, "\u7D20\u6750\u4E0A\u4F20\u7F3A\u5C11 file \u5206\u6BB5");
    const fileToken = this.nextToken("imgToken");
    this.media.set(fileToken, { bytes: file, fileName: fields.file_name ?? "" });
    this.mediaUploads.push({
      documentId: routeToken,
      blockId: fields.parent_node ?? "",
      fileName: fields.file_name ?? "",
      parentType: fields.parent_type,
      size: Number(fields.size),
      actualSize: file.length,
      fileToken
    });
    return this.ok({ file_token: fileToken });
  }
  mediaDownload(fileToken) {
    if (this.rejectMediaDownload)
      return this.fail(403, 1061002, "\u5047\u670D\u52A1\u5668\u6A21\u62DF\u7D20\u6750\u4E0B\u8F7D\u88AB\u62D2");
    const entry = this.media.get(fileToken);
    if (!entry)
      return this.fail(404, 1061002, `\u672A\u77E5\u7D20\u6750 token\uFF1A${fileToken}`);
    const lower = entry.fileName.toLowerCase();
    const contentType = lower.endsWith(".jpg") || lower.endsWith(".jpeg") ? "image/jpeg" : lower.endsWith(".svg") ? "image/svg+xml" : "image/png";
    return { status: 200, headers: { "content-type": contentType }, text: "", arrayBuffer: toArrayBuffer(entry.bytes) };
  }
  docBlockBatchUpdate(documentId2, body) {
    const document = this.documents.get(documentId2);
    if (!document)
      return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${documentId2}`);
    for (const request of body?.requests ?? []) {
      const blockId = String(request.block_id ?? "");
      const fileToken = String(request.replace_image?.token ?? "");
      const block = this.allImageBlocks(document).find((item3) => item3.blockId === blockId);
      if (!block)
        return this.fail(200, 1770005, `\u672A\u77E5 block_id\uFF1A${blockId}`);
      if (!this.media.has(fileToken))
        return this.fail(200, 1061002, `replace_image.token \u4E0D\u662F\u5DF2\u77E5\u7D20\u6750\uFF1A${fileToken}`);
      block.fileToken = fileToken;
      this.bindRequests.push({ documentId: documentId2, blockId, fileToken });
    }
    document.revision += 1;
    return this.ok({ document_revision_id: document.revision });
  }
  docBlockGet(documentId2, blockId) {
    const document = this.documents.get(documentId2);
    if (!document)
      return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${documentId2}`);
    const block = this.allImageBlocks(document).find((item3) => item3.blockId === blockId);
    if (!block)
      return this.fail(200, 1770005, `\u672A\u77E5 block_id\uFF1A${blockId}`);
    return this.ok({ block: this.wireBlock(block) });
  }
  docBlockList(documentId2) {
    const document = this.documents.get(documentId2);
    if (!document)
      return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${documentId2}`);
    return this.ok({ items: this.allImageBlocks(document).map((block) => this.wireBlock(block)), has_more: false });
  }
  wireBlock(block) {
    const wire = {
      block_id: block.blockId,
      block_type: 27,
      image: block.fileToken ? { token: block.fileToken } : {}
    };
    return wire;
  }
  docsFetch(documentId2, body) {
    this.docsRequests.push({ label: `POST /open-apis/docs_ai/v1/documents/${documentId2}/fetch`, body: { ...body } });
    const document = this.documents.get(documentId2);
    if (!document)
      return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${documentId2}`);
    this.docsFetches += 1;
    return this.ok({ document: { document_id: documentId2, content: this.convertToMarkdown(document) } });
  }
  /** 正文里的占位标记按块状态取回：绑定过的是图片，没绑定的是空占位（取回时什么都没有）。 */
  resolveImagePlaceholders(document, content2) {
    let out = content2;
    for (const block of document.blocks) {
      const tag = new RegExp(`<img\\s+path="${block.marker}"(?:\\s+caption="[^"]*")?\\s*\\/>\\n?`);
      const replacement = block.fileToken ? `![${block.caption}](${this.imageUrl(block.fileToken)})
` : "";
      out = out.replace(tag, replacement);
    }
    return out;
  }
  /** 按官方转换的常见损失改写几行，用来验证报告里的 ❌ 判定不是恒真。 */
  convertToMarkdown(document) {
    if (this.docsNormalize) {
      const title = docTitleOf(document.content);
      const normalized = document.content.split("\n").map((line) => line.replace(/\t/g, "  ")).join("\n");
      const withoutTag = normalized.includes("</title>") ? normalized.slice(normalized.indexOf("</title>") + "</title>".length).replace(/^\n/, "") : normalized;
      const unescapeMath = (body2) => body2.replace(/\\([#$*_~\[\]&:<>+=`-])/g, "$1");
      const decode = (body2) => unescapeMath(body2.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"));
      const equations = withoutTag.replace(/<p align="center"><latex>([\s\S]*?)<\/latex><\/p>/g, (_raw, body2) => `$$${decode(body2)}$$`).replace(/<latex>([\s\S]*?)<\/latex>/g, (_raw, body2) => `$ ${unescapeMath(body2)} $`);
      const body = this.resolveImagePlaceholders(document, equations);
      const remote = document.remoteImages.filter((block) => block.fileToken).map((block) => `![${block.caption}](${this.imageUrl(block.fileToken)})`).join("\n");
      return this.applyDrift(`${title ? `# ${title}
` : ""}${body}${remote ? `${remote}
` : ""}`);
    }
    let lines = document.content.split("\n");
    if (this.docsFidelityLoss) {
      lines = lines.filter((line) => line !== "roundtrip_probe: true" && line !== "> [!note] \u63D0\u793A").map((line) => line.replace("- [ ] \u5F85\u529E\uFF1A\u786E\u8BA4\u8FD9\u4E00\u884C\u662F\u5426\u539F\u6837\u56DE\u6765", "- \u5F85\u529E\uFF1A\u786E\u8BA4\u8FD9\u4E00\u884C\u662F\u5426\u539F\u6837\u56DE\u6765")).map((line) => line.includes("![[Pasted image") ? "![\u56FE\u7247](https://example.feishu.cn/img/pasted)" : line);
    }
    return this.applyDrift(lines.join("\n"));
  }
  applyDrift(content2) {
    if (!this.docsDriftOnSecondFetch || this.docsFetches < 2)
      return content2;
    return `${content2}

<!-- \u670D\u52A1\u7AEF\u7B2C\u4E8C\u6B21\u53D6\u56DE\u6F02\u79FB -->`;
  }
  // ---- 各端点
  uploadAll(options) {
    const contentType = headerOf(options, "content-type");
    const rawBody = typeof options.body === "string" ? Buffer.from(options.body, "utf8") : Buffer.from(options.body);
    const { fields, file } = parseMultipart(rawBody, contentType);
    if (!file)
      return this.fail(200, 1061001, "upload_all \u7F3A\u5C11 file \u5206\u6BB5");
    const fileName = fields.file_name ?? "";
    const parentType = fields.parent_type ?? "";
    const parentNode = fields.parent_node ?? "";
    const sizeField = Number(fields.size);
    const parentRel = parentNode && this.nodes.has(parentNode) ? this.relPathOfNode(parentNode) : void 0;
    const attempt = {
      relPath: parentRel === void 0 ? void 0 : parentRel ? `${parentRel}/${fileName}` : fileName,
      fileName,
      sizeField,
      actualSize: file.length,
      parentType,
      parentNode,
      fileToken: fields.file_token,
      rejected: this.rejectWikiUploads && parentType === "wiki"
    };
    this.uploads.push(attempt);
    if (attempt.rejected)
      return this.fail(200, 1061006, "parent_type=wiki \u76F4\u4F20\u4E0D\u88AB\u652F\u6301\uFF08\u5047\u670D\u52A1\u5668\u6A21\u62DF\uFF09");
    if (fields.file_token) {
      const entry2 = this.files.get(fields.file_token);
      if (!entry2)
        return this.fail(200, 1061004, `\u672A\u77E5 file_token\uFF1A${fields.file_token}`);
      entry2.bytes = file;
      entry2.version += 1;
      entry2.modifiedTime = this.tick();
      if (fileName) {
        entry2.title = fileName;
        const node = entry2.nodeToken ? this.nodes.get(entry2.nodeToken) : void 0;
        if (node)
          node.title = fileName;
      }
      return this.ok({ file_token: entry2.token });
    }
    const objToken = this.nextToken("fldcn");
    const nodeToken = this.nextToken("wikcn");
    const entry = { token: objToken, title: fileName, bytes: file, version: 1, modifiedTime: this.tick() };
    this.files.set(objToken, entry);
    if (parentType === "wiki") {
      if (!parentNode)
        return this.fail(200, 1061002, "parent_type=wiki \u65F6\u5FC5\u987B\u5E26 parent_node");
      if (!this.nodes.has(parentNode))
        return this.fail(200, 1061003, `\u672A\u77E5 parent_node\uFF1A${parentNode}`);
      entry.nodeToken = nodeToken;
      this.createNode({ nodeToken, objToken, objType: "file", parentNodeToken: parentNode, title: fileName, nodeType: "origin" });
    }
    return this.ok({ file_token: objToken });
  }
  /** 删除云空间文件/文档：对应的 wiki 节点一并消失（与真实行为一致），删除进回收站可恢复。 */
  deleteDriveObject(token, type) {
    this.deleteRequests.push({ token, type });
    if (this.rejectDeletes)
      return this.fail(200, 1061004, "\u5047\u670D\u52A1\u5668\u6A21\u62DF\u5220\u9664\u5931\u8D25\uFF08\u6743\u9650\u4E0D\u8DB3\uFF09");
    if (type === "docx") {
      const document = this.documents.get(token);
      if (!document)
        return this.fail(200, 1770001, `\u672A\u77E5 document_id\uFF1A${token}`);
      if (document.nodeToken)
        this.nodes.delete(document.nodeToken);
      this.documents.delete(token);
      return this.ok({});
    }
    if (type !== "file")
      return this.fail(200, 1061007, `delete \u7684 type \u53EA\u80FD\u662F file|docx\uFF0C\u6536\u5230 ${type}`);
    const entry = this.files.get(token);
    if (!entry)
      return this.fail(200, 1061002, `\u672A\u77E5 file_token\uFF1A${token}`);
    if (entry.nodeToken)
      this.nodes.delete(entry.nodeToken);
    this.files.delete(token);
    return this.ok({});
  }
  previewDownload(token) {
    const mediaEntry = this.media.get(token);
    if (mediaEntry) {
      if (this.rejectMediaPreview)
        return this.fail(403, 1061002, "\u5047\u670D\u52A1\u5668\u6A21\u62DF\u7D20\u6750\u9884\u89C8\u88AB\u62D2");
      const lower = mediaEntry.fileName.toLowerCase();
      const contentType = lower.endsWith(".jpg") || lower.endsWith(".jpeg") ? "image/jpeg" : lower.endsWith(".svg") ? "image/svg+xml" : "image/png";
      return { status: 200, headers: { "content-type": contentType }, text: "", arrayBuffer: toArrayBuffer(mediaEntry.bytes) };
    }
    const entry = this.files.get(token);
    if (!entry)
      return this.fail(404, 1061002, `\u672A\u77E5 file_token\uFF1A${token}`);
    if (this.emptyDownloadTokens.has(token)) {
      return { status: 200, headers: { "content-type": "application/octet-stream" }, text: "", arrayBuffer: new ArrayBuffer(0) };
    }
    return { status: 200, headers: { "content-type": "text/markdown" }, text: "", arrayBuffer: toArrayBuffer(entry.bytes) };
  }
  batchQuery(body) {
    this.metaRequests.push({
      withUrl: body?.with_url,
      docTypes: [...new Set((body?.request_docs ?? []).map((doc) => String(doc.doc_type)))]
    });
    if (this.rejectMetaQuery)
      return this.fail(200, 1061045, "\u5047\u670D\u52A1\u5668\u6A21\u62DF\u5143\u6570\u636E\u63A5\u53E3\u5931\u8D25");
    const metas = [];
    for (const doc of body?.request_docs ?? []) {
      if (doc.doc_type === "docx") {
        const document = doc.doc_token ? this.documents.get(doc.doc_token) : void 0;
        if (!document)
          continue;
        metas.push({
          doc_token: document.documentId,
          doc_type: "docx",
          title: document.title,
          url: document.url,
          latest_modify_time: document.modifyTime
        });
        continue;
      }
      const entry = doc.doc_token ? this.files.get(doc.doc_token) : void 0;
      if (!entry)
        continue;
      metas.push({
        doc_token: entry.token,
        doc_type: doc.doc_type ?? "file",
        title: entry.title,
        url: `https://example.feishu.cn/file/${entry.token}`,
        latest_modify_time: String(entry.modifiedTime)
      });
    }
    return this.ok({ metas, failed_list: [] });
  }
  nodeByToken(token, objType) {
    const all = [...this.nodes.values()];
    const node = all.find((item3) => (!objType || item3.objType === objType) && (item3.objToken === token || item3.nodeToken === token)) ?? all.find((item3) => item3.objToken === token || item3.nodeToken === token);
    if (!node)
      return this.fail(200, 131006, `\u672A\u77E5\u8282\u70B9 token\uFF1A${token}`);
    return this.ok({ node: this.wireNode(node) });
  }
  listNodes(url) {
    const parentParam = url.searchParams.get("parent_node_token") ?? "";
    const parent = parentParam || void 0;
    const pageSize = Number(url.searchParams.get("page_size") ?? 50) || 50;
    const offset = Number(url.searchParams.get("page_token") ?? 0) || 0;
    const all = [...this.nodes.values()].filter((node) => node.parentNodeToken === parent);
    const slice = all.slice(offset, offset + pageSize);
    const consumed = offset + slice.length;
    return this.ok({
      items: slice.map((node) => this.wireNode(node)),
      has_more: consumed < all.length,
      page_token: consumed < all.length ? String(consumed) : void 0
    });
  }
  createContainerNode(body) {
    if (body?.obj_type !== "docx")
      return this.fail(200, 131001, `\u5EFA\u5BB9\u5668\u8282\u70B9\u53EA\u652F\u6301 docx\uFF0C\u6536\u5230 ${String(body?.obj_type)}`);
    const parent = body.parent_node_token || void 0;
    if (parent && !this.nodes.has(parent))
      return this.fail(200, 131002, `\u672A\u77E5 parent_node_token\uFF1A${parent}`);
    const node = this.createNode({
      nodeToken: this.nextToken("wikcn"),
      objToken: this.nextToken("doxcn"),
      objType: "docx",
      parentNodeToken: parent,
      title: body.title ?? "",
      nodeType: body.node_type ?? "origin"
    });
    const document = {
      documentId: node.objToken,
      title: node.title,
      content: `<title>${node.title}</title>`,
      revision: 1,
      modifyTime: this.tickDocTime(),
      url: `https://example.feishu.cn/docx/${node.objToken}`,
      blocks: [],
      remoteImages: []
    };
    this.documents.set(node.objToken, document);
    document.nodeToken = node.nodeToken;
    this.nodeCreations.push({
      title: body.title ?? "",
      hasParentField: Boolean(body.parent_node_token),
      parentNodeToken: parent,
      nodeToken: node.nodeToken
    });
    return this.ok({ node: this.wireNode(node) });
  }
  moveDocsToWiki(body) {
    this.moveRequests.push({
      parentWikiToken: body.parent_wiki_token,
      objToken: body.obj_token,
      objType: body.obj_type,
      apply: body.apply
    });
    const parent = body.parent_wiki_token || void 0;
    if (parent && !this.nodes.has(parent))
      return this.fail(200, 131003, `\u672A\u77E5 parent_wiki_token\uFF1A${parent}`);
    const document = body.obj_token ? this.documents.get(body.obj_token) : void 0;
    if (document) {
      if (document.nodeToken)
        return this.ok({ wiki_token: document.nodeToken });
      const nodeToken2 = this.nextToken("wikcn");
      document.nodeToken = nodeToken2;
      this.createNode({
        nodeToken: nodeToken2,
        objToken: document.documentId,
        objType: "docx",
        parentNodeToken: parent,
        title: document.title,
        nodeType: "origin"
      });
      return this.ok({ wiki_token: nodeToken2 });
    }
    const entry = body.obj_token ? this.files.get(body.obj_token) : void 0;
    if (!entry)
      return this.fail(200, 1061005, `\u672A\u77E5 obj_token\uFF1A${String(body.obj_token)}`);
    if (entry.nodeToken)
      return this.ok({ wiki_token: entry.nodeToken });
    const nodeToken = this.nextToken("wikcn");
    entry.nodeToken = nodeToken;
    this.createNode({
      nodeToken,
      objToken: entry.token,
      objType: body.obj_type === "docx" ? "docx" : "file",
      parentNodeToken: parent,
      title: entry.title,
      nodeType: "origin"
    });
    return this.ok({ wiki_token: nodeToken });
  }
};
var FakeVault = class {
  constructor(root, name = import_node_path.default.basename(root)) {
    this.root = root;
    this.name = name;
    this.cache = /* @__PURE__ */ new Map();
    /** 被移进 .trash 的相对路径（断言用） */
    this.trashed = [];
    this.adapter = {
      exists: async (relPath) => import_node_fs.default.existsSync(import_node_path.default.join(this.root, relPath)),
      read: async (relPath) => import_node_fs.default.readFileSync(import_node_path.default.join(this.root, relPath), "utf8"),
      write: async (relPath, data) => {
        import_node_fs.default.mkdirSync(import_node_path.default.dirname(import_node_path.default.join(this.root, relPath)), { recursive: true });
        import_node_fs.default.writeFileSync(import_node_path.default.join(this.root, relPath), data, "utf8");
      },
      writeBinary: async (relPath, data) => {
        import_node_fs.default.mkdirSync(import_node_path.default.dirname(import_node_path.default.join(this.root, relPath)), { recursive: true });
        import_node_fs.default.writeFileSync(import_node_path.default.join(this.root, relPath), Buffer.from(data));
      },
      mkdir: async (relPath) => {
        import_node_fs.default.mkdirSync(import_node_path.default.join(this.root, relPath));
      }
    };
  }
  /** 与真实 Obsidian 的 Vault.getName() 对齐，用于断言默认根页面标题。 */
  getName() {
    return this.name;
  }
  abs(relPath) {
    return import_node_path.default.join(this.root, relPath);
  }
  refresh(absPath) {
    const rel = import_node_path.default.relative(this.root, absPath).split(import_node_path.default.sep).join("/");
    let file = this.cache.get(rel);
    if (!file) {
      file = new TFile();
      file.path = rel;
      file.name = import_node_path.default.basename(rel);
      file.basename = file.name.replace(/\.md$/, "");
      file.extension = "md";
      file.vault = this;
      this.cache.set(rel, file);
    }
    const stat = import_node_fs.default.statSync(absPath);
    file.stat = { size: stat.size, mtime: Math.floor(stat.mtimeMs), ctime: Math.floor(stat.birthtimeMs) };
    return file;
  }
  walk(dir, out) {
    for (const entry of import_node_fs.default.readdirSync(dir, { withFileTypes: true })) {
      const abs = import_node_path.default.join(dir, entry.name);
      if (entry.isDirectory()) {
        this.walk(abs, out);
        continue;
      }
      if (entry.isFile() && entry.name.toLowerCase().endsWith(".md"))
        out.push(this.refresh(abs));
    }
  }
  getMarkdownFiles() {
    const out = [];
    this.walk(this.root, out);
    return out;
  }
  getAbstractFileByPath(relPath) {
    const abs = this.abs(relPath);
    if (!import_node_fs.default.existsSync(abs))
      return null;
    const stat = import_node_fs.default.statSync(abs);
    if (stat.isFile())
      return this.refresh(abs);
    if (stat.isDirectory())
      return { path: relPath, name: import_node_path.default.basename(relPath) };
    return null;
  }
  async readBinary(file) {
    return toArrayBuffer(import_node_fs.default.readFileSync(this.abs(file.path)));
  }
  async read(file) {
    return import_node_fs.default.readFileSync(this.abs(file.path), "utf8");
  }
  async modify(file, data) {
    import_node_fs.default.writeFileSync(this.abs(file.path), data, "utf8");
    this.refresh(this.abs(file.path));
  }
  async create(relPath, data) {
    import_node_fs.default.mkdirSync(import_node_path.default.dirname(this.abs(relPath)), { recursive: true });
    import_node_fs.default.writeFileSync(this.abs(relPath), data, "utf8");
    return this.refresh(this.abs(relPath));
  }
  /** 模拟 Obsidian 的 vault.trash(file, false)：文件移进 .trash/ 下（不永久删除）。 */
  async trash(file, _system) {
    const target = import_node_path.default.join(this.root, ".trash", file.path);
    import_node_fs.default.mkdirSync(import_node_path.default.dirname(target), { recursive: true });
    import_node_fs.default.renameSync(this.abs(file.path), target);
    this.trashed.push(file.path);
    this.cache.delete(file.path);
  }
  async cachedRead(file) {
    return import_node_fs.default.readFileSync(this.abs(file.path), "utf8");
  }
  async modifyBinary(file, data) {
    import_node_fs.default.writeFileSync(this.abs(file.path), Buffer.from(data));
    this.refresh(this.abs(file.path));
  }
  async createBinary(relPath, data) {
    import_node_fs.default.mkdirSync(import_node_path.default.dirname(this.abs(relPath)), { recursive: true });
    import_node_fs.default.writeFileSync(this.abs(relPath), Buffer.from(data));
    return this.refresh(this.abs(relPath));
  }
  async createFolder(relPath) {
    import_node_fs.default.mkdirSync(this.abs(relPath), { recursive: true });
    return { path: relPath, name: import_node_path.default.basename(relPath) };
  }
};
function makeStubLogger(logs) {
  return {
    info: (message) => void logs.infos.push(message),
    warn: (message) => void logs.warns.push(message),
    error: (message) => void logs.errors.push(message),
    debug: (message) => void logs.debugs.push(message),
    flush: async () => void 0
  };
}
function createHarness(fake2, options = {}) {
  const vaultRoot = options.vaultRoot ?? VAULT_ROOT;
  const vault = new FakeVault(vaultRoot, options.vaultName ?? import_node_path.default.basename(vaultRoot));
  const app = {
    vault,
    workspace: { getLeavesOfType: () => [] }
  };
  const settings = {
    ...DEFAULT_SETTINGS,
    spaceId: SPACE_ID,
    rootNodeToken: ROOT_NODE,
    folderMode: "nodes",
    debugLog: false,
    state: emptyState(),
    ...options.settings
  };
  const logs = { infos: [], warns: [], errors: [], debugs: [] };
  const logger = makeStubLogger(logs);
  const harness = {
    fake: fake2,
    vault,
    engine: new SyncEngine({
      app,
      getSettings: () => settings,
      saveSettings: async () => {
        harness.saveCount += 1;
        JSON.stringify(settings.state);
      },
      auth: { getToken: async () => "fake-token" },
      logger
    }),
    settings,
    logs,
    saveCount: 0
  };
  return harness;
}
async function runRound(h, label, options, allowFallback = false) {
  const before = { ...h.fake.counters };
  const uploadFrom = h.fake.uploads.length;
  const result = await h.engine.run({ confirm: async () => "all", ...options });
  const after = h.fake.counters;
  const delta = Object.fromEntries(Object.keys(after).map((key) => [key, after[key] - before[key]]));
  const uploads = h.fake.uploads.slice(uploadFrom);
  assertUploads(uploads, label, allowFallback);
  console.log(`
=== ${label} ===`);
  console.log(`  plan.counts : ${formatCounts(result.plan.counts)}`);
  console.log(`  report      : ${formatCounts(tally(result.report.map((entry) => `${entry.action}${entry.ok ? "" : "(\u5931\u8D25)"}`)))}`);
  console.log(`  \u8BF7\u6C42\u589E\u91CF    : ${formatCounts(delta)}`);
  console.log(`  \u4E0A\u4F20\u6B21\u6570    : ${uploads.length}`);
  const failed = result.report.filter((entry) => !entry.ok);
  if (failed.length > 0)
    console.log(`  \u5931\u8D25\u6761\u76EE    : ${failed.map((entry) => `${entry.relPath}\uFF08${entry.message ?? ""}\uFF09`).join("; ")}`);
  return { plan: result.plan, report: result.report, executed: result.executed, delta, uploads };
}
function assertUploads(uploads, roundLabel, allowFallback = false) {
  for (const upload of uploads) {
    if (!upload.rejected) {
      if (allowFallback) {
        ok(
          upload.parentType === "wiki" || upload.parentType === "explorer",
          `${roundLabel} \u4E0A\u4F20 ${upload.fileName} \u7684 parent_type \u975E\u6CD5\uFF1A${upload.parentType}`
        );
      } else {
        eq(upload.parentType, "wiki", `${roundLabel} \u4E0A\u4F20 ${upload.fileName} \u7684 parent_type`);
      }
    }
    eq(upload.sizeField, upload.actualSize, `${roundLabel} \u4E0A\u4F20 ${upload.fileName} \u7684 size \u5B57\u6BB5\u4E0E\u5B9E\u9645\u5B57\u8282\u6570`);
    ok(upload.fileName.endsWith(".md"), `${roundLabel} \u4E0A\u4F20\u7684 file_name \u4E0D\u662F .md\uFF1A${upload.fileName}`);
    ok(upload.actualSize > 0, `${roundLabel} \u4E0A\u4F20\u4E86 0 \u5B57\u8282\u6587\u4EF6\uFF1A${upload.fileName}`);
  }
}
function childItems(plan, action) {
  return plan.items.filter((entry) => entry.action === action).map((entry) => entry.relPath).sort();
}
function sorted(values) {
  return [...values].sort();
}
function listConflictCopies(root = VAULT_ROOT) {
  const dir = import_node_path.default.join(root, CONFLICT_DIR_REL);
  if (!import_node_fs.default.existsSync(dir))
    return [];
  const out = [];
  const walk = (current) => {
    for (const entry of import_node_fs.default.readdirSync(current, { withFileTypes: true })) {
      const abs = import_node_path.default.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (entry.isFile() && entry.name.endsWith(".md"))
        out.push(import_node_path.default.relative(dir, abs).split(import_node_path.default.sep).join("/"));
    }
  };
  walk(dir);
  return sorted(out);
}
function readVaultFile(relPath, root = VAULT_ROOT) {
  return import_node_fs.default.readFileSync(import_node_path.default.join(root, relPath), "utf8");
}
function writeVaultFile(relPath, text, root = VAULT_ROOT) {
  import_node_fs.default.writeFileSync(import_node_path.default.join(root, relPath), text, "utf8");
}
function vaultFileSize(relPath, root = VAULT_ROOT) {
  return import_node_fs.default.statSync(import_node_path.default.join(root, relPath)).size;
}
function assertUploadsHaveWikiParent(uploads, label) {
  for (const upload of uploads) {
    if (upload.rejected)
      continue;
    eq(upload.parentType, "wiki", `${label} \u4E0A\u4F20 ${upload.fileName} \u7684 parent_type`);
    ok(upload.parentNode.length > 0, `${label} \u4E0A\u4F20 ${upload.fileName} \u7684 parent_node \u4E3A\u7A7A`);
  }
}
function countContainersWithChildren(fake2) {
  return [...fake2.nodes.values()].filter((node) => node.objType !== "file" && fake2.childrenOf(node.nodeToken).length > 0).length;
}
function writeVaultBinary(root, relPath, bytes) {
  const abs = import_node_path.default.join(root, relPath);
  import_node_fs.default.mkdirSync(import_node_path.default.dirname(abs), { recursive: true });
  import_node_fs.default.writeFileSync(abs, bytes);
}
var PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
  "base64"
);
function writeDocVault(root, files) {
  import_node_fs.default.rmSync(root, { recursive: true, force: true });
  for (const [relPath, text] of Object.entries(files)) {
    const abs = import_node_path.default.join(root, relPath);
    import_node_fs.default.mkdirSync(import_node_path.default.dirname(abs), { recursive: true });
    import_node_fs.default.writeFileSync(abs, text, "utf8");
  }
}
function createDocHarness(fake2, vaultRoot, settings = {}) {
  fake2.docsCreateAsync = true;
  fake2.docsFidelityLoss = false;
  fake2.docsNormalize = true;
  docFakes.push({ label: import_node_path.default.basename(vaultRoot), fake: fake2 });
  const vault = new FakeVault(vaultRoot, import_node_path.default.basename(vaultRoot));
  const app = {
    vault,
    workspace: { getLeavesOfType: () => [] },
    // 只实现文档模式图片规则用到的链接解析：按 vault 内相对路径找文件
    metadataCache: {
      getFirstLinkpathDest: (linkpath) => {
        const candidate = vault.getAbstractFileByPath(linkpath);
        return candidate instanceof TFile ? candidate : null;
      }
    }
  };
  const resolved = {
    ...DEFAULT_SETTINGS,
    spaceId: SPACE_ID,
    rootNodeToken: "",
    rootPageTitle: "",
    syncMode: "doc",
    folderMode: "nodes",
    state: emptyState(),
    ...settings
  };
  const logs = { infos: [], warns: [], errors: [], debugs: [] };
  const harness = {
    fake: fake2,
    vault,
    engine: new DocSyncEngine({
      app,
      getSettings: () => resolved,
      saveSettings: async () => {
        harness.saveCount += 1;
        JSON.stringify(resolved.state);
      },
      auth: { getToken: async () => "fake-token" },
      logger: makeStubLogger(logs)
    }),
    settings: resolved,
    logs,
    saveCount: 0
  };
  return harness;
}
async function runDocRound(h, label, mode = "both", allowErrors = false) {
  const before = { ...h.fake.counters };
  const errorsBefore = h.logs.errors.length;
  const result = await h.engine.run({ mode, confirm: async () => "all" });
  const after = h.fake.counters;
  const delta = Object.fromEntries(
    Object.keys(after).map((key) => [key, after[key] - before[key]])
  );
  console.log(`
=== ${label} ===`);
  console.log(`  plan.counts : ${formatCounts(result.plan.counts)}`);
  console.log(`  report      : ${formatCounts(tally(result.report.map((entry) => `${entry.action}${entry.ok ? "" : "(\u5931\u8D25)"}`)))}`);
  console.log(
    `  docs \u8BF7\u6C42   : create=${delta.docsCreate} update=${delta.docsUpdate} fetch=${delta.docsFetch} meta=${delta.meta} task=${delta.docsTaskPoll} nodeCreate=${delta.nodeCreate} move=${delta.move} uploadAll=${delta.uploadAll}`
  );
  const failed = result.report.filter((entry) => !entry.ok);
  if (failed.length > 0)
    console.log(`  \u5931\u8D25\u6761\u76EE    : ${failed.map((entry) => `${entry.relPath}\uFF08${entry.message ?? ""}\uFF09`).join("; ")}`);
  if (!allowErrors) {
    eq(h.logs.errors.length, errorsBefore, `${label} \u7684\u65E5\u5FD7\u91CC\u6709\u65B0\u7684 error\uFF1A${h.logs.errors.slice(errorsBefore).join(" / ")}`);
  }
  return { result, delta };
}
function nonSkipCount(plan) {
  return plan.items.filter((entry) => entry.action !== "skip").length;
}
function docxNodes(fake2) {
  return [...fake2.nodes.values()].filter((node) => node.objType === "docx").map((node) => ({ nodeToken: node.nodeToken, title: node.title, parentNodeToken: node.parentNodeToken, objToken: node.objToken }));
}
function docxNodesOf(fake2, title) {
  return docxNodes(fake2).filter((node) => node.title === title);
}
function createDocRequests(fake2) {
  return fake2.docsRequests.filter((item3) => item3.label === "POST /open-apis/docs_ai/v1/documents");
}
function updateDocRequests(fake2) {
  return fake2.docsRequests.filter((item3) => item3.label.startsWith("PUT "));
}
async function sha256OfText(text) {
  return sha256Hex(new TextEncoder().encode(text).buffer);
}
var scenarioResults = [];
var uncaught = [];
var newModeFakes = [];
var docFakes = [];
var deleteFakes = [];
async function scenario(name, body) {
  try {
    const detail = await body();
    scenarioResults.push({ name, ok: true, detail });
    console.log(`\u2713 ${name} \u2014\u2014 ${detail}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    scenarioResults.push({ name, ok: false, detail: message });
    console.log(`\u2717 ${name} \u2014\u2014 ${message}`);
  }
}
function dirOf(relPath) {
  return relPath.includes("/") ? relPath.slice(0, relPath.lastIndexOf("/")) : "";
}
function prepareVault(root) {
  import_node_fs.default.rmSync(root, { recursive: true, force: true });
  import_node_fs.default.mkdirSync(root, { recursive: true });
  const fixtures = {
    [PUSH_TARGET]: "# \u4E0A\u4F20\u6837\u4F8B\n\n\u6B63\u6587\u4E0E\u4E2D\u6587\u3002\n",
    [PULL_TARGET]: "# \u4E0B\u8F7D\u6837\u4F8B\n\n- \u5217\u8868\n",
    [CONFLICT_TARGET]: "# \u51B2\u7A81\u6837\u4F8B\n\n\u539F\u59CB\u5185\u5BB9\u3002\n",
    [EMPTY_DOWNLOAD_TARGET]: "# \u914D\u7F6E\n\n\u4E0D\u80FD\u88AB\u7A7A\u54CD\u5E94\u8986\u76D6\u3002\n",
    "\u65E5\u8BB0/\u672C\u5730\u5220\u9664\u6837\u4F8B.md": "\u65E5\u8BB0\u5408\u6210\u6837\u4F8B\u3002\n",
    "\u8D44\u6599/\u914D\u7F6E/\u8FDC\u7AEF\u5220\u9664\u6837\u4F8B.md": "\u5220\u9664\u6D4B\u8BD5\u5408\u6210\u6837\u4F8B\u3002\n",
    "\u6839\u76EE\u5F55\u6837\u4F8B.md": "\u6839\u76EE\u5F55\u5408\u6210\u6837\u4F8B\u3002\n",
    "Others/\u6837\u4F8B.md": "\u5176\u4ED6\u7B14\u8BB0\u5408\u6210\u6837\u4F8B\u3002\n",
    "\u9996\u9875.md": "---\ntags: [test]\n---\n\n\u6B63\u6587 $x + y$\u3002\n",
    "\u7A7A\u7B14\u8BB0.md": "",
    "\u4EE3\u7801/\u56F4\u680F.md": "```js\nconst x = 1;\n\nconsole.log(x);\n```\n"
  };
  writeDocVault(root, fixtures);
  const copied = Object.keys(fixtures);
  const emptyFiles = sorted(copied.filter((relPath) => vaultFileSize(relPath, root) === 0));
  const nonEmptyFiles = sorted(copied.filter((relPath) => vaultFileSize(relPath, root) > 0));
  const directDirs = sorted(new Set(nonEmptyFiles.map(dirOf).filter(Boolean)));
  const requiredDirs = sorted(
    new Set(
      nonEmptyFiles.flatMap((relPath) => {
        const parts = dirOf(relPath).split("/").filter(Boolean);
        return parts.map((_, index) => parts.slice(0, index + 1).join("/"));
      })
    )
  );
  return { copied, emptyFiles, nonEmptyFiles, directDirs, requiredDirs };
}
async function main() {
  import_node_fs.default.rmSync(TMP_ROOT, { recursive: true, force: true });
  import_node_fs.default.mkdirSync(TMP_ROOT, { recursive: true });
  const { copied, emptyFiles, nonEmptyFiles, directDirs, requiredDirs } = prepareVault(VAULT_ROOT);
  console.log("vault \u6570\u636E    : \u56FA\u5B9A\u5408\u6210\u6837\u4F8B\uFF08\u4E0D\u8BFB\u53D6\u4E2A\u4EBA\u7B14\u8BB0\uFF09");
  console.log(`vault \u526F\u672C    : ${VAULT_ROOT}`);
  console.log(`\u7B14\u8BB0\u603B\u6570      : ${copied.length}\uFF08\u975E\u7A7A ${nonEmptyFiles.length}\uFF0C0 \u5B57\u8282 ${emptyFiles.length}\uFF09`);
  console.log(`\u76F4\u5C5E\u542B\u7B14\u8BB0\u76EE\u5F55: ${directDirs.length}\uFF1B\u9700\u8981\u5EFA\u7684\u5BB9\u5668\u8282\u70B9\u76EE\u5F55: ${requiredDirs.length}\uFF08\u542B\u4E2D\u95F4\u5C42\uFF09`);
  const fake2 = new FakeFeishu();
  __setRequestUrlHandler(fake2.handler);
  const h = createHarness(fake2);
  await scenario("0 \u8F6C\u6362\u89C4\u5219\uFF1A\u5757\u7EA7\u516C\u5F0F\u72EC\u5360\u6BB5\u843D + \u6570\u5B66\u73AF\u5883 # \u8F6C\u4E49", async () => {
    const rules = defaultRulesFile();
    const ctx = { relPath: "note.md", documentTitle: "note", localContent: "" };
    rules.toFeishu.find((entry) => entry.id === "native-math").enabled = false;
    const toFeishu = (text) => applyRules("toFeishu", text, ctx, rules);
    eq(toFeishu("\u524D\u6587\n$$a=b$$\n\u540E\u6587"), "\u524D\u6587\n\n$$a=b$$\n\n\u540E\u6587", "\u5757\u7EA7\u516C\u5F0F\u524D\u540E\u5E94\u5404\u8865\u4E00\u4E2A\u7A7A\u884C");
    eq(toFeishu("\u8BB2\u89E3 $$a=b$$ \u6536\u5C3E"), "\u8BB2\u89E3\n\n$$a=b$$\n\n\u6536\u5C3E", "\u516C\u5F0F\u4E0E\u6B63\u6587\u540C\u884C\u65F6\u5E94\u62C6\u6210\u72EC\u7ACB\u6BB5\u843D");
    eq(toFeishu("\u524D\u6587\n\n$$\na=b\n$$\n\n\u540E\u6587"), "\u524D\u6587\n\n$$\na=b\n$$\n\n\u540E\u6587", "\u5DF2\u7ECF\u72EC\u7ACB\u6210\u6BB5\u7684\u516C\u5F0F\u4E0D\u5E94\u88AB\u6539\u5199");
    eq(toFeishu("\u5F53 $URL = path#fragment$ \u65F6"), "\u5F53 $URL = path\\#fragment$ \u65F6", "\u884C\u5185\u516C\u5F0F\u91CC\u7684\u88F8 # \u5E94\u8F6C\u4E49");
    eq(toFeishu("$$URL = path#fragment$$"), "$$URL = path\\#fragment$$", "\u5757\u7EA7\u516C\u5F0F\u91CC\u7684\u88F8 # \u5E94\u8F6C\u4E49");
    eq(toFeishu("\u5F53 $a=\\#b$ \u65F6"), "\u5F53 $a=\\#b$ \u65F6", "\u5DF2\u8F6C\u4E49\u7684 # \u4E0D\u5E94\u4E8C\u6B21\u8F6C\u4E49");
    eq(toFeishu("```\n$$a#b$$\n```"), "```\n$$a#b$$\n```", "\u56F4\u680F\u4EE3\u7801\u5757\u5185\u4E0D\u5E94\u6539\u52A8");
    eq(toFeishu("\u884C\u5185\u4EE3\u7801 `$$a#b$$` \u4FDD\u7559"), "\u884C\u5185\u4EE3\u7801 `$$a#b$$` \u4FDD\u7559", "\u884C\u5185\u4EE3\u7801\u5185\u4E0D\u5E94\u6539\u52A8");
    eq(toFeishu("- \u5217\u8868\u9879 $$a=b$$"), "- \u5217\u8868\u9879 $$a=b$$", "\u5217\u8868\u9879\u91CC\u7684\u516C\u5F0F\u4E0D\u62C6\uFF08\u4FDD\u4F4F\u5217\u8868\u7ED3\u6784\uFF09");
    eq(toFeishu("> \u5F15\u7528\u91CC\u7684\u516C\u5F0F $$a=b$$"), "> \u5F15\u7528\u91CC\u7684\u516C\u5F0F $$a=b$$", "\u5F15\u7528\u5757\u91CC\u7684\u516C\u5F0F\u4E0D\u62C6\uFF08\u4FDD\u4F4F\u5F15\u7528\u7ED3\u6784\uFF09");
    eq(toFeishu("## \u6807\u9898\u91CC\u7684\u516C\u5F0F $$a=b$$"), "## \u6807\u9898\u91CC\u7684\u516C\u5F0F $$a=b$$", "\u6807\u9898\u91CC\u7684\u516C\u5F0F\u4E0D\u62C6\uFF08\u4E0D\u5236\u9020\u7A7A\u6807\u9898\uFF09");
    eq(
      toFeishu(toFeishu("\u524D\u6587\n\u8BB2\u89E3 $$a#b$$ \u6536\u5C3E")),
      "\u524D\u6587\n\u8BB2\u89E3\n\n$$a\\#b$$\n\n\u6536\u5C3E",
      "\u89C4\u5219\u5E94\u5E42\u7B49\uFF1A\u91CD\u590D\u5E94\u7528\u4E0D\u518D\u53D8\u5316"
    );
    eq(toFeishu("\u5F53 $ g_a=1 $ \u65F6"), "\u5F53 $g_a=1$ \u65F6", "\u884C\u5185\u516C\u5F0F\u5185\u4FA7\u7A7A\u683C\u5E94\u53BB\u6389");
    eq(toFeishu("\u5F53 $x>0$ \u65F6"), "\u5F53 $x>0$ \u65F6", "\u53E5\u5B50\u4E2D\u95F4\u7684\u884C\u5185\u516C\u5F0F\u4E0D\u63D0\u5757");
    eq(toFeishu("$E = mc^2$"), "$$\nE = mc^2\n$$", "\u72EC\u5360\u4E00\u884C\u7684\u884C\u5185\u516C\u5F0F\u5E94\u63D0\u6210\u5757\u7EA7");
    eq(toFeishu("\u524D\u6587\n$E = mc^2$"), "\u524D\u6587\n\n$$\nE = mc^2\n$$", "\u63D0\u5757\u540E\u524D\u9762\u5E94\u8865\u7A7A\u884C");
    eq(toFeishu("$A$\u548C  \n$B$"), "$$\nA\n$$\n\n\u548C  \n\n$$\nB\n$$", "\u5C3E\u968F\u8FDE\u63A5\u8BCD\u5E94\u53E6\u8D77\u4E00\u884C\uFF0C\u4E24\u6761\u516C\u5F0F\u5404\u81EA\u6210\u6BB5");
    eq(toFeishu("$E = mc^2$\u3002"), "$E = mc^2$\u3002", "\u884C\u5C3E\u53EA\u6709\u6807\u70B9\u65F6\u4E0D\u63D0\u5757\uFF08\u4E0D\u4E22\u6807\u70B9\uFF09");
    eq(toFeishu("$g_u$\u62C9\u5411\uFF1A"), "$g_u$\u62C9\u5411\uFF1A", "\u516C\u5F0F\u540E\u7D27\u8DDF\u6B63\u6587\u65F6\u6574\u884C\u4E0D\u52A8");
    eq(toFeishu("$URL = path#fragment$"), "$$\nURL = path\\#fragment\n$$", "\u72EC\u5360\u4E00\u884C\u7684\u884C\u5185\u516C\u5F0F\uFF1A\u63D0\u5757 + \u8F6C\u4E49");
    eq(toFeishu("- \u5217\u8868\u9879 $x$"), "- \u5217\u8868\u9879 $x$", "\u5217\u8868\u9879\u91CC\u7684\u884C\u5185\u516C\u5F0F\u4E0D\u63D0\u5757");
    const promoted = toFeishu("\u524D\u6587\n$ g_a=1 $");
    eq(toFeishu(promoted), promoted, "\u53BB\u7A7A\u683C\u4E0E\u63D0\u5757\u540C\u6837\u5E42\u7B49");
    return "\u516C\u5F0F\u89C4\u5219 24 \u6761\u65AD\u8A00";
  });
  let round1;
  await scenario("1 \u9996\u8F6E\u4E0A\u4F20\uFF08\u8FDC\u7AEF\u4E3A\u7A7A\uFF09", async () => {
    round1 = await runRound(h, "\u7B2C 1 \u8F6E\uFF1A\u8FDC\u7AEF\u4E3A\u7A7A", { mode: "both" });
    eq(round1.plan.localNoteCount, copied.length, "\u672C\u5730\u7B14\u8BB0\u6570");
    eq(round1.plan.remoteNoteCount, 0, "\u8FDC\u7AEF\u7B14\u8BB0\u6570");
    eq(round1.plan.counts["create-remote"] ?? 0, nonEmptyFiles.length, "create-remote \u6570\u91CF");
    eq(round1.plan.counts["empty-local"] ?? 0, emptyFiles.length, "empty-local \u6570\u91CF");
    eq(childItems(round1.plan, "create-remote").join("|"), nonEmptyFiles.join("|"), "create-remote \u7684 relPath \u96C6\u5408");
    eq(childItems(round1.plan, "empty-local").join("|"), emptyFiles.join("|"), "empty-local \u7684 relPath \u96C6\u5408");
    eq(round1.delta.uploadAll, nonEmptyFiles.length, "upload_all \u8C03\u7528\u6B21\u6570");
    const containerDirs = sorted(
      [...fake2.nodes.values()].filter((node) => node.objType === "docx" && node.nodeToken !== ROOT_NODE).map((node) => fake2.relPathOfNode(node.nodeToken))
    );
    eq(containerDirs.join("|"), requiredDirs.join("|"), "\u5BB9\u5668\u8282\u70B9\u5BF9\u5E94\u7684\u8FDC\u7AEF\u76EE\u5F55\u96C6\u5408");
    eq(round1.delta.nodeCreate, requiredDirs.length, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570");
    eq(round1.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    eq(fake2.metaRequests.length, 1, "batch_query \u8BF7\u6C42\u6570");
    eq(fake2.metaRequests[0]?.withUrl, true, "batch_query \u7684 with_url");
    eq(fake2.metaRequests[0]?.docTypes.join("|"), "file", "batch_query \u7684 doc_type");
    assertUploads(round1.uploads, "\u7B2C 1 \u8F6E");
    eq(round1.uploads.length, nonEmptyFiles.length, "\u672C\u8F6E\u4E0A\u4F20\u6B21\u6570");
    eq(sorted(round1.uploads.map((upload) => upload.relPath ?? "?")).join("|"), nonEmptyFiles.join("|"), "\u4E0A\u4F20\u843D\u5730\u7684\u8FDC\u7AEF\u8DEF\u5F84\u96C6\u5408");
    eq(fake2.fileNodes().length, nonEmptyFiles.length, "\u8FDC\u7AEF file \u8282\u70B9\u6570");
    for (const relPath of emptyFiles) {
      ok(!round1.uploads.some((upload) => upload.relPath === relPath), `0 \u5B57\u8282\u6587\u4EF6\u88AB\u4E0A\u4F20\u4E86\uFF1A${relPath}`);
    }
    return `${nonEmptyFiles.length} \u7BC7 create-remote / ${emptyFiles.length} \u7BC7 empty-local / \u5BB9\u5668\u8282\u70B9 ${requiredDirs.length} \u4E2A / \u4E0A\u4F20 ${round1.delta.uploadAll} \u6B21`;
  });
  await scenario("2 \u65E0\u6539\u52A8\u91CD\u8DD1", async () => {
    const round = await runRound(h, "\u7B2C 2 \u8F6E\uFF1A\u65E0\u4EFB\u4F55\u6539\u52A8", { mode: "both" });
    eq(round.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(round.delta.nodeCreate, 0, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570");
    for (const action of ["push", "create-remote", "pull", "create-local", "conflict"]) {
      eq(round.plan.counts[action] ?? 0, 0, `${action} \u6570\u91CF`);
    }
    eq(round.plan.counts["empty-local"] ?? 0, emptyFiles.length, "empty-local \u6570\u91CF");
    const skipAndLink = (round.plan.counts.skip ?? 0) + (round.plan.counts.link ?? 0);
    eq(skipAndLink, copied.length - emptyFiles.length, "skip+link \u6570\u91CF");
    eq(round.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    return `upload_all=${round.delta.uploadAll}\uFF0Cskip=${round.plan.counts.skip ?? 0}\uFF0Clink=${round.plan.counts.link ?? 0}\uFF0Cempty-local=${round.plan.counts["empty-local"] ?? 0}`;
  });
  await scenario("3 \u672C\u5730\u6539\u4E00\u7BC7\uFF08\u8986\u76D6\u4E0A\u4F20\uFF0Ctoken \u7A33\u5B9A\uFF09", async () => {
    const before = h.settings.state.records[PUSH_TARGET];
    ok(before, `\u7B2C 1 \u8F6E\u540E\u6CA1\u6709 ${PUSH_TARGET} \u7684\u57FA\u7EBF\u8BB0\u5F55`);
    const tokenBefore = before.fileToken;
    const nodeTokenBefore = fake2.fileNodeAt(PUSH_TARGET)?.nodeToken;
    const fileCountBefore = fake2.fileNodes().length;
    const newText = `${readVaultFile(PUSH_TARGET)}

## \u672C\u5730\u6539\u52A8\uFF08E2E \u573A\u666F 3\uFF09
\u8FD9\u4E00\u884C\u53EA\u5728\u672C\u5730\u51FA\u73B0\uFF0C\u7528\u6765\u89E6\u53D1 push\u3002
`;
    writeVaultFile(PUSH_TARGET, newText);
    const round = await runRound(h, "\u7B2C 3 \u8F6E\uFF1A\u672C\u5730\u6539\u4E00\u7BC7", { mode: "both" });
    eq(round.delta.uploadAll, 1, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(round.plan.counts.push ?? 0, 1, "push \u6570\u91CF");
    eq(childItems(round.plan, "push")[0], PUSH_TARGET, "push \u7684 relPath");
    for (const action of ["pull", "conflict", "create-remote", "create-local"])
      eq(round.plan.counts[action] ?? 0, 0, `${action} \u6570\u91CF`);
    assertUploads(round.uploads, "\u7B2C 3 \u8F6E");
    eq(round.uploads.length, 1, "\u672C\u8F6E\u4E0A\u4F20\u6B21\u6570");
    eq(round.uploads[0]?.fileToken, tokenBefore, "\u8986\u76D6\u4E0A\u4F20\u5E26\u7684 file_token\uFF08\u5FC5\u987B\u590D\u7528\u65E7 token\uFF09");
    const recordAfter = h.settings.state.records[PUSH_TARGET];
    ok(recordAfter, "push \u540E\u6CA1\u6709\u66F4\u65B0\u57FA\u7EBF\u8BB0\u5F55");
    eq(recordAfter.fileToken, tokenBefore, "\u8986\u76D6\u524D\u540E file_token\uFF08\u5206\u4EAB\u94FE\u63A5\u4F9D\u8D56\u5B83\u7684\u7A33\u5B9A\u6027\uFF09");
    eq(fake2.fileTokenAt(PUSH_TARGET), tokenBefore, "\u8FDC\u7AEF file_token");
    eq(fake2.fileNodeAt(PUSH_TARGET)?.nodeToken, nodeTokenBefore, "\u8FDC\u7AEF node_token");
    eq(fake2.fileNodes().length, fileCountBefore, "\u8FDC\u7AEF file \u8282\u70B9\u603B\u6570\uFF08\u4E0D\u80FD\u65B0\u589E\u91CD\u590D\u8282\u70B9\uFF09");
    eq(fake2.remoteText(PUSH_TARGET), newText, "\u8FDC\u7AEF\u5185\u5BB9");
    eq(fake2.entryAt(PUSH_TARGET)?.version, 2, "\u8FDC\u7AEF\u7248\u672C\u53F7");
    return `push=${round.plan.counts.push}\uFF0Cupload_all=${round.delta.uploadAll}\uFF0Cfile_token \u4FDD\u6301 ${tokenBefore}`;
  });
  await scenario("4 \u8FDC\u7AEF\u6539\u4E00\u7BC7\uFF08\u62C9\u53D6\u8986\u76D6\u672C\u5730\uFF09", async () => {
    const before = h.settings.state.records[PULL_TARGET];
    ok(before, `\u7B2C 1 \u8F6E\u540E\u6CA1\u6709 ${PULL_TARGET} \u7684\u57FA\u7EBF\u8BB0\u5F55`);
    const remoteText = `# \u8FDC\u7AEF\u6539\u52A8\uFF08E2E \u573A\u666F 4\uFF09
\u8FD9\u884C\u53EA\u5728\u98DE\u4E66\u90A3\u8FB9\u5B58\u5728\uFF0C\u7528\u6765\u89E6\u53D1 pull\u3002
${"\u8FDC\u7AEF\u5185\u5BB9".repeat(20)}
`;
    fake2.editRemote(PULL_TARGET, remoteText);
    const round = await runRound(h, "\u7B2C 4 \u8F6E\uFF1A\u8FDC\u7AEF\u6539\u4E00\u7BC7", { mode: "both" });
    eq(round.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(childItems(round.plan, "pull")[0], PULL_TARGET, "pull \u7684 relPath");
    eq(round.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    for (const action of ["push", "conflict", "create-remote", "create-local"])
      eq(round.plan.counts[action] ?? 0, 0, `${action} \u6570\u91CF`);
    eq(readVaultFile(PULL_TARGET), remoteText, "\u672C\u5730\u5185\u5BB9\uFF08\u5E94\u7B49\u4E8E\u8FDC\u7AEF\u5B57\u8282\uFF09");
    eq(fake2.remoteText(PULL_TARGET), remoteText, "\u8FDC\u7AEF\u5185\u5BB9\uFF08pull \u4E0D\u8BE5\u52A8\u8FDC\u7AEF\uFF09");
    eq(h.settings.state.records[PULL_TARGET]?.fileToken, before.fileToken, "\u62C9\u53D6\u540E\u7684 file_token");
    return `pull=${round.plan.counts.pull}\uFF0C\u672C\u5730\u5B57\u8282 === \u8FDC\u7AEF\u5B57\u8282\uFF08${Buffer.byteLength(remoteText)} \u5B57\u8282\uFF09`;
  });
  let conflictCopyPath = "";
  await scenario("5 \u4E24\u8FB9\u90FD\u6539\uFF08\u51B2\u7A81\uFF1A\u751F\u6210\u526F\u672C\uFF0C\u4E24\u8FB9\u90FD\u4E0D\u52A8\uFF09", async () => {
    ok(h.settings.state.records[CONFLICT_TARGET], `\u7B2C 1 \u8F6E\u540E\u6CA1\u6709 ${CONFLICT_TARGET} \u7684\u57FA\u7EBF\u8BB0\u5F55`);
    const localText = `# \u672C\u5730\u7248\u672C\uFF08E2E \u573A\u666F 5\uFF09
\u672C\u5730\u6539\u7684\u5185\u5BB9\u3002
${"\u672C\u5730".repeat(30)}
`;
    const remoteText = `# \u8FDC\u7AEF\u7248\u672C\uFF08E2E \u573A\u666F 5\uFF09
\u98DE\u4E66\u90A3\u8FB9\u6539\u7684\u5185\u5BB9\u3002
${"\u8FDC\u7AEF".repeat(45)}
`;
    writeVaultFile(CONFLICT_TARGET, localText);
    fake2.editRemote(CONFLICT_TARGET, remoteText);
    const round = await runRound(h, "\u7B2C 5 \u8F6E\uFF1A\u4E24\u8FB9\u90FD\u6539", { mode: "both" });
    eq(round.plan.counts.conflict ?? 0, 1, "conflict \u6570\u91CF");
    eq(childItems(round.plan, "conflict")[0], CONFLICT_TARGET, "conflict \u7684 relPath");
    eq(round.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    const entries = round.report.filter((entry) => entry.action === "conflict" && entry.ok);
    eq(entries.length, 1, "\u51B2\u7A81\u62A5\u544A\u6761\u76EE\u6570");
    const copyPath = entries[0]?.copyPath;
    ok(copyPath, "\u51B2\u7A81\u62A5\u544A\u91CC\u6CA1\u6709 copyPath");
    ok(copyPath.startsWith(`${CONFLICT_DIR_REL}/`), `\u526F\u672C\u8DEF\u5F84\u4E0D\u5728\u51B2\u7A81\u76EE\u5F55\u91CC\uFF1A${copyPath}`);
    ok(import_node_fs.default.existsSync(import_node_path.default.join(VAULT_ROOT, copyPath)), `\u526F\u672C\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${copyPath}`);
    conflictCopyPath = copyPath;
    eq(import_node_fs.default.readFileSync(import_node_path.default.join(VAULT_ROOT, copyPath), "utf8"), remoteText, "\u526F\u672C\u5185\u5BB9\uFF08\u5E94\u7B49\u4E8E\u8FDC\u7AEF\u7248\u672C\uFF09");
    eq(readVaultFile(CONFLICT_TARGET), localText, "\u672C\u5730\u5185\u5BB9\uFF08\u5E94\u4FDD\u6301\u672C\u5730\u7248\u672C\uFF0C\u4E0D\u80FD\u88AB\u8986\u76D6\uFF09");
    eq(fake2.remoteText(CONFLICT_TARGET), remoteText, "\u8FDC\u7AEF\u5185\u5BB9\uFF08\u5E94\u4FDD\u6301\u8FDC\u7AEF\u7248\u672C\uFF0C\u4E0D\u80FD\u88AB\u8986\u76D6\uFF09");
    eq(listConflictCopies().length, 1, "\u51B2\u7A81\u526F\u672C\u6587\u4EF6\u6570");
    return `conflict=1\uFF0C\u526F\u672C ${copyPath}\uFF0C\u672C\u5730/\u8FDC\u7AEF\u90FD\u672A\u88AB\u6539\u52A8`;
  });
  await scenario("6 \u51B2\u7A81\u672A\u5904\u7406\u65F6\u91CD\u8DD1\uFF08\u4E0D\u91CD\u590D\u751F\u6210\u526F\u672C\uFF09", async () => {
    ok(conflictCopyPath, "\u573A\u666F 5 \u6CA1\u6709\u62FF\u5230\u526F\u672C\u8DEF\u5F84");
    const round = await runRound(h, "\u7B2C 6 \u8F6E\uFF1A\u4E0D\u505A\u4EFB\u4F55\u6539\u52A8", { mode: "both" });
    eq(round.plan.counts.conflict ?? 0, 1, "conflict \u6570\u91CF\uFF08\u5E94\u4ECD\u88AB\u62A5\u544A\uFF09");
    eq(round.plan.counts.skip ?? 0, nonEmptyFiles.length - 1, "skip \u6570\u91CF");
    eq(round.plan.localNoteCount, copied.length, "\u672C\u5730\u7B14\u8BB0\u6570\uFF08\u51B2\u7A81\u526F\u672C\u4E0D\u80FD\u88AB\u5F53\u6210\u7B14\u8BB0\uFF09");
    eq(round.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    const entries = round.report.filter((entry) => entry.action === "conflict");
    eq(entries.length, 1, "\u51B2\u7A81\u62A5\u544A\u6761\u76EE\u6570");
    eq(entries[0]?.copyPath, conflictCopyPath, "\u51B2\u7A81\u62A5\u544A\u590D\u7528\u7684\u526F\u672C\u8DEF\u5F84");
    const copies = listConflictCopies();
    eq(copies.length, 1, "\u51B2\u7A81\u526F\u672C\u6587\u4EF6\u6570\uFF08\u4E0D\u5E94\u65B0\u589E\uFF09");
    eq(import_node_path.default.join(CONFLICT_DIR_REL, copies[0]).replace(/\\/g, "/"), conflictCopyPath, "\u51B2\u7A81\u526F\u672C\u6587\u4EF6\u8DEF\u5F84");
    return `conflict=1\uFF08\u590D\u7528 ${import_node_path.default.basename(conflictCopyPath)}\uFF09\uFF0Cupload_all=${round.delta.uploadAll}\uFF0C\u526F\u672C\u6570=1`;
  });
  await scenario("7 \u8FDC\u7AEF\u8FD4\u56DE\u7A7A\u54CD\u5E94\uFF08\u62A5\u9519\u4E14\u4E0D\u8986\u76D6\u672C\u5730\uFF09", async () => {
    const localBefore = readVaultFile(EMPTY_DOWNLOAD_TARGET);
    const record = h.settings.state.records[EMPTY_DOWNLOAD_TARGET];
    ok(record, `\u7B2C 1 \u8F6E\u540E\u6CA1\u6709 ${EMPTY_DOWNLOAD_TARGET} \u7684\u57FA\u7EBF\u8BB0\u5F55`);
    const token = record.fileToken;
    fake2.editRemote(EMPTY_DOWNLOAD_TARGET, `${localBefore}
\u8FDC\u7AEF\u65B0\u589E\u4E00\u884C\uFF0C\u89E6\u53D1 pull\uFF0C\u4F46\u4E0B\u8F7D\u4F1A\u8FD4\u56DE 0 \u5B57\u8282\u3002
`);
    const round = await runRound(h, "\u7B2C 7 \u8F6E a\uFF1A\u6267\u884C\u671F\u4E0B\u8F7D\u7A7A\u54CD\u5E94", {
      mode: "both",
      confirm: async () => {
        fake2.emptyDownloadTokens.add(token);
        return "all";
      }
    });
    eq(round.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(childItems(round.plan, "pull")[0], EMPTY_DOWNLOAD_TARGET, "pull \u7684 relPath");
    const failures2 = round.report.filter((entry) => !entry.ok);
    eq(failures2.length, 1, "\u5931\u8D25\u6761\u76EE\u6570");
    ok(/空内容/.test(failures2[0]?.message ?? ""), `\u5931\u8D25\u539F\u56E0\u4E0D\u662F\u7A7A\u54CD\u5E94\u4FDD\u62A4\uFF1A${failures2[0]?.message}`);
    eq(readVaultFile(EMPTY_DOWNLOAD_TARGET), localBefore, "\u672C\u5730\u5185\u5BB9\uFF08\u4E0D\u80FD\u88AB 0 \u5B57\u8282\u54CD\u5E94\u8986\u76D6\uFF09");
    ok(h.logs.errors.some((line) => /空内容/.test(line)), "logger.error \u91CC\u6CA1\u6709\u7A7A\u54CD\u5E94\u8BB0\u5F55");
    let thrown = "";
    try {
      await h.engine.run({ mode: "both", confirm: async () => "all" });
    } catch (error) {
      thrown = error instanceof Error ? error.message : String(error);
    }
    ok(thrown.length > 0, "\u8BA1\u5212\u9636\u6BB5\u62FF\u5230\u7A7A\u54CD\u5E94\u65F6\u5E94\u8BE5\u629B\u9519");
    ok(/空内容/.test(thrown), `\u629B\u51FA\u7684\u9519\u8BEF\u4E0D\u662F\u7A7A\u54CD\u5E94\u4FDD\u62A4\uFF1A${thrown}`);
    eq(readVaultFile(EMPTY_DOWNLOAD_TARGET), localBefore, "\u672C\u5730\u5185\u5BB9\uFF08\u4ECD\u7136\u4E0D\u80FD\u88AB\u8986\u76D6\uFF09");
    fake2.emptyDownloadTokens.delete(token);
    return `\u6267\u884C\u671F\u62A5\u9519\u300C${failures2[0]?.message}\u300D\uFF0C\u8BA1\u5212\u671F\u629B\u9519\uFF0C\u672C\u5730\u5185\u5BB9\u672A\u53D8`;
  });
  await scenario("8 \u6574\u4F53\u68C0\u67E5\uFF08\u65E0\u91CD\u590D\u8282\u70B9 / \u65E0\u672A\u5B9E\u73B0\u7AEF\u70B9 / \u65E0\u672A\u6355\u83B7\u5F02\u5E38\uFF09", async () => {
    eq(fake2.duplicateTitles.length, 0, "\u540C\u540D\u8282\u70B9\u6570");
    eq(fake2.unknownRoutes.length, 0, "\u672A\u5B9E\u73B0\u7684\u7AEF\u70B9\u8C03\u7528\u6570");
    eq(uncaught.length, 0, "\u672A\u6355\u83B7\u5F02\u5E38\u6570");
    ok(fake2.uploads.every((upload) => upload.parentType === "wiki"), "\u5B58\u5728\u975E wiki \u7684\u4E0A\u4F20\uFF08\u8D70\u4E86\u4E91\u7A7A\u95F4\u4E2D\u8F6C\u515C\u5E95\uFF09");
    ok(h.saveCount > 0, "saveSettings \u6CA1\u6709\u88AB\u8C03\u7528\u8FC7");
    return `\u91CD\u590D\u8282\u70B9 0\uFF0C\u672A\u5B9E\u73B0\u7AEF\u70B9 0\uFF0C\u672A\u6355\u83B7\u5F02\u5E38 0\uFF0CsaveSettings ${h.saveCount} \u6B21`;
  });
  await scenario("9 \u9644\u52A0\uFF1A\u8FDC\u7AEF\u65B0\u5EFA\uFF08create-local\uFF09+ \u4E24\u8FB9\u4E00\u81F4\uFF08link\uFF09", async () => {
    const remoteOnly = "Others/\u8FDC\u7AEF\u65B0\u5EFA\u76EE\u5F55/\u5B50\u76EE\u5F55/\u8FDC\u7AEF\u65B0\u5EFA\u7B14\u8BB0.md";
    const remoteOnlyText = "# \u8FDC\u7AEF\u65B0\u5EFA\uFF08E2E \u9644\u52A0\u573A\u666F\uFF09\n\u8FD9\u7BC7\u53EA\u5B58\u5728\u4E8E\u98DE\u4E66\u90A3\u8FB9\u3002\n";
    fake2.addRemoteFile(remoteOnly, remoteOnlyText);
    const bothSides = "Others/\u4E24\u8FB9\u4E00\u81F4.md";
    const bothSidesText = "# \u4E24\u8FB9\u4E00\u81F4\uFF08E2E \u9644\u52A0\u573A\u666F\uFF09\n\u5185\u5BB9\u4E00\u6A21\u4E00\u6837\u3002\n";
    fake2.addRemoteFile(bothSides, bothSidesText);
    writeVaultFile(bothSides, bothSidesText);
    const round = await runRound(h, "\u7B2C 9 \u8F6E\uFF1A\u8FDC\u7AEF\u65B0\u5EFA\u4E24\u7BC7", { mode: "both" });
    eq(round.plan.counts["create-local"] ?? 0, 1, "create-local \u6570\u91CF");
    eq(childItems(round.plan, "create-local")[0], remoteOnly, "create-local \u7684 relPath");
    eq(round.plan.counts.link ?? 0, 1, "link \u6570\u91CF");
    eq(childItems(round.plan, "link")[0], bothSides, "link \u7684 relPath");
    eq(round.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(round.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    ok(import_node_fs.default.existsSync(import_node_path.default.join(VAULT_ROOT, remoteOnly)), `create-local \u6CA1\u6709\u843D\u5730\u672C\u5730\u6587\u4EF6\uFF1A${remoteOnly}`);
    eq(readVaultFile(remoteOnly), remoteOnlyText, "\u65B0\u5EFA\u672C\u5730\u6587\u4EF6\u7684\u5185\u5BB9");
    ok(h.settings.state.records[remoteOnly], "create-local \u540E\u6CA1\u6709\u5199\u57FA\u7EBF\u8BB0\u5F55");
    ok(h.settings.state.records[bothSides], "link \u540E\u6CA1\u6709\u5199\u57FA\u7EBF\u8BB0\u5F55");
    eq(round.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF\uFF08\u7B2C 7 \u8F6E\u5931\u8D25\u540E\u7684\u91CD\u8BD5\uFF09");
    eq(childItems(round.plan, "pull")[0], EMPTY_DOWNLOAD_TARGET, "\u91CD\u8BD5 pull \u7684 relPath");
    eq(readVaultFile(EMPTY_DOWNLOAD_TARGET), fake2.remoteText(EMPTY_DOWNLOAD_TARGET), "\u91CD\u8BD5 pull \u540E\u7684\u672C\u5730\u5185\u5BB9");
    const next = await runRound(h, "\u7B2C 10 \u8F6E\uFF1A\u65B0\u589E\u5185\u5BB9\u5DF2\u540C\u6B65", { mode: "both" });
    eq(next.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(next.plan.counts.conflict ?? 0, 1, "conflict \u6570\u91CF\uFF08\u672A\u5904\u7406\u7684\u51B2\u7A81\u4ECD\u5728\uFF09");
    eq(
      next.plan.counts.skip ?? 0,
      next.plan.localNoteCount - 1 - (next.plan.counts["empty-local"] ?? 0),
      "skip \u6570\u91CF\uFF08\u9664\u51B2\u7A81\u6587\u4EF6\u5916\u7684\u6240\u6709\u975E\u7A7A\u7B14\u8BB0\uFF09"
    );
    eq(fake2.duplicateTitles.length, 0, "\u540C\u540D\u8282\u70B9\u6570");
    eq(fake2.unknownRoutes.length, 0, "\u672A\u5B9E\u73B0\u7684\u7AEF\u70B9\u8C03\u7528\u6570");
    eq(uncaught.length, 0, "\u672A\u6355\u83B7\u5F02\u5E38\u6570");
    return `create-local=1\uFF0Clink=1\uFF0C\u5931\u8D25 pull \u91CD\u8BD5\u6210\u529F\uFF0C\u4E0B\u4E00\u8F6E skip=${next.plan.counts.skip} upload_all=0`;
  });
  await scenario("10 \u9644\u52A0\uFF1Awiki \u76F4\u4F20\u5931\u8D25\u8D70\u4E91\u7A7A\u95F4\u4E2D\u8F6C\u515C\u5E95", async () => {
    const fallbackTarget = "Others/\u515C\u5E95\u65B0\u5EFA.md";
    const fallbackText = "# \u515C\u5E95\u65B0\u5EFA\uFF08E2E \u9644\u52A0\u573A\u666F\uFF09\nwiki \u76F4\u4F20\u88AB\u62D2\u65F6\u5E94\u8BE5\u8D70 explorer + move_docs_to_wiki\u3002\n";
    writeVaultFile(fallbackTarget, fallbackText);
    fake2.rejectWikiUploads = true;
    let round;
    try {
      round = await runRound(h, "\u7B2C 11 \u8F6E\uFF1Awiki \u76F4\u4F20\u88AB\u62D2", { mode: "both" }, true);
    } finally {
      fake2.rejectWikiUploads = false;
    }
    eq(round.plan.counts["create-remote"] ?? 0, 1, "create-remote \u6570\u91CF");
    eq(round.report.filter((entry) => entry.action === "create-remote" && entry.ok).length, 1, "\u515C\u5E95\u4E0A\u4F20\u7684\u62A5\u544A\u6761\u76EE");
    eq(round.delta.uploadAll, 2, "upload_all \u8C03\u7528\u6B21\u6570\uFF081 \u6B21\u5931\u8D25 + 1 \u6B21\u515C\u5E95\uFF09");
    eq(round.delta.move, 1, "move_docs_to_wiki \u8C03\u7528\u6B21\u6570");
    const explorerUpload = round.uploads.find((upload) => upload.parentType === "explorer");
    ok(explorerUpload, "\u6CA1\u6709\u770B\u5230 parent_type=explorer \u7684\u515C\u5E95\u4E0A\u4F20");
    ok(round.uploads.some((upload) => upload.rejected), "\u6CA1\u6709\u770B\u5230\u88AB\u62D2\u7EDD\u7684 wiki \u76F4\u4F20");
    eq(fake2.remoteText(fallbackTarget), fallbackText, "\u515C\u5E95\u540E\u8FDC\u7AEF\u5185\u5BB9");
    ok(h.settings.state.records[fallbackTarget], "\u515C\u5E95\u540E\u6CA1\u6709\u5199\u57FA\u7EBF\u8BB0\u5F55");
    eq(fake2.duplicateTitles.length, 0, "\u540C\u540D\u8282\u70B9\u6570");
    eq(h.settings.state.records[fallbackTarget]?.fileToken, fake2.fileTokenAt(fallbackTarget), "\u515C\u5E95\u540E\u7684 file_token \u4E0E\u8FDC\u7AEF\u8282\u70B9\u4E00\u81F4");
    const next = await runRound(h, "\u7B2C 12 \u8F6E\uFF1A\u515C\u5E95\u4E4B\u540E", { mode: "both" });
    eq(next.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(
      next.plan.counts.skip ?? 0,
      next.plan.localNoteCount - 1 - (next.plan.counts["empty-local"] ?? 0),
      "skip \u6570\u91CF\uFF08\u515C\u5E95\u4E4B\u540E\u57FA\u7EBF\u6B63\u5E38\uFF0C\u4E0D\u4F1A\u53CD\u590D\u91CD\u4F20\uFF09"
    );
    return `\u76F4\u4F20\u88AB\u62D2 \u2192 explorer \u4E0A\u4F20 + move_docs_to_wiki \u6210\u529F\uFF0C\u8FDC\u7AEF\u5185\u5BB9\u6B63\u786E\uFF0C\u4E0B\u4E00\u8F6E upload_all=0`;
  });
  await scenario("11 \u9644\u52A0\uFF1A\u5355\u8FB9\u5220\u9664\u4E0D\u81EA\u52A8\u540C\u6B65\uFF08\u4E0D\u8BEF\u5220\u53E6\u4E00\u7AEF\uFF09", async () => {
    const localDeletedTarget = "\u65E5\u8BB0/\u672C\u5730\u5220\u9664\u6837\u4F8B.md";
    const remoteDeletedTarget = "\u8D44\u6599/\u914D\u7F6E/\u8FDC\u7AEF\u5220\u9664\u6837\u4F8B.md";
    ok(import_node_fs.default.existsSync(import_node_path.default.join(VAULT_ROOT, localDeletedTarget)), `\u672C\u5730\u7F3A\u5C11 ${localDeletedTarget}`);
    ok(fake2.fileNodeAt(remoteDeletedTarget), `\u8FDC\u7AEF\u7F3A\u5C11 ${remoteDeletedTarget}`);
    const remoteKept = fake2.remoteText(remoteDeletedTarget);
    const localKept = readVaultFile(localDeletedTarget);
    import_node_fs.default.rmSync(import_node_path.default.join(VAULT_ROOT, localDeletedTarget));
    fake2.removeRemoteFile(remoteDeletedTarget);
    const round = await runRound(h, "\u7B2C 13 \u8F6E\uFF1A\u4E24\u8FB9\u5404\u5220\u4E86\u4E00\u7BC7", { mode: "both" });
    eq(round.plan.counts["local-deleted"] ?? 0, 1, "local-deleted \u6570\u91CF");
    eq(childItems(round.plan, "local-deleted")[0], localDeletedTarget, "local-deleted \u7684 relPath");
    eq(round.plan.counts["remote-deleted"] ?? 0, 1, "remote-deleted \u6570\u91CF");
    eq(childItems(round.plan, "remote-deleted")[0], remoteDeletedTarget, "remote-deleted \u7684 relPath");
    eq(round.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(round.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    ok(fake2.fileNodeAt(localDeletedTarget), `\u672C\u5730\u5220\u9664\u4E0D\u8BE5\u5220\u6389\u8FDC\u7AEF\uFF1A${localDeletedTarget}`);
    eq(fake2.remoteText(localDeletedTarget), localKept, "\u8FDC\u7AEF\u5185\u5BB9\uFF08\u672C\u5730\u5220\u9664\u540E\u5E94\u4FDD\u6301\uFF09");
    ok(import_node_fs.default.existsSync(import_node_path.default.join(VAULT_ROOT, remoteDeletedTarget)), `\u8FDC\u7AEF\u5220\u9664\u4E0D\u8BE5\u5220\u6389\u672C\u5730\uFF1A${remoteDeletedTarget}`);
    eq(readVaultFile(remoteDeletedTarget), remoteKept, "\u672C\u5730\u5185\u5BB9\uFF08\u8FDC\u7AEF\u5220\u9664\u540E\u5E94\u4FDD\u6301\uFF09");
    return `local-deleted=1\uFF08\u8FDC\u7AEF\u4FDD\u7559\uFF09\uFF0Cremote-deleted=1\uFF08\u672C\u5730\u4FDD\u7559\uFF09\uFF0Cupload_all=0`;
  });
  await scenario("12 \u65B0\u6A21\u5F0F\uFF1A\u7559\u7A7A rootNodeToken\uFF08\u4E00\u7EA7\u76EE\u5F55\u6210\u4E3A\u77E5\u8BC6\u5E93\u4E00\u7EA7\u9875\u9762\uFF09", async () => {
    const topRoot = import_node_path.default.join(TMP_ROOT, "vault-top");
    const topInfo = prepareVault(topRoot);
    const topFake = new FakeFeishu({ seedRootNode: false });
    newModeFakes.push({ label: "\u573A\u666F 12", fake: topFake });
    __setRequestUrlHandler(topFake.handler);
    const th = createHarness(topFake, {
      vaultRoot: topRoot,
      vaultName: VAULT_NAME,
      settings: { rootNodeToken: "", rootPageTitle: "" }
    });
    const rootNotePaths = topInfo.nonEmptyFiles.filter((relPath) => !relPath.includes("/"));
    const firstLevelDirs = topInfo.requiredDirs.filter((dir) => !dir.includes("/"));
    const nestedDirs = topInfo.requiredDirs.filter((dir) => dir.includes("/"));
    const creationOf = (nodeToken) => topFake.nodeCreations.find((item3) => item3.nodeToken === nodeToken);
    const containerAt = (dirPath) => [...topFake.nodes.values()].find((node) => node.objType !== "file" && topFake.relPathOfNode(node.nodeToken) === dirPath);
    const logicalUploadPaths = (uploads) => sorted(
      uploads.map((upload) => {
        const dir = upload.parentNode ? topFake.relPathOfNode(upload.parentNode) : "";
        return dir ? `${dir}/${upload.fileName}` : upload.fileName;
      })
    );
    console.log(`
\u65B0\u6A21\u5F0F vault \u526F\u672C\uFF1A${topRoot}\uFF08vault \u540D = ${VAULT_NAME}\uFF0CrootNodeToken \u7559\u7A7A\uFF09`);
    console.log(`  vault \u6839\u76EE\u5F55\u4E0B\u7684\u975E\u7A7A\u7B14\u8BB0\uFF1A${rootNotePaths.join(", ")}`);
    console.log(`  \u4E00\u7EA7\u76EE\u5F55\uFF1A${firstLevelDirs.join(", ")}`);
    const roundA = await runRound(th, "\u7B2C 14 \u8F6E\uFF1A\u65B0\u6A21\u5F0F\u9996\u8F6E\uFF08\u8FDC\u7AEF\u4E3A\u7A7A\uFF09", { mode: "both" });
    assertUploadsHaveWikiParent(roundA.uploads, "\u7B2C 14 \u8F6E");
    eq(roundA.plan.counts["create-remote"] ?? 0, topInfo.nonEmptyFiles.length, "create-remote \u6570\u91CF");
    eq(roundA.plan.counts["empty-local"] ?? 0, topInfo.emptyFiles.length, "empty-local \u6570\u91CF");
    eq(childItems(roundA.plan, "create-remote").join("|"), topInfo.nonEmptyFiles.join("|"), "create-remote \u7684 relPath \u96C6\u5408");
    eq(roundA.delta.nodeCreate, topInfo.requiredDirs.length + 1, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570\uFF08\u5404\u7EA7\u76EE\u5F55 + 1 \u4E2A\u6839\u9875\u9762\uFF09");
    eq(roundA.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    const topLevelCreations = topFake.nodeCreations.filter((item3) => !item3.hasParentField);
    eq(
      sorted(topLevelCreations.map((item3) => item3.title)).join("|"),
      sorted([...firstLevelDirs, VAULT_NAME]).join("|"),
      "\u4E0D\u5E26 parent_node_token \u521B\u5EFA\u7684\u8282\u70B9\u6807\u9898\u96C6\u5408\uFF08\u4E00\u7EA7\u76EE\u5F55 + \u6839\u9875\u9762\uFF09"
    );
    for (const dir of firstLevelDirs) {
      const node = containerAt(dir);
      ok(node, `\u6CA1\u6709\u627E\u5230\u4E00\u7EA7\u76EE\u5F55\u8282\u70B9\uFF1A${dir}`);
      ok(!node.parentNodeToken, `\u4E00\u7EA7\u76EE\u5F55 ${dir} \u7684\u7236\u8282\u70B9\u5E94\u4E3A\u7A7A\uFF08\u7A7A\u95F4\u4E00\u7EA7\uFF09\uFF0C\u5B9E\u9645 ${String(node.parentNodeToken)}`);
      eq(creationOf(node.nodeToken)?.hasParentField, false, `\u4E00\u7EA7\u76EE\u5F55 ${dir} \u521B\u5EFA\u65F6\u4E0D\u5E94\u5E26 parent_node_token`);
    }
    for (const dir of nestedDirs) {
      const node = containerAt(dir);
      ok(node, `\u6CA1\u6709\u627E\u5230\u5B50\u76EE\u5F55\u8282\u70B9\uFF1A${dir}`);
      const creation = creationOf(node.nodeToken);
      eq(creation?.hasParentField, true, `\u5B50\u76EE\u5F55 ${dir} \u521B\u5EFA\u65F6\u5E94\u8BE5\u5E26 parent_node_token`);
      const parent = containerAt(dirOf(dir));
      ok(parent, `\u6CA1\u6709\u627E\u5230 ${dir} \u7684\u7236\u76EE\u5F55\u8282\u70B9\uFF1A${dirOf(dir)}`);
      eq(creation?.parentNodeToken, parent.nodeToken, `\u5B50\u76EE\u5F55 ${dir} \u7684\u7236\u8282\u70B9`);
    }
    const rootPages = topFake.topLevelNodesTitled(VAULT_NAME);
    eq(rootPages.length, 1, `\u7A7A\u95F4\u9876\u5C42\u6807\u9898\u4E3A ${VAULT_NAME} \u7684\u9875\u9762\u6570`);
    const rootPageToken = rootPages[0].nodeToken;
    eq(creationOf(rootPageToken)?.hasParentField, false, "\u6839\u9875\u9762\u521B\u5EFA\u65F6\u4E0D\u5E94\u5E26 parent_node_token");
    eq(th.settings.state.folders[""]?.nodeToken, rootPageToken, "state.folders[''] \u6307\u5411\u7684\u6839\u9875\u9762");
    eq(
      sorted(topFake.childrenOf(rootPageToken).map((node) => node.title)).join("|"),
      sorted(rootNotePaths.map((relPath) => relPath.split("/").pop())).join("|"),
      "\u6839\u9875\u9762\u4E0B\u7684\u5B50\u8282\u70B9\uFF08\u5E94\u6070\u597D\u662F vault \u6839\u76EE\u5F55\u4E0B\u7684\u7B14\u8BB0\uFF09"
    );
    topFake.rootContainerNode = rootPageToken;
    for (const relPath of rootNotePaths) {
      const upload = roundA.uploads.find((item3) => item3.fileName === relPath);
      ok(upload, `\u6CA1\u6709\u770B\u5230 ${relPath} \u7684\u4E0A\u4F20`);
      eq(upload.parentNode, rootPageToken, `${relPath} \u4E0A\u4F20\u7684 parent_node\uFF08\u5E94\u7B49\u4E8E\u6839\u9875\u9762\uFF09`);
    }
    eq(logicalUploadPaths(roundA.uploads).join("|"), topInfo.nonEmptyFiles.join("|"), "\u4E0A\u4F20\u843D\u5730\u7684 vault \u8DEF\u5F84\u96C6\u5408");
    eq(topFake.fileNodes().length, topInfo.nonEmptyFiles.length, "\u8FDC\u7AEF file \u8282\u70B9\u6570");
    const roundB = await runRound(th, "\u7B2C 15 \u8F6E\uFF1A\u65B0\u6A21\u5F0F\u65E0\u6539\u52A8", { mode: "both" });
    eq(roundB.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(roundB.delta.nodeCreate, 0, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570");
    for (const action of ["push", "create-remote", "pull", "create-local", "conflict"]) {
      eq(roundB.plan.counts[action] ?? 0, 0, `${action} \u6570\u91CF\uFF08\u6839\u9875\u9762\u524D\u7F00\u82E5\u6CA1\u88AB\u5265\u6389\uFF0C\u8FD9\u91CC\u4F1A\u5192\u51FA\u6765\uFF09`);
    }
    eq(roundB.plan.counts.skip ?? 0, topInfo.nonEmptyFiles.length, "skip \u6570\u91CF");
    eq(roundB.plan.counts["empty-local"] ?? 0, topInfo.emptyFiles.length, "empty-local \u6570\u91CF");
    eq(
      roundB.delta.nodeList,
      countContainersWithChildren(topFake) + 1,
      "node_list \u6B21\u6570\uFF08\u53EA\u6709 walk\uFF1Afolders \u91CC\u5DF2\u7ECF\u8BB0\u7740\u6839\u9875\u9762 token \u65F6\u4E0D\u505A\u9876\u5C42\u67E5\u627E\uFF09"
    );
    const pushTarget = "\u6839\u76EE\u5F55\u6837\u4F8B.md";
    ok(rootNotePaths.includes(pushTarget), `vault \u6839\u76EE\u5F55\u4E0B\u6CA1\u6709 ${pushTarget}`);
    const tokenBefore = th.settings.state.records[pushTarget]?.fileToken;
    ok(tokenBefore, `\u7B2C 14 \u8F6E\u540E\u6CA1\u6709 ${pushTarget} \u7684\u57FA\u7EBF\u8BB0\u5F55`);
    const nodeTokenBefore = topFake.fileNodeAt(pushTarget)?.nodeToken;
    const fileCountBefore = topFake.fileNodes().length;
    const pushedText = `${readVaultFile(pushTarget, topRoot)}

## \u672C\u5730\u6539\u52A8\uFF08\u573A\u666F 12\uFF09
\u6839\u76EE\u5F55\u7B14\u8BB0\u7684\u65B0\u5185\u5BB9\u3002
`;
    writeVaultFile(pushTarget, pushedText, topRoot);
    const roundC = await runRound(th, "\u7B2C 16 \u8F6E\uFF1A\u6539\u4E00\u7BC7 vault \u6839\u76EE\u5F55\u7B14\u8BB0", { mode: "both" });
    assertUploadsHaveWikiParent(roundC.uploads, "\u7B2C 16 \u8F6E");
    eq(roundC.plan.counts.push ?? 0, 1, "push \u6570\u91CF");
    eq(childItems(roundC.plan, "push")[0], pushTarget, "push \u7684 relPath");
    eq(roundC.delta.uploadAll, 1, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(roundC.delta.nodeCreate, 0, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570\uFF08\u6839\u9875\u9762\u4E0D\u8BE5\u88AB\u91CD\u5EFA\uFF09");
    eq(roundC.uploads.length, 1, "\u672C\u8F6E\u4E0A\u4F20\u6B21\u6570");
    eq(roundC.uploads[0]?.fileToken, tokenBefore, "\u8986\u76D6\u4E0A\u4F20\u5E26\u7684 file_token");
    eq(roundC.uploads[0]?.parentNode, rootPageToken, "push \u7684 parent_node\uFF08\u4ECD\u5E94\u662F\u6839\u9875\u9762\uFF09");
    eq(th.settings.state.records[pushTarget]?.fileToken, tokenBefore, "\u8986\u76D6\u524D\u540E file_token");
    eq(topFake.fileNodeAt(pushTarget)?.nodeToken, nodeTokenBefore, "\u8FDC\u7AEF node_token");
    eq(topFake.fileNodes().length, fileCountBefore, "\u8FDC\u7AEF file \u8282\u70B9\u603B\u6570\uFF08\u4E0D\u80FD\u65B0\u589E\u91CD\u590D\u8282\u70B9\uFF09");
    eq(topFake.remoteText(pushTarget), pushedText, "\u8FDC\u7AEF\u5185\u5BB9");
    eq(topFake.topLevelNodesTitled(VAULT_NAME).length, 1, `\u7A7A\u95F4\u9876\u5C42\u6807\u9898\u4E3A ${VAULT_NAME} \u7684\u9875\u9762\u6570`);
    const roundD = await runRound(th, "\u7B2C 17 \u8F6E\uFF1A\u65E0\u6539\u52A8", { mode: "both" });
    eq(roundD.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(roundD.plan.counts.skip ?? 0, topInfo.nonEmptyFiles.length, "skip \u6570\u91CF");
    const topLevelNote = "\u7A7A\u95F4\u9876\u5C42\u65B0\u7B14\u8BB0.md";
    const topLevelNoteText = "# \u7A7A\u95F4\u9876\u5C42\u65B0\u7B14\u8BB0\uFF08\u573A\u666F 12\uFF09\n\u6A21\u62DF\u77E5\u8BC6\u5E93\u91CC\u672C\u6765\u5C31\u6709\u7684\u9876\u5C42 .md\u3002\n";
    topFake.addRemoteFile(topLevelNote, topLevelNoteText);
    const roundE = await runRound(th, "\u7B2C 18 \u8F6E\uFF1A\u7A7A\u95F4\u9876\u5C42\u591A\u4E86\u4E00\u7BC7 .md", { mode: "both" });
    eq(roundE.plan.counts["create-local"] ?? 0, 1, "create-local \u6570\u91CF");
    eq(childItems(roundE.plan, "create-local")[0], topLevelNote, "create-local \u7684 relPath\uFF08\u5E94\u843D\u5728 vault \u6839\u76EE\u5F55\uFF09");
    eq(roundE.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    ok(import_node_fs.default.existsSync(import_node_path.default.join(topRoot, topLevelNote)), `\u6CA1\u6709\u843D\u5730\u5230 vault \u6839\u76EE\u5F55\uFF1A${topLevelNote}`);
    eq(readVaultFile(topLevelNote, topRoot), topLevelNoteText, "\u65B0\u5EFA\u672C\u5730\u6587\u4EF6\u7684\u5185\u5BB9");
    ok(th.settings.state.records[topLevelNote], "create-local \u540E\u6CA1\u6709\u5199\u57FA\u7EBF\u8BB0\u5F55");
    eq(topFake.childrenOf(void 0).filter((node) => node.objType === "file").length, 1, "\u7A7A\u95F4\u9876\u5C42\u7684 .md \u6587\u4EF6\u6570");
    const roundF = await runRound(th, "\u7B2C 19 \u8F6E\uFF1A\u65E0\u6539\u52A8", { mode: "both" });
    eq(roundF.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570");
    eq(roundF.plan.counts.skip ?? 0, topInfo.nonEmptyFiles.length + 1, "skip \u6570\u91CF\uFF08\u542B\u521A\u62C9\u4E0B\u6765\u7684\u90A3\u7BC7\uFF09");
    const newRootNote = "\u65B0\u589E\u6839\u7B14\u8BB0.md";
    writeVaultFile(newRootNote, "# \u65B0\u589E\u6839\u7B14\u8BB0\uFF08\u573A\u666F 12\uFF09\n\u7528\u6765\u903C ensureRootContainer \u8DD1\u4E00\u6B21\u3002\n", topRoot);
    th.settings.state.folders = {};
    const roundG = await runRound(th, "\u7B2C 20 \u8F6E\uFF1A\u6E05\u7A7A state.folders \u540E\u518D\u540C\u6B65", { mode: "both" });
    assertUploadsHaveWikiParent(roundG.uploads, "\u7B2C 20 \u8F6E");
    eq(roundG.plan.counts["create-remote"] ?? 0, 1, "create-remote \u6570\u91CF");
    eq(childItems(roundG.plan, "create-remote")[0], newRootNote, "create-remote \u7684 relPath");
    eq(roundG.delta.nodeCreate, 0, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570\uFF08\u6839\u9875\u9762\u5E94\u6309\u6807\u9898\u590D\u7528\uFF0C\u4E0D\u80FD\u65B0\u5EFA\uFF09");
    eq(topFake.topLevelNodesTitled(VAULT_NAME).length, 1, `\u7A7A\u95F4\u9876\u5C42\u6807\u9898\u4E3A ${VAULT_NAME} \u7684\u9875\u9762\u6570\uFF08\u4E0D\u80FD\u51FA\u73B0\u7B2C\u4E8C\u4E2A\uFF09`);
    eq(topFake.topLevelNodesTitled(VAULT_NAME)[0]?.nodeToken, rootPageToken, "\u88AB\u590D\u7528\u7684\u6839\u9875\u9762 node_token");
    eq(th.settings.state.folders[""]?.nodeToken, rootPageToken, "\u590D\u7528\u540E state.folders[''] \u6307\u5411\u7684\u8282\u70B9");
    eq(roundG.uploads[0]?.parentNode, rootPageToken, "\u65B0\u589E\u6839\u7B14\u8BB0\u7684 parent_node\uFF08\u590D\u7528\u51FA\u6765\u7684\u6839\u9875\u9762\uFF09");
    eq(topFake.remoteText(newRootNote), readVaultFile(newRootNote, topRoot), "\u65B0\u589E\u6839\u7B14\u8BB0\u7684\u8FDC\u7AEF\u5185\u5BB9");
    eq(roundG.plan.counts["remote-deleted"] ?? 0, 0, "remote-deleted \u6570\u91CF\uFF08\u6839\u9875\u9762\u5E94\u88AB\u8BC6\u522B\uFF0C\u4E0D\u80FD\u7B97\u6210\u8FDC\u7AEF\u5DF2\u5220\u9664\uFF09");
    eq(roundG.plan.counts["create-local"] ?? 0, 0, `create-local \u6570\u91CF\uFF08\u4E0D\u8BE5\u5F80\u672C\u5730\u5199\u51FA ${VAULT_NAME}/ \u526F\u672C\uFF09`);
    eq(roundG.plan.counts.skip ?? 0, topInfo.nonEmptyFiles.length + 1, "skip \u6570\u91CF\uFF08\u5176\u4F59\u7B14\u8BB0\u90FD\u8BE5\u6309 vault \u8DEF\u5F84\u5BF9\u4E0A\uFF1B+1 = \u7B2C 18 \u8F6E\u62C9\u4E0B\u6765\u7684\u9876\u5C42\u7B14\u8BB0\uFF09");
    eq(roundG.plan.counts["empty-local"] ?? 0, topInfo.emptyFiles.length, "empty-local \u6570\u91CF");
    eq(
      roundG.delta.nodeList,
      countContainersWithChildren(topFake) + 2,
      "node_list \u6B21\u6570\uFF08walk + 1 \u6B21\u8BFB\u53D6\u4FA7\u9876\u5C42\u67E5\u627E\uFF09"
    );
    ok(!import_node_fs.default.existsSync(import_node_path.default.join(topRoot, VAULT_NAME, "AI API & GPU.md")), `\u4E0D\u8BE5\u5F80\u672C\u5730\u5199\u51FA ${VAULT_NAME}/ \u526F\u672C`);
    eq(topFake.duplicateTitles.length, 0, "\u573A\u666F 12 \u7684\u540C\u540D\u8282\u70B9\u6570");
    return `\u9996\u8F6E ${topInfo.nonEmptyFiles.length} \u7BC7 create-remote\uFF08\u4E00\u7EA7\u76EE\u5F55 ${firstLevelDirs.length} \u4E2A + \u6839\u9875\u9762\u300C${VAULT_NAME}\u300D\u5747\u4E0D\u5E26 parent \u521B\u5EFA\uFF09\uFF1B\u65E0\u6539\u52A8\u8F6E upload_all=0 / \u5168 skip\uFF1B\u6839\u76EE\u5F55\u7B14\u8BB0 push \u540E token \u4E0D\u53D8\uFF1B\u9876\u5C42 .md \u62C9\u56DE vault \u6839\u76EE\u5F55\uFF1B\u6E05\u7A7A folders \u540E\u6309\u6807\u9898\u590D\u7528\u6839\u9875\u9762\uFF08nodeCreate=0\u3001\u9876\u5C42\u300C${VAULT_NAME}\u300D\u4ECD\u53EA\u6709 1 \u4E2A\u3001remote-deleted/create-local \u5747\u4E3A 0\uFF09`;
  });
  await scenario("13 \u65B0\u6A21\u5F0F\uFF1A\u6E05\u7A7A\u5168\u90E8\u540C\u6B65\u72B6\u6001\u540E\u91CD\u8DD1\uFF08\u91CD\u65B0\u5BF9\u9F50\uFF0C\u4E0D\u4EA7\u751F\u91CD\u590D\uFF09", async () => {
    const clearRoot = import_node_path.default.join(TMP_ROOT, "vault-clearstate");
    const clearInfo = prepareVault(clearRoot);
    const clearFake = new FakeFeishu({ seedRootNode: false });
    newModeFakes.push({ label: "\u573A\u666F 13", fake: clearFake });
    __setRequestUrlHandler(clearFake.handler);
    const ch = createHarness(clearFake, {
      vaultRoot: clearRoot,
      vaultName: VAULT_NAME,
      settings: { rootNodeToken: "", rootPageTitle: "" }
    });
    const rootNotePaths = clearInfo.nonEmptyFiles.filter((relPath) => !relPath.includes("/"));
    const first = await runRound(ch, "\u7B2C 21 \u8F6E\uFF1A\u65B0\u6A21\u5F0F\u9996\u8F6E\uFF08\u8FDC\u7AEF\u4E3A\u7A7A\uFF09", { mode: "both" });
    eq(first.plan.counts["create-remote"] ?? 0, clearInfo.nonEmptyFiles.length, "create-remote \u6570\u91CF");
    const rootPageToken = ch.settings.state.folders[""]?.nodeToken;
    ok(rootPageToken, "\u9996\u8F6E\u6CA1\u6709\u5EFA\u51FA\u6839\u9875\u9762");
    clearFake.rootContainerNode = rootPageToken;
    const duplicateBefore = clearFake.duplicateTitles.length;
    ch.settings.state.records = {};
    ch.settings.state.folders = {};
    ch.settings.state.conflicts = {};
    const infosBefore = ch.logs.infos.length;
    const afterClear = await runRound(ch, "\u7B2C 22 \u8F6E\uFF1A\u6E05\u7A7A\u5168\u90E8\u540C\u6B65\u72B6\u6001\u540E\u91CD\u8DD1", { mode: "both" });
    const newDuplicates = clearFake.duplicateTitles.slice(duplicateBefore);
    const duplicatedTitles = sorted(newDuplicates.map((item3) => item3.title));
    const localGhosts = rootNotePaths.filter((relPath) => import_node_fs.default.existsSync(import_node_path.default.join(clearRoot, VAULT_NAME, relPath)));
    console.log(`  \u6E05\u7A7A\u72B6\u6001\u540E\uFF1Acreate-remote=${afterClear.plan.counts["create-remote"] ?? 0}\uFF0Ccreate-local=${afterClear.plan.counts["create-local"] ?? 0}\uFF0Clink=${afterClear.plan.counts.link ?? 0}`);
    console.log(`  \u8BF7\u6C42\u589E\u91CF\uFF1AnodeList=${afterClear.delta.nodeList}\uFF08walk ${countContainersWithChildren(clearFake) + 1} \u6B21 + \u8BFB\u53D6\u4FA7\u9876\u5C42\u67E5\u627E 1 \u6B21\uFF09\uFF0CuploadAll=${afterClear.delta.uploadAll}\uFF0CnodeByToken=${afterClear.delta.nodeByToken}\uFF0Cdownload=${afterClear.delta.download}`);
    console.log(`  \u77E5\u8BC6\u5E93\u91CC\u65B0\u589E\u7684\u540C\u540D file \u8282\u70B9\uFF1A${duplicatedTitles.join(", ") || "\uFF08\u65E0\uFF09"}`);
    console.log(`  vault \u91CC\u88AB\u591A\u5199\u51FA\u6765\u7684 ${VAULT_NAME}/ \u526F\u672C\uFF1A${localGhosts.join(", ") || "\uFF08\u65E0\uFF09"}`);
    eq(newDuplicates.length, 0, "\u4E0D\u5E94\u51FA\u73B0\u4EFB\u4F55\u540C\u540D file \u8282\u70B9");
    eq(localGhosts.length, 0, `\u4E0D\u5E94\u5F80\u672C\u5730\u5199\u51FA ${VAULT_NAME}/ \u526F\u672C`);
    eq(afterClear.plan.counts["create-remote"] ?? 0, 0, "create-remote \u6570\u91CF\uFF08\u4E0D\u8BE5\u91CD\u65B0\u4E0A\u4F20\uFF09");
    eq(afterClear.plan.counts["create-local"] ?? 0, 0, "create-local \u6570\u91CF");
    eq(afterClear.plan.counts.link ?? 0, clearInfo.nonEmptyFiles.length, "\u5185\u5BB9\u76F8\u540C\u7684\u7B14\u8BB0\u5E94\u8BE5\u5168\u90E8 link");
    eq(afterClear.plan.counts["empty-local"] ?? 0, clearInfo.emptyFiles.length, "empty-local \u6570\u91CF");
    eq(afterClear.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    eq(afterClear.delta.uploadAll, 0, "upload_all \u8C03\u7528\u6B21\u6570\uFF08\u4E0D\u5E94\u91CD\u590D\u4E0A\u4F20\uFF09");
    eq(afterClear.delta.nodeByToken, 0, "node_by_token \u8C03\u7528\u6B21\u6570\uFF08\u6CA1\u6709\u4E0A\u4F20\u5C31\u4E0D\u8BE5\u67E5\u8282\u70B9\uFF09");
    eq(afterClear.delta.nodeCreate, 0, "\u5BB9\u5668\u8282\u70B9\u521B\u5EFA\u6570");
    eq(clearFake.topLevelNodesTitled(VAULT_NAME).length, 1, `\u7A7A\u95F4\u9876\u5C42\u6807\u9898\u4E3A ${VAULT_NAME} \u7684\u9875\u9762\u6570`);
    eq(clearFake.fileNodes().length, clearInfo.nonEmptyFiles.length, "\u8FDC\u7AEF file \u8282\u70B9\u6570\uFF08\u4E0D\u8BE5\u591A\u51FA\u6765\uFF09");
    eq(clearFake.rootContainerNode && ch.settings.state.folders[""]?.nodeToken, rootPageToken, "\u91CD\u65B0\u8BA4\u51FA\u7684\u6839\u9875\u9762 node_token");
    ok(
      ch.logs.infos.slice(infosBefore).some((line) => line.includes("\u8BC6\u522B\u5230\u5DF2\u6709\u7684\u77E5\u8BC6\u5E93\u9876\u5C42\u9875\u9762")),
      `\u6CA1\u6709\u770B\u5230\u8BFB\u53D6\u4FA7\u6309\u6807\u9898\u8BC6\u522B\u6839\u9875\u9762\u7684\u65E5\u5FD7\uFF1A${ch.logs.infos.slice(infosBefore).join(" / ") || "\uFF08\u65E0\uFF09"}`
    );
    eq(
      afterClear.delta.nodeList,
      countContainersWithChildren(clearFake) + 2,
      "node_list \u6B21\u6570\uFF08walk + 1 \u6B21\u8BFB\u53D6\u4FA7\u9876\u5C42\u67E5\u627E\uFF09"
    );
    return `\u6E05\u7A7A\u72B6\u6001\u540E\u91CD\u65B0\u5BF9\u9F50\uFF1Alink=${afterClear.plan.counts.link ?? 0}\uFF0Ccreate-remote/create-local=0\uFF0C\u65E0\u91CD\u590D\u8282\u70B9`;
  });
  const docRoot = import_node_path.default.join(TMP_ROOT, "vault-doc");
  const docFiles = {
    "\u6839\u7B14\u8BB0.md": "\u6839\u7B14\u8BB0\u7684\u6B63\u6587\u3002\n",
    "Notes/A.md": "A \u7684\u6B63\u6587\u3002\n",
    "Notes/B.md": "B \u7684\u6B63\u6587\uFF0C\u5E26\u4E00\u5F20\u56FE ![[attachments/pic.png]]\u3002\n",
    "Notes/Sub/C.md": "C \u7684\u6B63\u6587\u3002\n"
  };
  writeDocVault(docRoot, docFiles);
  const docFake = new FakeFeishu({ seedRootNode: false });
  __setRequestUrlHandler(docFake.handler);
  const dh = createDocHarness(docFake, docRoot);
  const docPaths = Object.keys(docFiles).sort();
  const vaultPageTitle = import_node_path.default.basename(docRoot);
  await scenario("15 \u6587\u6863\u6A21\u5F0F\uFF1A\u9996\u8F6E\u7A7A\u8FDC\u7AEF\uFF08\u7B14\u8BB0\u2192\u6587\u6863\uFF0C\u76EE\u5F55\u2192\u5BB9\u5668\uFF09", async () => {
    const { result, delta } = await runDocRound(dh, "\u6587\u6863\u6A21\u5F0F\u7B2C 1 \u8F6E\uFF1A\u8FDC\u7AEF\u4E3A\u7A7A");
    eq(result.plan.counts["create-remote"] ?? 0, docPaths.length, "create-remote \u6570\u91CF");
    eq(nonSkipCount(result.plan), docPaths.length, "\u9664\u65B0\u5EFA\u5916\u4E0D\u8BE5\u6709\u522B\u7684\u8BA1\u5212\u9879");
    eq(delta.docsCreate, docPaths.length, "\u521B\u5EFA\u6587\u6863\u6B21\u6570");
    eq(delta.docsUpdate, 0, "\u9996\u8F6E\u4E0D\u8BE5\u6709 PUT");
    eq(delta.move, docPaths.length, "\u6BCF\u7BC7\u65B0\u5EFA\u540E\u90FD\u8981 move \u8FDB\u77E5\u8BC6\u5E93");
    eq(delta.docsFetch, docPaths.length, "\u6BCF\u7BC7\u65B0\u5EFA\u540E\u90FD\u8981\u7ACB\u523B\u53D6\u56DE\u8BB0\u8FDC\u7AEF\u57FA\u7EBF");
    ok(delta.docsTaskPoll >= docPaths.length, `\u5F02\u6B65\u4EFB\u52A1\u8F6E\u8BE2\u6B21\u6570\u5E94 >= ${docPaths.length}\uFF0C\u5B9E\u9645 ${delta.docsTaskPoll}`);
    eq(delta.uploadAll, 0, "\u6587\u6863\u6A21\u5F0F\u4E0D\u8BE5\u4E0A\u4F20 md \u6587\u4EF6");
    eq(docFake.unknownRoutes.join("|"), "", "\u6587\u6863\u6A21\u5F0F\u51FA\u73B0\u4E86\u672A\u5B9E\u73B0\u7684\u7AEF\u70B9");
    const createBodies = createDocRequests(docFake);
    eq(createBodies.length, docPaths.length, "\u521B\u5EFA\u8BF7\u6C42\u6570");
    const rootBody = createBodies.find((item3) => String(item3.body.content).includes("\u6839\u7B14\u8BB0\u7684\u6B63\u6587\u3002"));
    ok(rootBody, "\u6CA1\u6709\u627E\u5230\u6839\u7B14\u8BB0\u7684\u521B\u5EFA\u8BF7\u6C42");
    eq(rootBody.body.format, "markdown", "\u521B\u5EFA\u8BF7\u6C42\u7684 format");
    eq(rootBody.body.extra_param, '{"open_create_async":true}', "\u521B\u5EFA\u8BF7\u6C42\u7684 extra_param");
    eq(rootBody.body.parent_token, void 0, "\u521B\u5EFA\u8BF7\u6C42\u4E0D\u8BE5\u5E26 parent_token");
    eq(String(rootBody.body.content), "<title>\u6839\u7B14\u8BB0</title>\n\u6839\u7B14\u8BB0\u7684\u6B63\u6587\u3002\n", "\u53D1\u7ED9\u98DE\u4E66\u7684 content \u5F62\u72B6");
    for (const move of docFake.moveRequests) {
      eq(move.objType, "docx", "move_docs_to_wiki \u7684 obj_type");
      eq(move.apply, true, "move_docs_to_wiki \u7684 apply");
    }
    const containers = docFake.nodeCreations.map((item3) => item3.title).sort();
    eq(containers.join("|"), [vaultPageTitle, "Notes", "Sub"].sort().join("|"), "\u5BB9\u5668\u9875\u9762\u6807\u9898");
    const rootPage = docFake.nodeCreations.find((item3) => item3.title === vaultPageTitle);
    eq(rootPage?.hasParentField, false, "\u5B58\u653E\u6839\u76EE\u5F55\u7B14\u8BB0\u7684\u9875\u9762\u5E94\u8BE5\u5728\u77E5\u8BC6\u7A7A\u95F4\u9876\u5C42");
    const notesContainer = docFake.nodeCreations.find((item3) => item3.title === "Notes");
    const subContainer = docFake.nodeCreations.find((item3) => item3.title === "Sub");
    eq(subContainer?.parentNodeToken, notesContainer?.nodeToken, "Sub \u5E94\u8BE5\u6302\u5728 Notes \u4E0B");
    const nodes = docxNodes(docFake);
    eq(nodes.length, docPaths.length + 3, "\u8FDC\u7AEF docx \u8282\u70B9\u6570 = \u6587\u6863 + \u5BB9\u5668");
    const titles = nodes.map((node) => node.title).sort();
    eq(titles.join("|"), ["A", "B", "C", "\u6839\u7B14\u8BB0", "Notes", "Sub", vaultPageTitle].sort().join("|"), "\u8FDC\u7AEF\u8282\u70B9\u6807\u9898");
    const nodeC = nodes.find((node) => node.title === "C");
    eq(nodeC?.parentNodeToken, subContainer?.nodeToken, "C \u5E94\u8BE5\u6302\u5728 Sub \u4E0B");
    const recordA = dh.settings.state.docRecords["Notes/A.md"];
    ok(recordA, "\u6CA1\u6709\u8BB0\u4E0B A \u7684\u6620\u5C04");
    eq(recordA.baseRemoteHash, await sha256OfText("# A\nA \u7684\u6B63\u6587\u3002\n"), "\u8FDC\u7AEF\u57FA\u7EBF\u5FC5\u987B\u662F\u53D6\u56DE\u5F62\u6001\u7684\u54C8\u5E0C");
    ok(recordA.baseRemoteHash !== await sha256OfText("<title>A</title>\nA \u7684\u6B63\u6587\u3002\n"), "\u8FDC\u7AEF\u57FA\u7EBF\u4E0D\u80FD\u8BB0\u53D1\u9001\u5F62\u6001");
    eq(recordA.documentId, nodes.find((node) => node.title === "A")?.objToken, "documentId \u5E94\u8BE5\u6307\u5411\u8FDC\u7AEF\u6587\u6863\u8282\u70B9");
    return `${docPaths.length} \u7BC7\u7B14\u8BB0\u5EFA\u4E86 ${docPaths.length} \u7BC7\u6587\u6863\u3001${docFake.nodeCreations.length} \u4E2A\u5BB9\u5668\u9875\u9762\uFF0C\u5168\u90E8 move \u5230\u4F4D\uFF08obj_type=docx\uFF09`;
  });
  await scenario("15b \u6587\u6863\u6A21\u5F0F\uFF1A\u5E26\u6B63\u6587\u7684\u5BB9\u5668\u6587\u6863\u62C9\u6210\u7B14\u8BB0\uFF08\u7A7A\u5BB9\u5668\u4ECD\u53EA\u5F53\u76EE\u5F55\uFF0C\u8865\u6B63\u6587\u540E\u80FD\u8DDF\u4E0A\uFF09", async () => {
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    try {
      fake3.seedWikiDocument({ title: "\u666E\u901A\u6587\u6863", content: "<title>\u666E\u901A\u6587\u6863</title>\n\u666E\u901A\u6587\u6863\u7684\u6B63\u6587\u3002\n" });
      const rich = fake3.seedWikiDocument({ title: "Day\u8BFE\u7A0B", content: "<title>Day\u8BFE\u7A0B</title>\n\u5BB9\u5668\u81EA\u8EAB\u7684\u6B63\u6587\u3002\n" });
      fake3.seedWikiDocument({ title: "\u5B50\u9875\u9762", content: "<title>\u5B50\u9875\u9762</title>\n\u5B50\u9875\u9762\u6B63\u6587\u3002\n", parentNodeToken: rich.nodeToken });
      const empty = fake3.seedWikiDocument({ title: "\u7A7A\u5BB9\u5668", content: "<title>\u7A7A\u5BB9\u5668</title>" });
      fake3.seedWikiDocument({ title: "\u7A7A\u5BB9\u5668\u5B50\u9875", content: "<title>\u7A7A\u5BB9\u5668\u5B50\u9875</title>\n\u7A7A\u5BB9\u5668\u7684\u5B50\u9875\u6B63\u6587\u3002\n", parentNodeToken: empty.nodeToken });
      const vaultRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-container");
      import_node_fs.default.mkdirSync(vaultRoot, { recursive: true });
      const h2 = createDocHarness(fake3, vaultRoot, { localFolder: "" });
      const first = await runDocRound(h2, "\u5BB9\u5668\u6B63\u6587\u7B2C 1 \u8F6E\uFF1A\u9996\u8F6E\u62C9\u53D6", "pull");
      eq(first.result.plan.counts["create-local"] ?? 0, 4, "create-local \u6570\u91CF\uFF08\u5BB9\u5668\u6B63\u6587 + \u5B50\u9875 + \u666E\u901A\u6587\u6863 + \u7A7A\u5BB9\u5668\u5B50\u9875\uFF1B\u7A7A\u5BB9\u5668\u88AB\u5254\u9664\uFF09");
      eq(first.delta.docsFetch, 5, "\u53D6\u56DE\u6B21\u6570 = \u5BB9\u5668\u6821\u9A8C 2\uFF08Day\u8BFE\u7A0B+\u7A7A\u5BB9\u5668\uFF09+ \u65B0\u5EFA\u62C9\u56DE 3\uFF08Day\u8BFE\u7A0B \u547D\u4E2D\u7F13\u5B58\uFF09");
      eq(readVaultFile("Day\u8BFE\u7A0B/Day\u8BFE\u7A0B.md", vaultRoot), "\u5BB9\u5668\u81EA\u8EAB\u7684\u6B63\u6587\u3002\n", "\u5BB9\u5668\u6B63\u6587\u6309 folder-note \u98CE\u683C\u5199\u8FDB\u540C\u540D\u6587\u4EF6\u5939");
      ok(import_node_fs.default.existsSync(import_node_path.default.join(vaultRoot, "Day\u8BFE\u7A0B", "\u5B50\u9875\u9762.md")), "\u5B50\u9875\u4ECD\u62C9\u8FDB\u540C\u540D\u76EE\u5F55");
      eq(readVaultFile("Day\u8BFE\u7A0B/\u5B50\u9875\u9762.md", vaultRoot), "\u5B50\u9875\u9762\u6B63\u6587\u3002\n", "\u5B50\u9875\u5185\u5BB9");
      ok(!import_node_fs.default.existsSync(import_node_path.default.join(vaultRoot, "\u7A7A\u5BB9\u5668.md")), "\u7A7A\u5BB9\u5668\u4E0D\u5E94\u751F\u6210\u7B14\u8BB0\u6587\u4EF6");
      ok(!import_node_fs.default.existsSync(import_node_path.default.join(vaultRoot, "Day\u8BFE\u7A0B.md")), "\u5BB9\u5668\u6B63\u6587\u4E0D\u8BE5\u843D\u5728\u6587\u4EF6\u5939\u5916");
      eq(readVaultFile("\u7A7A\u5BB9\u5668/\u7A7A\u5BB9\u5668\u5B50\u9875.md", vaultRoot), "\u7A7A\u5BB9\u5668\u7684\u5B50\u9875\u6B63\u6587\u3002\n", "\u7A7A\u5BB9\u5668\u7684\u5B50\u9875\u6B63\u5E38\u62C9\u53D6");
      eq(Object.keys(h2.settings.state.docRecords).length, 4, "\u6620\u5C04\u6570\u91CF");
      eq(Object.keys(h2.settings.state.docEmptyContainers ?? {}).join("|"), empty.documentId, "\u7A7A\u5BB9\u5668\u5224\u5B9A\u5165\u7F13\u5B58");
      ok(h2.settings.state.docEmptyContainers?.[empty.documentId] !== null, "\u5916\u6765\u7A7A\u5BB9\u5668\u8BB0\u7684\u662F\u65F6\u95F4\u6233\u800C\u975E null");
      const second = await runDocRound(h2, "\u5BB9\u5668\u6B63\u6587\u7B2C 2 \u8F6E\uFF1A\u65E0\u6539\u52A8", "pull");
      eq(second.result.plan.counts.skip ?? 0, 4, "\u5168\u90E8 skip");
      eq(second.delta.docsFetch, 0, "\u7A7A\u5BB9\u5668\u65F6\u95F4\u6233\u6CA1\u53D8\uFF0C\u4E0D\u518D\u53D6\u56DE\u6B63\u6587");
      eq(second.delta.meta, 1, "\u4ECD\u8D70\u4E00\u6B21\u6279\u91CF\u5143\u6570\u636E");
      fake3.setDocContent(empty.documentId, "<title>\u7A7A\u5BB9\u5668</title>\n\u73B0\u5728\u6709\u6B63\u6587\u4E86\u3002\n");
      const third = await runDocRound(h2, "\u5BB9\u5668\u6B63\u6587\u7B2C 3 \u8F6E\uFF1A\u7A7A\u5BB9\u5668\u88AB\u8865\u4E86\u6B63\u6587", "pull");
      eq(third.result.plan.counts["create-local"] ?? 0, 1, "\u53EA\u6709\u7A7A\u5BB9\u5668\u8F6C\u6B63\u4E3A create-local");
      eq(third.delta.docsFetch, 1, "\u65F6\u95F4\u6233\u53D8\u4E86\u624D\u53D6\u56DE\u4E00\u6B21");
      eq(readVaultFile("\u7A7A\u5BB9\u5668/\u7A7A\u5BB9\u5668.md", vaultRoot), "\u73B0\u5728\u6709\u6B63\u6587\u4E86\u3002\n", "\u8865\u5199\u7684\u6B63\u6587\u62C9\u6210\u672C\u5730\u7B14\u8BB0");
      eq(Object.keys(h2.settings.state.docEmptyContainers ?? {}).length, 0, "\u7A7A\u5224\u5B9A\u5DF2\u6E05\u9664");
      eq(Object.keys(h2.settings.state.docRecords).length, 5, "\u6620\u5C04\u6570\u91CF");
      return `\u5BB9\u5668\u6B63\u6587\u62C9\u6210\u7B14\u8BB0+\u7A7A\u5BB9\u5668\u76EE\u5F55\u5316+\u8865\u6B63\u6587\u8DDF\u8E2A\uFF1A\u7B2C1\u8F6E fetch=${first.delta.docsFetch}\uFF0C\u7B2C2\u8F6E ${second.delta.docsFetch}\uFF0C\u7B2C3\u8F6E ${third.delta.docsFetch}`;
    } finally {
      __setRequestUrlHandler(docFake.handler);
    }
  });
  await scenario("15c \u6587\u6863\u6A21\u5F0F\uFF1Abookmark \u8F6C\u94FE\u63A5\u3001\u9644\u4EF6\u6536\u8FDB\u540C\u6B65\u6839\u76EE\u5F55\u3001\u91CD\u5BF9\u9F50\u4E0D\u518D\u8BEF\u62A5\u5E26\u56FE\u51B2\u7A81", async () => {
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    try {
      const imageToken = "AA22bb33cc44dd55ee66";
      fake3.media.set(imageToken, { bytes: PIXEL_PNG, fileName: "pic.png" });
      fake3.seedWikiDocument({
        title: "\u5E26\u56FE\u6587\u6863",
        content: '<title>\u5E26\u56FE\u6587\u6863</title>\n\u770B\u8FD9\u7BC7\u6587\u6863\uFF1A<bookmark name="Home - Docs by LangChain" href="https://docs.langchain.com/"></bookmark>\n\n![\u9644\u56FE](https://feishu.cn/file/' + imageToken + ")\n"
      });
      const vaultRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-align");
      import_node_fs.default.mkdirSync(vaultRoot, { recursive: true });
      const h2 = createDocHarness(fake3, vaultRoot, { localFolder: "\u540C\u6B65\u76EE\u5F55" });
      const first = await runDocRound(h2, "\u5BF9\u9F50\u7EC6\u8282\u7B2C 1 \u8F6E\uFF1A\u5168\u65B0\u62C9\u53D6", "pull");
      eq(first.result.plan.counts["create-local"] ?? 0, 1, "create-local \u6570\u91CF");
      const text = readVaultFile("\u540C\u6B65\u76EE\u5F55/\u5E26\u56FE\u6587\u6863.md", vaultRoot);
      ok(text.includes("[Home - Docs by LangChain](https://docs.langchain.com/)"), `bookmark \u5E94\u8F6C\u6210\u6807\u51C6\u94FE\u63A5\uFF1A${text}`);
      ok(!text.includes("<bookmark"), "\u4E0D\u5E94\u6B8B\u7559 bookmark \u6807\u7B7E");
      ok(text.includes("![[image-dd55ee66.png]]"), `\u56FE\u7247\u5E94\u6539\u5199\u6210\u672C\u5730\u5F15\u7528\uFF1A${text}`);
      const imagePath = h2.settings.state.images[imageToken]?.path;
      eq(imagePath, "\u540C\u6B65\u76EE\u5F55/attachments/image-dd55ee66.png", "\u9644\u4EF6\u5E94\u6536\u8FDB\u540C\u6B65\u6839\u76EE\u5F55\u4E0B\u7684 attachments");
      ok(import_node_fs.default.existsSync(import_node_path.default.join(vaultRoot, "\u540C\u6B65\u76EE\u5F55", "attachments", "image-dd55ee66.png")), "\u9644\u4EF6\u6587\u4EF6\u843D\u76D8\u4F4D\u7F6E");
      h2.settings.state.docRecords = {};
      h2.settings.state.images = {};
      const second = await runDocRound(h2, "\u5BF9\u9F50\u7EC6\u8282\u7B2C 2 \u8F6E\uFF1A\u6E05\u6620\u5C04\u540E\u91CD\u65B0\u5BF9\u63A5", "pull");
      eq(second.result.plan.counts.link ?? 0, 1, "\u56FE\u7247\u6309\u7D20\u6750\u69FD\u4F4D\u5F52\u4E00\u540E\u5E94\u5224 link");
      eq(second.result.plan.counts.conflict ?? 0, 0, "\u4E0D\u518D\u8BEF\u62A5\u9996\u6B21\u5BF9\u63A5\u51B2\u7A81");
      eq(readVaultFile("\u540C\u6B65\u76EE\u5F55/\u5E26\u56FE\u6587\u6863.md", vaultRoot), text, "\u91CD\u5BF9\u9F50\u4E0D\u52A8\u672C\u5730\u5185\u5BB9");
      return "bookmark\u2192[\u6807\u9898](\u7F51\u5740)\uFF1B\u9644\u4EF6\u5728 \u540C\u6B65\u76EE\u5F55/attachments\uFF1B\u6E05\u6620\u5C04\u91CD\u5BF9\u63A5 link=1\u3001conflict=0";
    } finally {
      __setRequestUrlHandler(docFake.handler);
    }
  });
  await scenario("15d \u6587\u6863\u6A21\u5F0F\uFF1A\u955C\u50CF\u6863\u51B2\u7A81\u81EA\u52A8\u8FDC\u7AEF\u8986\u76D6\uFF0C\u672C\u5730\u65E7\u7248\u53E6\u5B58\u526F\u672C", async () => {
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    try {
      const doc = fake3.seedWikiDocument({ title: "\u955C\u50CF\u7B14\u8BB0", content: "<title>\u955C\u50CF\u7B14\u8BB0</title>\n\u8FDC\u7AEF\u7B2C\u4E00\u7248\u3002\n" });
      const vaultRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-mirror");
      import_node_fs.default.mkdirSync(vaultRoot, { recursive: true });
      const h2 = createDocHarness(fake3, vaultRoot, { localFolder: "", conflictPolicy: "remote-wins", syncDirection: "pull" });
      const first = await runDocRound(h2, "\u955C\u50CF\u7B2C 1 \u8F6E\uFF1A\u5168\u65B0\u62C9\u53D6", "pull");
      eq(first.result.plan.counts["create-local"] ?? 0, 1, "create-local \u6570\u91CF");
      writeVaultFile("\u955C\u50CF\u7B14\u8BB0.md", "\u672C\u5730\u5B66\u5230\u7684\u8865\u5145\u3002\n", vaultRoot);
      fake3.setDocContent(doc.documentId, "<title>\u955C\u50CF\u7B14\u8BB0</title>\n\u8FDC\u7AEF\u7B2C\u4E8C\u7248\u3002\n");
      const second = await runDocRound(h2, "\u955C\u50CF\u7B2C 2 \u8F6E\uFF1A\u4E24\u8FB9\u90FD\u6539\uFF08\u955C\u50CF\u6863\uFF09", "pull");
      eq(second.result.plan.counts.pull ?? 0, 1, "\u51B2\u7A81\u81EA\u52A8\u8F6C\u4E3A pull\uFF08\u8FDC\u7AEF\u8986\u76D6\uFF09");
      eq(second.result.plan.counts.conflict ?? 0, 0, "\u4E0D\u518D\u4FDD\u7559\u53CC\u65B9");
      eq(readVaultFile("\u955C\u50CF\u7B14\u8BB0.md", vaultRoot), "\u8FDC\u7AEF\u7B2C\u4E8C\u7248\u3002\n", "\u672C\u5730\u88AB\u8FDC\u7AEF\u8986\u76D6");
      const copies = listConflictCopies(vaultRoot);
      eq(copies.length, 1, "\u672C\u5730\u65E7\u7248\u53E6\u5B58\u526F\u672C");
      eq(import_node_fs.default.readFileSync(import_node_path.default.join(vaultRoot, CONFLICT_DIR_REL, copies[0]), "utf8"), "\u672C\u5730\u5B66\u5230\u7684\u8865\u5145\u3002\n", "\u526F\u672C\u5185\u5BB9\u662F\u672C\u5730\u65E7\u7248");
      h2.settings.state.docRecords = {};
      writeVaultFile("\u955C\u50CF\u7B14\u8BB0.md", "\u91CD\u65B0\u5BF9\u63A5\u524D\u53C8\u6539\u4E86\u3002\n", vaultRoot);
      fake3.setDocContent(doc.documentId, "<title>\u955C\u50CF\u7B14\u8BB0</title>\n\u8FDC\u7AEF\u7B2C\u4E09\u7248\u3002\n");
      const third = await runDocRound(h2, "\u955C\u50CF\u7B2C 3 \u8F6E\uFF1A\u6E05\u6620\u5C04\u540E\u91CD\u5BF9\u63A5", "pull");
      eq(third.result.plan.counts.pull ?? 0, 1, "\u9996\u6B21\u5BF9\u63A5\u51B2\u7A81\u4E5F\u81EA\u52A8\u8FDC\u7AEF\u8986\u76D6");
      eq(third.result.plan.counts.conflict ?? 0, 0, "\u4E0D\u751F\u6210\u9996\u6B21\u5BF9\u63A5\u51B2\u7A81");
      eq(readVaultFile("\u955C\u50CF\u7B14\u8BB0.md", vaultRoot), "\u8FDC\u7AEF\u7B2C\u4E09\u7248\u3002\n", "\u8986\u76D6\u6210\u529F");
      return "\u4E24\u8FB9\u90FD\u6539\u4E0E\u9996\u6B21\u5BF9\u63A5\u51B2\u7A81\u90FD\u81EA\u52A8\u8FDC\u7AEF\u8986\u76D6\uFF0C\u672C\u5730\u65E7\u7248\u526F\u672C 1 \u4EFD\u4E14\u5185\u5BB9\u6B63\u786E";
    } finally {
      __setRequestUrlHandler(docFake.handler);
    }
  });
  await scenario("15e \u6587\u6863\u6A21\u5F0F\uFF1A\u6807\u9898\u5E26\u82F1\u6587\u5192\u53F7\u7B49\u975E\u6CD5\u5B57\u7B26 \u2192 \u51C0\u5316\u4E3A\u5168\u89D2\u843D\u76D8\uFF0C\u4E0D\u518D\u4E2D\u6B62\u6574\u6B21\u540C\u6B65", async () => {
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    try {
      const container = fake3.seedWikiDocument({ title: "\u8BC4\u6D4B:\u4E13\u9879", content: "<title>\u8BC4\u6D4B:\u4E13\u9879</title>" });
      fake3.seedWikiDocument({
        title: "2024\u9AD8\u8003\u6570\u5B66:\u5927\u6A21\u578B\u89E3\u9898\u80FD\u529B\u51E0\u95EE\u3002",
        content: "<title>2024\u9AD8\u8003\u6570\u5B66:\u5927\u6A21\u578B\u89E3\u9898\u80FD\u529B\u51E0\u95EE\u3002</title>\n\u6B63\u6587\u5185\u5BB9\u3002\n",
        parentNodeToken: container.nodeToken
      });
      const vaultRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-sanitize");
      import_node_fs.default.mkdirSync(vaultRoot, { recursive: true });
      const h2 = createDocHarness(fake3, vaultRoot, { localFolder: "" });
      const first = await runDocRound(h2, "\u975E\u6CD5\u5B57\u7B26\u7B2C 1 \u8F6E\uFF1A\u5168\u65B0\u62C9\u53D6", "pull");
      eq(first.result.plan.counts["create-local"] ?? 0, 1, "\u5B50\u6587\u6863\u6B63\u5E38\u8FDB\u8BA1\u5212\uFF08\u5BB9\u5668\u4E3A\u7A7A\u88AB\u5254\u9664\uFF09");
      eq(readVaultFile("\u8BC4\u6D4B\uFF1A\u4E13\u9879/2024\u9AD8\u8003\u6570\u5B66\uFF1A\u5927\u6A21\u578B\u89E3\u9898\u80FD\u529B\u51E0\u95EE\u3002.md", vaultRoot), "\u6B63\u6587\u5185\u5BB9\u3002\n", "\u5192\u53F7\u5E94\u51C0\u5316\u4E3A\u5168\u89D2\u540E\u6B63\u5E38\u843D\u76D8");
      ok(!import_node_fs.default.existsSync(import_node_path.default.join(vaultRoot, "\u8BC4\u6D4B\uFF1A\u4E13\u9879", "2024\u9AD8\u8003\u6570\u5B66:\u5927\u6A21\u578B\u89E3\u9898\u80FD\u529B\u51E0\u95EE\u3002.md")), "\u539F\u59CB\u82F1\u6587\u540D\u4E0D\u5E94\u5B58\u5728");
      const second = await runDocRound(h2, "\u975E\u6CD5\u5B57\u7B26\u7B2C 2 \u8F6E\uFF1A\u65E0\u6539\u52A8", "pull");
      eq(second.result.plan.counts.skip ?? 0, 1, "\u51C0\u5316\u540E\u7684\u6587\u4EF6\u540D\u7A33\u5B9A\uFF0C\u7B2C\u4E8C\u8F6E skip \u4E0D\u9707\u8361");
      return "\u6807\u9898\u5192\u53F7\u51C0\u5316\u4E3A\u5168\u89D2\uFF1A\u8BC4\u6D4B\uFF1A\u4E13\u9879/2024\u9AD8\u8003\u6570\u5B66\uFF1A\u2026\u3002.md \u6B63\u5E38\u843D\u76D8\u4E14\u4E0D\u9707\u8361";
    } finally {
      __setRequestUrlHandler(docFake.handler);
    }
  });
  await scenario("15f \u6587\u6863\u6A21\u5F0F\uFF1A\u6587\u4EF6\u9644\u4EF6\uFF08<figure> \u5757\uFF09\u4E0B\u8F7D\u5230\u9644\u4EF6\u76EE\u5F55\u5E76\u6539\u5199\u4E3A\u53EF\u70B9\u51FB\u94FE\u63A5", async () => {
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    try {
      const skillBytes = Buffer.from("# SKILL\n\u8FD9\u662F SKILL.md \u9644\u4EF6\u7684\u5185\u5BB9\u3002\n", "utf8");
      const sqlBytes = Buffer.from("CREATE TABLE demo (id bigint);\n", "utf8");
      fake3.media.set("fileTokAAA111", { bytes: skillBytes, fileName: "SKILL.md" });
      fake3.media.set("fileTokBBB222", { bytes: sqlBytes, fileName: "\u62A4\u7406\u8BA1\u5212\u8868\u8BBE\u8BA1.sql" });
      fake3.seedWikiDocument({
        title: "\u5E26\u9644\u4EF6\u7684\u8BB2\u4E49",
        content: '<title>\u5E26\u9644\u4EF6\u7684\u8BB2\u4E49</title>\n\u63A5\u53E3\u6587\u6863\u89C1\u9644\u4EF6\uFF1A<figure view-type="Preview"><source name="SKILL.md" mime="text/markdown" size="32" token="fileTokAAA111"/></figure>\n\u5EFA\u8868\u811A\u672C\u89C1\u9644\u4EF6\uFF1A<figure view-type="Preview"><source name="\u62A4\u7406\u8BA1\u5212\u8868\u8BBE\u8BA1.sql" size="30" token="fileTokBBB222"/></figure>\n'
      });
      const vaultRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-attachments");
      import_node_fs.default.mkdirSync(vaultRoot, { recursive: true });
      const h2 = createDocHarness(fake3, vaultRoot, { localFolder: "" });
      const first = await runDocRound(h2, "\u6587\u4EF6\u9644\u4EF6\u7B2C 1 \u8F6E\uFF1A\u5168\u65B0\u62C9\u53D6", "pull");
      eq(first.result.plan.counts["create-local"] ?? 0, 1, "create-local \u6570\u91CF");
      const text = readVaultFile("\u5E26\u9644\u4EF6\u7684\u8BB2\u4E49.md", vaultRoot);
      ok(text.includes("[SKILL.md](attachments/SKILL.md)"), `SKILL.md \u5E94\u6539\u5199\u4E3A\u53EF\u70B9\u51FB\u94FE\u63A5\uFF1A${text.split("\n").filter((l) => l.includes("SKILL")).join(" / ")}`);
      const sqlLink = /\[护理计划表设计\.sql\]\(([^)]+)\)/.exec(text);
      ok(sqlLink && decodeURIComponent(sqlLink[1]) === "attachments/\u62A4\u7406\u8BA1\u5212\u8868\u8BBE\u8BA1.sql", `sql \u9644\u4EF6\u6539\u5199\u4E3A\u94FE\u63A5\uFF08\u4E2D\u6587\u8DEF\u5F84\u767E\u5206\u53F7\u7F16\u7801\u540E\u53EF\u89E3\u7801\u8FD8\u539F\uFF09\uFF1A${sqlLink?.[1] ?? text}`);
      ok(!text.includes("<figure"), "\u4E0D\u5E94\u6B8B\u7559 figure \u6807\u7B7E");
      eq(import_node_fs.default.readFileSync(import_node_path.default.join(vaultRoot, "attachments", "SKILL.md"), "utf8"), skillBytes.toString("utf8"), "SKILL.md \u843D\u76D8\u5185\u5BB9\u4E00\u81F4");
      eq(import_node_fs.default.readFileSync(import_node_path.default.join(vaultRoot, "attachments", "\u62A4\u7406\u8BA1\u5212\u8868\u8BBE\u8BA1.sql"), "utf8"), sqlBytes.toString("utf8"), "sql \u843D\u76D8\u4FDD\u7559\u539F\u6269\u5C55\u540D");
      eq(h2.settings.state.images["fileTokAAA111"]?.path, "attachments/SKILL.md", "\u9644\u4EF6 token \u5165\u72B6\u6001\u8868\uFF08\u590D\u7528\u53BB\u91CD\uFF09");
      h2.settings.state.docRecords = {};
      h2.settings.state.images = {};
      const second = await runDocRound(h2, "\u6587\u4EF6\u9644\u4EF6\u7B2C 2 \u8F6E\uFF1A\u6E05\u6620\u5C04\u91CD\u5BF9\u63A5", "pull");
      eq(second.result.plan.counts.link ?? 0, 1, "\u9644\u4EF6\u94FE\u63A5\u4E0E\u6B63\u6587\u5F52\u4E00\u540E\u5E94\u5224 link");
      eq(second.result.plan.counts.conflict ?? 0, 0, "\u6587\u4EF6\u9644\u4EF6\u4E0D\u5F15\u53D1\u9996\u6B21\u5BF9\u63A5\u8BEF\u62A5");
      eq(import_node_fs.default.readFileSync(import_node_path.default.join(vaultRoot, "attachments", "SKILL.md")).length, skillBytes.length, "\u9644\u4EF6\u672A\u88AB\u91CD\u590D\u5199\u574F");
      return "SKILL.md/.sql \u9644\u4EF6\u4E0B\u8F7D\u5230 attachments \u5E76\u6539\u5199\u4E3A\u53EF\u70B9\u51FB\u94FE\u63A5\uFF1B\u6E05\u6620\u5C04\u91CD\u5BF9\u63A5 link=1\u3001conflict=0";
    } finally {
      __setRequestUrlHandler(docFake.handler);
    }
  });
  await scenario("15g \u6587\u6863\u6A21\u5F0F\uFF1A\u753B\u677F\uFF08<whiteboard>\uFF09\u6E32\u67D3\u4E3A\u672C\u5730 SVG\uFF0C\u672A\u6388\u6743\u9000\u5316\u4E3A\u53EF\u89C1\u5360\u4F4D", async () => {
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    try {
      fake3.boards.set("wbTokAAAA1111", [
        { id: "n1", type: "shape", shape_type: "rect", origin_coordinate: { x: 0, y: 40 }, width: 120, height: 48, fill_color: "#EAF2FF", text: { elements: [{ text: "Start" }] } },
        { id: "n2", type: "shape", shape_type: "ellipse", origin_coordinate: { x: 220, y: 30 }, width: 140, height: 68, fill_color: "#FFF4E5", text: { elements: [{ text: "LLM" }] } },
        { id: "n3", type: "shape", shape_type: "rect", origin_coordinate: { x: 460, y: 40 }, width: 120, height: 48, fill_color: "#EAF2FF", text: { elements: [{ text: "End" }] } },
        { id: "e1", type: "connector", endpoints: [{ attach_id: "n1" }, { attach_id: "n2" }] },
        { id: "e2", type: "connector", endpoints: [{ attach_id: "n2" }, { attach_id: "n3" }] }
      ]);
      fake3.boardsDenied.add("wbTokBBBB2222");
      fake3.seedWikiDocument({
        title: "\u5E26\u753B\u677F\u7684\u8BB2\u4E49",
        content: '<title>\u5E26\u753B\u677F\u7684\u8BB2\u4E49</title>\n\u6D41\u7A0B\u5982\u4E0B\uFF1A<whiteboard token="wbTokAAAA1111"></whiteboard>\n\u7B2C\u4E8C\u5F20\uFF1A<whiteboard token="wbTokBBBB2222"></whiteboard>\n'
      });
      const vaultRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-whiteboard");
      import_node_fs.default.mkdirSync(vaultRoot, { recursive: true });
      const h2 = createDocHarness(fake3, vaultRoot, { localFolder: "" });
      const first = await runDocRound(h2, "\u753B\u677F\u7B2C 1 \u8F6E\uFF1A\u5168\u65B0\u62C9\u53D6", "pull");
      eq(first.result.plan.counts["create-local"] ?? 0, 1, "create-local \u6570\u91CF");
      const text = readVaultFile("\u5E26\u753B\u677F\u7684\u8BB2\u4E49.md", vaultRoot);
      ok(text.includes("![[whiteboard-AAAA1111.svg]]"), `\u53EF\u6E32\u67D3\u753B\u677F\u5E94\u5D4C\u5165 SVG\uFF1A${text.split("\n").filter((l) => l.includes("whiteboard") || l.includes("\u{1F4D0}")).join(" / ")}`);
      ok(text.includes("\u{1F4D0} \u6B64\u5904\u6709\u98DE\u4E66\u753B\u677F"), "\u672A\u6388\u6743\u753B\u677F\u5E94\u9000\u5316\u4E3A\u53EF\u89C1\u5360\u4F4D\u63D0\u793A");
      ok(!text.includes("<whiteboard"), "\u4E0D\u5E94\u6B8B\u7559 whiteboard \u6807\u7B7E");
      const svgFiles = import_node_fs.default.readdirSync(import_node_path.default.join(vaultRoot, "attachments")).filter((name) => name.endsWith(".svg"));
      eq(svgFiles.length, 1, "\u53EA\u5E94\u843D\u76D8 1 \u4E2A SVG");
      const svg = import_node_fs.default.readFileSync(import_node_path.default.join(vaultRoot, "attachments", svgFiles[0]), "utf8");
      ok(svg.includes("<svg") && svg.includes("Start") && svg.includes("LLM") && svg.includes("End"), "SVG \u5E94\u5305\u542B\u4E09\u4E2A\u8282\u70B9\u6587\u672C");
      ok(svg.includes("marker-end") || svg.includes("line"), "SVG \u5E94\u5305\u542B\u8FDE\u7EBF");
      h2.settings.state.docRecords = {};
      const second = await runDocRound(h2, "\u753B\u677F\u7B2C 2 \u8F6E\uFF1A\u6E05\u6620\u5C04\u91CD\u5BF9\u63A5", "pull");
      eq(second.result.plan.counts.link ?? 0, 1, "\u753B\u677F\u5F52\u4E00\u540E\u5E94\u5224 link");
      eq(second.result.plan.counts.conflict ?? 0, 0, "\u753B\u677F\u4E0D\u5F15\u53D1\u9996\u6B21\u5BF9\u63A5\u8BEF\u62A5");
      return "\u753B\u677F\u6E32\u67D3\u4E3A SVG \u5D4C\u5165\uFF1B\u672A\u6388\u6743\u753B\u677F\u9000\u5316\u4E3A\u53EF\u89C1\u5360\u4F4D\uFF1B\u5F52\u4E00\u540E\u91CD\u5BF9\u63A5 link=1";
    } finally {
      __setRequestUrlHandler(docFake.handler);
    }
  });
  await scenario("16 \u6587\u6863\u6A21\u5F0F\uFF1A\u65E0\u6539\u52A8\u91CD\u8DD1\uFF080 \u6B21\u5199\u8BF7\u6C42\uFF0C\u5168\u90E8 skip\uFF09", async () => {
    const { result, delta } = await runDocRound(dh, "\u6587\u6863\u6A21\u5F0F\u7B2C 2 \u8F6E\uFF1A\u6CA1\u6709\u4EFB\u4F55\u6539\u52A8");
    eq(result.plan.counts.skip ?? 0, docPaths.length, "\u5168\u90E8 skip");
    eq(nonSkipCount(result.plan), 0, "\u4E0D\u8BE5\u6709\u8BA1\u5212\u9879");
    eq(delta.docsCreate + delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    eq(delta.move + delta.nodeCreate, 0, "\u4E0D\u8BE5\u52A8\u77E5\u8BC6\u5E93\u7ED3\u6784");
    eq(delta.docsFetch, 0, "\u5FEB\u8DEF\u5F84\u751F\u6548\uFF1A\u6CA1\u6539\u52A8\u5C31\u4E0D\u8BE5\u9010\u7BC7\u53D6\u56DE");
    eq(delta.meta, 1, "\u6539\u7528\u4E00\u6B21\u6279\u91CF\u5143\u6570\u636E\u8BF7\u6C42\u5224\u65AD\u8FDC\u7AEF\u662F\u5426\u53D8\u66F4");
    eq(result.report.filter((entry) => !entry.ok).length, 0, "\u5931\u8D25\u6761\u76EE\u6570");
    eq(docxNodes(docFake).length, docPaths.length + 3, "\u8FDC\u7AEF\u8282\u70B9\u6570\u4E0D\u8BE5\u53D8");
    return `\u5168 skip=${result.plan.counts.skip}\uFF0Ccreate/update=0\u3001move=0\u3001nodeCreate=0\uFF0Cfetch=${delta.docsFetch}\uFF08\u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF0C\u53CC\u57FA\u7EBF\u4E0D\u9707\u8361\uFF09`;
  });
  await scenario("17 \u6587\u6863\u6A21\u5F0F\uFF1A\u672C\u5730\u6539\u4E00\u7BC7 \u2192 \u6070\u597D 1 \u6B21 PUT\uFF08\u539F\u4F4D\u66F4\u65B0\uFF09", async () => {
    const relPath = "Notes/A.md";
    const before = dh.settings.state.docRecords[relPath];
    ok(before, "\u7F3A\u5C11 A \u7684\u6620\u5C04");
    writeVaultFile(relPath, `${readVaultFile(relPath, docRoot)}\u672C\u5730\u65B0\u589E\u7684\u4E00\u884C\u3002
`, docRoot);
    const { result, delta } = await runDocRound(dh, "\u6587\u6863\u6A21\u5F0F\u7B2C 3 \u8F6E\uFF1A\u672C\u5730\u6539\u4E00\u7BC7");
    eq(result.plan.counts.push ?? 0, 1, "push \u6570\u91CF");
    eq(result.plan.counts.skip ?? 0, docPaths.length - 1, "\u5176\u4F59\u8DF3\u8FC7");
    eq(delta.docsUpdate, 1, "PUT \u6B21\u6570");
    eq(delta.docsCreate, 0, "\u4E0D\u8BE5\u65B0\u5EFA\u6587\u6863");
    eq(delta.move, 0, "\u4E0D\u8BE5\u518D move");
    eq(delta.docsFetch >= 1 ? 1 : 0, 1, "\u66F4\u65B0\u540E\u8981\u53D6\u56DE\u8BB0\u65B0\u57FA\u7EBF");
    const updateRequest = updateDocRequests(docFake).at(-1);
    ok(updateRequest, "\u6CA1\u6709\u8BB0\u5F55\u5230\u66F4\u65B0\u8BF7\u6C42");
    eq(updateRequest.label, `PUT /open-apis/docs_ai/v1/documents/${before.documentId}`, "\u66F4\u65B0\u8BF7\u6C42\u7684\u8DEF\u5F84\u5FC5\u987B\u662F\u539F\u6587\u6863");
    eq(updateRequest.body.command, "overwrite", "\u66F4\u65B0\u547D\u4EE4");
    eq(updateRequest.body.format, "markdown", "\u66F4\u65B0 format");
    eq(updateRequest.body.revision_id, -1, "revision_id");
    eq(String(updateRequest.body.content), "<title>A</title>\nA \u7684\u6B63\u6587\u3002\n\u672C\u5730\u65B0\u589E\u7684\u4E00\u884C\u3002\n", "\u66F4\u65B0\u5185\u5BB9");
    const after = dh.settings.state.docRecords[relPath];
    eq(after.documentId, before.documentId, "documentId \u5FC5\u987B\u4FDD\u6301\u4E0D\u53D8\uFF08\u539F\u4F4D\u66F4\u65B0\uFF0CURL \u4E0D\u53D8\uFF09");
    eq(after.baseLocalHash, await sha256OfText("A \u7684\u6B63\u6587\u3002\n\u672C\u5730\u65B0\u589E\u7684\u4E00\u884C\u3002\n"), "\u672C\u5730\u57FA\u7EBF\u5E94\u66F4\u65B0");
    eq(after.baseRemoteHash, await sha256OfText("# A\nA \u7684\u6B63\u6587\u3002\n\u672C\u5730\u65B0\u589E\u7684\u4E00\u884C\u3002\n"), "\u8FDC\u7AEF\u57FA\u7EBF\u662F\u53D6\u56DE\u5F62\u6001");
    eq(docFake.docContent(before.documentId), "<title>A</title>\nA \u7684\u6B63\u6587\u3002\n\u672C\u5730\u65B0\u589E\u7684\u4E00\u884C\u3002\n", "\u8FDC\u7AEF\u6587\u6863\u5185\u5BB9");
    eq(docxNodes(docFake).length, docPaths.length + 3, "\u4E0D\u8BE5\u591A\u51FA\u91CD\u590D\u6587\u6863\u8282\u70B9");
    return `PUT=1\uFF0CdocumentId \u4FDD\u6301 ${before.documentId}\uFF0C\u8FDC\u7AEF=\u672C\u5730\u6539\u52A8\u540E\u7684\u5185\u5BB9\uFF08\u53D6\u56DE\u5F62\u6001\u8BB0\u57FA\u7EBF\uFF09`;
  });
  await scenario("18 \u6587\u6863\u6A21\u5F0F\uFF1A\u8FDC\u7AEF\u6539\u4E00\u7BC7 \u2192 1 \u6B21 pull\uFF0C\u9996\u884C H1 \u88AB\u4E0B\u884C\u89C4\u5219\u5220\u6389", async () => {
    const relPath = "Notes/B.md";
    const record = dh.settings.state.docRecords[relPath];
    ok(record, "\u7F3A\u5C11 B \u7684\u6620\u5C04");
    docFake.setDocContent(record.documentId, "<title>B</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684 B \u6B63\u6587\u3002\n");
    const { result, delta } = await runDocRound(dh, "\u6587\u6863\u6A21\u5F0F\u7B2C 4 \u8F6E\uFF1A\u8FDC\u7AEF\u6539\u4E00\u7BC7");
    eq(result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(result.plan.counts.push ?? 0, 0, "\u4E0D\u8BE5\u6709 push");
    eq(delta.docsUpdate + delta.docsCreate, 0, "\u62C9\u53D6\u4E0D\u8BE5\u5199\u98DE\u4E66");
    eq(delta.move, 0, "\u62C9\u53D6\u4E0D\u8BE5\u52A8\u7ED3\u6784");
    const written = readVaultFile(relPath, docRoot);
    eq(written, "\u8FDC\u7AEF\u6539\u8FC7\u7684 B \u6B63\u6587\u3002\n", "\u672C\u5730\u5E94\u5199\u56DE\u4E0B\u884C\u89C4\u5219\u5904\u7406\u540E\u7684\u5185\u5BB9");
    ok(!written.includes("# B"), "\u6587\u6863\u6807\u9898 H1 \u5E94\u8BE5\u88AB drop-title-heading \u5220\u6389");
    const after = dh.settings.state.docRecords[relPath];
    eq(after.baseRemoteHash, await sha256OfText("# B\n\u8FDC\u7AEF\u6539\u8FC7\u7684 B \u6B63\u6587\u3002\n"), "\u8FDC\u7AEF\u57FA\u7EBF\u8BB0\u53D6\u56DE\u5F62\u6001\uFF08\u542B H1\uFF09");
    eq(after.baseLocalHash, await sha256OfText(written), "\u672C\u5730\u57FA\u7EBF\u8BB0\u5199\u56DE\u540E\u7684\u5185\u5BB9");
    return `pull=1\uFF0C\u672C\u5730\u5199\u56DE\u540E\u9996\u884C\u662F\u300C${written.split("\n")[0]}\u300D\uFF08# B \u5DF2\u5220\uFF09\uFF0C\u5199\u98DE\u4E66 0 \u6B21`;
  });
  await scenario("19 \u6587\u6863\u6A21\u5F0F\uFF1A\u4E24\u8FB9\u90FD\u6539 \u2192 \u51B2\u7A81\u526F\u672C\uFF0C\u4E24\u8FB9\u90FD\u4E0D\u52A8", async () => {
    const relPath = "Notes/Sub/C.md";
    const record = dh.settings.state.docRecords[relPath];
    ok(record, "\u7F3A\u5C11 C \u7684\u6620\u5C04");
    writeVaultFile(relPath, "\u672C\u5730\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n", docRoot);
    docFake.setDocContent(record.documentId, "<title>C</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n");
    const copiesBefore = listConflictCopies(docRoot).length;
    const { result, delta } = await runDocRound(dh, "\u6587\u6863\u6A21\u5F0F\u7B2C 5 \u8F6E\uFF1A\u4E24\u8FB9\u90FD\u6539");
    eq(result.plan.counts.conflict ?? 0, 1, "conflict \u6570\u91CF");
    eq(delta.docsUpdate + delta.docsCreate, 0, "\u51B2\u7A81\u65F6\u4E0D\u8BE5\u5199\u98DE\u4E66");
    eq(readVaultFile(relPath, docRoot), "\u672C\u5730\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n", "\u51B2\u7A81\u65F6\u672C\u5730\u4E0D\u52A8");
    eq(docFake.docContent(record.documentId), "<title>C</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n", "\u51B2\u7A81\u65F6\u8FDC\u7AEF\u4E0D\u52A8");
    const copies = listConflictCopies(docRoot);
    eq(copies.length - copiesBefore, 1, "\u5E94\u751F\u6210 1 \u4E2A\u51B2\u7A81\u526F\u672C");
    const copyPath = copies[copies.length - 1];
    eq(readVaultFile(copyPath, import_node_path.default.join(docRoot, CONFLICT_DIR_REL)), "# C\n\u8FDC\u7AEF\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n", "\u526F\u672C\u5185\u5BB9\u662F\u8FDC\u7AEF\u53D6\u56DE\u5F62\u6001");
    const entry = result.report.find((item3) => item3.action === "conflict");
    eq(entry?.copyPath, `${CONFLICT_DIR_REL}/${copyPath}`, "\u62A5\u544A\u91CC\u7684\u526F\u672C\u8DEF\u5F84");
    return `conflict=1\uFF0C\u526F\u672C ${CONFLICT_DIR_REL}/${copyPath}\uFF0C\u672C\u5730\u4E0E\u8FDC\u7AEF\u5747\u672A\u6539\u52A8`;
  });
  await scenario("20 \u6587\u6863\u6A21\u5F0F\uFF1A\u540C\u4E00\u51B2\u7A81\u91CD\u8DD1 \u2192 \u4E0D\u91CD\u590D\u751F\u6210\u526F\u672C", async () => {
    const copiesBefore = listConflictCopies(docRoot).length;
    const { result, delta } = await runDocRound(dh, "\u6587\u6863\u6A21\u5F0F\u7B2C 6 \u8F6E\uFF1A\u51B2\u7A81\u672A\u5904\u7406\u65F6\u91CD\u8DD1");
    eq(result.plan.counts.conflict ?? 0, 1, "\u4ECD\u662F\u540C\u4E00\u4E2A\u51B2\u7A81");
    eq(listConflictCopies(docRoot).length, copiesBefore, "\u4E0D\u91CD\u590D\u751F\u6210\u526F\u672C");
    eq(delta.docsUpdate + delta.docsCreate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    eq(
      result.report.filter((entry) => entry.action === "conflict" && (entry.message ?? "").includes("\u672A\u91CD\u590D\u751F\u6210\u526F\u672C")).length,
      1,
      "\u5E94\u62A5\u544A\u590D\u7528\u65E7\u526F\u672C"
    );
    return `\u51B2\u7A81\u4ECD\u4E3A 1 \u6761\u3001\u526F\u672C\u6570\u4E0D\u53D8\uFF08${copiesBefore}\uFF09\uFF0Ccreate/update=0`;
  });
  await scenario("21 \u6587\u6863\u6A21\u5F0F\uFF1A\u4E0A\u884C\u89C4\u5219\uFF08\u56FE\u7247/Tab/\u811A\u6CE8\uFF09\u4E0E\u5173\u6389\u89C4\u5219\u540E\u7684\u5DEE\u5F02", async () => {
    const ruleRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-rules");
    writeDocVault(ruleRoot, {
      "\u56FE\u7247\u7B14\u8BB0.md": "\u56FE\u7247\u5F15\u7528\uFF1A\n\n![\u793A\u4F8B\u56FE](attachments/pic.png)\n\n	Tab \u7F29\u8FDB\u7684\u5217\u8868\u9879\n\n\u811A\u6CE8\u5F15\u7528[^n]\u3002\n\n[^n]: \u811A\u6CE8\u6B63\u6587\u3002\n"
    });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const rh = createDocHarness(fake3, ruleRoot);
    const first = await runDocRound(rh, "\u89C4\u5219\u7B2C 1 \u8F6E\uFF1A\u9ED8\u8BA4\u89C4\u5219");
    eq(first.result.plan.counts["create-remote"] ?? 0, 1, "create-remote \u6570\u91CF");
    const createBody = createDocRequests(fake3)[0]?.body;
    ok(createBody, "\u6CA1\u6709\u8BB0\u5F55\u5230\u521B\u5EFA\u8BF7\u6C42");
    const sent = String(createBody.content);
    ok(sent.includes("![[attachments/pic.png]]"), `\u6807\u51C6\u56FE\u7247\u5F15\u7528\u5E94\u88AB\u89C4\u8303\u6210 wikilink\uFF1A${sent}`);
    ok(!sent.includes("![\u793A\u4F8B\u56FE]("), "\u8F6C\u6362\u540E\u4E0D\u8BE5\u518D\u6709\u6807\u51C6\u56FE\u7247\u5F15\u7528");
    ok(sent.includes("\n  Tab \u7F29\u8FDB\u7684\u5217\u8868\u9879"), "\u884C\u9996 Tab \u5E94\u8F6C\u6210 2 \u7A7A\u683C");
    ok(!sent.includes("	Tab \u7F29\u8FDB"), "\u4E0D\u8BE5\u518D\u7559 Tab");
    ok(sent.includes("[^n]: \u811A\u6CE8\u6B63\u6587\u3002"), "\u811A\u6CE8\u9ED8\u8BA4\u4E0D\u964D\u7EA7\uFF08footnote-downgrade \u9ED8\u8BA4\u5173\uFF09");
    const rulesPath = import_node_path.default.join(ruleRoot, RULES_PATH);
    ok(import_node_fs.default.existsSync(rulesPath), `\u9ED8\u8BA4\u89C4\u5219\u6587\u4EF6\u6CA1\u6709\u5199\u51FA\u6765\uFF1A${rulesPath}`);
    const rules = JSON.parse(import_node_fs.default.readFileSync(rulesPath, "utf8"));
    eq(
      rules.toFeishu.map((rule) => rule.id).join("|"),
      "source-format-diagnostics|image-ref-normalize|tab-indent-to-spaces|math-escape-hash|math-trim-inline-spaces|inline-formula-to-block|block-formula-own-paragraph|list-exit-after-hardbreak|native-math|footnote-downgrade|image-upload",
      "\u9ED8\u8BA4\u4E0A\u884C\u89C4\u5219"
    );
    eq(rules.toObsidian.map((rule) => rule.id).join("|"), "feishu-callout-convert|feishu-cite-convert|unescape-image-markup|drop-title-heading|bookmark-to-link|restore-native-math|math-escape-hash|math-trim-inline-spaces|image-download|feishu-file-attachment|feishu-whiteboard-render|restore-image-ref", "\u9ED8\u8BA4\u4E0B\u884C\u89C4\u5219");
    ok(rules.toFeishu.every((rule) => Boolean(rule.description)), "\u6BCF\u6761\u89C4\u5219\u90FD\u8981\u6709 description");
    for (const rule of rules.toFeishu) {
      if (rule.id === "image-ref-normalize")
        rule.enabled = false;
    }
    import_node_fs.default.writeFileSync(rulesPath, `${JSON.stringify(rules, null, 2)}
`, "utf8");
    writeVaultFile("\u56FE\u7247\u7B14\u8BB0.md", `${readVaultFile("\u56FE\u7247\u7B14\u8BB0.md", ruleRoot)}\u672C\u5730\u53C8\u6539\u4E86\u4E00\u884C\u3002
`, ruleRoot);
    const second = await runDocRound(rh, "\u89C4\u5219\u7B2C 2 \u8F6E\uFF1A\u5173\u6389 image-ref-normalize");
    eq(second.result.plan.counts.push ?? 0, 1, "push \u6570\u91CF");
    eq(second.delta.docsUpdate, 1, "PUT \u6B21\u6570");
    const updateBody = updateDocRequests(fake3).at(-1)?.body;
    ok(updateBody, "\u6CA1\u6709\u8BB0\u5F55\u5230\u66F4\u65B0\u8BF7\u6C42");
    const sentAgain = String(updateBody.content);
    ok(sentAgain.includes("![\u793A\u4F8B\u56FE](attachments/pic.png)"), "\u5173\u6389\u89C4\u5219\u540E\u5E94\u539F\u6837\u4FDD\u7559\u6807\u51C6\u56FE\u7247\u5F15\u7528");
    ok(!sentAgain.includes("![[attachments/pic.png]]"), "\u5173\u6389\u89C4\u5219\u540E\u4E0D\u8BE5\u518D\u8F6C wikilink");
    return "\u9ED8\u8BA4\u89C4\u5219\u628A ![](path) \u89C4\u8303\u6210 ![[path]]\u3001Tab \u8F6C 2 \u7A7A\u683C\u3001\u811A\u6CE8\u4E0D\u52A8\uFF1B\u628A image-ref-normalize \u5173\u6389\u540E\u539F\u6837\u53D1\u9001";
  });
  await scenario("22 \u6587\u6863\u6A21\u5F0F\uFF1A0 \u5B57\u8282\u7B14\u8BB0\u4E5F\u4F1A\u540C\u6B65\uFF08md \u6A21\u5F0F\u4F1A\u8DF3\u8FC7\uFF09", async () => {
    const emptyRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-empty");
    writeDocVault(emptyRoot, { "\u7A7A\u7B14\u8BB0.md": "", "\u6B63\u5E38.md": "\u6B63\u6587\u3002\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const eh = createDocHarness(fake3, emptyRoot);
    const first = await runDocRound(eh, "0 \u5B57\u8282\u7B2C 1 \u8F6E");
    eq(first.result.plan.counts["create-remote"] ?? 0, 2, "\u7A7A\u7B14\u8BB0\u4E5F\u8981\u65B0\u5EFA\u6587\u6863");
    eq(first.result.plan.counts["empty-local"] ?? 0, 0, "\u6587\u6863\u6A21\u5F0F\u6CA1\u6709 empty-local \u8FD9\u4E2A\u52A8\u4F5C");
    const emptyEntry = first.result.report.find((entry) => entry.relPath === "\u7A7A\u7B14\u8BB0.md");
    ok((emptyEntry?.message ?? "").includes("\u7A7A\u7B14\u8BB0\u5728\u6587\u6863\u6A21\u5F0F\u4E5F\u4F1A\u540C\u6B65"), `\u62A5\u544A\u8981\u8BF4\u660E\u7A7A\u7B14\u8BB0\u4E5F\u4F1A\u540C\u6B65\uFF1A${emptyEntry?.message ?? ""}`);
    const emptyDocumentId = eh.settings.state.docRecords["\u7A7A\u7B14\u8BB0.md"]?.documentId;
    ok(emptyDocumentId, "\u7A7A\u7B14\u8BB0\u6CA1\u6709\u8BB0\u4E0B documentId");
    eq(fake3.docContent(emptyDocumentId), "<title>\u7A7A\u7B14\u8BB0</title>", "\u7A7A\u7B14\u8BB0\u7684 content \u53EA\u6709 <title>");
    const second = await runDocRound(eh, "0 \u5B57\u8282\u7B2C 2 \u8F6E");
    eq(nonSkipCount(second.result.plan), 0, "\u7A7A\u7B14\u8BB0\u91CD\u8DD1\u4E5F\u8981 skip\uFF08\u4E0D\u9707\u8361\uFF09");
    eq(second.delta.docsCreate + second.delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    const mdFake = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(mdFake.handler);
    const mh = createHarness(mdFake, { vaultRoot: emptyRoot, settings: { spaceId: SPACE_ID, rootNodeToken: "" } });
    const mdPlan = await mh.engine.run({ mode: "both", dryRun: true });
    eq(mdPlan.plan.counts["empty-local"] ?? 0, 1, "md \u6A21\u5F0F\u5E94\u8DF3\u8FC7\u7A7A\u6587\u4EF6");
    eq(mdPlan.plan.counts["create-remote"] ?? 0, 1, "md \u6A21\u5F0F\u53EA\u4F20\u975E\u7A7A\u6587\u4EF6");
    return "\u6587\u6863\u6A21\u5F0F\uFF1A\u7A7A\u7B14\u8BB0\u4E5F\u5EFA\u6587\u6863\uFF08content \u53EA\u6709 <title>\uFF09\u3001\u91CD\u8DD1 skip\uFF1Bmd \u6A21\u5F0F\uFF1A\u540C\u4E00\u6587\u4EF6\u662F empty-local\u3001\u4E0D\u4E0A\u4F20";
  });
  await scenario("23 \u6587\u6863\u6A21\u5F0F\uFF1A\u7B14\u8BB0\u540D\u4E0E\u76EE\u5F55\u540C\u540D \u2192 \u6587\u6863\u6807\u9898\u52A0 (note) \u540E\u7F00\u4E14\u91CD\u8DD1\u7A33\u5B9A", async () => {
    const clashRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-clash");
    writeDocVault(clashRoot, { "MyPapers.md": "\u7B14\u8BB0\u6B63\u6587\u3002\n", "MyPapers/\u5185\u9875.md": "\u5185\u9875\u6B63\u6587\u3002\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const ch = createDocHarness(fake3, clashRoot);
    const first = await runDocRound(ch, "\u540C\u540D\u51B2\u7A81\u7B2C 1 \u8F6E");
    eq(first.result.plan.counts["create-remote"] ?? 0, 2, "\u4E24\u7BC7\u7B14\u8BB0\u90FD\u8981\u65B0\u5EFA");
    const docTitles = docxNodes(fake3).map((node) => node.title).sort();
    ok(docTitles.includes("MyPapers (note)"), `\u7B14\u8BB0\u6807\u9898\u5E94\u52A0\u540E\u7F00\u907F\u514D\u4E0E\u76EE\u5F55\u649E\u540D\uFF1A${docTitles.join(" / ")}`);
    eq(docTitles.includes("MyPapers"), true, "\u76EE\u5F55\u5BB9\u5668\u4ECD\u7136\u53EB MyPapers");
    eq(ch.settings.state.docRecords["MyPapers.md"]?.documentTitle, "MyPapers (note)", "\u6620\u5C04\u91CC\u8981\u8BB0\u4F4F\u6539\u8FC7\u7684\u6807\u9898");
    const second = await runDocRound(ch, "\u540C\u540D\u51B2\u7A81\u7B2C 2 \u8F6E");
    eq(nonSkipCount(second.result.plan), 0, "\u91CD\u8DD1\u5FC5\u987B\u5168\u90E8 skip\uFF08(note) \u6807\u9898\u4E0D\u80FD\u53D8\u6210\u65B0\u6587\u6863\uFF09");
    eq(second.delta.docsCreate + second.delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    eq(second.result.plan.items.length, 2, "\u4E0D\u8BE5\u591A\u51FA\u8BA1\u5212\u9879\uFF08\u8FDC\u7AEF (note) \u6587\u6863\u4E0D\u80FD\u88AB\u5F53\u6210\u65B0\u7B14\u8BB0\uFF09");
    eq(docxNodes(fake3).length, 4, "\u8FDC\u7AEF\u8282\u70B9\u6570\u4E0D\u8BE5\u53D8\uFF082 \u76EE\u5F55 + 2 \u6587\u6863\uFF09");
    return `\u6587\u6863\u6807\u9898\u300CMyPapers (note)\u300D\u4E0E\u76EE\u5F55\u300CMyPapers\u300D\u533A\u5206\u5F00\uFF0C\u91CD\u8DD1 skip=${second.result.plan.counts.skip}\u30010 \u5199\u8BF7\u6C42`;
  });
  await scenario("24 \u6587\u6863\u6A21\u5F0F\uFF1A\u6241\u5E73\u6A21\u5F0F\uFF08\u6807\u9898\u7F16\u7801\u8DEF\u5F84\uFF09\u5F80\u8FD4\u7A33\u5B9A", async () => {
    const flatRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-flat");
    writeDocVault(flatRoot, { "Notes/A.md": "A \u6B63\u6587\u3002\n", "\u6839.md": "\u6839\u6B63\u6587\u3002\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const fh = createDocHarness(fake3, flatRoot, { folderMode: "flat", flatSeparator: "__" });
    const first = await runDocRound(fh, "\u6241\u5E73\u6A21\u5F0F\u7B2C 1 \u8F6E");
    eq(first.result.plan.counts["create-remote"] ?? 0, 2, "create-remote \u6570\u91CF");
    const titles = docxNodes(fake3).map((node) => node.title).sort();
    eq(titles.join("|"), ["Notes__A", "\u6839", import_node_path.default.basename(flatRoot)].sort().join("|"), "\u6241\u5E73\u6A21\u5F0F\u7684\u6587\u6863\u6807\u9898\u5E94\u7F16\u7801\u8DEF\u5F84");
    eq(fake3.nodeCreations.length, 1, "\u6241\u5E73\u6A21\u5F0F\u53EA\u8BE5\u5EFA\u5B58\u653E\u6839\u76EE\u5F55\u7B14\u8BB0\u7684\u90A3\u4E00\u4E2A\u9875\u9762");
    const second = await runDocRound(fh, "\u6241\u5E73\u6A21\u5F0F\u7B2C 2 \u8F6E");
    eq(nonSkipCount(second.result.plan), 0, "\u91CD\u8DD1\u5168\u90E8 skip");
    eq(second.delta.docsCreate + second.delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    eq(fh.settings.state.docRecords["Notes/A.md"]?.documentTitle, "Notes__A", "\u6620\u5C04\u91CC\u7684\u6807\u9898");
    return `\u6807\u9898\u7F16\u7801 Notes/A.md \u2192 Notes__A\uFF0C\u91CD\u8DD1 skip=${second.result.plan.counts.skip}\u30010 \u5199\u8BF7\u6C42`;
  });
  await scenario("25 \u6587\u6863\u6A21\u5F0F\uFF1A\u5355\u8FB9\u5220\u9664\u53EA\u63D0\u793A\uFF08recreate \u5F00\u5173\u53EA\u5F71\u54CD\u8FDC\u7AEF\u91CD\u5EFA\uFF09", async () => {
    const delRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-delete");
    writeDocVault(delRoot, { "A.md": "A \u6B63\u6587\u3002\n", "B.md": "B \u6B63\u6587\u3002\n", "C.md": "C \u6B63\u6587\u3002\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, delRoot);
    await runDocRound(h2, "\u5220\u9664\u7B2C 1 \u8F6E\uFF1A\u5EFA\u4E09\u7BC7");
    const recordA = h2.settings.state.docRecords["A.md"];
    const recordB = h2.settings.state.docRecords["B.md"];
    ok(recordA && recordB, "\u7F3A\u5C11\u6620\u5C04");
    const nodeBCount = docxNodes(fake3).length;
    fake3.removeDocumentNode(recordA.documentId);
    import_node_fs.default.rmSync(import_node_path.default.join(delRoot, "B.md"));
    const { result, delta } = await runDocRound(h2, "\u5220\u9664\u7B2C 2 \u8F6E\uFF1A\u8FDC\u7AEF\u5220\u4E00\u7BC7\u3001\u672C\u5730\u5220\u4E00\u7BC7");
    eq(result.plan.counts["remote-deleted"] ?? 0, 1, "\u8FDC\u7AEF\u5DF2\u5220\u9664\u7684\u6570\u91CF");
    eq(result.plan.counts["local-deleted"] ?? 0, 1, "\u672C\u5730\u5DF2\u5220\u9664\u7684\u6570\u91CF");
    eq(result.plan.counts.skip ?? 0, 1, "\u6CA1\u52A8\u8FC7\u7684\u90A3\u7BC7\u5E94\u8BE5 skip");
    eq(delta.docsCreate + delta.docsUpdate, 0, "\u53EA\u63D0\u793A\u4E0D\u4F20\u64AD\uFF0C0 \u6B21\u5199\u8BF7\u6C42");
    ok(import_node_fs.default.existsSync(import_node_path.default.join(delRoot, "A.md")), "\u8FDC\u7AEF\u5220\u4E86\u4E0D\u80FD\u81EA\u52A8\u5220\u672C\u5730");
    eq(docxNodesOf(fake3, "B").length, 1, "\u672C\u5730\u5220\u4E86\u4E0D\u80FD\u81EA\u52A8\u5220\u8FDC\u7AEF");
    eq(docxNodes(fake3).length, nodeBCount - 1, "\u8FDC\u7AEF\u5C11\u4E86\u4E00\u4E2A\u6587\u6863\u8282\u70B9");
    ok(h2.settings.state.docRecords["B.md"], "\u672C\u5730\u5DF2\u5220\u9664\u7684\u7B14\u8BB0\u4ECD\u4FDD\u7559\u6620\u5C04\uFF08\u5220\u9664\u4E0D\u4F20\u64AD\uFF0C\u5C06\u6765\u6062\u590D\u8FD8\u80FD\u5BF9\u4E0A\uFF09");
    h2.settings.recreateRemoteIfDeleted = true;
    const flagged = await runDocRound(h2, "\u5220\u9664\u7B2C 3 \u8F6E\uFF1A\u6253\u5F00\u91CD\u5EFA\u5F00\u5173\u4F46\u672C\u5730\u6CA1\u6539\u8FC7");
    eq(flagged.result.plan.counts["remote-deleted"] ?? 0, 1, "\u672C\u5730\u6CA1\u6539\u8FC7\u5C31\u4E0D\u91CD\u5EFA\uFF08\u4E0E md \u6A21\u5F0F\u540C\u4E00\u5957\u8BED\u4E49\uFF09");
    eq(flagged.delta.docsCreate, 0, "\u4E0D\u8BE5\u5199");
    writeVaultFile("A.md", "A \u6B63\u6587\u3002\n\u672C\u5730\u53C8\u6539\u4E86\u3002\n", delRoot);
    const recreated = await runDocRound(h2, "\u5220\u9664\u7B2C 4 \u8F6E\uFF1A\u672C\u5730\u6709\u6539\u52A8 + \u91CD\u5EFA\u5F00\u5173");
    eq(recreated.result.plan.counts["create-remote"] ?? 0, 1, "A \u5E94\u8BE5\u6309\u8BBE\u7F6E\u91CD\u65B0\u4E0A\u4F20");
    eq(recreated.delta.docsCreate, 1, "\u91CD\u5EFA 1 \u7BC7\u6587\u6863");
    eq(recreated.delta.move, 1, "\u91CD\u5EFA\u540E\u8981 move \u56DE\u77E5\u8BC6\u5E93");
    ok(h2.settings.state.docRecords["A.md"].documentId !== recordA.documentId, "\u91CD\u5EFA\u540E documentId \u5E94\u8BE5\u53D8\u65B0\u7684");
    return "\u8FDC\u7AEF\u5220\u2192remote-deleted\uFF08\u672C\u5730\u4FDD\u7559\uFF09\u3001\u672C\u5730\u5220\u2192local-deleted\uFF08\u8FDC\u7AEF\u4FDD\u7559\uFF09\u30010 \u5199\u8BF7\u6C42\uFF1B\u6253\u5F00\u91CD\u5EFA\u5F00\u5173\u540E create-remote=1 \u5E76\u91CD\u65B0 move";
  });
  await scenario("26 \u6587\u6863\u6A21\u5F0F\uFF1A\u76EE\u6807/\u8BB0\u5F55\u4E0E\u65B0\u76EE\u6807\u4E0D\u7B26 \u2192 \u6309\u9996\u6B21\u5BF9\u63A5\u5224\u5B9A\uFF08\u4E0D\u8986\u76D6\u3001\u4E0D\u91CD\u590D\u5EFA\uFF09", async () => {
    const adoptRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-adopt");
    writeDocVault(adoptRoot, { "A.md": "A \u6B63\u6587\u3002\n", "B.md": "B \u6B63\u6587\u3002\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, adoptRoot);
    await runDocRound(h2, "\u5BF9\u63A5\u7B2C 1 \u8F6E\uFF1A\u5EFA\u4E24\u7BC7");
    const nodesBefore = docxNodes(fake3).length;
    h2.settings.state.target = { spaceId: SPACE_ID, rootNodeToken: "", syncMode: "md" };
    const adopt = await runDocRound(h2, "\u5BF9\u63A5\u7B2C 2 \u8F6E\uFF1A\u6A21\u5F0F\u6807\u8BB0\u4E0D\u7B26");
    eq(adopt.result.plan.counts.link ?? 0, 2, "\u5185\u5BB9\u4E00\u81F4\u7684\u4E24\u7BC7\u5E94\u8BE5\u53EA\u5EFA\u7ACB\u6620\u5C04");
    eq(nonSkipCount(adopt.result.plan), 2, "\u4E0D\u8BE5\u51FA\u73B0 create-remote/push");
    eq(adopt.delta.docsCreate + adopt.delta.docsUpdate + adopt.delta.move + adopt.delta.nodeCreate, 0, "\u4E0D\u8BE5\u6709\u4EFB\u4F55\u5199\u64CD\u4F5C");
    eq(docxNodes(fake3).length, nodesBefore, "\u8FDC\u7AEF\u4E0D\u8BE5\u591A\u51FA\u8282\u70B9");
    ok(h2.logs.warns.some((line) => line.includes("\u540C\u6B65\u76EE\u6807\u6216\u6A21\u5F0F\u5DF2\u53D8\u66F4")), `\u5E94\u6709\u76EE\u6807\u53D8\u66F4\u63D0\u793A\uFF1A${h2.logs.warns.join(" / ")}`);
    h2.settings.state.target = { spaceId: SPACE_ID, rootNodeToken: "", syncMode: "md" };
    writeVaultFile("A.md", "\u672C\u5730\u6539\u6210\u4E86\u5B8C\u5168\u4E0D\u540C\u7684\u5185\u5BB9\u3002\n", adoptRoot);
    const copiesBefore = listConflictCopies(adoptRoot).length;
    const clash = await runDocRound(h2, "\u5BF9\u63A5\u7B2C 3 \u8F6E\uFF1A\u76EE\u6807\u4E0D\u7B26\u4E14\u5185\u5BB9\u4E0D\u540C");
    eq(clash.result.plan.counts.conflict ?? 0, 1, "\u5185\u5BB9\u4E0D\u540C\u7684\u90A3\u7BC7\u5E94\u5224\u51B2\u7A81");
    eq(clash.result.plan.counts.link ?? 0, 1, "\u5185\u5BB9\u76F8\u540C\u7684\u53E6\u4E00\u7BC7\u53EA\u5EFA\u7ACB\u6620\u5C04");
    eq(clash.delta.docsCreate + clash.delta.docsUpdate + clash.delta.move + clash.delta.nodeCreate, 0, "\u4E0D\u8BE5\u6709\u4EFB\u4F55\u5199\u64CD\u4F5C");
    eq(readVaultFile("A.md", adoptRoot), "\u672C\u5730\u6539\u6210\u4E86\u5B8C\u5168\u4E0D\u540C\u7684\u5185\u5BB9\u3002\n", "\u51B2\u7A81\u65F6\u672C\u5730\u4E0D\u52A8");
    eq(listConflictCopies(adoptRoot).length - copiesBefore, 1, "\u5E94\u751F\u6210\u51B2\u7A81\u526F\u672C");
    eq(docxNodes(fake3).length, nodesBefore, "\u8FDC\u7AEF\u4E0D\u8BE5\u591A\u51FA\u91CD\u590D\u6587\u6863");
    return "target \u6A21\u5F0F\u6807\u8BB0\u4E0D\u7B26 \u2192 \u6E05\u7A7A\u6587\u6863\u6620\u5C04\u8868\u5E76\u6309\u9996\u6B21\u5BF9\u63A5\u5224\u5B9A\uFF1A\u5185\u5BB9\u4E00\u81F4 link\u3001\u5185\u5BB9\u4E0D\u540C conflict\uFF0C\u4E24\u6B21\u90FD 0 \u5199\u64CD\u4F5C\u3001\u65E0\u91CD\u590D\u6587\u6863";
  });
  const mdDelRoot = import_node_path.default.join(TMP_ROOT, "vault-md-delete");
  writeDocVault(mdDelRoot, {
    "A.md": "# A\nA \u7684\u6B63\u6587\u3002\n",
    "B.md": "# B\nB \u7684\u6B63\u6587\u3002\n",
    "C.md": "# C\nC \u7684\u6B63\u6587\u3002\n"
  });
  const mdDelFake = new FakeFeishu();
  __setRequestUrlHandler(mdDelFake.handler);
  const mdh = createHarness(mdDelFake, { vaultRoot: mdDelRoot, settings: { spaceId: SPACE_ID } });
  deleteFakes.push({ label: "md \u5220\u9664\u4F20\u64AD", fake: mdDelFake });
  await scenario("27 \u5220\u9664\u4F20\u64AD\uFF08md \u6A21\u5F0F\uFF09\uFF1A\u5F00\u5173\u5173\u95ED\u65F6\u672C\u5730\u5220\u9664\u53EA\u63D0\u793A\u30010 \u6B21 DELETE", async () => {
    const first = await runRound(mdh, "\u5220\u9664\u7B2C 1 \u8F6E\uFF1A\u5EFA\u4E09\u7BC7", { mode: "both" });
    eq(first.plan.counts["create-remote"] ?? 0, 3, "\u9996\u8F6E create-remote \u6570\u91CF");
    const recordB = mdh.settings.state.records["B.md"];
    ok(recordB, "\u7F3A\u5C11 B \u7684\u6620\u5C04");
    import_node_fs.default.rmSync(import_node_path.default.join(mdDelRoot, "B.md"));
    const round = await runRound(mdh, "\u5220\u9664\u7B2C 2 \u8F6E\uFF1A\u672C\u5730\u5220\u4E86 B.md", { mode: "both" });
    eq(round.plan.counts["local-deleted"] ?? 0, 1, "local-deleted \u6570\u91CF");
    eq(round.plan.counts["delete-remote"] ?? 0, 0, "\u9ED8\u8BA4\u4E0D\u8BE5\u51FA\u73B0 delete-remote");
    eq(round.delta.deleteFile, 0, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(mdh.settings.state.records["B.md"]?.fileToken, recordB.fileToken, "\u9ED8\u8BA4\u5173\u95ED\u65F6\u5FC5\u987B\u4FDD\u7559\u6620\u5C04");
    eq(mdDelFake.remoteText("B.md"), "# B\nB \u7684\u6B63\u6587\u3002\n", "\u8FDC\u7AEF\u6587\u4EF6\u4E0D\u8BE5\u88AB\u5220");
    eq(round.report.filter((entry) => entry.action === "delete-remote").length, 0, "\u62A5\u544A\u91CC\u4E0D\u8BE5\u6709\u5220\u9664\u52A8\u4F5C");
    return `local-deleted=1\u3001DELETE=0\u3001\u6620\u5C04\u4FDD\u7559\u3001\u8FDC\u7AEF\u6587\u4EF6\u8FD8\u5728\uFF08\u9ED8\u8BA4\u884C\u4E3A\u4E0E\u6539\u4E4B\u524D\u4E00\u81F4\uFF09`;
  });
  await scenario("28 \u5220\u9664\u4F20\u64AD\uFF08md \u6A21\u5F0F\uFF09\uFF1A\u6253\u5F00\u540E \u672C\u5730\u5220\u9664 \u2192 \u6070\u597D 1 \u6B21 DELETE(type=file)", async () => {
    const recordB = mdh.settings.state.records["B.md"];
    ok(recordB, "\u4E0A\u4E00\u8F6E\u5E94\u4FDD\u7559 B \u7684\u6620\u5C04");
    const tokenB = recordB.fileToken;
    mdh.settings.propagateLocalDelete = true;
    const previewAll = await mdh.engine.run({ mode: "both", dryRun: true });
    eq(previewAll.plan.counts["delete-remote"] ?? 0, 1, "\u9884\u6F14\u91CC\u5E94\u80FD\u770B\u5230 delete-remote");
    eq(childItems(previewAll.plan, "delete-remote").join("|"), "B.md", "\u9884\u6F14\u91CC\u88AB\u5220\u7684 relPath");
    eq(mdh.fake.counters.deleteFile, 0, "\u9884\u6F14\u7EDD\u4E0D\u6267\u884C\u5220\u9664");
    const previewPull = await mdh.engine.run({ mode: "pull", dryRun: true });
    eq(previewPull.plan.counts["delete-remote"] ?? 0, 0, "\u53EA\u62C9\u53D6\u6A21\u5F0F\u4E0D\u8BE5\u5220\u8FDC\u7AEF");
    const previewPush = await mdh.engine.run({ mode: "push", dryRun: true });
    eq(previewPush.plan.counts["delete-remote"] ?? 0, 1, "\u53EA\u63A8\u9001\u6A21\u5F0F\u5E94\u4FDD\u7559\u5220\u9664\u8FDC\u7AEF");
    eq(mdh.fake.counters.deleteFile, 0, "\u4E09\u6B21\u9884\u6F14\u90FD\u4E0D\u8BE5\u6709 DELETE");
    const round = await runRound(mdh, "\u5220\u9664\u7B2C 3 \u8F6E\uFF1A\u6253\u5F00\u5220\u9664\u4F20\u64AD", { mode: "both" });
    eq(round.plan.counts["delete-remote"] ?? 0, 1, "delete-remote \u6570\u91CF");
    eq(childItems(round.plan, "delete-remote").join("|"), "B.md", "\u88AB\u5220\u7684 relPath");
    eq(round.plan.counts["local-deleted"] ?? 0, 0, "\u6253\u5F00\u540E\u4E0D\u8BE5\u8FD8\u662F\u300C\u4EC5\u63D0\u793A\u300D");
    eq(round.delta.deleteFile, 1, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(mdDelFake.deleteRequests.length, 1, "DELETE \u8BF7\u6C42\u6570");
    eq(mdDelFake.deleteRequests[0].token, tokenB, "DELETE \u7684 token \u5FC5\u987B\u662F\u8BE5\u6587\u4EF6\u7684 file_token");
    eq(mdDelFake.deleteRequests[0].type, "file", "DELETE \u7684 type");
    eq(mdh.settings.state.records["B.md"], void 0, "\u6210\u529F\u540E\u8981\u6E05\u6389\u6620\u5C04");
    eq(mdDelFake.files.has(tokenB), false, "\u8FDC\u7AEF\u6587\u4EF6\u5E94\u5DF2\u6D88\u5931");
    eq(mdDelFake.fileNodeAt("B.md"), void 0, "\u8FDC\u7AEF\u8282\u70B9\u5E94\u5DF2\u6D88\u5931");
    const entry = round.report.find((item3) => item3.action === "delete-remote");
    eq(entry?.ok, true, "\u5220\u9664\u5E94\u6210\u529F");
    ok((entry?.message ?? "").includes("\u56DE\u6536\u7AD9"), `\u62A5\u544A\u8981\u5199\u6E05\u5220\u9664\u4E0E\u53EF\u6062\u590D\uFF1A${entry?.message ?? ""}`);
    const next = await runRound(mdh, "\u5220\u9664\u7B2C 4 \u8F6E\uFF1A\u5220\u5B8C\u91CD\u8DD1", { mode: "both" });
    eq(next.plan.items.some((item3) => item3.relPath === "B.md"), false, "\u91CD\u8DD1\u4E0D\u8BE5\u518D\u51FA\u73B0 B.md \u7684\u6761\u76EE");
    eq(next.delta.deleteFile, 0, "\u4E0D\u8BE5\u91CD\u590D\u5220\u9664");
    return `delete-remote=1\u3001DELETE=1\uFF08type=file\u3001token=${tokenB}\uFF09\u3001\u6620\u5C04\u6E05\u9664\u3001\u8FDC\u7AEF\u6587\u4EF6\u4E0E\u8282\u70B9\u6D88\u5931\u3001\u91CD\u8DD1\u65E0\u6B8B\u7559`;
  });
  await scenario("29 \u5220\u9664\u4F20\u64AD\uFF08md \u6A21\u5F0F\uFF09\uFF1A\u672C\u5730\u5220\u9664\u4F46\u8FDC\u7AEF\u88AB\u6539\u8FC7 \u2192 \u51B2\u7A81\u30010 \u6B21 DELETE", async () => {
    const recordC = mdh.settings.state.records["C.md"];
    ok(recordC, "\u7F3A\u5C11 C \u7684\u6620\u5C04");
    const copiesBefore = listConflictCopies(mdDelRoot).length;
    mdDelFake.editRemote("C.md", "# C\n\u8FDC\u7AEF\u6539\u8FC7\u7684\u6B63\u6587\u3002\n");
    import_node_fs.default.rmSync(import_node_path.default.join(mdDelRoot, "C.md"));
    const round = await runRound(mdh, "\u5220\u9664\u7B2C 5 \u8F6E\uFF1A\u672C\u5730\u5220 C\u3001\u8FDC\u7AEF\u6539 C", { mode: "both" });
    eq(round.plan.counts.conflict ?? 0, 1, "conflict \u6570\u91CF");
    eq(round.plan.counts["delete-remote"] ?? 0, 0, "\u8FDC\u7AEF\u88AB\u6539\u8FC7\u65F6\u7EDD\u4E0D\u80FD\u5220");
    eq(round.delta.deleteFile, 0, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(mdDelFake.remoteText("C.md"), "# C\n\u8FDC\u7AEF\u6539\u8FC7\u7684\u6B63\u6587\u3002\n", "\u8FDC\u7AEF\u6587\u4EF6\u5FC5\u987B\u4FDD\u7559");
    eq(listConflictCopies(mdDelRoot).length - copiesBefore, 1, "\u5E94\u751F\u6210\u51B2\u7A81\u526F\u672C");
    return `conflict=1\u3001DELETE=0\uFF0C\u8FDC\u7AEF\u4FEE\u6539\u4FDD\u7559\u4E3A ${listConflictCopies(mdDelRoot).length} \u4E2A\u51B2\u7A81\u526F\u672C\u4E4B\u4E00`;
  });
  await scenario("30 \u5220\u9664\u4F20\u64AD\uFF08md \u6A21\u5F0F\uFF09\uFF1A\u6392\u9664\u89C4\u5219\u547D\u4E2D\u7684\u8DEF\u5F84\u4E0D\u89E6\u53D1\u8FDC\u7AEF\u5220\u9664", async () => {
    import_node_fs.default.mkdirSync(import_node_path.default.join(mdDelRoot, "Excluded"), { recursive: true });
    writeVaultFile("Excluded/E.md", "# E\nE \u7684\u6B63\u6587\u3002\n", mdDelRoot);
    const pushed = await runRound(mdh, "\u5220\u9664\u7B2C 6 \u8F6E\uFF1A\u5148\u4F20\u4E00\u7BC7 E.md", { mode: "both" });
    eq(pushed.plan.counts["create-remote"] ?? 0, 1, "E \u5E94\u4E0A\u4F20");
    const recordE = mdh.settings.state.records["Excluded/E.md"];
    ok(recordE, "\u7F3A\u5C11 E \u7684\u6620\u5C04");
    const tokenE = recordE.fileToken;
    mdh.settings.excludePatterns = ".trash/**\nExcluded/**";
    import_node_fs.default.rmSync(import_node_path.default.join(mdDelRoot, "Excluded/E.md"));
    const round = await runRound(mdh, "\u5220\u9664\u7B2C 7 \u8F6E\uFF1AE \u88AB\u6392\u9664\u89C4\u5219\u547D\u4E2D\u4E14\u672C\u5730\u5DF2\u5220", { mode: "both" });
    eq(round.plan.items.some((item3) => item3.relPath === "Excluded/E.md"), false, "\u6392\u9664\u547D\u4E2D\u7684\u8DEF\u5F84\u4E0D\u8BE5\u51FA\u73B0\u5728\u8BA1\u5212\u91CC");
    eq(round.plan.counts["delete-remote"] ?? 0, 0, "delete-remote \u6570\u91CF");
    eq(round.plan.counts["local-deleted"] ?? 0, 0, "\u4E5F\u4E0D\u8BE5\u6DF7\u8FDB\u300C\u4EC5\u63D0\u793A\u300D");
    eq(round.delta.deleteFile, 0, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(mdDelFake.files.has(tokenE), true, "\u6392\u9664\u547D\u4E2D\u7684\u8FDC\u7AEF\u6587\u4EF6\u5FC5\u987B\u4FDD\u7559");
    return `\u6392\u9664\u547D\u4E2D\uFF1A\u8BA1\u5212\u91CC\u6CA1\u6709\u8BE5\u6761\u76EE\u3001DELETE=0\u3001\u8FDC\u7AEF\u6587\u4EF6\uFF08${tokenE}\uFF09\u5B8C\u597D`;
  });
  await scenario("31 \u5220\u9664\u4F20\u64AD\uFF08md \u6A21\u5F0F\uFF09\uFF1A\u8FDC\u7AEF\u5220\u9664 \u2192 delete-local \u79FB\u8FDB .trash", async () => {
    writeVaultFile("F.md", "# F\nF \u7684\u6B63\u6587\u3002\n", mdDelRoot);
    await runRound(mdh, "\u5220\u9664\u7B2C 8 \u8F6E\uFF1A\u5148\u4F20\u4E00\u7BC7 F.md", { mode: "both" });
    ok(mdh.settings.state.records["F.md"], "\u7F3A\u5C11 F \u7684\u6620\u5C04");
    mdDelFake.removeRemoteFile("F.md");
    const closed = await runRound(mdh, "\u5220\u9664\u7B2C 9 \u8F6E\uFF1A\u8FDC\u7AEF\u5220 F\uFF08\u5F00\u5173\u5173\u95ED\uFF09", { mode: "both" });
    eq(closed.plan.counts["remote-deleted"] ?? 0, 1, "\u5173\u95ED\u65F6\u4ECD\u662F remote-deleted");
    eq(closed.plan.counts["delete-local"] ?? 0, 0, "\u5173\u95ED\u65F6\u4E0D\u8BE5\u6709 delete-local");
    eq(import_node_fs.default.existsSync(import_node_path.default.join(mdDelRoot, "F.md")), true, "\u5173\u95ED\u65F6\u672C\u5730\u6587\u4EF6\u5FC5\u987B\u8FD8\u5728");
    eq(mdh.vault.trashed.length, 0, "\u5173\u95ED\u65F6\u4E0D\u5E94\u8C03\u7528 trash");
    mdh.settings.propagateRemoteDelete = true;
    const round = await runRound(mdh, "\u5220\u9664\u7B2C 10 \u8F6E\uFF1A\u8FDC\u7AEF\u5220 F\uFF08\u5F00\u5173\u6253\u5F00\uFF09", { mode: "both" });
    eq(round.plan.counts["delete-local"] ?? 0, 1, "delete-local \u6570\u91CF");
    eq(childItems(round.plan, "delete-local").join("|"), "F.md", "\u88AB\u5220\u7684 relPath");
    eq(import_node_fs.default.existsSync(import_node_path.default.join(mdDelRoot, "F.md")), false, "\u672C\u5730\u6587\u4EF6\u5E94\u5DF2\u79FB\u8D70");
    eq(mdh.vault.trashed.join("|"), "F.md", "\u5E94\u901A\u8FC7 vault.trash \u79FB\u8D70");
    eq(import_node_fs.default.existsSync(import_node_path.default.join(mdDelRoot, ".trash/F.md")), true, "\u6587\u4EF6\u5E94\u8FDB\u4E86 .trash\uFF08\u4E0D\u662F\u6C38\u4E45\u5220\u9664\uFF09");
    eq(mdh.settings.state.records["F.md"], void 0, "\u6210\u529F\u540E\u8981\u6E05\u6389\u6620\u5C04");
    const next = await runRound(mdh, "\u5220\u9664\u7B2C 11 \u8F6E\uFF1A\u5220\u5B8C\u91CD\u8DD1", { mode: "both" });
    eq(next.plan.items.some((item3) => item3.relPath === "F.md"), false, "\u91CD\u8DD1\u4E0D\u8BE5\u518D\u51FA\u73B0 F.md \u7684\u6761\u76EE");
    return `\u5173\u95ED\u65F6 remote-deleted \u4E14\u672C\u5730\u4FDD\u7559\uFF1B\u6253\u5F00\u540E delete-local=1\u3001\u6587\u4EF6\u8FDB .trash\u3001\u6620\u5C04\u6E05\u9664\u3001\u91CD\u8DD1\u65E0\u6B8B\u7559`;
  });
  await scenario("32 \u5220\u9664\u4F20\u64AD\uFF08md \u6A21\u5F0F\uFF09\uFF1A\u5220\u9664\u5931\u8D25\u65F6\u4FDD\u7559\u6620\u5C04\u5E76\u4E0B\u6B21\u91CD\u8BD5", async () => {
    writeVaultFile("G.md", "# G\nG \u7684\u6B63\u6587\u3002\n", mdDelRoot);
    await runRound(mdh, "\u5220\u9664\u7B2C 12 \u8F6E\uFF1A\u5148\u4F20\u4E00\u7BC7 G.md", { mode: "both" });
    const recordG = mdh.settings.state.records["G.md"];
    ok(recordG, "\u7F3A\u5C11 G \u7684\u6620\u5C04");
    import_node_fs.default.rmSync(import_node_path.default.join(mdDelRoot, "G.md"));
    mdDelFake.rejectDeletes = true;
    const failed = await runRound(mdh, "\u5220\u9664\u7B2C 13 \u8F6E\uFF1A\u5220\u9664\u88AB\u62D2", { mode: "both" });
    const entry = failed.report.find((item3) => item3.action === "delete-remote");
    eq(entry?.ok, false, "\u5220\u9664\u5931\u8D25\u8981\u5982\u5B9E\u62A5\u544A");
    ok((entry?.message ?? "").includes("code=1061004"), `\u8981\u5E26 code\uFF1A${entry?.message ?? ""}`);
    ok((entry?.message ?? "").includes("log_id="), `\u8981\u5E26 log_id\uFF1A${entry?.message ?? ""}`);
    eq(mdh.settings.state.records["G.md"]?.fileToken, recordG.fileToken, "\u5931\u8D25\u5FC5\u987B\u4FDD\u7559\u6620\u5C04");
    eq(mdDelFake.files.has(recordG.fileToken), true, "\u5931\u8D25\u65F6\u8FDC\u7AEF\u6587\u4EF6\u8FD8\u5728");
    mdDelFake.rejectDeletes = false;
    const retried = await runRound(mdh, "\u5220\u9664\u7B2C 14 \u8F6E\uFF1A\u6062\u590D\u540E\u91CD\u8BD5", { mode: "both" });
    eq(retried.plan.counts["delete-remote"] ?? 0, 1, "\u4E0B\u6B21\u540C\u6B65\u5E94\u91CD\u8BD5\u5220\u9664");
    eq(retried.report.find((item3) => item3.action === "delete-remote")?.ok, true, "\u91CD\u8BD5\u5E94\u6210\u529F");
    eq(mdh.settings.state.records["G.md"], void 0, "\u6210\u529F\u540E\u6E05\u6389\u6620\u5C04");
    return "\u5220\u9664\u5931\u8D25 \u2192 \u62A5\u544A\u5E26 code/log_id\u3001\u6620\u5C04\u4FDD\u7559\u3001\u8FDC\u7AEF\u672A\u52A8\uFF1B\u6062\u590D\u540E\u4E0B\u4E00\u8F6E\u81EA\u52A8\u91CD\u8BD5\u6210\u529F";
  });
  const docDelRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-delete-prop");
  writeDocVault(docDelRoot, {
    "A.md": "A \u7684\u6B63\u6587\u3002\n",
    "B.md": "B \u7684\u6B63\u6587\u3002\n",
    "C.md": "C \u7684\u6B63\u6587\u3002\n"
  });
  const docDelFake = new FakeFeishu();
  __setRequestUrlHandler(docDelFake.handler);
  const ddh = createDocHarness(docDelFake, docDelRoot, { rootNodeToken: ROOT_NODE });
  await scenario("33 \u5220\u9664\u4F20\u64AD\uFF08\u6587\u6863\u6A21\u5F0F\uFF09\uFF1A\u5F00\u5173\u5173\u95ED\u65F6\u672C\u5730\u5220\u9664\u53EA\u63D0\u793A\u30010 \u6B21 DELETE", async () => {
    const first = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 1 \u8F6E\uFF1A\u5EFA\u4E09\u7BC7");
    eq(first.result.plan.counts["create-remote"] ?? 0, 3, "\u9996\u8F6E create-remote \u6570\u91CF");
    const recordB = ddh.settings.state.docRecords["B.md"];
    ok(recordB, "\u7F3A\u5C11 B \u7684\u6620\u5C04");
    import_node_fs.default.rmSync(import_node_path.default.join(docDelRoot, "B.md"));
    const round = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 2 \u8F6E\uFF1A\u672C\u5730\u5220\u4E86 B.md");
    eq(round.result.plan.counts["local-deleted"] ?? 0, 1, "local-deleted \u6570\u91CF");
    eq(round.result.plan.counts["delete-remote"] ?? 0, 0, "\u9ED8\u8BA4\u4E0D\u8BE5\u51FA\u73B0 delete-remote");
    eq(round.delta.deleteFile, 0, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(ddh.settings.state.docRecords["B.md"]?.documentId, recordB.documentId, "\u9ED8\u8BA4\u5173\u95ED\u65F6\u5FC5\u987B\u4FDD\u7559\u6620\u5C04");
    eq(docDelFake.docContent(recordB.documentId), "<title>B</title>\nB \u7684\u6B63\u6587\u3002\n", "\u8FDC\u7AEF\u6587\u6863\u4E0D\u8BE5\u88AB\u5220");
    return "local-deleted=1\u3001DELETE=0\u3001\u6620\u5C04\u4FDD\u7559\u3001\u8FDC\u7AEF\u6587\u6863\u8FD8\u5728";
  });
  await scenario("34 \u5220\u9664\u4F20\u64AD\uFF08\u6587\u6863\u6A21\u5F0F\uFF09\uFF1A\u6253\u5F00\u540E \u672C\u5730\u5220\u9664 \u2192 \u6070\u597D 1 \u6B21 DELETE(type=docx)", async () => {
    const recordB = ddh.settings.state.docRecords["B.md"];
    ok(recordB, "\u4E0A\u4E00\u8F6E\u5E94\u4FDD\u7559 B \u7684\u6620\u5C04");
    const documentId2 = recordB.documentId;
    ddh.settings.propagateLocalDelete = true;
    const previewAll = await ddh.engine.run({ mode: "both", dryRun: true });
    eq(previewAll.plan.counts["delete-remote"] ?? 0, 1, "\u9884\u6F14\u91CC\u5E94\u80FD\u770B\u5230 delete-remote");
    eq(ddh.fake.counters.deleteFile, 0, "\u9884\u6F14\u7EDD\u4E0D\u6267\u884C\u5220\u9664");
    const previewPull = await ddh.engine.run({ mode: "pull", dryRun: true });
    eq(previewPull.plan.counts["delete-remote"] ?? 0, 0, "\u53EA\u62C9\u53D6\u6A21\u5F0F\u4E0D\u8BE5\u5220\u8FDC\u7AEF");
    const previewPush = await ddh.engine.run({ mode: "push", dryRun: true });
    eq(previewPush.plan.counts["delete-remote"] ?? 0, 1, "\u53EA\u63A8\u9001\u6A21\u5F0F\u5E94\u4FDD\u7559\u5220\u9664\u8FDC\u7AEF");
    eq(ddh.fake.counters.deleteFile, 0, "\u4E09\u6B21\u9884\u6F14\u90FD\u4E0D\u8BE5\u6709 DELETE");
    const round = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 3 \u8F6E\uFF1A\u6253\u5F00\u5220\u9664\u4F20\u64AD");
    eq(round.result.plan.counts["delete-remote"] ?? 0, 1, "delete-remote \u6570\u91CF");
    eq(childItems(round.result.plan, "delete-remote").join("|"), "B.md", "\u88AB\u5220\u7684 relPath");
    eq(round.delta.deleteFile, 1, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(docDelFake.deleteRequests.length, 1, "DELETE \u8BF7\u6C42\u6570");
    eq(docDelFake.deleteRequests[0].token, documentId2, "DELETE \u7684 token \u5FC5\u987B\u662F\u8BE5\u6587\u6863\u7684 document_id");
    eq(docDelFake.deleteRequests[0].type, "docx", "DELETE \u7684 type");
    eq(ddh.settings.state.docRecords["B.md"], void 0, "\u6210\u529F\u540E\u8981\u6E05\u6389\u6620\u5C04");
    eq(docDelFake.documents.has(documentId2), false, "\u8FDC\u7AEF\u6587\u6863\u5E94\u5DF2\u6D88\u5931");
    eq(docxNodesOf(docDelFake, "B").length, 0, "\u8FDC\u7AEF\u8282\u70B9\u5E94\u5DF2\u6D88\u5931");
    const entry = round.result.report.find((item3) => item3.action === "delete-remote");
    eq(entry?.ok, true, "\u5220\u9664\u5E94\u6210\u529F");
    ok((entry?.message ?? "").includes("\u56DE\u6536\u7AD9"), `\u62A5\u544A\u8981\u5199\u6E05\u5220\u9664\u4E0E\u53EF\u6062\u590D\uFF1A${entry?.message ?? ""}`);
    const next = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 4 \u8F6E\uFF1A\u5220\u5B8C\u91CD\u8DD1");
    eq(next.result.plan.items.some((item3) => item3.relPath === "B.md"), false, "\u91CD\u8DD1\u4E0D\u8BE5\u518D\u51FA\u73B0 B.md \u7684\u6761\u76EE");
    eq(next.delta.deleteFile, 0, "\u4E0D\u8BE5\u91CD\u590D\u5220\u9664");
    return `delete-remote=1\u3001DELETE=1\uFF08type=docx\u3001token=${documentId2}\uFF09\u3001\u6620\u5C04\u6E05\u9664\u3001\u6587\u6863\u4E0E\u8282\u70B9\u6D88\u5931\u3001\u91CD\u8DD1\u65E0\u6B8B\u7559`;
  });
  await scenario("35 \u5220\u9664\u4F20\u64AD\uFF08\u6587\u6863\u6A21\u5F0F\uFF09\uFF1A\u672C\u5730\u5220\u9664\u4F46\u8FDC\u7AEF\u88AB\u6539\u8FC7 \u2192 \u51B2\u7A81\u30010 \u6B21 DELETE", async () => {
    const recordC = ddh.settings.state.docRecords["C.md"];
    ok(recordC, "\u7F3A\u5C11 C \u7684\u6620\u5C04");
    const copiesBefore = listConflictCopies(docDelRoot).length;
    docDelFake.setDocContent(recordC.documentId, "<title>C</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n");
    import_node_fs.default.rmSync(import_node_path.default.join(docDelRoot, "C.md"));
    const round = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 5 \u8F6E\uFF1A\u672C\u5730\u5220 C\u3001\u8FDC\u7AEF\u6539 C");
    eq(round.result.plan.counts.conflict ?? 0, 1, "conflict \u6570\u91CF");
    eq(round.result.plan.counts["delete-remote"] ?? 0, 0, "\u8FDC\u7AEF\u88AB\u6539\u8FC7\u65F6\u7EDD\u4E0D\u80FD\u5220");
    eq(round.delta.deleteFile, 0, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(docDelFake.docContent(recordC.documentId), "<title>C</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684 C \u6B63\u6587\u3002\n", "\u8FDC\u7AEF\u6587\u6863\u5FC5\u987B\u4FDD\u7559");
    eq(listConflictCopies(docDelRoot).length - copiesBefore, 1, "\u5E94\u751F\u6210\u51B2\u7A81\u526F\u672C");
    return "conflict=1\u3001DELETE=0\uFF0C\u8FDC\u7AEF\u6587\u6863\u4FEE\u6539\u5B8C\u6574\u4FDD\u7559\u5E76\u53E6\u5B58\u526F\u672C";
  });
  await scenario("36 \u5220\u9664\u4F20\u64AD\uFF08\u6587\u6863\u6A21\u5F0F\uFF09\uFF1A\u6392\u9664\u89C4\u5219\u547D\u4E2D\u7684\u8DEF\u5F84\u4E0D\u89E6\u53D1\u8FDC\u7AEF\u5220\u9664", async () => {
    import_node_fs.default.mkdirSync(import_node_path.default.join(docDelRoot, "Sub"), { recursive: true });
    writeVaultFile("Sub/E.md", "E \u7684\u6B63\u6587\u3002\n", docDelRoot);
    const pushed = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 6 \u8F6E\uFF1A\u5148\u4F20\u4E00\u7BC7 Sub/E.md");
    eq(pushed.result.plan.counts["create-remote"] ?? 0, 1, "E \u5E94\u4E0A\u4F20");
    const recordE = ddh.settings.state.docRecords["Sub/E.md"];
    ok(recordE, "\u7F3A\u5C11 E \u7684\u6620\u5C04");
    ddh.settings.excludePatterns = ".trash/**\nSub/**";
    import_node_fs.default.rmSync(import_node_path.default.join(docDelRoot, "Sub/E.md"));
    const round = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 7 \u8F6E\uFF1AE \u88AB\u6392\u9664\u89C4\u5219\u547D\u4E2D\u4E14\u672C\u5730\u5DF2\u5220");
    eq(round.result.plan.items.some((item3) => item3.relPath === "Sub/E.md"), false, "\u6392\u9664\u547D\u4E2D\u7684\u8DEF\u5F84\u4E0D\u8BE5\u51FA\u73B0\u5728\u8BA1\u5212\u91CC");
    eq(round.result.plan.counts["delete-remote"] ?? 0, 0, "delete-remote \u6570\u91CF");
    eq(round.result.plan.counts["local-deleted"] ?? 0, 0, "\u4E5F\u4E0D\u8BE5\u6DF7\u8FDB\u300C\u4EC5\u63D0\u793A\u300D");
    eq(round.delta.deleteFile, 0, "DELETE \u8C03\u7528\u6B21\u6570");
    eq(docDelFake.documents.has(recordE.documentId), true, "\u6392\u9664\u547D\u4E2D\u7684\u8FDC\u7AEF\u6587\u6863\u5FC5\u987B\u4FDD\u7559");
    return `\u6392\u9664\u547D\u4E2D\uFF1A\u8BA1\u5212\u91CC\u6CA1\u6709\u8BE5\u6761\u76EE\u3001DELETE=0\u3001\u8FDC\u7AEF\u6587\u6863\uFF08${recordE.documentId}\uFF09\u5B8C\u597D`;
  });
  await scenario("37 \u5220\u9664\u4F20\u64AD\uFF08\u6587\u6863\u6A21\u5F0F\uFF09\uFF1A\u8FDC\u7AEF\u5220\u9664 \u2192 delete-local \u79FB\u8FDB .trash", async () => {
    writeVaultFile("F.md", "F \u7684\u6B63\u6587\u3002\n", docDelRoot);
    await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 8 \u8F6E\uFF1A\u5148\u4F20\u4E00\u7BC7 F.md");
    const recordF = ddh.settings.state.docRecords["F.md"];
    ok(recordF, "\u7F3A\u5C11 F \u7684\u6620\u5C04");
    docDelFake.removeDocumentNode(recordF.documentId);
    const closed = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 9 \u8F6E\uFF1A\u8FDC\u7AEF\u5220 F\uFF08\u5F00\u5173\u5173\u95ED\uFF09");
    eq(closed.result.plan.counts["remote-deleted"] ?? 0, 1, "\u5173\u95ED\u65F6\u4ECD\u662F remote-deleted");
    eq(closed.result.plan.counts["delete-local"] ?? 0, 0, "\u5173\u95ED\u65F6\u4E0D\u8BE5\u6709 delete-local");
    eq(import_node_fs.default.existsSync(import_node_path.default.join(docDelRoot, "F.md")), true, "\u5173\u95ED\u65F6\u672C\u5730\u6587\u4EF6\u5FC5\u987B\u8FD8\u5728");
    eq(ddh.vault.trashed.length, 0, "\u5173\u95ED\u65F6\u4E0D\u5E94\u8C03\u7528 trash");
    ddh.settings.propagateRemoteDelete = true;
    const round = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 10 \u8F6E\uFF1A\u8FDC\u7AEF\u5220 F\uFF08\u5F00\u5173\u6253\u5F00\uFF09");
    eq(round.result.plan.counts["delete-local"] ?? 0, 1, "delete-local \u6570\u91CF");
    eq(childItems(round.result.plan, "delete-local").join("|"), "F.md", "\u88AB\u5220\u7684 relPath");
    eq(import_node_fs.default.existsSync(import_node_path.default.join(docDelRoot, "F.md")), false, "\u672C\u5730\u6587\u4EF6\u5E94\u5DF2\u79FB\u8D70");
    eq(ddh.vault.trashed.join("|"), "F.md", "\u5E94\u901A\u8FC7 vault.trash \u79FB\u8D70");
    eq(import_node_fs.default.existsSync(import_node_path.default.join(docDelRoot, ".trash/F.md")), true, "\u6587\u4EF6\u5E94\u8FDB\u4E86 .trash\uFF08\u4E0D\u662F\u6C38\u4E45\u5220\u9664\uFF09");
    eq(ddh.settings.state.docRecords["F.md"], void 0, "\u6210\u529F\u540E\u8981\u6E05\u6389\u6620\u5C04");
    const next = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 11 \u8F6E\uFF1A\u5220\u5B8C\u91CD\u8DD1");
    eq(next.result.plan.items.some((item3) => item3.relPath === "F.md"), false, "\u91CD\u8DD1\u4E0D\u8BE5\u518D\u51FA\u73B0 F.md \u7684\u6761\u76EE");
    return `\u5173\u95ED\u65F6 remote-deleted \u4E14\u672C\u5730\u4FDD\u7559\uFF1B\u6253\u5F00\u540E delete-local=1\u3001\u6587\u4EF6\u8FDB .trash\u3001\u6620\u5C04\u6E05\u9664\u3001\u91CD\u8DD1\u65E0\u6B8B\u7559`;
  });
  await scenario("38 \u5220\u9664\u4F20\u64AD\uFF08\u6587\u6863\u6A21\u5F0F\uFF09\uFF1A\u5220\u9664\u5931\u8D25\u65F6\u4FDD\u7559\u6620\u5C04\u5E76\u4E0B\u6B21\u91CD\u8BD5", async () => {
    writeVaultFile("G.md", "G \u7684\u6B63\u6587\u3002\n", docDelRoot);
    await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 12 \u8F6E\uFF1A\u5148\u4F20\u4E00\u7BC7 G.md");
    const recordG = ddh.settings.state.docRecords["G.md"];
    ok(recordG, "\u7F3A\u5C11 G \u7684\u6620\u5C04");
    import_node_fs.default.rmSync(import_node_path.default.join(docDelRoot, "G.md"));
    docDelFake.rejectDeletes = true;
    const failed = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 13 \u8F6E\uFF1A\u5220\u9664\u88AB\u62D2", "both", true);
    const entry = failed.result.report.find((item3) => item3.action === "delete-remote");
    eq(entry?.ok, false, "\u5220\u9664\u5931\u8D25\u8981\u5982\u5B9E\u62A5\u544A");
    ok((entry?.message ?? "").includes("code=1061004"), `\u8981\u5E26 code\uFF1A${entry?.message ?? ""}`);
    ok((entry?.message ?? "").includes("log_id="), `\u8981\u5E26 log_id\uFF1A${entry?.message ?? ""}`);
    eq(ddh.settings.state.docRecords["G.md"]?.documentId, recordG.documentId, "\u5931\u8D25\u5FC5\u987B\u4FDD\u7559\u6620\u5C04");
    eq(docDelFake.documents.has(recordG.documentId), true, "\u5931\u8D25\u65F6\u8FDC\u7AEF\u6587\u6863\u8FD8\u5728");
    docDelFake.rejectDeletes = false;
    const retried = await runDocRound(ddh, "\u6587\u6863\u5220\u9664\u7B2C 14 \u8F6E\uFF1A\u6062\u590D\u540E\u91CD\u8BD5");
    eq(retried.result.plan.counts["delete-remote"] ?? 0, 1, "\u4E0B\u6B21\u540C\u6B65\u5E94\u91CD\u8BD5\u5220\u9664");
    eq(retried.result.report.find((item3) => item3.action === "delete-remote")?.ok, true, "\u91CD\u8BD5\u5E94\u6210\u529F");
    eq(ddh.settings.state.docRecords["G.md"], void 0, "\u6210\u529F\u540E\u6E05\u6389\u6620\u5C04");
    return "\u5220\u9664\u5931\u8D25 \u2192 \u62A5\u544A\u5E26 code/log_id\u3001\u6620\u5C04\u4FDD\u7559\u3001\u8FDC\u7AEF\u672A\u52A8\uFF1B\u6062\u590D\u540E\u4E0B\u4E00\u8F6E\u81EA\u52A8\u91CD\u8BD5\u6210\u529F";
  });
  const imgRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-images");
  writeDocVault(imgRoot, { "\u56FE\u7B14\u8BB0.md": "\u6B63\u6587\u7B2C\u4E00\u884C\u3002\n\n![[attachments/pic.png]]\n\n\u6B63\u6587\u6700\u540E\u4E00\u884C\u3002\n" });
  writeVaultBinary(imgRoot, "attachments/pic.png", PIXEL_PNG);
  const imgFake = new FakeFeishu();
  __setRequestUrlHandler(imgFake.handler);
  const ih = createDocHarness(imgFake, imgRoot, { rootNodeToken: ROOT_NODE });
  let firstImageToken = "";
  let imageDocId = "";
  await scenario("39 \u56FE\u7247\u4E0A\u884C\uFF1A\u672C\u5730\u56FE\u7247\u4E0A\u4F20\u6210\u7D20\u6750\u5E76\u7ED1\u5B9A\u6210\u56FE\u7247\u5757", async () => {
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 1 \u8F6E\uFF1A\u9996\u8F6E\u63A8\u9001");
    eq(result.plan.counts["create-remote"] ?? 0, 1, "create-remote \u6570\u91CF");
    const createBody = createDocRequests(imgFake)[0]?.body;
    ok(createBody, "\u6CA1\u6709\u8BB0\u5F55\u5230\u521B\u5EFA\u8BF7\u6C42");
    const sent = String(createBody.content);
    ok(!sent.includes("attachments/pic.png"), `\u53D1\u51FA\u7684\u5185\u5BB9\u91CC\u4E0D\u8BE5\u8FD8\u6709\u672C\u5730\u8DEF\u5F84\uFF1A${sent}`);
    const marker = /<img path="(@lcli_img_[0-9a-f]{32})"\/>/.exec(sent)?.[1];
    ok(marker, `\u53D1\u51FA\u7684\u5185\u5BB9\u91CC\u5E94\u6709\u5B98\u65B9\u5360\u4F4D\u6807\u8BB0\uFF1A${sent}`);
    imageDocId = ih.settings.state.docRecords["\u56FE\u7B14\u8BB0.md"]?.documentId ?? "";
    ok(imageDocId, "\u6CA1\u6709\u8BB0\u4E0B documentId");
    eq(delta.mediaUpload, 1, "\u7D20\u6750\u4E0A\u4F20\u6B21\u6570");
    const upload = imgFake.mediaUploads[0];
    ok(upload, "\u6CA1\u6709\u8BB0\u5F55\u5230\u7D20\u6750\u4E0A\u4F20\u8BF7\u6C42");
    eq(upload.parentType, "docx_image", "\u7D20\u6750 parent_type");
    eq(upload.documentId, imageDocId, "\u7D20\u6750 extra.drive_route_token \u5FC5\u987B\u662F\u6587\u6863 id");
    eq(upload.fileName, "pic.png", "\u7D20\u6750 file_name");
    eq(upload.size, PIXEL_PNG.length, "\u7D20\u6750 size \u5B57\u6BB5");
    eq(upload.actualSize, PIXEL_PNG.length, "\u7D20\u6750\u5B9E\u9645\u5B57\u8282\u6570");
    const blocks = imgFake.docImageBlocks(imageDocId);
    eq(blocks.length, 1, "\u6587\u6863\u91CC\u5E94\u6709\u4E00\u4E2A\u56FE\u7247\u5757");
    eq(upload.blockId, blocks[0].blockId, "\u7D20\u6750 parent_node \u5FC5\u987B\u662F\u5360\u4F4D\u5757\u7684 block_id");
    eq(delta.blockBind, 1, "\u7ED1\u5B9A\u6B21\u6570");
    eq(imgFake.bindRequests[0]?.fileToken, upload.fileToken, "\u7ED1\u5B9A\u5FC5\u987B\u7528\u4E0A\u4F20\u8FD4\u56DE\u7684 file_token");
    eq(blocks[0].fileToken, upload.fileToken, "\u8FDC\u7AEF\u56FE\u7247\u5757\u5E94\u7ED1\u4E0A\u7D20\u6750");
    firstImageToken = upload.fileToken;
    const fetched = imgFake.docMarkdown(imageDocId);
    ok(!fetched.includes("@lcli_img_"), `\u53D6\u56DE\u5185\u5BB9\u91CC\u4E0D\u8BE5\u6B8B\u7559\u5360\u4F4D\u6807\u8BB0\uFF1A${fetched}`);
    ok(
      new RegExp(`!\\[[^\\]]*\\]\\(https://open\\.feishu\\.cn/open-apis/drive/v1/medias/${firstImageToken}/download\\)`).test(fetched),
      `\u53D6\u56DE\u5185\u5BB9\u91CC\u5E94\u662F\u56FE\u7247\u5F15\u7528\uFF1A${fetched}`
    );
    const record = ih.settings.state.docRecords["\u56FE\u7B14\u8BB0.md"];
    eq(record?.baseRemoteHash, await sha256OfText(normalizeRemoteImageUrls(fetched)), "\u8FDC\u7AEF\u57FA\u7EBF\u8BB0\u5F52\u4E00\u5316\u540E\u7684\u53D6\u56DE\u5F62\u6001");
    return `\u5360\u4F4D\u2192\u4E0A\u4F20(${firstImageToken})\u2192\u7ED1\u5B9A\uFF0C\u8FDC\u7AEF\u56FE\u7247\u5757\u5DF2\u5C31\u7EEA\uFF0C\u53D6\u56DE\u5185\u5BB9\u91CC\u6CA1\u6709\u672C\u5730\u8DEF\u5F84\u4E0E\u6807\u8BB0`;
  });
  await scenario("40 \u56FE\u7247\u4E0A\u884C\uFF1A\u65E0\u6539\u52A8\u91CD\u8DD1 0 \u6B21\u4E0A\u4F20/\u7ED1\u5B9A\uFF08\u56FE\u7247\u7F13\u5B58\u547D\u4E2D\uFF09", async () => {
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 2 \u8F6E\uFF1A\u65E0\u6539\u52A8\u91CD\u8DD1");
    eq(result.plan.counts.skip ?? 0, 1, "\u5E94 skip");
    eq(delta.mediaUpload + delta.blockBind, 0, "0 \u6B21\u7D20\u6750\u4E0A\u4F20/\u7ED1\u5B9A");
    eq(delta.mediaDownload, 0, "skip \u65F6\u4E0D\u8BE5\u4E0B\u8F7D\u56FE\u7247");
    eq(delta.docsUpdate + delta.docsCreate, 0, "0 \u6B21\u6587\u6863\u5199\u8BF7\u6C42");
    return "\u5168 skip\uFF0C\u7D20\u6750\u4E0A\u4F20/\u7ED1\u5B9A/\u4E0B\u8F7D\u90FD\u662F 0";
  });
  await scenario("41 \u56FE\u7247\u4E0A\u884C\uFF1A\u53EA\u6539\u6B63\u6587\u65F6\u590D\u7528\u5DF2\u4E0A\u4F20\u7D20\u6750\uFF0C\u4E0D\u91CD\u4F20", async () => {
    writeVaultFile("\u56FE\u7B14\u8BB0.md", "\u6B63\u6587\u6539\u8FC7\u4E86\u3002\n\n![[attachments/pic.png]]\n", imgRoot);
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 3 \u8F6E\uFF1A\u6539\u6B63\u6587\uFF0C\u56FE\u7247\u6CA1\u53D8");
    eq(result.plan.counts.push ?? 0, 1, "push \u6570\u91CF");
    eq(delta.docsUpdate, 1, "PUT \u6B21\u6570");
    eq(delta.mediaUpload, 0, "\u56FE\u7247\u6CA1\u53D8\u4E0D\u8BE5\u91CD\u4F20\u7D20\u6750");
    eq(delta.blockBind, 1, "\u5E94\u628A\u5DF2\u4E0A\u4F20\u7D20\u6750\u7ED1\u5230\u65B0\u7684\u5360\u4F4D\u5757");
    eq(imgFake.bindRequests.at(-1)?.fileToken, firstImageToken, "\u590D\u7528\u7684\u5FC5\u987B\u8FD8\u662F\u540C\u4E00\u4E2A\u7D20\u6750 token");
    const blocks = imgFake.docImageBlocks(imageDocId);
    eq(blocks.length, 1, "\u6587\u6863\u91CC\u4ECD\u5E94\u53EA\u6709\u4E00\u4E2A\u56FE\u7247\u5757");
    eq(blocks[0].fileToken, firstImageToken, "\u590D\u7528\u7ED1\u5B9A\u540E\u5757\u4ECD\u6307\u5411\u8BE5\u7D20\u6750");
    ok(imgFake.docMarkdown(imageDocId).includes(`/medias/${firstImageToken}/download`), "\u53D6\u56DE\u5185\u5BB9\u91CC\u4ECD\u662F\u8FD9\u5F20\u56FE");
    return `PUT=1\u3001\u4E0A\u4F20=0\uFF08\u590D\u7528 ${firstImageToken}\uFF09\u3001\u7ED1\u5B9A=1\uFF0C\u5A92\u4F53 token \u4E0D\u53D8`;
  });
  await scenario("42 \u56FE\u7247\u4E0B\u884C\uFF1A\u8FDC\u7AEF\u65B0\u589E\u56FE\u7247 \u2192 \u4E0B\u8F7D\u5230\u9644\u4EF6\u76EE\u5F55\u5E76\u6539\u5199\u6210 wikilink", async () => {
    const remoteBytes = Buffer.concat([PIXEL_PNG, Buffer.from("remote-image-marker", "utf8")]);
    const remoteToken = imgFake.insertRemoteImage(imageDocId, { caption: "\u8FDC\u7A0B\u63D2\u56FE", bytes: remoteBytes, fileName: "remote.png" });
    const expectedName = `image-${remoteToken.slice(-8)}.png`;
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 4 \u8F6E\uFF1A\u8FDC\u7AEF\u63D2\u4E86\u4E00\u5F20\u56FE");
    eq(result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(delta.mediaDownload, 1, "\u5E94\u4E0B\u8F7D 1 \u5F20\u56FE");
    const attachmentPath = import_node_path.default.join(imgRoot, "attachments", expectedName);
    ok(import_node_fs.default.existsSync(attachmentPath), `\u9644\u4EF6\u6CA1\u843D\u76D8\uFF1Aattachments/${expectedName}`);
    eq(import_node_fs.default.readFileSync(attachmentPath).equals(remoteBytes), true, "\u9644\u4EF6\u5185\u5BB9\u5E94\u4E0E\u8FDC\u7AEF\u5B57\u8282\u4E00\u81F4");
    const local = readVaultFile("\u56FE\u7B14\u8BB0.md", imgRoot);
    ok(local.includes(`![[${expectedName}]]`), `\u672C\u5730\u5F15\u7528\u5E94\u6539\u5199\u6210\u672C\u5730\u9644\u4EF6 wikilink\uFF08\u6700\u77ED\u8DEF\u5F84\u5199\u6CD5\uFF09\uFF1A${local}`);
    ok(!local.includes("open-apis/drive"), "\u672C\u5730\u4E0D\u8BE5\u7559\u4E0B\u8FDC\u7A0B\u56FE\u7247\u5730\u5740");
    eq(import_node_fs.default.readdirSync(import_node_path.default.join(imgRoot, "attachments")).sort().join("|"), ["pic.png", expectedName].sort().join("|"), "\u9644\u4EF6\u76EE\u5F55\u5185\u5BB9");
    const next = await runDocRound(ih, "\u56FE\u7247\u7B2C 5 \u8F6E\uFF1A\u65E0\u6539\u52A8\u91CD\u8DD1");
    eq(next.result.plan.counts.skip ?? 0, 1, "\u5E94 skip");
    eq(next.delta.mediaDownload, 0, "\u4E0D\u8BE5\u91CD\u590D\u4E0B\u8F7D");
    eq(import_node_fs.default.readdirSync(import_node_path.default.join(imgRoot, "attachments")).length, 2, "\u4E0D\u8BE5\u65B0\u589E\u526F\u672C\uFF08\u4F8B\u5982 -1 \u540E\u7F00\uFF09");
    return `\u4E0B\u8F7D 1 \u5F20 \u2192 attachments/${expectedName}\uFF0C\u5F15\u7528\u6539\u6210 ![[\u2026]]\uFF0C\u91CD\u8DD1 skip \u4E14\u4E0D\u65B0\u589E\u526F\u672C`;
  });
  await scenario("43 \u56FE\u7247\u4E0A\u884C\uFF1A\u627E\u4E0D\u5230\u7684\u672C\u5730\u56FE\u7247\u4E0E\u5916\u94FE\u90FD\u4E0D\u5904\u7406\u3001\u62A5\u544A\u91CC\u8BF4\u660E", async () => {
    writeVaultFile("\u7F3A\u56FE.md", "\u7F3A\u56FE\uFF1A![[attachments/nope.png]]\n\n\u5916\u94FE\uFF1A![ext](https://example.com/x.png)\n", imgRoot);
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 6 \u8F6E\uFF1A\u7F3A\u56FE\u4E0E\u5916\u94FE");
    eq(result.plan.counts["create-remote"] ?? 0, 1, "create-remote \u6570\u91CF");
    eq(delta.mediaUpload, 0, "\u4E0D\u8BE5\u4E0A\u4F20\u4EFB\u4F55\u7D20\u6750");
    const sent = String(createDocRequests(imgFake).at(-1)?.body.content ?? "");
    ok(sent.includes("![[attachments/nope.png]]"), `\u627E\u4E0D\u5230\u7684\u672C\u5730\u56FE\u7247\u5E94\u539F\u6837\u4FDD\u7559\uFF1A${sent}`);
    ok(sent.includes("![ext](https://example.com/x.png)"), `\u5916\u94FE\u5E94\u539F\u6837\u4FDD\u7559\uFF1A${sent}`);
    const entry = result.report.find((item3) => item3.relPath === "\u7F3A\u56FE.md");
    ok((entry?.message ?? "").includes("\u627E\u4E0D\u5230"), `\u62A5\u544A\u8981\u8BF4\u660E\u539F\u56E0\uFF1A${entry?.message ?? ""}`);
    return "\u7F3A\u56FE\u4E0E\u5916\u94FE\u90FD\u539F\u6837\u53D1\u9001\uFF0C\u62A5\u544A\u5199\u660E\u300C\u627E\u4E0D\u5230\u300D\uFF0C0 \u6B21\u7D20\u6750\u4E0A\u4F20";
  });
  await scenario("44 \u56FE\u7247\u4E0A\u884C\uFF1A\u5173\u6389 image-upload \u89C4\u5219\u540E\u6062\u590D\u539F\u6837\u53D1\u9001", async () => {
    const rulesPath = import_node_path.default.join(imgRoot, RULES_PATH);
    const rules = JSON.parse(import_node_fs.default.readFileSync(rulesPath, "utf8"));
    for (const rule of rules.toFeishu)
      if (rule.id === "image-upload")
        rule.enabled = false;
    import_node_fs.default.writeFileSync(rulesPath, `${JSON.stringify(rules, null, 2)}
`, "utf8");
    writeVaultFile("\u56FE\u7B14\u8BB0.md", "\u6B63\u6587\u53C8\u6539\u4E86\u3002\n\n![[attachments/pic.png]]\n", imgRoot);
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 7 \u8F6E\uFF1A\u5173\u6389 image-upload");
    eq(result.plan.counts.push ?? 0, 2, "\u89C4\u5219\u66F4\u65B0\u5E94\u5237\u65B0\u4E24\u7BC7\u5DF2\u6709\u6587\u6863");
    eq(delta.mediaUpload, 0, "\u5173\u6389\u89C4\u5219\u540E\u4E0D\u8BE5\u4E0A\u4F20\u7D20\u6750");
    const sent = String(updateDocRequests(imgFake).filter((request) => request.label.includes(ih.settings.state.docRecords["\u56FE\u7B14\u8BB0.md"].documentId)).at(-1)?.body.content ?? "");
    ok(sent.includes("![[attachments/pic.png]]"), `\u5173\u6389\u89C4\u5219\u540E\u56FE\u7247\u5F15\u7528\u5E94\u539F\u6837\u53D1\u9001\uFF1A${sent}`);
    ok(!sent.includes("@lcli_img_"), "\u4E0D\u8BE5\u51FA\u73B0\u5360\u4F4D\u6807\u8BB0");
    return "image-upload=false\uFF1A\u5F15\u7528\u539F\u6837\u4F5C\u4E3A\u6587\u672C\u53D1\u51FA\uFF0C0 \u6B21\u7D20\u6750\u4E0A\u4F20";
  });
  await scenario("45 \u56FE\u7247\u4E0B\u884C\uFF1A\u4E0B\u8F7D\u88AB\u62D2\u65F6\u81EA\u52A8\u515C\u5E95\u9884\u89C8\u7AEF\u70B9\uFF08\u793E\u533A\u5E93\u7D20\u6750\u65E0\u4E0B\u8F7D\u6743\u9650\uFF09", async () => {
    imgFake.rejectMediaDownload = true;
    const uniqueBytes = Buffer.concat([PIXEL_PNG, Buffer.from("preview-fallback")]);
    const remoteToken = imgFake.insertRemoteImage(imageDocId, { caption: "\u65E0\u4E0B\u8F7D\u6743\u9650\u7684\u56FE", bytes: uniqueBytes, fileName: "noperm.png" });
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 8 \u8F6E\uFF1A\u4E0B\u8F7D\u88AB\u62D2\uFF0C\u9884\u89C8\u515C\u5E95");
    eq(result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(result.report.filter((item3) => !item3.ok).length, 0, "\u515C\u5E95\u6210\u529F\u65F6 pull \u4E0D\u8BE5\u6709\u5931\u8D25");
    eq(delta.mediaDownload, 1, "download \u88AB\u62D2 1 \u6B21\u540E\u8F6C\u9884\u89C8");
    const local = readVaultFile("\u56FE\u7B14\u8BB0.md", imgRoot);
    ok(local.includes(`image-${remoteToken.slice(-8)}.png`), `\u5E94\u901A\u8FC7\u9884\u89C8\u515C\u5E95\u4E0B\u8F7D\u5E76\u6539\u5199\u6210\u672C\u5730\u5F15\u7528\uFF1A${local}`);
    ok(import_node_fs.default.existsSync(import_node_path.default.join(imgRoot, "attachments", `image-${remoteToken.slice(-8)}.png`)), "\u9884\u89C8\u515C\u5E95\u4E0B\u8F7D\u7684\u9644\u4EF6\u5E94\u843D\u76D8");
    for (const name of [...local.matchAll(/!\[\[attachments\/([^\]]+)\]\]/g)].map((match) => match[1])) {
      ok(import_node_fs.default.existsSync(import_node_path.default.join(imgRoot, "attachments", name)), `\u672C\u5730\u5F15\u7528\u7684\u9644\u4EF6\u5FC5\u987B\u771F\u5B9E\u5B58\u5728\uFF1A${name}`);
    }
    ok(!local.includes(`medias/${remoteToken}/download`), `\u539F\u59CB\u8FDC\u7A0B\u5F15\u7528\u5E94\u5DF2\u88AB\u66FF\u6362\uFF1A${local}`);
    const next = await runDocRound(ih, "\u56FE\u7247\u7B2C 9 \u8F6E\uFF1A\u515C\u5E95\u6210\u529F\u540E\u91CD\u8DD1");
    eq(nonSkipCount(next.result.plan), 0, "\u6210\u529F\u540E\u6309\u57FA\u7EBF skip");
    eq(next.delta.mediaDownload, 0, "\u672A\u53D8\u5316\u65F6\u4E0D\u8BE5\u518D\u5C1D\u8BD5\u4E0B\u8F7D");
    return "download 403 \u2192 preview_download \u515C\u5E95\u6210\u529F\uFF1A\u539F\u56FE\u843D\u76D8\u3001\u5F15\u7528\u6539\u5199\uFF0Cpull \u6B63\u5E38";
  });
  await scenario("45b \u56FE\u7247\u4E0B\u884C\uFF1A\u4E0B\u8F7D\u4E0E\u9884\u89C8\u90FD\u88AB\u62D2\u65F6\u4FDD\u7559\u5F15\u7528\u3001\u4E0D\u4E2D\u65AD\u62C9\u53D6", async () => {
    imgFake.rejectMediaPreview = true;
    const remoteToken = imgFake.insertRemoteImage(imageDocId, { caption: "\u4E24\u6761\u8DEF\u90FD\u5931\u8D25\u7684\u56FE", bytes: PIXEL_PNG, fileName: "fail.png" });
    const before = import_node_fs.default.readdirSync(import_node_path.default.join(imgRoot, "attachments")).length;
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 8b \u8F6E\uFF1A\u4E0B\u8F7D\u4E0E\u9884\u89C8\u90FD\u88AB\u62D2");
    eq(result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(result.report.filter((item3) => !item3.ok).length, 0, "\u4E0B\u8F7D\u5931\u8D25\u4E0D\u8BE5\u8BA9 pull \u53D8\u6210\u5931\u8D25");
    eq(delta.mediaDownload, 1, "\u5C1D\u8BD5\u4E0B\u8F7D 1 \u6B21");
    const local = readVaultFile("\u56FE\u7B14\u8BB0.md", imgRoot);
    ok(local.includes(`medias/${remoteToken}/download`), `\u4E24\u6761\u8DEF\u90FD\u5931\u8D25\u7684\u90A3\u5F20\u56FE\u5E94\u4FDD\u7559\u8FDC\u7A0B\u5F15\u7528\uFF1A${local}`);
    eq(import_node_fs.default.readdirSync(import_node_path.default.join(imgRoot, "attachments")).length, before, "\u9644\u4EF6\u76EE\u5F55\u4E0D\u8BE5\u65B0\u589E\u6587\u4EF6");
    const entry = result.report.find((item3) => item3.relPath === "\u56FE\u7B14\u8BB0.md");
    ok((entry?.message ?? "").includes("\u4E0B\u8F7D\u5931\u8D25"), `\u62A5\u544A\u8981\u8BF4\u660E\u4E0B\u8F7D\u5931\u8D25\uFF1A${entry?.message ?? ""}`);
    ok((entry?.message ?? "").includes(remoteToken), "\u62A5\u544A\u91CC\u5E94\u5E26\u4E0A\u7D20\u6750 token \u4FBF\u4E8E\u6392\u67E5");
    const next = await runDocRound(ih, "\u56FE\u7247\u7B2C 9b \u8F6E\uFF1A\u5168\u5931\u8D25\u540E\u91CD\u8DD1");
    eq(nonSkipCount(next.result.plan), 0, "\u5931\u8D25\u540E\u4ECD\u6309\u57FA\u7EBF\u5224\u4E3A skip\uFF08\u8FDC\u7AEF\u53D8\u5316\u65F6\u624D\u4F1A\u91CD\u8BD5\uFF09");
    eq(next.delta.mediaDownload, 0, "\u672A\u53D8\u5316\u65F6\u4E0D\u8BE5\u518D\u5C1D\u8BD5\u4E0B\u8F7D");
    imgFake.rejectMediaPreview = false;
    return "download+preview \u90FD\u88AB\u62D2\uFF1A\u672C\u5730\u4FDD\u7559\u8FDC\u7A0B\u5F15\u7528\u3001\u9644\u4EF6\u4E0D\u843D\u76D8\u3001pull \u4ECD\u7B97\u6210\u529F\uFF0C\u62A5\u544A\u5199\u660E\u539F\u56E0";
  });
  await scenario("46 \u56FE\u7247\u4E0B\u884C\uFF1A\u53D6\u56DE URL \u4E0D\u5E26\u7D20\u6750 token \u65F6\u6309\u6587\u6863\u56FE\u7247\u5757\u987A\u5E8F\u515C\u5E95", async () => {
    const plainRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-images-plain");
    writeDocVault(plainRoot, { "\u987A\u5E8F\u56FE.md": "\u6B63\u6587\u3002\n" });
    const fake3 = new FakeFeishu();
    fake3.docImagePlainUrl = true;
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, plainRoot, { rootNodeToken: ROOT_NODE });
    await runDocRound(h2, "\u987A\u5E8F\u515C\u5E95\u7B2C 1 \u8F6E\uFF1A\u5EFA\u6587\u6863");
    const documentId2 = h2.settings.state.docRecords["\u987A\u5E8F\u56FE.md"]?.documentId;
    ok(documentId2, "\u7F3A\u5C11 documentId");
    const token = fake3.insertRemoteImage(documentId2, { caption: "\u65E0 token \u7684\u56FE", bytes: PIXEL_PNG, fileName: "plain.png" });
    const { result, delta } = await runDocRound(h2, "\u987A\u5E8F\u515C\u5E95\u7B2C 2 \u8F6E\uFF1A\u8FDC\u7AEF\u63D2\u56FE");
    eq(result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(delta.mediaDownload, 1, "\u5E94\u4E0B\u8F7D 1 \u5F20\u56FE");
    const local = readVaultFile("\u987A\u5E8F\u56FE.md", plainRoot);
    ok(
      local.includes(`![[image-${token.slice(-8)}.png]]`),
      `\u5E94\u6309\u6587\u6863\u5757\u987A\u5E8F\u89E3\u6790\u51FA\u7D20\u6750\u5E76\u6539\u5199\u6210\u672C\u5730\u9644\u4EF6 wikilink\uFF08\u6700\u77ED\u8DEF\u5F84\u5199\u6CD5\uFF09\uFF1A${local}`
    );
    eq(import_node_fs.default.existsSync(import_node_path.default.join(plainRoot, "attachments", `image-${token.slice(-8)}.png`)), true, "\u9644\u4EF6\u5E94\u843D\u76D8");
    return `URL \u65E0 token\uFF1A\u9760 GET blocks \u987A\u5E8F\u5339\u914D\u5230 ${token}\uFF0C\u672C\u5730\u6539\u5199\u4E3A ![[\u2026]]`;
  });
  await scenario("47 \u56FE\u7247\u4E0B\u884C\uFF1A\u5173\u6389 image-download \u89C4\u5219\u540E\u4E0D\u4E0B\u8F7D\u3001\u4E0D\u6539\u5199", async () => {
    __setRequestUrlHandler(imgFake.handler);
    const rulesPath = import_node_path.default.join(imgRoot, RULES_PATH);
    const rules = JSON.parse(import_node_fs.default.readFileSync(rulesPath, "utf8"));
    for (const rule of rules.toObsidian)
      if (rule.id === "image-download")
        rule.enabled = false;
    import_node_fs.default.writeFileSync(rulesPath, `${JSON.stringify(rules, null, 2)}
`, "utf8");
    const remoteToken = imgFake.insertRemoteImage(imageDocId, { caption: "\u89C4\u5219\u5173\u6389\u540E\u7684\u56FE", bytes: Buffer.concat([PIXEL_PNG, Buffer.from("x")]), fileName: "off.png" });
    const before = import_node_fs.default.readdirSync(import_node_path.default.join(imgRoot, "attachments")).length;
    const { result, delta } = await runDocRound(ih, "\u56FE\u7247\u7B2C 10 \u8F6E\uFF1A\u5173\u6389 image-download");
    eq(result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(delta.mediaDownload, 0, "\u5173\u6389\u89C4\u5219\u540E\u4E0D\u8BE5\u4E0B\u8F7D\u7D20\u6750");
    eq(import_node_fs.default.readdirSync(import_node_path.default.join(imgRoot, "attachments")).length, before, "\u9644\u4EF6\u76EE\u5F55\u4E0D\u8BE5\u65B0\u589E\u6587\u4EF6");
    const local = readVaultFile("\u56FE\u7B14\u8BB0.md", imgRoot);
    ok(local.includes(`medias/${remoteToken}/download`), `\u5173\u6389\u89C4\u5219\u540E\u5E94\u4FDD\u7559\u8FDC\u7A0B\u56FE\u7247\u5730\u5740\uFF1A${local}`);
    return "image-download=false\uFF1A\u53D6\u56DE\u5185\u5BB9\u91CC\u7684\u56FE\u7247\u5730\u5740\u539F\u6837\u5199\u56DE\u672C\u5730\uFF0C0 \u6B21\u7D20\u6750\u4E0B\u8F7D";
  });
  const metaRoot = import_node_path.default.join(TMP_ROOT, "vault-doc-meta");
  writeDocVault(metaRoot, { "\u4E00.md": "\u7B2C\u4E00\u7BC7\u3002\n", "\u4E8C.md": "\u7B2C\u4E8C\u7BC7\u3002\n", "\u4E09.md": "\u7B2C\u4E09\u7BC7\u3002\n" });
  const metaFake = new FakeFeishu();
  __setRequestUrlHandler(metaFake.handler);
  const metaHarness = createDocHarness(metaFake, metaRoot, { rootNodeToken: ROOT_NODE });
  await scenario("48 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u9996\u8F6E\u8BB0\u4E0B\u4FEE\u6539\u65F6\u95F4\uFF0C\u65E0\u6539\u52A8\u91CD\u8DD1 0 \u6B21\u53D6\u56DE", async () => {
    const first = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 1 \u8F6E\uFF1A\u9996\u8F6E\u5EFA\u4E09\u7BC7");
    eq(first.result.plan.counts["create-remote"] ?? 0, 3, "create-remote \u6570\u91CF");
    eq(first.delta.docsFetch, 3, "\u65B0\u5EFA\u540E\u6BCF\u7BC7\u90FD\u8981\u53D6\u56DE\u8BB0\u8FDC\u7AEF\u57FA\u7EBF");
    for (const [relPath, record] of Object.entries(metaHarness.settings.state.docRecords)) {
      ok(record.remoteModifiedTime, `${relPath} \u7684\u8BB0\u5F55\u91CC\u5E94\u6709\u8FDC\u7AEF\u4FEE\u6539\u65F6\u95F4`);
    }
    const second = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 2 \u8F6E\uFF1A\u65E0\u6539\u52A8");
    eq(nonSkipCount(second.result.plan), 0, "\u5168\u90E8 skip");
    eq(second.delta.docsFetch, 0, "\u65F6\u95F4\u6233\u6CA1\u53D8\u5C31\u4E0D\u53D6\u56DE\u5168\u6587");
    eq(second.delta.meta, 1, "\u53EA\u53D1\u4E00\u6B21\u6279\u91CF\u5143\u6570\u636E\u8BF7\u6C42");
    eq(second.delta.docsCreate + second.delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    return `3 \u7BC7\u6587\u6863\uFF1A\u9996\u8F6E 3 \u6B21\u53D6\u56DE \u2192 \u7B2C 2 \u8F6E 0 \u6B21\u53D6\u56DE\uFF08\u53EA 1 \u6B21 batch_query\uFF09\uFF0C\u5168 skip`;
  });
  await scenario("49 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u8FDC\u7AEF\u6539\u4E00\u7BC7 \u2192 \u6070\u597D 1 \u6B21\u53D6\u56DE + 1 \u6B21 pull", async () => {
    const record = metaHarness.settings.state.docRecords["\u4E8C.md"];
    ok(record, "\u7F3A\u5C11\u4E8C.md \u7684\u6620\u5C04");
    const before = record.remoteModifiedTime;
    metaFake.setDocContent(record.documentId, "<title>\u4E8C</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684\u7B2C\u4E8C\u7BC7\u3002\n");
    const round = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 3 \u8F6E\uFF1A\u8FDC\u7AEF\u6539\u4E00\u7BC7");
    eq(round.result.plan.counts.pull ?? 0, 1, "pull \u6570\u91CF");
    eq(round.delta.docsFetch, 1, "\u53EA\u6709\u65F6\u95F4\u6233\u53D8\u4E86\u7684\u90A3\u7BC7\u624D\u53D6\u56DE");
    eq(round.delta.meta, 2, "\u4E00\u8F6E\u67E5\u4E00\u6B21\u8BA1\u5212\u5143\u6570\u636E + \u53D8\u66F4\u540E\u5237\u65B0\u4E00\u6B21");
    eq(readVaultFile("\u4E8C.md", metaRoot), "\u8FDC\u7AEF\u6539\u8FC7\u7684\u7B2C\u4E8C\u7BC7\u3002\n", "\u672C\u5730\u5199\u56DE");
    eq(nonSkipCount(round.result.plan), 1, "\u53E6\u5916\u4E24\u7BC7\u4E0D\u53D7\u5F71\u54CD");
    ok(metaHarness.settings.state.docRecords["\u4E8C.md"]?.remoteModifiedTime !== before, "\u62C9\u53D6\u540E\u65F6\u95F4\u6233\u5E94\u5237\u65B0");
    const next = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 4 \u8F6E\uFF1A\u62C9\u53D6\u540E\u91CD\u8DD1");
    eq(next.delta.docsFetch, 0, "\u65F6\u95F4\u6233\u5237\u65B0\u540E\u4E0B\u4E00\u8F6E\u53C8\u8D70\u5FEB\u8DEF\u5F84");
    eq(nonSkipCount(next.result.plan), 0, "\u5168\u90E8 skip");
    return `\u8FDC\u7AEF\u6539 1 \u7BC7\uFF1Afetch=1\u3001pull=1\uFF1B\u4E0B\u4E00\u8F6E fetch=0`;
  });
  await scenario("50 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u672C\u5730\u6539\u4E00\u7BC7\u63A8\u9001\u540E\uFF0C\u4E0B\u4E00\u8F6E 0 \u6B21\u53D6\u56DE", async () => {
    writeVaultFile("\u4E09.md", "\u7B2C\u4E09\u7BC7\u6539\u8FC7\u4E86\u3002\n", metaRoot);
    const push = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 5 \u8F6E\uFF1A\u672C\u5730\u6539\u4E00\u7BC7");
    eq(push.result.plan.counts.push ?? 0, 1, "push \u6570\u91CF");
    eq(push.delta.docsUpdate, 1, "PUT \u6B21\u6570");
    eq(push.delta.docsFetch, 2, "\u8986\u76D6\u524D\u590D\u6838\u4E00\u6B21\uFF0C\u5199\u5B8C\u53D6\u56DE\u4E00\u6B21\u8BB0\u57FA\u7EBF");
    eq(push.delta.meta, 2, "\u8BA1\u5212\u4E00\u6B21 + \u63A8\u9001\u540E\u5237\u65B0\u4E00\u6B21\u5143\u6570\u636E");
    ok(metaHarness.settings.state.docRecords["\u4E09.md"]?.remoteModifiedTime, "\u63A8\u9001\u540E\u8BB0\u5F55\u91CC\u5E94\u6709\u65B0\u7684\u65F6\u95F4\u6233");
    const next = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 6 \u8F6E\uFF1A\u63A8\u9001\u540E\u91CD\u8DD1");
    eq(next.delta.docsFetch, 0, "\u63A8\u9001\u540E\u4E0B\u4E00\u8F6E 0 \u6B21\u53D6\u56DE");
    eq(next.delta.meta, 1, "\u53EA\u67E5\u5143\u6570\u636E");
    eq(nonSkipCount(next.result.plan), 0, "\u5168\u90E8 skip");
    return `\u63A8\u9001\uFF1APUT=1 + 1 \u6B21\u57FA\u7EBF\u53D6\u56DE \u2192 \u4E0B\u4E00\u8F6E fetch=0`;
  });
  await scenario("51 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u8BB0\u5F55\u91CC\u6CA1\u6709\u65F6\u95F4\u6233\uFF08\u8001\u72B6\u6001\uFF09\u4ECD\u4F1A\u9010\u7BC7\u53D6\u56DE", async () => {
    for (const record of Object.values(metaHarness.settings.state.docRecords))
      delete record.remoteModifiedTime;
    const round = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 7 \u8F6E\uFF1A\u8BB0\u5F55\u91CC\u6CA1\u6709\u65F6\u95F4\u6233");
    eq(round.delta.docsFetch, 3, "\u6CA1\u6709\u65F6\u95F4\u6233\u5C31\u8981\u9010\u7BC7\u53D6\u56DE\uFF08\u4E0D\u80FD\u56E0\u6B64\u6F0F\u5224\u8FDC\u7AEF\u53D8\u66F4\uFF09");
    eq(nonSkipCount(round.result.plan), 0, "\u5185\u5BB9\u5176\u5B9E\u6CA1\u53D8\uFF0C\u4ECD\u7136\u5168\u90E8 skip");
    for (const [relPath, record] of Object.entries(metaHarness.settings.state.docRecords)) {
      ok(record.remoteModifiedTime, `${relPath} \u53D6\u56DE\u6821\u9A8C\u540E\u5E94\u8865\u4E0A\u65F6\u95F4\u6233`);
    }
    const next = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 8 \u8F6E\uFF1A\u8865\u4E0A\u65F6\u95F4\u6233\u4E4B\u540E");
    eq(next.delta.docsFetch, 0, "\u8865\u4E0A\u65F6\u95F4\u6233\u540E\u56DE\u5230\u5FEB\u8DEF\u5F84");
    return "\u8001\u72B6\u6001\uFF08\u65E0\u65F6\u95F4\u6233\uFF09\uFF1A3 \u6B21\u53D6\u56DE\u5E76\u8865\u4E0A\u65F6\u95F4\u6233\uFF0C\u4E0B\u4E00\u8F6E\u56DE\u5230 0 \u6B21\u53D6\u56DE";
  });
  await scenario("52 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u5143\u6570\u636E\u63A5\u53E3\u5931\u8D25 \u2192 \u9000\u56DE\u9010\u7BC7\u53D6\u56DE\uFF0C\u4E0D\u6F0F\u5224\u4E5F\u4E0D\u5931\u8D25", async () => {
    const record = metaHarness.settings.state.docRecords["\u4E00.md"];
    ok(record, "\u7F3A\u5C11\u4E00.md \u7684\u6620\u5C04");
    metaFake.rejectMetaQuery = true;
    metaFake.setDocContent(record.documentId, "<title>\u4E00</title>\n\u8FDC\u7AEF\u6539\u8FC7\u7684\u7B2C\u4E00\u7BC7\u3002\n");
    const round = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 9 \u8F6E\uFF1A\u5143\u6570\u636E\u63A5\u53E3\u5931\u8D25");
    eq(round.result.plan.counts.pull ?? 0, 1, "\u5143\u6570\u636E\u5931\u8D25\u4E5F\u8981\u80FD\u770B\u51FA\u8FDC\u7AEF\u53D8\u4E86");
    eq(round.delta.docsFetch, 3, "\u9000\u56DE\u9010\u7BC7\u53D6\u56DE");
    eq(round.result.report.filter((item3) => !item3.ok).length, 0, "\u6574\u8F6E\u540C\u6B65\u4E0D\u8BE5\u5931\u8D25");
    eq(readVaultFile("\u4E00.md", metaRoot), "\u8FDC\u7AEF\u6539\u8FC7\u7684\u7B2C\u4E00\u7BC7\u3002\n", "\u672C\u5730\u88AB\u6B63\u786E\u62C9\u53D6");
    ok(metaHarness.logs.warns.some((line) => line.includes("\u6279\u91CF\u8BFB\u53D6\u8FDC\u7AEF\u6587\u6863\u5143\u6570\u636E\u5931\u8D25")), "\u65E5\u5FD7\u8981\u8BF4\u660E\u9000\u56DE\u4E86\u9010\u7BC7\u6821\u9A8C");
    metaFake.rejectMetaQuery = false;
    const recovered = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 10 \u8F6E\uFF1A\u5143\u6570\u636E\u6062\u590D\u540E");
    eq(recovered.delta.docsFetch, 1, "\u53EA\u6709\u65F6\u95F4\u6233\u6CA1\u8865\u4E0A\u7684\u90A3\u7BC7\u53D6\u56DE\u4E00\u6B21");
    eq(recovered.delta.docsCreate + recovered.delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    const settled = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 11 \u8F6E\uFF1A\u65F6\u95F4\u6233\u8865\u9F50\u540E");
    eq(settled.delta.docsFetch, 0, "\u8865\u9F50\u540E\u56DE\u5230\u5FEB\u8DEF\u5F84");
    return "\u5143\u6570\u636E\u5931\u8D25\uFF1A\u9000\u56DE 3 \u6B21\u9010\u7BC7\u53D6\u56DE\u5E76\u6B63\u786E pull\u3001\u6574\u8F6E\u4E0D\u5931\u8D25\uFF1B\u6062\u590D\u540E 1 \u6B21\u53D6\u56DE\u8865\u9F50\u65F6\u95F4\u6233\uFF0C\u518D\u4E0B\u4E00\u8F6E\u56DE\u5230 0 \u6B21";
  });
  await scenario("53 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u5B89\u5168\u9600\u6253\u5F00\u65F6\u6BCF\u8F6E\u90FD\u53D6\u56DE\u5168\u6587", async () => {
    metaHarness.settings.docVerifyRemoteByContent = true;
    const round = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 12 \u8F6E\uFF1A\u5B89\u5168\u9600\u6253\u5F00");
    eq(round.delta.docsFetch, 3, "\u6253\u5F00\u5B89\u5168\u9600\u540E\u6BCF\u8F6E\u90FD\u53D6\u56DE\u5168\u6587\u6821\u9A8C");
    eq(round.delta.meta, 0, "\u4E0D\u518D\u9700\u8981\u5143\u6570\u636E\u8BF7\u6C42\uFF08\u56DE\u5230\u65E7\u884C\u4E3A\uFF09");
    eq(nonSkipCount(round.result.plan), 0, "\u5185\u5BB9\u6CA1\u53D8\u4ECD\u662F skip");
    eq(round.delta.docsCreate + round.delta.docsUpdate, 0, "0 \u6B21\u5199\u8BF7\u6C42");
    metaHarness.settings.docVerifyRemoteByContent = false;
    return "\u5B89\u5168\u9600\u6253\u5F00\uFF1Afetch=3\u3001meta=0\uFF08\u7B49\u4E8E\u6539\u9020\u524D\u884C\u4E3A\uFF09";
  });
  await scenario("54 \u5143\u6570\u636E\u5FEB\u8DEF\u5F84\uFF1A\u540C\u4E00\u79D2\u5185\u7684\u8FDC\u7AEF\u6539\u52A8\u4F1A\u88AB\u6F0F\u5224\uFF08\u5982\u5B9E\u590D\u73B0\u5E76\u8BF4\u660E\uFF09", async () => {
    const record = metaHarness.settings.state.docRecords["\u4E00.md"];
    ok(record, "\u7F3A\u5C11\u4E00.md \u7684\u6620\u5C04");
    metaFake.editDocContentWithoutTimeBump(record.documentId, "<title>\u4E00</title>\n\u540C\u4E00\u79D2\u5185\u7684\u8FDC\u7AEF\u6539\u52A8\u3002\n");
    const missed = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 13 \u8F6E\uFF1A\u5185\u5BB9\u53D8\u4E86\u4F46\u65F6\u95F4\u6233\u6CA1\u53D8");
    eq(missed.delta.docsFetch, 0, "\u65F6\u95F4\u6233\u6CA1\u53D8\u5C31\u4E0D\u53D6\u56DE\uFF08\u8FD9\u662F\u5FEB\u8DEF\u5F84\u7684\u5DF2\u77E5\u4EE3\u4EF7\uFF09");
    eq(nonSkipCount(missed.result.plan), 0, "\u672C\u8F6E\u5224\u4E3A skip");
    eq(readVaultFile("\u4E00.md", metaRoot), "\u8FDC\u7AEF\u6539\u8FC7\u7684\u7B2C\u4E00\u7BC7\u3002\n", "\u672C\u5730\u8FD9\u8F6E\u4E0D\u4F1A\u66F4\u65B0");
    eq(metaFake.docModifyTimeOf(record.documentId), record.remoteModifiedTime, "\u8FD9\u4E00\u8F6E\u65F6\u95F4\u6233\u786E\u5B9E\u6CA1\u53D8\uFF08\u6F0F\u5224\u7684\u524D\u63D0\uFF09");
    metaHarness.settings.docVerifyRemoteByContent = true;
    const detected = await runDocRound(metaHarness, "\u5143\u6570\u636E\u7B2C 14 \u8F6E\uFF1A\u6253\u5F00\u5B89\u5168\u9600\u540E\u7ACB\u523B\u53D1\u73B0");
    eq(detected.result.plan.counts.pull ?? 0, 1, "\u5B89\u5168\u9600\u80FD\u7ACB\u523B\u53D1\u73B0\u6F0F\u5224\u7684\u6539\u52A8");
    eq(readVaultFile("\u4E00.md", metaRoot), "\u540C\u4E00\u79D2\u5185\u7684\u8FDC\u7AEF\u6539\u52A8\u3002\n", "\u672C\u5730\u88AB\u62C9\u53D6\u66F4\u65B0");
    metaHarness.settings.docVerifyRemoteByContent = false;
    return "\u65F6\u95F4\u6233\u6CA1\u53D8\u4F46\u5185\u5BB9\u53D8\u4E86\uFF1A\u5FEB\u8DEF\u5F84\u6F0F\u5224 1 \u8F6E\uFF08\u5982\u5B9E\u590D\u73B0\uFF09\uFF0C\u5F00\u5B89\u5168\u9600\u7ACB\u523B\u8865\u4E0A";
  });
  await scenario("55 \u516C\u5F0F\uFF1A\u8FDC\u7AEF\u53EA\u5DEE\u6392\u7248\u65F6\u4FDD\u7559\u672C\u5730\u5E03\u5C40\u5E76\u4FEE\u590D\u8F6C\u4E49", async () => {
    const formulaRoot = import_node_path.default.join(TMP_ROOT, "vault-formula");
    const rel = "\u516C\u5F0F\u6392\u7248\u573A\u666F.md";
    const original = "\u516C\u5F0F\u6392\u7248\u573A\u666F\uFF08\u573A\u666F 55\uFF09\n\n\u8BB2\u89E3 $$a=b$$ \u6536\u5C3E\n\n\u884C\u5185\u516C\u5F0F $URL = path#fragment$\n";
    writeDocVault(formulaRoot, { [rel]: original });
    const formulaFake = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(formulaFake.handler);
    const fh = createDocHarness(formulaFake, formulaRoot);
    const pushRound = await runDocRound(fh, "\u573A\u666F 55\uFF1A\u5148\u4E0A\u4F20\u65B0\u7B14\u8BB0");
    eq(pushRound.result.plan.counts["create-remote"] ?? 0, 1, "create-remote \u6570\u91CF");
    const sent = String(createDocRequests(formulaFake)[0]?.body?.content ?? "");
    ok(sent.includes('\u8BB2\u89E3\n\n<p align="center"><latex>a=b</latex></p>\n\n\u6536\u5C3E'), `\u5757\u7EA7\u516C\u5F0F\u5E94\u72EC\u5360\u6BB5\u843D\uFF1A${sent}`);
    ok(sent.includes("<latex>URL = path\\\\#fragment</latex>"), `\u884C\u5185\u516C\u5F0F\u7684 # \u5E94\u88AB\u8F6C\u4E49\uFF1A${sent}`);
    const record = fh.settings.state.docRecords[rel];
    ok(record, "\u7F3A\u5C11\u6620\u5C04\u8BB0\u5F55");
    const normalized = applyRules(
      "toFeishu",
      original,
      { relPath: rel, documentTitle: "\u516C\u5F0F\u6392\u7248\u573A\u666F", localContent: original },
      defaultRulesFile()
    );
    formulaFake.setDocContent(record.documentId, normalized);
    const cosmeticRound = await runDocRound(fh, "\u573A\u666F 55\uFF1A\u8FDC\u7AEF\u53EA\u6709\u6392\u7248\u5DEE\u5F02");
    ok(childItems(cosmeticRound.result.plan, "pull").includes(rel), "\u8BA1\u5212\u91CC\u4ECD\u5E94\u5224\u4E3A pull");
    eq(readVaultFile(rel, formulaRoot), normalizeObsidianMath(original, defaultRulesFile()), "\u4FDD\u7559\u672C\u5730\u6BB5\u843D\u6392\u7248\uFF0C\u53EA\u4FEE\u590D\u65E0\u6CD5\u6E32\u67D3\u7684\u88F8 #");
    const stableRound = await runDocRound(fh, "\u573A\u666F 55\uFF1A\u786E\u8BA4\u57FA\u7EBF\u5DF2\u8DDF\u4E0A");
    ok(childItems(stableRound.result.plan, "skip").includes(rel), "\u57FA\u7EBF\u66F4\u65B0\u540E\u8BE5\u7B14\u8BB0\u5E94\u5224\u4E3A skip");
    ok(!childItems(stableRound.result.plan, "pull").includes(rel), "\u4E0D\u5E94\u53CD\u590D\u5224\u5B9A\u4E3A pull");
    const realEdit = `${normalized}\u8FDC\u7AEF\u771F\u5B9E\u65B0\u589E\u4E00\u884C\uFF0C\u7528\u6765\u786E\u8BA4\u771F\u6B63\u7684\u6539\u52A8\u4ECD\u4F1A\u62C9\u53D6\u3002
`;
    formulaFake.setDocContent(record.documentId, realEdit);
    const realRound = await runDocRound(fh, "\u573A\u666F 55\uFF1A\u8FDC\u7AEF\u771F\u5B9E\u6539\u52A8");
    ok(childItems(realRound.result.plan, "pull").includes(rel), "\u771F\u5B9E\u8FDC\u7AEF\u6539\u52A8\u4ECD\u5E94\u8D70 pull");
    ok(readVaultFile(rel, formulaRoot).includes("\u8FDC\u7AEF\u771F\u5B9E\u65B0\u589E\u4E00\u884C\uFF0C\u7528\u6765\u786E\u8BA4\u771F\u6B63\u7684\u6539\u52A8\u4ECD\u4F1A\u62C9\u53D6"), "\u771F\u5B9E\u6539\u52A8\u5E94\u88AB\u62C9\u53D6\u5230\u672C\u5730");
    const idleRound = await runDocRound(fh, "\u573A\u666F 55\uFF1A\u5E38\u89C4\u540C\u6B65\u5E94\u4E3A skip");
    ok(childItems(idleRound.result.plan, "skip").includes(rel), "\u5E38\u89C4\u540C\u6B65\u5E94\u5224\u4E3A skip");
    const updatesBefore = formulaFake.counters.docsUpdate;
    const forced = await fh.engine.run({ mode: "push", forcePush: true, confirm: async () => "all" });
    ok(childItems(forced.plan, "push").includes(rel), `\u5F3A\u5236\u91CD\u63A8\u5E94\u5305\u542B\u672C\u7B14\u8BB0\uFF1A${childItems(forced.plan, "push").join("|")}`);
    eq(formulaFake.counters.docsUpdate - updatesBefore, 1, "\u5F3A\u5236\u91CD\u63A8\u5E94\u771F\u7684\u5199\u4E00\u6B21\u98DE\u4E66");
    const passThrough = formulaFake.handler;
    __setRequestUrlHandler(
      (options) => options.method === "PUT" && options.url.includes("/docs_ai/v1/documents/") ? new Promise(() => {
      }) : passThrough(options)
    );
    setRequestBudgetForTest(100);
    const hungStartedAt = Date.now();
    console.log("\n=== \u573A\u666F 55\uFF1A\u8BF7\u6C42\u88AB\u6302\u4F4F\uFF08\u7528\u5F3A\u5236\u91CD\u63A8\u89E6\u53D1 PUT\uFF09===");
    const hung = await fh.engine.run({ mode: "push", forcePush: true, confirm: async () => "all" });
    const hungMs = Date.now() - hungStartedAt;
    setRequestBudgetForTest(void 0);
    const hungFailures = hung.report.filter((entry) => !entry.ok);
    ok(childItems(hung.plan, "push").includes(rel), "\u6302\u4F4F\u90A3\u8F6E\u5E94\u628A\u672C\u7B14\u8BB0\u5224\u6210 push");
    ok(hungFailures.length > 0, "\u6302\u4F4F\u7684\u8BF7\u6C42\u5E94\u62A5\u5931\u8D25\uFF0C\u4E0D\u80FD\u9759\u9ED8\u8DF3\u8FC7");
    ok(
      hungFailures.some((entry) => /没有响应|请求超时/.test(entry.message ?? "")),
      `\u5931\u8D25\u539F\u56E0\u5E94\u662F\u8D85\u65F6\uFF1A${hungFailures.map((entry) => entry.message).join(" | ")}`
    );
    ok(hungMs < 3e4, `\u8D85\u65F6\u540E\u5E94\u53CA\u65F6\u7ED3\u675F\uFF0C\u5B9E\u9645 ${hungMs}ms`);
    __setRequestUrlHandler(fake2.handler);
    return "\u6392\u7248\u5DEE\u5F02\u4E0D\u56DE\u5199\u3001\u771F\u5B9E\u6539\u52A8\u4ECD\u62C9\u53D6\u3001\u5F3A\u5236\u91CD\u63A8\u53EF\u7528\u3001\u6302\u4F4F\u4F1A\u8D85\u65F6\u62A5\u9519";
  });
  await scenario("56 \u89C4\u5219\u5347\u7EA7\uFF1A\u9884\u89C8\u53EF\u89C1\u3001\u5237\u65B0\u4E00\u6B21\u3001\u8FDC\u7AEF\u4FEE\u6539\u4E0D\u88AB\u8986\u76D6", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "vault-rule-upgrade");
    writeDocVault(root, { "\u516C\u5F0F.md": "$$ URL = path#fragment $$\n", "\u6B63\u6587.md": "\u539F\u6587\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root);
    await runDocRound(h2, "\u89C4\u5219\u5347\u7EA7\uFF1A\u5EFA\u7ACB\u57FA\u7EBF");
    const formula = h2.settings.state.docRecords["\u516C\u5F0F.md"];
    const prose = h2.settings.state.docRecords["\u6B63\u6587.md"];
    delete formula.publishRulesFingerprint;
    delete prose.publishRulesFingerprint;
    fake3.editDocContentWithoutTimeBump(prose.documentId, "<title>\u6B63\u6587</title>\n\u98DE\u4E66\u65B0\u6539\u52A8\n");
    const writesBefore = fake3.counters.docsUpdate;
    const preview = await h2.engine.run({ mode: "both", dryRun: true });
    eq(preview.plan.counts.push ?? 0, 1, "\u53EA\u5237\u65B0\u8FDC\u7AEF\u672A\u6539\u8FC7\u7684\u516C\u5F0F\u7B14\u8BB0");
    eq(preview.plan.counts.pull ?? 0, 1, "\u4F18\u5148\u63A5\u6536\u98DE\u4E66\u65B0\u6539\u52A8");
    eq(fake3.counters.docsUpdate, writesBefore, "\u9884\u89C8\u4E0D\u5199\u8FDC\u7AEF");
    eq(formula.publishRulesFingerprint, void 0, "\u9884\u89C8\u4E0D\u63D0\u524D\u8BB0\u89C4\u5219\u6210\u529F");
    ok(preview.plan.items.find((entry) => entry.relPath === "\u516C\u5F0F.md")?.rulesRefresh, "\u8BA1\u5212\u5E94\u6807\u8BB0\u89C4\u5219\u5237\u65B0");
    const result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
    ok(result.report.every((entry) => entry.ok), "\u89C4\u5219\u5347\u7EA7\u6267\u884C\u6210\u529F");
    eq(readVaultFile("\u516C\u5F0F.md", root), "$$ URL = path#fragment $$\n", "\u539F\u7A3F\u4E0D\u6539\u52A8");
    eq(readVaultFile("\u6B63\u6587.md", root), "\u98DE\u4E66\u65B0\u6539\u52A8\n", "\u98DE\u4E66\u6539\u52A8\u4FDD\u7559");
    const stable = await runDocRound(h2, "\u89C4\u5219\u5347\u7EA7\uFF1A\u91CD\u590D\u8FD0\u884C");
    eq(stable.delta.docsUpdate, 0, "\u5347\u7EA7\u53EA\u5237\u65B0\u4E00\u6B21");
    eq(nonSkipCount(stable.result.plan), 0, "\u540E\u7EED\u8FD0\u884C\u7A33\u5B9A");
    __setRequestUrlHandler(fake3.handler);
    return "\u65E7\u57FA\u7EBF\u5237\u65B0\u4E00\u6B21\uFF1B\u9884\u89C8\u4E0D\u5199\uFF1B\u540C\u79D2\u8FDC\u7AEF\u53D8\u66F4\u4ECD\u4F18\u5148\u62C9\u53D6";
  });
  await scenario("57 \u89C4\u5219\u5237\u65B0\uFF1A\u9884\u89C8\u540E\u8FDC\u7AEF\u6216\u89C4\u5219\u6539\u53D8\u65F6\u505C\u6B62\u8986\u76D6", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "vault-rule-preview-race");
    writeDocVault(root, { "\u516C\u5F0F.md": "$$x$$\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root);
    await runDocRound(h2, "\u9884\u89C8\u7ADE\u6001\uFF1A\u5EFA\u7ACB\u57FA\u7EBF");
    const record = h2.settings.state.docRecords["\u516C\u5F0F.md"];
    delete record.publishRulesFingerprint;
    const preview = await h2.engine.run({ mode: "both", dryRun: true });
    const writesBefore = fake3.counters.docsUpdate;
    fake3.editDocContentWithoutTimeBump(record.documentId, "<title>\u516C\u5F0F</title>\n\u9884\u89C8\u540E\u98DE\u4E66\u65B0\u589E\n");
    const executed = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
    eq(fake3.counters.docsUpdate, writesBefore, "\u8FDC\u7AEF\u6539\u53D8\u65F6\u4E0D\u8986\u76D6");
    ok(executed.report.some((entry) => !entry.ok && entry.message?.includes("\u98DE\u4E66\u6B63\u6587\u5DF2\u6539\u53D8")), "\u62A5\u544A\u9700\u8BF4\u660E\u7ADE\u6001");
    eq(record.publishRulesFingerprint, void 0, "\u5931\u8D25\u4E0D\u80FD\u8BB0\u6210\u529F\u6307\u7EB9");
    const rulesPath = import_node_path.default.join(root, RULES_PATH);
    const rules = JSON.parse(import_node_fs.default.readFileSync(rulesPath, "utf8"));
    rules.toFeishu.find((entry) => entry.id === "native-math").enabled = false;
    import_node_fs.default.writeFileSync(rulesPath, JSON.stringify(rules));
    let error = "";
    try {
      await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
    } catch (caught) {
      error = String(caught);
    }
    ok(error.includes("\u89C4\u5219\u53D1\u751F\u53D8\u5316"), "\u89C4\u5219\u6539\u53D8\u9700\u8981\u91CD\u65B0\u9884\u89C8");
    eq(fake3.counters.docsUpdate, writesBefore, "\u65E7\u8BA1\u5212\u4E0D\u80FD\u7528\u4E8E\u65B0\u89C4\u5219");
    return "\u6267\u884C\u524D\u590D\u6838\u6B63\u6587\uFF1B\u9884\u89C8\u540E\u6539\u89C4\u5219\u4F1A\u62D2\u7EDD\u65E7\u8BA1\u5212";
  });
  await scenario("58 \u539F\u7A3F\u8BCA\u65AD\uFF1A\u9ED8\u8BA4\u5173\u95ED\uFF0C\u624B\u52A8\u5F00\u542F\u53EF\u89C1\uFF0C\u5173\u95ED\u540E\u4E0D\u518D\u63D0\u793A", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "vault-source-warning");
    const content2 = "### \u6807\u9898\n\\$\\$\ny\\_{\\text{benign}}\n# \\text{\u70B9\u51FB\u5E16\u5B50}\n";
    writeDocVault(root, { "\u635F\u574F\u516C\u5F0F.md": content2 });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root);
    const initial = await h2.engine.run({ mode: "both", dryRun: true });
    eq(initial.plan.warnings?.length ?? 0, 0, "\u9ED8\u8BA4\u5173\u95ED\u539F\u7A3F\u683C\u5F0F\u63D0\u793A");
    const rulesPath = import_node_path.default.join(root, RULES_PATH);
    const rules = JSON.parse(import_node_fs.default.readFileSync(rulesPath, "utf8"));
    rules.toFeishu.find((entry) => entry.id === "source-format-diagnostics").enabled = true;
    import_node_fs.default.writeFileSync(rulesPath, JSON.stringify(rules));
    const preview = await h2.engine.run({ mode: "both", dryRun: true });
    ok(preview.plan.warnings?.some((w) => w.message.includes("\u7B2C 2 \u884C") && w.message.includes("\u8F6C\u4E49")), "\u9884\u89C8\u9700\u663E\u793A\u539F\u7A3F\u884C\u53F7");
    const result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
    ok(result.report.some((entry) => entry.message?.includes("\u539F\u7A3F\u7B2C 2 \u884C")), "\u4E0A\u4F20\u62A5\u544A\u9700\u4FDD\u7559\u8B66\u544A");
    eq(readVaultFile("\u635F\u574F\u516C\u5F0F.md", root), content2, "\u8BCA\u65AD\u4E0D\u731C\u6D4B\u3001\u4FEE\u6539\u539F\u6587");
    rules.toFeishu.find((entry) => entry.id === "source-format-diagnostics").enabled = false;
    import_node_fs.default.writeFileSync(rulesPath, JSON.stringify(rules));
    const next = await h2.engine.run({ mode: "both", dryRun: true });
    eq(next.plan.warnings?.length ?? 0, 0, "\u5173\u95ED\u8BCA\u65AD\u540E\u65E0\u63D0\u793A");
    eq(nonSkipCount(next.plan), 0, "\u8BCA\u65AD\u5F00\u5173\u4E0D\u5F15\u53D1\u91CD\u63A8");
    return "\u8BCA\u65AD\u8986\u76D6\u9884\u89C8\u548C\u4E0A\u4F20\u62A5\u544A\uFF0C\u4E0D\u6539\u53D8\u539F\u7A3F\uFF0C\u4E5F\u4E0D\u5F15\u53D1\u65E0\u610F\u4E49\u91CD\u63A8";
  });
  await scenario("59 \u53CC\u5411\u516C\u5F0F\uFF1A\u62C9\u53D6\u6E05\u7406\u884C\u5185\u8FB9\u7F18\u7A7A\u683C\uFF0C\u4FDD\u7559\u5757\u7EA7\u516C\u5F0F\u548C\u6587\u5B57\u5185\u90E8\u7A7A\u683C", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "vault-math-pull");
    const rel = "\u6570\u5B66.md";
    writeDocVault(root, { [rel]: "\u539F\u7A3F $x$\u3002\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root);
    await runDocRound(h2, "\u53CC\u5411\u516C\u5F0F\uFF1A\u5EFA\u7ACB\u57FA\u7EBF");
    const record = h2.settings.state.docRecords[rel];
    const block = "$$  \n\\begin{aligned}\n a &= b \\\\\n c &= d\n\\end{aligned}  \n$$";
    const remote = `\u65B0\u589E $ x + \\text{Agent Memory} $\uFF0C\u4EF7\u683C $5 \u548C $10\u3002

${block}

\u793A\u4F8B\uFF1A

\`\`\`latex
$ x $
\`\`\`
`;
    fake3.setDocContent(record.documentId, `<title>\u6570\u5B66</title>
${remote}`);
    const pulled = await runDocRound(h2, "\u53CC\u5411\u516C\u5F0F\uFF1A\u8FDC\u7AEF\u65B0\u589E\u5185\u5BB9");
    eq(pulled.result.plan.counts.pull, 1, "\u5FC5\u987B\u62C9\u53D6\u771F\u5B9E\u6539\u52A8");
    const expected = remote.replace("$ x + \\text{Agent Memory} $", "$x + \\text{Agent Memory}$");
    eq(readVaultFile(rel, root), expected, "\u4EC5\u6E05\u7406\u516C\u5F0F\u8FB9\u7F18\u7A7A\u767D\uFF0C\u4EF7\u683C\u3001\u5757\u7EA7\u53CA\u4EE3\u7801\u4E0D\u6539");
    const stable = await runDocRound(h2, "\u53CC\u5411\u516C\u5F0F\uFF1A\u590D\u8DD1");
    eq(nonSkipCount(stable.result.plan), 0, "\u89C4\u8303\u5316\u540E\u4E0D\u53EF\u5FAA\u73AF\u62C9\u53D6\u6216\u63A8\u9001");
    eq(stable.delta.docsUpdate, 0, "\u4E0D\u53CD\u590D\u91CD\u5199\u98DE\u4E66");
    import_node_fs.default.unlinkSync(import_node_path.default.join(root, rel));
    delete h2.settings.state.docRecords[rel];
    const firstPull = await runDocRound(h2, "\u53CC\u5411\u516C\u5F0F\uFF1A\u9996\u6B21\u4E0B\u8F7D");
    eq(firstPull.result.plan.counts["create-local"], 1, "\u9996\u6B21\u4E0B\u8F7D");
    eq(readVaultFile(rel, root), expected, "\u9996\u6B21\u4E0B\u8F7D\u4E5F\u5E94\u7528\u4E0B\u884C\u516C\u5F0F\u89C4\u5219");
    return "\u666E\u901A\u62C9\u53D6\u4E0E\u9996\u6B21\u4E0B\u8F7D\u5747\u4FDD\u8BC1\u884C\u5185\u516C\u5F0F\u6709\u6548\uFF0C\u5757\u7EA7\u7A7A\u767D/\u6587\u5B57/\u4EE3\u7801\u4E0D\u53D8\uFF0C\u540E\u7EED\u540C\u6B65\u7A33\u5B9A";
  });
  await scenario("60 \u6392\u7248\u5FEB\u8DEF\u5F84\uFF1A\u4FEE\u590D\u5DF2\u6709\u672C\u5730\u884C\u5185\u7A7A\u683C\uFF0C\u540C\u65F6\u4FDD\u7559\u4F5C\u8005\u6BB5\u843D", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "vault-math-cosmetic");
    const rel = "\u7A7A\u683C.md";
    const original = "\u6B63\u6587 $ x + \\text{Agent Memory} $\u3002\n\n\u8BB2\u89E3 $$ a=b $$ \u6536\u5C3E\n";
    writeDocVault(root, { [rel]: original });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root);
    await runDocRound(h2, "\u6392\u7248\u5FEB\u8DEF\u5F84\uFF1A\u5EFA\u7ACB\u57FA\u7EBF");
    const record = h2.settings.state.docRecords[rel];
    fake3.setDocContent(record.documentId, "<title>\u7A7A\u683C</title>\n\u6B63\u6587 $   x + \\text{Agent Memory}   $\u3002\n\n\u8BB2\u89E3\n\n$$a=b$$\n\n\u6536\u5C3E\n");
    const result = await runDocRound(h2, "\u6392\u7248\u5FEB\u8DEF\u5F84\uFF1A\u7A7A\u683C\u4E5F\u5FC5\u987B\u4FEE\u590D");
    eq(readVaultFile(rel, root), original.replace("$ x + \\text{Agent Memory} $", "$x + \\text{Agent Memory}$"), "\u4EC5\u4FEE\u590D\u5B9A\u754C\u7B26\u7A7A\u767D\uFF0C\u4E0D\u628A\u98DE\u4E66\u6BB5\u843D\u6392\u7248\u8986\u76D6\u672C\u5730");
    ok(result.result.report.some((entry) => entry.action === "pull" && entry.message?.includes("\u4FEE\u590D")), "\u7ED3\u679C\u8BF4\u660E\u672C\u5730\u4FEE\u590D");
    const stable = await runDocRound(h2, "\u6392\u7248\u5FEB\u8DEF\u5F84\uFF1A\u590D\u8DD1");
    eq(nonSkipCount(stable.result.plan), 0, "\u4FEE\u590D\u53EA\u6267\u884C\u4E00\u6B21");
    return "\u4E0D\u518D\u628A\u65E0\u6CD5\u6E32\u67D3\u7684\u7A7A\u683C\u5F53\u6210\u53EF\u5FFD\u7565\u5DEE\u5F02\uFF1B\u539F\u6709\u6BB5\u843D\u4FDD\u6301";
  });
  await scenario("61 \u4E0B\u884C\u516C\u5F0F\u89C4\u5219\uFF1A\u53EF\u72EC\u7ACB\u5173\u95ED\uFF0C\u9884\u89C8\u540E\u6539\u89C4\u5219\u5FC5\u987B\u91CD\u65B0\u786E\u8BA4\u8BA1\u5212", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "vault-math-toggle");
    writeDocVault(root, { "\u5F00\u5173.md": "\u539F\u7A3F\n" });
    const fake3 = new FakeFeishu({ seedRootNode: false });
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root);
    await runDocRound(h2, "\u4E0B\u884C\u89C4\u5219\uFF1A\u5EFA\u7ACB\u57FA\u7EBF");
    const record = h2.settings.state.docRecords["\u5F00\u5173.md"];
    fake3.setDocContent(record.documentId, "<title>\u5F00\u5173</title>\n\u8FDC\u7AEF $ x $\n");
    const preview = await h2.engine.run({ mode: "both", dryRun: true });
    const rulesPath = import_node_path.default.join(root, RULES_PATH);
    const rules = JSON.parse(import_node_fs.default.readFileSync(rulesPath, "utf8"));
    rules.toObsidian.find((entry) => entry.id === "math-trim-inline-spaces").enabled = false;
    import_node_fs.default.writeFileSync(rulesPath, JSON.stringify(rules));
    let error = "";
    try {
      await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
    } catch (caught) {
      error = String(caught);
    }
    ok(error.includes("\u89C4\u5219\u53D1\u751F\u53D8\u5316"), "\u4E0B\u884C\u8BBE\u7F6E\u6539\u53D8\u5E94\u62D2\u7EDD\u65E7\u8BA1\u5212");
    eq(readVaultFile("\u5F00\u5173.md", root), "\u539F\u7A3F\n", "\u65E7\u8BA1\u5212\u4E0D\u6267\u884C");
    await runDocRound(h2, "\u4E0B\u884C\u89C4\u5219\uFF1A\u6309\u65B0\u89C4\u5219\u91CD\u8DD1");
    eq(readVaultFile("\u5F00\u5173.md", root), "\u8FDC\u7AEF $ x $\n", "\u7528\u6237\u5173\u95ED\u6E05\u7406\u65F6\u5E94\u539F\u6837\u4FDD\u7559");
    return "\u4E0B\u884C\u5F00\u5173\u72EC\u7ACB\u751F\u6548\uFF0C\u65E7\u9884\u89C8\u4E0D\u4F1A\u88AB\u5957\u7528\u5230\u65B0\u89C4\u5219";
  });
  for (const mode of ["md", "doc"]) {
    await scenario(`\u9884\u89C8\u4FDD\u62A4\uFF08${mode}\uFF09\uFF1A\u666E\u901A\u8986\u76D6\u524D\u590D\u6838\u4E24\u7AEF`, async () => {
      const root = import_node_path.default.join(TMP_ROOT, `preview-push-${mode}`);
      writeDocVault(root, { "A.md": "\u539F\u6587\n" });
      const fake3 = new FakeFeishu();
      __setRequestUrlHandler(fake3.handler);
      const h2 = mode === "doc" ? createDocHarness(fake3, root, { rootNodeToken: ROOT_NODE }) : createHarness(fake3, { vaultRoot: root });
      await h2.engine.run({ mode: "both" });
      writeVaultFile("A.md", "\u672C\u5730\u6539\u52A8\n", root);
      const preview = await h2.engine.run({ mode: "both", dryRun: true });
      eq(preview.plan.counts.push, 1, "\u5E94\u8BA1\u5212\u8986\u76D6");
      const docId = h2.settings.state.docRecords["A.md"]?.documentId;
      if (docId)
        fake3.setDocContent(docId, "<title>A</title>\n\u98DE\u4E66\u540E\u6539\n");
      else
        fake3.editRemote("A.md", "\u98DE\u4E66\u540E\u6539\n");
      const before = fake3.counters.docsUpdate + fake3.counters.uploadAll;
      const result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      eq(fake3.counters.docsUpdate + fake3.counters.uploadAll, before, "\u4E0D\u80FD\u8986\u76D6\u65B0\u8FDC\u7AEF\u5185\u5BB9");
      ok(result.report.some((entry) => !entry.ok && entry.message?.includes("\u5DF2\u6539\u53D8")), "\u5E94\u62A5\u544A\u8FC7\u671F\u5185\u5BB9");
      eq(readVaultFile("A.md", root), "\u672C\u5730\u6539\u52A8\n", "\u672C\u5730\u4FDD\u7559");
      return "\u786E\u8BA4\u524D\u65B0\u589E\u7684\u8FDC\u7AEF\u6539\u52A8\u4FDD\u7559\uFF0C\u96F6\u8986\u76D6\u8BF7\u6C42";
    });
    await scenario(`\u5220\u9664\u4FDD\u62A4\uFF08${mode}\uFF09\uFF1A\u9884\u89C8\u540E\u672C\u5730\u4FEE\u6539\u3001\u6062\u590D\u3001\u8FDC\u7AEF\u4FEE\u6539`, async () => {
      const root = import_node_path.default.join(TMP_ROOT, `preview-delete-${mode}`);
      writeDocVault(root, { "A.md": "\u539F\u6587\n", "B.md": "\u5F85\u5220\u9664\n" });
      const fake3 = new FakeFeishu();
      __setRequestUrlHandler(fake3.handler);
      const settings = { rootNodeToken: ROOT_NODE, propagateLocalDelete: true, propagateRemoteDelete: true };
      const h2 = mode === "doc" ? createDocHarness(fake3, root, settings) : createHarness(fake3, { vaultRoot: root, settings });
      await h2.engine.run({ mode: "both" });
      const docId = h2.settings.state.docRecords["A.md"]?.documentId;
      if (docId)
        fake3.removeDocumentNode(docId);
      else
        fake3.removeRemoteFile("A.md");
      let preview = await h2.engine.run({ mode: "both", dryRun: true });
      eq(preview.plan.counts["delete-local"], 1, "\u5E94\u8BA1\u5212\u5220\u9664\u672C\u5730");
      writeVaultFile("A.md", "\u9884\u89C8\u540E\u7684\u65B0\u6587\u5B57\n", root);
      let result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      ok(result.report.some((entry) => !entry.ok && entry.action === "delete-local"), "\u65B0\u672C\u5730\u5185\u5BB9\u5E94\u963B\u6B62\u5220\u9664");
      eq(readVaultFile("A.md", root), "\u9884\u89C8\u540E\u7684\u65B0\u6587\u5B57\n", "\u672C\u5730\u65B0\u5185\u5BB9\u4ECD\u5B58\u5728");
      import_node_fs.default.unlinkSync(import_node_path.default.join(root, "B.md"));
      preview = await h2.engine.run({ mode: "both", dryRun: true });
      eq(preview.plan.counts["delete-remote"], 1, "\u5E94\u8BA1\u5212\u5220\u9664\u8FDC\u7AEF");
      writeVaultFile("B.md", "\u7528\u6237\u6062\u590D\n", root);
      result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      ok(result.report.some((entry) => !entry.ok && entry.action === "delete-remote"), "\u6062\u590D\u672C\u5730\u5E94\u963B\u6B62\u8FDC\u7AEF\u5220\u9664");
      import_node_fs.default.unlinkSync(import_node_path.default.join(root, "B.md"));
      preview = await h2.engine.run({ mode: "both", dryRun: true });
      const bId = h2.settings.state.docRecords["B.md"]?.documentId;
      if (bId)
        fake3.setDocContent(bId, "<title>B</title>\n\u8FDC\u7AEF\u65B0\u6587\u5B57\n");
      else
        fake3.editRemote("B.md", "\u8FDC\u7AEF\u65B0\u6587\u5B57\n");
      result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      ok(result.report.some((entry) => !entry.ok && entry.action === "delete-remote"), "\u65B0\u8FDC\u7AEF\u5185\u5BB9\u5E94\u963B\u6B62\u5220\u9664");
      eq(fake3.counters.deleteFile, 0, "\u672A\u53D1\u9001\u4EFB\u4F55\u8FDC\u7AEF\u5220\u9664\u8BF7\u6C42");
      return "\u4E09\u79CD\u9884\u89C8\u540E\u53D8\u5316\u5747\u4E0D\u4F1A\u8BEF\u5220\u7B14\u8BB0";
    });
    await scenario(`\u72B6\u6001\u4FDD\u62A4\uFF08${mode}\uFF09\uFF1A\u76EE\u6807\u53D8\u66F4\u4F7F\u65E7\u9884\u89C8\u5931\u6548\uFF0C\u81EA\u52A8\u540C\u6B65\u4E0D\u5220\u9664`, async () => {
      const root = import_node_path.default.join(TMP_ROOT, `preview-target-${mode}`);
      writeDocVault(root, { "A.md": "\u539F\u6587\n" });
      const fake3 = new FakeFeishu();
      __setRequestUrlHandler(fake3.handler);
      const settings = { rootNodeToken: ROOT_NODE, propagateLocalDelete: true };
      const h2 = mode === "doc" ? createDocHarness(fake3, root, settings) : createHarness(fake3, { vaultRoot: root, settings });
      await h2.engine.run({ mode: "both" });
      import_node_fs.default.unlinkSync(import_node_path.default.join(root, "A.md"));
      const preview = await h2.engine.run({ mode: "both", dryRun: true });
      h2.settings.rootNodeToken = "another-root";
      let error = "";
      try {
        await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      } catch (caught) {
        error = String(caught);
      }
      ok(error.includes("\u91CD\u65B0\u9884\u89C8"), "\u76EE\u6807\u6539\u53D8\u62D2\u7EDD\u65E7\u9884\u89C8");
      h2.settings.rootNodeToken = ROOT_NODE;
      const automatic = await h2.engine.run({ mode: "both", allowDeletes: false });
      eq(automatic.plan.counts["delete-remote"] ?? 0, 0, "\u81EA\u52A8\u540C\u6B65\u4E0D\u6267\u884C\u5220\u9664");
      eq(automatic.plan.counts["local-deleted"], 1, "\u81EA\u52A8\u540C\u6B65\u7ED9\u51FA\u5F85\u5904\u7406\u63D0\u793A");
      eq(fake3.counters.deleteFile, 0, "\u8FDC\u7AEF\u7B14\u8BB0\u4ECD\u4FDD\u7559");
      return "\u65E7\u8BA1\u5212\u4E0D\u53EF\u5199\u5165\u65B0\u76EE\u6807\uFF0C\u5B9A\u65F6\u540C\u6B65\u4FDD\u7559\u5F85\u5220\u9664\u9879";
    });
    await scenario(`\u6620\u5C04\u4FDD\u62A4\uFF08${mode}\uFF09\uFF1A\u9884\u89C8\u540E\u6539\u672C\u5730\u4E0D\u80FD\u8BEF\u8BB0\u4E3A\u5DF2\u540C\u6B65`, async () => {
      const root = import_node_path.default.join(TMP_ROOT, `preview-link-${mode}`);
      writeDocVault(root, { "A.md": "\u539F\u6587\n" });
      const fake3 = new FakeFeishu();
      __setRequestUrlHandler(fake3.handler);
      const h2 = mode === "doc" ? createDocHarness(fake3, root, { rootNodeToken: ROOT_NODE }) : createHarness(fake3, { vaultRoot: root });
      await h2.engine.run({ mode: "both" });
      h2.settings.state.records = {};
      h2.settings.state.docRecords = {};
      const preview = await h2.engine.run({ mode: "both", dryRun: true });
      eq(preview.plan.counts.link, 1, "\u76F8\u540C\u5185\u5BB9\u8BA1\u5212\u5EFA\u7ACB\u6620\u5C04");
      writeVaultFile("A.md", "\u7528\u6237\u65B0\u6539\u52A8\n", root);
      const result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      ok(result.report.some((entry) => !entry.ok && entry.action === "link"), "\u4E0D\u80FD\u628A\u65B0\u6539\u52A8\u8BB0\u6210\u540C\u6B65\u6210\u529F");
      eq(Object.keys(h2.settings.state.records).length + Object.keys(h2.settings.state.docRecords).length, 0, "\u5931\u8D25\u4E0D\u5EFA\u7ACB\u57FA\u7EBF");
      return "\u672C\u5730\u7F16\u8F91\u4E0D\u4F1A\u88AB\u65E7 link \u8BA1\u5212\u541E\u6389";
    });
  }
  await scenario("\u4E8C\u5F00\uFF1A\u5355\u7BC7\u4E91\u6587\u6863\uFF08/docx/\uFF0C\u4E0D\u5728\u77E5\u8BC6\u5E93\uFF09\u4EC5\u62C9\u53D6\u4E0E\u66F4\u65B0\u8DDF\u8FDB", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "single-doc");
    writeDocVault(root, {});
    import_node_fs.default.mkdirSync(root, { recursive: true });
    const fake3 = new FakeFeishu();
    __setRequestUrlHandler(fake3.handler);
    const DOC_ID = "doxcnSingleDoc01";
    fake3.seedStandaloneDoc(
      DOC_ID,
      "\u59DA\u91D1\u521A\u63D0\u793A\u8BCD\u5408\u96C6",
      '<title>\u59DA\u91D1\u521A\u63D0\u793A\u8BCD\u5408\u96C6</title>\n\u6B63\u6587\u5F00\u59CB\u3002\n\n<callout emoji="\u2122\uFE0F">\u6301\u7EED\u66F4\u65B0</callout>\n\n<cite doc-id="abc123">\u53E6\u4E00\u7BC7</cite>\n'
    );
    const h2 = createDocHarness(fake3, root, {
      spaceId: "",
      rootNodeToken: "",
      docSource: { documentId: DOC_ID },
      localFolder: "\u98DE\u4E66\u6587\u6863",
      syncMode: "doc",
      syncDirection: "pull",
      conflictPolicy: "remote-wins"
    });
    const round12 = await runDocRound(h2, "\u5355\u7BC7\u9996\u8F6E", "pull");
    eq(round12.result.plan.counts["create-local"], 1, "\u9996\u8F6E\u5E94\u62C9\u53D6\u65B0\u5EFA");
    eq(round12.delta.nodeList, 0, "\u5355\u7BC7\u6A21\u5F0F\u4E0D\u904D\u5386\u77E5\u8BC6\u5E93\u6811");
    const fileRel = "\u98DE\u4E66\u6587\u6863/\u59DA\u91D1\u521A\u63D0\u793A\u8BCD\u5408\u96C6.md";
    ok(import_node_fs.default.existsSync(import_node_path.default.join(root, fileRel)), `\u5355\u7BC7\u6587\u6863\u843D\u5730\u672C\u5730\uFF1A${fileRel}`);
    const text = readVaultFile(fileRel, root);
    ok(text.includes("> [!info] \u2122\uFE0F"), "callout \u8F6C\u6210\u6807\u51C6 callout \u5757");
    ok(text.includes("> \u6301\u7EED\u66F4\u65B0"), "callout \u6B63\u6587\u4FDD\u7559\u4E3A\u5F15\u7528\u884C");
    ok(text.includes("[\u6253\u5F00\u539F\u6587](https://feishu.cn/docx/abc123)"), "cite \u8F6C\u6210\u5F15\u7528\u884C");
    ok(!text.includes("<callout") && !text.includes("<cite"), "\u539F\u59CB\u6807\u7B7E\u4E0D\u6B8B\u7559");
    const round2 = await runDocRound(h2, "\u5355\u7BC7\u65E0\u53D8\u5316\u8F6E", "pull");
    eq(round2.result.plan.counts.skip, 1, "\u65E0\u53D8\u5316\u8F6E\u5E94\u8DF3\u8FC7");
    fake3.setDocContent(DOC_ID, "<title>\u59DA\u91D1\u521A\u63D0\u793A\u8BCD\u5408\u96C6</title>\n\u6B63\u6587\u7B2C\u4E8C\u7248\u3002\n");
    const round3 = await runDocRound(h2, "\u5355\u7BC7\u8FDC\u7AEF\u66F4\u65B0\u8F6E", "pull");
    eq(round3.result.plan.counts.pull, 1, "\u8FDC\u7AEF\u66F4\u65B0\u5E94\u62C9\u53D6\u8986\u76D6");
    ok(readVaultFile(fileRel, root).includes("\u6B63\u6587\u7B2C\u4E8C\u7248"), "\u672C\u5730\u66F4\u65B0\u5230\u7B2C\u4E8C\u7248");
    return `\u9996\u8F6E create-local=1\uFF08\u96F6\u6811\u904D\u5386\uFF09\uFF1Bcallout/cite \u5DF2\u8F6C\u6362\uFF1B\u65E0\u53D8\u5316\u8F6E skip=1\uFF1B\u66F4\u65B0\u8F6E pull=1`;
  });
  for (const mode of ["md", "doc"]) {
    await scenario(`\u5220\u9664\u4FDD\u62A4\uFF08${mode}\uFF09\uFF1A\u8FDC\u7AEF\u5728\u786E\u8BA4\u524D\u6062\u590D\u65F6\u4FDD\u7559\u672C\u5730`, async () => {
      const root = import_node_path.default.join(TMP_ROOT, `remote-restore-${mode}`);
      writeDocVault(root, { "A.md": "\u539F\u6587\n" });
      const fake3 = new FakeFeishu();
      __setRequestUrlHandler(fake3.handler);
      const settings = { rootNodeToken: ROOT_NODE, propagateRemoteDelete: true };
      const h2 = mode === "doc" ? createDocHarness(fake3, root, settings) : createHarness(fake3, { vaultRoot: root, settings });
      await h2.engine.run({ mode: "both" });
      const token = mode === "doc" ? h2.settings.state.docRecords["A.md"].documentId : h2.settings.state.records["A.md"].fileToken;
      const node = [...fake3.nodes.values()].find((node2) => node2.objToken === token);
      fake3.nodes.delete(node.nodeToken);
      const preview = await h2.engine.run({ mode: "both", dryRun: true });
      eq(preview.plan.counts["delete-local"], 1, "\u5E94\u8BA1\u5212\u5220\u9664\u672C\u5730");
      fake3.nodes.set(node.nodeToken, node);
      const result = await h2.engine.run({ mode: "both", preApprovedPlan: preview.plan });
      ok(result.report.some((entry) => !entry.ok && entry.message?.includes("\u5DF2\u6062\u590D")), "\u5E94\u62E6\u622A\u8FDC\u7AEF\u6062\u590D");
      eq(readVaultFile("A.md", root), "\u539F\u6587\n", "\u672C\u5730\u4ECD\u5B58\u5728");
      return "\u8FDC\u7AEF\u6062\u590D\u540E\uFF0C\u65E7\u5220\u9664\u8BA1\u5212\u4E0D\u518D\u6267\u884C";
    });
  }
  await scenario("\u6587\u4EF6\u955C\u50CF\uFF1A\u6241\u5E73\u8DEF\u5F84\u53EF\u6B63\u786E\u56DE\u8BFB\u5E76\u4FDD\u6301\u7A33\u5B9A", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "flat-md");
    writeDocVault(root, { "Folder/A.md": "\u6241\u5E73\u6837\u4F8B\n" });
    const fake3 = new FakeFeishu();
    __setRequestUrlHandler(fake3.handler);
    const h2 = createHarness(fake3, { vaultRoot: root, settings: { folderMode: "flat" } });
    await h2.engine.run({ mode: "both" });
    const next = await h2.engine.run({ mode: "both" });
    eq(next.plan.counts.skip, 1, "\u7F16\u7801\u6807\u9898\u5E94\u8BE5\u8FD8\u539F\u4E3A\u539F\u8DEF\u5F84");
    eq(fake3.counters.uploadAll, 1, "\u6CA1\u6709\u91CD\u590D\u4E0A\u4F20");
    return "Folder/A.md \u2194 Folder__A.md \u65E0\u91CD\u590D\u3001\u65E0\u8BEF\u5224\u5220\u9664";
  });
  await scenario("\u5F3A\u5236\u91CD\u63A8\uFF1A\u4E22\u5931\u6620\u5C04\u65F6\u8986\u76D6\u5DF2\u6709\u6587\u6863\u800C\u975E\u91CD\u590D\u65B0\u5EFA", async () => {
    const root = import_node_path.default.join(TMP_ROOT, "force-adopt");
    writeDocVault(root, { "A.md": "\u539F\u6587\n" });
    const fake3 = new FakeFeishu();
    __setRequestUrlHandler(fake3.handler);
    const h2 = createDocHarness(fake3, root, { rootNodeToken: ROOT_NODE });
    await h2.engine.run({ mode: "both" });
    h2.settings.state.docRecords = {};
    writeVaultFile("A.md", "\u672C\u5730\u9009\u5B9A\u7248\u672C\n", root);
    const result = await h2.engine.run({ mode: "push", forcePush: true });
    ok(result.report.every((entry) => entry.ok), "\u8986\u76D6\u5E94\u6210\u529F");
    eq(fake3.counters.docsCreate, 1, "\u4EC5\u9996\u8F6E\u521B\u5EFA\u4E00\u6B21");
    eq(fake3.counters.docsUpdate, 1, "\u6062\u590D\u6620\u5C04\u65F6\u539F\u4F4D\u8986\u76D6");
    eq(fake3.duplicateTitles.length, 0, "\u6CA1\u6709\u540C\u540D\u91CD\u590D\u6587\u6863");
    return "\u5DF2\u6709 document_id \u53EF\u6062\u590D\u6620\u5C04\u5E76\u539F\u4F4D\u66F4\u65B0";
  });
  for (const mode of ["md", "doc"]) {
    for (const folderMode of ["nodes", "flat"]) {
      await scenario(`\u672C\u5730\u6062\u590D\u4E0E\u76EE\u5F55\uFF08${mode}/${folderMode}\uFF09\uFF1A\u6062\u590D\u6700\u65B0\u7248\u672C\u4E14\u9650\u5B9A\u626B\u63CF\u8303\u56F4`, async () => {
        const fake3 = new FakeFeishu();
        __setRequestUrlHandler(fake3.handler);
        const config = { rootNodeToken: ROOT_NODE, folderMode };
        const makeHarness = (root2, settings = {}) => mode === "doc" ? createDocHarness(fake3, root2, { ...config, ...settings }) : createHarness(fake3, { vaultRoot: root2, settings: { ...config, ...settings } });
        const seedRoot = import_node_path.default.join(TMP_ROOT, `restore-seed-${mode}-${folderMode}`);
        writeDocVault(seedRoot, { "\u8D44\u6599.md": "\u539F\u59CB\u6B63\u6587\n", "\u5B50\u76EE\u5F55/A.md": "\u5B50\u9875\u9762\n" });
        const seed = makeHarness(seedRoot);
        const seedRun = await seed.engine.run({ mode: "both" });
        ok(seedRun.report.every((entry) => entry.ok), "\u521D\u59CB\u5316\u8FDC\u7AEF\u6210\u529F");
        const root = import_node_path.default.join(TMP_ROOT, `restore-local-${mode}-${folderMode}`);
        writeDocVault(root, { "\u4E0D\u8981\u4E0A\u4F20.md": "\u76EE\u5F55\u5916\u79C1\u4EBA\u7B14\u8BB0\n" });
        const folder = "\u98DE\u4E66__\u540C\u6B65/\u8D44\u6599";
        const localPath = `${folder}/\u8D44\u6599.md`;
        const h2 = makeHarness(root, { localFolder: folder });
        const writes = () => fake3.counters.uploadAll + fake3.counters.docsCreate + fake3.counters.docsUpdate + fake3.counters.nodeCreate + fake3.counters.move + fake3.counters.deleteFile + fake3.counters.mediaUpload;
        const before = writes();
        const preview = await h2.engine.run({ mode: "both", dryRun: true });
        eq(preview.plan.counts["create-local"], 2, "\u8BA1\u5212\u53EA\u62C9\u53D6\u4E24\u7BC7");
        eq(preview.plan.counts["create-remote"] ?? 0, 0, "\u76EE\u5F55\u5916\u7B14\u8BB0\u4E0D\u53C2\u4E0E\u4E0A\u4F20");
        const initial = await h2.engine.run({ mode: "pull" });
        ok(initial.report.every((entry) => entry.ok), "\u6307\u5B9A\u76EE\u5F55\u62C9\u53D6\u6210\u529F");
        eq(readVaultFile(localPath, root), "\u539F\u59CB\u6B63\u6587\n", "\u6B63\u6587\u5199\u5165\u6307\u5B9A\u76EE\u5F55");
        eq(readVaultFile(`${folder}/\u5B50\u76EE\u5F55/A.md`, root), "\u5B50\u9875\u9762\n", "\u4FDD\u7559\u5B50\u76EE\u5F55\u5C42\u7EA7");
        eq(import_node_fs.default.existsSync(import_node_path.default.join(root, "\u8D44\u6599.md")), false, "\u4E0D\u4F1A\u5E73\u94FA\u5230 vault \u6839\u76EE\u5F55");
        import_node_fs.default.unlinkSync(import_node_path.default.join(root, localPath));
        const deleted = await h2.engine.run({ mode: "pull", dryRun: true });
        eq(deleted.plan.counts["local-deleted"], 1, "\u9ED8\u8BA4\u4FDD\u7559\u5220\u9664\u72B6\u6001");
        h2.settings.restoreLocalDeleted = true;
        h2.settings.propagateLocalDelete = true;
        let restored = await h2.engine.run({ mode: "both" });
        eq(restored.plan.counts["create-local"], 1, "\u672A\u53D8\u8FDC\u7AEF\u53EF\u6062\u590D");
        ok(restored.report.every((entry) => entry.ok), "\u6062\u590D\u6267\u884C\u6210\u529F");
        eq(readVaultFile(localPath, root), "\u539F\u59CB\u6B63\u6587\n", "\u6062\u590D\u539F\u6B63\u6587");
        import_node_fs.default.unlinkSync(import_node_path.default.join(root, localPath));
        if (mode === "doc")
          fake3.setDocContent(h2.settings.state.docRecords[localPath].documentId, "<title>\u8D44\u6599</title>\n\u8FDC\u7AEF\u6700\u65B0\u6B63\u6587\n");
        else
          fake3.editRemote("\u8D44\u6599.md", "\u8FDC\u7AEF\u6700\u65B0\u6B63\u6587\n");
        restored = await h2.engine.run({ mode: "both" });
        eq(restored.plan.counts["create-local"], 1, "\u8FDC\u7AEF\u6539\u8FC7\u4E5F\u6062\u590D");
        ok(restored.report.every((entry) => entry.ok), "\u6062\u590D\u6700\u65B0\u7248\u672C\u6210\u529F");
        eq(readVaultFile(localPath, root), "\u8FDC\u7AEF\u6700\u65B0\u6B63\u6587\n", "\u6700\u65B0\u6B63\u6587\u5DF2\u843D\u76D8");
        eq(writes(), before, "\u62C9\u53D6\u548C\u6062\u590D\u5747\u672A\u5411\u8FDC\u7AEF\u5199\u5165");
        eq(fake3.counters.deleteFile, 0, "\u8FDC\u7AEF\u6CA1\u6709\u88AB\u5220\u9664");
        const oldPreview = await h2.engine.run({ mode: "pull", dryRun: true });
        h2.settings.localFolder = "\u7B2C\u4E8C\u4EFD/\u98DE\u4E66";
        let rejected = false;
        try {
          await h2.engine.run({ mode: "pull", preApprovedPlan: oldPreview.plan });
        } catch (error) {
          rejected = String(error).includes("\u91CD\u65B0\u9884\u89C8");
        }
        ok(rejected, "\u4FEE\u6539\u672C\u5730\u76EE\u5F55\u540E\u65E7\u8BA1\u5212\u5931\u6548");
        const relocated = await h2.engine.run({ mode: "pull" });
        ok(relocated.report.every((entry) => entry.ok), "\u6539\u76EE\u5F55\u91CD\u65B0\u62C9\u53D6\u6210\u529F");
        eq(readVaultFile("\u7B2C\u4E8C\u4EFD/\u98DE\u4E66/\u8D44\u6599.md", root), "\u8FDC\u7AEF\u6700\u65B0\u6B63\u6587\n", "\u65B0\u76EE\u5F55\u6536\u5230\u6700\u65B0\u5185\u5BB9");
        eq(readVaultFile(localPath, root), "\u8FDC\u7AEF\u6700\u65B0\u6B63\u6587\n", "\u65E7\u6587\u4EF6\u7559\u5728\u539F\u4F4D\u7F6E");
        eq(writes(), before, "\u6539\u76EE\u5F55\u62C9\u53D6\u4E5F\u6CA1\u6709\u8FDC\u7AEF\u5199\u5165");
        writeVaultFile("\u7B2C\u4E8C\u4EFD/\u98DE\u4E66/\u98DE\u4E66.md", "\u672C\u5730\u65B0\u7B14\u8BB0\n", root);
        import_node_fs.default.mkdirSync(import_node_path.default.join(root, "\u7B2C\u4E8C\u4EFD/\u98DE\u4E66/\u65B0\u589E"), { recursive: true });
        writeVaultFile("\u7B2C\u4E8C\u4EFD/\u98DE\u4E66/\u65B0\u589E/\u65B0\u7B14\u8BB0.md", "\u5D4C\u5957\u65B0\u7B14\u8BB0\n", root);
        const nodeStart = fake3.nodeCreations.length;
        const pushed = await h2.engine.run({ mode: "push" });
        ok(pushed.report.every((entry) => entry.ok), "\u6307\u5B9A\u76EE\u5F55\u4E0A\u4F20\u6210\u529F");
        eq(pushed.plan.counts["create-remote"], 2, "\u53EA\u4E0A\u4F20\u76EE\u5F55\u4E2D\u7684\u65B0\u7B14\u8BB0");
        const expectedTitle = mode === "doc" ? "\u98DE\u4E66" : "\u98DE\u4E66.md";
        ok([...fake3.nodes.values()].some((node) => node.title === expectedTitle), "\u672C\u5730\u524D\u7F00\u4E0D\u9020\u6210\u6807\u9898\u91CD\u547D\u540D");
        const nestedTitle = `${folderMode === "flat" ? "\u65B0\u589E__" : ""}\u65B0\u7B14\u8BB0${mode === "md" ? ".md" : ""}`;
        ok([...fake3.nodes.values()].some((node) => node.title === nestedTitle), "\u8FDC\u7AEF\u6807\u9898\u53BB\u6389\u672C\u5730\u76EE\u5F55\u524D\u7F00");
        ok(fake3.nodeCreations.slice(nodeStart).every((node) => !["\u7B2C\u4E8C\u4EFD", "\u98DE\u4E66"].includes(node.title)), "\u672C\u5730\u76EE\u6807\u76EE\u5F55\u4E0D\u5EFA\u6210\u8FDC\u7AEF\u5BB9\u5668");
        eq(fake3.unknownRoutes.length, 0, "\u7AEF\u70B9\u5747\u5DF2\u8986\u76D6");
        return "\u7F3A\u5931\u6062\u590D\u3001\u6700\u65B0\u7248\u672C\u3001\u76EE\u5F55\u5207\u6362\u4E0E\u76EE\u5F55\u9694\u79BB\u901A\u8FC7\uFF1B\u6062\u590D\u65F6\u8FDC\u7AEF\u5199\u5165\u4E3A\u96F6";
      });
    }
  }
  const failures = scenarioResults.filter((item3) => !item3.ok).map((item3) => `${item3.name}\uFF1A${item3.detail}`);
  if (fake2.duplicateTitles.length > 0)
    failures.push(`\u540C\u540D\u8282\u70B9 ${fake2.duplicateTitles.length} \u4E2A`);
  if (fake2.unknownRoutes.length > 0)
    failures.push(`\u672A\u5B9E\u73B0\u7684\u7AEF\u70B9 ${fake2.unknownRoutes.join(", ")}`);
  if (uncaught.length > 0)
    failures.push(`\u672A\u6355\u83B7\u5F02\u5E38\uFF1A${uncaught.join(" / ")}`);
  for (const entry of [...docFakes, ...deleteFakes]) {
    if (entry.fake.unknownRoutes.length > 0)
      failures.push(`\u5220\u9664/\u6587\u6863\u6A21\u5F0F\uFF08${entry.label}\uFF09\u672A\u5B9E\u73B0\u7684\u7AEF\u70B9 ${entry.fake.unknownRoutes.join(", ")}`);
    if (entry.fake.duplicateTitles.length > 0)
      failures.push(`\u5220\u9664/\u6587\u6863\u6A21\u5F0F\uFF08${entry.label}\uFF09\u540C\u540D\u8282\u70B9 ${entry.fake.duplicateTitles.length} \u4E2A`);
  }
  console.log("\n================ \u7ED3\u679C\u6C47\u603B ================");
  for (const item3 of scenarioResults)
    console.log(`${item3.ok ? "PASS" : "FAIL"}  ${item3.name} \u2014\u2014 ${item3.detail}`);
  console.log(`
\u6A21\u5F0F\u4E00\uFF08\u6307\u5B9A rootNodeToken\uFF09\u6700\u7EC8\u8BA1\u6570\uFF1Aupload_all=${fake2.counters.uploadAll}\uFF0Cdownload=${fake2.counters.download}\uFF0Cmeta=${fake2.counters.meta}\uFF0CnodeList=${fake2.counters.nodeList}\uFF0CnodeCreate=${fake2.counters.nodeCreate}\uFF0CnodeByToken=${fake2.counters.nodeByToken}\uFF0Cmove=${fake2.counters.move}`);
  console.log(`\u8FDC\u7AEF\uFF1Afile \u8282\u70B9 ${fake2.fileNodes().length} \u4E2A\uFF0C\u5BB9\u5668\u8282\u70B9 ${[...fake2.nodes.values()].length - fake2.fileNodes().length} \u4E2A\uFF0C\u51B2\u7A81\u526F\u672C ${listConflictCopies().length} \u4E2A`);
  console.log(`\u672C\u5730 logger\uFF1Awarn ${h.logs.warns.length} \u6761\uFF0Cerror ${h.logs.errors.length} \u6761`);
  console.log(`\u5168\u5C40\uFF1A\u540C\u540D\u8282\u70B9 ${fake2.duplicateTitles.length} \u4E2A\uFF0C\u672A\u5B9E\u73B0\u7AEF\u70B9 ${fake2.unknownRoutes.length} \u4E2A\uFF0C\u672A\u6355\u83B7\u5F02\u5E38 ${uncaught.length} \u4E2A`);
  for (const entry of newModeFakes) {
    const counters = entry.fake.counters;
    console.log(`\u6A21\u5F0F\u4E8C\uFF08\u7559\u7A7A rootNodeToken\uFF09${entry.label}\uFF1Aupload_all=${counters.uploadAll}\uFF0CnodeCreate=${counters.nodeCreate}\uFF0CnodeList=${counters.nodeList}\uFF0Cdownload=${counters.download}\uFF0Cmove=${counters.move}\uFF0C\u540C\u540D\u8282\u70B9=${entry.fake.duplicateTitles.length}\uFF0C\u672A\u5B9E\u73B0\u7AEF\u70B9=${entry.fake.unknownRoutes.length}`);
  }
  for (const entry of docFakes) {
    const counters = entry.fake.counters;
    console.log(`\u6587\u6863\u6A21\u5F0F ${entry.label}\uFF1AdocsCreate=${counters.docsCreate}\uFF0CdocsUpdate=${counters.docsUpdate}\uFF0CdocsFetch=${counters.docsFetch}\uFF0CnodeCreate=${counters.nodeCreate}\uFF0Cmove=${counters.move}\uFF0CuploadAll=${counters.uploadAll}\uFF0Cdelete=${counters.deleteFile}\uFF0C\u540C\u540D\u8282\u70B9=${entry.fake.duplicateTitles.length}\uFF0C\u672A\u5B9E\u73B0\u7AEF\u70B9=${entry.fake.unknownRoutes.length}`);
  }
  for (const entry of deleteFakes) {
    const counters = entry.fake.counters;
    console.log(`\u5220\u9664\u4F20\u64AD ${entry.label}\uFF1Aupload_all=${counters.uploadAll}\uFF0CnodeCreate=${counters.nodeCreate}\uFF0Cdownload=${counters.download}\uFF0Cdelete=${counters.deleteFile}\uFF0C\u540C\u540D\u8282\u70B9=${entry.fake.duplicateTitles.length}\uFF0C\u672A\u5B9E\u73B0\u7AEF\u70B9=${entry.fake.unknownRoutes.length}`);
  }
  const failedScenarios = scenarioResults.filter((item3) => !item3.ok).length;
  if (failures.length > 0) {
    console.log(`
${failedScenarios}/${scenarioResults.length} \u4E2A\u573A\u666F\u5931\u8D25\uFF0C\u53E6\u6709\u5168\u5C40\u95EE\u9898 ${failures.length - failedScenarios} \u4E2A`);
    for (const item3 of failures)
      console.log(`  - ${item3}`);
    process.exitCode = 1;
  } else {
    console.log(`
\u5168\u90E8 ${scenarioResults.length} \u4E2A\u573A\u666F\u901A\u8FC7`);
  }
  __setRequestUrlHandler(void 0);
}
process.on("unhandledRejection", (reason) => {
  uncaught.push(`unhandledRejection: ${reason instanceof Error ? reason.stack ?? reason.message : String(reason)}`);
});
process.on("uncaughtException", (error) => {
  uncaught.push(`uncaughtException: ${error.stack ?? error.message}`);
});
main().catch((error) => {
  console.error("\u6D4B\u8BD5\u76F4\u63A5\u5D29\u6E83\uFF1A", error);
  process.exitCode = 1;
}).finally(() => import_node_fs.default.rmSync(TMP_ROOT, { recursive: true, force: true }));

// wb-debug-entry.ts
var fake = new (void 0)();
var { documentId } = fake.seedWikiDocument({
  title: "\u5E26\u753B\u677F\u7684\u8BB2\u4E49",
  content: '<title>\u5E26\u753B\u677F\u7684\u8BB2\u4E49</title>\n\u6D41\u7A0B\u5982\u4E0B\uFF1A<whiteboard token="wbTokAAAA1111"></whiteboard>\n\u7B2C\u4E8C\u5F20\uFF1A<whiteboard token="wbTokBBBB2222"></whiteboard>\n'
});
var response = fake.handler({
  url: `https://open.feishu.cn/open-apis/docs_ai/v1/documents/${documentId}/fetch`,
  method: "POST",
  body: JSON.stringify({ format: "markdown" })
});
var content = JSON.parse(response.body)?.data?.document?.content;
console.log("\u53D6\u56DE\u5185\u5BB9:", JSON.stringify(content));
console.log("\u542B whiteboard:", content.includes("<whiteboard"));
