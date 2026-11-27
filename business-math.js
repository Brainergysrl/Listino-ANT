/* Scenari gestionali a prezzi costanti, importi in euro IVA esclusa. */
(function (root) {
  'use strict';
  const finite = (v, min = 0, max = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  function parseDecimal(text, allowNegative = false) {
    const s = String(text).trim();
    return (allowNegative ? /^-?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/ : /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/).test(s) ? Number(s.replace(',', '.')) : null;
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
    for (const key of ['investment', 'consumption', 'price']) if (!finite(p[key])) throw new RangeError(key);
    if (!finite(p.savingPercent, 0, 100) || !finite(p.discountRate, 0, 100) || ![5, 10, 20].includes(p.horizon)) throw new RangeError('Ipotesi non valide');
    const growth = p.energyGrowth ?? 0;
    if (!finite(growth, -99, 100)) throw new RangeError('Variazione energia non valida');
    const tax = p.tax ? taxSchedule(p.tax, p.horizon) : null;
    if (p.tax && p.tax.eligible > p.investment) throw new RangeError('Base agevolabile superiore all’investimento');
    const energy = p.consumption * p.savingPercent / 100;
    const gross = energy * p.price;
    let base = -p.investment, withTax = base, npvBase = base, npvTax = base;
    let paybackBase = p.investment === 0 ? 0 : null, paybackTax = paybackBase;
    const rows = [{ year: 0, price: 0, energy: 0, gross: 0, costs: 0, net: -p.investment, tax: 0, base, withTax }];
    for (let year = 1; year <= p.horizon; year++) {
      const price = p.price * (1 + growth / 100) ** (year - 1);
      const annualGross = energy * price;
      const costs = 0; // Installazione/manutenzione escluse dal perimetro; cloud solo anticipato.
      const net = annualGross;
      const bonus = tax?.annual[year] ?? 0;
      base += net; withTax += net + bonus;
      npvBase += net / (1 + p.discountRate / 100) ** year;
      npvTax += (net + bonus) / (1 + p.discountRate / 100) ** year;
      // Rientro rilevato a fine esercizio; nessun incentivo anticipato al tempo zero.
      if (paybackBase === null && base >= 0) paybackBase = year;
      if (paybackTax === null && withTax >= 0) paybackTax = year;
      rows.push({ year, price, energy, gross: annualGross, costs, net, tax: bonus, base, withTax });
    }
    const irrBase = internalRate(rows.map(row => row.net));
    const irrTax = tax ? internalRate(rows.map(row => row.net + row.tax)) : null;
    return { horizon: p.horizon, energyGrowth: growth, discountRate: p.discountRate, irrBase, irrTax, energy, gross, rows, tax, paybackBase, paybackTax: tax ? paybackTax : null, npvBase, npvTax: tax ? npvTax : null };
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
  function suggestedEligible(rows, quotedTransport = null) {
    const ant = rows.find(row => row.key === 'ant')?.cents;
    const cloud = rows.find(row => row.key === 'cloud')?.cents;
    const transport = rows.find(row => row.key === 'transport')?.cents;
    if (!Number.isSafeInteger(ant) || ant < 0 || !Number.isSafeInteger(cloud) || cloud < 0) return null;
    if (Number.isSafeInteger(transport) && transport >= 0) return (ant + cloud + transport) / 100;
    const missing = rows.filter(row => row.cents === null);
    if (missing.length === 1 && missing[0].key === 'transport' && finite(quotedTransport)) return (ant + cloud) / 100 + quotedTransport;
    return null;
  }
  function netPresentValue(flows, rate) {
    if (!Array.isArray(flows) || !flows.length || !flows.every(v => typeof v === 'number' && Number.isFinite(v)) || !finite(rate, -0.999999999, 1e12)) throw new RangeError('Flussi o tasso non validi');
    return flows.reduce((sum, flow, i) => sum + flow / (1 + rate) ** i, 0);
  }
  function internalRate(flows) {
    if (!Array.isArray(flows) || flows.length < 2 || !flows.every(v => typeof v === 'number' && Number.isFinite(v))) throw new RangeError('Flussi non validi');
    // Modello convenzionale: esborso iniziale negativo, soli flussi successivi non negativi.
    if (flows[0] >= 0 || flows.slice(1).some(v => v < 0) || !flows.slice(1).some(v => v > 0)) return null;
    let low = -0.999999999, high = 1;
    while (netPresentValue(flows, high) > 0 && high < 1e9) high *= 2;
    if (netPresentValue(flows, high) > 0) return null;
    for (let i = 0; i < 180; i++) {
      const mid = (low + high) / 2;
      if (netPresentValue(flows, mid) > 0) low = mid; else high = mid;
    }
    return (low + high) / 2;
  }
  function profitability(plan, includeTax = false) {
    const npv = includeTax && plan.tax ? plan.npvTax : plan.npvBase;
    const irr = includeTax && plan.tax ? plan.irrTax : plan.irrBase;
    if (Math.abs(npv) < .01) return { code: 'balanced', title: 'In equilibrio nello scenario', npv, irr };
    if (irr === null) return { code: npv > 0 ? 'undefined' : 'unfavourable', title: npv > 0 ? 'VAN positivo; TIR non definibile' : 'Non profittevole nello scenario', npv, irr };
    const favourable = npv > 0 && irr > plan.discountRate / 100;
    return { code: favourable ? 'favourable' : 'unfavourable', title: favourable ? 'Profittevole nello scenario' : 'Non profittevole nello scenario', npv, irr };
  }
  const api = { netPresentValue, internalRate, profitability, estimateSaving, compareProjects, suggestedEligible, parseDecimal, extraDeduction, taxSchedule, project };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ANTBusinessMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
