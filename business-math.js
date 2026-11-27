/* Scenari gestionali a prezzi costanti, importi in euro IVA esclusa. */
(function (root) {
  'use strict';
  const finite = (v, min = 0, max = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  function parseDecimal(text) {
    const s = String(text).trim();
    return /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s) ? Number(s.replace(',', '.')) : null;
  }
  function upliftTotal(cost) {
    return Math.min(cost, 2500000) * 1.8 + Math.max(0, Math.min(cost, 10000000) - 2500000) + Math.max(0, Math.min(cost, 20000000) - 10000000) * 0.5;
  }
  function extraDeduction(cost, prior = 0) {
    if (!finite(cost) || !finite(prior)) throw new RangeError('Base fiscale non valida');
    return upliftTotal(prior + cost) - upliftTotal(prior);
  }
  function taxSchedule({ eligible, prior, taxRate, coefficient, startYear }) {
    if (!finite(eligible) || !finite(prior) || !finite(taxRate, 0, 100) || !finite(coefficient, 0.01, 100) || !Number.isInteger(startYear) || startYear < 1 || startYear > 20) throw new RangeError('Ipotesi fiscali non valide');
    const deduction = extraDeduction(eligible, prior);
    const benefit = deduction * taxRate / 100;
    let remaining = 1;
    const annual = Array(21).fill(0);
    for (let year = startYear; year <= 20 && remaining > 1e-10; year++) {
      const share = Math.min(remaining, coefficient / 100 * (year === startYear ? 0.5 : 1));
      annual[year] = benefit * share;
      remaining -= share;
    }
    return { deduction, benefit, annual, inHorizon: annual.reduce((a, b) => a + b, 0), remaining: benefit * Math.max(0, remaining) };
  }
  function project(p) {
    for (const key of ['investment', 'consumption', 'price', 'maintenance', 'cloudRenewal']) if (!finite(p[key])) throw new RangeError(key);
    if (!finite(p.savingPercent, 0, 100) || !finite(p.discountRate, 0, 100) || !Number.isInteger(p.cloudYears) || p.cloudYears < 1 || p.cloudYears > 5) throw new RangeError('Ipotesi non valide');
    const tax = p.tax ? taxSchedule(p.tax) : null;
    if (p.tax && p.tax.eligible > p.investment) throw new RangeError('Base agevolabile superiore all’investimento');
    const energy = p.consumption * p.savingPercent / 100;
    const gross = energy * p.price;
    let base = -p.investment, withTax = base, npvBase = base, npvTax = base;
    let paybackBase = p.investment === 0 ? 0 : null, paybackTax = paybackBase;
    const rows = [{ year: 0, energy: 0, gross: 0, costs: 0, net: -p.investment, tax: 0, base, withTax }];
    for (let year = 1; year <= 20; year++) {
      const costs = p.maintenance + (year > p.cloudYears ? p.cloudRenewal : 0);
      const net = gross - costs;
      const bonus = tax?.annual[year] ?? 0;
      base += net; withTax += net + bonus;
      npvBase += net / (1 + p.discountRate / 100) ** year;
      npvTax += (net + bonus) / (1 + p.discountRate / 100) ** year;
      // Rientro rilevato a fine esercizio; nessun incentivo anticipato al tempo zero.
      if (paybackBase === null && base >= 0) paybackBase = year;
      if (paybackTax === null && withTax >= 0) paybackTax = year;
      rows.push({ year, energy, gross, costs, net, tax: bonus, base, withTax });
    }
    return { energy, gross, rows, tax, paybackBase, paybackTax: tax ? paybackTax : null, npvBase, npvTax: tax ? npvTax : null };
  }
  const api = { parseDecimal, extraDeduction, taxSchedule, project };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ANTBusinessMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
