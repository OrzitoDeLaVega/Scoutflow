import type { Account, Coach, PlayerProfile, TrackingEntry } from "../types";
import { DEFAULT_PLAYER, OUTREACH_TEMPLATE } from "./default-data";
import { dbQuery, dbExec, dbRun } from "./db";

let SEED_COACHES: Coach[] = [];

// Bump to force existing browsers to re-seed from the updated scraped data
const DATA_VERSION = "scraped-2026-08-22-v2";
const DATA_VERSION_KEY = "sf_data_version";

export function storageKey(base: string): string {
  const uid = localStorage.getItem("sf_session");
  return uid ? `sf_${uid}_${base}` : `sf_${base}`;
}

export function getAccounts(): Account[] {
  try { return JSON.parse(localStorage.getItem("sf_accounts") || "[]"); } catch { return []; }
}

export function saveAccounts(accounts: Account[]) { localStorage.setItem("sf_accounts", JSON.stringify(accounts)); }

export function getPlayer(): PlayerProfile {
  try { const d = localStorage.getItem(storageKey("player")); if (d) return JSON.parse(d); } catch {}
  return DEFAULT_PLAYER;
}

export function setPlayer(p: PlayerProfile) { localStorage.setItem(storageKey("player"), JSON.stringify(p)); }

export function getTemplate(): { subject: string; body: string } {
  try { const d = localStorage.getItem(storageKey("template")); if (d) return JSON.parse(d); } catch {}
  return OUTREACH_TEMPLATE;
}

export function setTemplate(subject: string, body: string) { localStorage.setItem(storageKey("template"), JSON.stringify({ subject, body })); }

export function loadCoachesSync(): Coach[] {
  try { const d = localStorage.getItem(storageKey("coaches")); if (d) { const parsed = JSON.parse(d); if (parsed.length > 0) return parsed; } } catch {}
  return [];
}

export function loadCoaches(): Coach[] {
  return loadCoachesSync();
}

export async function initCoaches(): Promise<Coach[]> {
  const existing = loadCoachesSync();
  if (existing.length > 0 && localStorage.getItem(DATA_VERSION_KEY) === DATA_VERSION) return existing;
  const { SEED_COACHES } = await import("./seed-coaches");
  if (SEED_COACHES.length > 0) {
    // Preserve user CRM edits across data-version upgrades: stage, lastContact,
    // notes, and any manually added programs survive the re-seed.
    const prev = new Map(existing.map((c) => [c.id, c]));
    const seededIds = new Set(SEED_COACHES.map((s) => s.id));
    const merged = SEED_COACHES.map((s) => {
      const old = prev.get(s.id);
      if (!old) return s;
      return { ...s, stage: old.stage ?? s.stage, lastContact: old.lastContact || s.lastContact, notes: old.notes || s.notes };
    });
    for (const c of existing) if (!seededIds.has(c.id)) merged.push(c);
    localStorage.setItem(storageKey("coaches"), JSON.stringify(merged));
    localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION);
    return merged;
  }
  return [];
}

export function saveCoaches(c: Coach[]) { localStorage.setItem(storageKey("coaches"), JSON.stringify(c)); }

export function addTracking(coach: Coach, type: TrackingEntry["type"], subject: string) { const log: TrackingEntry[] = JSON.parse(localStorage.getItem(storageKey("tracking")) || "[]"); log.unshift({ id: Date.now().toString(), coachId: coach.id, coachName: coach.headCoach, school: coach.school, timestamp: new Date().toISOString(), type, subject }); localStorage.setItem(storageKey("tracking"), JSON.stringify(log.slice(0, 500))); }

export function getTrackingLog(): TrackingEntry[] { try { const d = localStorage.getItem(storageKey("tracking")); if (d) return JSON.parse(d); } catch {} return []; }

export function getStaffEmails(coach: Coach): string { return coach.staff.map(s => s.email).filter(Boolean).join(","); }

export const getContactAllLast = () => localStorage.getItem("sf_contactAll_last");
export const setContactAllLast = (v: string) => localStorage.setItem("sf_contactAll_last", v);
export const getContactAllCycle = () => parseInt(localStorage.getItem("sf_contactAll_cycle") || "0", 10);
export const setContactAllCycle = (v: number) => localStorage.setItem("sf_contactAll_cycle", String(v));

// Daily send tracking (Gmail free-tier safe ceiling)
export const DAILY_SEND_LIMIT = 500;
export function getSentToday(): number {
  try {
    const d = JSON.parse(localStorage.getItem("sf_send_counter") || "{}");
    if (d.date === new Date().toDateString()) return d.count || 0;
  } catch {}
  return 0;
}
export function addSentToday(n: number) {
  const cur = getSentToday();
  localStorage.setItem("sf_send_counter", JSON.stringify({ date: new Date().toDateString(), count: cur + n }));
}

