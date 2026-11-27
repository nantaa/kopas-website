export interface LeadScoreInput {
  total: number;
  rush: boolean;
  addonsCount: number;
  usedFinder: boolean;
  clickedWhatsApp: boolean;
  hasSession: boolean;
}

export function computeLeadScore(input: LeadScoreInput): number {
  let score = 0;
  if (input.total > 5_000_000) score += 30;
  if (input.rush) score += 15;
  if (input.addonsCount >= 3) score += 15;
  if (input.hasSession) {
    if (input.usedFinder) score += 20;
    if (input.clickedWhatsApp) score += 20;
  }
  return Math.min(100, score);
}

