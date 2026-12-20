import type { WhiteboardNode } from "../feishu/board";

/**
 * 二开：把飞书画板节点渲染成 SVG（按 board v1 whiteboards nodes 的真实返回结构）。
 *
 * 实测字段：
 * - 坐标扁平 x/y/width/height，z_index 决定层级（容器要先画）；
 * - 形状：type="shape" + composite_shape.type（rect/ellipse/…）+ style.{fill_color,border_color}，
 *   文字在 node.text.text（含 font_size/text_color/horizontal_align/vertical_align）；
 * - 独立文字：type="text_shape"，自有 x/y 与文字样式；
 * - 连线：type="connector" + connector.{start,end,turning_points}，
 *   端点 = attached_object（相对形状的锚点 position.x/y ∈ [0,1]）或绝对 position；
 *   turning_points 是相对节点 x/y 的偏移；end.arrow_style 含 arrow 时画箭头。
 *
 * 防御式解析：理解不了的节点跳过；没有任何可渲染内容返回 undefined，调用方退化为占位提示。
 */

interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

function num(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** 提取节点文字：text 是字符串直取；实测是 { text: "…" } 形态；兼容 { elements: [{ text }] }。 */
function textOf(node: WhiteboardNode): string {
  const raw = node.text as unknown;
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const holder = raw as { text?: unknown; elements?: unknown };
    if (typeof holder.text === "string") return holder.text;
    if (Array.isArray(holder.elements)) {
      return holder.elements
        .map((element) => (typeof (element as { text?: unknown })?.text === "string" ? (element as { text: string }).text : ""))
        .join("");
    }
  }
  return "";
}

function linesOf(value: string): string[] {
  return value.replace(/\r/g, "").split("\n").map((line) => line.trimEnd()).filter((line) => line.length > 0).slice(0, 12);
}

