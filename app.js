// Page behavior: the form, line rows, live totals, and the printed summary.
// The math lives in core.js.
(() => {
  "use strict";

  const STORAGE_KEY = "scope-change-calculator.v1";
  const S = ScopeCore;
  const $ = (id) => document.getElementById(id);

  let doc = null;
  let undo = null;
  let storageOk = true;

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const longDate = (iso) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };
  const money = (cents) => S.formatMoney(cents, doc.currency);

  // ---------- Storage ----------

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      doc = raw === null ? S.blankDoc(todayISO()) : S.parseStored(raw);
    } catch {
      storageOk = false;
      doc = S.blankDoc(todayISO());
      $("storage-alert").textContent = "Your saved change could not be read, or this browser blocks saving. Nothing was changed. Changes you make now won't be kept.";
      $("storage-alert").hidden = false;
    }
  }

  function save() {
    if (!storageOk) return;
    try { localStorage.setItem(STORAGE_KEY, S.serialize(doc)); } catch {
      $("storage-alert").textContent = "Not saved: this browser's storage is full or turned off.";
      $("storage-alert").hidden = false;
    }
  }

  function message(text, canUndo) {
    $("message").hidden = !text;
    $("message-text").textContent = text || "";
    $("undo-button").hidden = !canUndo;
  }

  // ---------- Rendering ----------

  function fillForm() {
    const form = $("doc-form");
    for (const name of ["project", "client", "originalTotal", "currency", "reference", "date", "extraDays", "description"]) form.elements[name].value = doc[name];
    renderRows();
    update();
  }

  function renderRows() {
    $("hours-rows").innerHTML = doc.hours.map((r, i) => `
      <div class="row row--hours" data-kind="hours" data-id="${esc(r.id)}">
        <div class="field"><label for="h-desc-${esc(r.id)}">Work ${i + 1}</label><input id="h-desc-${esc(r.id)}" data-field="description" value="${esc(r.description)}" maxlength="200" placeholder="What the extra time is for"></div>
        <div class="field"><label for="h-hours-${esc(r.id)}">Hours</label><input id="h-hours-${esc(r.id)}" data-field="hours" value="${esc(r.hours)}" inputmode="decimal" placeholder="0"></div>
        <div class="field"><label for="h-rate-${esc(r.id)}">Rate per hour</label><input id="h-rate-${esc(r.id)}" data-field="rate" value="${esc(r.rate)}" inputmode="decimal" placeholder="0.00"></div>
        <p class="row-amount" data-amount>–</p>
        <button type="button" class="icon-button" data-remove aria-label="Remove work ${i + 1}">×</button>
        <p class="error row-error" data-row-error></p>
      </div>`).join("");
    $("cost-rows").innerHTML = doc.costs.map((r, i) => `
      <div class="row row--costs" data-kind="costs" data-id="${esc(r.id)}">
        <div class="field"><label for="c-desc-${esc(r.id)}">Cost ${i + 1}</label><input id="c-desc-${esc(r.id)}" data-field="description" value="${esc(r.description)}" maxlength="200" placeholder="What it is"></div>
        <div class="field"><label for="c-amount-${esc(r.id)}">Amount</label><input id="c-amount-${esc(r.id)}" data-field="amount" value="${esc(r.amount)}" inputmode="decimal" placeholder="0.00"></div>
        <p class="row-amount" data-amount>–</p>
        <button type="button" class="icon-button" data-remove aria-label="Remove cost ${i + 1}">×</button>
        <p class="error row-error" data-row-error></p>
      </div>`).join("");
    $("costs-empty").hidden = doc.costs.length > 0;
  }

  // Recalculates and updates numbers without rebuilding the inputs, so typing keeps focus.
  function update() {
    const r = S.calculate(doc);
    for (const row of document.querySelectorAll(".row")) {
      const kind = row.dataset.kind;
      const id = row.dataset.id;
      const line = r[kind].find((x) => x.id === id);
      row.querySelector("[data-amount]").textContent = line ? money(line.amountCents) : "–";
      const msgs = [];
      for (const input of row.querySelectorAll("[data-field]")) {
        const err = r.errors[`${kind}:${id}:${input.dataset.field}`];
        input.setAttribute("aria-invalid", String(Boolean(err)));
        if (err) msgs.push(err);
      }
      row.querySelector("[data-row-error]").textContent = msgs.join(" ");
    }
    document.querySelector('[data-error="original"]').textContent = r.errors.original || "";
    document.querySelector('[data-error="days"]').textContent = r.errors.days || "";

    $("t-original").textContent = money(r.originalCents);
    $("t-labor").textContent = money(r.laborCents);
    $("t-hours-count").textContent = r.totalHours ? `(${S.formatHours(r.totalHours)} h)` : "";
    $("t-costs").textContent = money(r.costsCents);
    $("t-change").textContent = `+${money(r.changeCents)}`;
    $("t-revised").textContent = money(r.revisedCents);
    const notes = [];
    if (r.percent !== null && r.changeCents > 0) notes.push(`This change adds ${r.percent}% to the original total.`);
    if (r.extraDays) notes.push(`It adds ${r.extraDays} ${r.extraDays === 1 ? "day" : "days"} to the timeline.`);
    if (Object.keys(r.errors).length) notes.push("Check the highlighted fields: they aren’t counted yet.");
    $("t-note").textContent = notes.join(" ");
    return r;
  }

  // ---------- Events ----------

  $("doc-form").addEventListener("input", (event) => {
    const input = event.target;
    const row = input.closest(".row");
    if (row) {
      const list = doc[row.dataset.kind];
      doc = { ...doc, [row.dataset.kind]: list.map((x) => (x.id === row.dataset.id ? { ...x, [input.dataset.field]: input.value } : x)) };
    } else if (input.name) {
      doc = { ...doc, [input.name]: input.value };
    }
    save();
    update();
  });

  $("doc-form").addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove]");
    if (!remove) return;
    const row = remove.closest(".row");
    const before = doc;
    doc = { ...doc, [row.dataset.kind]: doc[row.dataset.kind].filter((x) => x.id !== row.dataset.id) };
    save();
    renderRows();
    update();
    message("Line removed.", true);
    undo = before;
  });

  $("add-hours").addEventListener("click", () => {
    const last = doc.hours[doc.hours.length - 1];
    const row = { id: S.newId(), description: "", hours: "", rate: last ? last.rate : "" };
    doc = { ...doc, hours: [...doc.hours, row] };
    save();
    renderRows();
    update();
    $(`h-desc-${row.id}`).focus();
  });

  $("add-cost").addEventListener("click", () => {
    const row = { id: S.newId(), description: "", amount: "" };
    doc = { ...doc, costs: [...doc.costs, row] };
    save();
    renderRows();
    update();
    $(`c-desc-${row.id}`).focus();
  });

  $("new-button").addEventListener("click", () => {
    undo = doc;
    doc = S.blankDoc(todayISO(), doc);
    save();
    fillForm();
    message(`Started ${doc.reference}. Project details and rate were kept. Click Undo to go back.`, true);
    $("f-description").focus();
  });

  $("demo-button").addEventListener("click", () => {
    undo = doc;
    doc = window.makeDemoChange(todayISO());
    save();
    fillForm();
    message("Loaded a fictional change request. Click Undo to go back to yours.", true);
  });

  $("undo-button").addEventListener("click", () => {
    if (!undo) return;
    doc = undo;
    undo = null;
    save();
    fillForm();
    message("Undone.", false);
  });

  // ---------- Printed summary ----------

  function buildPrintView() {
    const r = S.calculate(doc);
    const hoursRows = r.hours.map((h) => `<tr><td>${esc(h.description || "Extra work")}</td><td class="num">${S.formatHours(h.hoursHundredths)} h × ${money(h.rateCents)}</td><td class="num">${money(h.amountCents)}</td></tr>`).join("");
    const costRows = r.costs.map((c) => `<tr><td>${esc(c.description || "Fixed cost")}</td><td class="num">Fixed</td><td class="num">${money(c.amountCents)}</td></tr>`).join("");
    $("print-view").innerHTML = `
      <header class="print-head">
        <p class="print-kicker">Change request ${esc(doc.reference)}</p>
        <h1>${esc(doc.project || "Project change")}</h1>
        <dl>
          ${doc.client ? `<div><dt>Client</dt><dd>${esc(doc.client)}</dd></div>` : ""}
          ${longDate(doc.date) ? `<div><dt>Date</dt><dd>${esc(longDate(doc.date))}</dd></div>` : ""}
          ${r.extraDays ? `<div><dt>Timeline</dt><dd>+${r.extraDays} ${r.extraDays === 1 ? "day" : "days"}</dd></div>` : ""}
        </dl>
      </header>
      ${doc.description ? `<h2>What’s changing</h2><p class="print-desc">${esc(doc.description)}</p>` : ""}
      <h2>Extra work and costs</h2>
      <table>
        <thead><tr><th>Item</th><th class="num">Basis</th><th class="num">Amount</th></tr></thead>
        <tbody>${hoursRows}${costRows || ""}${!hoursRows && !costRows ? '<tr><td colspan="3">No items yet.</td></tr>' : ""}</tbody>
      </table>
      <table class="print-totals">
        <tr><td>Original project total</td><td class="num">${money(r.originalCents)}</td></tr>
        <tr><td>This change${r.totalHours ? ` (${S.formatHours(r.totalHours)} extra hours)` : ""}</td><td class="num">+${money(r.changeCents)}</td></tr>
        <tr class="grand"><td>Revised project total</td><td class="num">${money(r.revisedCents)}</td></tr>
      </table>
      <section class="approval">
        <h2>Approval</h2>
        <p>Signing below approves this change, the revised total${r.extraDays ? ", and the new timeline" : ""}.</p>
        <div class="sign"><span>Client name</span><span>Signature</span><span>Date</span></div>
      </section>`;
  }

  $("print-button").addEventListener("click", () => { buildPrintView(); window.print(); });
  window.addEventListener("beforeprint", buildPrintView);
  window.addEventListener("storage", (event) => { if (event.key === STORAGE_KEY) { load(); fillForm(); } });

  load();
  fillForm();
})();
