import { FakeFeishu } from "./tests/e2e-fake-feishu";

const fake = new FakeFeishu();
const { documentId } = fake.seedWikiDocument({
  title: "带画板的讲义",
  content: "<title>带画板的讲义</title>\n流程如下：<whiteboard token=\"wbTokAAAA1111\"></whiteboard>\n第二张：<whiteboard token=\"wbTokBBBB2222\"></whiteboard>\n",
});
const response = fake.handler({
  url: `https://open.feishu.cn/open-apis/docs_ai/v1/documents/${documentId}/fetch`,
  method: "POST",
  body: JSON.stringify({ format: "markdown" }),
} as never) as { body: string };
const content = JSON.parse(response.body)?.data?.document?.content as string;
console.log("取回内容:", JSON.stringify(content));
console.log("含 whiteboard:", content.includes("<whiteboard"));