function shapeElement(shapeType: string, box: { x: number; y: number; w: number; h: number }, fill: string, stroke: string, dash?: string): string {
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

/** 边框样式 → SVG dasharray；"none" 表示无边框。 */
function borderDashOf(style: { border_style?: unknown } | undefined): string | undefined {
  const value = String(style?.border_style ?? "solid").toLowerCase();
  if (value === "dash" || value === "dashed") return "6 4";
  if (value === "dot" || value === "dotted") return "2 3";
  return undefined;
}

/** 节点文字样式（实测 text 对象），带宽松回退。 */
interface TextStyle {
  lines: string[];
  fontSize: number;
  color: string;
  bold: boolean;
  align: "start" | "middle";
  vertical: "top" | "middle";
}

function textStyleOf(node: WhiteboardNode, fallbackFontSize: number): TextStyle {
  const raw = node.text as { text?: unknown; font_size?: unknown; text_color?: unknown; font_weight?: unknown; horizontal_align?: unknown; vertical_align?: unknown } | undefined;
  const value = textOf(node);
  const fontSize = num(raw?.font_size) ?? fallbackFontSize;
  const color = typeof raw?.text_color === "string" && raw.text_color ? raw.text_color : "#1f2329";
  const weight = typeof raw?.font_weight === "string" ? raw.font_weight : "regular";
  const align = raw?.horizontal_align === "center" ? "middle" : "start";
  const vertical = raw?.vertical_align === "middle" || raw?.vertical_align === "center" ? "middle" : "top";
  return { lines: linesOf(value), fontSize, color, bold: weight === "bold", align, vertical };
}

function textSpans(
  lines: string[],
  anchorX: number,
  startY: number,
  lineHeight: number,
  style: TextStyle,
): string {
  const weight = style.bold ? ' font-weight="bold"' : "";
  const tspans = lines
    .map((line, index) => `<tspan x="${anchorX}" y="${startY + index * lineHeight}">${escapeXml(line)}</tspan>`)
    .join("");
  return `<text font-size="${style.fontSize}" fill="${escapeXml(style.color)}"${weight} text-anchor="${style.align}">${tspans}</text>`;
}

/** 思维导图：按 mind_map_node.children 树做简单层级布局（根在左，子树向右展开）。 */
function renderMindMapSvg(nodes: WhiteboardNode[], mindMaps: WhiteboardNode[]): string | undefined {
  const byId = new Map<string, WhiteboardNode>();
  for (const node of nodes) {
    if (node.id) byId.set(node.id, node);
  }
  const childrenOf = new Map<string, string[]>();
  const isChild = new Set<string>();
  for (const node of mindMaps) {
    const children = node.mind_map_node?.children;
    if (!Array.isArray(children)) continue;
    const ids = children.filter((id): id is string => typeof id === "string" && byId.has(id));
    childrenOf.set(node.id ?? "", ids);
    for (const id of ids) isChild.add(id);
  }
  const roots = mindMaps.map((node) => node.id ?? "").filter((id) => byId.has(id) && !isChild.has(id));
  if (roots.length === 0) return undefined;

  const NODE_HEIGHT = 34;
  const NODE_GAP = 10;
  const LEVEL_WIDTH = 250;
  const FONT = 13;
  const positioned: Array<{ x: number; y: number; w: number; h: number; label: string; bold: boolean; color: string }> = [];
  const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  const measure = (id: string, depth: number, cursor: { y: number }): { x: number; y: number; bottom: number } => {
    const node = byId.get(id) as WhiteboardNode;
    const label = textOf(node);
    const children = childrenOf.get(id) ?? [];
    const width = Math.max(90, Math.min(360, label.length * FONT * 0.92 + 28));
    const x = depth * LEVEL_WIDTH;
    if (children.length === 0) {
      const y = cursor.y;
      cursor.y += NODE_HEIGHT + NODE_GAP;
      positioned.push({ x, y, w: width, h: NODE_HEIGHT, label, bold: depth === 0, color: depth === 0 ? "#4e83fd" : "#1f2329" });
      return { x, y, bottom: y + NODE_HEIGHT };
    }
    const childAnchors: Array<{ x: number; y: number }> = [];
    let firstY = 0;
    let lastBottom = cursor.y;
    for (const childId of children) {
      const placed = measure(childId, depth + 1, cursor);
      childAnchors.push({ x: placed.x, y: placed.y + NODE_HEIGHT / 2 });
      if (firstY === 0) firstY = placed.y;
      lastBottom = placed.bottom;
    }
    const y = (firstY + lastBottom) / 2 - NODE_HEIGHT / 2;
    positioned.push({ x, y, w: width, h: NODE_HEIGHT, label, bold: depth === 0, color: depth === 0 ? "#4e83fd" : "#1f2329" });
    const center = { x: x + width, y: y + NODE_HEIGHT / 2 };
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
  if (positioned.length === 0) return undefined;

  const parts: string[] = [];
  for (const edge of edges) {
    const midX = (edge.x1 + edge.x2) / 2;
    parts.push(`<path d="M${edge.x1},${edge.y1} C${midX},${edge.y1} ${midX},${edge.y2} ${edge.x2},${edge.y2}" fill="none" stroke="#8c9cb5" stroke-width="1.2" />`);
  }
  for (const item of positioned) {
    const stroke = item.bold ? "#4e83fd" : "#a8b8cc";
    const fill = item.bold ? "#eef4ff" : "#ffffff";
    parts.push(shapeElement("rect", { x: item.x, y: item.y, w: item.w, h: item.h }, fill, stroke));
    const style: TextStyle = { lines: linesOf(item.label), fontSize: FONT, color: item.color, bold: item.bold, align: "start", vertical: "middle" };
    parts.push(textSpans(style.lines, item.x + 10, item.y + item.h / 2 - ((style.lines.length - 1) * FONT * 1.35) / 2 + FONT * 0.95, FONT * 1.35, style));
  }

  const allPoints: Array<{ x: number; y: number }> = [];
  for (const item of positioned) allPoints.push({ x: item.x, y: item.y }, { x: item.x + item.w, y: item.y + item.h });
  const minX = Math.min(...allPoints.map((point) => point.x)) - 20;
  const minY = Math.min(...allPoints.map((point) => point.y)) - 20;
  const maxX = Math.max(...allPoints.map((point) => point.x)) + 20;
  const maxY = Math.max(...allPoints.map((point) => point.y)) + 20;
  const width = Math.max(120, maxX - minX);
  const height = Math.max(80, maxY - minY);
  const shift = `translate(${-minX},${-minY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}"><g transform="${shift}">${parts.join("")}</g></svg>`;
}

export function renderWhiteboardSvg(nodes: WhiteboardNode[]): string | undefined {
  if (!Array.isArray(nodes) || nodes.length === 0) return undefined;

  // 思维导图画板：mind_map 节点占多数时走树形布局（这类画板没有坐标，位置由飞书自动布局）。
  const mindMaps = nodes.filter((node) => String(node.type ?? "").toLowerCase() === "mind_map");
  if (mindMaps.length >= 3) {
    const treeSvg = renderMindMapSvg(nodes, mindMaps);
    if (treeSvg) return treeSvg;
    // 树建不起来（全是孤立节点等）才继续走坐标路径
  }

  // 层级：z_index 小的先画（容器在后）。
  const ordered = [...nodes].filter((node) => node && typeof node === "object").sort((a, b) => (num(a.z_index) ?? 0) - (num(b.z_index) ?? 0));

  const boxes = new Map<string, Box>();
  for (const node of ordered) {
    const x = num(node.x) ?? num(node.origin_coordinate?.x);
    const y = num(node.y) ?? num(node.origin_coordinate?.y);
    const w = num(node.width) ?? 0;
    const h = num(node.height) ?? 0;
    if (x === undefined || y === undefined) continue;
    if (node.id) boxes.set(node.id, { id: node.id, x, y, w, h, z: num(node.z_index) ?? 0 });
  }

  const parts: string[] = [];
  const connectorSegments: Array<{ from: { x: number; y: number }; to: { x: number; y: number }; points: Array<{ x: number; y: number }>; arrowEnd: boolean; arrowStart: boolean; color: string; dash?: string }> = [];

  for (const node of ordered) {
    const type = String(node.type ?? "").toLowerCase();
    const box = node.id ? boxes.get(node.id) : undefined;
    if (!box) continue;

    if (type === "connector") {
      const connector = (node.connector ?? {}) as {
        start?: { arrow_style?: string; attached_object?: { id?: string; position?: { x?: number; y?: number } }; position?: { x?: number; y?: number } };
        end?: { arrow_style?: string; attached_object?: { id?: string; position?: { x?: number; y?: number } }; position?: { x?: number; y?: number } };
        turning_points?: Array<{ x?: number; y?: number }>;
      };
      const resolveEndpoint = (endpoint: { attached_object?: { id?: string; position?: { x?: number; y?: number } }; position?: { x?: number; y?: number } } | undefined): { x: number; y: number } | undefined => {
        if (!endpoint) return undefined;
        const attachedId = endpoint.attached_object?.id;
        if (attachedId && endpoint.attached_object?.position) {
          const target = boxes.get(attachedId);
          if (target) {
            return {
              x: target.x + (num(endpoint.attached_object.position.x) ?? 0.5) * target.w,
              y: target.y + (num(endpoint.attached_object.position.y) ?? 0.5) * target.h,
            };
          }
        }
        const x = num(endpoint.position?.x);
        const y = num(endpoint.position?.y);
        return x !== undefined && y !== undefined ? { x, y } : undefined;
      };
      const from = resolveEndpoint(connector.start);
      const to = resolveEndpoint(connector.end);
      if (!from || !to) continue;
      const points = (connector.turning_points ?? [])
        .map((point) => ({ x: num(point.x), y: num(point.y) }))
        .filter((point): point is { x: number; y: number } => point.x !== undefined && point.y !== undefined)
        .map((point) => ({ x: box.x + point.x, y: box.y + point.y }));
      const color = typeof node.style?.border_color === "string" && node.style.border_color ? node.style.border_color : "#4C6B8A";
      const dash = borderDashOf(node.style);
      connectorSegments.push({
        from,
        to,
        points,
        arrowEnd: String(connector.end?.arrow_style ?? "").includes("arrow"),
        arrowStart: String(connector.start?.arrow_style ?? "").includes("arrow"),
        color,
        dash,
      });
      continue;
    }

    if (type === "text_shape" || type === "text") {
      const style = textStyleOf(node, 14);
      if (style.lines.length === 0) continue;
      const lineHeight = style.fontSize * 1.35;
      const anchorX = box.x + 2;
      const startY = box.y + style.fontSize;
      parts.push(textSpans(style.lines, anchorX, startY, lineHeight, style));
      continue;
    }

    // image 节点：token 字段可能直接内嵌完整 SVG 文档（图标类），按节点尺寸缩放嵌入
    if (type === "image") {
      const tokenValue = typeof node.image?.token === "string" ? node.image.token : "";
      if (tokenValue.includes("<svg")) {
        const start = tokenValue.indexOf("<svg");
        const end = tokenValue.lastIndexOf("</svg>");
        if (start !== -1 && end !== -1) {
          let inner = tokenValue.slice(start, end + 6);
          inner = inner.replace(/\swidth="[^"]*"/, ` x="${box.x}" y="${box.y}" width="${box.w}"`);
          inner = inner.replace(/\sheight="[^"]*"/, ` height="${box.h}"`);
          parts.push(inner);
        }
      }
      continue;
    }

    // 形状节点：type="shape"（或带 composite_shape 的其他类型）
    const shapeType = String(node.composite_shape?.type ?? node.shape_type ?? node.shape ?? "rect").toLowerCase();
    if (type && type !== "shape" && !node.composite_shape && !node.shape_type && !node.shape) {
      // 陌生类型且没有任何形状特征：跳过
      continue;
    }
    const style = node.style as { fill_color?: unknown; border_color?: unknown; fill_opacity?: unknown; border_style?: unknown } | undefined;
    // 填充：显式颜色才用；没写或透明度 0 → 透明（贴近画板原样，避免默认蓝底）
    const fill = typeof style?.fill_color === "string" && style.fill_color && style.fill_color !== "none"
      ? style.fill_color
      : style?.fill_opacity === 0 ? "none" : "none";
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

  // 连线画在形状下层之前先收集，最后插到最前面（视觉上箭头压在形状上更自然时再调整）
  const connectorMarkup = connectorSegments.map((segment) => {
    const points = [segment.from, ...segment.points, segment.to];
    const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
    const markerEnd = segment.arrowEnd ? ' marker-end="url(#feishu-wb-arrow)"' : "";
    const markerStart = segment.arrowStart ? ' marker-start="url(#feishu-wb-arrow-rev)"' : "";
    const dash = segment.dash ? ` stroke-dasharray="${segment.dash}"` : "";
    return `<path d="${path}" fill="none" stroke="${escapeXml(segment.color)}" stroke-width="1.5"${dash}${markerEnd}${markerStart} />`;
  });

  if (parts.length === 0 && connectorMarkup.length === 0) return undefined;

  const allPoints: Array<{ x: number; y: number }> = [];
  for (const box of boxes.values()) {
    if (box.w === 0 && box.h === 0) continue;
    allPoints.push({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h });
  }
  for (const segment of connectorSegments) {
    allPoints.push(segment.from, segment.to, ...segment.points);
  }
  if (allPoints.length === 0) return undefined;
  const minX = Math.min(...allPoints.map((point) => point.x)) - 24;
  const minY = Math.min(...allPoints.map((point) => point.y)) - 24;
  const maxX = Math.max(...allPoints.map((point) => point.x)) + 24;
  const maxY = Math.max(...allPoints.map((point) => point.y)) + 24;
  const width = Math.max(80, maxX - minX);
  const height = Math.max(60, maxY - minY);

  const markers =
    '<defs>' +
    '<marker id="feishu-wb-arrow" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto"><polygon points="0 0, 9 3.5, 0 7" fill="#4C6B8A" /></marker>' +
    '<marker id="feishu-wb-arrow-rev" markerWidth="9" markerHeight="7" refX="1" refY="3.5" orient="auto"><polygon points="9 0, 0 3.5, 9 7" fill="#4C6B8A" /></marker>' +
    "</defs>";
  const shift = `translate(${-minX},${-minY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}">${markers}<g transform="${shift}">${parts.join("")}${connectorMarkup.join("")}</g></svg>`;
}
