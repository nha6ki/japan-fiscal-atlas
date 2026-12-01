let monthlyTaxRequest;

function renderMonthlyTax(host, data) {
  const {latest, history, scores} = data;
  const current = history[latest.year];
  const lastMonth = current.months[current.months.length - 1];
  const previous = current.months[current.months.length - 2];
  const yen = (value, signed = false) => {
    const sign = value < 0 ? "−" : signed && value > 0 ? "＋" : "";
    return sign + (Math.round(Math.abs(value) / 10000) / 100).toFixed(2);
  };
  const monthName = step => step === 13 ? "翌4月末" : ((step + 2) % 12 + 1) + "月末";
  const dateName = iso => iso ? iso.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/, "$1年$2月$3日") : "未照合";
  const options = (items, chosen) => items.map(([value, name]) =>
    `<option value="${value}"${Number(value) === chosen ? " selected" : ""}>${name}</option>`).join("");
  function table(caption, columns, rows) {
    return `<div class="tax-table-wrap" role="region" aria-label="${caption}" tabindex="0">
      <table class="tax-table"><caption>${caption}</caption><thead><tr>
      ${columns.map(s => `<th scope="col">${s}</th>`).join("")}</tr></thead><tbody>
      ${rows.map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div>`;
  }
  const chart = document.createElement("canvas");
  function drawChart() {
    const width = Math.round(chart.getBoundingClientRect().width);
    if (!width) return;
    const height = Math.round(chart.getBoundingClientRect().height);
    const ratio = window.devicePixelRatio || 1;
    chart.width = Math.round(width * ratio);
    chart.height = Math.round(height * ratio);
    const ctx = chart.getContext("2d");
    ctx.scale(ratio, ratio);
    const left = 30, right = width - 24, top = 15, bottom = height - 32;
    const ceiling = Math.max(1, Math.ceil(Math.max(...scores.flatMap(({total}) =>
      [total.initial, total.seasonal, total.published])) / 1000000));
    const x = i => left + i * (right - left) / (scores.length - 1);
    const y = amount => bottom - (amount / 1000000) * (bottom - top) / ceiling;
    ctx.font = '12px system-ui, sans-serif';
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
    const tickSteps = width < 580 ? [1, 4, 7, 10, 13] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    for (const step of tickSteps) {
      ctx.fillText(monthName(step).replace("末", ""), x(step - 1), bottom + 18);
    }
    for (const [key, color, dash] of [
      ["published", "#92561d", [2, 4]], ["initial", "#566578", [7, 5]], ["seasonal", "#176399", []]
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = key === "seasonal" ? 3 : 2;
      ctx.setLineDash(dash);
      ctx.beginPath();
      scores.forEach(({total}, index) => {
        if (index === 0) ctx.moveTo(x(index), y(total[key]));
        else ctx.lineTo(x(index), y(total[key]));
      });
      ctx.stroke();
      if (key === "seasonal") {
        ctx.fillStyle = color;
        scores.forEach(({total}, index) => {
          ctx.beginPath();
          ctx.arc(x(index), y(total[key]), 2.7, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
    }
  }
  const breakdown = Object.entries(latest.taxes).sort((a, b) => b[1].gap - a[1].gap);
  const scale = Math.max(1, ...breakdown.map(([, tax]) => Math.abs(tax.gap)));
  const contributions = breakdown.map(([name, tax]) => {
    const width = 48 * Math.abs(tax.gap) / scale;
    return `<li><span>${name}</span><span class="tax-bar" aria-hidden="true"><i
      class="${tax.gap < 0 ? "negative" : "positive"}" style="width:${width}%"></i></span><strong>${yen(tax.gap, true)}</strong></li>`;
  }).join("");
  const officialDates = data.dateStatus["財務省掲載履歴"];
  const missingDates = data.dateStatus["未照合"] || 0;
  const totalPeriods = Object.values(data.dateStatus).reduce((a, b) => a + b, 0);
  host.innerHTML = `<p class="tax-intro">国の一般会計の税収が当初予算をどれだけ上回るか、下回るか。毎月の収納実績から、その年度の租税及び印紙収入を試算します。</p>
    <section class="tax-hero" aria-labelledby="tax-current">
      <div class="tax-latest"><p class="tax-date">${dateName(latest.date)}公表の月報に基づく試算</p>
        <h2 id="tax-current">${latest.year}年度の着地見通し</h2>
        <p class="tax-amount">${yen(lastMonth.value)}<span>兆円</span></p>
        <dl class="tax-hero-stats"><div><dt>当初予算との差</dt><dd>${yen(lastMonth.gap, true)}<small>兆円</small></dd></div>
          ${previous ? `<div><dt>前回試算からの改定</dt><dd>${yen(lastMonth.value - previous.value, true)}<small>兆円</small></dd></div>` : ""}</dl>
        <p class="tax-budget">成立した当初予算は${yen(current.budget)}兆円。対象は${monthName(latest.step)}までの収納です。</p>
      </div>
      <div class="tax-breakdown"><h3>当初予算との差の内訳</h3><p>税目別の寄与額（兆円）</p>
        <ul>${contributions}</ul>
        <p class="tax-fine">所得税は源泉分と申告分の合計。その他は総額から3税を引いた額です。端数処理で表示の合計がずれる場合があります。</p>
      </div>
    </section>
    <p class="risk-related"><a href="#tax-decisions">予算達成に必要な残りの税収と、予測が外れた場合の幅を見る</a></p>
    <section class="panel tax-section"><h2>何月から決算に近づいたか</h2>
      <p>${data.first}〜${data.last}年度の各月末について、同じ${data.years}年度の確定決算と比較しました。線が低いほど、決算とのずれの絶対額が平均して小さいことを示します。</p>
      <p>前年の残りを加える方式の平均絶対誤差は、5月末分で${yen(scores[1].total.seasonal)}兆円、3月末分で${yen(scores[11].total.seasonal)}兆円でした。当初予算をそのまま使った場合は${yen(scores[0].total.initial)}兆円です。</p>
      <figure class="tax-figure"><figcaption>対象月末別の平均絶対誤差（兆円）</figcaption>
        <div class="tax-keys"><span class="seasonal">前年の残りを加算</span><span class="initial">当初予算を据え置き</span><span class="published">月報掲載予算を据え置き</span></div>
        <div class="tax-chart"></div>
      </figure>
      <details><summary>グラフの数値を表で見る</summary>
        ${table("各方式の平均絶対誤差（兆円）", ["対象月末", "前年の残り", "当初予算", "月報掲載予算"],
          scores.map(({step, total}) => [monthName(step), yen(total.seasonal), yen(total.initial), yen(total.published)]))}</details>
      <div class="tax-select"><label for="tax-period">詳しく見る対象月末</label><select id="tax-period">${options(scores.map(s => [s.step, monthName(s.step)]), latest.step)}</select></div>
      <div id="tax-score" aria-live="polite"></div>
    </section>
    <section class="panel tax-section"><h2>年度ごとの改定履歴</h2>
      <p>各月に出た原表と、試算が前回から動いた幅を確認できます。終了した年度には、採点に用いた確定決算を併記しています。</p>
      <div class="tax-select"><label for="tax-year">表示する年度</label><select id="tax-year">${options(Object.keys(history).reverse().map(y => [y, y + "年度"]), latest.year)}</select></div>
      <div id="tax-series" aria-live="polite"></div>
    </section>
    <section class="panel tax-section"><h2>試算方法と出典</h2>
      <p>当月までの累計に、前年に同じ月末から年度の決算までに入った金額を足します。前年の値は、その月の原表に載った数値を使います。年度初めの4月末は原表に前年通期額がないため、成立した当初予算を採用します。</p>
      <p class="tax-formula">${monthName(latest.step)}時点の計算（百万円）<br>
        ${latest.priorTotal === null ? `当初予算 ${current.budget.toLocaleString("ja-JP")}` : `当年累計 ${latest.observed.toLocaleString("ja-JP")} ＋（前年通期 ${latest.priorTotal.toLocaleString("ja-JP")} − 前年同期累計 ${latest.priorYtd.toLocaleString("ja-JP")}） ＝ ${lastMonth.value.toLocaleString("ja-JP")}`}</p>
      <p>前年度と収納時期や税制が違うと、この試算は外れます。翌年度4月・5月の収納の一部も当年度に計上されます。翌4月末は整理期間として別に示し、年度決算の概数が出る翌5月末は採点から除きました。月報掲載予算には、その時点で原表に反映された補正が含まれます。</p>
      <p>過去の公表資料からの再計算です。採点対象${totalPeriods}期のうち、公表日を財務省の掲載履歴で照合できたのは${officialDates}期です。${missingDates}期は日付未照合、2025年度1月末分は掲載履歴と同時期報道の日付が食い違うため、報道の2026年3月2日を採用しました。現存する全資料が初版と同一かは未確認です。2010年度10月末の一般会計合計は、財務省の訂正告知にある差額から初回公表値に戻しました。</p>
      <p class="tax-links"><a href="${latest.source}">最新の財務省月報（PDF）</a><a href="${current.budgetSource}">当初予算の説明（PDF）</a><a href="https://www.mof.go.jp/tax_policy/reference/account/data.htm">確定決算一覧</a><a href="https://www.mof.go.jp/tax_policy/reference/taxes_and_stamp_revenues/index.htm">月報の定義・集計方法</a><a href="https://warp.ndl.go.jp/20110103/20110101000000/www.mof.go.jp/zeisyu/h2210_teisei.htm">2010年度の訂正告知</a></p>
      <p class="tax-download"><a href="monthly-tax/observations.csv" download>年度・月・税目別の数値と出典をダウンロード（CSV）</a>
      <a href="monthly-tax/analyze.py" download>集計を再現するPythonスクリプト</a></p>
      <p class="tax-fine">CSVの金額単位は百万円です。「期」は年度初めの4月を1、翌4月を13とします。決算と符号付き誤差（試算−決算）は事後の採点用です。</p>
    </section>`;
  function showScore() {
    const selected = Number(host.querySelector("#tax-period").value);
    const {total, taxes, rolling} = scores[selected - 1];
    const label = monthName(selected);
    const direction = total.calls === 0 ? "年度初めは当初予算と同額のため、上振れ・下振れの判定はありません。" :
      `決算が当初予算を上回った${total.upYears}年度のうち${total.up}年度、下回った${total.downYears}年度のうち${total.down}年度で、差の方向が合いました。`;
    const taxRuleBetter = Object.entries(taxes).filter(([, errors]) => errors.seasonal < errors.initial).map(([name]) => name);
    const initialBetter = Object.entries(taxes).filter(([, errors]) => errors.initial < errors.seasonal).map(([name]) => name);
    const taxNotes = [];
    if (taxRuleBetter.length) taxNotes.push(taxRuleBetter.join("・") + "は前年の残りを加える方が決算に近くなりました。");
    if (initialBetter.length) taxNotes.push(initialBetter.join("・") + "は当初予算を据え置く方が決算に近くなりました。");
    const adjusted = latest.step === selected && latest.correction !== null ?
      `同じ補正を${latest.year}年度の${label}に適用すると${yen(lastMonth.value + latest.correction)}兆円です。` : "";
    host.querySelector("#tax-score").innerHTML = `
      <div class="tax-measures">
        <div><span>${label}の平均絶対誤差</span><b>${yen(total.seasonal)}<small>兆円</small></b></div>
        <div><span>当初予算より決算に近い年度</span><b>${total.wins}<small>／${total.n}年度</small></b></div>
        <div><span>平均のずれ（試算−決算）</span><b>${yen(total.bias, true)}<small>兆円</small></b></div>
      </div>
      <p>${direction} 誤差の絶対額が最大だったのは${total.worstYear}年度で、試算は決算を${yen(Math.abs(total.worstError))}兆円${total.worstError < 0 ? "下回りました" : "上回りました"}。</p>
      <p class="tax-fine">公表日を財務省の履歴で確認できた${total.datedCount}年度に絞ると、平均絶対誤差は前年の残りを加える方式で${yen(total.datedSeasonal)}兆円、当初予算で${yen(total.datedInitial)}兆円です。</p>
      <h3>税目別にはどちらが決算に近いか</h3>
      ${table(`${label}の税目別平均絶対誤差（兆円）`, ["税目", "前年の残り", "当初予算"],
        Object.entries(taxes).map(([name, m]) => [name, yen(m.seasonal), yen(m.initial)]))}
      ${taxNotes.length ? `<p>${taxNotes.join("")}</p>` : ""}
      <h3>過去のずれで補正するとどうなるか</h3>
      <p>同じ${label}で、過去に「決算−試算」がどれだけあったかを調べ、その中央値を総額に足しました。各予測年度の2〜6年度前の5件だけを使い、年度を一つずつ進めて検証しています。</p>
      <p>${rolling.first}〜${rolling.last}年度の共通${rolling.n}件で、平均絶対誤差は補正前が<strong>${yen(rolling.seasonal)}兆円</strong>、補正後が<strong>${yen(rolling.adjusted)}兆円</strong>でした。補正で決算に近づいたのは${rolling.wins}件です。${adjusted}</p>`;
  }
  function showYear() {
    const year = Number(host.querySelector("#tax-year").value);
    const record = history[year];
    const actual = record.actual === null ? "確定決算は未公表です。" :
      `<a href="${record.actualSource}">確定決算</a>は${yen(record.actual)}兆円で、当初予算との差は${yen(record.actual - record.budget, true)}兆円でした。`;
    const rows = record.months.map((m, i) => [
      `<a href="${m.source}">${monthName(m.step)}</a>`,
      m.date ? m.date.replaceAll("-", "/") + (m.dateStatus === "財務省掲載履歴" ? "" : " ※") : "未照合",
      yen(m.value), yen(m.gap, true), i ? yen(m.value - record.months[i - 1].value, true) : "—"
    ]);
    host.querySelector("#tax-series").innerHTML = `<p><a href="${record.budgetSource}">${year}年度の当初予算</a>は${yen(record.budget)}兆円。${actual}</p>
      ${table(`${year}年度の着地試算（兆円）。各月末のリンクは財務省の原表。`, ["対象月末", "公表日", "着地試算", "当初予算差", "前回差"], rows)}
      ${record.months.some(m => m.date && m.dateStatus !== "財務省掲載履歴") ? "<p class=\"tax-fine\">※ この日付は同時期の報道に基づきます。</p>" : ""}`;
  }
  chart.setAttribute("aria-hidden", "true");
  host.querySelector(".tax-chart").append(chart);
  const observer = new ResizeObserver(drawChart);
  observer.observe(chart.parentElement);
  window.addEventListener("hashchange", () => observer.disconnect(), {once: true});
  host.querySelector("#tax-period").addEventListener("change", showScore);
  host.querySelector("#tax-year").addEventListener("change", showYear);
  showScore();
  showYear();
  drawChart();
}

function showMonthlyTax() {
  app.innerHTML = `<h1>月次税収と年度の着地</h1><div id="tax-content"><p role="status">月次税収の集計を読み込んでいます。</p></div>`;
  const host = app.querySelector("#tax-content");
  if (!monthlyTaxRequest) {
    monthlyTaxRequest = fetch("monthly-tax/results.json").then(response => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).catch(error => {
      monthlyTaxRequest = undefined;
      throw error;
    });
  }
  monthlyTaxRequest.then(data => {
    if (host.isConnected) renderMonthlyTax(host, data);
  }).catch(() => {
    if (!host.isConnected) return;
    host.innerHTML = `<p role="alert">集計を読み込めませんでした。<button type="button">再読み込み</button></p>`;
    host.querySelector("button").addEventListener("click", showMonthlyTax);
  });
}
