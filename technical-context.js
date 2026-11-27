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
      technicalWindow.postMessage({ type: 'ant:technical-context', factor: Number.isFinite(factor) && factor >= 0 && factor <= 1 ? factor : null }, origin);
    });
    return;
  }
  if (!$('factor') || !$('technical-back')) return;
  $('technical-back').addEventListener('click', event => {
    if (window.opener && !window.opener.closed) {
      try { if (window.opener.location.origin === origin) { event.preventDefault(); window.opener.focus(); window.close(); } } catch (_) { /* Resta disponibile il collegamento al listino. */ }
    }
  });
  let received = false;
  window.addEventListener('message', event => {
    if (received || event.origin !== origin || !window.opener || event.source !== window.opener || event.data?.type !== 'ant:technical-context') return;
    received = true;
    const f = event.data.factor;
    if (typeof f === 'number' && Number.isFinite(f) && f >= 0 && f <= 1) {
      $('factor').value = String(f).replace('.', ',');
      $('factor').dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  if (window.opener && origin !== 'null') window.opener.postMessage({ type: 'ant:technical-ready' }, origin);
})();
