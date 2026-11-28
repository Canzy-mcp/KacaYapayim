import test from "node:test";
import assert from "node:assert/strict";

const { renderEmail } = await import("../src/lib/email/layout.ts");
const { NOTICE_COPY, NOTICE_EVENTS, requestPath } = await import("../src/lib/notifications/events.ts");

test("renderEmail escapes every dynamic string", () => {
  const evil = `<script>alert("x")</script>&'`;
  const { html, text } = renderEmail({ preheader: evil, title: evil, paragraphs: [evil], cta: { label: evil, url: `https://a.test/?q="><b>` }, footnote: evil });
  assert.ok(!html.includes("<script>") && !html.includes("<b>"));
  assert.ok(html.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;"));
  assert.ok(html.includes("max-width:560px") && html.includes("#1554f0") && html.includes("#f2c230"));
  assert.ok(html.includes("destek@kacayapayim.com") && html.includes("/brand/logo.png"));
  assert.ok(text.includes("destek@kacayapayim.com"));
});

test("every marketplace event has complete Turkish copy", () => {
  for (const event of ["direct", "offer", "award", "message", "start", "complete", "cancel"]) assert.ok(NOTICE_EVENTS.includes(event), event);
  for (const copy of Object.values(NOTICE_COPY)) assert.ok(copy.title && copy.body && copy.cta);
  assert.equal(requestPath("abc"), "/talepler/abc");
});
