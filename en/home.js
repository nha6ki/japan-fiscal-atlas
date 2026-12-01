const englishDomainCopy = [
  [
    "Taxes and refunds",
    "Corporate tax revenue",
    "Year-on-year change in ordinary corporate profit",
    [
      "Tax receipts in the Treasury’s transactions with the private sector",
      "Tax refunds and related payments in the same accounts",
      "Withholding income tax",
      "Self-assessed income tax",
      "Consumption tax",
      "Inheritance tax",
      "Customs duties",
      "Other taxes and stamp revenue"
    ]
  ],
  [
    "Non-tax revenue",
    "Japan Racing Association payments to the Treasury",
    "Growth in the preceding year’s betting turnover",
    [
      "Non-tax receipts in the Treasury’s transactions with the private sector"
    ]
  ],
  [
    "Pensions, insurance and family benefits",
    "Employees’ Pension Insurance contributions",
    "Annual growth in budgeted contributions",
    [
      "Pension receipts and payments",
      "Labour insurance receipts and payments",
      "Child and family support receipts and payments",
      "Earthquake reinsurance receipts and payments"
    ]
  ],
  [
    "Public spending and transfers to local government",
    "Local allocation tax grants",
    "Annual growth in the planned amount",
    [
      "Local allocation tax receipts and payments in the Treasury’s transactions with the private sector",
      "Social security payments in those transactions",
      "Social security spending in the budget accounts",
      "Public works spending",
      "Defence spending",
      "Compulsory education spending"
    ]
  ],
  [
    "Fiscal investment and lending",
    "Fiscal loans",
    "Annual growth in the planned amount",
    [
      "Fiscal investment and loan receipts and payments"
    ]
  ],
  [
    "Government debt and interest",
    "Interest payments on government bonds",
    "Change in the ten-year Japanese government bond yield",
    [
      "Government bond issuance and redemption",
      "Treasury discount bill issuance and redemption",
      "Borrowing and repayment",
      "Interest on government bonds"
    ]
  ],
  [
    "Foreign exchange operations",
    "Investment income of the Foreign Exchange Fund",
    "Change in the ten-year US Treasury yield",
    [
      "Yen receipts and payments from foreign exchange operations"
    ]
  ],
  [
    "Other funds and adjustments",
    "Patent and related fee revenue",
    "Number of patent applications",
    [
      "Other special-account receipts and payments",
      "Receipts and payments of deposits and funds held in custody"
    ]
  ]
];

function showHomeEN() {
  app.innerHTML = `<section class="home-summary">
    <div class="atlas-opening"><h1>Japan Fiscal Atlas</h1>
      <p>What can be known about Japan’s public finances when a budget passes, a monthly tax report arrives, or the government looks several years ahead?</p>
    </div>
    <nav class="atlas-entry-grid" aria-label="Explore the analyses">
      <a href="#monthly-tax"><strong>Monthly tax revenue</strong>
        <span>Follow the estimate for this fiscal year and see how much each month’s receipts changed it.</span></a>
      <a href="#tax-decisions"><strong>Tax revenue and budget risk</strong>
        <span>Test a shortfall in remaining receipts, inspect historical forecast ranges and see which budget warnings proved right.</span></a>
      <a href="#domains"><strong>Annual forecasts by subject</strong>
        <span>Compare official budgets and plans with statistical forecasts across eight fiscal indicators.</span></a>
      <a href="#outlook"><strong>Medium-term fiscal outlook</strong>
        <span>Explore FY2027–29 tax revenue and interest scenarios and the record of forecasts one to three years ahead.</span></a>
    </nav>
    <p class="home-note">Japan’s fiscal year runs from April to March. FY2026 begins in April 2026. Each study identifies its accounting scope, forecast date and official sources.</p>
  </section>`;
}

function showAnnualEN() {
  function cell(wins, n, type) {
    return `<span class="score-line ${type}"><span class="score-track" aria-hidden="true"><i style="width:${100*wins/n}%"></i></span><b>${wins} / ${n}</b></span>`;
  }
  const groups = forecastDomains.map((domain,i) => {
    const [heading, name, input, planned] = englishDomainCopy[i];
    const study = domain.studies[0];
    const base = study.baseline === "当初予算" ? "Initial budget" : "Initial plan";
    return `<tbody><tr class="domain-title"><th scope="rowgroup" colspan="4"><span>Subject ${domain.number}</span>${heading}</th></tr>
      <tr><th scope="row"><a href="${study.route}">${name}</a></th>
      <td data-label="Test years">${study.period.replace("〜","–")}<small>${base}</small></td>
      <td data-label="Historical deviation">${cell(study.meanWins,study.total,"mean")}</td>
      <td data-label="Regression">${cell(study.regressionWins,study.total,"regression")}<small>${input}</small></td></tr>
      <tr class="domain-plan"><td colspan="4"><div class="plan-content"><strong>Planned studies</strong>
      <span>${planned.join(" · ")}</span></div></td></tr></tbody>`;
  }).join("");
  app.innerHTML = `<section class="home-summary"><h1>Annual forecasts by subject</h1>
    <p>At the date the budget was enacted, could an analyst have improved on the initial budget or plan? Each study reconstructs an annual forecast with the information available at that point.</p>
    <table class="home-scores comparison"><caption>Each count is the number of test years when the method beat the initial budget or plan in absolute error, divided by the number of years tested. Select a study for amounts, methods and sources. Planned studies are potential annual forecast targets.</caption>
      <thead><tr><th scope="col">Subject and forecast</th><th scope="col">Test years and benchmark</th><th scope="col">Historical deviation</th><th scope="col">Regression and input</th></tr></thead>${groups}</table>
    <p class="home-note">A nominal GDP benchmark also beat the initial corporation tax budget in 6 of 12 years. The fiscal loan outturn is the estimate recorded at settlement on a funding-year basis.</p></section>`;
}

