import type { FeishuClient } from "./client";

/** 二开：飞书画板节点（board v1 whiteboards nodes）。字段以飞书实际返回为准，渲染器对缺失字段保持防御。 */
export interface WhiteboardNode {
  id?: string;
  type?: string;
  origin_coordinate?: { x?: number; y?: number };
  width?: number;
  height?: number;
  rotate?: number;
  fill_color?: string;
  stroke_color?: string;
  stroke_style?: string;
  shape_type?: string;
  text?: unknown;
  font_size?: number;
  endpoints?: Array<{ id?: string; attach_id?: string; coordinate?: { x?: number; y?: number } }>;
  [key: string]: unknown;
}

/** 拉取一个画板的全部节点（自动翻页，上限防御）。 */
export async function fetchWhiteboardNodes(client: FeishuClient, boardToken: string): Promise<WhiteboardNode[]> {
  const nodes: WhiteboardNode[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 10; page += 1) {
    const data = await client.json<{ nodes?: WhiteboardNode[]; page_token?: string; has_more?: boolean }>(
      "GET",
      `/open-apis/board/v1/whiteboards/${encodeURIComponent(boardToken)}/nodes`,
      { query: { page_size: 500, ...(pageToken ? { page_token: pageToken } : {}) } },
    );
    const batch = Array.isArray(data?.nodes) ? data.nodes : [];
    nodes.push(...batch);
    if (!data?.has_more || !data?.page_token) break;
    pageToken = data.page_token;
  }
  return nodes;
}
