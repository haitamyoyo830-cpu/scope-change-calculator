// Scope Change Calculator rules: reading amounts and hours, line totals, and
// the revised project total. No page code, so Node can test it.
// Money is counted in whole cents; hours in hundredths of an hour.
const ScopeCore = (() => {
  "use strict";

  const CURRENCIES = ["USD", "EUR", "GBP", "MAD"];

  // Reads "1200", "1,200.50", "1 200,50", or "$1,200" with up to 2 decimals.
  // Returns hundredths (cents for money), or NaN.
  function parseHundredths(text) {
    let value = String(text ?? "").trim().replace(/[\s  ]/g, "").replace(/^[$€£]|(?:USD|EUR|GBP|MAD|DH|h|hrs?|hours?)$/gi, "");
    if (value === "") return NaN;
    if (value.includes(".") && value.includes(",")) {
      value = value.lastIndexOf(",") > value.lastIndexOf(".") ? value.replace(/\./g, "").replace(",", ".") : value.replace(/,/g, "");
    } else if (/^\d{1,3}(,\d{3})+$/.test(value)) {
      value = value.replace(/,/g, "");
    } else {
      value = value.replace(",", ".");
    }
    if (!/^\d+(\.\d{1,2})?$/.test(value)) return NaN;
    const [whole, fraction = ""] = value.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }

  const isBlank = (value) => String(value ?? "").trim() === "";
  const formatMoney = (cents, currency) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
  const formatHours = (hundredths) => (hundredths / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });

  // Works out every line and total. Rows left completely empty are skipped.
  // Returns { errors, hours, costs, totalHours, laborCents, costsCents, changeCents, originalCents, revisedCents, percent }
  // errors keys: "original", "hours:<id>:hours", "hours:<id>:rate", "costs:<id>:amount", "days"
  function calculate(doc) {
    const errors = {};
    const originalCents = isBlank(doc.originalTotal) ? 0 : parseHundredths(doc.originalTotal);
    if (Number.isNaN(originalCents)) errors.original = "Enter the original project total, for example 4500.";

    const hours = [];
    for (const row of doc.hours || []) {
      if (isBlank(row.description) && isBlank(row.hours) && isBlank(row.rate)) continue;
      const h = parseHundredths(row.hours);
      const rate = parseHundredths(row.rate);
      if (Number.isNaN(h) || h <= 0) errors[`hours:${row.id}:hours`] = "Enter the extra hours, for example 6 or 2.5.";
      if (Number.isNaN(rate)) errors[`hours:${row.id}:rate`] = "Enter the hourly rate.";
      const amountCents = Number.isNaN(h) || Number.isNaN(rate) ? 0 : Math.round((h * rate) / 100);
      hours.push({ ...row, hoursHundredths: Number.isNaN(h) ? 0 : h, rateCents: Number.isNaN(rate) ? 0 : rate, amountCents });
    }

    const costs = [];
    for (const row of doc.costs || []) {
      if (isBlank(row.description) && isBlank(row.amount)) continue;
      const amount = parseHundredths(row.amount);
      if (Number.isNaN(amount)) errors[`costs:${row.id}:amount`] = "Enter the cost, for example 120.";
      costs.push({ ...row, amountCents: Number.isNaN(amount) ? 0 : amount });
    }

    let extraDays = null;
    if (!isBlank(doc.extraDays)) {
      extraDays = Number(String(doc.extraDays).trim());
      if (!Number.isInteger(extraDays) || extraDays < 0 || extraDays > 3650) {
        errors.days = "Enter a whole number of days, or leave it empty.";
        extraDays = null;
      }
    }

    const totalHours = hours.reduce((s, r) => s + r.hoursHundredths, 0);
    const laborCents = hours.reduce((s, r) => s + r.amountCents, 0);
    const costsCents = costs.reduce((s, r) => s + r.amountCents, 0);
    const changeCents = laborCents + costsCents;
    const base = Number.isNaN(originalCents) ? 0 : originalCents;
    const revisedCents = base + changeCents;
    const percent = base > 0 ? Math.round((changeCents / base) * 1000) / 10 : null;
    return { errors, hours, costs, totalHours, laborCents, costsCents, changeCents, originalCents: base, revisedCents, percent, extraDays };
  }

  // ---------- Documents ----------

  const newId = () => Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-6);

  function blankDoc(today, previous) {
    return {
      project: previous ? previous.project : "",
      client: previous ? previous.client : "",
      reference: nextReference(previous ? previous.reference : ""),
      date: today,
      currency: previous ? previous.currency : "USD",
      originalTotal: previous ? previous.originalTotal : "",
      description: "",
      extraDays: "",
      hours: [{ id: newId(), description: "", hours: "", rate: previous && previous.hours[0] ? previous.hours[0].rate : "" }],
      costs: []
    };
  }

  // "CR-01" -> "CR-02"; anything else -> "CR-01"
  function nextReference(reference) {
    const match = String(reference || "").match(/^(.*?)(\d+)$/);
    if (!match) return "CR-01";
    return `${match[1]}${String(Number(match[2]) + 1).padStart(match[2].length, "0")}`;
  }

  const TEXT_FIELDS = ["project", "client", "reference", "date", "originalTotal", "description", "extraDays"];

  const serialize = (doc) => JSON.stringify({ version: 1, doc });

  function parseStored(text) {
    const data = JSON.parse(text);
    const d = data && data.version === 1 ? data.doc : null;
    if (!d || !Array.isArray(d.hours) || !Array.isArray(d.costs)) throw new Error("Unrecognized data");
    const doc = {};
    for (const key of TEXT_FIELDS) doc[key] = typeof d[key] === "string" ? d[key] : "";
    doc.currency = CURRENCIES.includes(d.currency) ? d.currency : "USD";
    doc.hours = d.hours.filter((r) => r && typeof r.id === "string").map((r) => ({ id: r.id, description: String(r.description || ""), hours: String(r.hours || ""), rate: String(r.rate || "") }));
    doc.costs = d.costs.filter((r) => r && typeof r.id === "string").map((r) => ({ id: r.id, description: String(r.description || ""), amount: String(r.amount || "") }));
    return doc;
  }

  return { CURRENCIES, parseHundredths, formatMoney, formatHours, calculate, blankDoc, nextReference, newId, serialize, parseStored };
})();

if (typeof module !== "undefined") module.exports = ScopeCore;