// ─── SQLite Persistence Layer ─────────────────────────────────────────────────
// These async functions persist data to SQLite WASM + OPFS for robust storage.
// The synchronous localStorage functions above remain as the primary read cache.

export async function initDatabase(): Promise<void> {
  try {
    await dbExec("SELECT 1");
    await syncFromSQLite();
  } catch (e) {
    console.warn("SQLite init failed, using localStorage only:", e);
  }
}

async function syncFromSQLite(): Promise<void> {
  try {
    const session = localStorage.getItem("sf_session");
    if (!session) return;

    const accounts = await dbQuery<{ id: string; email: string; password: string }>("SELECT * FROM accounts");
    if (accounts.length > 0) {
      localStorage.setItem("sf_accounts", JSON.stringify(accounts));
    }

    const coaches = await dbQuery<Record<string, unknown>>("SELECT * FROM coaches");
    if (coaches.length > 0) {
      const fullCoaches: Coach[] = await Promise.all(coaches.map(async (c) => {
        const staff = await dbQuery<{ name: string; role: string; email: string; phone?: string }>(
          "SELECT name, role, email, phone FROM coach_staff WHERE coach_id = ?", [c.id]
        );
        const assistants = await dbQuery<{ name: string }>(
          "SELECT name FROM coach_assistants WHERE coach_id = ?", [c.id]
        );
        return {
          id: c.id as string,
          school: c.school as string,
          division: c.division as Coach["division"],
          conference: c.conference as string,
          state: c.state as string,
          headCoach: c.head_coach as string,
          staff,
          assistants: assistants.map(a => a.name),
          recruitingCoordinator: c.recruiting_coordinator as string | undefined,
          email: c.email as string,
          phone: c.phone as string | undefined,
          athleticsUrl: c.athletics_url as string,
          recruitingUrl: c.recruiting_url as string | undefined,
          questionnaire: c.questionnaire as string | undefined,
          rosterSize: c.roster_size as number,
          internationalPlayers: c.international_players as number,
          graduatingSeniors: c.graduating_seniors as number,
          positionsNeeded: JSON.parse((c.positions_needed as string) || "[]"),
          scholarshipLevel: c.scholarship_level as Coach["scholarshipLevel"],
          stage: c.stage as Coach["stage"],
          favorited: Boolean(c.favorited),
          lastContact: c.last_contact as string | undefined,
          notes: c.notes as string,
          ranking: c.ranking as number | undefined,
          region: c.region as string,
        };
      }));
      localStorage.setItem(storageKey("coaches"), JSON.stringify(fullCoaches));
    }

    const profile = await dbQuery<Record<string, unknown>>("SELECT * FROM player_profile WHERE id = 1");
    if (profile.length > 0) {
      const p = profile[0];
      localStorage.setItem(storageKey("player"), JSON.stringify({
        name: p.name, position: p.position, height: p.height, heightCm: p.height_cm,
        weight: p.weight, weightKg: p.weight_kg, graduationClass: p.graduation_class,
        nationality: p.nationality, currentTeam: p.current_team, gpa: p.gpa,
        highlightUrl: p.highlight_url, fullFilmUrl: p.full_film_url,
        primaryGoal: p.primary_goal, languages: JSON.parse((p.languages as string) || "[]"),
        passportCountry: p.passport_country, stats: p.stats,
      }));
    }

    const tpl = await dbQuery<{ subject: string; body: string }>("SELECT subject, body FROM email_template WHERE id = 1");
    if (tpl.length > 0) {
      localStorage.setItem(storageKey("template"), JSON.stringify(tpl[0]));
    }

    const tracking = await dbQuery<Record<string, unknown>>("SELECT * FROM tracking ORDER BY timestamp DESC LIMIT 500");
    if (tracking.length > 0) {
      localStorage.setItem(storageKey("tracking"), JSON.stringify(tracking.map(t => ({
        id: t.id, coachId: t.coach_id, coachName: t.coach_name,
        school: t.school, timestamp: t.timestamp, type: t.type, subject: t.subject,
      }))));
    }

    const gmailUser = await dbQuery<{ value: string }>("SELECT value FROM settings WHERE key = 'gmail_user'");
    const gmailPass = await dbQuery<{ value: string }>("SELECT value FROM settings WHERE key = 'gmail_pass'");
    if (gmailUser.length > 0) localStorage.setItem(storageKey("gmail_user"), gmailUser[0].value);
    if (gmailPass.length > 0) localStorage.setItem(storageKey("gmail_pass"), gmailPass[0].value);

    const contactAllLast = await dbQuery<{ value: string }>("SELECT value FROM settings WHERE key = 'contactAll_last'");
    const contactAllCycle = await dbQuery<{ value: string }>("SELECT value FROM settings WHERE key = 'contactAll_cycle'");
    if (contactAllLast.length > 0) localStorage.setItem("sf_contactAll_last", contactAllLast[0].value);
    if (contactAllCycle.length > 0) localStorage.setItem("sf_contactAll_cycle", contactAllCycle[0].value);
  } catch (e) {
    console.warn("SQLite sync-from failed:", e);
  }
}

