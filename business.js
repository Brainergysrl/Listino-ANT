(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const M = window.ANTBusinessMath;
  const num = v => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: true }).format(v);
  const eur = v => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, useGrouping: true }).format(v);
  const priceNum = v => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 4 }).format(v);
  const pct = v => v === null ? 'Non definibile' : `${num(v * 100)}%`;
  const yearText = v => v === null ? `Oltre ${$('bp-horizon').value} anni` : v === 0 ? 'Anno 0' : `Anno ${v}`;
  let selected = null, selectionKey = '', quoteKey = '', eligibleAuto = true, lastPlan = null;
  const panel = $('business-plan');
  let sizingContext = null;
  let pdfBusy = false;
  const pdfButtons = [$('bp-print'), $('bp-print-complete')];
  function number(id, errors, label, min = 0, max = 1e12, optional = false) {
    const input = $(id);
    const value = M.parseDecimal(input.value, id === 'bp-escalation');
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
    $('bp-model-highlight').hidden = true;
    $('bp-kpis').hidden = true;
    pdfButtons.forEach(button => { button.disabled = true; });
    $('bp-status').hidden = false;
    lastPlan = null;
    $('bp-assumptions').textContent = '';
    $('bp-rows').replaceChildren(); $('bp-reference-rows').replaceChildren(); $('bp-comparison-rows').replaceChildren(); $('bp-sensitivity').replaceChildren(); $('bp-chart-content').replaceChildren();
  }
  function setStatus(text, complete = false) {
    $('bp-status').hidden = !text;
    if ($('bp-status').textContent !== text) $('bp-status').textContent = text;
    $('bp-status').classList.toggle('complete', complete);
  }
  function syncFields() {
    const five = $('bp-horizon').value === '5';
    $('bp-discount-wrap').hidden = five;
    $('bp-five-rate-note').hidden = !five;
    $('bp-escalation-wrap').hidden = $('bp-price-path').value !== 'variation';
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
    const factor = number('bp-cosphi', errors, 'FP/cosphi (maggiore di 0, fino a 1)', Number.MIN_VALUE, 1);
    const price = number('bp-price', errors, 'costo energia');
    const client = $('bp-client').value.trim();
    $('bp-client').setAttribute('aria-invalid', String(!client));
    if (!client) errors.push('nome cliente');
    const hasMissing = selected.missing.length > 0;
    const quotes = hasMissing ? number('bp-quotes', errors, 'voci da quotare', 0, 1e12) : 0;
    const energyGrowth = $('bp-price-path').value === 'variation' ? number('bp-escalation', errors, 'variazione energia (−50% / +50%)', -50, 50) : 0;
    const horizon = Number($('bp-horizon').value);
    const discountRate = horizon === 5 ? 0 : number('bp-discount', errors, 'tasso di attualizzazione (0–100%)', 0, 100);
    const taxOn = $('bp-tax-enabled').checked;
    syncFields();
    if (errors.length) { setStatus(`Correggi o completa: ${errors.join(', ')}. Usa numeri senza separatori delle migliaia, con virgola o punto decimale.`); return; }
    const investment = selected.subtotal / 100 + quotes;
    let tax = null;
    if (taxOn) {
      const eligible = number('bp-eligible', taxErrors, 'costo agevolabile', 0, investment);
      const prior = number('bp-prior', taxErrors, 'altri investimenti');
      const taxRate = number('bp-tax-rate', taxErrors, 'aliquota fiscale (0–100%)', 0, 100);
      const coefficient = $('bp-coefficient').value === 'custom' ? number('bp-custom-coefficient', taxErrors, 'coefficiente (maggiore di 0, massimo 100%)', 0.01, 100) : Number($('bp-coefficient').value);
      if (taxErrors.length) { setStatus(`Completa le ipotesi fiscali: ${taxErrors.join(', ')}. La base agevolabile deve essere entro l’investimento. Puoi anche escludere l’iperammortamento.`); return; }
      tax = { eligible, prior, taxRate, coefficient, startYear: Number($('bp-tax-start').value) };
    }
    const input = { investment, consumption, price, energyGrowth, discountRate, horizon, tax };
    const comparison = M.compareProjects(input, factor, selected.line);
    const plan = comparison.model, reference = comparison.reference, savingPercent = comparison.savingPercent;
    comparison.report = {
      client, date: new Date().toLocaleDateString('it-IT'), line: selected.line, power: selected.power,
      cabinet: $('cabinet').value, cloudYears: Number($('years').value), dimensions: selected.product?.dimensionsCm,
      weight: selected.product?.weightKg, investment, consumption, price, energyGrowth, horizon, discountRate,
      sizing: sizingContext,
      rows: [...selected.rows.filter(row => row.cents !== null).map(row => ({ ...row, euros: row.cents / 100 })), ...(hasMissing ? [{ label: `Voci quotate: ${selected.missing.join(', ')}`, euros: quotes }] : [])], tax
    };
    lastPlan = comparison;
    $('bp-horizon-heading').textContent = `ORIZZONTE ${horizon} ANNI · STIMA DA FP`;
    $('bp-tax-period').textContent = `Beneficio fiscale aggiuntivo nei ${horizon} anni`;
    $('bp-balance-base-label').textContent = `Stima FP · saldo a ${horizon} anni · solo risparmi`;
    $('bp-balance-tax-label').textContent = `Stima FP · saldo a ${horizon} anni · con incentivo`;
    $('bp-table-heading').textContent = `Prospetto annuale · stima da FP · ${horizon} anni`;
    $('bp-reference-table-heading').textContent = `Prospetto annuale di confronto · media ${num(comparison.referencePercent)}% · ${horizon} anni`;
    $('bp-chart-note').textContent = `Saldo cumulato anno 0–${horizon}: stima da FP in evidenza e riferimento produttore tratteggiato. ${tax ? 'Entrambe le curve includono il beneficio fiscale ipotetico selezionato.' : 'Entrambe le curve includono soltanto i risparmi operativi; nessuna agevolazione fiscale.'}`;
    $('bp-svg-title').textContent = `Confronto dei saldi cumulati su ${horizon} anni`;
    $('bp-model-percent').textContent = `${num(savingPercent)}%`;
    $('bp-model-description').textContent = `FP/cosphi ${num(factor)} → obiettivo 0,99 · perdite ipotizzate 20% a FP = 1. Stima teorica sul consumo totale, da verificare con monitoraggio.${factor >= .99 ? ' Il FP è già all’obiettivo o superiore: il modello attribuisce risparmio zero.' : ''}`;
    $('bp-reference-percent').textContent = `${num(comparison.referencePercent)}%`;
    $('bp-reference-label').textContent = `ANT ${selected.line} · media produttore`;
    $('bp-reference-column').textContent = `Media ${num(comparison.referencePercent)}% · confronto`;
    $('bp-assumptions').textContent = `Cliente: ${client} · Ipotesi: ${num(consumption)} kWh/anno · FP/cosphi ${num(factor)} · ${num(price)} €/kWh · stima FP ${num(savingPercent)}% · riferimento ${num(comparison.referencePercent)}% · variazione energia ${num(energyGrowth)}%/anno · tasso ${num(discountRate)}%${tax ? ` · aliquota fiscale ${num(tax.taxRate)}% · coefficiente ${num(tax.coefficient)}% · beneficio dall’anno ${tax.startYear}` : ' · iperammortamento escluso'}.`;
    $('bp-energy').textContent = `${num(plan.energy)} kWh`;
    $('bp-energy-note').textContent = `Stima da FP: ${num(savingPercent)}% di ${num(consumption)} kWh/anno.`;
    $('bp-gross').textContent = eur(plan.gross);
    $('bp-investment').textContent = eur(investment);
    $('bp-investment-note').textContent = 'Macchina, accessori, trasporto e cloud acquistato. IVA esclusa.';
    $('bp-payback-base').textContent = yearText(plan.paybackBase);
    $('bp-payback-tax').textContent = tax ? yearText(plan.paybackTax) : 'Escluso';
    $('bp-tax-total').textContent = tax ? eur(plan.tax.inHorizon) : 'Escluso';
    $('bp-tax-note').textContent = tax ? `Maggiorazione deducibile: ${eur(plan.tax.deduction)}. Beneficio totale teorico: ${eur(plan.tax.benefit)}.${plan.tax.remaining > 0.01 ? ` Oltre l’orizzonte: ${eur(plan.tax.remaining)}.` : ''}` : '';
    setStatus('');
    $('bp-basis').textContent = `Confronto gestionale semplificato: risparmi operativi prima delle imposte sul reddito.${tax ? ' Il beneficio fiscale aggiuntivo è incluso soltanto dove indicato e ripartito negli esercizi; non è incassato all’acquisto.' : ''} Installazione, manutenzione, ammortamento ordinario, imposte sui risparmi, finanziamenti e valore residuo esclusi. La stima da FP è un risultato del modello; il riferimento è la media dichiarata dal produttore.`;
    $('bp-balance-base').textContent = eur(plan.rows[horizon].base);
    $('bp-balance-tax').textContent = tax ? eur(plan.rows[horizon].withTax) : '';
    $('bp-npv-base').textContent = `${eur(plan.npvBase)} · tasso ${num(discountRate)}%`;
    $('bp-npv-tax').textContent = tax ? `${eur(plan.npvTax)} · tasso ${num(discountRate)}%` : '';
    function ledger(destination, scenario) {
      for (const row of scenario.rows) {
        const tr = document.createElement('tr');
        const values = [row.year, num(row.energy), eur(row.gross), priceNum(row.price), eur(row.net), tax ? eur(row.tax) : '—', eur(row.base), tax ? eur(row.withTax) : '—'];
        values.forEach((value, i) => { const td = document.createElement('td'); td.textContent = value; if (i === 5 || i === 7) td.setAttribute('data-tax-only', ''); tr.append(td); });
        $(destination).append(tr);
      }
    }
    ledger('bp-rows', plan); ledger('bp-reference-rows', reference);
    const indicators = [
      ['Risparmio energetico', `${num(savingPercent)}%`, `${num(comparison.referencePercent)}%`],
      ['Energia evitata ogni anno', `${num(plan.energy)} kWh`, `${num(reference.energy)} kWh`],
      ['Valore energetico lordo annuo', eur(plan.gross), eur(reference.gross)],
      ['Risparmio operativo del primo anno', eur(plan.rows[1].net), eur(reference.rows[1].net)],
      ['Rientro operativo', yearText(plan.paybackBase), yearText(reference.paybackBase)],
      [`Saldo operativo a ${horizon} anni`, eur(plan.rows[horizon].base), eur(reference.rows[horizon].base)],
      ['VAN operativo', eur(plan.npvBase), eur(reference.npvBase)],
      ['TIR operativo annuo', pct(plan.irrBase), pct(reference.irrBase)]
    ];
    if (tax) indicators.push(
      ['Rientro con beneficio fiscale', yearText(plan.paybackTax), yearText(reference.paybackTax)],
      [`Saldo con beneficio a ${horizon} anni`, eur(plan.rows[horizon].withTax), eur(reference.rows[horizon].withTax)],
      ['VAN con beneficio fiscale', eur(plan.npvTax), eur(reference.npvTax)],
      ['TIR annuo con beneficio fiscale', pct(plan.irrTax), pct(reference.irrTax)]
    );
    const assessment = M.profitability(plan, Boolean(tax)), refAssessment = M.profitability(reference, Boolean(tax));
    $('bp-irr').textContent = pct(assessment.irr);
    $('bp-irr-note').textContent = tax ? 'Flussi con beneficio fiscale selezionato.' : 'Flussi dei soli risparmi energetici.';
    $('bp-selected-npv').textContent = eur(assessment.npv);
    $('bp-selected-npv-note').textContent = `Tasso ${num(discountRate)}%${horizon === 5 ? ' · saldo non attualizzato a 5 anni' : ' nominale annuo'}.`;
    $('bp-profitability').className = `bp-profitability ${assessment.code}`;
    $('bp-profit-main').textContent = `Stima da FP: ${assessment.title}. TIR ${pct(assessment.irr)} · VAN ${eur(assessment.npv)} · tasso di confronto ${num(discountRate)}%.`;
    $('bp-profit-reference').textContent = `Riferimento produttore: ${refAssessment.title}. TIR ${pct(refAssessment.irr)} · VAN ${eur(refAssessment.npv)}.`;
    indicators.push(['Valutazione dello scenario selezionato', assessment.title, refAssessment.title]);
    for (const values of indicators) {
      const tr = document.createElement('tr');
      values.forEach((value, i) => { const cell = document.createElement(i ? 'td' : 'th'); if (!i) cell.scope = 'row'; if (i === 1) cell.className = 'bp-primary-column'; cell.textContent = value; tr.append(cell); });
      $('bp-comparison-rows').append(tr);
    }
    for (const [label, scale] of [['Ridotto', .7], ['Stima FP', 1], ['Elevato', 1.3]]) {
      const rate = Math.min(100, savingPercent * scale), scenario = M.project({ ...input, savingPercent: rate });
      const tr = document.createElement('tr');
      [label, `${num(rate)}%`, num(scenario.energy), eur(scenario.gross), yearText(scenario.paybackBase), tax ? yearText(scenario.paybackTax) : '—'].forEach((value, i) => { const td = document.createElement('td'); td.textContent = value; if (i === 5) td.setAttribute('data-tax-only', ''); tr.append(td); });
      $('bp-sensitivity').append(tr);
    }
    panel.querySelectorAll('[data-tax-only]').forEach(node => { node.hidden = !tax; });
    $('bp-model-highlight').hidden = false;
    $('bp-kpis').classList.toggle('has-tax', Boolean(tax));
    $('bp-kpis').hidden = false;
    pdfButtons.forEach(button => { button.disabled = pdfBusy; });
    $('bp-results').hidden = false;
    drawChart(comparison);
    return true;
  }
  function drawChart(comparison) {
    const plan = comparison.model, reference = comparison.reference;
    const key = plan.tax ? 'withTax' : 'base';
    const svg = $('bp-chart');
    const width = Math.max(280, svg.getBoundingClientRect().width || 960), height = width < 500 ? 300 : 360;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const left = 68, right = width - 14, top = 20, bottom = height - 42;
    const values = [...plan.rows.map(row => row[key]), ...reference.rows.map(row => row[key])];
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
    for (const [scenario, color, series, dash] of [[reference, '#89959f', 'reference', '6 5'], [plan, '#0078ce', 'model', '']]) {
      const d = scenario.rows.map((row, i) => `${i ? 'L' : 'M'}${x(row.year)},${y(row[key])}`).join(' ');
      add('path', { d, fill: 'none', stroke: color, 'stroke-width': series === 'model' ? 3.5 : 2, 'stroke-dasharray': dash, 'data-series': series });
      const payback = plan.tax ? scenario.paybackTax : scenario.paybackBase;
      if (payback !== null) add('circle', { cx: x(payback), cy: y(scenario.rows[payback][key]), r: series === 'model' ? 4 : 3, fill: color });
    }
    $('bp-primary-legend').textContent = `Stima da FP · ${num(comparison.savingPercent)}%${plan.tax ? ' · con beneficio fiscale' : ''}`;
    $('bp-reference-legend').textContent = `Media produttore · ${num(comparison.referencePercent)}%${plan.tax ? ' · con beneficio fiscale' : ''}`;
    $('bp-svg-desc').textContent = `Saldo iniziale ${eur(plan.rows[0].base)}. Al termine di ${plan.horizon} anni: stima da FP ${eur(plan.rows[plan.horizon][key])}, riferimento produttore ${eur(reference.rows[plan.horizon][key])}. ${plan.tax ? 'Incluso il beneficio fiscale ipotetico.' : 'Nessuna agevolazione fiscale inclusa.'} I dati di entrambi i piani sono disponibili nei prospetti annuali.`;
  }
  document.addEventListener('ant:configuration', event => {
    selected = event.detail;
    if (!selected) { invalidate(); return; }
    const key = `${selected.line}/${selected.power}/${$('years').value}`;
    if (key !== selectionKey) eligibleAuto = true;
    selectionKey = key;
    const missingKey = selected.rows.filter(r => r.cents === null).map(r => `${selected.line}/${selected.power}:${r.key}:${r.label}`).join('|');
    if (missingKey !== quoteKey) $('bp-quotes').value = '';
    quoteKey = missingKey;
    if (eligibleAuto) $('bp-eligible').value = M.suggestedEligible(selected.rows, M.parseDecimal($('bp-quotes').value)) === null ? '' : String(M.suggestedEligible(selected.rows, M.parseDecimal($('bp-quotes').value)));
    $('bp-reference-input-note').textContent = `Riferimento ANT ${selected.line}: media dichiarata ${selected.pro ? '14' : '10'}%, solo per confronto.`;
    const sheet = window.ANTDatasheets.get(selected.line, selected.power);
    $('bp-datasheet-note').hidden = Boolean(sheet);
    $('bp-datasheet-note').textContent = sheet ? '' : `Scheda tecnica ANT ${selected.line} ${num(selected.power)} kVA non disponibile: il PDF completo includerà piano e riferimenti tecnici senza la scheda.`;
    $('bp-model').textContent = `ANT ${selected.line} · ${num(selected.power)} kVA · ${$('cabinet').value} · ${$('years').value} ${$('years').value === '1' ? 'anno' : 'anni'} cloud acquistati.`;
    $('bp-config-cost').textContent = `${eur(selected.subtotal / 100)}${selected.total === null ? ' · importo parziale' : ''}`;
    $('bp-quotes-wrap').hidden = selected.missing.length === 0;
    $('bp-quotes-note').textContent = `Inserire la somma delle seguenti voci: ${selected.missing.join(', ')}. Una stima non sostituisce un’offerta del fornitore.`;
    const cloudCost = selected.rows.find(row => row.key === 'cloud').cents / 100;
    $('bp-cloud-note').textContent = cloudCost === 0 ? 'Cloud: primo anno gratuito. Nessun costo cloud o rinnovo incluso nel piano.' : `Cloud acquistato: ${eur(cloudCost)} per ${Number($('years').value) - 1} anni aggiuntivi. Fatturato e pagato con ANT, incluso nell’investimento e nella base fiscale ipotizzata. Nessun rinnovo successivo incluso.`;
    invalidate();
    if (!panel.hidden) $('bp-inputs').open = true;
  });
  document.addEventListener('ant:sizing', event => {
    sizingContext = { ...event.detail };
    $('bp-client').value = sizingContext.client;
    $('bp-cosphi').value = String(sizingContext.factor).replace('.', ',');
    $('bp-kwh').value = sizingContext.activeEnergy === null ? '' : String(sizingContext.activeEnergy);
    for (const id of ['bp-client', 'bp-cosphi', 'bp-kwh']) $(id).removeAttribute('aria-invalid');
    invalidate();
  });
  $('bp-form').addEventListener('submit', event => {
    event.preventDefault();
    if (generate()) { $('bp-inputs').open = false; $('bp-model-highlight').scrollIntoView({ block: 'start' }); }
    else { const invalid = $('bp-form').querySelector('[aria-invalid="true"]'); if (invalid) invalid.focus(); }
  });
  $('bp-form').addEventListener('input', event => {
    if (event.target.id === 'bp-eligible') eligibleAuto = false;
    if (event.target.id === 'bp-quotes' && eligibleAuto && selected) { const value = M.suggestedEligible(selected.rows, M.parseDecimal($('bp-quotes').value)); $('bp-eligible').value = value === null ? '' : value; }
    invalidate();
  });
  $('bp-form').addEventListener('change', invalidate);
  $('bp-eligible-reset').addEventListener('click', () => { eligibleAuto = true; $('bp-eligible').value = selected && M.suggestedEligible(selected.rows, M.parseDecimal($('bp-quotes').value)) !== null ? M.suggestedEligible(selected.rows, M.parseDecimal($('bp-quotes').value)) : ''; invalidate(); });
  $('open-business').addEventListener('click', () => { panel.hidden = false; $('print').hidden = true; $('open-business').hidden = true; $('bp-inputs').open = true; invalidate(); panel.scrollIntoView({ block: 'start' }); $('business-title').focus({ preventScroll: true }); });
  $('close-business').addEventListener('click', () => { panel.hidden = true; $('print').hidden = false; $('open-business').hidden = false; $('config').scrollIntoView({ block: 'start' }); $('open-business').focus({ preventScroll: true }); });
  async function exportPdf(includeTechnical) {
    if (!lastPlan || pdfBusy) return;
    const button = $(includeTechnical ? 'bp-print-complete' : 'bp-print');
    const snapshot = { ...lastPlan, report: { ...lastPlan.report, includeTechnical } };
    pdfBusy = true;
    pdfButtons.forEach(button => { button.disabled = true; });
    button.textContent = 'Preparazione PDF…';
    try {
      const bytes = await window.ANTBusinessReport.create(snapshot);
      const name = snapshot.report.client.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim().replace(/\s+/g, '-');
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a'); link.href = url; link.download = `Business-plan-ANT-${name}-${snapshot.model.horizon}-anni${includeTechnical ? '-completo' : ''}.pdf`;
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) { setStatus('Non è stato possibile generare il PDF. Verifica la connessione o la disponibilità della scheda tecnica e riprova.'); console.error('Generazione PDF:', error); }
    finally { pdfBusy = false; pdfButtons.forEach(item => { item.disabled = !lastPlan; }); button.textContent = includeTechnical ? 'Genera PDF completo' : 'Genera PDF del piano'; }
  }
  $('bp-print').addEventListener('click', () => exportPdf(false));
  $('bp-print-complete').addEventListener('click', () => exportPdf(true));
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!panel.hidden && lastPlan) drawChart(lastPlan); }).observe($('bp-chart'));
})();
