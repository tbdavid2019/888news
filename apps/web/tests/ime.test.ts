import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  IME_END_GRACE_MS,
  createImeCompositionState,
  isEnterKey,
  isImeComposing,
  shouldPreventImeFormEnter,
} from "../app/lib/ime.ts";

test("isImeComposing detects native isComposing, keyCode 229, Process key, and tracked state", () => {
  assert.equal(isImeComposing({ key: "Enter", isComposing: true }), true);
  assert.equal(isImeComposing({ key: "Enter", nativeEvent: { key: "Enter", isComposing: true } }), true);
  assert.equal(isImeComposing({ key: "Enter", keyCode: 229 }), true);
  assert.equal(isImeComposing({ key: "Enter", nativeEvent: { key: "Enter", keyCode: 229 } }), true);
  assert.equal(isImeComposing({ key: "Process" }), true);
  assert.equal(isImeComposing({ key: "Enter", isComposing: false, keyCode: 13 }), false);

  const state = createImeCompositionState();
  state.composing = true;
  assert.equal(isImeComposing({ key: "Enter", isComposing: false, keyCode: 13 }, state, 1000), true);
});

test("Safari compositionend-before-keydown race is blocked within grace window and allowed afterwards", () => {
  const state = createImeCompositionState();
  state.composing = false;
  state.lastCompositionEndAt = 1000;

  // Immediately after compositionend (< 50ms), Enter must still be treated as part of IME commit.
  assert.equal(
    shouldPreventImeFormEnter({ key: "Enter", isComposing: false, keyCode: 13, target: { tagName: "INPUT" } }, state, 1015),
    true,
  );
  // Once the grace window expires, a deliberate Enter submits normally.
  assert.equal(
    shouldPreventImeFormEnter(
      { key: "Enter", isComposing: false, keyCode: 13, target: { tagName: "INPUT" } },
      state,
      1000 + IME_END_GRACE_MS,
    ),
    false,
  );
});

test("shouldPreventImeFormEnter only blocks Enter/NumpadEnter on non-textarea targets during composition", () => {
  assert.equal(isEnterKey({ key: "Enter" }), true);
  assert.equal(isEnterKey({ code: "NumpadEnter" }), true);
  assert.equal(isEnterKey({ key: "a" }), false);

  // Non-Enter keys during composition are never suppressed.
  assert.equal(
    shouldPreventImeFormEnter({ key: " ", isComposing: true, target: { tagName: "INPUT" } }),
    false,
  );

  // NumpadEnter during composition on input is suppressed.
  assert.equal(
    shouldPreventImeFormEnter({ key: "Enter", code: "NumpadEnter", isComposing: true, target: { tagName: "INPUT" } }),
    true,
  );

  // Plain Enter inside a textarea never implicitly submits a form, so keep native textarea behavior intact.
  assert.equal(
    shouldPreventImeFormEnter({ key: "Enter", isComposing: true, target: { tagName: "TEXTAREA" } }),
    false,
  );
});

test("all search forms, dialogs, and interactive inputs wire up IME guards", () => {
  const appDir = path.resolve(import.meta.dirname, "../app");
  const guardedFiles = [
    "features/feed/Filters.tsx",
    "components/ask/AskCompanion.tsx",
    "features/admin/ui.tsx",
    "routes/admin/content.tsx",
    "routes/admin/sources.tsx",
    "routes/admin/audit.tsx",
    "routes/admin/feedback.tsx",
    "routes/feedback.tsx",
    "routes/admin-login.tsx",
    "routes/topics.tsx",
    "routes/podcast/channels.tsx",
  ];

  for (const rel of guardedFiles) {
    const src = fs.readFileSync(path.join(appDir, rel), "utf8");
    assert.match(src, /lib\/ime/, `${rel} should import IME guard utilities from lib/ime`);
  }
});
