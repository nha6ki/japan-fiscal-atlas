let taxDecisionRequest;

function renderTaxDecisions(host, [decision, models, monthly], en) {
  const t = (ja, english) => en ? english : ja;
  const unit = t("兆円", "trillion yen");
  const prefix = en ? "../" : "";
  const f = (n, digits = 2) => new Intl.NumberFormat(en ? "en-US" : "ja-JP", {minimumFractionDigits: digits, maximumFractionDigits: digits}).format(n);
  const amt = n => f(n / 1000000);
  const signed = n => (n < 0 ? "−" : n > 0 ? "+" : "") + amt(Math.abs(n));
  const mname = step => en ? ["April","May","June","July","August","September","October","November","December","January","February","March","Following April"][step-1] : step===13 ? "翌4月末" : ((step + 2) % 12 + 1)+"月末";
  const cats = {income:t("所得税","Income tax"),corporate:t("法人税","Corporation tax"),consumption:t("消費税","Consumption tax"),other:t("その他","Other receipts")};
  const methods = {initial:t("当初予算","Initial budget"),published:t("月報掲載予算","Budget in the monthly report"),seasonal:t("前年の残りを加算","Prior-year remainder"),blend:t("月報掲載予算と前年残額方式を半々","Equal blend of reported budget and remainder forecast"),selected:t("税目ごとに方式を選択","Method selected for each tax"),adjusted:t("前年残額方式に過去のずれの中央値を加算","Remainder plus median historical correction")};
  const classNames = [t("下振れ","Below"),t("範囲内","Within"),t("上振れ","Above")];
  const year = decision.latest.year;
  const latestStep = decision.latest.step;
  const iv = decision.latest.interval;
  const {budget,forecast,releaseDate} = decision.latest;
  const observed = monthly.latest.observed;
  const left = monthly.latest.priorTotal === null ? null : monthly.latest.priorTotal - monthly.latest.priorYtd;
  const need = budget - observed;
  function table(caption, columns, rows) {
    return `<div class="tax-table-wrap" tabindex="0" role="region" aria-label="${caption}"><table class="tax-table"><caption>${caption}</caption>
      <thead><tr>${columns.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(([h,...cells])=>`<tr><th scope="row">${h}</th>${cells.map(v=>`<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function labelSelect(id, title, choices, value) {
    return `<label for="${id}">${title}<select id="${id}">${choices.map(([v,label])=>`<option value="${v}"${v===value?" selected":""}>${label}</option>`).join("")}</select></label>`;
  }
  function rangeCard() {
    if (!iv) return "";
    const lo = Math.min(iv.low,budget,forecast), hi = Math.max(iv.high,budget,forecast);
    const pct = val => hi===lo ? 50 : 100*(val-lo)/(hi-lo);
    return `<div class="risk-range"><h2>${t("試算が外れる幅","How wide is the historical range?")}</h2>
      <p class="risk-dates">${t(`${year}年度・${mname(latestStep)}時点`,`FY${year} · ${mname(latestStep)} receipts`)}</p>
      <p class="risk-range-value">${amt(iv.low)}–${amt(iv.high)}<small>${unit}</small></p>
      <div class="risk-ruler" aria-hidden="true"><i style="left:${pct(iv.low)}%;width:${pct(iv.high)-pct(iv.low)}%"></i><b style="left:${pct(budget)}%"></b><em style="left:${pct(forecast)}%"></em></div>
      <div class="risk-range-key"><span>${t("当初予算","Initial budget")} ${amt(budget)}</span><span>${t("着地試算","Forecast")} ${amt(forecast)}</span></div>
      <p>${iv.low<=budget && budget<=iv.high ? t("この範囲には当初予算が入ります。予算を上回る場合も、下回る場合も、この幅に収まります。","The range contains the initial budget. Both an overshoot and a shortfall are consistent with this historical spread.") : t("今回の範囲はすべて当初予算の片側にあります。","The full range lies on one side of the initial budget.")}</p>
      <p class="tax-fine">${t(`${iv.firstCalibrationYear}〜${iv.lastCalibrationYear}年度の同じ月末の誤差から計算。過去8年度の検証結果は下に示します。`,`Based on the same month in FY${iv.firstCalibrationYear}–${iv.lastCalibrationYear}. Coverage is tested separately below on eight forecast rounds.`)}</p></div>`;
  }
  function scenario() {
    if (!(left > 0)) return `<p>${t("残りの税収を比べる試算は、前年通期額を掲載する月報から行えます。","The remaining-receipts scenario starts when a prior full-year figure is available.")}</p>`;
    const breakEven = 100*(need/left-1);
    const percent = (n,digits=1) => (n<0?"−":n>0?"+":"")+f(Math.abs(n),digits)+"%";
    return `<div class="risk-scenario"><h2>${t("あといくら入れば予算に届くか","What would it take to meet the budget?")}</h2>
      <p>${t(`累計の収納は${amt(observed)}兆円。残り${amt(need)}兆円で当初予算に届きます。前年の同じ時期以降の収納${amt(left)}兆円に対して${percent(breakEven,2)}が分岐点です。`,`Receipts to date total ¥${amt(observed)}tn. Reaching the initial budget takes another ¥${amt(need)}tn. That is ${percent(breakEven,2)} relative to the ¥${amt(left)}tn collected over the same remaining period last year.`)}</p>
      <label for="risk-scenario">${t("残りの税収を前年同期比で動かす","Change remaining receipts relative to last year")}</label>
      <div class="risk-slider"><input id="risk-scenario" type="range" min="-20" max="20" step=".5" value="0"><output id="risk-growth" for="risk-scenario">0.0%</output></div>
      <p class="risk-scenario-result" aria-live="polite" id="risk-scenario-value"></p>
      <p class="tax-fine">${t("すでに入った額は固定し、今後の収納にだけ増減率を掛けます。0%が前年の残りをそのまま加える試算です。","The change applies only to future receipts. At 0%, the forecast adds the previous year’s remaining collections unchanged.")}</p></div>`;
  }
  const periodOptions = decision.periods.map(p=>[p.step,mname(p.step)]);
  const topics = [["",t("検証項目を選ぶ","Choose a test")],["signals",t("予算差の判定","Budget signals")],["coverage",t("予測範囲の検証","Range coverage")],["methods",t("方式の比較","Forecast methods")],["revised",t("補正後の予算","Revised budgets")],["revision",t("改定と誤差の内訳","Revisions and offsetting errors")],["sensitivity",t("1年度を除いた比較","One-year sensitivity")]];
  const bandOptions = [1,2,3].map(x=>[x,en?`±¥${x} trillion`:`±${x}兆円`]);
  host.innerHTML = `<p class="tax-intro">${t("年度の税収が当初予算から動くとしたら、その差をいつ、どこまで読み取れるか。必要な収納額、見通しの幅、判断を外した年度から確かめます。","How soon can monthly receipts reveal a material miss against Japan’s initial general-account tax budget? Explore the collections still needed, the range of plausible outcomes and the forecasts that missed.")}</p>
    <p class="risk-dates">${t("参照した月報の公表日","Source report released")} <time datetime="${releaseDate}">${releaseDate}</time> · <a href="${models.latest.source}">${t("財務省の原表（PDF）","Ministry of Finance report (PDF, Japanese)")}</a></p>
    <section class="risk-current">${rangeCard()}${scenario()}</section>
    <section class="panel risk-history"><h2>${t("過去の決算で判断を検証する","Test the signals against final accounts")}</h2>
    <p>${t(`対象月末を変えると以下の検証が切り替わります。${decision.firstYear}〜${decision.lastYear}年度の一般会計の租税及び印紙収入を使い、各月の試算と後から公表された決算を照合しました。`,`The month selector updates the historical tests below. Each estimate uses the tax and stamp receipts available in that month’s report. Final accounts for FY${decision.firstYear}–${decision.lastYear} supply the outcomes.`)}</p>
    <div class="risk-controls">${labelSelect("risk-step",t("検証する対象月末","Report month-end"),periodOptions,latestStep)}
      ${labelSelect("risk-threshold",t("上振れ・下振れとみなす予算差","Material gap from the initial budget"),bandOptions,1)}${labelSelect("risk-topic",t("検証項目へ移動","Jump to a test"),topics,"")}</div><div id="risk-evidence"></div></section>
    <section class="panel risk-sources"><h2>${t("再計算用のデータと出典","Data, sources and reproduction")}</h2>
      <p>${t("予測にはその月報に載った前年値を使い、採点には確定決算を使いました。整理期間の翌4月は別の時点です。採点221期のうち16期は公表日未照合、1期は財務省履歴と同時期報道の日付が異なります。保存版と初版が全期で同一かは未確認です。","The forecast uses the prior-year figures printed in that month’s report. Final accounts are used for scoring. The following April is a separate settlement period. Of 221 historical reports, 16 lack a verified release date and one has conflicting dates. The surviving copies have not all been verified as first editions.")}</p>
      <p class="tax-links"><a href="#monthly-tax">${t("毎月の着地試算と原表","Monthly forecasts and original releases")}</a><a href="https://www.mof.go.jp/tax_policy/reference/taxes_and_stamp_revenues/data.htm">${t("月報一覧","Monthly reports (Japanese)")}</a><a href="https://www.mof.go.jp/tax_policy/reference/account/data.htm">${t("確定決算一覧","Final accounts (Japanese)")}</a></p>
      <p class="tax-download"><a download href="${prefix}monthly-tax/decision-cases.csv">${t("年度別の判定・予測範囲・決算（CSV）","Year-by-year signals, bands and outturns (CSV)")}</a><a download href="${prefix}monthly-tax/${en?"observations-en":"observations"}.csv">${t("税目別の月次原数値（CSV）","Source-linked observations (English CSV)")}</a></p>
      <details><summary>${t("計算に使ったコードと集計値","Calculation code and aggregate data")}</summary><p>${t("コードと observations.csv を同じフォルダに保存し、各スクリプトを Python 3 で実行します。金額単位は百万円です。","Save the original observations.csv and the scripts in one folder and run each script with Python 3. Money fields are in millions of yen.")}</p><p class="tax-links">
      ${["observations.csv","decision_analysis.py","decision.json","model_analysis.py","model.json"].map(n=>`<a download href="${prefix}monthly-tax/${n}">${n}</a>`).join("")}</p></details>
    </section>`;
  const slider = host.querySelector("#risk-scenario");
  if (slider) {
    function updateScenario() {
      const rate = Number(slider.value);
      const scenarioTotal = observed + left*(1+rate/100);
      const rateLabel = (rate>0?"+":"")+f(rate,1)+"%";
      host.querySelector("#risk-growth").textContent = rateLabel;
      slider.setAttribute("aria-valuetext",rateLabel);
      host.querySelector("#risk-scenario-value").textContent = t(`年度の着地 ${amt(scenarioTotal)}兆円 ／ 当初予算差 ${signed(scenarioTotal-budget)}兆円`,`Full-year receipts ¥${amt(scenarioTotal)}tn · gap from budget ${signed(scenarioTotal-budget)} trillion yen`);
    }
    slider.addEventListener("input",updateScenario);
    updateScenario();
  }
  function showEvidence() {
    const step = Number(host.querySelector("#risk-step").value);
    const threshold = Number(host.querySelector("#risk-threshold").value);
    const period = decision.periods.find(p=>p.step===step);
    const model = models.months.find(p=>p.step===step);
    const a = threshold===1 ? period.alerts : period.sensitivity.find(row=>row.threshold===threshold*1000000);
    const {interval,offset,revised} = period;
    const rev = model.revision;
    const title = mname(step);
    const cell = (x,n) => `${x} / ${n}`;
    const withinCount = a.matrix[1].reduce((sum,v)=>sum+v,0);
    const sensitivity = model.sensitivity;
    const modelNames = Object.keys(methods);
    const noWithin = withinCount===0 ? t("この基準の範囲内で終わった年度は0件で、範囲内の判定精度は測れません。","No year finished inside this band, so its within-band accuracy cannot be assessed.") : t(`範囲内で終わった${withinCount}年度のうち、試算も範囲内だったのは${a.matrix[1][1]}年度です。`,`${a.matrix[1][1]} of the ${withinCount} years that finished within the band were called within it.`);
    const bestMethod = modelNames.reduce((best,key)=>model.mae[key]<model.mae[best]?key:best);
    const taxChoice = models.latest.byTax.map(item=>[cats[item.key],methods[item.choice],amt(item.selected)]);
    const signs = t("試算−決算","forecast minus outturn");
    const robustness = sensitivity.total;
    const vat = sensitivity.consumption;
    const headline = t(`${title}の判定と採点`,`${title} signals and scores`);
    const out = host.querySelector("#risk-evidence");
    out.innerHTML = `<h3 class="risk-subhead">${headline}</h3>
      <h4 id="risk-signals" tabindex="-1">${t("重要な予算差を事前に捉えたか","Did the forecast flag material budget misses?")}</h4>
      <p>${t(`当初予算から上下${threshold}兆円を超えた場合を上振れ・下振れ、境界を含む残りを範囲内とします。3分類の正答は${cell(a.exact,period.n)}年度。全年度で上振れと答え続けた場合は${cell(a.alwaysAbove,period.n)}年度です。`,`A miss must exceed ¥${threshold}tn above or below the initial budget. The two boundaries count as within. The three-way forecast was correct in ${cell(a.exact,period.n)} years. Always predicting an overshoot would have been correct in ${cell(a.alwaysAbove,period.n)}.`)}</p>
      ${table(t("上振れ・下振れの検出（年度数）","Alerts and outcomes (fiscal years)"),[t("方向","Signal"),t("発報","Alerts"),t("的中","Hits"),t("誤報","False alarms"),t("見落とし","Missed events")],[[classNames[2],a.above.calls,a.above.hits,a.above.falseAlarms,a.above.misses],[classNames[0],a.below.calls,a.below.hits,a.below.falseAlarms,a.below.misses]])}
      <p class="tax-fine">${noWithin}</p>
      <details><summary>${t("予測と決算の組み合わせをすべて見る","Show the full classification table")}</summary>${table(t("縦は決算、横は事前の判定（年度数）","Rows are outcomes, columns are forecasts (years)"),[t("決算＼予測","Actual / forecast"),...classNames],a.matrix.map((v,i)=>[classNames[i],...v]))}</details>
      <h4 id="risk-coverage" tabindex="-1">${t("見通しの幅に決算が収まった回数","How often did the range cover the outturn?")}</h4>
      <p>${t(`各年度で2〜9年度前の8件だけから、同じ月の誤差の絶対額を並べます。目標80%の順位を切り上げると8番目（最大値）になり、その額を試算の上下に置きます。${interval.firstYear}〜${interval.lastYear}年度の共通${interval.n}件で比較しました。`,`For each forecast, we rank eight absolute errors from the same month, ending two fiscal years earlier. The finite-sample rank for the 80% target is eight, so the range extends the largest of those errors on either side. Both methods are tested on the same ${interval.n} years, FY${interval.firstYear}–${interval.lastYear}.`)}</p>
      ${table(t("過去の決算が入った回数と範囲の全幅","Historical coverage and full width"),[t("中心に据えた予測","Forecast at the centre"),t("範囲内／検証数","Covered / tested"),t("平均の全幅（兆円）","Mean full width (¥tn)")],[[methods.seasonal,cell(interval.hits,interval.n),amt(interval.meanWidth)],[methods.initial,cell(interval.budgetHits,interval.n),amt(interval.budgetMeanWidth)]])}
      <p class="tax-fine">${t("過去8回の頻度です。年度間で学習に使う期間が重なり、税制や経済環境も変わるため、今年の確率を表しません。","These are eight historical outcomes. The training windows overlap and economic conditions and tax rules change, so the observed frequency does not estimate this year’s probability.")}</p>
      <h4 id="risk-methods" tabindex="-1">${t("税目ごとに方式を選ぶと精度は上がるか","Does choosing a separate method for each tax help?")}</h4>
      <p>${t(`各年度の2〜6年度前の同月5件で、所得税・法人税・消費税・その他のそれぞれに最も誤差が小さい方式を選び、4項目を足しました。候補は月報掲載予算、前年残額方式、その2方式の単純平均。選択が同点ならこの順です。比較対象は${model.firstYear}〜${model.lastYear}年度の同じ${model.n}件です。`,`For each of four tax groups, we choose the method with the smallest mean absolute error in the same month five times, using fiscal years two through six years back. Candidates are the reported budget, the prior-year remainder forecast and their equal blend, in that tie-break order. We add the four forecasts and compare on the same ${model.n} years, FY${model.firstYear}–${model.lastYear}.`)}</p>
      ${table(t("同じ年度での方式比較","Methods compared on identical forecast years"),[t("方式","Method"),t("平均絶対誤差（兆円）","Mean absolute error (¥tn)"),t("当初予算比（%）","Mean % of initial budget")],modelNames.map(k=>[methods[k],amt(model.mae[k]),f(model.meanAbsolutePercentOfInitial[k],2)]))}
      <p class="tax-fine">${t("当初予算比は、各年度の絶対誤差をその年度の当初予算で割ってから平均した値です。","For the percentage column, each year’s absolute error is divided by its own initial budget before averaging.")}</p>
      <p>${t(`この月の最小誤差は${methods[bestMethod]}の${amt(model.mae[bestMethod])}兆円です。税目別選択が一律の前年残額方式より近かったのは${model.n}年度中${model.selectedVsSeasonal.wins}年度、遠かったのは${model.selectedVsSeasonal.losses}年度でした。中央値補正は、同じ過去5年度の「決算−試算」の中央値を総額に加えます。`,`The lowest error for this month is ${amt(model.mae[bestMethod])} trillion yen (${methods[bestMethod]}). Tax-specific selection beat the uniform remainder forecast in ${model.selectedVsSeasonal.wins} of ${model.n} years and was worse in ${model.selectedVsSeasonal.losses}. The median correction adds the median outturn-minus-forecast error from the same five earlier fiscal years.`)}</p>
      ${step===latestStep?`<details><summary>${t(`${year}年度の税目別選択の内訳`,`FY${year} choices by tax`)}</summary>${table(t(`選択方式の総額 ${amt(models.latest.estimates.selected)}兆円`,`Total under the selected methods: ¥${amt(models.latest.estimates.selected)}tn`),[t("税目","Tax"),t("採用方式","Chosen method"),t("試算額（兆円）","Estimate (¥tn)")],taxChoice)}</details>`:""}
      <h4 id="risk-revised" tabindex="-1">${t("補正予算が出た後でも改善したか","Did the monthly method beat a revised budget?")}</h4>
      <p>${!revised.n?t("この月に月報掲載予算が当初予算と異なる年度はなく、この条件での比較はできません。","In this month the reported budget equalled the initial budget in every test year. There are no revised-budget cases to compare."):t(`月報掲載予算が当初予算から変わっていた${revised.n}年度に限定すると、前年残額方式が近いのは${revised.wins}年度、月報掲載予算が近いのは${revised.losses}年度、同じ誤差は${revised.ties}年度でした。平均絶対誤差は順に${amt(revised.forecastMae)}兆円と${amt(revised.budgetMae)}兆円です。`,`The budget printed in the report differed from the initial budget in ${revised.n} years. The remainder forecast was closer in ${revised.wins}, the reported budget in ${revised.losses}, with ${revised.ties} ties. Their mean absolute errors were ¥${amt(revised.forecastMae)}tn and ¥${amt(revised.budgetMae)}tn respectively.`)}</p>
      <h4 id="risk-revision" tabindex="-1">${t("改定で近づいたか、税目間で誤差が消えたか","Did revisions help, and did errors offset each other?")}</h4>
      <p>${rev?t(`前回からの試算改定で決算に近づいたのは${rev.n}年度中${rev.closer}年度、遠ざかったのは${rev.farther}年度です。改定幅の絶対額は平均${amt(rev.meanAbsoluteRevision)}兆円でした。`,`Revising the previous month’s figure moved it closer to the outturn in ${rev.closer} of ${rev.n} years and further away in ${rev.farther}. The average absolute revision was ¥${amt(rev.meanAbsoluteRevision)}tn.`):t("年度最初の4月末分のため、前回からの改定はありません。","The opening April estimate has no earlier forecast in the same fiscal year.")}</p>
      <p>${t(`4税目区分それぞれの誤差の絶対額を合計すると平均${amt(offset.grossMae)}兆円ですが、総額の絶対誤差は平均${amt(offset.netMae)}兆円でした。税目間の上振れ・下振れで${f(100*offset.cancelledShare,1)}%が相殺されました。`,`The four groups’ absolute errors sum to ¥${amt(offset.grossMae)}tn on average. The absolute error on their combined total averaged ¥${amt(offset.netMae)}tn. Opposite signs cancelled ${f(100*offset.cancelledShare,1)}% of the gross error.`)}</p>
      <details open><summary>${t("誤差が大きかった3年度の内訳","Inside the three largest misses")}</summary>
        ${table(t(`金額は兆円、${signs}。年度リンクは月報原表。`,`Trillions of yen, ${signs}. Fiscal years link to the original reports.`),[t("年度","FY"),t("全体","Total"),...Object.values(cats)],model.worst.map(r=>[`<a href="${r.source}">${r.year}</a>`,signed(r.error),...Object.keys(cats).map(k=>signed(r.components[k]))]))}</details>
      <h4 id="risk-sensitivity" tabindex="-1">${t("1年度を除くと結論は変わるか","Does one exceptional year drive the result?")}</h4>
      <p>${t(`1年度ずつ除いた${period.n}通りで、当初予算から前年残額方式に替えた総額の誤差改善幅は${amt(robustness.minGain)}〜${amt(robustness.maxGain)}兆円でした。正は改善、負は悪化を示します。`,`Dropping each of the ${period.n} years in turn changes the reduction in total mean absolute error from the remainder method to between ${amt(robustness.minGain)} and ${amt(robustness.maxGain)} trillion yen. Positive values mean an improvement over the initial budget.`)}</p>
      ${table(t("単年を除いた場合の誤差改善幅（兆円）","Error reduction on excluding one year (¥tn)"),[t("対象","Series"),t("全年度","All years"),t("最小","Minimum"),t("最大","Maximum")],Object.entries({total:t("全体","Total"),...cats}).map(([key,name])=>[name,signed(sensitivity[key].fullGain),signed(sensitivity[key].minGain),signed(sensitivity[key].maxGain)]))}
      ${vat.opposite.length ? `<p>${t(`消費税では、${vat.opposite.map(x=>x.omittedYear).join("・")}年度をそれぞれ外すと、全年度を使った場合と2方式の優劣が逆転します。`,`For consumption tax, omitting FY${vat.opposite.map(x=>x.omittedYear).join(", FY")} individually reverses which method had the smaller average error.`)}</p>` : ""}`;
  }
  host.querySelector("#risk-topic").addEventListener("change", event => {
    if (!event.target.value) return;
    const heading = host.querySelector("#risk-" + event.target.value);
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:"start"});
    event.target.value = "";
  });
  for (const selector of ["#risk-step","#risk-threshold"]) host.querySelector(selector).addEventListener("change",showEvidence);
  showEvidence();
}

function showTaxDecisions() {
  const en = document.documentElement.lang === "en";
  const base = en ? "../monthly-tax/" : "monthly-tax/";
  app.innerHTML = `<h1>${en?"Tax revenue and budget risk":"税収の上振れ・下振れリスク"}</h1><div id="tax-risk"><p role="status">${en?"Loading fiscal data…":"検証データを読み込んでいます。"}</p></div>`;
  const host = app.querySelector("#tax-risk");
  if (!taxDecisionRequest) taxDecisionRequest = Promise.all(["decision.json","model.json","results.json"].map(async file=>{
    const response = await fetch(base+file);
    if (!response.ok) throw Error("HTTP "+response.status);
    return response.json();
  })).catch(error=>{taxDecisionRequest=undefined;throw error;});
  taxDecisionRequest.then(data=>{if (host.isConnected) renderTaxDecisions(host,data,en);}).catch(()=>{
    if (!host.isConnected) return;
    host.innerHTML = `<p role="alert">${en?"The analysis could not load.":"データを読み込めませんでした。"} <button type="button">${en?"Try again":"再読み込み"}</button></p>`;
    host.querySelector("button").addEventListener("click",showTaxDecisions);
  });
}
