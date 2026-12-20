import { credential } from "../config.ts";
import { sql } from "../db.ts";
import { createSettingsCache } from "../lib/settings-cache.ts";

const tgConfigCache = createSettingsCache<{ botToken: string | null; chatId: string | null }>(30_000);

export function invalidateTelegramCache() {
  tgConfigCache.invalidate();
}

export async function getTelegramConfig(): Promise<{ botToken: string | null; chatId: string | null }> {
  const cached = tgConfigCache.get();
  if (cached !== undefined) return cached;
  let botToken: string | null = null;
  let chatId: string | null = null;
  try {
    const [row] = await sql<{ value: Record<string, string> }[]>`SELECT value FROM settings WHERE key = 'webhook_channels'`;
    if (row?.value) {
      if (row.value.telegramBotToken === "" || row.value.telegramBotToken === "disabled") botToken = null;
      else if (row.value.telegramBotToken) botToken = row.value.telegramBotToken;

      if (row.value.telegramChatId === "" || row.value.telegramChatId === "disabled") chatId = null;
      else if (row.value.telegramChatId) chatId = row.value.telegramChatId;
    }
  } catch {}
  if (botToken === null) {
    botToken = credential("integrations", "TELEGRAM_BOT_TOKEN") || process.env.TELEGRAM_BOT_TOKEN || null;
  }
  if (chatId === null) {
    chatId = credential("integrations", "TELEGRAM_CHAT_ID") || process.env.TELEGRAM_CHAT_ID || null;
  }
  return tgConfigCache.set({ botToken, chatId });
}

export function isTelegramConfigured(): boolean {
  const cached = tgConfigCache.get();
  if (cached?.botToken && cached?.chatId) return true;
  const token = credential("integrations", "TELEGRAM_BOT_TOKEN") || process.env.TELEGRAM_BOT_TOKEN;
  const chat = credential("integrations", "TELEGRAM_CHAT_ID") || process.env.TELEGRAM_CHAT_ID;
  return Boolean(token && chat);
}

export async function sendTelegramMessage(
  text: string,
  opts?: { chatId?: string; parseMode?: "HTML" | "MarkdownV2"; disableWebPreview?: boolean },
): Promise<{ ok: boolean; status: number; error?: string }> {
  const cfg = await getTelegramConfig();
  const token = cfg.botToken;
  const chatId = opts?.chatId || cfg.chatId;
  if (!token || !chatId) return { ok: false, status: 0, error: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured" };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: opts?.parseMode ?? "HTML",
        disable_web_page_preview: opts?.disableWebPreview ?? true,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const errJson = await res.text();
      return { ok: false, status: res.status, error: errJson };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendTelegramAlert(
  title: string,
  lines: string[],
  level: "now" | "today" | "digest" = "now",
): Promise<{ ok: boolean; error?: string }> {
  const cfg = await getTelegramConfig();
  const chatId = credential("integrations", "TELEGRAM_ALERT_CHAT_ID") || cfg.chatId;
  if (!chatId) return { ok: false, error: "Telegram chatId not configured" };

  const icon = level === "now" ? "🚨" : level === "today" ? "⚠️" : "📋";
  const formattedText = `<b>${icon} ${escapeHtml(title)}</b>\n\n${lines.map((l) => escapeHtml(l)).join("\n")}`.slice(0, 4000);

  const res = await sendTelegramMessage(formattedText, { chatId, parseMode: "HTML" });
  return { ok: res.ok, error: res.error };
}

export async function sendTelegramFeedback(fb: {
  id: number;
  content: string;
  email?: string | null;
  pageUrl?: string | null;
  screenshotUrl?: string | null;
  createdAt: Date;
}): Promise<{ ok: boolean; error?: string }> {
  const cfg = await getTelegramConfig();
  const chatId = credential("integrations", "TELEGRAM_FEEDBACK_CHAT_ID") || cfg.chatId;
  if (!chatId) return { ok: false, error: "Telegram chatId not configured" };

  const safeContent = fb.content.length > 3500 ? `${fb.content.slice(0, 3500)}... (內容過長已截斷)` : fb.content;
  let formatted = `<b>💬 收到新使用者反饋 #${fb.id}</b>\n\n${escapeHtml(safeContent)}`;
  if (fb.email) formatted += `\n\n📧 聯絡信箱: <code>${escapeHtml(fb.email)}</code>`;
  if (fb.pageUrl) formatted += `\n🔗 來源網址: <a href="${escapeHtml(fb.pageUrl)}">${escapeHtml(fb.pageUrl)}</a>`;

  const res = await sendTelegramMessage(formatted, { chatId, parseMode: "HTML" });
  return { ok: res.ok, error: res.error };
}