export async function syncToSQLite(): Promise<void> {
  try {
    const session = localStorage.getItem("sf_session");
    if (!session) return;

    const accounts = getAccounts();
    for (const a of accounts) {
      await dbRun("INSERT OR REPLACE INTO accounts (id, email, password) VALUES (?, ?, ?)", [a.id, a.email, a.password]);
    }

    const coaches = loadCoaches();
    for (const c of coaches) {
      await dbRun(
        `INSERT OR REPLACE INTO coaches (id, school, division, conference, state, head_coach, email, phone,
         athletics_url, recruiting_url, questionnaire, roster_size, international_players, graduating_seniors,
         positions_needed, scholarship_level, stage, favorited, last_contact, notes, ranking, region, recruiting_coordinator, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
        [c.id, c.school, c.division, c.conference, c.state, c.headCoach, c.email, c.phone || null,
         c.athleticsUrl, c.recruitingUrl || null, c.questionnaire || null, c.rosterSize, c.internationalPlayers,
         c.graduatingSeniors, JSON.stringify(c.positionsNeeded), c.scholarshipLevel, c.stage,
         c.favorited ? 1 : 0, c.lastContact || null, c.notes, c.ranking || null, c.region, c.recruitingCoordinator || null]
      );
      await dbExec("DELETE FROM coach_staff WHERE coach_id = ?", [c.id]);
      for (const s of c.staff) {
        await dbRun("INSERT INTO coach_staff (coach_id, name, role, email, phone) VALUES (?, ?, ?, ?, ?)",
          [c.id, s.name, s.role, s.email, s.phone || null]);
      }
      await dbExec("DELETE FROM coach_assistants WHERE coach_id = ?", [c.id]);
      for (const a of c.assistants) {
        await dbRun("INSERT INTO coach_assistants (coach_id, name) VALUES (?, ?)", [c.id, a]);
      }
    }

    const player = getPlayer();
    await dbRun(
      `INSERT OR REPLACE INTO player_profile (id, name, position, height, height_cm, weight, weight_kg,
       graduation_class, nationality, current_team, gpa, highlight_url, full_film_url, primary_goal,
       languages, passport_country, stats) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [player.name, player.position, player.height, player.heightCm, player.weight, player.weightKg,
       player.graduationClass, player.nationality, player.currentTeam, player.gpa,
       player.highlightUrl, player.fullFilmUrl, player.primaryGoal, JSON.stringify(player.languages),
       player.passportCountry, player.stats]
    );

    const tpl = getTemplate();
    await dbRun("INSERT OR REPLACE INTO email_template (id, subject, body) VALUES (1, ?, ?)", [tpl.subject, tpl.body]);

    const tracking = getTrackingLog();
    for (const t of tracking.slice(0, 500)) {
      await dbRun("INSERT OR REPLACE INTO tracking (id, coach_id, coach_name, school, timestamp, type, subject) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [t.id, t.coachId, t.coachName, t.school, t.timestamp, t.type, t.subject]);
    }

    const gmailUser = localStorage.getItem(storageKey("gmail_user")) || "";
    const gmailPass = localStorage.getItem(storageKey("gmail_pass")) || "";
    if (gmailUser) await dbRun("INSERT OR REPLACE INTO settings (key, value) VALUES ('gmail_user', ?)", [gmailUser]);
    if (gmailPass) await dbRun("INSERT OR REPLACE INTO settings (key, value) VALUES ('gmail_pass', ?)", [gmailPass]);

    const caLast = getContactAllLast();
    const caCycle = getContactAllCycle();
    if (caLast) await dbRun("INSERT OR REPLACE INTO settings (key, value) VALUES ('contactAll_last', ?)", [caLast]);
    await dbRun("INSERT OR REPLACE INTO settings (key, value) VALUES ('contactAll_cycle', ?)", [String(caCycle)]);
  } catch (e) {
    console.warn("SQLite sync-to failed:", e);
  }
}
