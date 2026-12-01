(() => {
  let dataRequest;

function renderMonthlyTaxEnglish(host, data) {
  const {latest, history, scores} = data;
  const current = history[latest.year];
  const last = current.months.at(-1);
  const previous = current.months.at(-2);
  const taxes = {"所得税": "Income tax", "法人税": "Corporation tax", "消費税": "Consumption tax", "その他": "Other receipts"};
  const monthNames = ["April", "May", "June", "July", "August", "September", "October", "November", "December", "January", "February", "March", "Following April"];
  const month = step => monthNames[step - 1];
  const monthInText = step => step === 13 ? "the following April" : month(step);
  const money = (amount, signed = false) => {
    const magnitude = (Math.round(Math.abs(amount) / 10000) / 100).toFixed(2);
    return (amount < 0 ? "−" : signed && amount > 0 ? "+" : "") + magnitude;
  };
  const formatter = length => new Intl.DateTimeFormat("en-GB", {day: "numeric", month: length, year: "numeric", timeZone: "UTC"});
  const fullDate = formatter("long");
  const briefDate = formatter("short");
  const date = (iso, format = fullDate) => format.format(new Date(iso + "T00:00:00Z"));
  const options = (pairs, selected) => pairs.map(([id, label]) =>
    `<option value="${id}"${Number(id) === selected ? " selected" : ""}>${label}</option>`).join("");
  function table(caption, headers, rows) {
    return `<div class="tax-table-wrap" role="region" aria-label="${caption}" tabindex="0"><table class="tax-table">
      <caption>${caption}</caption><thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(([label, ...rest]) => `<tr><th scope="row">${label}</th>${rest.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div>`;
  }

  const sortedTaxes = Object.entries(latest.taxes).sort((a, b) => b[1].gap - a[1].gap);
  const largestGap = Math.max(1, ...sortedTaxes.map(([, item]) => Math.abs(item.gap)));
  const bars = sortedTaxes.map(([key, item]) => {
    const width = 48 * Math.abs(item.gap) / largestGap;
    return `<li><span>${taxes[key]}</span><span class="tax-bar" aria-hidden="true"><i
      class="${item.gap < 0 ? "negative" : "positive"}" style="width:${width}%"></i></span><strong>${money(item.gap, true)}</strong></li>`;
  }).join("");
  const periodsScored = Object.values(data.dateStatus).reduce((sum, count) => sum + count, 0);
  const counts = data.dateStatus;
  host.innerHTML = `<p class="tax-intro">How much tax and stamp revenue will Japan’s national government collect in its General Account this fiscal year? Each monthly release gives a new estimate of the gap against the original budget approved by the Diet.</p>
    <section class="tax-hero" aria-labelledby="tax-current">
      <div class="tax-latest"><p class="tax-date">Ministry of Finance report released ${date(latest.date)}</p>
        <h2 id="tax-current">FY${latest.year} revenue forecast</h2>
        <p class="tax-amount">${money(last.value)}<span>trillion yen</span></p>
        <dl class="tax-hero-stats"><div><dt>Gap against the original budget</dt><dd>${money(last.gap, true)}<small>trillion yen</small></dd></div>
          ${previous ? `<div><dt>Change since the previous forecast</dt><dd>${money(last.value - previous.value, true)}<small>trillion yen</small></dd></div>` : ""}</dl>
        <p class="tax-budget">The original budget projected ¥${money(current.budget)} trillion. The estimate uses receipts through the end of ${monthInText(latest.step)}.</p>
      </div>
      <div class="tax-breakdown"><h3>What accounts for the budget gap?</h3><p>Contribution by tax, in trillion yen</p>
        <ul>${bars}</ul><p class="tax-fine">Income tax includes amounts withheld at source and paid through tax returns. Other receipts are the total less the three named taxes. Individual figures are rounded.</p>
      </div>
    </section>
    <section class="panel tax-section"><h2>How early did the monthly figures improve the forecast?</h2>
      <p>We use the same ${data.years} fiscal years, FY${data.first}–${data.last}, for every month. For each year we compare the forecast with final revenue, then average the size of the errors, counting overestimates and underestimates equally. A lower line means smaller errors.</p>
      <p>Adding the previous year’s remaining receipts gave a mean absolute error of ¥${money(scores[1].total.seasonal)} trillion using May figures and ¥${money(scores[11].total.seasonal)} trillion using March figures. Keeping the original budget gave ¥${money(scores[0].total.initial)} trillion.</p>
      <figure class="tax-figure"><figcaption>Mean absolute error by month of receipts, trillion yen</figcaption>
        <div class="tax-keys"><span class="seasonal">Add last year’s remaining receipts</span><span class="initial">Keep the original budget</span><span class="published">Use the budget in the monthly report</span></div>
        <div class="tax-chart"></div>
      </figure>
      <details><summary>View the data behind the chart</summary>
        ${table("Mean absolute error, trillion yen", ["Month ending", "Prior-year remainder", "Original budget", "Budget in the report"],
          scores.map(({step, total}) => [month(step), money(total.seasonal), money(total.initial), money(total.published)]))}</details>
      <div class="tax-select"><label for="tax-period">Month to evaluate</label><select id="tax-period">${options(scores.map(s => [s.step, month(s.step)]), latest.step)}</select></div>
      <div id="tax-score" aria-live="polite"></div>
    </section>
    <section class="panel tax-section"><h2>How each fiscal year’s forecast changed</h2>
      <p>Follow the estimate as successive revenue reports appeared. Each month links to its source table. Completed years also link to the final accounts used to measure forecast errors.</p>
      <div class="tax-select"><label for="tax-year">Fiscal year</label><select id="tax-year">${options(Object.keys(history).reverse().map(y => [y, "FY" + y]), latest.year)}</select></div>
      <div id="tax-series" aria-live="polite"></div>
    </section>
    <section class="panel tax-section"><h2>How the estimate is calculated</h2>
      <p>Start with receipts collected so far this fiscal year. Add the amount collected after the same month in the previous fiscal year, using the prior-year figures printed in that month’s report. The opening April report omits the previous year’s full-year total, so the April estimate uses the enacted original budget.</p>
      <p class="tax-formula">Estimate using receipts through ${monthInText(latest.step)}, in million yen<br>
        ${latest.priorTotal === null ? `Original budget ${current.budget.toLocaleString("en-GB")}` :
          `Current year to date ${latest.observed.toLocaleString("en-GB")} + (previous full year ${latest.priorTotal.toLocaleString("en-GB")} − previous year to date ${latest.priorYtd.toLocaleString("en-GB")}) = ${last.value.toLocaleString("en-GB")}`}</p>
      <p>Changes in tax legislation or payment timing can shift receipts between months and alter the full-year forecast. Japan’s fiscal year runs from April to March, but some receipts in the following April and May are credited to the closing year. The following April is shown separately. The following May report contains the provisional annual outturn and is excluded from scoring. The budget printed in each report includes any revisions already reflected in that table.</p>
      <h3>Release dates and revisions</h3>
      <p>The forecasts are reconstructed from archived releases. Of ${periodsScored} observations scored, ${counts["財務省掲載履歴"]} have release dates verified against the ministry’s publication records. ${counts["未照合"] || 0} dates remain unverified. For the January report in FY2025, contemporary reporting gives 2 March 2026, which conflicts with the ministry’s release log. We use the contemporary date. First-edition status could not be verified for every file. For the October FY2010 General Account total we reversed the adjustment documented in the ministry’s correction notice to recover the initially reported amount.</p>
      <p class="tax-links"><a href="${latest.source}">Latest monthly report (Japanese PDF)</a><a href="${current.budgetSource}">Original budget (Japanese PDF)</a><a href="https://www.mof.go.jp/tax_policy/reference/account/data.htm">Final tax and stamp revenue accounts</a><a href="https://www.mof.go.jp/tax_policy/reference/taxes_and_stamp_revenues/index.htm">Monthly reporting definitions</a><a href="https://warp.ndl.go.jp/20110103/20110101000000/www.mof.go.jp/zeisyu/h2210_teisei.htm">FY2010 correction notice</a></p>
      <h3>Data and reproduction</h3>
      <p class="tax-download"><a href="../monthly-tax/observations-en.csv" download>Download the observations and source links (English CSV)</a>
        <a href="../monthly-tax/observations.csv" download>Original observations (Japanese CSV)</a><a href="../monthly-tax/analyze.py" download>Python reproduction script</a></p>
      <p class="tax-fine">CSV amounts are in million yen. Period 1 is the opening April and period 13 is the following April. The final revenue and signed error (forecast minus final revenue) columns are for scoring after year-end. To reproduce the summary, run the script next to the original Japanese CSV.</p>
      <p><a href="#tax-decisions">Explore budget signals and forecast ranges</a></p>
    </section>`;

  function showScore() {
    const selected = Number(host.querySelector("#tax-period").value);
    const {total, taxes: breakdown, rolling} = scores[selected - 1];
    const label = month(selected);
    const timing = `the end of ${monthInText(selected)}`;
    const direction = total.calls === 0 ? "The opening forecast equals the original budget, so it makes no call about the direction of the gap." :
      `Of ${total.upYears} years that finished above budget, the forecast correctly called ${total.up}. Of ${total.downYears} years that finished below budget, it correctly called ${total.down}.`;
    const better = Object.entries(breakdown).filter(([, r]) => r.seasonal < r.initial).map(([name]) => taxes[name].toLowerCase());
    const initial = Object.entries(breakdown).filter(([, r]) => r.initial < r.seasonal).map(([name]) => taxes[name].toLowerCase());
    const list = new Intl.ListFormat("en-GB", {style: "long", type: "conjunction"});
    const adjusted = latest.step === selected && latest.correction !== null ?
      ` Applying the same adjustment to FY${latest.year} gives ¥${money(last.value + latest.correction)} trillion.` : "";
    host.querySelector("#tax-score").innerHTML = `
      <div class="tax-measures">
        <div><span>Mean absolute error in ${monthInText(selected)}</span><b>${money(total.seasonal)}<small>trillion yen</small></b></div>
        <div><span>Years closer than the original budget</span><b>${total.wins}<small>of ${total.n}</small></b></div>
        <div><span>Average signed error (forecast minus final)</span><b>${money(total.bias, true)}<small>trillion yen</small></b></div>
      </div>
      <p>${direction} The largest absolute error occurred in FY${total.worstYear}. The estimate was ¥${money(Math.abs(total.worstError))} trillion ${total.worstError < 0 ? "below" : "above"} final receipts.</p>
      <p class="tax-fine">Restricting the comparison to the ${total.datedCount} years with a release date verified in ministry records gives a mean absolute error of ¥${money(total.datedSeasonal)} trillion for the prior-year remainder method and ¥${money(total.datedInitial)} trillion for the original budget.</p>
      <h3>Which estimate worked better for each tax?</h3>
      ${table(`${label} mean absolute error by tax, trillion yen`, ["Tax category", "Prior-year remainder", "Original budget"],
        Object.entries(breakdown).map(([name, values]) => [taxes[name], money(values.seasonal), money(values.initial)]))}
      ${better.length || initial.length ? `<p>${better.length ? `Adding the prior-year remainder gave a smaller average error for ${list.format(better)}. ` : ""}${initial.length ? `The original budget gave a smaller average error for ${list.format(initial)}.` : ""}</p>` : ""}
      <h3>Can past errors improve the estimate?</h3>
      <p>For each fiscal year, we took the errors from five earlier years at ${timing}. We calculated their median (final revenue minus forecast) and added it to the current forecast. Each test year uses only the fiscal years from six to two years earlier.</p>
      <p>Across the same ${rolling.n} completed years, FY${rolling.first}–${rolling.last}, mean absolute error was <strong>¥${money(rolling.seasonal)} trillion</strong> before the adjustment and <strong>¥${money(rolling.adjusted)} trillion</strong> after it. The adjustment improved ${rolling.wins} years.${adjusted}</p>`;
  }
  function showYear() {
    const year = Number(host.querySelector("#tax-year").value);
    const record = history[year];
    const actual = record.actual === null ? "Final revenue has yet to be published." :
      `<a href="${record.actualSource}">Final revenue</a> was ¥${money(record.actual)} trillion, a gap of ${money(record.actual - record.budget, true)} trillion yen against the original budget.`;
    const rows = record.months.map((m, i) => [
      `<a href="${m.source}">${month(m.step)}</a>`,
      m.date ? date(m.date, briefDate) + (m.dateStatus === "財務省掲載履歴" ? "" : " *") : "Unverified",
      money(m.value), money(m.gap, true), i ? money(m.value - record.months[i - 1].value, true) : "—"
    ]);
    host.querySelector("#tax-series").innerHTML = `<p>The <a href="${record.budgetSource}">FY${year} original budget</a> projected ¥${money(record.budget)} trillion. ${actual}</p>
      ${table(`FY${year} forecasts, trillion yen. Each month links to the original report.`, ["Month ending", "Release date", "Forecast", "Gap vs original budget", "Monthly revision"], rows)}
      ${record.months.some(m => m.date && m.dateStatus !== "財務省掲載履歴") ? '<p class="tax-fine">* Release date from contemporary reporting.</p>' : ""}`;
  }
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  host.querySelector(".tax-chart").append(canvas);
  function drawChart() {
    const box = canvas.getBoundingClientRect();
    const width = Math.round(box.width);
    const height = Math.round(box.height);
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const left = 32, right = width - 31, top = 15, bottom = height - 32;
    const ceiling = Math.max(1, Math.ceil(Math.max(...scores.flatMap(({total}) =>
      [total.initial, total.seasonal, total.published])) / 1000000));
    const x = i => left + i * (right - left) / (scores.length - 1);
    const y = value => bottom - (value / 1000000) * (bottom - top) / ceiling;
    ctx.font = "12px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.fillStyle = "#405364";
    for (let tick = 0; tick <= ceiling; tick++) {
      const py = y(tick * 1000000);
      ctx.beginPath();
      ctx.strokeStyle = "#d5dfe3";
      ctx.moveTo(left, py);
      ctx.lineTo(right, py);
      ctx.stroke();
      ctx.fillText(String(tick), left - 8, py);
    }
    ctx.textAlign = "center";
    const tickSteps = width < 580 ? [1, 4, 7, 10, 13] : scores.map(s => s.step);
    for (const step of tickSteps) {
      ctx.fillText(step === 13 ? "Next Apr" : month(step).slice(0, 3), x(step - 1), bottom + 18);
    }
    for (const [key, colour, dash] of [
      ["published", "#92561d", [2, 4]], ["initial", "#566578", [7, 5]], ["seasonal", "#176399", []]
    ]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = key === "seasonal" ? 3 : 2;
      ctx.setLineDash(dash);
      ctx.beginPath();
      scores.forEach(({total}, i) => {
        if (i === 0) ctx.moveTo(x(i), y(total[key]));
        else ctx.lineTo(x(i), y(total[key]));
      });
      ctx.stroke();
      if (key === "seasonal") {
        ctx.fillStyle = colour;
        scores.forEach(({total}, i) => {
          ctx.beginPath();
          ctx.arc(x(i), y(total[key]), 2.7, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
    }
  }
  const observer = new ResizeObserver(drawChart);
  observer.observe(canvas.parentElement);
  window.addEventListener("hashchange", () => observer.disconnect(), {once: true});
  host.querySelector("#tax-period").addEventListener("change", showScore);
  host.querySelector("#tax-year").addEventListener("change", showYear);
  showScore();
  showYear();
  drawChart();
}

function showMonthlyTaxEN() {
  app.innerHTML = `<h1>Monthly tax revenue and the year-end forecast</h1><div id="tax-content"><p role="status">Loading monthly tax receipts…</p></div>`;
  const host = app.querySelector("#tax-content");
  if (!dataRequest) {
    dataRequest = fetch("../monthly-tax/results.json").then(response => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).catch(error => {
      dataRequest = undefined;
      throw error;
    });
  }
  dataRequest.then(data => {
    if (host.isConnected) renderMonthlyTaxEnglish(host, data);
  }).catch(() => {
    if (!host.isConnected) return;
    host.innerHTML = `<p role="alert">The monthly estimates could not be loaded. <button type="button">Try again</button></p>`;
    host.querySelector("button").addEventListener("click", showMonthlyTaxEN);
  });
}

  window.showMonthlyTaxEN = showMonthlyTaxEN;
})();
