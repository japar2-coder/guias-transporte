// ==UserScript==
// @name         SII Autofill — Transportes Pardo Ampuero
// @namespace    https://japar2-coder.github.io/guias-transporte/
// @version      1.2.0
// @description  Autocompleta en 1 clic el formulario Emitir Factura del portal gratuito del SII desde un paquete copiado de app_guias_movil (compatible con Firefox Android y PC).
// @match        https://*.sii.cl/cgi-bin/Portal001/mipeGenFacEx.cgi*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @updateURL    https://japar2-coder.github.io/guias-transporte/sii_autofill.user.js
// @downloadURL  https://japar2-coder.github.io/guias-transporte/sii_autofill.user.js
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  const PENDING_JOB_KEY = 'stp_sii_pending_job_v1';
  const MAX_SII_LINES = 10;
  const JOB_TTL_MS = 90000;

  // --- Storage wrapper (Tampermonkey GM_* with localStorage fallback) ---
  function storeSet(key, val) {
    const str = JSON.stringify(val);
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(key, str);
        return;
      }
    } catch {}
    try {
      localStorage.setItem(key, str);
    } catch {}
  }

  function storeGet(key) {
    let raw = null;
    try {
      if (typeof GM_getValue === 'function') {
        raw = GM_getValue(key, null);
      }
    } catch {}
    if (!raw) {
      try {
        raw = localStorage.getItem(key);
      } catch {}
    }
    if (!raw) return null;
    try {
      return typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
      return null;
    }
  }

  function storeRemove(key) {
    try {
      if (typeof GM_deleteValue === 'function') {
        GM_deleteValue(key);
      }
    } catch {}
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  // --- Helpers ---
  function getForm() {
    return document.forms['VIEW_EFXP'] || document.getElementById('VIEW_EFXP');
  }

  function formatClp(n) {
    const num = Math.round(Number(n) || 0);
    return '$' + num.toLocaleString('es-CL');
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function cleanRutBody(v) {
    return String(v || '').replace(/[^0-9]/g, '').replace(/^0+/, '');
  }

  function cleanRutDv(v) {
    return String(v || '').replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 1);
  }

  function parsePackageText(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt) {
      throw new Error('El portapapeles está vacío. Primero copia el paquete desde app_guias_movil.');
    }
    let parsed;
    try {
      parsed = JSON.parse(txt);
    } catch {
      throw new Error('El texto copiado no es un paquete SII válido. Usa el botón "⚡ Copiar paquete SII" en app_guias_movil.');
    }
    if (!parsed || parsed.app !== 'guias-stp-sii' || !Array.isArray(parsed.lineas) || parsed.lineas.length === 0) {
      throw new Error('El JSON no corresponde a un paquete de app_guias_movil (o no trae líneas).');
    }
    return {
      app: parsed.app,
      version: parsed.version || 1,
      cliente: String(parsed.cliente || '').trim(),
      rut_body: cleanRutBody(parsed.rut_body),
      rut_dv: cleanRutDv(parsed.rut_dv),
      modo: String(parsed.modo || 'linea'),
      neto_esperado: Math.round(Number(parsed.neto_esperado) || 0),
      lineas: parsed.lineas.map((l) => ({
        nombre: String(l.nombre || '').trim(),
        cantidad: Number(l.cantidad) || 1,
        precio: Math.round(Number(l.precio) || 0),
        descripcion: String(l.descripcion || '')
      }))
    };
  }

  function dispatchFieldEvents(el) {
    if (!el) return;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function getVisibleLineCount(form) {
    const cantEl = form.elements['CANT_DET'];
    if (cantEl && cantEl.value) {
      const n = parseInt(cantEl.value, 10);
      if (n >= 1 && n <= MAX_SII_LINES) return n;
    }
    let count = 0;
    for (let i = 1; i <= MAX_SII_LINES; i++) {
      if (form.elements['EFXP_NMB_' + pad2(i)]) count++;
    }
    return Math.max(count, 1);
  }

  function adjustLineCount(form, targetCount) {
    const desired = Math.max(1, Math.min(MAX_SII_LINES, targetCount));
    let guard = 0;
    while (guard < 20) {
      guard++;
      const current = getVisibleLineCount(form);
      if (current === desired) break;
      if (current < desired) {
        const addBtn = form.elements['AGREGA_DETALLE'];
        if (!addBtn) break;
        addBtn.click();
      } else {
        const remBtn = form.elements['QUITA_DETALLE'];
        if (!remBtn) break;
        remBtn.click();
      }
    }
  }

  function siiLineasXFrase(frase) {
    let r = 1;
    let t = (frase || '').length;
    while (t > 45) {
      t -= 45;
      r += 1;
    }
    return r;
  }

  function siiCalcDesc(desc) {
    if (!desc) return 0;
    let ind1 = desc.indexOf('\n');
    if (ind1 === -1) return siiLineasXFrase(desc);
    let c = 0;
    let ind0 = 0;
    while (ind1 !== -1) {
      c += siiLineasXFrase(desc.substring(ind0, ind1));
      ind0 = ind1 + 1;
      ind1 = desc.indexOf('\n', ind0);
    }
    return c + siiLineasXFrase(desc.substring(0, ind0));
  }

  function inferCiudadFromComuna(comunaRaw) {
    const c = String(comunaRaw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();
    if (!c) return '';

    const santiagoComunas = new Set([
      'SANTIAGO', 'CERRILLOS', 'CERRO NAVIA', 'CONCHALI', 'EL BOSQUE',
      'ESTACION CENTRAL', 'HUECHURABA', 'INDEPENDENCIA', 'LA CISTERNA',
      'LA FLORIDA', 'LA GRANJA', 'LA PINTANA', 'LA REINA', 'LAS CONDES',
      'LO BARNECHEA', 'LO ESPEJO', 'LO PRADO', 'MACUL', 'MAIPU', 'NUNOA',
      'PEDRO AGUIRRE CERDA', 'PENALOLEN', 'PROVIDENCIA', 'PUDAHUEL',
      'QUILICURA', 'QUINTA NORMAL', 'RECOLETA', 'RENCA', 'SAN JOAQUIN',
      'SAN MIGUEL', 'SAN RAMON', 'VITACURA', 'PUENTE ALTO', 'SAN BERNARDO',
      'COLINA', 'LAMPA', 'PADRE HURTADO', 'PENAFLOR', 'TALAGANTE', 'BUIN', 'PAINE'
    ]);
    if (santiagoComunas.has(c)) return 'SANTIAGO';
    return c.slice(0, 15).trim();
  }

  function autofillCiudadIfEmpty(form) {
    const ciudadEl = form.elements['EFXP_CIUDAD_RECEP'];
    const comunaEl = form.elements['EFXP_CMNA_RECEP'];
    if (!ciudadEl || !comunaEl) return '';
    if (String(ciudadEl.value || '').trim()) return '';
    const inferred = inferCiudadFromComuna(comunaEl.value);
    if (!inferred) return '';
    ciudadEl.value = inferred;
    dispatchFieldEvents(ciudadEl);
    return inferred;
  }

  function fillInvoiceLines(pkg) {
    const form = getForm();
    if (!form) {
      return { ok: false, kind: 'err', message: 'No se encontró el formulario VIEW_EFXP del SII.' };
    }

    const ciudadAuto = autofillCiudadIfEmpty(form);

    const warnings = [];
    let lineas = pkg.lineas.slice();
    if (lineas.length > MAX_SII_LINES) {
      warnings.push(`El paquete tiene ${lineas.length} líneas, pero el SII admite máximo ${MAX_SII_LINES}. Se llenaron las primeras ${MAX_SII_LINES}.`);
      lineas = lineas.slice(0, MAX_SII_LINES);
    }

    adjustLineCount(form, lineas.length);

    for (let i = 0; i < lineas.length; i++) {
      const pos = pad2(i + 1);
      const item = lineas[i];

      const nmbEl = form.elements['EFXP_NMB_' + pos];
      const descCb = form.elements['DESCRIP_' + pos];
      const qtyEl = form.elements['EFXP_QTY_' + pos];
      const unmdEl = form.elements['EFXP_UNMD_' + pos];
      const prcEl = form.elements['EFXP_PRC_' + pos];
      const pctdEl = form.elements['EFXP_PCTD_' + pos];

      if (!nmbEl || !qtyEl || !prcEl) {
        warnings.push(`No se encontraron los campos de la línea ${pos}.`);
        continue;
      }

      if (item.nombre.length > 25) {
        warnings.push(`Línea ${pos}: "${item.nombre}" supera 25 caracteres (el SII lo recorta).`);
      }

      nmbEl.value = item.nombre.slice(0, 25);
      dispatchFieldEvents(nmbEl);

      if (unmdEl && unmdEl.value) {
        unmdEl.value = '';
        dispatchFieldEvents(unmdEl);
      }
      if (pctdEl && pctdEl.value) {
        pctdEl.value = '';
        dispatchFieldEvents(pctdEl);
      }

      if (descCb) {
        const hasDesc = Boolean(item.descripcion && item.descripcion.trim());
        if (hasDesc) {
          if (!descCb.checked) {
            descCb.click();
          }
          const ta = form.elements['EFXP_DSC_ITEM_' + pos];
          if (ta) {
            ta.value = item.descripcion;
            dispatchFieldEvents(ta);
          } else {
            warnings.push(`Línea ${pos}: no se pudo abrir el campo de descripción.`);
          }
        } else if (descCb.checked) {
          descCb.click();
        }
      }

      qtyEl.value = String(item.cantidad);
      dispatchFieldEvents(qtyEl);

      prcEl.value = String(item.precio);
      dispatchFieldEvents(prcEl);
    }

    const netoSii = Math.round(Number((form.elements['EFXP_MNT_NETO'] && form.elements['EFXP_MNT_NETO'].value) || 0));
    const totalSii = Math.round(Number((form.elements['EFXP_MNT_TOTAL'] && form.elements['EFXP_MNT_TOTAL'].value) || 0));
    const rznSoc = String((form.elements['EFXP_RZN_SOC_RECEP'] && form.elements['EFXP_RZN_SOC_RECEP'].value) || '').trim();

    if (!pkg.rut_body) {
      warnings.push('Este cliente no tiene RUT configurado en app_guias_movil: ingrésalo manualmente.');
    } else if (!rznSoc) {
      warnings.push('La Razón Social del receptor aún está vacía. Verifica el RUT en el SII.');
    }

    if (pkg.neto_esperado > 0 && netoSii !== pkg.neto_esperado) {
      warnings.push(`Diferencia en Neto: SII muestra ${formatClp(netoSii)} vs esperado ${formatClp(pkg.neto_esperado)}.`);
    }

    const printedLines =
      lineas.length +
      Math.floor(lineas.length / 4) +
      lineas.reduce((s, l) => s + siiCalcDesc(l.descripcion), 0);
    if (printedLines > 17) {
      warnings.push(`Supera el tope del SII (${printedLines}/17 líneas impresas). Acorta la descripción o divide en 2 facturas.`);
    }

    const header = `✅ ${pkg.cliente || 'Factura'} (${lineas.length} ${lineas.length === 1 ? 'línea' : 'líneas'})`;
    const totalsLine = `Neto SII: ${formatClp(netoSii)} · Total c/IVA: ${formatClp(totalSii)}`;
    const ciudadLine = ciudadAuto ? `📍 Ciudad completada: ${ciudadAuto}` : '';
    const footer = 'Revisa los datos y pulsa "Validar y visualizar".';
    const fullMsg = [header, totalsLine, ciudadLine, ...warnings.map((w) => '⚠️ ' + w), footer]
      .filter(Boolean)
      .join('\n');

    const tbl = document.getElementById('myTable');
    if (tbl && typeof tbl.scrollIntoView === 'function') {
      tbl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return {
      ok: true,
      kind: warnings.length ? 'warn' : 'ok',
      message: fullMsg
    };
  }

  function applyPackage(pkg) {
    const form = getForm();
    if (!form) {
      showBarStatus('err', 'No estás en la pantalla de Emitir Factura (VIEW_EFXP).');
      return;
    }

    const rutEl = form.elements['EFXP_RUT_RECEP'];
    const dvEl = form.elements['EFXP_DV_RECEP'];
    const rznEl = form.elements['EFXP_RZN_SOC_RECEP'];

    const currentRut = cleanRutBody(rutEl && rutEl.value);
    const currentDv = cleanRutDv(dvEl && dvEl.value);
    const currentRzn = String((rznEl && rznEl.value) || '').trim();

    const needsRutLookup =
      Boolean(pkg.rut_body && pkg.rut_dv && rutEl && dvEl) &&
      (currentRut !== pkg.rut_body || currentDv !== pkg.rut_dv || !currentRzn);

    if (needsRutLookup) {
      storeSet(PENDING_JOB_KEY, { pkg, savedAt: Date.now() });
      rutEl.value = pkg.rut_body;
      dvEl.value = pkg.rut_dv;
      showBarStatus('info', `Cargando RUT ${pkg.rut_body}-${pkg.rut_dv} en el SII...\nLas líneas se llenarán solas al recargar.`);
      dvEl.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    const res = fillInvoiceLines(pkg);
    showBarStatus(res.kind, res.message);
  }

  // --- Inject Styles & Floating Bar (Desktop + Mobile responsive) ---
  let barEl = null;
  let statusEl = null;
  let manualBoxEl = null;
  let manualTaEl = null;

  function injectStyles() {
    if (document.getElementById('stp-sii-us-style')) return;
    const style = document.createElement('style');
    style.id = 'stp-sii-us-style';
    style.textContent = `
      #stp-sii-bar {
        position: fixed;
        top: 12px;
        right: 12px;
        z-index: 999999;
        width: 340px;
        max-width: calc(100vw - 20px);
        background: #ffffff;
        border: 2px solid #1d4ed8;
        border-radius: 12px;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.25);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #0f172a;
        font-size: 13px;
        line-height: 1.4;
      }
      @media (max-width: 640px) {
        #stp-sii-bar {
          top: auto;
          bottom: 10px;
          left: 10px;
          right: 10px;
          width: auto;
          max-width: none;
        }
        #stp-sii-bar.stp-minimized {
          left: auto;
          right: 10px;
          bottom: 10px;
        }
      }
      #stp-sii-bar.stp-minimized {
        width: auto;
        border-radius: 999px;
      }
      #stp-sii-bar .stp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        background: #eff6ff;
        border-bottom: 1px solid #bfdbfe;
        border-radius: 10px 10px 0 0;
      }
      #stp-sii-bar.stp-minimized .stp-header {
        border-bottom: none;
        border-radius: 999px;
        padding: 8px 14px;
      }
      #stp-sii-bar .stp-title {
        font-weight: 700;
        font-size: 13px;
        color: #1e3a8a;
      }
      #stp-sii-bar .stp-toggle-btn {
        background: transparent;
        border: none;
        color: #475569;
        cursor: pointer;
        font-size: 16px;
        padding: 2px 8px;
        border-radius: 6px;
      }
      #stp-sii-bar .stp-body {
        padding: 10px;
      }
      #stp-sii-bar.stp-minimized .stp-body {
        display: none;
      }
      #stp-sii-bar .stp-actions {
        display: flex;
        gap: 8px;
      }
      #stp-sii-bar .stp-btn {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13.5px;
        font-weight: 600;
        padding: 10px 12px;
        min-height: 42px;
        border-radius: 8px;
        cursor: pointer;
      }
      #stp-sii-bar .stp-btn-primary {
        flex: 1;
        background: #1d4ed8;
        border-color: #1d4ed8;
        color: #ffffff;
      }
      #stp-sii-bar .stp-manual-box {
        margin-top: 8px;
        display: none;
      }
      #stp-sii-bar .stp-manual-box.open {
        display: block;
      }
      #stp-sii-bar .stp-textarea {
        width: 100%;
        box-sizing: border-box;
        height: 76px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        padding: 8px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        margin-bottom: 6px;
      }
      #stp-sii-bar .stp-status {
        margin-top: 8px;
        padding: 8px 10px;
        border-radius: 8px;
        font-size: 12.5px;
        display: none;
        white-space: pre-line;
      }
      #stp-sii-bar .stp-status.show { display: block; }
      #stp-sii-bar .stp-status.ok { background: #ecfdf5; border: 1px solid #6ee7b7; color: #065f46; }
      #stp-sii-bar .stp-status.warn { background: #fffbeb; border: 1px solid #fcd34d; color: #92400e; }
      #stp-sii-bar .stp-status.err { background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; }
      #stp-sii-bar .stp-status.info { background: #eff6ff; border: 1px solid #93c5fd; color: #1e40af; }
    `;
    document.head.appendChild(style);
  }

  function showBarStatus(kind, msg) {
    if (!statusEl) return;
    statusEl.className = `stp-status show ${kind}`;
    statusEl.textContent = msg;
    if (barEl && barEl.classList.contains('stp-minimized')) {
      barEl.classList.remove('stp-minimized');
    }
  }

  async function handleClipboardAutofill() {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
        throw new Error('permission');
      }
      showBarStatus('info', '👆 Si aparece el botón negro "Pegar", tócalo para autocompletar al instante.');
      const text = await navigator.clipboard.readText();
      const pkg = parsePackageText(text);
      applyPackage(pkg);
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      if (
        msg.toLowerCase().includes('permission') ||
        msg.toLowerCase().includes('denied') ||
        msg.toLowerCase().includes('notallowed') ||
        msg.toLowerCase().includes('clipboard')
      ) {
        if (manualBoxEl) manualBoxEl.classList.add('open');
        if (manualTaEl) manualTaEl.focus();
        showBarStatus('warn', 'Pega el paquete abajo (se aplicará solo apenas lo pegues).');
      } else {
        showBarStatus('err', msg);
      }
    }
  }

  function handleManualAutofill() {
    try {
      const pkg = parsePackageText(manualTaEl ? manualTaEl.value : '');
      if (manualBoxEl) manualBoxEl.classList.remove('open');
      if (manualTaEl) manualTaEl.value = '';
      applyPackage(pkg);
    } catch (err) {
      showBarStatus('err', err && err.message ? err.message : String(err));
    }
  }

  function injectFloatingBar() {
    if (!getForm() || document.getElementById('stp-sii-bar')) return;
    injectStyles();

    barEl = document.createElement('div');
    barEl.id = 'stp-sii-bar';
    barEl.innerHTML = `
      <div class="stp-header">
        <div class="stp-title">⚡ SII Autofill · Pardo Ampuero</div>
        <button type="button" class="stp-toggle-btn" id="stp-min-btn" title="Minimizar / Expandir">—</button>
      </div>
      <div class="stp-body">
        <div class="stp-actions">
          <button type="button" class="stp-btn stp-btn-primary" id="stp-auto-btn">⚡ Pegar y Autocompletar</button>
          <button type="button" class="stp-btn" id="stp-manual-toggle" title="Pegar manualmente">📋</button>
        </div>
        <div class="stp-manual-box" id="stp-manual-box">
          <textarea class="stp-textarea" id="stp-manual-ta" placeholder="Mantén presionado aquí → Pegar..."></textarea>
          <button type="button" class="stp-btn stp-btn-primary" style="width:100%;" id="stp-manual-apply">Aplicar paquete pegado</button>
        </div>
        <div class="stp-status" id="stp-status"></div>
      </div>
    `;

    document.body.appendChild(barEl);

    statusEl = document.getElementById('stp-status');
    manualBoxEl = document.getElementById('stp-manual-box');
    manualTaEl = document.getElementById('stp-manual-ta');

    document.getElementById('stp-auto-btn').addEventListener('click', handleClipboardAutofill);
    document.getElementById('stp-manual-toggle').addEventListener('click', () => {
      manualBoxEl.classList.toggle('open');
      if (manualBoxEl.classList.contains('open')) manualTaEl.focus();
    });
    document.getElementById('stp-manual-apply').addEventListener('click', handleManualAutofill);
    manualTaEl.addEventListener('input', () => {
      const val = manualTaEl.value.trim();
      if (val.startsWith('{') && val.includes('"guias-stp-sii"') && val.endsWith('}')) {
        try {
          const pkg = parsePackageText(val);
          manualTaEl.blur();
          manualBoxEl.classList.remove('open');
          manualTaEl.value = '';
          applyPackage(pkg);
        } catch {}
      }
    });
    document.getElementById('stp-min-btn').addEventListener('click', () => {
      barEl.classList.toggle('stp-minimized');
    });
  }

  function resumePendingJobIfAny() {
    if (!getForm()) return;
    const job = storeGet(PENDING_JOB_KEY);
    if (!job || !job.pkg) return;

    storeRemove(PENDING_JOB_KEY);

    if (Date.now() - (job.savedAt || 0) > JOB_TTL_MS) {
      return;
    }

    setTimeout(() => {
      const res = fillInvoiceLines(job.pkg);
      showBarStatus(res.kind, res.message);
    }, 250);
  }

  injectFloatingBar();
  resumePendingJobIfAny();
})();
