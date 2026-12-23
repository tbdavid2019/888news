import test from "node:test";
import assert from "node:assert/strict";
import { detectLocale } from "../app/lib/i18n/detect.ts";

test("detectLocale defaults to zh-TW even when Accept-Language prefers English", () => {
  const req = new Request("https://news2.david888.com/", {
    headers: { "accept-language": "en-US,en;q=0.9" },
  });
  assert.equal(detectLocale(req), "zh-TW");
});

test("detectLocale honors explicit site_locale cookie", () => {
  const enReq = new Request("https://news2.david888.com/", {
    headers: { cookie: "site_locale=en" },
  });
  assert.equal(detectLocale(enReq), "en");

  const cnReq = new Request("https://news2.david888.com/", {
    headers: { cookie: "other=1; site_locale=zh-CN" },
  });
  assert.equal(detectLocale(cnReq), "zh-CN");
});
