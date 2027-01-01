// Reconstruct the structured MCP response using only the public household.
// tests/integration/mcp.mjs compares every field for all 143 settings with
// the Swift tool under both supported protocol versions.
globalThis.cumulusExample = function (cap, meal) {
  if (!Number.isInteger(cap) || cap < 0 || cap > 10 || !Number.isInteger(meal) || meal < 0 || meal > 12) {
    throw new RangeError('Outside the example grid');
  }
  const [average, ...effects] = KONTUR_SAMPLE[cap * 13 + meal];
  const args = { category: 'takeaway', monthly_cap: cap, replacement_minor: meal * 100 };
  const request = { method: 'tools/call', params: { name: 'simulate_habit', arguments: args } };
  const target = 15000;
  const purchases = [10, 9, 11];
  // An order cap above the smallest count leaves at least one month
  // unchanged. It can never meet this household's positive savings goal.
  let maxCap = null;
  for (let n = 0; n <= Math.min(...purchases); n++) {
    if (KONTUR_SAMPLE[n * 13 + meal].slice(1).every(amount => amount >= target)) maxCap = n;
  }
  const reply = {
    source: 'fictional_demo',
    status: 'simulated',
    currency: 'EUR',
    scale: 100,
    category: args.category,
    monthly_cap: cap,
    assumed_replacement_each_minor: args.replacement_minor,
    monthly_effect_minor: average,
    test_months: ['2026-09', '2026-10', '2026-11'],
    simulation: purchases.map((count, i) => {
      const omitted = Math.max(0, count - cap);
      const replacement = omitted * args.replacement_minor;
      return {
        purchases: count, omitted,
        avoided_minor: effects[i] + replacement,
        replacement_minor: replacement,
        effect_minor: effects[i]
      };
    }),
    max_cap_hitting_goal_in_all_three: maxCap,
    owner_constraints: { pace: 'balanced', protect: ['sport', 'travel'], target_minor: target },
    accounts: 1,
    accounts_with_observations: [1, 1, 1, 1, 1, 1],
    months: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'],
    months_with_purchases: 6,
    missing_account_months: 0,
    unclassified_in_window: 0,
    excluded: { duplicate_rows: 0, outside_window_rows: 0, pending_rows: 1, review_rows: 0 },
    coverage: 'selected accounts in one currency, completeness not verified',
    method: "Latest three historical months. Avoided costs use the month's average basket, capped by net spending. Negative effects mean higher cost. Standalone scenario only. Never stack with another plan."
  };
  return { request, reply };
};

// Generated with the Cumulus read-only simulate_habit tool on the fictional household.
// Each row is [monthly effect, September, October, November] in euro cents.
// Lookup by order limit * 13 + replacement cost in euros. No network calls.
const KONTUR_SAMPLE = [
  [23840,24550,21340,25630],
  [22840,23550,20440,24530],
  [21840,22550,19540,23430],
  [20840,21550,18640,22330],
  [19840,20550,17740,21230],
  [18840,19550,16840,20130],
  [17840,18550,15940,19030],
  [16840,17550,15040,17930],
  [15840,16550,14140,16830],
  [14840,15550,13240,15730],
  [13840,14550,12340,14630],
  [12840,13550,11440,13530],
  [11840,12550,10540,12430],
  [21454,22095,18968,23300],
  [20554,21195,18168,22300],
  [19654,20295,17368,21300],
  [18754,19395,16568,20300],
  [17854,18495,15768,19300],
  [16954,17595,14968,18300],
  [16054,16695,14168,17300],
  [15154,15795,13368,16300],
  [14254,14895,12568,15300],
  [13354,13995,11768,14300],
  [12454,13095,10968,13300],
  [11554,12195,10168,12300],
  [10654,11295,9368,11300],
  [19069,19640,16597,20970],
  [18269,18840,15897,20070],
  [17469,18040,15197,19170],
  [16669,17240,14497,18270],
  [15869,16440,13797,17370],
  [15069,15640,13097,16470],
  [14269,14840,12397,15570],
  [13469,14040,11697,14670],
  [12669,13240,10997,13770],
  [11869,12440,10297,12870],
  [11069,11640,9597,11970],
  [10269,10840,8897,11070],
  [9469,10040,8197,10170],
  [16683,17185,14226,18640],
  [15983,16485,13626,17840],
  [15283,15785,13026,17040],
  [14583,15085,12426,16240],
  [13883,14385,11826,15440],
  [13183,13685,11226,14640],
  [12483,12985,10626,13840],
  [11783,12285,10026,13040],
  [11083,11585,9426,12240],
  [10383,10885,8826,11440],
  [9683,10185,8226,10640],
  [8983,9485,7626,9840],
  [8283,8785,7026,9040],
  [14298,14730,11855,16310],
  [13698,14130,11355,15610],
  [13098,13530,10855,14910],
  [12498,12930,10355,14210],
  [11898,12330,9855,13510],
  [11298,11730,9355,12810],
  [10698,11130,8855,12110],
  [10098,10530,8355,11410],
  [9498,9930,7855,10710],
  [8898,9330,7355,10010],
  [8298,8730,6855,9310],
  [7698,8130,6355,8610],
  [7098,7530,5855,7910],
  [11913,12275,9484,13980],
  [11413,11775,9084,13380],
  [10913,11275,8684,12780],
  [10413,10775,8284,12180],
  [9913,10275,7884,11580],
  [9413,9775,7484,10980],
  [8913,9275,7084,10380],
  [8413,8775,6684,9780],
  [7913,8275,6284,9180],
  [7413,7775,5884,8580],
  [6913,7275,5484,7980],
  [6413,6775,5084,7380],
  [5913,6275,4684,6780],
  [9527,9820,7113,11650],
  [9127,9420,6813,11150],
  [8727,9020,6513,10650],
  [8327,8620,6213,10150],
  [7927,8220,5913,9650],
  [7527,7820,5613,9150],
  [7127,7420,5313,8650],
  [6727,7020,5013,8150],
  [6327,6620,4713,7650],
  [5927,6220,4413,7150],
  [5527,5820,4113,6650],
  [5127,5420,3813,6150],
  [4727,5020,3513,5650],
  [7142,7365,4742,9320],
  [6842,7065,4542,8920],
  [6542,6765,4342,8520],
  [6242,6465,4142,8120],
  [5942,6165,3942,7720],
  [5642,5865,3742,7320],
  [5342,5565,3542,6920],
  [5042,5265,3342,6520],
  [4742,4965,3142,6120],
  [4442,4665,2942,5720],
  [4142,4365,2742,5320],
  [3842,4065,2542,4920],
  [3542,3765,2342,4520],
  [4757,4910,2371,6990],
  [4557,4710,2271,6690],
  [4357,4510,2171,6390],
  [4157,4310,2071,6090],
  [3957,4110,1971,5790],
  [3757,3910,1871,5490],
  [3557,3710,1771,5190],
  [3357,3510,1671,4890],
  [3157,3310,1571,4590],
  [2957,3110,1471,4290],
  [2757,2910,1371,3990],
  [2557,2710,1271,3690],
  [2357,2510,1171,3390],
  [2371,2455,0,4660],
  [2271,2355,0,4460],
  [2171,2255,0,4260],
  [2071,2155,0,4060],
  [1971,2055,0,3860],
  [1871,1955,0,3660],
  [1771,1855,0,3460],
  [1671,1755,0,3260],
  [1571,1655,0,3060],
  [1471,1555,0,2860],
  [1371,1455,0,2660],
  [1271,1355,0,2460],
  [1171,1255,0,2260],
  [776,0,0,2330],
  [743,0,0,2230],
  [710,0,0,2130],
  [676,0,0,2030],
  [643,0,0,1930],
  [610,0,0,1830],
  [576,0,0,1730],
  [543,0,0,1630],
  [510,0,0,1530],
  [476,0,0,1430],
  [443,0,0,1330],
  [410,0,0,1230],
  [376,0,0,1130]
];

