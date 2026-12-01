const renderFiscalAccountEN = (function accountsRenderer() {
  const number = new Intl.NumberFormat("en-US", {maximumFractionDigits: 4});
  const money = new Intl.NumberFormat("en-US", {minimumFractionDigits: 1, maximumFractionDigits: 1});
  // Results use units of ¥100 million. The three special-account input histories use ¥1 million.
  const billions = n => n == null ? "—" : money.format(n / 10);
  const sourceBillions = n => n == null ? "—" : money.format(n / 1000);
  const rate = n => n == null ? "Unavailable" : number.format(n) + "%";
  const escape = text => String(text).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const link = (url, text) => url ? `<a href="${escape(url)}">${escape(text)}</a>` : escape(text);
  function table(caption, headings, rows) {
    return `<div class="fiscal-scroll" role="region" aria-label="${escape(caption)}" tabindex="0"><table class="fiscal-table">
      <caption>${caption}</caption><thead><tr>${headings.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(([year, ...values]) => `<tr><th scope="row">${year}</th>${values.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function sourceColumns(r) {
    return [r.year, link(r.dateSource, r.date), link(r.budgetUrl, sourceBillions(r.budget)),
      r.actual == null ? "—" : link(r.actualUrl, sourceBillions(r.actual)),
      r.available ? link(r.dateUrl, r.available) : "—"];
  }
  const baseHeaders = ["FY", "Budget enacted", "Initial budget", "Outturn", "Accounts submitted to Diet"];
  const domains = {
    filp: {
      group: "Fiscal investment and lending", title: "Fiscal loans",
      intro: "How much will Japan lend under the fiscal loan component of its Fiscal Investment and Loan Program (FILP)? The forecast covers all recipient institutions in the initial plan. The Ministry of Finance measures lending on a funds-year basis and publishes an estimate at the close of the accounts. Industrial investment and government guarantees are separate components of FILP.",
      base: "Initial plan", outcome: "Closing estimate", reg: "Plan-growth regression",
      baseline: "Use total fiscal lending in the initial FILP plan.",
      method: "Use the year-on-year percentage change in planned lending to estimate the proportional gap between the plan and lending at year-end. A large change in the size of the plan may affect how much can actually be lent.",
      training: "Both adjustments use the latest ten fiscal years with a published outcome and a comparable plan for the preceding year.",
      findings(d) {
        const r = d.results.find(x => x.year === 2021);
        return `The mean-gap adjustment produced the smallest median error. The regression had the lowest mean error and beat the plan in ${d.summary[2].wins} of ${d.results.filter(x => x.actual != null).length} years. FY2021 had a large influence on that average. The plan more than tripled, to ¥${billions(r.forecasts[0])} billion. The regression gave ¥${billions(r.forecasts[2])} billion against a closing estimate of ¥${billions(r.actual)} billion.`;
      },
      sourceNote: `FY2002 uses the following year's report, in which two tables agree on lending of ¥17,307.0 billion. The 2011 edition revised this to ¥17,264.2 billion. Subsequent years use the estimate reported at the close of the accounts. “Available by” records a date by which the figure can be documented. A month-only publication date is recorded at month-end. Archive dates provide further evidence for older reports. Early fiscal loan totals may include postal savings and postal life insurance funds. The FY2001 initial plan of ¥28,744.8 billion supplies the denominator for FY2002 plan growth.`,
      resources: [
        ["https://www.mof.go.jp/english/policy/filp/index.html", "Ministry of Finance guide to FILP"],
        ["https://www.mof.go.jp/pri/publication/policy_history/series/h1-12/1_1_3.pdf", "FY2001 initial plan"],
        ["https://www.mof.go.jp/pri/publication/zaikin_geppo/hyou06.htm", "Annual financial statistics index"]
      ],
      history(d) {
        const editions = {"翌年版実績": "Following year's report", "決算時見込": "Closing estimate", "未公表": "Pending"};
        return table("Fiscal loan plans, outcomes and sources (¥ billion)",
          ["FY", "Budget enacted", "Initial plan", "Outcome", "Edition used", "Available by"],
          d.history.map(r => [r.year, link(r.dateSource, r.date), link(r.planSource, billions(r.plan)),
            link(r.source, billions(r.actual)), editions[r.vintage] || "See source",
            r.available ? link(r.dateEvidence || r.source, r.available) : "—"]));
      }
    },
    debt: {
      group: "Government debt and interest", title: "Interest payments on government bonds",
      intro: "The forecast covers interest and related payments from Japan's Government Debt Consolidation Fund Special Account. The benchmark is the corresponding expenditure line in the final accounts, identified as interest and discount charges in earlier editions. Principal redemptions and interest recorded separately for reconstruction bonds fall under other lines.",
      base: "Initial budget", outcome: "Outturn", reg: "Yield-gap regression",
      baseline: "Use the initial appropriation for interest and related payments on government bonds in the special account.",
      method: "Take the average accepted yield at the most recent ten-year Japanese government bond auction held before budget enactment. Subtract the ten-year yield assumed in the initial budget. For example, a 1.0% auction yield and a 1.5% budget assumption give a gap of −0.5 percentage points. Regress the proportional budget error on this gap.",
      training: "Both adjustments use the latest ten eligible, published outcomes. The yield gap measures the distance between the budget assumption and borrowing conditions for new bonds. Outstanding fixed-rate bonds continue to pay coupons set when they were issued.",
      findings(d) {
        const n = d.results.filter(r => r.actual != null).length;
        return `The mean-gap adjustment improved on the initial budget in ${d.summary[1].wins} of ${n} years. The yield-gap regression did so in ${d.summary[2].wins} of ${n} and had the lowest mean and median absolute errors.`;
      },
      sourceNote: "Links document the initial budget, final accounts, availability of the outturn, budget interest-rate assumption and auction results. The FY2004 budget yield assumption could not be verified, so that year is omitted from the training sample for both adjustments. FY2014 is the first forecast with ten eligible training years. The last column reports the yield difference in percentage points.",
      resources: [["https://report.jbaudit.go.jp/org/h19/2007-h19-1255-0.htm", "Board of Audit discussion of interest on government bonds"]],
      history(d) {
        return table("Annual budget, outturn (¥ billion) and ten-year Japanese government bond yields",
          ["FY", "Budget enacted", "Initial budget", "Outturn", "Outturn available by", "Budget yield", "Auction yield", "Auction date", "Gap (pp)"],
          d.history.map(r => {
            const cols = sourceColumns(r);
            if (r.altActualUrl) cols[3] += " · " + link(r.altActualUrl, "Cross-check");
            let budgetRate = link(r.assumed.url, rate(r.assumed.rate));
            if (r.assumed.confirmation) budgetRate += " · " + link(r.assumed.confirmation, "Supporting record");
            return [...cols, budgetRate, link(r.market.releaseUrl || r.market.url, rate(r.market.rate)),
              r.market.date, r.assumed.rate == null ? "—" : number.format(r.market.rate - r.assumed.rate)];
          }));
      }
    },
    fx: {
      group: "Foreign exchange funds", title: "Investment income of the Foreign Exchange Fund",
      intro: "The forecast covers interest income earned on assets of Japan's Foreign Exchange Fund. It is compared with receipts recorded as investment income in the final accounts of the Foreign Exchange Fund Special Account. Both the forecast and the outturn are expressed in yen.",
      base: "Initial budget", outcome: "Outturn", reg: "US yield regression",
      baseline: "Use the initial budget estimate for investment income in the Foreign Exchange Fund Special Account.",
      method: "Use the mean US ten-year Treasury constant maturity yield for January through December of the preceding calendar year. Fit the proportional revenue gap to the yield measured in percent. This gives a budget-day indicator of the interest-rate environment for foreign-currency assets.",
      training: "Both adjustments use the ten latest fiscal years with final accounts available by budget enactment. The Treasury yield represents one maturity. Holdings, interest rates across the portfolio and exchange rates also affect income measured in yen.",
      findings(d) {
        return `Keeping the original budget estimate produced the smallest median and mean absolute errors. The US yield regression beat the original estimate in ${d.summary[2].wins} of ${d.results.filter(x => x.actual != null).length} fiscal years.`;
      },
      sourceNote: "The first forecast uses the FY2002–FY2011 accounts to estimate FY2013 revenue. An outturn enters training once the final accounts have been submitted to the Diet. Links beside the yields give the annual series and, where verified, the archived US data available before the Japanese budget passed.",
      resources: [["https://fred.stlouisfed.org/series/RIFLGFCY10NA", "US ten-year Treasury annual yield series"]],
      history(d) {
        return table("Annual budget, outturn (¥ billion) and US Treasury yields",
          [...baseHeaders, "US calendar year", "Mean US yield"],
          d.history.map(r => {
            let source = link(r.rateUrl, rate(r.rate));
            if (r.rateSource.vintageVerified) source += " · " + link(r.rateSource.vintageUrl, "Archived release");
            return [...sourceColumns(r), r.rateYear, source];
          }));
      }
    },
    patent: {
      group: "Other funds and adjustments", title: "Patent and related fee revenue",
      intro: "The forecast covers fees and related receipts collected by the Japan Patent Office under the patent fee revenue heading of the Patent Special Account. Receipts include both patent stamp revenue and other payments within that heading. The test uses amounts actually collected in the final accounts.",
      base: "Initial budget", outcome: "Outturn", reg: "Patent application regression",
      baseline: "Use the amount budgeted for patent and related fee revenue in the initial Patent Special Account budget.",
      method: "Use the number of patent applications filed with the Japan Patent Office two calendar years before the forecast year, regardless of the applicant's nationality. This lag allows final counts to be known before budget enactment. Regress the proportional revenue gap on applications in units of 100,000.",
      training: "Both adjustments use the latest ten fiscal years with final accounts available by the forecast date. Applications lead to examination requests and registrations. Renewal fees on existing patents, fee changes and receipts for designs and trademarks also affect total revenue.",
      findings(d) {
        const r = d.results.find(x => x.year === 2021);
        return `The application regression had the lowest median absolute error. The initial budget had the lowest mean absolute error. In FY2021, the absolute error was ¥${billions(r.errors[2])} billion for the regression and ¥${billions(r.errors[0])} billion for the initial budget.`;
      },
      sourceNote: "Advance deposits using patent revenue stamps ended in March 2023. Combining receipts paid by stamps, cash and other methods keeps the coverage comparable. The first forecast uses the FY2002–FY2011 accounts to estimate FY2013 receipts. An outturn enters training when the accounts are submitted to the Diet. Filing counts and evidence of their publication dates are linked separately. The National Diet Library catalogue helps date older reports. For month-only or year-only records, eligibility begins at the end of the reported month or year.",
      resources: [
        ["https://www.jpo.go.jp/system/process/tesuryo/yonou_oshirase.html", "Japan Patent Office notice on advance deposits"],
        ["https://www.jpo.go.jp/system/laws/sesaku/yosan/kaiji/tokukai_zyouhoukaizi.html", "Patent Special Account budgets and final accounts"]
      ],
      history(d) {
        return table("Annual budget, outturn (¥ billion) and patent applications",
          [...baseHeaders, "Filing year", "Patent applications", "Count published"],
          d.history.map(r => [...sourceColumns(r), r.calendarYear, link(r.countUrl, number.format(r.applications)),
            link(r.publicationUrl, r.publicationLabel.replace("年", ""))]));
      }
    }
  };
  const averageMethod = "Mean-gap adjustment";
  function chart(rows, methods) {
    const width = Math.max(720, rows.length * 66 + 110);
    const largest = Math.max(1, ...rows.flatMap(r => r.gains.map(Math.abs)));
    const increment = 10 ** Math.floor(Math.log10(largest));
    const limit = Math.ceil(largest / increment) * increment;
    const y = gain => 130 - 99 * gain / limit;
    const guides = [-limit, 0, limit].map(v => `<line x1="77" x2="${width - 10}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? "#263f49" : "#d7dfe2"}"/>
      <text x="70" y="${y(v) + 5}" text-anchor="end">${billions(v)}</text>`).join("");
    const bars = rows.map((r, i) => {
      const center = 78 + (i + 0.5) * (width - 90) / rows.length;
      const pair = r.gains.slice(1).map((gain, j) => `<rect x="${center + (j ? 1 : -14)}" y="${Math.min(130, y(gain))}" width="13" height="${Math.abs(y(gain) - 130)}" fill="var(--${j ? "regression" : "mean"})">
        <title>FY${r.year}, ${methods[j + 1]}, ${billions(gain)} billion yen</title></rect>`).join("");
      return `${pair}<text x="${center}" y="253" text-anchor="middle">${r.year}</text>`;
    }).join("");
    return `<p class="legend"><span class="chart-key mean">${methods[1]}</span>
      <span class="chart-key regression">${methods[2]}</span></p><div class="jra-scroll" tabindex="0" role="region" aria-label="Annual change in forecast error, in billions of yen"><div class="jra-plot">
      <svg viewBox="0 0 ${width} 266" role="img" aria-label="Annual reduction in absolute error, in billions of yen. Exact values appear in the annual comparison table.">${guides}${bars}</svg></div></div>`;
  }
  async function render(key) {
    const study = domains[key];
    app.innerHTML = `<h1>${study.title}</h1><p role="status">Loading the annual comparison…</p>`;
    let data;
    try {
      const response = await fetch(`../${key}.json`);
      if (!response.ok) throw new Error("Study data unavailable");
      data = await response.json();
    } catch {
      if (location.hash === "#" + key) {
        app.innerHTML = `<h1>${study.title}</h1><p role="alert">The study data could not be loaded. Reload the page to try again.</p>`;
      }
      return;
    }
    if (location.hash !== "#" + key) return;
    const scored = data.results.filter(row => row.errors.length);
    const pending = data.results.filter(row => !row.errors.length);
    const methods = [study.base, averageMethod, study.reg];
    function forecastTable(rows, withGains) {
      const titles = ["FY", ...methods, study.outcome];
      if (withGains) titles.push("Mean-gap gain", "Regression gain");
      return table(withGains ? "Forecasts, outturns and changes in absolute error (¥ billion)" : "Budget-enactment forecasts (¥ billion)",
        titles, rows.map(r => [r.year, ...r.forecasts.map(billions), billions(r.actual),
          ...(withGains ? r.gains.slice(1).map(billions) : [])]));
    }
    const baselineNoun = key === "filp" ? "plan" : "budget";
    const summary = table(`Absolute errors, FY${scored[0].year}–FY${scored.at(-1).year} (¥ billion)`,
      ["Method", "Median absolute error", "Mean absolute error", `Years closer than ${baselineNoun}`],
      data.summary.map((m, i) => [methods[i], billions(m.median), billions(m.mean), i ? `${m.wins} of ${scored.length}` : "Baseline"]));
    const training = table("Information available for each forecast", ["Target FY", "Budget enacted", "Fiscal years used in estimation"],
      data.results.map(r => [r.year, r.date, r.train.join(", ")]));
    let pendingSection = "";
    if (pending.length) {
      const latest = pending.at(-1);
      const input = data.history.find(r => r.year === latest.year);
      const feature = key === "fx" ? ` Its US interest-rate input covers January–December ${input.rateYear}.` :
        key === "patent" ? ` Its application count covers January–December ${input.calendarYear}.` : "";
      pendingSection = `<section class="panel"><h2>Forecasts awaiting an outturn</h2>
        <p>The FY${latest.year} estimates use the information available at budget enactment on ${latest.date}. The ten training years span FY${latest.train[0]}–FY${latest.train.at(-1)}.${feature}</p>${forecastTable(pending, false)}</section>`;
    }
    const sources = study.resources.map(([url, label]) => link(url, label)).join(" · ");
    app.innerHTML = `<small>${study.group}</small><h1>${study.title}</h1><p>${study.intro}</p>
      <section class="panel"><h2>Which method came closest?</h2>
        <p>${study.findings(data)}</p>${summary}
        <h3>Annual reduction in absolute error (¥ billion)</h3>
        <p>Each bar shows the original ${baselineNoun}’s absolute error minus the method’s absolute error. A positive value means the forecast came closer to the recorded outcome.</p>
        ${chart(scored, methods)}</section>${pendingSection}
      <section class="panel"><h2>How the forecasts were made</h2>
        <ol><li><strong>${study.base}.</strong> ${study.baseline}</li>
        <li><strong>${averageMethod}.</strong> For each training year, divide the outcome by its original ${baselineNoun} and subtract one. Multiply this year’s ${baselineNoun} by one plus the mean of those proportional gaps.</li>
        <li><strong>${study.reg}.</strong> ${study.method} Fit an intercept and slope by least squares, then multiply this year’s ${baselineNoun} by one plus its fitted proportional gap.</li></ol>
        <p>${study.training} Both methods are refitted at each forecast date.</p></section>
      <section class="panel"><h2>Annual forecasts and ${key === "filp" ? "closing estimates" : "outturns"}</h2>${forecastTable(scored, true)}
        <p><a href="../${key}-results.csv" download>Download annual results (CSV, Japanese headers)</a> · <a href="../${key}.json" download>Download inputs and source links (JSON)</a></p>
        <details><summary>Forecast dates and training years</summary>${training}</details></section>
      <section class="panel"><h2>Inputs and sources by fiscal year</h2><p>${study.sourceNote}</p>
        ${study.history(data)}<p>${sources}</p></section>`;
  }
  return render;
})();

function showFilpEN() { return renderFiscalAccountEN("filp"); }
function showDebtEN() { return renderFiscalAccountEN("debt"); }
function showFxEN() { return renderFiscalAccountEN("fx"); }
function showPatentEN() { return renderFiscalAccountEN("patent"); }
