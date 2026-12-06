(function accountsModule(){
  const english = document.documentElement.lang === "en";
  const t = (ja, en) => english ? en : ja;
  const tr = t("兆円", "tn yen");
  const locale = english ? "en-US" : "ja-JP";
  const labels = {
    revenue:t("歳入合計","Total revenue"), tax:t("租税及印紙収入","Taxes and stamp revenue"),
    bonds:t("公債金","Government bond proceeds"), otherRevenue:t("その他の歳入","Other revenue"),
    spending:t("歳出合計","Total expenditure"), social:t("社会保障関係費","Social security"),
    local:t("地方交付税交付金等","Local allocation tax grants and related transfers"),
    debt:t("国債費","National debt service"), otherSpending:t("その他の歳出","Other expenditure"),
    balance:t("歳入歳出差引額","Revenue less expenditure")
  };
  const revenueKeys = ["tax","bonds","otherRevenue"];
  const spendingKeys = ["social","local","debt","otherSpending"];
  const allKeys = ["revenue",...revenueKeys,"spending",...spendingKeys,"balance"];
  const titles = {
    home:t("日本の一般会計","Japan’s General Account"),
    compare:t("年度を比べる","Compare fiscal years"),
    risk:t("日本の財政はどこにリスクがあるか","What are Japan’s fiscal risks?"),
    explore:t("税収と公債金の増減","Tax receipts and government borrowing")
  };
  const digits = new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
  const precise = new Intl.NumberFormat(locale,{maximumFractionDigits:3});
  const money = n => digits.format(n/10000);
  const signed = (n,format=money) => (n>0?"+":n<0?"−":"")+format(Math.abs(n));
  const fy = n => english ? "FY"+n : n+"年度";
  const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const unit = t("金額は兆円","Amounts in trillions of yen");
  const unit100 = t("金額は億円","Amounts in hundreds of millions of yen");
  const formatLink = s => `<a href="${esc(s.url)}">${esc(english?s.en:s.ja)}</a>`;
  const terms = {
    general: [
      t("一般会計", "General Account"),
      t("国の基本的な仕事に使うお金をまとめた会計です。このサイトでは、国の一般会計に入ったお金と、そこから支払ったお金を比べます。", "The central government’s main account. The charts track money received and spent through this account.")
    ],
    flows: [
      t("歳入・歳出", "Revenue and expenditure"),
      t("歳入は、その年度に国に入るお金です。税金だけでなく、国債で借りたお金も含みます。歳出は、その年度に国が支払うお金です。", "Revenue is money received during the fiscal year, including taxes and borrowing. Expenditure is money paid out during that year.")
    ],
    tax: [
      t("租税及印紙収入（税収）", "Taxes and stamp revenue"),
      t("所得税・法人税・消費税などと印紙収入を合わせた一般会計の項目です。グラフでは「税収」と略しています。", "This General Account category includes income tax, corporation tax, consumption tax and stamp revenue. The charts shorten it to “tax receipts”.")
    ],
    bonds: [
      t("公債金", "Government bond proceeds"),
      t("国債を発行して、その年度の一般会計に受け入れたお金です。たとえば、公債金が前年の30兆円から20兆円に減った年も、20兆円を新たに借りています。", "Money the General Account raises by issuing bonds during the year. A fall from the previous year means it raised less through borrowing.")
    ],
    balance: [
      t("歳入歳出差引額", "Closing balance"),
      t("歳入合計から歳出合計を引いた額です。歳入には借りたお金も含むので、この額がプラスでも借金が減ったとは限りません。", "Total revenue minus total expenditure. Because revenue includes borrowing, a positive closing balance can coexist with an increase in debt.")
    ],
    budget: [
      t("当初予算・決算", "Initial budget and outturn"),
      t("当初予算は、その年度について国会が最初に決めた収入と支出の計画です。決算は、その年度に実際にいくら入り、いくら支払ったかをまとめた記録です。", "The initial budget is the first revenue and spending plan approved by the Diet for the fiscal year. The outturn records what was actually received and paid.")
    ],
    supp: [
      t("補正予算・最終補正後", "Supplementary budget and final budget"),
      t("当初予算の成立後に、収入の見込みや支出の計画を国会の議決で変えるのが補正予算です。「最終補正後」は、その年度の最後の補正まで反映した予算額です。", "A supplementary budget revises the plan after the Diet approves the initial budget. The final budget includes every supplement enacted for that fiscal year.")
    ],
    service: [
      t("国債費・利払費", "Debt service and interest costs"),
      t("国債費には、借りた元本を返すための費用と利子を払うための費用などが含まれます。このうち利子の負担を見るときに使うのが利払費です。", "Debt service covers principal repayments, interest and related costs. Interest costs measure the interest portion.")
    ],
    local: [
      t("地方交付税交付金等", "Local allocation tax grants and related transfers"),
      t("地域ごとの税収の差があっても自治体が行政サービスを提供できるよう、国から地方に渡すお金です。この集計には1999年度以降、地方特例交付金も含みます。", "Central government transfers that help local governments provide services despite differences in their tax bases. From FY1999 this series also includes special grants to local governments.")
    ],
    surplus: [
      t("前年度剰余金受入", "Receipts from the previous year’s surplus"),
      t("前の年度の決算で残ったお金のうち、当年度の歳入に入れた額です。補正予算では、追加の支出を賄う財源の一つになります。", "Money left over in the previous year’s accounts and brought into this year’s revenue. It can help pay for additional spending in a supplementary budget.")
    ],
    savings: [
      t("既定経費の減額・歳出不用額", "Spending cuts and unspent appropriations"),
      t("既定経費の減額は、すでに予算に計上した支出を補正で減らすことです。歳出不用額は、決算で、使わず翌年度にも繰り越さなかった予算額です。", "A spending cut reduces an existing appropriation when the budget is revised. At settlement, an unspent appropriation is an amount that was neither spent nor carried forward.")
    ],
    guarantee: [
      t("政府保証枠", "Government guarantee ceiling"),
      t("ほかの機関が借りたお金について、返済できなくなった場合に国が支払いを保証する限度額です。枠を広げた額が、そのまま国の支出や公債金に計上されるわけではありません。", "The maximum amount of another borrower’s debt the government can guarantee. Raising the ceiling allows more guarantees. A payment arises if the guarantee is called.")
    ],
    construction: [
      t("建設公債金", "Construction bond proceeds"),
      t("道路などの公共事業、国の出資や貸付けに必要なお金を、国債の発行で調達した収入です。", "Receipts from bonds issued to finance public works such as roads, government equity investments and loans.")
    ],
    deficit: [
      t("特例公債金（赤字国債）", "Deficit-financing bond proceeds"),
      t("税収などと建設公債でなお足りない財源を補うため、特別の法律に基づいて国債を発行して得た収入です。", "Receipts from bonds authorised by special legislation to cover a funding gap remaining after taxes, other revenue and construction bonds.")
    ],
    special: [
      t("復興公債金・年金特例公債金", "Reconstruction and special pension bond proceeds"),
      t("復興公債金は東日本大震災からの復興のために借りたお金です。年金特例公債金は、基礎年金の費用のうち国が負担する割合を2分の1とするために借りたお金です。", "Reconstruction bonds financed recovery from the Great East Japan Earthquake. Special pension bonds financed the increase in the central government’s share of basic pension costs to one half.")
    ],
    maturity: [
      t("平均残存年限", "Average remaining maturity"),
      t("いま残っている債務が満期を迎えるまでの年数を、金額で重みづけして平均したものです。平均が9年でも、返済期限は毎年別々に来ます。", "The average time left until outstanding debt falls due, weighted by the amount owed. A nine-year average can include bonds due next year and others due decades later.")
    ],
    refinance: [
      t("償還・借換債", "Redemption and refunding bonds"),
      t("償還は満期などに元本を返すこと。返済資金を新しい国債で調達するとき、その国債を借換債と呼びます。", "Redemption means paying back principal. When the government issues new bonds to pay principal coming due, those new bonds are called refunding bonds.")
    ],
    rates: [
      t("市場利回り・残高の平均利率", "Market yield and average coupon"),
      t("市場利回りは、いまの価格で国債を買い、満期まで持つ場合の年あたりの収益率です。残高の平均利率は、発行済みの国債の表面利率を残高で重みづけした平均です。", "Market yield is the annualised return from buying a bond at its current price and holding it to maturity. The average coupon weights the stated rates on outstanding bonds by the amount outstanding.")
    ],
    cover: [
      t("応札倍率", "Bid-to-cover ratio"),
      t("国債の入札に集まった申込額を、落札額で割った値です。たとえば落札額1兆円に対して申込みが3兆円なら3倍です。", "The value of bids submitted at a bond auction divided by the value accepted. Bids of ¥3 trillion for ¥1 trillion accepted give a ratio of 3.")
    ],
    contribution: [
      t("寄与", "Contribution to a change"),
      t("全体の増減のうち、各項目の変化に対応する金額です。たとえばほかの項目が同じなら、税収が1兆円増えると、必要な公債金は1兆円減ります。図では税収の寄与はマイナス1兆円です。", "How much of the total change corresponds to one item. With all other items held fixed, ¥1 trillion more in tax receipts means ¥1 trillion less in bond proceeds. The chart shows a contribution of −¥1 trillion.")
    ]
  };
  const glossaryGroups = {
    home: ["general", "flows", "tax", "bonds", "balance", "budget", "service", "local"],
    compare: ["budget", "flows", "tax", "bonds", "balance", "service", "local"],
    explore: ["tax", "bonds", "balance", "contribution"],
    funding: ["budget", "supp", "surplus", "savings", "guarantee", "construction", "deficit", "special"],
    risk: ["service", "maturity", "refinance", "rates", "cover"]
  };
  function glossary(group){
    const title = group === "funding" ? t("補正の財源と国債の用語", "Terms for supplementary budgets and bonds") : t("このページの用語", "Terms on this page");
    const rows = glossaryGroups[group].map(key => {
      const [term, definition] = terms[key];
      return `<dt>${term}</dt><dd>${definition}</dd>`;
    }).join("");
    const reference = group === "risk"
      ? ["https://www.mof.go.jp/jgbs/reference/appendix/index.htm", t("国債等関係諸資料", "Government bond statistics (Japanese)")]
      : ["https://www.mof.go.jp/policy/budget/reference/statistics/term.htm", t("予算・決算用語の解説", "Budget and accounts glossary (Japanese)")];
    return `<details class="acct-glossary"><summary>${title}</summary><dl>${rows}</dl><p>${t("財務省の資料", "Ministry of Finance references")} · <a href="${reference[0]}">${reference[1]}</a>${group === "funding" ? ` · <a href="https://www.mof.go.jp/faq/budget/01aa.htm">${t("建設国債と赤字国債", "Construction and deficit-financing bonds (Japanese)")}</a> · <a href="https://www.mof.go.jp/tax_policy/summary/condition/a02.htm">${t("復興債・年金特例公債を含む財政資料", "Historical bond categories (Japanese)")}</a>` : ""}</p></details>`;
  }
  let request;

  function table(caption, headers, rows, name=""){
    return `<div class="acct-scroll" role="region" aria-label="${esc(caption)}" tabindex="0"><table class="acct-table ${name}" role="table"><caption>${caption}</caption><thead role="rowgroup"><tr role="row">${headers.map(x=>`<th role="columnheader" scope="col">${x}</th>`).join("")}</tr></thead><tbody role="rowgroup">${rows.map(([key,...rest])=>`<tr role="row"><th role="rowheader" scope="row">${key}</th>${rest.map((v,i)=>`<td role="cell"><span class="cell-label" aria-hidden="true">${headers[i+1]}</span>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function select(id,label,opts,value){
    const name = id.slice("acct-".length);
    const saved = new URLSearchParams(location.search).get(name);
    if (opts.some(([key]) => String(key) === saved)) value = saved;
    return `<label class="acct-select" for="${id}">${label}<select id="${id}" name="${name}">${opts.map(([v,n])=>`<option value="${v}"${String(v)===String(value)?" selected":""}>${n}</option>`).join("")}</select></label>`;
  }
  function analysisLink(route, parameters, text) {
    const url = new URL(location.href);
    url.hash = route;
    Object.entries(parameters).forEach(([name,value]) => url.searchParams.set(name, value));
    return `<a class="acct-related" href="${esc(url.search + url.hash)}">${text}<span aria-hidden="true"> →</span></a>`;
  }
  function sources(records){
    const years = [...new Map(records.map(r=>[r.year,r])).values()];
    return `<section class="acct-sources"><h2>${t("出典と金額の読み方","Sources and definitions")}</h2>${years.map(r=>`<details><summary>${fy(r.year)}${t("の原資料"," source documents")}</summary><ul>${r.sources.map(s=>`<li>${formatLink(s)}</li>`).join("")}</ul></details>`).join("")}
      <p>${t("一般会計の歳入には公債金と前年度剰余金受入などが含まれます。差引額は歳入合計から歳出合計を引いた会計上の額です。この差引額と決算の純剰余金は区別されます。公債金は各年度の一般会計歳入決算書の範囲に合わせ、該当年度の減税特例公債・復興債・年金特例公債も含めています。「地方交付税交付金等」には1999年度以降、地方特例交付金を含み、国債費には債務償還費と利払い等を含みます。","General-account revenue includes government bond proceeds and receipts from the preceding year’s surplus. The closing balance is total revenue less total expenditure. The closing balance and the net surplus are separate measures. Bond proceeds follow the General Account revenue statements, including tax-cut, reconstruction and special pension bonds in the applicable years. From FY1999, local allocation tax grants and related transfers include special grants to local governments. National debt service includes debt redemption and interest-related costs.")}</p>
      <p>${t("原表の金額を億円単位に四捨五入し、その値から「その他」と歳入歳出差引額を計算しています。原表の円単位で求めた差額とは端数の違いが生じます。兆円表示は小数第2位までです。","Source amounts are rounded to the nearest ¥100 million before calculating other revenue, other expenditure and the closing balance. Differences calculated from the original yen amounts may therefore vary slightly. Trillion-yen figures are displayed to two decimal places.")}</p><a href="${english?"../":""}accounts.json" download="accounts.json">${t("全年度の集計データ（JSON）","Download all years (JSON)")}</a></section>`;
  }
  function cards(record,keys,heading,mode){
    const total = record[keys===revenueKeys?"revenue":"spending"];
    const share = k => 100*record[k]/total;
    const rows = keys.map(k=>`<li><span class="acct-swatch acct-${k}" aria-hidden="true"></span><span>${labels[k]}</span><b>${mode==="share"?share(k).toFixed(1)+"%":money(record[k])}</b></li>`).join("");
    return `<section class="acct-mix"><h3>${heading}</h3><div class="acct-stack" aria-hidden="true">${keys.map(k=>`<i class="acct-${k}" style="width:${Math.max(0,share(k))}%"></i>`).join("")}</div><ul>${rows}</ul></section>`;
  }
  function historicalTrend(years) {
    const ceiling = Math.ceil(Math.max(...years.flatMap(({actual}) => [actual.revenue, actual.spending])) / 500000) * 500000;
    const bars = years.map(({year, actual}) => `<div class="trend-pair"><i style="height:${100 * actual.revenue / ceiling}%"></i><i style="height:${100 * actual.spending / ceiling}%"></i></div>`).join("");
    const headers = [t("年度","Fiscal year"),labels.revenue,labels.spending];
    return `<figure class="acct-trend"><figcaption>${t("歳入と歳出の推移（兆円）","Revenue and expenditure (¥tn)")}</figcaption>
      <div class="trend-key"><span>${t("歳入","Revenue")}</span><span>${t("歳出","Expenditure")}</span></div>
      <div class="trend-plot" aria-hidden="true"><div class="trend-scale"><span>${ceiling / 10000}</span><span>${ceiling / 20000}</span><span>0</span></div><div class="trend-bars">${bars}</div></div>
      <div class="trend-period"><span>${fy(years[0].year)}</span><span>${fy(years.at(-1).year)}</span></div>
      <details><summary>${t("年度別の数値","View annual figures")}</summary>${table(unit,headers,years.map(({year,actual}) => [fy(year),money(actual.revenue),money(actual.spending)]),"trend-table")}</details></figure>`;
  }
  function biggest(a,b,keys){
    return keys.reduce((best,k)=>Math.abs(a[k]-b[k])>Math.abs(a[best]-b[best])?k:best);
  }
  function home(host,years){
    const current=years.at(-1);
    const prior=years.find(r=>r.year===current.year-1);
    const r=current.actual;
    const updateCards=()=>{
      const mode=host.querySelector("#acct-display").value;
      host.querySelector("#acct-mixes").innerHTML=cards(r,revenueKeys,t("歳入の内訳","Revenue composition"),mode)+cards(r,spendingKeys,t("歳出の内訳","Expenditure composition"),mode);
    };
    let changes="";
    if(prior){
      const a=prior.actual, rk=biggest(r,a,revenueKeys), sk=biggest(r,a,spendingKeys);
      const headlines=[[t("変化の大きい歳入","Largest revenue change"),labels[rk],r[rk]-a[rk]],[t("変化の大きい歳出","Largest expenditure change"),labels[sk],r[sk]-a[sk]],[t("公債金の変化","Change in bond proceeds"),t("一般会計の歳入","General-account revenue item"),r.bonds-a.bonds]];
      changes=`<section class="acct-section"><h2>${t("前年の決算から何が変わったか","What changed from the previous year?")}</h2>
        <p>${t(`${fy(prior.year)}との比較。歳入・歳出の各分類から、増減額の絶対値が最も大きい項目を示します。`,`Compared with ${fy(prior.year)}. The first two figures identify the largest absolute movements within the revenue and expenditure categories shown above.`)}</p>
        <div class="acct-changes">${headlines.map(([h,k,v])=>`<div><span>${h}</span><strong>${signed(v)}<small>${tr}</small></strong><p>${k}</p></div>`).join("")}</div><a href="#compare">${t("ほかの年度・項目も比べる","Compare other years and categories")}</a></section>`;
    }
    host.innerHTML=`<p class="acct-lead">${t("国はどこから資金を得て、何に使ったのか。1996〜2025年度の一般会計を、当初予算と決算の両方からたどれます。","Where did Japan’s central government obtain its funds, and what did it spend them on? Follow revenue, spending and borrowing through 30 years of initial budgets and final accounts, from FY1996 to FY2025.")}</p>
      <div class="account-snapshot"><section class="snapshot-values"><h2>${fy(current.year)}${t("の決算"," final accounts")}</h2>
      <div class="acct-totals">${["revenue","spending","balance"].map(k=>`<div><span>${labels[k]}</span><strong>${money(r[k])}<small>${tr}</small></strong></div>`).join("")}</div></section>
      ${historicalTrend(years)}</div>
      <section class="acct-composition"><div class="composition-heading"><h2>${t("歳入と歳出の内訳","Composition of the accounts")}</h2>
      <div class="acct-controls">${select("acct-display",t("内訳の表示","Show as"),[["amount",t("金額（兆円）","Amount (¥tn)")],["share",t("構成比（%）","Share (%)")]],"amount")}</div></div>
      <div class="acct-mixes" id="acct-mixes"></div></section>
      ${changes}
      <section class="acct-question"><h2>${t("税収が増えた年、公債金はどう動いたか","When tax receipts rose, what happened to borrowing?")}</h2><p>${t("各年度の当初予算から補正を経て、決算で実際に入った公債金までを確認できます。前年との差は、税収や歳出などの変化に分けて示します。","Trace planned borrowing through each supplementary budget, see how much the government actually raised, and how taxes and spending contributed to the year-on-year change.")}</p><a href="#explore">${t("年度別の増減を見る","Explore the year-by-year changes")}</a></section><section class="acct-section"><h2>${t("日本の財政はどこにリスクがあるか","What are Japan’s fiscal risks?")}</h2><p>${t("国債の支払いを支える条件と、利払いが予算に与える影響を、30年度の決算とIMFの分析から読み解きます。","Use 30 years of final accounts and the IMF’s analysis to examine repayment risk and the impact of interest costs on the budget.")}</p><a href="#risk">${t("財政リスクを読む","Explore fiscal risks")} →</a></section>${sources([current,...(prior?[prior]:[])])}`;
    host.querySelector("#acct-display").addEventListener("change",updateCards);
    updateCards();
  }
  function comparisonCharts(from, to, captions, format, exact) {
    const unitLabel = exact ? t("億円","¥100 million") : t("兆円","¥ trillion");
    const totals = ["revenue", "spending"];
    const maximum = Math.max(1, ...totals.flatMap(key => [from[key], to[key]]));
    const totalGroups = totals.map(key => {
      const bars = [from, to].map((record, i) => `<li>
        <span>${captions[i]}</span><b>${format(record[key])}</b>
        <span class="cmp-track" aria-hidden="true"><i style="width:${100 * record[key] / maximum}%"></i></span>
      </li>`).join("");
      return `<h4>${labels[key]}</h4><ul class="cmp-levels">${bars}</ul>`;
    }).join("");

    const keys = [...revenueKeys, ...spendingKeys];
    const maxChange = Math.max(1, ...keys.map(key => Math.abs(to[key] - from[key])));
    function changes(group, heading) {
      const rows = group.map(key => {
        const delta = to[key] - from[key];
        const display = !exact && delta !== 0 && Math.abs(delta) < 50
          ? t(`${signed(delta, precise.format)}億円`, `${signed(delta, precise.format)} × ¥100m`)
          : signed(delta, format);
        return `<li><span>${labels[key]}</span>
          <span class="acct-diverging" aria-hidden="true"><i class="${delta < 0 ? "acct-left" : "acct-right"}" style="width:${50 * Math.abs(delta) / maxChange}%"></i></span>
          <b>${display}</b></li>`;
      }).join("");
      return `<h4>${heading}</h4><ul class="cmp-deltas">${rows}</ul>`;
    }
    return `<div class="cmp-figures">
      <figure><figcaption>${t("歳入・歳出の規模","Revenue and expenditure totals")} <small>${unitLabel}</small></figcaption>
        ${totalGroups}</figure>
      <figure><figcaption>${t("内訳別の増減","Change by category")} <small>${unitLabel}</small></figcaption>
        <p class="cmp-guide">${t("対象の決算から比較元を引いた差額。中央がゼロ、左が減少、右が増加です。","Selected outturn minus the comparison figure. From zero at the centre, decreases extend left and increases right.")}</p>
        ${changes(revenueKeys,t("歳入","Revenue"))}${changes(spendingKeys,t("歳出","Expenditure"))}</figure>
    </div>`;
  }
  function compare(host,years){
    const current=years.at(-1), previous=years.at(-2)||current;
    const byYear=new Map(years.map(r=>[r.year,r]));
    const opts=years.slice().reverse().map(r=>[r.year,fy(r.year)]);
    host.innerHTML=`<p class="acct-lead">${t("二つの年度の決算を比べるか、同じ年度の当初予算と決算を比べます。金額の差を、歳入・歳出の項目別に確認できます。","Compare two fiscal years at settlement, or compare the enacted initial budget with the outturn for a single year. Inspect the difference for each revenue and spending category.")}</p>
      <div class="acct-controls comparison-controls">${select("acct-basis",t("比較方法","Comparison"),[["years",t("決算と決算","Outturn against outturn")],["budget",t("当初予算と決算","Initial budget against outturn")]],"years")}
      ${select("acct-from",t("比較元","From"),opts,previous.year)}${select("acct-to",t("対象年度","Selected year"),opts,current.year)}${select("acct-units",t("金額表示","Display units"),[["tn",t("兆円","Trillions of yen")],["hm",t("億円","Hundreds of millions of yen")]],"tn")}</div><div id="acct-comparison"></div>`;
    function update(){
      const budget=host.querySelector("#acct-basis").value==="budget";
      const from=host.querySelector("#acct-from");
      from.closest("label").hidden=budget;
      from.disabled=budget;
      const b=byYear.get(+host.querySelector("#acct-to").value);
      const a=budget?b:byYear.get(+from.value);
      const aa=budget?a.budget:a.actual, bb=b.actual;
      const exact=host.querySelector("#acct-units").value==="hm";
      const fmt=exact?precise.format:money;
      const captions=[fy(a.year)+" "+(budget?t("当初予算","initial budget"):t("決算","outturn")),fy(b.year)+" "+t("決算","outturn")];
      const rows=allKeys.map(k=>[labels[k],fmt(aa[k]),fmt(bb[k]),signed(bb[k]-aa[k],fmt)]);
      const movement=bb.bonds-aa.bonds;
      const related = budget
        ? analysisLink("explore", {"detail-year": b.year}, t("この年度の補正と公債金の決算をたどる","Trace borrowing through this year’s supplements and outturn"))
        : b.year === a.year + 1
        ? analysisLink("explore", {"detail-year": b.year}, t("この2年度の公債金の増減を分解する","Trace the change in bond proceeds for these years"))
        : "";
      host.querySelector("#acct-comparison").innerHTML=`<section class="acct-section"><h2>${captions.join(t(" と "," and "))}</h2><p>${t(`対象年度の公債金は${money(bb.bonds)}兆円で、比較元との差は${signed(movement)}兆円です。`,`Bond proceeds in the selected outturn were ¥${money(bb.bonds)}tn, a change of ${signed(movement)} trillion yen from the comparison figure.`)}</p>
        ${comparisonCharts(aa, bb, captions, fmt, exact)}
        ${table(exact?unit100:unit,[t("項目","Category"),...captions,t("差額","Difference")],rows,"acct-compare-table")}${related}</section>${sources([a,b])}`;
    }
    host.querySelectorAll("select").forEach(s=>s.addEventListener("change",update));
    update();
  }
  function settlementBreakdown(row) {
    const {bonds, tax} = row.settlementDetail;
    const names = {
      construction: t("建設公債金","Construction bonds"), deficit: t("特例公債金","Deficit-financing bonds"),
      reconstruction: t("復興公債金","Reconstruction bonds"), pension: t("年金特例公債金","Special pension bonds")
    };
    const amount = n => t(precise.format(n) + "億円", "¥" + precise.format(n / 10) + " billion");
    const lower = bonds.filter(b => b.actual < b.budget);
    const shortfalls = lower.map(b => names[b.kind] + "が" + amount(b.budget - b.actual));
    const bondText = lower.length
      ? t(`最終補正後の予算に比べ、${shortfalls.join("、")}少なくなりました。`,
          `${lower.map(b => names[b.kind] + " came in " + amount(b.budget - b.actual) + " below budget").join(". ")}.`)
      : t(`建設公債金・特例公債金とも、億円単位では最終補正後の予算と同額でした。円単位では、公債金の決算額は合計${precise.format(row.settlementDetail.shortfallYen)}円、予算を下回りました。`,
          `To the nearest ¥100 million, both construction and deficit-financing bond proceeds matched the final budget. At source precision, total proceeds were ¥${precise.format(row.settlementDetail.shortfallYen)} below budget.`);
    const taxChange = tax.actual - tax.budget;
    const taxText = t(`同じ年度の税収決算は、補正後の見込みを${amount(Math.abs(taxChange))}${taxChange >= 0 ? "上回りました" : "下回りました"}。`,
      `Tax receipts for the same year were ${amount(Math.abs(taxChange))} ${taxChange >= 0 ? "above" : "below"} the final estimate.`);
    const items = [...bonds.map(b => [names[b.kind], b]), [labels.tax, tax]];
    const rows = items.map(([name, b]) => [`<a href="${esc(b.url)}">${name}</a>`,
      precise.format(b.budget), precise.format(b.actual), signed(b.actual - b.budget, precise.format)]);
    return `<p>${bondText} ${taxText}</p><details class="settlement-detail"><summary>${t("公債の種類別・税収の決算額を見る","Inspect outturns by bond type and for taxes")}</summary>
      ${table(t("単位は億円。項目名から決算書の該当ページを開けます。","Amounts in ¥100 million. Each category links to its page in the final accounts."),
        [t("歳入項目","Receipt"),t("最終補正後","Final budget"),t("決算","Outturn"),t("差額","Difference")], rows)}</details>`;
  }
  let policyRequest;
  function renderPolicy(host, record){
    const panel = document.createElement("section");
    panel.className = "acct-section acct-policy";
    host.replaceChildren(panel);
    panel.innerHTML = `<p role="status">${t("補正予算を読み込んでいます。","Loading supplementary budgets…")}</p>`;
    if (!policyRequest) {
      policyRequest = fetch((english ? "../" : "") + "bond-policy.json?v=funding1").then(response => {
        if (!response.ok) throw Error("HTTP " + response.status);
        return response.json();
      }).then(data => data.years).catch(error => { policyRequest = undefined; throw error; });
    }
    policyRequest.then(years => {
      if (!panel.isConnected) return;
      const row = years.find(item => item.year === record.year);
      if (!row) throw Error("Missing fiscal year");
      const roundName = i => t(`第${i + 1}次補正`, `Supplement ${i + 1}`);
      const stages = [[t("当初予算","Initial budget"), money(row.initial), "—"]];
      const notes = row.rounds.map((round, i) => {
        const before = i ? row.rounds[i - 1].after : row.initial;
        stages.push([roundName(i), money(round.after), signed(round.after - before)]);
        const contextLabel = round.contextUrl ? t("衆議院の予算審議記録","House of Representatives budget record") : t("国会での財政演説","Finance minister’s address to the Diet");
        return `<li><h4>${roundName(i)}</h4><p>${esc(t(round.ja, round.en))}</p>
          <p class="policy-refs"><a href="${esc(round.contextUrl ?? round.speechUrl)}">${contextLabel} (${esc(round.date)})</a><a href="${esc(round.budgetUrl)}">${t("成立した補正予算書","Enacted supplementary budget")} (PDF)</a></p></li>`;
      }).join("");
      stages.push([t("決算","Outturn"), money(row.actual), signed(row.actual - row.rounds.at(-1).after)]);
      const scope = t("一般会計の歳入に計上した公債金。補正は各回の成立後の予算額、決算は実際の収入額です。","General-account bond proceeds. Each supplement shows the amount budgeted after enactment. The outturn shows the revenue actually recorded.");
      const settlement = row.deficitBondChange == null ? "" : t(`最終補正後の予算から決算までに、特例公債金が${money(-row.deficitBondChange)}兆円減りました。建設公債金は億円単位で予算どおりでした。`,
        `Deficit-financing bond proceeds came in ¥${money(-row.deficitBondChange)} trillion below the final budget. Construction bond proceeds matched the budget to the nearest ¥100 million.`);
      const historical = Boolean(row.settlementDetail);
      const reason = historical ? "" : row.year === 2025
        ? `<p>${t("財務省は、税収・税外収入と使わずに済む歳出の見込みを踏まえ、翌年度6月までに予定していた特例公債3兆円の発行を取りやめたと説明しています。","The Ministry of Finance says that expected tax and non-tax receipts and unspent appropriations allowed it to cancel ¥3 trillion of deficit-financing bonds scheduled for issuance by the following June.")} <a href="https://www.mof.go.jp/public_relations/finance/202607/202607d.html">${t("財務省の説明","Ministry’s account of the decision")}</a></p>`
        : `<p>${t("政府は、出納整理期間に税収や歳出不用の見込みを踏まえて特例公債の発行額を調整すると国会で説明しています。この年度の減額に個々の要因がどれだけ影響したかは未確認です。","The government has explained to the Diet that it adjusts deficit-financing bond issuance during the closing period as estimates of tax receipts and unspent appropriations become clearer. The contribution of each factor to this year’s reduction has not been established.")} <a href="https://kokkai.ndl.go.jp/simple/detail?minId=121114370X00220230309&spkNum=47">${t("制度の説明（参議院）","Government testimony on the process")}</a></p>`;
      panel.innerHTML = `<h2>${t(`${fy(row.year)}の公債金を当初予算から決算までたどる`,`Borrowing from initial budget to outturn in FY${row.year}`)}</h2>
        <p>${scope}</p>${glossary("funding")}${table(unit,[t("段階","Stage"), labels.bonds, t("直前の段階との差","Change from previous stage")],stages,"policy-stages")}
        <h3>${t("補正の財源をどう決めたか","How the government financed each supplement")}</h3><ol class="policy-notes">${notes}</ol>
        <h3>${t("決算で確認できること","What the final accounts show")}</h3>${historical ? settlementBreakdown(row) : `<p>${settlement}</p>`}${reason}
        <p class="policy-refs"><a href="${esc(row.settlementUrl)}">${t("歳入歳出決算","Final accounts")} (PDF)</a>${row.settlementDataUrl ? `<a href="${esc(row.settlementDataUrl)}">${t("歳入決算明細","Detailed final revenue accounts")} (CSV / ZIP)</a>` : ""}</p>
        <details><summary>${t("30年度の当初・最終補正後・決算を見比べる","Compare initial budgets, final budgets and outturns for all 30 years")}</summary>
        ${table(unit,[t("年度","Fiscal year"),t("当初予算","Initial budget"),t("最終補正後","Final budget"),t("決算","Outturn")],years.map(y => [fy(y.year),money(y.initial),money(y.rounds.at(-1).after),money(y.actual)]))}
        <p>${t("億円単位で比べると、公債金の決算額は最終補正後の予算額を24年度で下回り、6年度で同額でした。","At the nearest ¥100 million, actual bond proceeds were below the final budget in 24 years and matched it in six.")}</p>
        <a href="${english ? "../" : ""}bond-policy.json?v=funding1" download="bond-policy.json">${t("補正ごとの金額と出典をダウンロード（JSON）","Download figures and sources for every supplement (JSON)")}</a></details>`;
    }).catch(() => {
      if (!panel.isConnected) return;
      panel.innerHTML = `<p role="alert">${t("補正予算を読み込めませんでした。","The supplementary budgets could not be loaded.")} <button type="button">${t("再読み込み","Try again")}</button></p>`;
      panel.querySelector("button").onclick = () => renderPolicy(host, record);
    });
  }
  function explore(host,years){
    const byYear=new Map(years.map(r=>[r.year,r]));
    const comparable=years.filter(r=>byYear.has(r.year-1));
    if (!comparable.length){
      host.innerHTML=`<p>${t("連続する2年度の決算が必要です。","This analysis requires two consecutive fiscal-year outturns.")}</p>`;
      return;
    }
    const relation=(a,b)=>a===0||b===0?t("横ばいあり","Includes a flat series"):Math.sign(a)===Math.sign(b)?t("同方向","Same direction"):t("逆方向","Opposite directions");
    const records=comparable.map(r=>{
      const before=byYear.get(r.year-1).actual;
      const delta=Object.fromEntries(allKeys.map(k=>[k,r.actual[k]-before[k]]));
      return {r,delta};
    });
    const taxUp=records.filter(s=>s.delta.tax>0);
    const bothUp=taxUp.filter(s=>s.delta.bonds>0).length;
    host.innerHTML=`<p class="acct-lead">${t("税収が伸びた年に、国は国債による資金調達を減らしたのか。一般会計に入った公債金と税収を前年の決算と比べます。","When tax receipts increased, did the government borrow less? Compare taxes and bond proceeds recorded in the General Account with the preceding fiscal year.")}</p>
      <section class="acct-sheet acct-answer"><h2>${fy(years[0].year)}–${fy(years.at(-1).year)}${t("の比較結果"," results")}</h2>
      <p class="acct-finding">${t(`${records.length}組の前年比較で税収が増えたのは${taxUp.length}年度。そのうち、公債金も増えたのは${bothUp}年度です。`,`Of ${records.length} year-on-year comparisons, tax receipts rose in ${taxUp.length}. Bond proceeds also rose in ${bothUp} of those years.`)}</p>

      </section><div class="acct-controls">${select("acct-detail-year",t("内訳を見る年度","Examine one fiscal year"),years.slice().reverse().map(r=>[r.year,fy(r.year)]),years.at(-1).year)}</div><div id="acct-policy"></div><div id="acct-breakdown"></div><section class="acct-section"><h2>${t("年度別の増減","Year-by-year changes")}</h2>${table(unit,[t("年度","FY"),t("税収の増減","Tax change"),t("公債金の増減","Bond proceeds change"),t("増減の向き","Direction of change")],records.map(({r,delta})=>[fy(r.year),signed(delta.tax),signed(delta.bonds),relation(delta.tax,delta.bonds)]))}</section><div id="acct-detail-sources"></div>`;
    function detail(){
      const r=byYear.get(+host.querySelector("#acct-detail-year").value);
      renderPolicy(host.querySelector("#acct-policy"),r);
      const comparison=records.find(item=>item.r.year===r.year);
      if (!comparison){
        host.querySelector("#acct-breakdown").innerHTML=`<p>${t("1996年度は掲載期間の最初の年度です。前年比較は1997年度から掲載しています。","FY1996 is the first year covered. Year-on-year comparisons begin in FY1997.")}</p>`;
        host.querySelector("#acct-detail-sources").innerHTML=sources([r]);
        return;
      }
      const {delta}=comparison;
      const keys=[["spending",1],["balance",1],["tax",-1],["otherRevenue",-1]];
      const caption=t("公債金の変化に対する各項目の寄与（兆円）","Contribution to the change in bond proceeds, ¥tn");
      const uses = delta.spending + delta.balance;
      const receipts = delta.tax + delta.otherRevenue;
      const reading = t(
        `歳出と差引額を合わせた増減は${signed(uses)}兆円、税収とその他歳入を合わせた増減は${signed(receipts)}兆円でした。前者から後者を引いた残りが、公債金の増減（${signed(delta.bonds)}兆円）です。表示額はそれぞれ丸めています。`,
        `Spending and the closing balance together changed by ${signed(uses)} trillion yen. Taxes and other receipts together changed by ${signed(receipts)} trillion yen. Subtracting the second change from the first gives the change in bond proceeds (${signed(delta.bonds)} trillion yen). Displayed amounts are rounded separately.`
      );
      const cap=Math.max(...keys.map(([k])=>Math.abs(delta[k])),1);
      const bars=keys.map(([k,sign])=>{
        const contribution=sign*delta[k];
        return `<li><span>${labels[k]}</span><span class="acct-diverging" aria-hidden="true"><i class="${contribution<0?"acct-left":"acct-right"}" style="width:${48*Math.abs(contribution)/cap}%"></i></span><b>${signed(contribution)}</b></li>`;
      }).join("");
      host.querySelector("#acct-breakdown").innerHTML=`<section class="acct-section"><h2>${t(`${fy(r.year)}の公債金を分解する`,`Decomposing the change in FY${r.year} bond proceeds`)}</h2>
        <p>${t(`${fy(r.year-1)}から税収は${signed(delta.tax)}兆円、公債金は${signed(delta.bonds)}兆円動きました。`,`From FY${r.year-1}, tax receipts changed by ${signed(delta.tax)} trillion yen and bond proceeds by ${signed(delta.bonds)} trillion yen.`)}</p>
        <div class="acct-equation">${t("公債金の増減 ＝ 歳出の増減 ＋ 差引額の増減 − 税収の増減 − その他歳入の増減","Change in bond proceeds = change in spending + change in closing balance − change in tax receipts − change in other revenue")}</div>
        <figure class="acct-bridge"><figcaption>${caption}</figcaption><ul>${bars}</ul><div class="acct-result">${labels.bonds}<b>${signed(delta.bonds)}</b></div></figure>
        <p>${reading}</p>
        <p>${t("税収やその他歳入の増加はマイナス寄与、歳出や差引額の増加はプラス寄与です。この分解が示すのは決算の金額のつながりです。発行に関する政策判断の理由は予算説明等と合わせて読む必要があります。","Higher tax receipts or other revenue contribute negatively. Higher expenditure or a larger closing balance contributes positively. This reconciliation explains how the recorded amounts fit together. Budget documents provide the policy context for borrowing decisions.")}</p>
        <p>${t("ここでいう公債金は一般会計の歳入項目です。借換債の発行を含む国債発行総額は別の集計です。","Bond proceeds here are a General Account revenue item. Total government bond issuance, which also includes refunding bonds, is a separate measure.")}</p>
        ${analysisLink("compare", {basis:"years", from:r.year-1, to:r.year}, t("この2年度の歳入・歳出を比較する","Compare revenue and expenditure for these years"))}</section>`;
      host.querySelector("#acct-detail-sources").innerHTML = sources([byYear.get(r.year-1), r]);
    }
    host.querySelector("#acct-detail-year").addEventListener("change",detail);detail();
  }
  window.showAccounts=function showAccounts(page){
    const render={home,compare,explore, risk:(host,years)=>showFiscalRisk(host,years,{t,fy,money,table})}[page];
    const root=document.getElementById("app");
    root.innerHTML=`<div class="acct-root"><h1>${titles[page]}</h1><div class="acct-body"><p role="status">${t("決算データを読み込んでいます。","Loading the accounts…")}</p></div></div>`;
    const host=root.querySelector(".acct-body");
    if(!request){
      request=fetch((english?"../":"")+"accounts.json?v=30y1").then(response=>{
        if(!response.ok)throw Error("HTTP "+response.status);
        return response.json();
      }).then(data=>{
        if(!Array.isArray(data.years)||!data.years.length)throw Error("Missing accounts");
        return [...data.years].sort((a,b)=>a.year-b.year);
      }).catch(error=>{request=undefined;throw error;});
    }
    return request.then(years=>{
      if (!host.isConnected) return;
      render(host,years);
      host.querySelector(".acct-lead")?.insertAdjacentHTML("afterend", glossary(page));
    }).catch(()=>{
      if(!host.isConnected)return;
      host.innerHTML=`<p role="alert">${t("決算データを読み込めませんでした。","The accounts could not be loaded.")} <button type="button">${t("再読み込み","Try again")}</button></p>`;
      host.querySelector("button").onclick=()=>showAccounts(page);
    });
  };
})();
