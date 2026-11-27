const test = require("node:test");
const assert = require("node:assert");
const S = require("../core.js");

test("reads money and hours in hundredths", () => {
  assert.strictEqual(S.parseHundredths("4,500"), 450000);
  assert.strictEqual(S.parseHundredths("2,5"), 250);
  assert.strictEqual(S.parseHundredths("6.5 h"), 650);
  assert.ok(Number.isNaN(S.parseHundredths("1.234")));
});

test("calculates the change and the revised total", () => {
  const r = S.calculate({
    originalTotal: "3017.74",
    hours: [{ id: "a", description: "Form", hours: "8", rate: "75" }, { id: "b", description: "Pages", hours: "5.5", rate: "75" }, { id: "c", description: "", hours: "", rate: "" }],
    costs: [{ id: "x", description: "Translation", amount: "180" }],
    extraDays: "6"
  });
  assert.deepStrictEqual(r.errors, {});
  assert.strictEqual(r.hours.length, 2);
  assert.strictEqual(r.totalHours, 1350);
  assert.strictEqual(r.laborCents, 101250);
  assert.strictEqual(r.costsCents, 18000);
  assert.strictEqual(r.changeCents, 119250);
  assert.strictEqual(r.revisedCents, 421024);
  assert.strictEqual(r.percent, 39.5);
  assert.strictEqual(r.extraDays, 6);
});

test("rounds each line to the cent", () => {
  const r = S.calculate({ originalTotal: "", hours: [{ id: "a", hours: "1.33", rate: "33.33" }], costs: [] });
  assert.strictEqual(r.hours[0].amountCents, 4433);
});

test("flags half-filled rows and bad numbers", () => {
  const r = S.calculate({ originalTotal: "abc", hours: [{ id: "a", description: "Extra", hours: "", rate: "50" }], costs: [{ id: "x", description: "Thing", amount: "1.2.3" }], extraDays: "1.5" });
  assert.deepStrictEqual(Object.keys(r.errors).sort(), ["costs:x:amount", "days", "hours:a:hours", "original"]);
});

test("numbers change requests", () => {
  assert.strictEqual(S.nextReference("CR-09"), "CR-10");
  assert.strictEqual(S.nextReference(""), "CR-01");
});

test("round-trips saved data", () => {
  const doc = S.blankDoc("2026-03-02");
  assert.deepStrictEqual(S.parseStored(S.serialize(doc)), doc);
  assert.throws(() => S.parseStored('{"version":1}'));
});
