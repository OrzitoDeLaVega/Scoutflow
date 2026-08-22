import { storageKey } from "../lib/storage";

export type EmailConfig = { user: string; pass: string };

export function getEmailConfig(): EmailConfig {
  if (typeof window === "undefined") return { user: "", pass: "" };
  return {
    user: localStorage.getItem(storageKey("gmail_user")) || "",
    pass: localStorage.getItem(storageKey("gmail_pass")) || "",
  };
}

export function setEmailConfig(user: string, pass: string) {
  localStorage.setItem(storageKey("gmail_user"), user);
  localStorage.setItem(storageKey("gmail_pass"), pass);
}

const MAX_RECIPIENTS_PER_MESSAGE = 100;
const MAX_RETRIES = 5;
const INITIAL_BACKOFF_MS = 5000;

function splitRecipients(to: string): string[] {
  const emails = to.split(",").map(e => e.trim()).filter(Boolean);
  if (emails.length <= MAX_RECIPIENTS_PER_MESSAGE) return [to];
  const chunks: string[] = [];
  for (let i = 0; i < emails.length; i += MAX_RECIPIENTS_PER_MESSAGE) {
    chunks.push(emails.slice(i, i + MAX_RECIPIENTS_PER_MESSAGE).join(","));
  }
  return chunks;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<{ success: boolean; error?: string; rateLimited?: boolean }> {
  if (!to) return { success: false, error: "Recipient email address is empty — update the coach profile." };
  if (!subject) return { success: false, error: "Email subject is empty." };
  if (!html) return { success: false, error: "Email body is empty." };
  const cfg = getEmailConfig();
  if (!cfg.user || !cfg.pass) return { success: false, error: "Gmail not configured. Go to Settings > Email Accounts." };

  const chunks = splitRecipients(to);
  let lastError = "";
  let sawRateLimit = false;

  for (const chunk of chunks) {
    let backoff = INITIAL_BACKOFF_MS;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await fetch("/api/send-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to: chunk, subject, html, user: cfg.user, pass: cfg.pass }),
        });
        const data = await res.json();

        if (res.status === 429) {
          sawRateLimit = true;
          const retryAfter = parseInt(res.headers.get("Retry-After") || "", 10);
          const waitMs = retryAfter ? retryAfter * 1000 : backoff;
          if (attempt < MAX_RETRIES) {
            await new Promise(r => setTimeout(r, waitMs));
            backoff = Math.min(backoff * 2, 120000);
            continue;
          }
          lastError = `Rate limited after ${MAX_RETRIES} retries`;
          break;
        }

        if (!res.ok) {
          lastError = data.error || "Failed to send";
          break;
        }
        lastError = "";
        break;
      } catch {
        if (attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, backoff));
          backoff = Math.min(backoff * 2, 120000);
          continue;
        }
        lastError = "Network error — check your connection or the API endpoint.";
      }
    }
    if (lastError) return { success: false, error: lastError, rateLimited: sawRateLimit };
  }

  return { success: true, rateLimited: sawRateLimit };
}
