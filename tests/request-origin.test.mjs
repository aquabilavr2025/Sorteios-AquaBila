import test from "node:test";
import assert from "node:assert/strict";
import { isAllowedOrigin } from "../src/lib/request-origin.ts";

test("accepts the actual local origin even when Next normalizes the URL", () => {
  assert.equal(isAllowedOrigin("http://127.0.0.1:3000", "same-origin", "http:", "127.0.0.1:3000"), true);
  assert.equal(isAllowedOrigin("http://localhost:3000", "same-origin", "http:", "localhost:3000"), true);
});

test("rejects cross-origin and missing browser origins", () => {
  assert.equal(isAllowedOrigin("https://evil.example", "cross-site", "https:", "shop.example"), false);
  assert.equal(isAllowedOrigin("https://evil.example", "same-origin", "https:", "shop.example"), false);
  assert.equal(isAllowedOrigin(null, "same-origin", "https:", "shop.example"), false);
  assert.equal(isAllowedOrigin(null, null, "https:", "shop.example"), true);
  assert.equal(isAllowedOrigin("https://shop.example", "same-origin", "https:", "shop.example"), true);
});
