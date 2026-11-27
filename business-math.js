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
  function taxSchedule({ eligible, prior, taxRate, coefficient, startYear }, horizon = 20) {
    if (![5, 10, 20].includes(horizon)) throw new RangeError('Orizzonte non valido');
    if (!finite(eligible) || !finite(prior) || !finite(taxRate, 0, 100) || !finite(coefficient, 0.01, 100) || !Number.isInteger(startYear) || startYear < 1 || startYear > 20) throw new RangeError('Ipotesi fiscali non valide');
    const deduction = extraDeduction(eligible, prior);
    const benefit = deduction * taxRate / 100;
    let remaining = 1;
    const annual = Array(horizon + 1).fill(0);
    for (let year = startYear; year <= horizon && remaining > 1e-10; year++) {
      const share = Math.min(remaining, coefficient / 100 * (year === startYear ? 0.5 : 1));
      annual[year] = benefit * share;
      remaining -= share;
    }
    return { deduction, benefit, annual, inHorizon: annual.reduce((a, b) => a + b, 0), remaining: benefit * Math.max(0, remaining) };
  }
  function project(p) {
    for (const key of ['investment', 'consumption', 'price', 'maintenance']) if (!finite(p[key])) throw new RangeError(key);
    if (!finite(p.savingPercent, 0, 100) || !finite(p.discountRate, 0, 100) || ![5, 10, 20].includes(p.horizon)) throw new RangeError('Ipotesi non valide');
    const tax = p.tax ? taxSchedule(p.tax, p.horizon) : null;
    if (p.tax && p.tax.eligible > p.investment) throw new RangeError('Base agevolabile superiore all’investimento');
    const energy = p.consumption * p.savingPercent / 100;
    const gross = energy * p.price;
    let base = -p.investment, withTax = base, npvBase = base, npvTax = base;
    let paybackBase = p.investment === 0 ? 0 : null, paybackTax = paybackBase;
    const rows = [{ year: 0, energy: 0, gross: 0, costs: 0, net: -p.investment, tax: 0, base, withTax }];
    for (let year = 1; year <= p.horizon; year++) {
      const costs = p.maintenance; // Il cloud acquistato è già nell’investimento iniziale; nessun rinnovo.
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
    return { horizon: p.horizon, energy, gross, rows, tax, paybackBase, paybackTax: tax ? paybackTax : null, npvBase, npvTax: tax ? npvTax : null };
  }
  function estimateSaving(factor) {
    if (!finite(factor, Number.MIN_VALUE, 1)) throw new RangeError('FP di bolletta non valido: deve essere maggiore di zero e non superiore a uno');
    const lossShare = 0.20, target = 0.99;
    // Forma stabile di 1 - (0,8 + 0,2/target²) / (0,8 + 0,2/factor²).
    // Se FP è già >= obiettivo, nessun risparmio è attribuito a questo modello.
    return Math.max(0, 100 * lossShare * (1 - (factor / target) ** 2) / (lossShare + (1 - lossShare) * factor ** 2));
  }
  function compareProjects(input, factor, line) {
    if (!['Lite', 'Industry', 'PRO'].includes(line)) throw new RangeError('Linea non valida');
    const savingPercent = estimateSaving(factor);
    const referencePercent = line === 'PRO' ? 14 : 10;
    return {
      savingPercent, referencePercent, factor, target: 0.99, lossShare: 0.20,
      model: project({ ...input, savingPercent }),
      reference: project({ ...input, savingPercent: referencePercent })
    };
  }
  function suggestedEligible(rows) {
    const ant = rows.find(row => row.key === 'ant')?.cents;
    const cloud = rows.find(row => row.key === 'cloud')?.cents;
    if (!Number.isSafeInteger(ant) || ant < 0 || !Number.isSafeInteger(cloud) || cloud < 0) return null;
    return (ant + cloud) / 100;
  }
  const api = { estimateSaving, compareProjects, suggestedEligible, parseDecimal, extraDeduction, taxSchedule, project };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ANTBusinessMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
