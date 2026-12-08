import { linkRefereeAssignments } from "../src/index.js";

// Fictional teams, game ID, referee and identity illustrate the URL formats.
const round = { season: 2030, phase: "regular", week: 2 };
const schedule = { ...round, games: [{ id: "000000001", away: "AAA", home: "BBB" }] };
const bulletin = { ...round, assignments: [{ away: "AAA", home: "BBB", referee: "Example Official" }] };
const profiles = [{ name: "Example Official", id: "nflverse-referee:example-official" }];

console.log("Synthetic example. These fixture URLs are illustrative.");
console.log(JSON.stringify(linkRefereeAssignments(schedule, bulletin, profiles), null, 2));