function showOutlookEN() {
  function scenarioTable(series, columns, caption) {
    const labels = ["Government draft held flat","Ministry of Finance, scenario 1","Ministry of Finance, scenario 2"];
    const groups = outlookMetrics.map((metric,i) => `<tbody><tr class="outlook-metric"><th scope="rowgroup" colspan="4">${i ? "Interest payments" : "Tax revenue"}</th></tr>
      ${metric[series].map((row,j)=>`<tr><th scope="row">${labels[j]}</th>${row.map(v=>`<td>${v.toFixed(series==="errors" ? 3:1)}</td>`).join("")}</tr>`).join("")}</tbody>`).join("");
    return `<div class="tax-table-wrap" tabindex="0" role="region" aria-label="${caption}"><table class="outlook-table"><caption>${caption}</caption>
      <thead><tr><th scope="col">Method</th>${columns.map(c=>`<th scope="col">${c}</th>`).join("")}</tr></thead>${groups}</table></div>`;
  }
  function methodTable(heads, rows, caption) {
    return `<div class="tax-table-wrap" tabindex="0" role="region" aria-label="${caption}"><table class="outlook-table"><caption>${caption}</caption><thead><tr>${heads.map(c=>`<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(([m,...vs])=>`<tr><th scope="row">${m}</th>${vs.map(v=>`<td>${v.toFixed(2)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  const names = ["Government draft held flat","Nominal GDP benchmark","GDP plus mean error adjustment","GDP plus ridge regression"];
  app.innerHTML = `<h1>Medium-term fiscal outlook</h1>
    <p>Compare one- to three-year projections of Japan’s general-account tax and stamp revenue and interest payments with the amounts later recorded in the final accounts.</p>
    <section class="panel"><h2>FY2027–29 projections</h2>
    <p>The Ministry of Finance released these scenarios in February 2026. Scenario 1 assumes 3.0% nominal growth and scenario 2 assumes 1.5%. Their interest-rate assumptions also differ. Holding the FY2026 government draft constant gives a benchmark.</p>
    ${scenarioTable("projections",["FY2027","FY2028","FY2029"],"Projected amounts, trillions of yen")}
    <p><a href="https://www.mof.go.jp/policy/budget/topics/outlook/sy2026a.htm">Ministry of Finance assumptions and projections (Japanese)</a></p></section>
    <section class="panel"><h2>How errors change with the forecast horizon</h2>
    <p>Six forecast rounds have comparable results: FY2016, FY2017 and FY2019–22. Each projection is compared with the eventual outturn. Mean absolute error is the average size of the miss in either direction.</p>
    ${scenarioTable("errors",["1 year ahead","2 years ahead","3 years ahead"],"Mean absolute error, trillions of yen")}
    <p>For revenue, holding the draft flat performed about as well as scenario 1 one year ahead. Scenario 1 had the smallest errors two and three years ahead. For interest payments, holding the draft flat had the smallest errors at all three horizons. Several forecast rounds share outturn years, which limits what these six comparisons can establish.</p>
    <p class="tax-links"><a href="https://www.mof.go.jp/policy/budget/topics/outlook/sy0201a.htm">FY2020 scenarios</a><a href="https://www.mof.go.jp/jgbs/publication/debt_management_report/2021/saimu2021-3-ho.pdf#page=4">FY2021 scenarios (PDF)</a><a href="https://www.mof.go.jp/policy/budget/topics/outlook/sy0401a.html">FY2022 scenarios</a></p></section>
    <section class="panel"><h2>Did machine learning help one-year tax forecasts?</h2>
    <p>Using FY2014–24 draft budgets as starting points gives 11 forecasts for FY2015–25. Applying an assumed 3% nominal growth rate to the current draft produced the smallest overall error among the four methods.</p>
    ${methodTable(["Method","FY2014–19 starts","FY2020–24 starts","All 11"],outlookPilotAll.map((r,i)=>[names[i],...r]),"Mean absolute error by starting period, trillions of yen")}
    <p>The mean adjustment adds the average historical outturn minus the GDP benchmark. Ridge regression uses the latest available annual revenue growth to estimate a correction. Ridge improved on the mean adjustment in two of 11 cases.</p>
    ${methodTable(["Method","Eight common starts"],outlookPilotCommon.map((n,i)=>[[...names,"Ministry of Finance, scenario 1","Ministry of Finance, scenario 2"][i],n]),"Mean absolute error where both official scenarios are available, trillions of yen")}
    <p>Official comparisons cover starts in FY2016, FY2017 and FY2019–24. For each forecast, training used final accounts through two fiscal years before the start. The input series begins with the FY2008 draft. Some historical figures were reconstructed from later compilations, and the model does not include revenue estimates for individual tax reforms.</p>
    <p><a href="../tax-ridge-pilot.csv" download>Download annual forecasts, outturns and draft-budget sources (CSV)</a></p></section>`;
}
