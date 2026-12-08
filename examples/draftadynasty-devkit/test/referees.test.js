import assert from "node:assert/strict";
import test from "node:test";
import { linkRefereeAssignments } from "../src/index.js";

const period = { season: 2030, phase: "regular", week: 2 };
const games = [{ id: "000000001", away: "AAA", home: "BBB" }];
const schedule = { ...period, games };
const assignment = { away: "AAA", home: "BBB", referee: "Example Official" };
const bulletin = { ...period, assignments: [assignment] };
const profile = { name: assignment.referee, id: "nflverse-referee:example-official" };

test("link to an existing referee identity and pin the exact regular-season game", () => {
  const [row] = linkRefereeAssignments(schedule, bulletin, [profile]);
  assert.equal(row.gameHref, "https://draftadynasty.com/football/games/000000001?season=2030&seasontype=2&week=2");
  assert.equal(row.profileHref, "https://draftadynasty.com/football/referees/nflverse-referee%3Aexample-official");
});

test("mixed periods, reversed teams, duplicate assignments and competing games never produce a guessed assignment", () => {
  for (const other of [null, { ...bulletin, season: 2029 }, { ...bulletin, week: 3 }, { ...bulletin, phase: "postseason" },
    { ...bulletin, assignments: [{ ...assignment, home: "AAA", away: "BBB" }] },
    { ...bulletin, assignments: [assignment, assignment] }]) {
    assert.equal(linkRefereeAssignments(schedule, other, [profile])[0].referee, null);
  }
  const another = { ...games[0], id: "000000002", away: "CCC" };
  for (const list of [[...games, another], [...games, games[0]]]) {
    assert.ok(linkRefereeAssignments({ ...schedule, games: list }, bulletin, [profile]).every(row => row.gameHref === null && row.referee === null));
  }
});

test("an unidentified referee may be displayed without a profile link", () => {
  for (const profiles of [[], [profile, profile], [{ ...profile, id: "../any" }]]) {
    const [row] = linkRefereeAssignments(schedule, bulletin, profiles);
    assert.equal(row.referee, assignment.referee);
    assert.equal(row.profileHref, null);
  }
});
