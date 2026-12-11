(() => {
  'use strict';
  const CWS_CALC_URL = 'https://chromewebstore.google.com/detail/cpliibcaagfckgnmmgljkdekimkfkcbe?utm_source=website&utm_medium=calculator_cta&utm_campaign=v27_launch';
  const count = key => { try { const name = 'app_' + key; const value = Number(localStorage.getItem(name)) || 0; localStorage.setItem(name, String(value + 1)); } catch (_) {} };
  document.addEventListener('click', event => { if (event.target.closest('a, button')) count('clicks'); });

  const US_STANDARD_TIERS = [[0.25, 3.22], [0.5, 3.40], [0.75, 3.59], [1.0, 3.77], [1.5, 5.40], [2.0, 5.69], [3.0, 6.10]];
  const UK_STANDARD_TIERS = [[0.25, 1.75], [0.5, 2.10], [1.0, 2.90], [2.0, 3.85], [3.0, 4.45]];
  const REFERRAL_MAP = {
    US: { standard: 0.15, electronics: 0.08, grocery: p => (p <= 15 ? 0.08 : 0.15), apparel: 0.17 },
    UK: { standard: 0.153, electronics: 0.0714, grocery: 0.0816, apparel: 0.153 }
  };

  function calcFulfillment(uk, rawWeight) {
    const wtLb = uk ? rawWeight * 2.20462 : rawWeight;
    const tiers = uk ? UK_STANDARD_TIERS : US_STANDARD_TIERS;
    const hit = tiers.find(([maxLb]) => wtLb <= maxLb);
    if (hit) return hit[1];
    return uk ? 4.45 + Math.ceil(wtLb - 3.0) * 0.60 : 6.10 + Math.ceil((wtLb - 3.0) / 0.5) * 0.38;
  }

  function makeKpiCard(label, value, tone = '') {
    const box = document.createElement('div');
    box.className = 'calc-kpi' + (tone ? ' ' + tone : '');
    const lbl = document.createElement('span');
    lbl.className = 'calc-kpi-lbl';
    lbl.textContent = label;
    const val = document.createElement('strong');
    val.className = 'calc-kpi-val';
    val.textContent = value;
    box.append(lbl, val);
    return box;
  }

  document.querySelectorAll('.calculator').forEach(form => {
    const calculate = event => {
      if (event) { event.preventDefault(); if (!form.reportValidity()) return; count('calculations'); }
      const data = new FormData(form), get = key => Number(data.get(key)) || 0;
      const price = Math.max(0, get('price')), cost = Math.max(0, get('cost')), weight = Math.max(0.01, get('weight') || 1);
      const other = Math.max(0, get('inbound')) + Math.max(0, get('prep')) + Math.max(0, get('storage'));
      const targetPct = Math.max(0, get('target')), target = targetPct / 100;
      const uk = data.get('market') === 'UK';
      const category = String(data.get('category') || 'standard');
      const rateEntry = (uk ? REFERRAL_MAP.UK : REFERRAL_MAP.US)[category] ?? (uk ? 0.153 : 0.15);
      const refRate = typeof rateEntry === 'function' ? rateEntry(price) : rateEntry;
      const minRef = uk ? 0.25 : 0.30;
      const referral = price > 0 ? Math.max(minRef, price * refRate) : 0;
      const fba = calcFulfillment(uk, weight);
      const profit = price - referral - fba - cost - other;
      const roi = cost > 0 ? (profit / cost) * 100 : NaN;
      const margin = price > 0 ? (profit / price) * 100 : NaN;
      const maxCost = (price - referral - fba - other) / (1 + target);
      const breakEven = (cost + fba + other) / (1 - refRate);

      const fmt = new Intl.NumberFormat(uk ? 'en-GB' : 'en-US', { style: 'currency', currency: uk ? 'GBP' : 'USD' });
      const money = n => Number.isFinite(n) ? fmt.format(n) : 'N/A';
      const pct = n => Number.isFinite(n) ? n.toFixed(1) + '%' : 'N/A';
      const profitTone = profit < 0 ? 'bad' : (Number.isFinite(roi) && roi >= targetPct ? 'good' : 'warn');

      const grid = document.createElement('div');
      grid.className = 'calc-grid';
      grid.append(
        makeKpiCard('Est. Net Profit', money(profit), profitTone),
        makeKpiCard('Est. ROI', pct(roi), profitTone),
        makeKpiCard('Net Margin', pct(margin)),
        makeKpiCard('Max Buy (' + targetPct + '% ROI)', maxCost < 0 ? 'Unprofitable' : money(maxCost)),
        makeKpiCard('Referral (' + (refRate * 100).toFixed(1).replace(/\.0$/, '') + '%)', money(referral)),
        makeKpiCard('Est. FBA Tier', money(fba)),
        makeKpiCard('Break-Even Price', money(breakEven)),
        makeKpiCard('Inbound + Prep + Stor.', money(other))
      );

      const cta = document.createElement('div');
      cta.className = 'calc-cta-bar';
      const ctaText = document.createElement('span');
      ctaText.textContent = 'Run this automatically on live Amazon listings with 1-click Walmart & eBay sourcing:';
      const ctaLink = document.createElement('a');
      ctaLink.className = 'button';
      ctaLink.href = CWS_CALC_URL;
      ctaLink.textContent = 'Install Free Chrome Extension';
      cta.append(ctaText, ctaLink);

      const output = form.querySelector('output');
      output.replaceChildren(grid, cta);
    };
    form.addEventListener('submit', calculate);
    form.addEventListener('change', () => calculate());
    form.addEventListener('input', () => calculate());
    calculate();
  });
})();
