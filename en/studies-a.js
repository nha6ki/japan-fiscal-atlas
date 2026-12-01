// English annual studies use the same inputs and forecasts as the Japanese edition.
(function annualEnglishA() {
  const chartClasses = ['mean', 'regression', 'gdp'];
  const chartFills = ['var(--mean)', 'var(--regression)', 'var(--gdp)'];
  const number = (value, digits = 2) => value == null ? '—' : value.toLocaleString('en-US', {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });
  const signed = (value, digits = 2) => (value > 0 ? '+' : value < 0 ? '−' : '') + number(Math.abs(value), digits);
  const mean = values => values.reduce((sum, v) => sum + v, 0) / values.length;
  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
  }
  const link = (href, text) => `<a href="${href}">${text}</a>`;
  const table = (caption, headings, rows) => `<div class="fiscal-scroll" role="region" aria-label="${caption}">
    <table class="fiscal-table"><caption>${caption}</caption><thead><tr>
    ${headings.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(([head, ...cells]) => `<tr><th scope="row">${head}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;

  function errorPanel(records, methods, options) {
    const {unit, digits, benchmark, takeaway, medianGain} = options;
    const errors = records.map(r => r.forecasts.map(f => Math.abs(f - r.actual)));
    const gains = errors.map(row => row.map(v => row[0] - v));
    const rows = methods.map((name, i) => {
      const values = errors.map(row => row[i]);
      const reductions = gains.map(row => row[i]);
      const results = [name, number(median(values), digits), number(mean(values), digits),
        i ? `${reductions.filter(v => v > 0).length} / ${values.length}` : 'Benchmark'];
      if (medianGain) results.push(i ? signed(median(reductions), digits) : 'Benchmark');
      return results;
    });
    const step = 61, left = 68, width = left + step * records.length + 14, center = 122;
    const bound = Math.max(...gains.flatMap(arr => arr.slice(1).map(Math.abs)), 0.001);
    const power = 10 ** Math.floor(Math.log10(bound));
    const limit = Math.ceil(bound / power) * power;
    const axis = value => center - value / limit * 89;
    const ticks = [-limit, -limit / 2, 0, limit / 2, limit].map(v =>
      `<line x1="${left}" x2="${width - 8}" y1="${axis(v)}" y2="${axis(v)}" stroke="${v === 0 ? '#293e48' : '#d7dfe2'}"/>
      <text x="${left - 8}" y="${axis(v) + 5}" text-anchor="end">${v === 0 ? '0' : Number(v.toPrecision(3))}</text>`).join('');
    const bars = records.map((r, index) => {
      const x = left + step * (index + 0.5);
      const series = gains[index].slice(1);
      return series.map((gain, j) =>
        `<rect x="${x + (j - (series.length - 1) / 2) * 15 - 6.5}" y="${Math.min(center, axis(gain))}"
         width="13" height="${Math.abs(axis(gain) - center)}" fill="${chartFills[j]}">
         <title>FY${r.year}, ${methods[j + 1]}, ${signed(gain, digits)} ${unit}</title></rect>`).join('') +
        `<text x="${x}" y="238" text-anchor="middle">${r.year}</text>`;
    }).join('');
    const chartName = `Reduction in absolute error, ${unit}, FY${records[0].year}–${records[records.length - 1].year}`;
    const headers = ['Method', 'Median absolute error', 'Mean absolute error', 'Years closer to outturn'];
    if (medianGain) headers.push('Median reduction in absolute error');
    return `<section class="panel"><h2>How much did the forecasts improve?</h2>
      <p>${takeaway}</p>
      <p>Each bar shows how much a method reduced the absolute error of the ${benchmark}. A bar above zero marks a closer forecast. A bar below zero marks a larger miss. Amounts are in ${unit}.</p>
      <div class="legend">${methods.slice(1).map((name, i) => `<span class="chart-key ${chartClasses[i]}">${name}</span>`).join('')}</div>
      <div class="fiscal-scroll" role="region" aria-label="${chartName}">
        <svg viewBox="0 0 ${width} 253" role="img" aria-label="${chartName}. Values are in the table below."
         style="width:100%;min-width:${width}px;height:auto;display:block;font:14px system-ui;fill:#263f49"><text x="4" y="16">${unit}</text>${ticks}${bars}</svg>
      </div>
      <details><summary>Read the chart values by year</summary>
        ${table(`Reduction in absolute error (${unit})`, ['Fiscal year', ...methods.slice(1)], records.map((r, i) =>
          [`FY${r.year}`, ...gains[i].slice(1).map(g => signed(g, digits))]))}</details>
      <h3>Accuracy across the common evaluation period</h3>
      ${table(`FY${records[0].year}–${records[records.length - 1].year} (${unit})`, headers, rows)}
    </section>`;
  }

  function annualForecastTable(records, methods, unit, digits, withDates = false) {
    const headers = ['Fiscal year', ...(withDates ? ['Budget enactment'] : []), ...methods, 'Outturn'];
    return table(`Annual forecasts and outturns (${unit})`, headers, records.map(r => {
      const actual = (r.approximate ? '≈ ' : '') + number(r.actual, digits);
      return [`FY${r.year}`, ...(withDates ? [r.date] : []), ...r.forecasts.map(f => number(f, digits)), actual];
    }));
  }

  async function readStudy(route, file) {
    app.innerHTML = '<p role="status">Loading the study data…</p>';
    try {
      const response = await fetch('../' + file);
      if (!response.ok) throw new Error('Data request failed');
      const data = await response.json();
      return location.hash === route ? data : null;
    } catch {
      if (location.hash === route) app.innerHTML = '<h1>Study data could not be loaded</h1><p>Reload this page to try again.</p>';
      return null;
    }
  }

  function showCorporateEN() {
    const methods = ['Initial budget', 'Average budget deviation', 'Corporate profits regression', 'Nominal GDP growth'];
    const cols = ['budget', 'meanForecast', 'regression', 'gdpForecast'];
    const trillions = value => value == null ? null : value / 10000;
    const history = budgetDay.map(r => ({
      year: r.year, date: r.date, forecasts: cols.map(k => trillions(r[k])), actual: trillions(r.actual)
    }));
    const scored = history.filter(r => r.actual != null && r.forecasts.every(v => v != null));
    const latestYear = history[history.length - 1].year;
    app.innerHTML = `<small>Domain 1 · Tax revenue and refunds</small><h1>Corporate tax revenue</h1>
      <p>How accurately can Japan forecast General Account corporate tax revenue when the initial budget passes the Diet? This study compares the enacted budget with three alternatives and scores each against the annual outturn.</p>
      ${errorPanel(scored, methods, {unit: 'trillion yen', digits: 3, benchmark: 'initial budget', medianGain: true,
        takeaway: 'The profits regression produced a closer forecast than the initial budget in 8 of 12 years. The average-deviation adjustment improved 7 years and the GDP-based forecast improved 6.'})}
      <section class="panel"><div class="row"><h2>Explore a fiscal year</h2>
        <label>Fiscal year <select id="corporate-en-year">${history.map(r =>
          `<option value="${r.year}"${r.year === latestYear ? ' selected' : ''}>FY${r.year}</option>`).join('')}</select></label></div>
        <div id="corporate-en-inputs" aria-live="polite"></div></section>
      <section class="panel"><h2>How the four forecasts are calculated</h2>
        <h3>Initial budget</h3><p>The Ministry of Finance projects corporate tax liabilities using the economic outlook and recent tax assessments, then allows for the timing of collections and refunds. The benchmark uses the amount enacted by the Diet.</p>
        <details><summary>How the ministry estimated FY2026 receipts</summary><p>Assumptions about production, prices, exports, consumption and loss carryforwards implied roughly 5% growth in annual tax liabilities. The ministry accounted for interim payments, collection timing, additional assessments and arrears. From ¥22.182 trillion in expected receipts, it deducted ¥1.548 trillion in refunds and added ¥0.062 trillion from tax changes, giving ¥20.696 trillion. ${link('https://www.mof.go.jp/tax_policy/reference/budget_explanation/008aR8a.pdf', 'Ministry of Finance budget explanation, pp. 8–9 (Japanese)')}</p></details>
        <h3>Average budget deviation</h3><p>For each of ten earlier fiscal years, calculate (outturn ÷ initial budget) − 1. Multiply this year’s enacted budget by one plus the average of those signed deviations. A persistent excess of receipts over budget raises the forecast.</p>
        <h3>Corporate profits regression</h3><p>Fit the historical budget deviation to year-on-year growth in ordinary corporate profits, using the latest quarter available by each budget’s enactment. The series covers all industries except finance and insurance. The regression estimates an intercept and slope from ten years of data. Apply the resulting percentage deviation to the enacted budget.</p>
        <h3>Nominal GDP growth</h3><p>Multiply the previous year’s revised corporate tax budget by one plus the government’s forecast of nominal GDP growth. The assumed elasticity of tax receipts to nominal GDP is one. ${link('https://www.imf.org/en/publications/imf-how-to-notes/issues/2025/11/24/how-to-forecast-corporate-income-tax-revenues-571920', 'IMF guide to corporate income tax forecasting')}</p></section>
      <section class="panel"><h2>Annual forecasts and accounts</h2>
        <p>A dash marks an unavailable model input or an outturn that has yet to be published. The 12-year comparison includes only years with an outturn and all four forecasts.</p>
        ${annualForecastTable(history, methods, 'trillion yen', 2, true)}</section>
      <section class="panel"><h2>Evidence and limits</h2>
        <p>Budget enactment is the information cutoff for these historical reconstructions. The immediately preceding year’s accounts were still outstanding at that cutoff, so the two fitted methods use the ten years from 11 years before the target to two years before it. The ten-year window was chosen after comparing alternatives over the same evaluation period, which can make its observed performance look better.</p>
        <p>Historical outturns come from a later series rounded to ¥100 million. Some revised budgets were checked against later budget and settlement tables. The archive does not verify every vintage against its first public release. ${link('https://www.mof.go.jp/tax_policy/summary/condition/zeisyu.xls', 'Ministry of Finance tax series (Excel)')} · ${link('https://houchi-unyo.com/data/tax-revenue/', 'Historical tax outturn table, adapted under CC BY 4.0')} · <a href="../budget-day.js" download>Annual forecast inputs and sources (JavaScript)</a></p></section>`;
    const picker = document.getElementById('corporate-en-year');
    const panel = document.getElementById('corporate-en-inputs');
    function update() {
      const row = budgetDay.find(r => r.year === Number(picker.value));
      const year = row.year;
      const enactment = year === 2026 ? 'https://www.sangiin.go.jp/japanese/ugoki/r8/260407.html' :
        year === 2025 ? 'https://www.mof.go.jp/public_relations/conference/my20250331.html' :
          'https://national-diet.com/wp-content/uploads/2024/04/yosanzoho.pdf';
      const outcomes = row.actual == null ? 'The annual outturn is pending.' : `The annual outturn was ¥${number(trillions(row.actual))} trillion.`;
      let profit = 'The archive has no profit-growth input for this year.';
      if (row.profitPeriod && row.growthUrl) {
        const quarter = Math.ceil(Number(row.profitPeriod.slice(5, 7)) / 3);
        profit = `The Q${quarter} ${row.profitPeriod.slice(0, 4)} profit series showed ${signed(row.growth)}% year-on-year growth and was available by ${row.profitKnownBy}. ${link(row.growthUrl, 'Corporate enterprise statistics (Japanese)')}`;
      }
      const gdp = row.gdpForecast == null ? 'GDP inputs begin with the FY2014 forecast.' :
        `The ${link(row.revisedUrl, 'preceding year’s revised corporate tax budget')} was ¥${number(trillions(row.priorRevised), 3)} trillion. Applying ${link(row.outlookUrl, 'the government’s nominal GDP growth assumption')} of ${number(row.nominalGrowth, 1)}% gives ¥${number(trillions(row.gdpForecast))} trillion.`;
      const fitted = [];
      if (row.meanForecast != null) fitted.push(`The ten-year average budget deviation was ${signed(row.meanBias * 100)}%.`);
      if (row.regression != null) fitted.push(`The fitted deviation in percent was ${number(row.intercept * 100, 3)} ${row.slope < 0 ? '−' : '+'} ${number(Math.abs(row.slope) * 100, 3)} × profit growth in percent, giving ${signed((row.regression / row.budget - 1) * 100)}%.`);
      panel.innerHTML = `<p>Budget enacted ${link(enactment, row.date)}. ${outcomes}</p>
        <div class="stats corporate-stats">${cols.map((key, i) => `<div><small>${methods[i]}</small><strong>${number(trillions(row[key]))}<small> trillion yen</small></strong></div>`).join('')}</div>
        <p>The ${link(row.budgetUrl, 'enacted budget')} was ¥${number(trillions(row.budget), 3)} trillion. ${profit}</p>
        <p>The training window was FY${year - 11}–${year - 2}. Available observations numbered ${row.meanTraining} for the average adjustment and ${row.training} for the regression. Both require ten. ${fitted.join(' ')}</p><p>${gdp}</p>`;
    }
    picker.addEventListener('change', update);
    update();
  }

  function showJraEN() {
    const methods = ['Initial budget', 'Average budget deviation', 'Wagering receipts regression'];
    const records = jraResults.map(([year, date, budget, average, regression, actual]) => ({
      year, date, forecasts: [budget / 10, average / 10, regression / 10], actual: actual / 10, approximate: year === 2024
    }));
    const example = records.find(r => r.year === 2024);
    app.innerHTML = `<small>Domain 2 · Non-tax revenue</small><h1>Japan Racing Association payments to the Treasury</h1>
      <p>These forecasts cover payments from the Japan Racing Association (JRA) into the national General Account. Each uses the information available when the initial budget passed. The comparison covers FY2013–FY2024.</p>
      ${errorPanel(records, methods, {unit: 'billion yen', digits: 2, benchmark: 'initial budget',
        takeaway: 'The wagering receipts regression beat the enacted budget in 7 of 12 years. In FY2018 it increased the absolute error by roughly ¥33.6 billion.'})}
      <section class="panel"><h2>What each method would have predicted for FY2024</h2>
        <h3>Initial budget</h3><p>The government estimates two payments, one based on wagering receipts and another based on the association’s surplus. The initial budget enacted on 28 March 2024 put receipts at ¥${number(example.forecasts[0])} billion. ${link('https://www.maff.go.jp/j/budget/attach/pdf/230901-1.pdf', 'Agriculture ministry estimates at the budget-request stage (Japanese)')}</p>
        <h3>Average budget deviation</h3><p>The deviation is (actual general-account receipts ÷ initial budget) − 1. In FY2013–FY2022 receipts exceeded the budget by 7.73% on average. Applying that adjustment to the enacted amount gives ¥${number(example.forecasts[1])} billion.</p>
        <h3>Wagering receipts regression</h3><p>Domestic wagering receipts equal ticket sales less refunds. Fit a straight line between the prior calendar year’s growth in receipts and the percentage budget deviation over the same ten fiscal years. Domestic receipts grew 0.66% in calendar 2023. The fitted adjustment, 5.26 + 0.816 × 0.66, was about 5.80%, giving ¥${number(example.forecasts[2])} billion. Calculations use unrounded inputs.</p>
        <p>The FY2024 outturn was approximately ¥${number(example.actual, 1)} billion. The enacted budget came closest.</p></section>
      <section class="panel"><h2>Annual forecasts and accounts</h2>${annualForecastTable(records, methods, 'billion yen', 2, true)}
        <p>The FY2024 source reports receipts to the nearest ¥100 million. Its outturn and associated error reductions are approximate.</p></section>
      <section class="panel"><h2>What was known on budget day?</h2>
        <p>For a target fiscal year, the model trains on the ten annual accounts from 11 years before the target to two years before it. The FY2013 forecast, for example, used FY2002–FY2011 accounts and calendar 2012 wagering receipts compared with 2011. For all twelve forecasts, both the Diet submission dates for the training accounts and evidence of the wagering figures precede or fall on the forecast cutoff.</p>
        <p>The source dates give the latest date by which a wagering figure can be established. When only a publication month or year is available, the archive uses a conservative date. The exact first posting date of each PDF is unverified.</p>
        <p><a href="../jra-data/results.csv" download>Forecasts, outturns and error reductions (CSV)</a> · <a href="../jra-data/sales.csv" download>Wagering receipts and sources (CSV)</a> · <a href="../jra-data/fiscal.csv" download>Budget and account sources (CSV)</a> · <a href="../jra-data/submissions.csv" download>Submission dates (CSV)</a> · <a href="../jra-data/reproduce.py" download>Reproduction script (Python)</a></p>
        <p>The Japanese forecast CSV uses ¥100 million. The fiscal inputs CSV reports amounts in yen.</p></section>`;
  }

  async function showPensionEN() {
    const data = await readStudy('#pension', 'pension-data.json');
    if (!data) return;
    const methods = ['Initial budget', 'Average budget deviation', 'Budget growth regression'];
    const records = data.共通検証.map(r => ({year: r.年度, forecasts: r.予測兆円, actual: r.決算兆円}));
    const annualSources = data.年度別資料.map(r => [`FY${r.年度}`,
      link(r.予算出典 || 'https://www.mhlw.go.jp/wp/yosan/kaiji/nenkin11-1.html', number(r.当初予算百万円 / 1e6)),
      link(r.決算出典 || 'https://www.mhlw.go.jp/content/001360068.pdf', number(r.決算億円 / 10000))]);
    app.innerHTML = `<small>Domain 3 · Pensions, insurance and family support</small><h1>Employees’ Pension Insurance contributions</h1>
      <p>The target is premium revenue credited to the national government’s Employees’ Pension Insurance account. The forecasts use the enacted budget and are scored against premium receipts in the annual accounts.</p>
      ${errorPanel(records, methods, {unit: 'trillion yen', digits: 2, benchmark: 'initial budget',
        takeaway: 'Both adjustments improved on the budget in 9 of 13 fiscal years. Comparing the two directly, the budget growth regression came closer in seven years and the average adjustment came closer in six.'})}
      <section class="panel"><h2>Why use budget growth?</h2>
        <p>The initial budget gives an official forecast without an adjustment. The second method measures each past year’s budget deviation as (actual receipts ÷ initial budget) − 1, then multiplies this year’s budget by one plus the average of the last ten available deviations.</p>
        <p>The regression asks whether years with a larger increase in the enacted budget also have a different budget deviation. Its input is (this year’s initial budget ÷ last year’s initial budget) − 1. Fit a line with an intercept to ten observations, then multiply the current budget by one plus the fitted deviation.</p>
        <p>In FY2021 the enacted budget fell 2.97% year on year. The regression projected ¥31.28 trillion, while receipts reached ¥33.35 trillion.</p></section>
      <section class="panel"><h2>Annual forecasts and accounts</h2>${annualForecastTable(records, methods, 'trillion yen', 2)}
        <p>Error reductions use the unrounded forecasts and actual receipts.</p></section>
      <section class="panel"><h2>Training years and information cutoffs</h2>
        <p>Each forecast uses the ten most recent fiscal years whose accounts had been released by the enactment date. In the first evaluation year, FY2013, this meant FY2002–FY2011. The current-year input is available from two consecutive initial budgets.</p>
        ${table('Inputs available at the forecast date', ['Target year', 'Budget enactment', 'Training years', 'Change in budget'], data.共通検証.map(r =>
          [`FY${r.年度}`, r.成立日, `${r.学習年度[0]}–${r.学習年度[r.学習年度.length - 1]}`, signed(r.予算前年比 * 100) + '%']))}</section>
      <section class="panel"><h2>Sources and an alternative predictor</h2>
        <details><summary>Initial budgets and final accounts by year</summary>
          <p>FY2002–FY2006 figures are pension-account premium revenue in the Welfare Insurance Special Account. From FY2007 they are Employees’ Pension Insurance-account premium revenue in the Pension Special Account. The FY2002 growth rate uses the ${link(data.前年比較の起点.出典, 'FY2001 budget of ¥20.9482 trillion')}.</p>
          ${table('Original sources for receipts (trillion yen)', ['Fiscal year', 'Initial budget', 'Annual account'], annualSources)}</details>
        <details><summary>What do coverage and earnings add?</summary><p>A separate regression uses growth from the same month a year earlier in the product of the number of insured employees and their average standard monthly remuneration. Only FY2023–FY2025 have ten training years of inputs with publication established by the budget cutoff.</p>
        ${table('Supplementary test (trillion yen)', ['Fiscal year', 'Coverage and earnings regression', 'Outturn'], data.参考検証.共通検証.map(r => [`FY${r.年度}`, number(r.予測兆円[2]), number(r.決算兆円)]))}</details>
        <p><a href="../pension-data.json" download>Annual inputs, coefficients and results (JSON, Japanese field names)</a></p></section>`;
  }

  const allocationDocuments = {
    '総務省・地方交付税関係参考資料（表八）': 'Ministry of Internal Affairs and Communications, reference table 8',
    '特別会計決算参照書': 'Special accounts settlement reference',
    '国会提出日': 'Date of submission to the Diet',
    '福井県・市町財政要覧（全国総額）': 'Fukui Prefecture finance handbook, national totals',
    '2013年度決算': 'FY2013 accounts',
    '前年度からの繰越額': 'Amount carried forward',
    '不用額を確認した法律': 'Act documenting the unused balance',
    '川崎市・総務委員会資料': 'Kawasaki City General Affairs Committee papers',
    '福井県・全国総額': 'Fukui Prefecture, national totals',
    '発行月': 'Publication month',
    '川崎市・特別委員会資料': 'Kawasaki City special committee papers',
    '財務省・特別会計決算の説明': 'Ministry of Finance special accounts statement'
  };

  function availabilityDate(label) {
    if (label === '2009年（第171回国会）') return '2009 (171st Diet session)';
    const match = /^(\d{4})年(\d+)月(?:(\d+)日)?$/.exec(label);
    if (!match) return 'See source';
    return [match[1], match[2].padStart(2, '0'), ...(match[3] ? [match[3].padStart(2, '0')] : [])].join('-');
  }

  async function showAllocationEN() {
    const data = await readStudy('#allocation', 'local-allocation.json');
    if (!data) return;
    const methods = ['Initial plan', 'Average plan deviation', 'Plan growth regression'];
    const records = data.results.map(r => ({year: r.year, forecasts: r.forecasts.map(v => v / 10),
      actual: r.actual / 10, approximate: r.year === 2025}));
    const sourceRows = data.history.map(r => [`FY${r.year}`, link(r.planSource, number(r.plan / 10, 1)),
      r.actual == null ? '—' : (r.year === 2025 ? '≈ ' : '') + number(r.actual / 10, 1),
      r.actualSources.map((url, i) => link(url, r.actualSources.length === 1 ? 'National total' : i ? 'Special allocation' : 'Ordinary allocation')).join(' · ') || '—']);
    const evidence = data.history.filter(r => r.availability).map(r => {
      const first = data.results.find(p => p.train.includes(r.year));
      return [`FY${r.year}`, number(r.actual / 10, 1), availabilityDate(r.availability.documentDate), first.date,
        r.availability.sources.map(s => link(s.url, allocationDocuments[s.title] || 'Original source document')).join(' · ')];
    });
    app.innerHTML = `<small>Domain 4 · Public spending and transfers to local government</small><h1>Local allocation tax grants</h1>
      <p>The target is the nationwide sum of ordinary and special local allocation tax grants received by local governments. The forecast date is the enactment of the national initial budget. The benchmark is the initial Local Finance Plan’s total for ordinary fiscal operations. Earthquake reconstruction grants are accounted for separately.</p>
      ${errorPanel(records, methods, {unit: 'billion yen', digits: 1, benchmark: 'initial plan',
        takeaway: 'The plan growth regression had the lowest mean and median absolute error. In FY2020, plan and outturn matched at the source’s ¥100 million precision. In FY2025, grants exceeded the plan by about ¥1.31 trillion, and the regression reduced the miss by about ¥0.52 trillion.'})}
      <section class="panel"><h2>How the three methods work</h2>
        <h3>Initial Local Finance Plan</h3><p>The baseline is the amount available to local governments under the plan. The central government’s transfer from the General Account into the special account is a different stage of the flow.</p>
        <h3>Average plan deviation</h3><p>For each of the previous ten usable accounts, calculate (grants received ÷ initial plan) − 1. Multiply this year’s initial plan by one plus the average deviation. The adjustment reduced the mean absolute error but raised the median across this sample.</p>
        <h3>Plan growth regression</h3><p>Fit the previous ten deviations to the year-on-year percentage change in the initial plan. Multiply the current plan by one plus the fitted deviation. Supplementary figures and later recalculations enter the outturn checks only.</p></section>
      <section class="panel"><h2>Annual forecasts and grant receipts</h2>${annualForecastTable(records, methods, 'billion yen', 1)}
        <p>Inputs were put on a consistent ¥100 million basis before the forecasts and error reductions were calculated. The FY2025 outturn is an approximation from rounded figures for revised ordinary allocations to prefectures and municipalities, plus the annual special allocations.</p></section>
      <section class="panel"><h2>Training years and information cutoffs</h2>
        <p>FY2002–FY2025 provide 24 observations. A target year uses the ten fiscal years from 11 years before it to two years before it. FY2013 therefore uses FY2002–FY2011. The FY2001 plan supplies the denominator for the first growth rate.</p>
        ${table('Initial plans and their training windows', ['Target year', 'National budget enactment', 'Training years', 'Change in plan'],
          data.results.map(r => [`FY${r.year}`, r.date, `${r.train[0]}–${r.train[r.train.length - 1]}`, signed(r.growth * 100) + '%']))}</section>
      <section class="panel"><h2>Sources and historical availability</h2>
        <p>For the 19 outturns from FY2002 to FY2020, a dated source was identified before or on the forecast date of first use in training. Sources include Diet submissions, documents distributed to committees and dated publications. The dates establish availability by that time. The precise first public release can be earlier.</p>
        <details><summary>When could each of the 19 outturns be verified?</summary>
          ${table('Historical availability of grant outturns', ['Outturn year', 'National total (billion yen)', 'Document date', 'First use in training', 'Evidence'], evidence)}
          <h3>Recovering the FY2013 ordinary and special grants</h3>
          <p>Reconstruction spending equalled ¥670,413,604,000 carried forward less ¥163,339,731,000 unused, or ¥507,073,873,000. Subtracting this from total spending of ¥17,595,453,518,000 gives ¥17,088,379,645,000. Rounded to ¥100 million, the value used is ¥17,088.4 billion. All inputs were documented by 9 April 2015, the first training cutoff that needed this outturn.</p>
          <p>A Kawasaki City committee paper gives ¥17,072.1 billion for the national allocation decided for the same year. The ¥16.3 billion difference from the accounts remains unexplained. ${link('https://www.city.kawasaki.jp/980/cmsfiles/contents/0000057/57063/261006soumu2-1.pdf', 'Kawasaki committee paper (Japanese)')}</p></details>
        <details><summary>Annual plan and outturn sources</summary>${table('Document links and amounts (billion yen)', ['Fiscal year', 'Initial plan', 'Outturn', 'Outturn sources'], sourceRows)}
          <p>The FY2002–FY2020 outturn series was transcribed from the national table in Kumamoto Prefecture’s municipal finance overview (p. 41) and checked against the dated material above.</p></details>
        <p><a href="../local-allocation.json" download>Plans, outturns, sources, forecasts and coefficients (JSON)</a></p></section>`;
  }

  Object.assign(window, {showCorporateEN, showJraEN, showPensionEN, showAllocationEN});
})();
