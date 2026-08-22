import type { Coach, PlayerProfile } from "../types";
import { getPlayer } from "../lib/storage";

export interface OllamaConfig {
  baseUrl: string;
  model: string;
}

export function getOllamaConfig(): OllamaConfig {
  return {
    baseUrl: localStorage.getItem("sf_ollama_url") || "http://localhost:11434",
    model: localStorage.getItem("sf_ollama_model") || "llama3.1:latest",
  };
}

export function setOllamaConfig(url: string, model: string) {
  localStorage.setItem("sf_ollama_url", url);
  localStorage.setItem("sf_ollama_model", model);
}

export async function testOllamaConnection(): Promise<{ success: boolean; error?: string; models?: string[] }> {
  const config = getOllamaConfig();
  try {
    const res = await fetch(`${config.baseUrl}/api/tags`);
    if (!res.ok) return { success: false, error: `Ollama returned ${res.status}` };
    const data = await res.json();
    const models = data.models?.map((m: { name: string }) => m.name) || [];
    return { success: true, models };
  } catch {
    return { success: false, error: "Cannot connect to Ollama. Make sure it's running on " + config.baseUrl };
  }
}

export async function generateEmail(
  coach: Coach,
  tone: "professional" | "friendly" | "direct" = "professional"
): Promise<{ subject: string; body: string; error?: string }> {
  const config = getOllamaConfig();
  const player = getPlayer();

  const staffNames = (coach.staff || []).map(s => `${s.name} (${s.role})`).join(", ");
  const positions = (coach.positionsNeeded || []).join(", ");

  const prompt = `You are a basketball recruiting assistant. Generate a personalized recruitment email.

PLAYER PROFILE:
- Name: ${player.name}
- Position: ${player.position}
- Height: ${player.height} (${player.heightCm})
- Weight: ${player.weight} (${player.weightKg})
- GPA: ${player.gpa}
- Stats: ${player.stats}
- Current Team: ${player.currentTeam}
- Nationality: ${player.nationality}
- Graduation Class: ${player.graduationClass}
- Highlight Film: ${player.highlightUrl}
- Full Game Film: ${player.fullFilmUrl}
- Languages: ${player.languages.join(", ")}
- Passport: ${player.passportCountry}

TARGET PROGRAM:
- School: ${coach.school}
- Division: ${coach.division}
- Conference: ${coach.conference}
- Head Coach: ${coach.headCoach}
- Staff: ${staffNames}
- Positions Needed: ${positions}
- Roster Size: ${coach.rosterSize}
- International Players: ${coach.internationalPlayers}
- Graduating Seniors: ${coach.graduatingSeniors}
- Scholarship Level: ${coach.scholarshipLevel}

TONE: ${tone}

Generate a subject line and email body. The email should:
1. Be personalized to ${coach.school}'s program specifically
2. Reference their ${coach.conference} conference and recent performance
3. Highlight how the player's skills match their needs (${positions})
4. Mention the player's international background as an asset
5. Include links to highlight and full game film
6. Be concise (200-300 words max)
7. End with a professional signature

Return your answer in exactly this format:
SUBJECT: <subject line on one line>
BODY:
<the complete email body>`;

  try {
    const res = await fetch(`${config.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          num_predict: 2048,
        },
      }),
    });

    if (!res.ok) {
      return { subject: "", body: "", error: `Ollama returned ${res.status}` };
    }

    const data = await res.json();
    return parseSubjectBody(data.response || "");
  } catch (e) {
    return { subject: "", body: "", error: `Network error: ${(e as Error).message}` };
  }
}

/** Parse "SUBJECT: ...\nBODY:\n..." output; tolerant of markdown fences and missing markers. */
function parseSubjectBody(text: string): { subject: string; body: string } {
  const cleaned = text.replace(/```[a-z]*\n?/gi, "").trim();
  const m = cleaned.match(/SUBJECT:\s*(.*?)\s*BODY:\s*([\s\S]+)/i);
  if (m && m[2].trim().length > 40) {
    return { subject: m[1].replace(/^["']|["']$/g, "").trim(), body: m[2].trim() };
  }
  // Fallback: treat entire output as body (subject left empty for manual entry)
  return { subject: "", body: cleaned };
}

export interface DraftEmailInput {
  playerProfile?: PlayerProfile;
  coachInfo?: { school?: string; conference?: string; division?: string };
  customPrompt?: string;
}

export async function generateDraftEmail(
  input: DraftEmailInput
): Promise<{ subject: string; body: string }> {
  const config = getOllamaConfig();
  const player = input.playerProfile || getPlayer();
  const ci = input.coachInfo || {};

  const prompt = `You are a basketball recruiting assistant. Write a cold outreach email from a player to a college coach.

PLAYER PROFILE:
- Name: ${player.name}
- Position: ${player.position}
- Height: ${player.height} (${player.heightCm})
- Weight: ${player.weight} (${player.weightKg})
- GPA: ${player.gpa}
- Stats: ${player.stats}
- Current Team: ${player.currentTeam}
- Nationality: ${player.nationality}
- Graduation Class: ${player.graduationClass}
- Highlight Film: ${player.highlightUrl}
- Full Game Film: ${player.fullFilmUrl}

TARGET PROGRAM:
- School: ${ci.school || "the program"}
${ci.conference ? `- Conference: ${ci.conference}` : ""}
${ci.division ? `- Division: ${ci.division}` : ""}
${input.customPrompt ? `\nADDITIONAL INSTRUCTIONS:\n${input.customPrompt}\n` : ""}
Write 150-250 words, confident but respectful, mention film links.

Return your answer in exactly this format:
SUBJECT: <subject line on one line>
BODY:
<the complete email body>`;

  let res: Response;
  try {
    res = await fetch(`${config.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        prompt,
        stream: false,
        options: { temperature: 0.7, top_p: 0.9, num_predict: 2048 },
      }),
    });
  } catch (e) {
    throw new Error("Cannot reach Ollama at " + config.baseUrl + " — is it running, and does OLLAMA_ORIGINS include this site's address?");
  }

  if (!res.ok) throw new Error(`Ollama returned ${res.status}`);

  const data = await res.json();
  const result = parseSubjectBody(data.response || "");
  if (!result.body || result.body.length < 40) {
    throw new Error("Ollama returned an incomplete draft — try again or use a larger model in Settings.");
  }
  return result;
}

export async function* generateEmailStream(
  coach: Coach,
  tone: "professional" | "friendly" | "direct" = "professional"
): AsyncGenerator<string, void, unknown> {
  const config = getOllamaConfig();
  const player = getPlayer();

  const staffNames = (coach.staff || []).map(s => `${s.name} (${s.role})`).join(", ");
  const positions = (coach.positionsNeeded || []).join(", ");

  const prompt = `You are a basketball recruiting assistant. Generate a personalized recruitment email.

PLAYER PROFILE:
- Name: ${player.name}
- Position: ${player.position}
- Height: ${player.height} (${player.heightCm})
- Weight: ${player.weight} (${player.weightKg})
- GPA: ${player.gpa}
- Stats: ${player.stats}
- Current Team: ${player.currentTeam}
- Nationality: ${player.nationality}
- Graduation Class: ${player.graduationClass}
- Languages: ${player.languages.join(", ")}

TARGET PROGRAM:
- School: ${coach.school}
- Division: ${coach.division}
- Conference: ${coach.conference}
- Head Coach: ${coach.headCoach}
- Positions Needed: ${positions}
- Scholarship Level: ${coach.scholarshipLevel}

TONE: ${tone}

Generate a subject line and email body (200-300 words). Be specific to ${coach.school} and their ${coach.conference} conference. Highlight how the player matches their needs.`;

  try {
    const res = await fetch(`${config.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        prompt,
        stream: true,
        options: { temperature: 0.7, top_p: 0.9, num_predict: 1024 },
      }),
    });

    if (!res.ok || !res.body) return;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (line.trim()) {
          try {
            const data = JSON.parse(line);
            if (data.response) yield data.response;
          } catch {}
        }
      }
    }
  } catch {}
}
