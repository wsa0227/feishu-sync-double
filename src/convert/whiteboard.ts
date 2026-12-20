import type { WhiteboardNode } from "../feishu/board";

/**
 * 二开：把飞书画板节点渲染成 SVG。
 *
 * 飞书把文档里的画板（流程图）块取回为 <whiteboard token="…">，素材接口拿不到它，
 * 只能走画板节点 API。这里对节点做防御式解析：能理解的形状（矩形/圆角/椭圆/菱形/三角）、
 * 连线（含箭头）、独立文本渲染出来；理解不了的节点跳过。
 * 返回 undefined 表示没有可渲染的节点（未授权/空画板/全是陌生类型），调用方退化为占位提示。
 */

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  node: WhiteboardNode;
}

function num(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function coordOf(node: WhiteboardNode): { x: number; y: number } | undefined {
  const x = num(node.origin_coordinate?.x) ?? num((node as { x?: unknown }).x);
  const y = num(node.origin_coordinate?.y) ?? num((node as { y?: unknown }).y);
  if (x === undefined || y === undefined) return undefined;
  return { x, y };
}

/** 提取节点文本：string 直取；飞书的 text 常是 { elements: [{ text }] } 形态。 */
function textOf(node: WhiteboardNode): string {
  const raw = node.text;
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const elements = (raw as { elements?: unknown }).elements;
    if (Array.isArray(elements)) {
      return elements
        .map((element) => (typeof (element as { text?: unknown })?.text === "string" ? (element as { text: string }).text : ""))
        .join("");
    }
  }
  return "";
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function textLines(value: string): string[] {
  return value.replace(/\r/g, "").split("\n").map((line) => line.trim()).filter((line) => line.length > 0).slice(0, 8);
}

function shapePath(shapeType: string | undefined, box: Box): string {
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

function centerOf(boxes: Map<string, Box>, id: string | undefined, fallback: { x: number; y: number }): { x: number; y: number } {
  if (id) {
    const box = boxes.get(id);
    if (box) return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  }
  return fallback;
}

export function renderWhiteboardSvg(nodes: WhiteboardNode[]): string | undefined {
  if (!Array.isArray(nodes) || nodes.length === 0) return undefined;
  const boxes = new Map<string, Box>();
  const shapes: Array<{ node: WhiteboardNode; box: Box }> = [];
  const texts: Array<{ node: WhiteboardNode; box: Box }> = [];
  const connectors: WhiteboardNode[] = [];

  for (const node of nodes) {
    if (!node || typeof node !== "object") continue;
    const type = (node.type ?? "").toLowerCase();
    const coordinate = coordOf(node);
    const width = num(node.width) ?? 0;
    const height = num(node.height) ?? 0;
    if (type === "connector" || type === "line" || type === "arrow") {
      connectors.push(node);
      continue;
    }
    if (!coordinate) continue;
    if (type === "group") continue;
    const box: Box = {
      x: coordinate.x,
      y: coordinate.y,
      w: width > 0 ? width : 120,
      h: height > 0 ? height : 44,
      node,
    };
    if (node.id) boxes.set(node.id, box);
    if (type === "text" || (!type && textOf(node) && width === 0 && height === 0)) {
      texts.push({ node, box: { ...box, w: width > 0 ? width : 200, h: height > 0 ? height : 24 } });
    } else {
      shapes.push({ node, box });
    }
  }

  if (shapes.length === 0 && texts.length === 0 && connectors.length === 0) return undefined;

  const parts: string[] = [];
  for (const { node, box } of shapes) {
    const fill = typeof node.fill_color === "string" && node.fill_color ? node.fill_color : "#EAF2FF";
    const stroke = typeof node.stroke_color === "string" && node.stroke_color ? node.stroke_color : "#4C6B8A";
    parts.push(`<g fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="1.5">${shapePath(node.shape_type ?? (node as { shape?: string }).shape, box)}</g>`);
    const label = textOf(node);
    const lines = textLines(label);
    if (lines.length > 0) {
      const cx = box.x + box.w / 2;
      const lineHeight = 14;
      const startY = box.y + box.h / 2 - ((lines.length - 1) * lineHeight) / 2 + 4;
      const tspans = lines
        .map((line, index) => `<tspan x="${cx}" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`)
        .join("");
      parts.push(`<text font-size="12" fill="#1F2933" text-anchor="middle">${tspans}</text>`);
    }
  }

  for (const { node, box } of texts) {
    const label = textLines(textOf(node));
    if (label.length === 0) continue;
    const lineHeight = 16;
    const startY = box.y + (box.h > 24 ? box.h / 2 - ((label.length - 1) * lineHeight) / 2 + 5 : 12);
    const tspans = label
      .map((line, index) => `<tspan x="${box.x + 4}" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`)
      .join("");
    parts.push(`<text font-size="13" fill="#1F2933" text-anchor="start">${tspans}</text>`);
  }

  const markers = `<defs><marker id="feishu-wb-arrow" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto"><polygon points="0 0, 9 3.5, 0 7" fill="#4C6B8A" /></marker></defs>`;
  const connectorParts: string[] = [];
  for (const node of connectors) {
    const endpoints = Array.isArray(node.endpoints) ? node.endpoints : [];
    if (endpoints.length < 2) continue;
    const start = endpoints[0] ?? {};
    const end = endpoints[endpoints.length - 1] ?? {};
    const startCoord = { x: num(start.coordinate?.x) ?? 0, y: num(start.coordinate?.y) ?? 0 };
    const endCoord = { x: num(end.coordinate?.x) ?? 0, y: num(end.coordinate?.y) ?? 0 };
    const from = centerOf(boxes, start.attach_id ?? start.id, startCoord);
    const to = centerOf(boxes, end.attach_id ?? end.id, endCoord);
    const stroke = typeof node.stroke_color === "string" && node.stroke_color ? node.stroke_color : "#4C6B8A";
    connectorParts.push(
      `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${escapeXml(stroke)}" stroke-width="1.5" marker-end="url(#feishu-wb-arrow)" />`,
    );
  }

  const allPoints: Array<{ x: number; y: number }> = [];
  for (const { box } of shapes) allPoints.push({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h });
  for (const { box } of texts) allPoints.push({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h });
  for (const part of connectorParts) {
    const match = /x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/.exec(part);
    if (match) {
      allPoints.push({ x: Number(match[1]), y: Number(match[2]) }, { x: Number(match[3]), y: Number(match[4]) });
    }
  }
  if (allPoints.length === 0) return undefined;
  const minX = Math.min(...allPoints.map((point) => point.x)) - 24;
  const minY = Math.min(...allPoints.map((point) => point.y)) - 24;
  const maxX = Math.max(...allPoints.map((point) => point.x)) + 24;
  const maxY = Math.max(...allPoints.map((point) => point.y)) + 24;
  const width = Math.max(80, maxX - minX);
  const height = Math.max(60, maxY - minY);

  // 平移到正坐标，避免负 viewBox 在部分渲染器显示异常
  const shift = `translate(${-minX},${-minY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}">${markers}<g transform="${shift}">${connectorParts.join("")}${parts.join("")}</g></svg>`;
}
