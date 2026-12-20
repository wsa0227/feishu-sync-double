/**
 * 二开维护脚本：把 vault 里所有笔记中的飞书画板标签（<whiteboard token="…">）
 * 批量渲染成 SVG 并改写为嵌入引用。
 *
 * 用法（先 esbuild 打包再运行，或在仓库里）：
 *   node scripts/batch-whiteboard.mjs <vault路径> [--dry]
 * 依赖 data.json 里的访问令牌具备 board:whiteboard:node:read 授权。
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { renderWhiteboardSvg } from "../src/convert/whiteboard";
import type { WhiteboardNode } from "../src/feishu/board";

const vault = process.argv[2]?.replace(/[\\/]+$/, "") ?? "";
const dry = process.argv.includes("--dry");
if (!vault || !existsSync(vault)) {
  console.error("用法: node batch-whiteboard.cjs <vault路径> [--dry]");
  process.exit(1);
}

function findDataJson(start: string): string {
  let current = start;
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = join(current, ".obsidian", "plugins", "feishu-sync-double", "data.json");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return join(start, ".obsidian", "plugins", "feishu-sync-double", "data.json");
}

const dataJson = JSON.parse(readFileSync(findDataJson(vault), "utf8")) as {
  userTokens?: { accessToken?: string; access_token?: string };
  profiles?: Array<{ state?: { userTokens?: { accessToken?: string; access_token?: string } } }>;
};
const token =
  dataJson.userTokens?.accessToken ??
  dataJson.userTokens?.access_token ??
  dataJson.profiles?.map((profile) => profile.state?.userTokens?.accessToken ?? profile.state?.userTokens?.access_token).find(Boolean) ??
  "";
if (!token) {
  console.error("data.json 里找不到访问令牌：请先在插件里完成授权");
  process.exit(1);
}

const TAG = /<whiteboard\b[^>]*token="([^"]+)"[^>]*>(?:[\s\S]*?<\/whiteboard>)?/g;
const EMBED = /!\[\[whiteboard-([A-Za-z0-9_-]+)\.svg\]\]/g;

/** --map <file>：token 尾 8 位 → 完整 token（用于嵌入引用已存在、SVG 需重渲染的场景）。 */
const mapIndex = new Map<string, string>();
const mapArg = process.argv.indexOf("--map");
if (mapArg !== -1 && process.argv[mapArg + 1]) {
  const raw = readFileSync(process.argv[mapArg + 1], "utf8").replace(/^\uFEFF/, "");
  const map = JSON.parse(raw) as Record<string, string>;
  for (const [tail, full] of Object.entries(map)) mapIndex.set(tail, full);
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile() && entry.name.endsWith(".md")) yield full;
  }
}

async function fetchNodes(boardToken: string): Promise<WhiteboardNode[]> {
  const nodes: WhiteboardNode[] = [];
  let pageToken = "";
  for (let page = 0; page < 10; page += 1) {
    const url = `https://open.feishu.cn/open-apis/board/v1/whiteboards/${encodeURIComponent(boardToken)}/nodes?page_size=500${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ""}`;
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const payload = (await response.json()) as { code?: number; msg?: string; data?: { nodes?: WhiteboardNode[]; has_more?: boolean; page_token?: string } };
    if (payload.code !== 0) throw new Error(`code=${payload.code} ${payload.msg ?? ""}`);
    const batch = payload.data?.nodes ?? [];
    nodes.push(...batch);
    if (!payload.data?.has_more || !payload.data?.page_token) break;
    pageToken = payload.data.page_token;
  }
  return nodes;
}

const files: string[] = [];
const byToken = new Map<string, string[]>();

async function main(): Promise<void> {
for (const file of walk(vault)) {
  const text = readFileSync(file, "utf8");
  const matches = [...text.matchAll(TAG), ...text.matchAll(EMBED)];
  if (matches.length === 0) continue;
  files.push(file);
  for (const match of matches) {
    let tokenValue = match[1];
    if (!match[0].startsWith("<whiteboard")) {
      // 嵌入引用只有尾 8 位，需要映射回完整 token
      tokenValue = mapIndex.get(tokenValue) ?? "";
      if (!tokenValue) continue;
    }
    const list = byToken.get(tokenValue) ?? [];
    list.push(file);
    byToken.set(tokenValue, list);
  }
}
console.log(`扫描完成：${files.length} 篇笔记，${byToken.size} 个不同画板`);

const svgCache = new Map<string, string>();
const failures: Array<{ token: string; error: string }> = [];
for (const [tokenToken, usage] of byToken) {
  try {
    const nodes = await fetchNodes(tokenToken);
    const svg = renderWhiteboardSvg(nodes);
    if (!svg) {
      failures.push({ token: tokenToken, error: `无可渲染节点（${nodes.length} 个）` });
      continue;
    }
    svgCache.set(tokenToken, svg);
    console.log(`画板 ${tokenToken} 渲染成功（${nodes.length} 节点，${svg.length} 字符），用于 ${usage.length} 处`);
  } catch (error) {
    failures.push({ token: tokenToken, error: String(error instanceof Error ? error.message : error) });
  }
}

let updatedFiles = 0;
let writtenSvgs = 0;
if (!dry) {
  for (const file of files) {
    let text = readFileSync(file, "utf8");
    let changed = false;
    const hasEmbeds = EMBED.test(text);
    EMBED.lastIndex = 0;
    text = text.replace(TAG, (raw, tokenToken: string) => {
      const svg = svgCache.get(tokenToken);
      if (!svg) return raw;
      const name = `whiteboard-${tokenToken.slice(-8)}.svg`;
      const dir = join(dirname(file), "attachments");
      const target = join(dir, name);
      if (!existsSync(target) || statSync(target).size === 0) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(target, svg, "utf8");
        writtenSvgs += 1;
      }
      changed = true;
      return `![[${name}]]`;
    });
    if (hasEmbeds) {
      // 嵌入引用已存在：只需确保 SVG 文件是最新渲染
      for (const match of text.matchAll(EMBED)) {
        const tail = match[1];
        const tokenValue = mapIndex.get(tail) ?? tail;
        const svg = svgCache.get(tokenValue);
        if (!svg) continue;
        const target = join(dirname(file), "attachments", `whiteboard-${tail}.svg`);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, svg, "utf8");
        writtenSvgs += 1;
        changed = true;
      }
    }
    if (changed) {
      writeFileSync(file, text, "utf8");
      updatedFiles += 1;
    }
  }
}

console.log(`\n结果：${dry ? "[dry 预览] " : ""}更新 ${updatedFiles} 篇笔记，写出 ${writtenSvgs} 个 SVG`);
if (failures.length > 0) {
  console.log(`失败 ${failures.length} 个画板（保留原标签）：`);
  for (const failure of failures) console.log(`  ${failure.token}: ${failure.error}`);
}
console.log(`\nrelative 示例: ${files.length > 0 ? relative(process.cwd(), files[0]) : "-"}`);
}

void main();
