(() => {
  'use strict';
  const count = key => { try { const name = 'app_' + key; const value = Number(localStorage.getItem(name)) || 0; localStorage.setItem(name, String(value + 1)); } catch (_) {} };
  document.addEventListener('click', event => { if (event.target.closest('a, button')) count('clicks'); });
  document.querySelectorAll('.calculator').forEach(form => {
    const calculate = event => {
      if (event) { event.preventDefault(); if (!form.reportValidity()) return; count('calculations'); }
      const data = new FormData(form), get = key => Number(data.get(key));
      const price = get('price'), cost = get('cost'), weight = get('weight'), other = get('inbound') + get('prep') + get('storage'), target = get('target') / 100;
      const uk = data.get('market') === 'UK';
      // Illustrative standard-size tiers, not Amazon's current fee schedule.
      const tiers = uk ? [[0.15, 2.70], [0.4, 2.90], [0.9, 3.30], [1.4, 3.75], [Infinity, 4.50]] : [[0.25, 3.06], [0.5, 3.22], [0.75, 3.40], [1, 3.65], [2, 4.55], [3, 5.45], [Infinity, 6.40]];
      const fba = tiers.find(tier => weight <= tier[0])[1], referral = price * .15, profit = price - referral - fba - cost - other;
      const currency = new Intl.NumberFormat(uk ? 'en-GB' : 'en-US', {style:'currency', currency:uk ? 'GBP' : 'USD'});
      const money = n => currency.format(n), pct = n => Number.isFinite(n) ? n.toFixed(1) + '%' : 'N/A';
      const maxCost = (price - referral - fba - other) / (1 + target);
      const rows = [['Referral fee (estimated)', money(referral)], ['FBA fulfillment (estimated)', money(fba)], ['Net profit (estimated)', money(profit)], ['ROI (estimated)', pct(cost ? profit / cost * 100 : NaN)], ['Margin (estimated)', pct(price ? profit / price * 100 : NaN)], ['Break-even price (estimated)', money((cost + fba + other) / .85)], ['Max buy cost for target ROI (estimated)', maxCost < 0 ? 'No non-negative buy cost meets target' : money(maxCost)]];
      const output = form.querySelector('output'); output.replaceChildren(...rows.map(([label,value]) => { const row = document.createElement('div'); row.textContent = label + ': ' + value; return row; }));
    };
    form.addEventListener('submit', calculate); form.addEventListener('change', () => calculate()); calculate();
  });
})();
