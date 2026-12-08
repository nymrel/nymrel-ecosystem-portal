const site = "https://draftadynasty.com";
const validClub = code => typeof code === "string" && /^[A-Z]{2,3}$/.test(code);
const validId = id => typeof id === "string" && /^\d{9}$/.test(id);
const validRefId = id => typeof id === "string" && /^nflverse-referee:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);

function addCount(map, value) {
  map.set(value, (map.get(value) ?? 0) + 1);
}

/** Join a dated regular-season bulletin to an independently supplied schedule. */
export function linkRefereeAssignments(schedule, bulletin, profiles = []) {
  if (schedule?.phase !== "regular" || !Number.isInteger(schedule.season) || schedule.season < 1000 || schedule.season > 9999
      || !Number.isInteger(schedule.week) || schedule.week < 1 || schedule.week > 18 || !Array.isArray(schedule.games)) {
    throw new TypeError("Expected a regular-season schedule with a season, week and games");
  }
  if (!Array.isArray(profiles)) throw new TypeError("profiles must be an array");
  const { season, week, games } = schedule;
  const query = new URLSearchParams({ season, seasontype: 2, week });
  const counts = new Map();
  const gameIds = new Map();
  for (const game of games) {
    addCount(gameIds, game?.id);
    addCount(counts, game?.away);
    addCount(counts, game?.home);
  }

  let report = [];
  if (bulletin?.phase === schedule.phase && bulletin.season === season && bulletin.week === week && Array.isArray(bulletin.assignments)) {
    report = bulletin.assignments;
  }
  const appearances = new Map();
  const referees = new Map();
  for (const row of report) {
    addCount(appearances, row?.away);
    addCount(appearances, row?.home);
    addCount(referees, row?.referee);
  }

  return games.map(game => {
    const { id, away, home } = game ?? {};
    const knownGame = validId(id) && gameIds.get(id) === 1 && validClub(away) && validClub(home)
      && counts.get(away) === 1 && counts.get(home) === 1;
    const gameHref = knownGame ? `${site}/football/games/${id}?${query}` : null;
    const assignment = knownGame && appearances.get(away) === 1 && appearances.get(home) === 1
      ? report.find(row => row?.away === away && row.home === home) : null;
    const name = assignment?.referee;
    if (typeof name !== "string" || !name.trim() || referees.get(name) !== 1) {
      return { away, home, gameHref, referee: null, profileHref: null };
    }
    const identities = profiles.filter(person => person?.name === name);
    const profileId = identities.length === 1 ? identities[0].id : null;
    const uniqueId = validRefId(profileId) && profiles.filter(person => person?.id === profileId).length === 1;
    return { away, home, gameHref, referee: name,
      profileHref: uniqueId ? `${site}/football/referees/${encodeURIComponent(profileId)}` : null };
  });
}
