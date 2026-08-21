import type { Coach } from "../types";
import { getPlayer } from "../lib/storage";

export const TEMPLATE_VARIABLES = [
  "{{PlayerName}}", "{{Position}}", "{{Height}}", "{{HeightCm}}",
  "{{Weight}}", "{{WeightKg}}", "{{GraduationYear}}", "{{Country}}",
  "{{CurrentTeam}}", "{{GPA}}", "{{Stats}}", "{{HighlightUrl}}",
  "{{FilmUrl}}", "{{CoachName}}", "{{School}}", "{{Conference}}", "{{Division}}"
];

export function renderTemplate(template: string, coach: Coach, recipientName?: string): string {
  const player = getPlayer();
  const name = recipientName || coach.staff[0]?.name || coach.headCoach;
  const lastName = name.split(" ").pop() || name;
  return template
    .replace(/\{\{PlayerName\}\}/g, player.name)
    .replace(/\{\{Position\}\}/g, player.position)
    .replace(/\{\{Height\}\}/g, player.height)
    .replace(/\{\{HeightCm\}\}/g, player.heightCm)
    .replace(/\{\{Weight\}\}/g, player.weight)
    .replace(/\{\{WeightKg\}\}/g, player.weightKg)
    .replace(/\{\{GraduationYear\}\}/g, player.graduationClass)
    .replace(/\{\{Country\}\}/g, player.nationality)
    .replace(/\{\{CurrentTeam\}\}/g, player.currentTeam)
    .replace(/\{\{GPA\}\}/g, player.gpa)
    .replace(/\{\{Stats\}\}/g, player.stats)
    .replace(/\{\{HighlightUrl\}\}/g, player.highlightUrl)
    .replace(/\{\{FilmUrl\}\}/g, player.fullFilmUrl)
    .replace(/\{\{CoachName\}\}/g, lastName)
    .replace(/\{\{School\}\}/g, coach.school)
    .replace(/\{\{Conference\}\}/g, coach.conference)
    .replace(/\{\{Division\}\}/g, coach.division);
}

export function renderSubject(template: string, coach: Coach): string {
  const player = getPlayer();
  const name = coach.staff[0]?.name || coach.headCoach;
  const lastName = name.split(" ").pop() || name;
  return template
    .replace(/\{\{PlayerName\}\}/g, player.name)
    .replace(/\{\{Position\}\}/g, player.position)
    .replace(/\{\{GraduationYear\}\}/g, player.graduationClass)
    .replace(/\{\{Division\}\}/g, coach.division)
    .replace(/\{\{CoachName\}\}/g, lastName)
    .replace(/\{\{School\}\}/g, coach.school);
}
