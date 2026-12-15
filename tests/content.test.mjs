import assert from "node:assert/strict";
import test from "node:test";
import { content, delhiLocations, missionStages } from "../src/content/site.ts";

test("the conference has a date, its venue is TBA, and the competition remains proposed", () => {
  assert.equal(content.event.date, "March 27th, 2027");
  assert.equal(content.event.dateISO, "2027-03-27");
  assert.equal(content.event.venue, "TBA");
  assert.match(content.event.programmeNote, /proposed programme, not a confirmed/);
  assert.match(content.schedule.find(item => item.title === "CTF registration").when, /not open/);
  assert.match(content.footer.attribution, /No intelligence-agency affiliation/);
  assert.match(content.footer.disclaimer, /Fictional scenario\. Isolated cyber-range/);
});

test("every mission has a readable objective and its three system labels", () => {
  assert.equal(missionStages.length, 9);
  for (const stage of missionStages) {
    assert.ok(stage.name.length > 0);
    assert.ok(stage.objective.length > 0);
    assert.ok(stage.description.length > 0);
    assert.equal(stage.systems.length, 3);
  }
});

test("the atlas contains actual Delhi locations and archived sponsors are absent", () => {
  assert.equal(delhiLocations.length, 6);
  assert.equal(new Set(delhiLocations.map(location => location.code)).size, 6);
  for (const location of delhiLocations) {
    assert.ok(location.latitude > 28.4 && location.latitude < 28.9);
    assert.ok(location.longitude > 76.9 && location.longitude < 77.5);
    assert.ok(location.description.length > 0);
    assert.ok(location.area.length > 0);
  }
  assert.equal("sponsor" in content, false);
});
