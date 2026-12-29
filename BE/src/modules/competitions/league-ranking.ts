type Entry = {
  id: string;
  name: string;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
};

type Result = {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  events?: { teamId: string; eventType: string; playerId: string | null }[];
};

function groupByScore<T>(rows: T[], score: (row: T) => number[]) {
  const ordered = rows.map((row) => ({ row, values: score(row) }));
  function compare(a: number[], b: number[]) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return b[i] - a[i];
    }
    return 0;
  }
  ordered.sort((a, b) => compare(a.values, b.values));
  const groups: T[][] = [];
  ordered.forEach(({ row, values }, index) => {
    if (!index || compare(ordered[index - 1].values, values)) groups.push([]);
    groups[groups.length - 1].push(row);
  });
  return groups;
}

// VPF, Điều 25.2.2: recalculate the mini-table for each remaining tie.
function headToHead<T extends Entry>(rows: T[], results: Result[]): T[][] {
  if (rows.length < 2) return [rows];
  const stats = new Map(rows.map((row) => [row.id, [0, 0, 0, 0]]));
  for (const match of results) {
    const home = stats.get(match.homeTeamId);
    const away = stats.get(match.awayTeamId);
    if (!home || !away) continue;
    const diff = match.homeScore - match.awayScore;
    home[0] += diff > 0 ? 3 : diff === 0 ? 1 : 0;
    away[0] += diff < 0 ? 3 : diff === 0 ? 1 : 0;
    home[1] += diff;
    away[1] -= diff;
    home[2] += match.homeScore;
    away[2] += match.awayScore;
    away[3] += match.awayScore;
  }
  const groups = groupByScore(rows, (row) => stats.get(row.id)!);
  if (groups.length === 1) return groups;
  return groups.flatMap((group) => headToHead(group, results));
}

function cardPoints(match: Result, teamId: string) {
  const yellows = new Map<string, number>();
  let points = 0;
  for (const event of match.events ?? []) {
    if (event.teamId !== teamId) continue;
    if (event.eventType === 'RED_CARD') points += 3;
    if (event.eventType !== 'YELLOW_CARD') continue;
    if (!event.playerId) points++;
    else yellows.set(event.playerId, (yellows.get(event.playerId) ?? 0) + 1);
  }
  for (const [id, count] of yellows) {
    if (count === 1) points++;
    else if (
      !match.events?.some(
        (e) => e.playerId === id && e.eventType === 'RED_CARD',
      )
    )
      points += 3;
  }
  return points;
}

export function rankLeague<T extends Entry>(
  teams: T[],
  results: Result[],
  allConfirmed: boolean,
) {
  // A partial import (e.g. only the first leg) must not trigger final ranking.
  const pairs = new Set(
    results.map((m) => JSON.stringify([m.homeTeamId, m.awayTeamId])),
  );
  const final =
    allConfirmed &&
    teams.length > 1 &&
    teams.every((a) =>
      teams.every((b) => a === b || pairs.has(JSON.stringify([a.id, b.id]))),
    );
  const byPoints = groupByScore(teams, (t) => [t.points]);
  const groups = final
    ? byPoints.flatMap((group) => headToHead(group, results))
    : byPoints;
  let next = 1;
  return groups.flatMap((group) =>
    groupByScore(group, (team) => {
      const awayGoals = results.reduce(
        (n, m) => n + (m.awayTeamId === team.id ? m.awayScore : 0),
        0,
      );
      const values = [
        team.goalsFor - team.goalsAgainst,
        team.goalsFor,
        awayGoals,
      ];
      if (final)
        values.push(-results.reduce((n, m) => n + cardPoints(m, team.id), 0));
      return values;
    }).flatMap((tied) => {
      // Alphabetical display only. Never invent a draw or play-off result.
      const rank = next;
      next += tied.length;
      return tied
        .sort(
          (a, b) =>
            a.name.localeCompare(b.name, 'vi') || a.id.localeCompare(b.id),
        )
        .map((team) => ({
          rank,
          ...team,
          goalDifference: team.goalsFor - team.goalsAgainst,
        }));
    }),
  );
}
