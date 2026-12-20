"use strict";

// scripts/batch-whiteboard.ts
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");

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
function shapeElement(shapeType, box, fill, stroke) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const w = Math.max(2, box.w);
  const h = Math.max(2, box.h);
  if (shapeType.includes("ellipse") || shapeType.includes("circle") || shapeType.includes("oval")) {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />`;
  }
  if (shapeType.includes("diamond")) {
    return `<polygon points="${cx},${box.y} ${box.x + box.w},${cy} ${cx},${box.y + box.h} ${box.x},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />`;
  }
  if (shapeType.includes("triangle")) {
    return `<polygon points="${cx},${box.y} ${box.x + box.w},${box.y + box.h} ${box.x},${box.y + box.h}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />`;
  }
  const radius = Math.min(12, w / 4, h / 4);
  return `<rect x="${box.x}" y="${box.y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />`;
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
  for (const item of positioned) {
    const stroke = item.bold ? "#4e83fd" : "#a8b8cc";
    const fill = item.bold ? "#eef4ff" : "#ffffff";
    parts.push(shapeElement("rect", { x: item.x, y: item.y, w: item.w, h: item.h }, fill, stroke));
    const style = { lines: linesOf(item.label), fontSize: FONT, color: item.color, bold: item.bold, align: "start", vertical: "middle" };
    parts.push(textSpans(style.lines, item.x + 10, item.y + item.h / 2 - (style.lines.length - 1) * FONT * 1.35 / 2 + FONT * 0.95, FONT * 1.35, style));
  }
  const allPoints = [];
  for (const item of positioned)
    allPoints.push({ x: item.x, y: item.y }, { x: item.x + item.w, y: item.y + item.h });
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
      connectorSegments.push({
        from,
        to,
        points,
        arrowEnd: String(connector.end?.arrow_style ?? "").includes("arrow"),
        arrowStart: String(connector.start?.arrow_style ?? "").includes("arrow"),
        color
      });
      continue;
    }
    if (type === "text_shape") {
      const style2 = textStyleOf(node, 14);
      if (style2.lines.length === 0)
        continue;
      const lineHeight = style2.fontSize * 1.35;
      const anchorX = box.x + 2;
      const startY = box.y + style2.fontSize;
      parts.push(textSpans(style2.lines, anchorX, startY, lineHeight, style2));
      continue;
    }
    const shapeType = String(node.composite_shape?.type ?? node.shape_type ?? node.shape ?? "rect").toLowerCase();
    if (type && type !== "shape" && !node.composite_shape && !node.shape_type && !node.shape) {
      continue;
    }
    const style = node.style;
    const fill = typeof style?.fill_color === "string" && style.fill_color ? style.fill_color : "#EAF2FF";
    const stroke = typeof style?.border_color === "string" && style.border_color ? style.border_color : "#4C6B8A";
    parts.push(shapeElement(shapeType, box, fill, stroke));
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
    return `<path d="${path}" fill="none" stroke="${escapeXml(segment.color)}" stroke-width="1.5"${markerEnd}${markerStart} />`;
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

