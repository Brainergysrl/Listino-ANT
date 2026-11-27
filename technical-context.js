/* Passaggio temporaneo fra schede dello stesso sito, senza storage o dati nell’URL. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const origin = location.origin;
  if ($('technical-link')) {
    let technicalWindow = null;
    $('technical-link').addEventListener('click', event => {
      if (origin === 'null') return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      technicalWindow = window.open(new URL('valutazioni.html', location.href).href, '_blank');
    });
    window.addEventListener('message', event => {
      if (event.origin !== origin || event.source !== technicalWindow || event.data?.type !== 'ant:technical-ready') return;
      const raw = $('bp-cosphi')?.value?.replace(',', '.');
      const factor = raw?.trim() ? Number(raw) : NaN;
      technicalWindow.postMessage({ type: 'ant:technical-context', client: ($('bp-client')?.value || '').trim().slice(0, 120), factor: Number.isFinite(factor) && factor >= 0 && factor <= 1 ? factor : null }, origin);
    });
    return;
  }
  if (!$('technical-pdf')) return;
  $('technical-back')?.addEventListener('click', event => {
    if (window.opener && !window.opener.closed) {
      try { if (window.opener.location.origin === origin) { event.preventDefault(); window.opener.focus(); window.close(); } } catch (_) { /* Il link resta disponibile quando l’origine differisce. */ }
    }
  });
  let received = false;
  window.addEventListener('message', event => {
    if (received || event.origin !== origin || !window.opener || event.source !== window.opener || event.data?.type !== 'ant:technical-context') return;
    received = true;
    if (typeof event.data.client === 'string') $('technical-client').value = event.data.client.slice(0, 120);
    const f = event.data.factor;
    if (typeof f === 'number' && Number.isFinite(f) && f >= 0 && f <= 1) {
      $('factor').value = String(f).replace('.', ',');
      $('factor').dispatchEvent(new Event('input', { bubbles: true }));
      $('technical-context-note').textContent = 'Cliente e FP ripresi dai campi del business plan. Puoi modificarli per questo allegato.';
    }
  });
  if (window.opener && origin !== 'null') window.opener.postMessage({ type: 'ant:technical-ready' }, origin);
  $('technical-pdf').addEventListener('click', async () => {
    const factor = window.ANTEvaluation.parseFactor($('factor').value);
    if (factor === null) { $('technical-status').textContent = 'Inserisci un cosphi valido prima di generare il PDF.'; return; }
    const button = $('technical-pdf'); button.disabled = true;
    try {
      const bytes = await window.ANTTechnicalReport.create({ client: $('technical-client').value.trim(), factor, date: new Intl.DateTimeFormat('it-IT').format(new Date()) });
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url;
      const name = $('technical-client').value.trim().replace(/[^a-zA-Z0-9àèéìòù -]/g, '').replace(/\s+/g, '-');
      a.download = `ANT-Riferimenti-tecnici${name ? '-' + name : ''}.pdf`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      $('technical-status').textContent = 'PDF generato, pronto da allegare al business plan.';
    } catch (error) { $('technical-status').textContent = 'Impossibile generare il PDF. Riprova.'; console.error(error); }
    finally { button.disabled = false; }
  });
})();
