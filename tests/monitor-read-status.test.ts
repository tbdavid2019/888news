import assert from "node:assert/strict";
import { test } from "node:test";
import { LIKELY_COMPLETED_AFTER_MS, presentationStatus, selectPendingEvent } from "@888news/backend/monitor/read";

const basePresentation = {
  scopeKnown: true,
  scopeLabel: "everyone",
  kindExplicit: true,
  timeInferred: false,
  audienceZh: "每個人的帳戶",
  productsZh: "Codex",
  reportedAt: "2026-11-13T05:59:00.000+08:00",
  inProgress: true,
};

test("in-progress event transitions to expired_unconfirmed then likely_completed after window passes", () => {
  const from = "2026-11-13T08:30:00.000+08:00";
  const through = "2026-11-13T13:30:00.000+08:00";
  const throughMs = Date.parse(through);
  const event = {
    status: "announced" as const,
    estimate: { from, through, basis: "model", label: "台北時間 11月13日 08:30–13:30", reason: "test" },
    schedule: null,
    presentation: basePresentation,
  };

  assert.equal(presentationStatus(event, throughMs - 60_000), "in_progress");
  assert.equal(presentationStatus(event, throughMs + 60_000), "expired_unconfirmed");
  assert.equal(presentationStatus(event, throughMs + LIKELY_COMPLETED_AFTER_MS), "likely_completed");
  assert.equal(presentationStatus(event, Date.parse("2026-12-01T09:30:00.000+08:00")), "likely_completed");
});

test("unconfirmed events without a time window eventually age out to likely_completed", () => {
  const inProgressNoWindow = {
    status: "announced" as const,
    estimate: null,
    schedule: null,
    presentation: { ...basePresentation, reportedAt: "2026-10-28T10:00:00.000+08:00", inProgress: true },
    created_at: new Date("2026-10-28T10:00:00.000+08:00"),
  };
  assert.equal(presentationStatus(inProgressNoWindow, Date.parse("2026-10-28T20:00:00.000+08:00")), "in_progress");
  assert.equal(presentationStatus(inProgressNoWindow, Date.parse("2026-11-01T00:00:00.000+08:00")), "likely_completed");

  const announcedNoWindow = {
    status: "announced" as const,
    estimate: null,
    schedule: null,
    presentation: { ...basePresentation, reportedAt: null, inProgress: false },
    created_at: new Date("2026-10-28T10:00:00.000+08:00"),
  };
  assert.equal(presentationStatus(announcedNoWindow, Date.parse("2026-10-29T10:00:00.000+08:00")), "announced");
  assert.equal(presentationStatus(announcedNoWindow, Date.parse("2026-11-01T00:00:00.000+08:00")), "likely_completed");
});

test("selectPendingEvent ignores older pending events superseded by a newer confirmation of the same type", () => {
  const confirmedNov26 = {
    type: "reset_credit" as const,
    status: "confirmed" as const,
    confirmedAt: "2026-11-26T15:26:00.000+08:00",
    updatedAt: "2026-11-26T15:26:00.000+08:00",
    createdAt: "2026-11-26T15:26:00.000+08:00",
    presentation: { status: "confirmed" as const },
  };
  const staleNov13 = {
    type: "reset_credit" as const,
    status: "announced" as const,
    confirmedAt: null,
    updatedAt: "2026-11-13T05:59:00.000+08:00",
    createdAt: "2026-11-13T05:59:00.000+08:00",
    presentation: { status: "in_progress" as const },
  };
  const freshDirectReset = {
    type: "direct_reset" as const,
    status: "announced" as const,
    confirmedAt: null,
    updatedAt: "2026-11-27T10:00:00.000+08:00",
    createdAt: "2026-11-27T10:00:00.000+08:00",
    presentation: { status: "announced" as const },
  };

  assert.equal(selectPendingEvent([confirmedNov26, staleNov13]), null);
  assert.equal(selectPendingEvent([freshDirectReset, confirmedNov26, staleNov13]), freshDirectReset);
});