// scripts/batch-whiteboard.ts
var vault = process.argv[2]?.replace(/[\\/]+$/, "") ?? "";
var dry = process.argv.includes("--dry");
if (!vault || !(0, import_node_fs.existsSync)(vault)) {
  console.error("\u7528\u6CD5: node batch-whiteboard.cjs <vault\u8DEF\u5F84> [--dry]");
  process.exit(1);
}
function findDataJson(start) {
  let current = start;
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = (0, import_node_path.join)(current, ".obsidian", "plugins", "feishu-sync-double", "data.json");
    if ((0, import_node_fs.existsSync)(candidate))
      return candidate;
    const parent = (0, import_node_path.dirname)(current);
    if (parent === current)
      break;
    current = parent;
  }
  return (0, import_node_path.join)(start, ".obsidian", "plugins", "feishu-sync-double", "data.json");
}
var dataJson = JSON.parse((0, import_node_fs.readFileSync)(findDataJson(vault), "utf8"));
var token = dataJson.userTokens?.accessToken ?? dataJson.userTokens?.access_token ?? dataJson.profiles?.map((profile) => profile.state?.userTokens?.accessToken ?? profile.state?.userTokens?.access_token).find(Boolean) ?? "";
if (!token) {
  console.error("data.json \u91CC\u627E\u4E0D\u5230\u8BBF\u95EE\u4EE4\u724C\uFF1A\u8BF7\u5148\u5728\u63D2\u4EF6\u91CC\u5B8C\u6210\u6388\u6743");
  process.exit(1);
}
var TAG = /<whiteboard\b[^>]*token="([^"]+)"[^>]*>(?:[\s\S]*?<\/whiteboard>)?/g;
var EMBED = /!\[\[whiteboard-([A-Za-z0-9_-]+)\.svg\]\]/g;
var mapIndex = /* @__PURE__ */ new Map();
var mapArg = process.argv.indexOf("--map");
if (mapArg !== -1 && process.argv[mapArg + 1]) {
  const raw = (0, import_node_fs.readFileSync)(process.argv[mapArg + 1], "utf8").replace(/^\uFEFF/, "");
  const map = JSON.parse(raw);
  for (const [tail, full] of Object.entries(map))
    mapIndex.set(tail, full);
}
function* walk(dir) {
  for (const entry of (0, import_node_fs.readdirSync)(dir, { withFileTypes: true })) {
    if (entry.name.startsWith("."))
      continue;
    const full = (0, import_node_path.join)(dir, entry.name);
    if (entry.isDirectory())
      yield* walk(full);
    else if (entry.isFile() && entry.name.endsWith(".md"))
      yield full;
  }
}
async function fetchNodes(boardToken) {
  const nodes = [];
  let pageToken = "";
  for (let page = 0; page < 10; page += 1) {
    const url = `https://open.feishu.cn/open-apis/board/v1/whiteboards/${encodeURIComponent(boardToken)}/nodes?page_size=500${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ""}`;
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const payload = await response.json();
    if (payload.code !== 0)
      throw new Error(`code=${payload.code} ${payload.msg ?? ""}`);
    const batch = payload.data?.nodes ?? [];
    nodes.push(...batch);
    if (!payload.data?.has_more || !payload.data?.page_token)
      break;
    pageToken = payload.data.page_token;
  }
  return nodes;
}
var files = [];
var byToken = /* @__PURE__ */ new Map();
async function main() {
  for (const file of walk(vault)) {
    const text = (0, import_node_fs.readFileSync)(file, "utf8");
    const matches = [...text.matchAll(TAG), ...text.matchAll(EMBED)];
    if (matches.length === 0)
      continue;
    files.push(file);
    for (const match of matches) {
      let tokenValue = match[1];
      if (!match[0].startsWith("<whiteboard")) {
        tokenValue = mapIndex.get(tokenValue) ?? "";
        if (!tokenValue)
          continue;
      }
      const list = byToken.get(tokenValue) ?? [];
      list.push(file);
      byToken.set(tokenValue, list);
    }
  }
  console.log(`\u626B\u63CF\u5B8C\u6210\uFF1A${files.length} \u7BC7\u7B14\u8BB0\uFF0C${byToken.size} \u4E2A\u4E0D\u540C\u753B\u677F`);
  const svgCache = /* @__PURE__ */ new Map();
  const failures = [];
  for (const [tokenToken, usage] of byToken) {
    try {
      const nodes = await fetchNodes(tokenToken);
      const svg = renderWhiteboardSvg(nodes);
      if (!svg) {
        failures.push({ token: tokenToken, error: `\u65E0\u53EF\u6E32\u67D3\u8282\u70B9\uFF08${nodes.length} \u4E2A\uFF09` });
        continue;
      }
      svgCache.set(tokenToken, svg);
      console.log(`\u753B\u677F ${tokenToken} \u6E32\u67D3\u6210\u529F\uFF08${nodes.length} \u8282\u70B9\uFF0C${svg.length} \u5B57\u7B26\uFF09\uFF0C\u7528\u4E8E ${usage.length} \u5904`);
    } catch (error) {
      failures.push({ token: tokenToken, error: String(error instanceof Error ? error.message : error) });
    }
  }
  let updatedFiles = 0;
  let writtenSvgs = 0;
  if (!dry) {
    for (const file of files) {
      let text = (0, import_node_fs.readFileSync)(file, "utf8");
      let changed = false;
      const hasEmbeds = EMBED.test(text);
      EMBED.lastIndex = 0;
      text = text.replace(TAG, (raw, tokenToken) => {
        const svg = svgCache.get(tokenToken);
        if (!svg)
          return raw;
        const name = `whiteboard-${tokenToken.slice(-8)}.svg`;
        const dir = (0, import_node_path.join)((0, import_node_path.dirname)(file), "attachments");
        const target = (0, import_node_path.join)(dir, name);
        if (!(0, import_node_fs.existsSync)(target) || (0, import_node_fs.statSync)(target).size === 0) {
          (0, import_node_fs.mkdirSync)(dir, { recursive: true });
          (0, import_node_fs.writeFileSync)(target, svg, "utf8");
          writtenSvgs += 1;
        }
        changed = true;
        return `![[${name}]]`;
      });
      if (hasEmbeds) {
        for (const match of text.matchAll(EMBED)) {
          const tail = match[1];
          const tokenValue = mapIndex.get(tail) ?? tail;
          const svg = svgCache.get(tokenValue);
          if (!svg)
            continue;
          const target = (0, import_node_path.join)((0, import_node_path.dirname)(file), "attachments", `whiteboard-${tail}.svg`);
          (0, import_node_fs.mkdirSync)((0, import_node_path.dirname)(target), { recursive: true });
          (0, import_node_fs.writeFileSync)(target, svg, "utf8");
          writtenSvgs += 1;
          changed = true;
        }
      }
      if (changed) {
        (0, import_node_fs.writeFileSync)(file, text, "utf8");
        updatedFiles += 1;
      }
    }
  }
  console.log(`
\u7ED3\u679C\uFF1A${dry ? "[dry \u9884\u89C8] " : ""}\u66F4\u65B0 ${updatedFiles} \u7BC7\u7B14\u8BB0\uFF0C\u5199\u51FA ${writtenSvgs} \u4E2A SVG`);
  if (failures.length > 0) {
    console.log(`\u5931\u8D25 ${failures.length} \u4E2A\u753B\u677F\uFF08\u4FDD\u7559\u539F\u6807\u7B7E\uFF09\uFF1A`);
    for (const failure of failures)
      console.log(`  ${failure.token}: ${failure.error}`);
  }
  console.log(`
relative \u793A\u4F8B: ${files.length > 0 ? (0, import_node_path.relative)(process.cwd(), files[0]) : "-"}`);
}
void main();
