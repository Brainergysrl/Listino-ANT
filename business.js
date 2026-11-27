(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const M = window.ANTBusinessMath;
  const num = v => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: true }).format(v);
  const eur = v => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, useGrouping: true }).format(v);
  const yearText = v => v === null ? `Oltre ${$('bp-horizon').value} anni` : v === 0 ? 'Anno 0' : `Anno ${v}`;
  let selected = null, selectionKey = '', quoteKey = '', eligibleAuto = true, lastPlan = null;
  const panel = $('business-plan');
  function number(id, errors, label, min = 0, max = 1e12, optional = false) {
    const input = $(id);
    const value = M.parseDecimal(input.value);
    const blank = input.value.trim() === '';
    const valid = (optional && blank) || (value !== null && value >= min && value <= max);
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) errors.push(label);
    return value;
  }
  function resetResults() {
    for (const id of ['bp-energy', 'bp-gross', 'bp-investment', 'bp-payback-base', 'bp-payback-tax', 'bp-tax-total']) $(id).textContent = '—';
    for (const id of ['bp-energy-note', 'bp-investment-note', 'bp-tax-note']) $(id).textContent = '';
    $('bp-results').hidden = true;
    $('bp-kpis').hidden = true;
    $('bp-print').disabled = true;
    lastPlan = null;
    $('bp-assumptions').textContent = '';
    $('bp-rows').replaceChildren(); $('bp-sensitivity').replaceChildren(); $('bp-chart-content').replaceChildren();
  }
  function setStatus(text, complete = false) {
    $('bp-status').textContent = text;
    $('bp-status').classList.toggle('complete', complete);
  }
  function syncFields() {
    const manufacturer = $('bp-saving-mode').value === 'manufacturer';
    $('bp-saving').disabled = manufacturer;
    if (manufacturer && selected) $('bp-saving').value = selected.pro ? '14' : '10';
    $('bp-tax-fields').hidden = !$('bp-tax-enabled').checked;
    $('bp-custom-coefficient-wrap').hidden = $('bp-coefficient').value !== 'custom';
  }
  function invalidate() {
    syncFields();
    $('bp-horizon-heading').textContent = `DATI PER UN PIANO DI ${$('bp-horizon').value} ANNI`;
    resetResults();
    setStatus('Compila o verifica i dati e premi “Calcola business plan” per generare il piano aggiornato.');
  }
  function generate() {
    resetResults();
    if (!selected) { setStatus('Seleziona una configurazione valida per elaborare il piano.'); return; }
    const errors = [], taxErrors = [];
    const consumption = number('bp-kwh', errors, 'prelievo annuo', 0);
    number('bp-cosphi', errors, 'cosphi (0–1)', 0, 1);
    const price = number('bp-price', errors, 'costo energia');
    const manufacturer = $('bp-saving-mode').value === 'manufacturer';
    $('bp-saving').disabled = manufacturer;
    if (manufacturer) $('bp-saving').value = selected.pro ? '14' : '10';
    const savingPercent = number('bp-saving', errors, 'risparmio (0–100%)', 0, 100);
    const install = number('bp-install', errors, 'installazione', 0, 1e12, true);
    const hasMissing = selected.missing.length > 0;
    const quotes = hasMissing ? number('bp-quotes', errors, 'voci da quotare', 0, 1e12, true) : 0;
    const maintenance = number('bp-maintenance', errors, 'costi annui');
    const horizon = Number($('bp-horizon').value);
    const discountRate = number('bp-discount', errors, 'tasso di attualizzazione (0–100%)', 0, 100);
    const taxOn = $('bp-tax-enabled').checked;
    $('bp-tax-fields').hidden = !taxOn;
    const customCoefficient = $('bp-coefficient').value === 'custom';
    $('bp-custom-coefficient-wrap').hidden = !customCoefficient;
    if (errors.length) { setStatus(`Correggi o completa: ${errors.join(', ')}. Usa numeri senza separatori delle migliaia, con virgola o punto decimale.`); return; }
    const partial = [];
    if (install === null) partial.push('installazione da definire');
    if (hasMissing && quotes === null) partial.push(`voci da quotare: ${selected.missing.join(', ')}`);
    const investment = selected.subtotal / 100 + (install ?? 0) + (quotes ?? 0);
    let tax = null;
    if (taxOn) {
      const eligible = number('bp-eligible', taxErrors, 'costo agevolabile', 0, investment);
      const prior = number('bp-prior', taxErrors, 'altri investimenti');
      const taxRate = number('bp-tax-rate', taxErrors, 'aliquota fiscale (0–100%)', 0, 100);
      const coefficient = customCoefficient ? number('bp-custom-coefficient', taxErrors, 'coefficiente (maggiore di 0, massimo 100%)', 0.01, 100) : Number($('bp-coefficient').value);
      if (!taxErrors.length) tax = { eligible, prior, taxRate, coefficient, startYear: Number($('bp-tax-start').value) };
    }
    const input = { investment, consumption, price, savingPercent, maintenance, discountRate, horizon, tax };
    const plan = M.project(input);
    lastPlan = plan;
    $('bp-horizon-heading').textContent = `ORIZZONTE ${horizon} ANNI`;
    $('bp-tax-period').textContent = `Beneficio fiscale aggiuntivo nei ${horizon} anni`;
    $('bp-balance-base-label').textContent = `Saldo a ${horizon} anni · solo risparmi`;
    $('bp-balance-tax-label').textContent = `Saldo a ${horizon} anni · con incentivo`;
    $('bp-table-heading').textContent = `Prospetto annuale completo · ${horizon} anni`;
    $('bp-chart-note').textContent = `Anno 0: acquisto. Anni 1–${horizon}: risparmi al netto dei costi di gestione, con e senza beneficio fiscale.`;
    $('bp-svg-title').textContent = `Proiezione del saldo cumulato su ${horizon} anni`;
    $('bp-assumptions').textContent = `Ipotesi: ${num(consumption)} kWh/anno · cosphi ${$('bp-cosphi').value} · ${num(price)} €/kWh · risparmio ${num(savingPercent)}%${tax ? ` · aliquota fiscale ${num(tax.taxRate)}% · coefficiente ${num(tax.coefficient)}% · beneficio dall’anno ${tax.startYear}` : ''}.`;
    $('bp-energy').textContent = `${num(plan.energy)} kWh`;
    $('bp-energy-note').textContent = `${num(savingPercent)}% di ${num(consumption)} kWh/anno · ${manufacturer ? 'media dichiarata' : 'ipotesi personalizzata'}.`;
    $('bp-gross').textContent = eur(plan.gross);
    $('bp-investment').textContent = eur(investment);
    $('bp-investment-note').textContent = partial.length ? 'Provvisorio: solo costi noti, voci mancanti escluse.' : 'Configurazione + costi iniziali inseriti. IVA esclusa.';
    $('bp-payback-base').textContent = yearText(plan.paybackBase);
    $('bp-payback-tax').textContent = tax ? yearText(plan.paybackTax) : taxOn ? 'Da completare' : 'Non simulato';
    $('bp-tax-total').textContent = tax ? eur(plan.tax.inHorizon) : taxOn ? 'Da completare' : 'Non simulato';
    $('bp-tax-note').textContent = tax ? `Maggiorazione deducibile: ${eur(plan.tax.deduction)}. Beneficio totale teorico: ${eur(plan.tax.benefit)}.${plan.tax.remaining > 0.01 ? ` Oltre l’orizzonte: ${eur(plan.tax.remaining)}.` : ''}` : 'Attiva e completa le ipotesi fiscali per confrontare i due scenari.';
    let message = partial.length ? `Piano provvisorio sui costi noti: ${partial.join('; ')}. Rientro e saldi dovranno essere aggiornati con le quotazioni.` : 'Piano calcolato con i costi inseriti e le ipotesi dichiarate.';
    if (taxErrors.length) message += ` Scenario fiscale da completare: ${taxErrors.join(', ')}; la base agevolabile deve essere entro l’investimento.`;
    if (tax) message += ' Beneficio fiscale ipotetico, subordinato ad ammissibilità e piena capienza fiscale.';
    setStatus(message, !partial.length && !taxErrors.length);
    $('bp-balance-base').textContent = eur(plan.rows[horizon].base);
    $('bp-balance-tax').textContent = tax ? eur(plan.rows[horizon].withTax) : 'Non simulato';
    $('bp-npv-base').textContent = `${eur(plan.npvBase)} · tasso ${num(discountRate)}%`;
    $('bp-npv-tax').textContent = tax ? `${eur(plan.npvTax)} · tasso ${num(discountRate)}%` : 'Non simulato';
    for (const row of plan.rows) {
      const tr = document.createElement('tr');
      const values = [row.year, num(row.energy), eur(row.gross), eur(row.costs), eur(row.net), tax ? eur(row.tax) : '—', eur(row.base), tax ? eur(row.withTax) : '—'];
      values.forEach(value => { const td = document.createElement('td'); td.textContent = value; tr.append(td); });
      $('bp-rows').append(tr);
    }
    for (const [label, scale] of [['Ridotto', .7], ['Selezionato', 1], ['Elevato', 1.3]]) {
      const rate = Math.min(100, savingPercent * scale), scenario = M.project({ ...input, savingPercent: rate });
      const tr = document.createElement('tr');
      [label, `${num(rate)}%`, num(scenario.energy), eur(scenario.gross), yearText(scenario.paybackBase), tax ? yearText(scenario.paybackTax) : '—'].forEach(value => { const td = document.createElement('td'); td.textContent = value; tr.append(td); });
      $('bp-sensitivity').append(tr);
    }
    $('bp-kpis').hidden = false;
    $('bp-print').disabled = false;
    $('bp-results').hidden = false;
    drawChart(plan);
    return true;
  }
  function drawChart(plan) {
    const svg = $('bp-chart');
    const width = Math.max(280, svg.getBoundingClientRect().width || 960), height = width < 500 ? 300 : 360;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const left = 68, right = width - 14, top = 20, bottom = height - 42;
    const values = plan.rows.flatMap(row => plan.tax ? [row.base, row.withTax] : [row.base]);
    let low = Math.min(0, ...values), high = Math.max(0, ...values);
    if (high === low) high = low + 1;
    const padding = (high - low) * .08; low -= padding; high += padding;
    const x = year => left + year / plan.horizon * (right - left), y = value => bottom - (value - low) / (high - low) * (bottom - top);
    const g = $('bp-chart-content'); g.replaceChildren();
    function add(tag, attrs, text) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      if (text !== undefined) node.textContent = text;
      g.append(node); return node;
    }
    const textAttrs = { fill: '#69737c', 'font-size': 10, 'font-family': 'Arial, sans-serif' };
    for (let i = 0; i <= 4; i++) {
      const value = low + (high - low) * i / 4;
      add('line', { x1: left, x2: right, y1: y(value), y2: y(value), stroke: '#dde2e5' });
      add('text', { ...textAttrs, x: left - 8, y: y(value) + 3, 'text-anchor': 'end' }, `${num(value / 1000)}k €`);
    }
    add('line', { x1: left, x2: right, y1: y(0), y2: y(0), stroke: '#87939a', 'stroke-dasharray': '4 4' });
    for (const year of (plan.horizon === 5 ? [0, 1, 2, 3, 4, 5] : plan.horizon === 10 ? [0, 2, 4, 6, 8, 10] : [0, 5, 10, 15, 20])) add('text', { ...textAttrs, x: x(year), y: bottom + 20, 'text-anchor': 'middle' }, String(year));
    add('text', { ...textAttrs, x: (left + right) / 2, y: height - 5, 'text-anchor': 'middle' }, 'Anni');
    for (const [key, color] of plan.tax ? [['base', '#0078ce'], ['withTax', '#008b73']] : [['base', '#0078ce']]) {
      const d = plan.rows.map((row, i) => `${i ? 'L' : 'M'}${x(row.year)},${y(row[key])}`).join(' ');
      add('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.5, 'data-series': key });
      const payback = key === 'base' ? plan.paybackBase : plan.paybackTax;
      if (payback !== null) add('circle', { cx: x(payback), cy: y(plan.rows[payback][key]), r: 4, fill: color });
    }
    $('bp-tax-legend').hidden = !plan.tax;
    $('bp-svg-desc').textContent = `Saldo iniziale ${eur(plan.rows[0].base)}. Saldo operativo al termine di ${plan.horizon} anni ${eur(plan.rows[plan.horizon].base)}.${plan.tax ? ` Con incentivo ipotetico ${eur(plan.rows[plan.horizon].withTax)}.` : ''} I dati sono disponibili nel prospetto annuale.`;
  }
  document.addEventListener('ant:configuration', event => {
    selected = event.detail;
    if (!selected) { invalidate(); return; }
    const key = `${selected.line}/${selected.power}/${$('years').value}`;
    if (key !== selectionKey) eligibleAuto = true;
    selectionKey = key;
    if (eligibleAuto) $('bp-eligible').value = M.suggestedEligible(selected.rows) === null ? '' : String(M.suggestedEligible(selected.rows));
    const missingKey = selected.rows.filter(r => r.cents === null).map(r => `${selected.line}/${selected.power}:${r.key}:${r.label}`).join('|');
    if (missingKey !== quoteKey) $('bp-quotes').value = '';
    quoteKey = missingKey;
    $('bp-model').textContent = `ANT ${selected.line} · ${num(selected.power)} kVA · ${$('cabinet').value} · ${$('years').value} ${$('years').value === '1' ? 'anno' : 'anni'} cloud acquistati.`;
    $('bp-config-cost').textContent = `${eur(selected.subtotal / 100)}${selected.total === null ? ' · importo parziale' : ''}`;
    $('bp-quotes-wrap').hidden = selected.missing.length === 0;
    $('bp-quotes-note').textContent = `Inserire la somma delle seguenti voci: ${selected.missing.join(', ')}. Una stima non sostituisce un’offerta del fornitore.`;
    const cloudCost = selected.rows.find(row => row.key === 'cloud').cents / 100;
    $('bp-cloud-note').textContent = cloudCost === 0 ? 'Cloud: primo anno gratuito. Nessun costo cloud o rinnovo incluso nel piano.' : `Cloud acquistato: ${eur(cloudCost)} per ${Number($('years').value) - 1} anni aggiuntivi. Fatturato e pagato con ANT, incluso nell’investimento e nella base fiscale ipotizzata. Nessun rinnovo successivo incluso.`;
    invalidate();
    if (!panel.hidden) $('bp-inputs').open = true;
  });
  $('bp-form').addEventListener('submit', event => {
    event.preventDefault();
    if (generate()) { $('bp-inputs').open = false; $('bp-status').scrollIntoView({ block: 'start' }); }
    else { const invalid = $('bp-form').querySelector('[aria-invalid="true"]'); if (invalid) invalid.focus(); }
  });
  $('bp-form').addEventListener('input', event => { if (event.target.id === 'bp-eligible') eligibleAuto = false; invalidate(); });
  $('bp-form').addEventListener('change', invalidate);
  $('bp-eligible-reset').addEventListener('click', () => { eligibleAuto = true; $('bp-eligible').value = selected && M.suggestedEligible(selected.rows) !== null ? M.suggestedEligible(selected.rows) : ''; invalidate(); });
  $('open-business').addEventListener('click', () => { panel.hidden = false; $('bp-inputs').open = true; invalidate(); panel.scrollIntoView({ block: 'start' }); $('business-title').focus({ preventScroll: true }); });
  let printedDetails = [];
  $('bp-print').addEventListener('click', () => {
    printedDetails = [...panel.querySelectorAll('details')].map(node => [node, node.open]);
    printedDetails.forEach(([node]) => { node.open = true; });
    document.body.classList.add('bp-printing'); window.print();
  });
  window.addEventListener('afterprint', () => { document.body.classList.remove('bp-printing'); printedDetails.forEach(([node, open]) => { node.open = open; }); printedDetails = []; });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!panel.hidden && lastPlan) drawChart(lastPlan); }).observe($('bp-chart'));
})();