// The only source for the landing page is the fictional household.
// The integration suite checks these response fields against --agent-demo.
// The session-specific revision and timestamp are deliberately omitted.
globalThis.cumulusBoardDemo = function (language) {
  const draft = language === 'de' ? {"id":"weekly-review","if_revision":"new","currency":"EUR","title":"Mehr Spielraum im Monat","blocks":[{"kind":"note","text":"Betrachte Lieferdienste und Lebensmittel zusammen. Weniger Bestellungen helfen nur, wenn du insgesamt weniger ausgibst."},{"kind":"budget","category":"takeaway","amount_minor":15000,"start_month":"2026-09"},{"kind":"trend","measure":"spending","category":"groceries"},{"kind":"metric","measure":"margin"},{"kind":"action","text":"Koche diese Woche an einem weiteren Abend selbst. Sport und Reisen bleiben wie gewohnt."},{"kind":"savings","amount_minor":75000,"start_month":"2026-09"},{"kind":"breakdown"}]} : {"id":"weekly-review","if_revision":"new","currency":"EUR","title":"A little more room each month","blocks":[{"kind":"note","text":"Look at delivery costs alongside groceries. A lower delivery bill only helps if total spending goes down too."},{"kind":"budget","category":"takeaway","amount_minor":15000,"start_month":"2026-09"},{"kind":"trend","measure":"spending","category":"groceries"},{"kind":"metric","measure":"margin"},{"kind":"action","text":"Cook one more dinner at home this week. Keep sports and travel unchanged."},{"kind":"savings","amount_minor":75000,"start_month":"2026-09"},{"kind":"breakdown"}]};
  const budget = {"amount_minor":15000,"category":"takeaway","index":1,"kind":"budget","observations":[{"actual_minor":16960,"month":"2026-06","status":"before_start"},{"actual_minor":20880,"month":"2026-07","status":"before_start"},{"actual_minor":19200,"month":"2026-08","status":"before_start"},{"actual_minor":24550,"headroom_minor":-9550,"month":"2026-09","status":"missed"},{"actual_minor":21340,"headroom_minor":-6340,"month":"2026-10","status":"missed"},{"actual_minor":25630,"month":"2026-11","status":"pending"}],"start_month":"2026-09"};
  const tool = (name, args) => ({ method: 'tools/call', params: { name, arguments: args } });
  const scope = { source: 'fictional_demo', scope: 'memory_only', currency: 'EUR', scale: 100 };
  return [
    cumulusExample(4, 6),
    {
      request: tool('publish_dashboard', draft),
      reply: { ...scope, id: draft.id, status: 'saved_for_this_session' }
    },
    {
      request: tool('dashboard_progress', { id: draft.id }),
      reply: { ...scope, dashboard: { id: draft.id, title: draft.title, blocks: [budget] } }
    }
  ];
};
