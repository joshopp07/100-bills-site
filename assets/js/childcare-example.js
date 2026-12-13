(function () {
  window.siteReady(() => {
    const bill = window.SITE_DATA.bills?.childcare;
    const page = document.body.dataset.bill || new URLSearchParams(location.search).get("bill") ||
      (document.body.dataset.billPages === "1" && /\/bill-childcare\.html$/.test(location.pathname) ? "childcare" : "");
    if (page !== "childcare" || !bill || !document.getElementById("bill-reading")) return;
    const schedule = bill.sections.find(s => s.anchor === "schedule")?.body || "";
    const copay = bill.sections.find(s => s.anchor === "sec-1-3")?.body || "";
    if (!["the lesser of", "exceeds the copay floor, divided by 12", "aggregate of the cost-model rates",
      "ranked in descending order of seat share", "single multiple birth are one child",
      "The family copay does not apply to hours of care furnished under title II", "no minimum family copay"].every(t => copay.includes(t))) return;
    const rate = (ref, unit) => {
      const row = schedule.split("\n").find(line => line.startsWith(`| ${ref} |`));
      const value = row?.split("|")[3]?.trim();
      const match = value?.match(new RegExp(`^(\\d+(?:\\.\\d+)?) ${unit}$`));
      return match ? Number(match[1]) : NaN;
    };
    const base = rate("S-4", "percent");
    const second = rate("S-5", "percentage points");
    const additional = rate("S-6", "percentage points");
    const floor = rate("S-7", "percent");
    if (![base, second, additional, floor].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return;
    const excess = 12000;
    const money = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2});
    const percent = n => Number(n.toFixed(8)).toString();
    const maximum = n => money.format(excess * n / 100 / 12);
    const rows = [base, base + second, base + second + additional, base + second + 2 * additional];
    const labels = ["One child", "Two children", "Three children", "Four children"];
    const detail = document.createElement("details");
    detail.className = "law-cost-example";
    detail.id = "childcare-cost-example";
    detail.innerHTML = `<summary>Example: how the child care cost cap works</summary>
      <div class="law-cost-example-body">
        <p>Under the proposed bill, the income-based cap starts at ${percent(floor)}% of the published state median income for a family of the same size. A family at or below that threshold pays $0 for covered care.</p>
        <p>Suppose a family's income for the month, expressed as an annual amount, is $12,000 above that threshold. Assume the age-based phase-in is complete, the children attend participating providers full time throughout the month, none are from the same multiple birth, and none have free pre-K hours. The bill applies the percentages below to the $12,000 and divides by 12 to set the monthly family copay cap.</p>
        <ul>${rows.map((n, i) => `<li>${labels[i]}: ${percent(n)}% of the excess income, or <strong>${maximum(n)}</strong> per month.</li>`).join("")}</ul>
        <p>For each additional full-time child, add ${percent(additional)} percentage points of excess income to the cap. Part-time care reduces the share in proportion to hours. For example, one child at half the bill's full-time hours has a cap of ${maximum(base / 2)} per month in this family. Children from the same multiple birth count as one, using the largest share of full-time hours among them.</p>
        <p>The calculation excludes free pre-K hours. The actual copay is lower if the combined payment rates set by the bill for the enrolled non-pre-K care are lower than the income-based cap. Income increases take effect when the copay is recalculated annually; reported income reductions can lower it sooner.</p>
        <p>This is a hypothetical illustration of a model bill, not current law or an individual eligibility or payment estimate. No state median or current child care price is assumed.</p>
        <p>Model text: <a href="law.html?bill=childcare&amp;tab=text#sec-0-3">definitions (§ 0-3)</a>, <a href="law.html?bill=childcare&amp;tab=text#sec-1-3">family copay (§ 1-3)</a>, <a href="law.html?bill=childcare&amp;tab=text#sec-1-8">phase-in (§ 1-8)</a>, <a href="law.html?bill=childcare&amp;tab=text#sec-2-1">pre-K (§ 2-1)</a>, and <a href="law.html?bill=childcare&amp;tab=text#schedule">Schedule S-1 and S-4 to S-7</a>.</p>
        <form class="law-cost-calculator" aria-labelledby="childcare-calculator-heading">
          <h2 id="childcare-calculator-heading">Try a different hypothetical income</h2>
          <p>Enter an annual state median income for a family of the same size and a monthly family income. The calculator uses the median entered here; it does not look up state figures. The assumptions above still apply.</p>
          <label for="childcare-median">Annual state median income ($)</label>
          <input id="childcare-median" type="number" inputmode="decimal" min="0.01" step="any" required autocomplete="off">
          <label for="childcare-income">Family income for one month ($)</label>
          <input id="childcare-income" type="number" inputmode="decimal" min="0" step="any" required autocomplete="off">
          <button type="submit">Calculate monthly caps</button>
          <p id="childcare-calculation" role="status" aria-live="polite"></p>
        </form>
      </div>`;
    const form = detail.querySelector("form");
    const medianInput = form.querySelector("#childcare-median");
    const incomeInput = form.querySelector("#childcare-income");
    const result = form.querySelector("#childcare-calculation");
    form.addEventListener("input", () => { result.textContent = ""; });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const median = medianInput.valueAsNumber;
      const income = incomeInput.valueAsNumber;
      if (!Number.isFinite(median) || median <= 0 || !Number.isFinite(income) || income < 0) return;
      const monthlyFloor = median * floor / 100 / 12;
      const monthlyExcess = Math.max(0, income - monthlyFloor);
      const caps = rows.map((n, i) => `${labels[i]}: ${money.format(monthlyExcess * n / 100)}`);
      if (!Number.isFinite(monthlyFloor) || rows.some(n => !Number.isFinite(monthlyExcess * n / 100))) return;
      result.textContent = `Monthly income threshold: ${money.format(monthlyFloor)}. Income-based monthly caps for full-time care (rounded to cents): ${caps.join("; ")}. Actual copays may be lower.`;
    });
    document.getElementById("bill-reading").before(detail);
  });
})();
