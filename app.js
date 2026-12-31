/* App Móvil de Guías y Facturación — Sociedad de Transportes Pardo Ampuero */

const STORAGE_URL_KEY = 'stp_gas_url';
const STORAGE_PIN_KEY = 'stp_gas_pin';

const state = {
  connected: false,
  currentModule: 'inicio',
  authUser: null,
  catalog: {
    clientes: [],
    choferes: [],
    choferes_config: [],
    depositos: [],
    flota_propia: [],
    flota_empresas: [],
    detalle_col_j_options: ['', 'POR PAGAR', 'PORTEO', 'SIN IVA'],
    client_configs: [],
    usuarios_permisos: []
  },
  // Etapa 1
  photoQueue: [], // [{ id, name, base64, dataUrl, sizeKb }]
  extractedTrips: [],
  unassignedDocs: [],
  // Etapa 2
  pendingTrips: [],
  selectedClientFilter: null,
  selectedPendingRows: new Set(),
  lastInvoiceResult: null,
  capturedSiiPdf: null, // { base64, filename, sizeBytes, folio }
  // Etapa 3
  invoicedGroups: [],
  invoiceFilesCache: {},
  invoicePdfModalState: null,
  reparosLog: [],
  invFilterMonth: 'ALL',
  invLimit: 10,
  invExpanded: new Set(),
  // Buscador de Guías (Mód. 0.1)
  search: {
    trips: [],
    loaded: false,
    mode: 'single', // 'single' | 'batch'
    status: 'ALL',  // 'ALL' | 'PENDIENTE' | 'FACTURADA' | 'IMPAGA' | 'PAGADA'
    month: 'ALL',
    query: '',
    batchText: '',
    batchTokens: [],
    limit: 10,
    expanded: new Set(),
    photosCache: {}
  },
  // Resumen / Flota (Mód. 1 — reemplazo Hoja 8)
  resumenFlota: {
    preset: 'THIS_MONTH',
    fechaInicio: '',
    fechaFin: '',
    patente: 'ALL', // 'ALL' | 'PROPIA' | 'TERCEROS' | 'SIN_PATENTE' | '<PATENTE>'
    status: 'ALL',  // 'ALL' | 'PENDIENTE' | 'FACTURADA'
    query: '',
    limit: 10,
    expanded: new Set(),
    initialized: false
  },
  // Ajustes: Choferes
  choferesFilter: 'TODOS',
  choferesSearch: '',
  choferesLimit: 10,
  choferesExpanded: new Set(),
  // Ajustes: Flota
  flotaTypeFilter: 'TODOS',
  reparosLimit: 10,
  reparosExpanded: new Set(),
  clientsExpanded: new Set(),
  usersExpanded: new Set(),
  usersPinVisible: new Set(),
  // Módulo 1: Combustible
  fuel: {
    guidePhoto: null, // { name, base64, dataUrl, mimeType }
    purchaseItems: [],
    dashboard: null,
    histStatus: 'ALL', // 'ALL' | 'PENDIENTE' | 'PAGADO'
    histMonth: 'ALL',
    histSearch: '',
    histLimit: 10,
    expandedGroups: new Set(),
    cargasTruck: 'ALL',
    cargasMonth: 'ALL',
    cargasSearch: '',
    cargasLimit: 10,
    cargasExpanded: new Set()
  },
  // Módulo 2.1: Mantenimiento de Equipos (conserva estado Módulo 4 sin eliminar)
  maint: {
    dashboard: null,
    equipType: 'ALL',     // 'ALL' | 'CAMION' | 'SEMIRREMOLQUE'
    docsEquipType: 'ALL', // 'ALL' | 'CAMION' | 'SEMIRREMOLQUE'
    selectedTruck: 'ALL',
    stockTruck: 'ALL',
    docsTruck: 'ALL',
    compTruck: 'ALL',
    tallerType: 'PROPIO', // 'PROPIO' | 'EXTERNO'
    editingLogId: '',
    costMonth: '',
    docFile: null, // { name, base64, dataUrl, mimeType }
    logFile: null, // { name, base64, dataUrl, mimeType }
    purchaseItems: [],
    logStockItems: [],
    bitExpanded: new Set(),
    compExpanded: new Set(),
    bitLimit: 10,
    compLimit: 10
  },
  // Módulo 4: Insumos y Bodega
  insumos: {
    dashboard: null,
    editingGrupoId: '',
    movType: 'ALL',
    movExpanded: new Set(),
    movLimit: 10,
    stockExpanded: new Set(),
    stockLimit: 10
  },
  // Módulo 5: Flujo de Caja (Exclusivo Admin)
  flujo: {
    dashboard: null,
    month: '',
    filter: 'PENDIENTE', // 'PENDIENTE' | 'URGENTE' | 'PETROLEO' | 'CHEQUE' | 'PAGADO' | 'ALL'
    expanded: new Set(),
    limit: 10,
    plantillaDraft: []
  },
  // Módulo 7: Liquidaciones (Socios y Terceros — Exclusivo Admin)
  liq: {
    sociosCatalog: [],
    selectedSocio: '',
    month: '',
    socioRaw: null,
    sheet: null,
    tercerosCatalog: [],
    selectedTercero: '',
    terceroData: null,
    terceroMonthFilter: 'ALL',
    terceroPendingLimit: 10,
    terceroSelectedRows: new Set(),
    terceroHistFilter: 'ALL',
    terceroHistExpanded: new Set(),
    terceroHistLimit: 10,
    terceroFactFile: null
  },
  // Módulo 3: Choferes y Quincenas
  choferesMod: {
    dashboard: null,
    month: '',
    quincena: '',
    filter: 'TODOS', // 'TODOS' | 'PENDIENTES' | 'CERRADOS'
    search: '',
    limit: 10,
    expanded: new Set(),
    histFilter: 'ALL', // 'ALL' | 'ANTICIPO' | 'CIERRE_QUINCENA' | 'BONO_EXTRA' | 'SOCIO'
    histSearch: '',
    histLimit: 10,
    histExpanded: new Set(),
    receiptFile: null, // { name, base64, dataUrl, mimeType }
    closeTarget: null,
    extraTarget: null,
    pendingSharedTarget: false
  }
};

/* ========================= INIT ========================= */
document.addEventListener('DOMContentLoaded', () => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  document.getElementById('inputCamera').addEventListener('change', (e) => handleFilesSelected(e.target.files, e.target));
  document.getElementById('inputGallery').addEventListener('change', (e) => handleFilesSelected(e.target.files, e.target));
  document.getElementById('inputPdf').addEventListener('change', (e) => handleFilesSelected(e.target.files, e.target));
  document.getElementById('fuelGuideCamera').addEventListener('change', (e) => handleFuelGuideSelected(e.target.files, e.target));
  document.getElementById('fuelGuideGallery').addEventListener('change', (e) => handleFuelGuideSelected(e.target.files, e.target));
  document.getElementById('fuelGuidePdf').addEventListener('change', (e) => handleFuelGuideSelected(e.target.files, e.target));
  document.getElementById('mantDocCamera').addEventListener('change', (e) => handleMaintFileSelected(e.target.files, e.target, 'doc'));
  document.getElementById('mantDocGallery').addEventListener('change', (e) => handleMaintFileSelected(e.target.files, e.target, 'doc'));
  document.getElementById('mantDocPdf').addEventListener('change', (e) => handleMaintFileSelected(e.target.files, e.target, 'doc'));
  document.getElementById('mantLogCamera').addEventListener('change', (e) => handleMaintFileSelected(e.target.files, e.target, 'log'));
  document.getElementById('mantLogGallery').addEventListener('change', (e) => handleMaintFileSelected(e.target.files, e.target, 'log'));
  document.getElementById('mantLogPdf').addEventListener('change', (e) => handleMaintFileSelected(e.target.files, e.target, 'log'));
  const chRecCam = document.getElementById('chReceiptCamera');
  const chRecGal = document.getElementById('chReceiptGallery');
  if (chRecCam) chRecCam.addEventListener('change', (e) => handleChoferReceiptSelected(e.target.files, e.target));
  if (chRecGal) chRecGal.addEventListener('change', (e) => handleChoferReceiptSelected(e.target.files, e.target));

  document.getElementById('invDateInput').value = todayIso();
  document.getElementById('repFecha').value = todayIso();
  document.getElementById('fuelDate').value = todayIso();
  document.getElementById('loadDate').value = todayIso();
  document.getElementById('mantLogFecha').value = todayIso();
  document.getElementById('mantCompFecha').value = todayIso();

  resetFuelPurchaseForm();
  resetMaintPurchaseForm();
  openModule('inicio');

  // Soporte de enlace de invitación: ?api=<url>&u=<nombre> y Web Share Target: ?shared=chofer_comprobante
  let invitedUserName = '';
  try {
    const params = new URLSearchParams(window.location.search);
    const apiParam = (params.get('api') || '').trim();
    const uParam = (params.get('u') || '').trim();
    const sharedParam = (params.get('shared') || '').trim();
    if (sharedParam === 'chofer_comprobante') {
      state.choferesMod.pendingSharedTarget = true;
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (apiParam && /^https:\/\/script\.google\.com\//i.test(apiParam)) {
      localStorage.setItem(STORAGE_URL_KEY, apiParam);
      invitedUserName = uParam;
      window.history.replaceState({}, '', window.location.pathname);
    }
  } catch (e) {}

  const savedUrl = localStorage.getItem(STORAGE_URL_KEY) || '';
  const savedPin = localStorage.getItem(STORAGE_PIN_KEY) || '';
  document.getElementById('cfgUrl').value = savedUrl;
  document.getElementById('cfgPin').value = savedPin;

  if (invitedUserName && !savedPin) {
    const banner = document.getElementById('inviteWelcomeBanner');
    if (banner) {
      banner.innerHTML = `<b>👋 ¡Hola ${escapeHtml(invitedUserName)}!</b> La conexión con Google ya quedó configurada automáticamente. Solo ingresa tu <b>PIN personal</b> abajo y presiona <b>Guardar y Probar</b>.`;
      banner.style.display = 'block';
    }
    openModule('ajustes');
    const pinEl = document.getElementById('cfgPin');
    if (pinEl) setTimeout(() => pinEl.focus(), 200);
  } else if (savedUrl && savedPin) {
    testConnection(true);
  } else {
    document.getElementById('setupBanner').style.display = 'block';
  }

  restorePhotoQueueBackup();
});

/* ========================= RESPALDO LOCAL DE FOTOS (IndexedDB) ========================= */
const PHOTO_DB_NAME = 'stp_guias_backup_db';
const PHOTO_STORE_NAME = 'photo_queue';

function _openPhotoDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return resolve(null);
    const req = indexedDB.open(PHOTO_DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
        db.createObjectStore(PHOTO_STORE_NAME, { keyPath: 'k' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function savePhotoQueueBackup() {
  try {
    const db = await _openPhotoDb();
    if (!db) return;
    const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
    tx.objectStore(PHOTO_STORE_NAME).put({ k: 'current', items: state.photoQueue });
  } catch (e) {}
}

async function restorePhotoQueueBackup() {
  try {
    const db = await _openPhotoDb();
    if (!db) return;
    const tx = db.transaction(PHOTO_STORE_NAME, 'readonly');
    const req = tx.objectStore(PHOTO_STORE_NAME).get('current');
    req.onsuccess = () => {
      const rec = req.result;
      if (rec && Array.isArray(rec.items) && rec.items.length && state.photoQueue.length === 0) {
        state.photoQueue = rec.items;
        renderPhotoQueue();
        showToast(`💾 Se recuperaron ${rec.items.length} foto(s) guardadas de tu sesión anterior.`, 'ok');
      }
    };
  } catch (e) {}
}

function downloadQueuedPhotos() {
  if (!state.photoQueue.length) return;
  state.photoQueue.forEach((p, idx) => {
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = p.dataUrl;
      a.download = `${String(idx + 1).padStart(2, '0')}_${p.name || 'foto.jpg'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, idx * 180);
  });
  showToast(`Descargando ${state.photoQueue.length} foto(s) a tu dispositivo...`, 'ok');
}

/* ========================= HELPERS ========================= */
function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCLP(num) {
  const n = Math.round(Number(num) || 0);
  return '$' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showLoader(text = 'Procesando...') {
  document.getElementById('loaderText').textContent = text;
  document.getElementById('loaderOverlay').classList.add('open');
}

function hideLoader() {
  document.getElementById('loaderOverlay').classList.remove('open');
}

let toastTimer = null;
function showToast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast open ' + (type === 'err' ? 'err' : type === 'ok' ? 'ok' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('open'), 3800);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function openLightbox(src, title = 'Documento', opts = null) {
  document.getElementById('lightboxTitle').textContent = title;
  document.getElementById('lightboxImg').src = src;
  const actEl = document.getElementById('lightboxActions');
  state.lightboxCurrent = opts || null;
  if (actEl) {
    if (opts && (opts.dataUrl || opts.driveUrl)) {
      actEl.style.display = 'flex';
      actEl.innerHTML = `
        ${opts.dataUrl ? `<button type="button" class="btn btn-sm btn-primary" onclick="shareLightboxImage()">📤 Compartir</button>` : ''}
        ${opts.dataUrl ? `<button type="button" class="btn btn-sm btn-outline" onclick="downloadLightboxImage()">💾 Descargar</button>` : ''}
        ${opts.driveUrl ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(opts.driveUrl)}" target="_blank" rel="noopener" style="text-decoration:none;">🔗 Drive</a>` : ''}
      `;
    } else {
      actEl.style.display = 'none';
      actEl.innerHTML = '';
    }
  }
  document.getElementById('lightboxModal').classList.add('open');
}

function _dataUrlToFile(dataUrl, filename, fallbackMime = 'image/jpeg') {
  const parts = String(dataUrl || '').split(',');
  const mimeMatch = (parts[0] || '').match(/data:([^;]+);base64/i);
  const mime = mimeMatch ? mimeMatch[1] : fallbackMime;
  const bin = atob(parts[1] || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}

function _triggerDownloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function shareLightboxImage() {
  const cur = state.lightboxCurrent;
  if (!cur || !cur.dataUrl) return;
  const fname = cur.filename || 'guia_foto.jpg';
  const file = _dataUrlToFile(cur.dataUrl, fname);
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: cur.title || fname,
        text: cur.shareText || ''
      });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  _triggerDownloadDataUrl(cur.dataUrl, fname);
  showToast('💾 Foto descargada — lista para adjuntar en WhatsApp o correo.', 'ok');
}

function downloadLightboxImage() {
  const cur = state.lightboxCurrent;
  if (!cur || !cur.dataUrl) return;
  _triggerDownloadDataUrl(cur.dataUrl, cur.filename || 'guia_foto.jpg');
  showToast('💾 Foto descargada.', 'ok');
}

/* ========================= PERMISOS Y ROLES ========================= */
function isAdmin() {
  if (!state.authUser) return true; // antes de conectar, vista por defecto
  return Boolean(state.authUser.is_admin);
}

function hasPerm(permKey) {
  if (isAdmin()) return true;
  return Boolean(state.authUser && state.authUser.permisos && state.authUser.permisos[permKey]);
}

function canAccessModule(mod) {
  if (!state.connected || isAdmin()) return true;
  if (mod === 'facturacion') {
    return hasPerm('viajes_ver') || hasPerm('viajes_capturar') || hasPerm('viajes_editar');
  }
  if (mod === 'combustible') {
    return hasPerm('comb_ver') || hasPerm('comb_comprar') || hasPerm('comb_cargar') || hasPerm('comb_editar');
  }
  if (mod === 'mantenciones') {
    return hasPerm('mant_ver') || hasPerm('mant_registrar') || hasPerm('mant_editar');
  }
  if (mod === 'insumos') {
    return hasPerm('insumos_ver') || hasPerm('insumos_comprar') || hasPerm('insumos_editar') || hasPerm('mant_comprar');
  }
  if (mod === 'choferes') {
    return hasPerm('choferes_ver') || hasPerm('choferes_pagar') || hasPerm('choferes_cerrar');
  }
  if (mod === 'flujo' || mod === 'liquidaciones') {
    return isAdmin();
  }
  return true; // inicio y ajustes (conexión)
}

function getDefaultTabForModule(mod) {
  if (mod === 'facturacion') {
    if (hasPerm('viajes_capturar')) return 'capturar';
    if (hasPerm('viajes_ver') || hasPerm('viajes_editar')) return 'facturar';
    return 'reparos';
  }
  if (mod === 'combustible') {
    if (hasPerm('comb_comprar') || hasPerm('comb_ver') || hasPerm('comb_editar')) return 'comb-compras';
    if (hasPerm('comb_cargar')) return 'comb-cargas';
    return 'comb-rendimiento';
  }
  if (mod === 'mantenciones') {
    return 'mant-resumen';
  }
  if (mod === 'insumos') {
    if (hasPerm('insumos_comprar') || hasPerm('mant_comprar')) return 'ins-compras';
    return 'ins-stock';
  }
  if (mod === 'choferes') {
    return 'choferes-quincenas';
  }
  if (mod === 'flujo') return 'flujo-caja';
  if (mod === 'liquidaciones') return 'liq-socios';
  if (mod === 'ajustes') return 'ajustes-conexion';
  return 'inicio';
}

function applyPermissionsUI() {
  const admin = isAdmin();
  const user = state.authUser;

  // Badge en Hero Home
  const homeBadge = document.getElementById('homeUserBadge');
  if (homeBadge) {
    if (state.connected && user) {
      homeBadge.style.display = 'inline-flex';
      homeBadge.textContent = admin ? '👑 Admin General' : `👤 ${user.nombre}`;
    } else {
      homeBadge.style.display = 'none';
    }
  }

  // Tarjetas del Hub de Inicio
  const tileFact = document.getElementById('tile-facturacion');
  const tileComb = document.getElementById('tile-combustible');
  const tileMant = document.getElementById('tile-mantenciones');
  const tileChoferes = document.getElementById('tile-choferes');
  const tileIns = document.getElementById('tile-insumos');
  const tileFlujo = document.getElementById('tile-flujo');
  const tileLiq = document.getElementById('tile-liquidaciones');
  if (tileFact) tileFact.style.display = canAccessModule('facturacion') ? 'flex' : 'none';
  if (tileComb) tileComb.style.display = canAccessModule('combustible') ? 'flex' : 'none';
  if (tileMant) tileMant.style.display = canAccessModule('mantenciones') ? 'flex' : 'none';
  if (tileChoferes) tileChoferes.style.display = canAccessModule('choferes') ? 'flex' : 'none';
  if (tileIns) tileIns.style.display = canAccessModule('insumos') ? 'flex' : 'none';
  if (tileFlujo) tileFlujo.style.display = admin ? 'flex' : 'none';
  if (tileLiq) tileLiq.style.display = admin ? 'flex' : 'none';

  const tFactTitle = document.getElementById('tile-fact-title');
  const tFactDesc = document.getElementById('tile-fact-desc');
  if (tFactTitle && tFactDesc) {
    if (admin) {
      tFactTitle.textContent = 'Registro y Facturación';
      tFactDesc.textContent = 'Capturar guías con IA, facturar SII, PDF y reparos/NC';
    } else {
      tFactTitle.textContent = 'Viajes y Guías';
      tFactDesc.textContent = hasPerm('viajes_capturar')
        ? 'Capturar guías con IA, pendientes y buscador'
        : 'Consultar viajes pendientes y buscar guías';
    }
  }

  const canSeeAjustesSub = admin || hasPerm('ajustes_ver') || hasPerm('ajustes_editar');
  const canEditAjustesSub = admin || hasPerm('ajustes_editar');
  const tAjTitle = document.getElementById('tile-ajustes-title');
  const tAjDesc = document.getElementById('tile-ajustes-desc');
  if (tAjTitle && tAjDesc) {
    if (admin) {
      tAjTitle.textContent = 'Ajustes, Clientes y Flota';
      tAjDesc.textContent = 'Conexión Google, clientes, flota, choferes y permisos de usuarios';
    } else if (canSeeAjustesSub) {
      tAjTitle.textContent = 'Ajustes, Clientes y Flota';
      tAjDesc.textContent = canEditAjustesSub
        ? 'Conexión, clientes, flota y choferes'
        : 'Consulta de clientes, flota, choferes y sesión';
    } else {
      tAjTitle.textContent = 'Mi Conexión y Sesión';
      tAjDesc.textContent = 'Estado de conexión, permisos activos y cambio de PIN';
    }
  }

  // Navegación Módulo Viajes / Facturación (Pagos y Reparos/Historial son solo Admin)
  const navBtnCap = document.querySelector('#nav-facturacion .nav-btn[data-tab="capturar"]');
  const navBtnFact = document.querySelector('#nav-facturacion .nav-btn[data-tab="facturar"]');
  const navBtnPag = document.querySelector('#nav-facturacion .nav-btn[data-tab="pagos"]');
  const navBtnRep = document.querySelector('#nav-facturacion .nav-btn[data-tab="reparos"]');
  const navBtnBusc = document.querySelector('#nav-facturacion .nav-btn[data-tab="buscar"]');
  const navBtnResFlota = document.querySelector('#nav-facturacion .nav-btn[data-tab="resumen-flota"]');
  if (navBtnCap) navBtnCap.style.display = hasPerm('viajes_capturar') ? 'flex' : 'none';
  if (navBtnFact) navBtnFact.style.display = (hasPerm('viajes_ver') || hasPerm('viajes_editar') || admin) ? 'flex' : 'none';
  if (navBtnPag) navBtnPag.style.display = admin ? 'flex' : 'none';
  if (navBtnRep) navBtnRep.style.display = admin ? 'flex' : 'none';
  if (navBtnBusc) navBtnBusc.style.display = (hasPerm('viajes_ver') || hasPerm('viajes_editar') || admin) ? 'flex' : 'none';
  if (navBtnResFlota) navBtnResFlota.style.display = (hasPerm('viajes_ver') || hasPerm('viajes_editar') || admin) ? 'flex' : 'none';

  const lblFact = document.getElementById('navLabelFacturar');
  const lblRep = document.getElementById('navLabelReparos');
  if (lblFact) lblFact.textContent = admin ? 'Facturar' : 'Pendientes';
  if (lblRep) lblRep.textContent = admin ? 'Reparos/NC' : 'Historial';

  const pTitle = document.getElementById('pendingCardTitle');
  const pDesc = document.getElementById('pendingCardDesc');
  if (pTitle && pDesc) {
    if (admin) {
      pTitle.textContent = 'Pendientes por Facturar';
      pDesc.textContent = 'Selecciona un cliente y marca los viajes que vas a facturar ahora (todos juntos o por separado).';
    } else {
      pTitle.textContent = 'Viajes Pendientes';
      pDesc.textContent = hasPerm('viajes_editar')
        ? 'Consulta o edita los viajes pendientes por cliente.'
        : 'Vista de consulta de viajes pendientes por cliente.';
    }
  }

  const rTitle = document.getElementById('reparosCardTitle');
  const rDesc = document.getElementById('reparosCardDesc');
  if (rTitle && rDesc) {
    if (admin) {
      rTitle.textContent = 'Facturas Emitidas — Reparos y Notas de Crédito';
      rDesc.textContent = 'Si hubo un error de valor, datos o necesitas emitir una Nota de Crédito, busca la factura aquí y registra el reparo.';
    } else {
      rTitle.textContent = 'Historial de Facturas Emitidas';
      rDesc.textContent = 'Consulta las facturas emitidas por mes, cliente, guía o contenedor.';
    }
  }

  // Navegación y tarjetas Módulo Combustible
  const navBtnComp = document.querySelector('#nav-combustible .nav-btn[data-tab="comb-compras"]');
  const navBtnCarg = document.querySelector('#nav-combustible .nav-btn[data-tab="comb-cargas"]');
  const navBtnRend = document.querySelector('#nav-combustible .nav-btn[data-tab="comb-rendimiento"]');
  if (navBtnComp) navBtnComp.style.display = (hasPerm('comb_ver') || hasPerm('comb_comprar') || hasPerm('comb_editar')) ? 'flex' : 'none';
  if (navBtnCarg) navBtnCarg.style.display = (hasPerm('comb_ver') || hasPerm('comb_cargar') || hasPerm('comb_editar')) ? 'flex' : 'none';
  if (navBtnRend) navBtnRend.style.display = (hasPerm('comb_ver') || hasPerm('comb_editar')) ? 'flex' : 'none';

  const fuelFormCard = document.getElementById('fuelPurchaseFormCard');
  const fuelHistCard = document.getElementById('fuelComprasHistoryCard');
  const fuelLoadCard = document.getElementById('fuelLoadFormCard');
  if (fuelFormCard) fuelFormCard.style.display = hasPerm('comb_comprar') ? 'block' : 'none';
  if (fuelHistCard) fuelHistCard.style.display = (hasPerm('comb_ver') || hasPerm('comb_editar') || hasPerm('comb_comprar')) ? 'block' : 'none';
  if (fuelLoadCard) fuelLoadCard.style.display = hasPerm('comb_cargar') ? 'block' : 'none';

  document.querySelectorAll('.btn-init-bal').forEach((b) => {
    b.style.display = hasPerm('comb_editar') ? 'inline-flex' : 'none';
  });

  // Navegación y tarjetas Módulo 2.1: Mantenimiento de Equipos
  const navBtnMRes = document.querySelector('#nav-mantenciones .nav-btn[data-tab="mant-resumen"]');
  const navBtnMBit = document.querySelector('#nav-mantenciones .nav-btn[data-tab="mant-bitacora"]');
  const navBtnMDocs = document.querySelector('#nav-mantenciones .nav-btn[data-tab="mant-docs"]');
  const navBtnMAlert = document.querySelector('#nav-mantenciones .nav-btn[data-tab="mant-alertas"]');
  const canSeeMaint = hasPerm('mant_ver') || hasPerm('mant_registrar') || hasPerm('mant_comprar') || hasPerm('mant_editar');
  if (navBtnMRes) navBtnMRes.style.display = canSeeMaint ? 'flex' : 'none';
  if (navBtnMBit) navBtnMBit.style.display = (hasPerm('mant_ver') || hasPerm('mant_registrar') || hasPerm('mant_editar')) ? 'flex' : 'none';
  if (navBtnMDocs) navBtnMDocs.style.display = canSeeMaint ? 'flex' : 'none';
  if (navBtnMAlert) navBtnMAlert.style.display = canSeeMaint ? 'flex' : 'none';

  const mantLogCard = document.getElementById('mantLogFormCard');
  if (mantLogCard) mantLogCard.style.display = hasPerm('mant_registrar') ? 'block' : 'none';
  document.querySelectorAll('.btn-mant-edit').forEach((b) => {
    b.style.display = hasPerm('mant_editar') ? 'inline-flex' : 'none';
  });

  // Navegación y tarjetas Módulo 4: Insumos y Bodega
  const navBtnIComp = document.querySelector('#nav-insumos .nav-btn[data-tab="ins-compras"]');
  const navBtnIStock = document.querySelector('#nav-insumos .nav-btn[data-tab="ins-stock"]');
  const navBtnIMov = document.querySelector('#nav-insumos .nav-btn[data-tab="ins-movimientos"]');
  const canBuyIns = hasPerm('insumos_comprar') || hasPerm('mant_comprar');
  const canEditIns = hasPerm('insumos_editar') || hasPerm('mant_editar');
  const canSeeIns = canAccessModule('insumos');
  if (navBtnIComp) navBtnIComp.style.display = (canBuyIns || hasPerm('insumos_ver') || canEditIns) ? 'flex' : 'none';
  if (navBtnIStock) navBtnIStock.style.display = canSeeIns ? 'flex' : 'none';
  if (navBtnIMov) navBtnIMov.style.display = canSeeIns ? 'flex' : 'none';

  const mantPurchCard = document.getElementById('mantPurchaseFormCard');
  if (mantPurchCard) mantPurchCard.style.display = canBuyIns ? 'block' : 'none';
  document.querySelectorAll('.btn-ins-edit').forEach((b) => {
    b.style.display = canEditIns ? 'inline-flex' : 'none';
  });

  // Navegación Módulo 3: Choferes y Quincenas
  const navBtnChQ = document.querySelector('#nav-choferes .nav-btn[data-tab="choferes-quincenas"]');
  const navBtnChP = document.querySelector('#nav-choferes .nav-btn[data-tab="choferes-pago"]');
  const navBtnChH = document.querySelector('#nav-choferes .nav-btn[data-tab="choferes-historial"]');
  const canSeeCh = canAccessModule('choferes');
  if (navBtnChQ) navBtnChQ.style.display = canSeeCh ? 'flex' : 'none';
  if (navBtnChP) navBtnChP.style.display = hasPerm('choferes_pagar') ? 'flex' : 'none';
  if (navBtnChH) navBtnChH.style.display = canSeeCh ? 'flex' : 'none';

  // Navegación Ajustes (Clientes, Flota y Choferes según permiso; Usuarios solo Admin)
  const navAj = document.getElementById('nav-ajustes');
  ['ajustes-clientes', 'ajustes-flota', 'ajustes-choferes'].forEach((t) => {
    const b = document.querySelector(`#nav-ajustes .nav-btn[data-tab="${t}"]`);
    if (b) b.style.display = canSeeAjustesSub ? 'flex' : 'none';
  });
  const navAjUsers = document.querySelector('#nav-ajustes .nav-btn[data-tab="ajustes-usuarios"]');
  if (navAjUsers) navAjUsers.style.display = admin ? 'flex' : 'none';
  if (navAj && state.currentModule === 'ajustes') {
    navAj.style.display = canSeeAjustesSub ? 'flex' : 'none';
  }
  document.querySelectorAll('.btn-ajustes-edit').forEach((b) => {
    b.style.display = canEditAjustesSub ? '' : 'none';
  });

  // Tarjeta "Mis Permisos Activos" para usuarios no-admin
  const myPermCard = document.getElementById('myPermissionsCard');
  const myPermList = document.getElementById('myPermissionsList');
  const myPermTitle = document.getElementById('myPermTitle');
  if (myPermCard && myPermList) {
    if (state.connected && !admin && user) {
      myPermCard.style.display = 'block';
      if (myPermTitle) myPermTitle.textContent = `Permisos de ${user.nombre}`;
      const badges = [];
      if (hasPerm('viajes_ver')) badges.push('<span class="badge badge-info">👁️ Ver viajes</span>');
      if (hasPerm('viajes_capturar')) badges.push('<span class="badge badge-ok">📷 Capturar viajes</span>');
      if (hasPerm('viajes_editar')) badges.push('<span class="badge badge-warn">✏️ Editar viajes</span>');
      if (hasPerm('comb_ver')) badges.push('<span class="badge badge-info">📊 Ver combustible</span>');
      if (hasPerm('comb_comprar')) badges.push('<span class="badge badge-ok">🛢️ Subir compras petróleo</span>');
      if (hasPerm('comb_cargar')) badges.push('<span class="badge badge-ok">⛽ Registrar cargas</span>');
      if (hasPerm('comb_editar')) badges.push('<span class="badge badge-warn">✏️ Editar combustible</span>');
      if (hasPerm('mant_ver')) badges.push('<span class="badge badge-info">🔧 Ver mantenciones</span>');
      if (hasPerm('mant_registrar')) badges.push('<span class="badge badge-ok">📋 Anotar bitácora</span>');
      if (hasPerm('mant_editar')) badges.push('<span class="badge badge-warn">✏️ Editar mantenciones</span>');
      if (hasPerm('insumos_ver')) badges.push('<span class="badge badge-info">📦 Ver insumos y stock</span>');
      if (hasPerm('insumos_comprar') || hasPerm('mant_comprar')) badges.push('<span class="badge badge-ok">🛒 Compras insumos</span>');
      if (hasPerm('insumos_editar')) badges.push('<span class="badge badge-warn">✏️ Editar bodega</span>');
      if (hasPerm('ajustes_ver')) badges.push('<span class="badge badge-info">⚙️ Ver Clientes, Flota y Choferes</span>');
      if (hasPerm('ajustes_editar')) badges.push('<span class="badge badge-warn">✏️ Editar Clientes, Flota y Choferes</span>');
      if (hasPerm('choferes_ver')) badges.push('<span class="badge badge-info">👷 Ver Quincenas Choferes</span>');
      if (hasPerm('choferes_pagar')) badges.push('<span class="badge badge-ok">💸 Registrar Anticipos Choferes</span>');
      if (hasPerm('choferes_cerrar')) badges.push('<span class="badge badge-warn">✅ Cerrar Quincenas (Col O)</span>');
      myPermList.innerHTML = badges.length
        ? badges.join('')
        : '<span class="small muted">Sin módulos habilitados aún. Pide al Administrador que active tus permisos.</span>';
    } else {
      myPermCard.style.display = 'none';
    }
  }

  const logoutBtn = document.getElementById('btnLogoutPin');
  if (logoutBtn) logoutBtn.style.display = state.connected ? 'inline-flex' : 'none';

  // Re-renderizar listas ya cargadas para aplicar visibilidad de botones
  if (state.connected) {
    renderClientConfigs();
    renderFlotaConfigs();
    renderChoferesConfig();
  }
  if (state.pendingTrips.length) renderPendingSection();
  if (state.invoicedGroups.length) renderInvoicedHistory();
  if (state.fuel.dashboard) {
    renderFuelComprasHistory();
    renderFuelCargasHistory();
  }
}

function logoutPinSession() {
  if (!confirm('¿Cerrar tu sesión y borrar el PIN guardado en este dispositivo?')) return;
  localStorage.removeItem(STORAGE_PIN_KEY);
  document.getElementById('cfgPin').value = '';
  state.connected = false;
  state.authUser = null;
  state.pendingTrips = [];
  state.invoicedGroups = [];
  state.invoiceFilesCache = {};
  state.search.trips = [];
  state.search.loaded = false;
  state.search.photosCache = {};
  state.fuel.dashboard = null;
  state.maint.dashboard = null;
  state.insumos.dashboard = null;
  state.flujo.dashboard = null;
  state.choferesMod.dashboard = null;
  const pill = document.getElementById('connPill');
  pill.textContent = 'Sin configurar';
  pill.className = 'status-pill';
  document.getElementById('connDetails').innerHTML = '';
  document.getElementById('setupBanner').style.display = 'block';
  applyPermissionsUI();
  openModule('ajustes');
  showToast('Sesión cerrada. Ingresa un PIN para volver a conectar.', 'info');
}

function openModule(mod) {
  if (mod !== 'inicio' && mod !== 'ajustes' && !canAccessModule(mod)) {
    showToast('No tienes permiso para acceder a este módulo.', 'err');
    return;
  }
  state.currentModule = mod;
  const backBtn = document.getElementById('btnBackHome');
  const titleEl = document.getElementById('headerTitle');
  const subEl = document.getElementById('headerSub');
  const navFact = document.getElementById('nav-facturacion');
  const navComb = document.getElementById('nav-combustible');
  const navMant = document.getElementById('nav-mantenciones');
  const navChoferes = document.getElementById('nav-choferes');
  const navIns = document.getElementById('nav-insumos');
  const navFlujo = document.getElementById('nav-flujo');
  const navLiq = document.getElementById('nav-liquidaciones');
  const navAj = document.getElementById('nav-ajustes');

  navFact.style.display = 'none';
  navComb.style.display = 'none';
  if (navMant) navMant.style.display = 'none';
  if (navChoferes) navChoferes.style.display = 'none';
  if (navIns) navIns.style.display = 'none';
  if (navFlujo) navFlujo.style.display = 'none';
  if (navLiq) navLiq.style.display = 'none';
  if (navAj) navAj.style.display = 'none';

  if (mod === 'inicio') {
    backBtn.style.display = 'none';
    titleEl.textContent = 'Pardo Ampuero';
    subEl.textContent = 'Gestión de Transporte';
    switchTab('inicio');
  } else if (mod === 'facturacion') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = isAdmin() ? 'Registro y Facturación' : 'Viajes y Guías';
    subEl.textContent = isAdmin() ? 'Guías · SII · Reparos' : 'Consulta · Guías';
    navFact.style.display = 'flex';
    switchTab(getDefaultTabForModule('facturacion'));
  } else if (mod === 'combustible') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = 'Combustible';
    subEl.textContent = 'Estanque 5.000 L · Flota';
    navComb.style.display = 'flex';
    switchTab(getDefaultTabForModule('combustible'));
    if (state.connected && !state.fuel.dashboard) {
      loadFuelDashboard(false);
    }
  } else if (mod === 'mantenciones') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = 'Mantenimiento de Equipos';
    subEl.textContent = 'Camiones · Semirremolques · Docs';
    if (navMant) navMant.style.display = 'flex';
    switchTab(getDefaultTabForModule('mantenciones'));
    if (state.connected && !state.maint.dashboard) {
      loadMaintDashboard(false);
    }
  } else if (mod === 'choferes') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = 'Choferes y Quincenas';
    subEl.textContent = 'Viajes · Anticipos IA · Col O';
    if (navChoferes) navChoferes.style.display = 'flex';
    populateChoferesModSelects();
    switchTab(getDefaultTabForModule('choferes'));
    if (state.connected && !state.choferesMod.dashboard) {
      loadChoferesDashboard(false);
    }
  } else if (mod === 'insumos') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = 'Insumos y Bodega';
    subEl.textContent = 'Compras IA · Stock · Kardex';
    if (navIns) navIns.style.display = 'flex';
    switchTab(getDefaultTabForModule('insumos'));
    if (state.connected && !state.insumos.dashboard) {
      loadInsumosDashboard(false);
    }
  } else if (mod === 'flujo') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = 'Flujo de Caja';
    subEl.textContent = 'Balance · Banco · Pagos por cubrir';
    if (navFlujo) navFlujo.style.display = 'flex';
    switchTab('flujo-caja');
    if (state.connected && !state.flujo.dashboard) {
      loadFlujoDashboard(false);
    }
  } else if (mod === 'liquidaciones') {
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = 'Liquidaciones';
    subEl.textContent = 'Socios · Terceros';
    if (navLiq) navLiq.style.display = 'flex';
    switchTab('liq-socios');
    if (state.connected) {
      initLiquidacionesModule();
    }
  } else if (mod === 'ajustes') {
    const canSeeAj = isAdmin() || hasPerm('ajustes_ver') || hasPerm('ajustes_editar');
    backBtn.style.display = 'inline-flex';
    titleEl.textContent = canSeeAj ? 'Ajustes y Flota' : 'Mi Conexión';
    subEl.textContent = isAdmin()
      ? 'Conexión · Clientes · Flota · Choferes · Usuarios'
      : (canSeeAj ? 'Conexión · Clientes · Flota · Choferes' : 'Sesión y permisos');
    if (navAj) navAj.style.display = canSeeAj ? 'flex' : 'none';
    switchTab('ajustes-conexion');
  }
}

function switchTab(tabName) {
  // Compatibilidad con llamadas antiguas switchTab('ajustes')
  if (tabName === 'ajustes') {
    openModule('ajustes');
    return;
  }
  const canSeeAjSub = isAdmin() || hasPerm('ajustes_ver') || hasPerm('ajustes_editar');
  if (!isAdmin() && (tabName === 'ajustes-usuarios' || tabName.startsWith('flujo-') || tabName.startsWith('liq-'))) {
    tabName = (tabName.startsWith('flujo-') || tabName.startsWith('liq-')) ? 'inicio' : 'ajustes-conexion';
  }
  if (!canSeeAjSub && (tabName === 'ajustes-clientes' || tabName === 'ajustes-flota' || tabName === 'ajustes-choferes')) {
    tabName = 'ajustes-conexion';
  }
  if (!isAdmin() && (tabName === 'pagos' || tabName === 'reparos')) {
    tabName = getDefaultTabForModule('facturacion');
  }
  const navFact = document.getElementById('nav-facturacion');
  const navComb = document.getElementById('nav-combustible');
  const navMant = document.getElementById('nav-mantenciones');
  const navIns = document.getElementById('nav-insumos');
  const navFlujo = document.getElementById('nav-flujo');
  const navLiq = document.getElementById('nav-liquidaciones');
  const navAj = document.getElementById('nav-ajustes');

  if ((tabName === 'capturar' || tabName === 'facturar' || tabName === 'pagos' || tabName === 'reparos' || tabName === 'buscar' || tabName === 'resumen-flota') && state.currentModule !== 'facturacion') {
    state.currentModule = 'facturacion';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = isAdmin() ? 'Registro y Facturación' : 'Viajes y Guías';
    document.getElementById('headerSub').textContent = isAdmin() ? 'Guías · SII · Pagos · Reparos · Buscar · Flota' : 'Consulta · Guías · Flota';
    navFact.style.display = 'flex';
    navComb.style.display = 'none';
    if (navMant) navMant.style.display = 'none';
    if (navIns) navIns.style.display = 'none';
    if (navFlujo) navFlujo.style.display = 'none';
    if (navAj) navAj.style.display = 'none';
  }
  if (tabName.startsWith('comb-') && state.currentModule !== 'combustible') {
    state.currentModule = 'combustible';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = 'Combustible';
    document.getElementById('headerSub').textContent = 'Estanque 5.000 L · Flota';
    navFact.style.display = 'none';
    navComb.style.display = 'flex';
    if (navMant) navMant.style.display = 'none';
    if (navIns) navIns.style.display = 'none';
    if (navFlujo) navFlujo.style.display = 'none';
    if (navAj) navAj.style.display = 'none';
  }
  if (tabName.startsWith('mant-') && state.currentModule !== 'mantenciones') {
    state.currentModule = 'mantenciones';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = 'Mantenimiento de Equipos';
    document.getElementById('headerSub').textContent = 'Camiones · Semirremolques · Docs';
    navFact.style.display = 'none';
    navComb.style.display = 'none';
    if (navMant) navMant.style.display = 'flex';
    if (navIns) navIns.style.display = 'none';
    if (navFlujo) navFlujo.style.display = 'none';
    if (navAj) navAj.style.display = 'none';
  }
  if (tabName.startsWith('ins-') && state.currentModule !== 'insumos') {
    state.currentModule = 'insumos';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = 'Insumos y Bodega';
    document.getElementById('headerSub').textContent = 'Compras IA · Stock · Kardex';
    navFact.style.display = 'none';
    navComb.style.display = 'none';
    if (navMant) navMant.style.display = 'none';
    if (navIns) navIns.style.display = 'flex';
    if (navFlujo) navFlujo.style.display = 'none';
    if (navAj) navAj.style.display = 'none';
  }
  if (tabName.startsWith('flujo-') && state.currentModule !== 'flujo') {
    state.currentModule = 'flujo';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = 'Flujo de Caja';
    document.getElementById('headerSub').textContent = 'Balance · Banco · Pagos por cubrir';
    navFact.style.display = 'none';
    navComb.style.display = 'none';
    if (navMant) navMant.style.display = 'none';
    if (navIns) navIns.style.display = 'none';
    if (navFlujo) navFlujo.style.display = 'flex';
    if (navLiq) navLiq.style.display = 'none';
    if (navAj) navAj.style.display = 'none';
  }
  if (tabName.startsWith('liq-') && state.currentModule !== 'liquidaciones') {
    state.currentModule = 'liquidaciones';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = 'Liquidaciones';
    document.getElementById('headerSub').textContent = 'Socios · Terceros';
    navFact.style.display = 'none';
    navComb.style.display = 'none';
    if (navMant) navMant.style.display = 'none';
    if (navIns) navIns.style.display = 'none';
    if (navFlujo) navFlujo.style.display = 'none';
    if (navLiq) navLiq.style.display = 'flex';
    if (navAj) navAj.style.display = 'none';
  }
  if (tabName.startsWith('ajustes-') && state.currentModule !== 'ajustes') {
    state.currentModule = 'ajustes';
    document.getElementById('btnBackHome').style.display = 'inline-flex';
    document.getElementById('headerTitle').textContent = isAdmin() ? 'Ajustes y Flota' : 'Mi Conexión';
    document.getElementById('headerSub').textContent = isAdmin() ? 'Conexión · Clientes · Flota · Usuarios' : 'Sesión y permisos';
    navFact.style.display = 'none';
    navComb.style.display = 'none';
    if (navMant) navMant.style.display = 'none';
    if (navIns) navIns.style.display = 'none';
    if (navFlujo) navFlujo.style.display = 'none';
    if (navAj) navAj.style.display = isAdmin() ? 'flex' : 'none';
  }

  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  const panel = document.getElementById('tab-' + tabName);
  if (panel) panel.classList.add('active');
  const btn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
  if (btn) btn.classList.add('active');

  if (tabName === 'facturar' && state.connected && state.pendingTrips.length === 0) {
    loadPendingTrips();
  } else if ((tabName === 'pagos' || tabName === 'reparos') && state.connected) {
    if (state.invoicedGroups.length === 0) loadInvoicedHistory();
    else {
      renderPagosSection();
      renderInvoicedHistory();
    }
  } else if (tabName === 'buscar' && state.connected) {
    if (!state.search.loaded) loadSearchTrips(false);
    else renderSearchTrips();
  } else if (tabName === 'resumen-flota' && state.connected) {
    if (!state.resumenFlota.initialized) initResumenFlotaDates();
    if (!state.search.loaded) loadResumenFlota(false);
    else renderResumenFlota();
  } else if (tabName.startsWith('comb-') && state.connected && !state.fuel.dashboard) {
    loadFuelDashboard(false);
  } else if (tabName === 'comb-cargas') {
    updateSelectedTruckStockHint();
  } else if (tabName.startsWith('mant-') && state.connected && !state.maint.dashboard) {
    loadMaintDashboard(false);
  } else if (tabName.startsWith('ins-') && state.connected && !state.insumos.dashboard) {
    loadInsumosDashboard(false);
  } else if (tabName.startsWith('flujo-') && state.connected) {
    if (!state.flujo.dashboard) loadFlujoDashboard(false);
    else if (tabName === 'flujo-fijos') renderFlujoPlantilla();
  } else if (tabName === 'liq-socios' && state.connected) {
    if (!state.liq.sociosCatalog.length) loadLiqSociosCatalog();
  } else if (tabName === 'liq-terceros' && state.connected) {
    if (!state.liq.tercerosCatalog.length) loadLiqTercerosCatalog();
  }
}

/* ========================= API CLIENT ========================= */
async function apiCall(action, payload = {}) {
  const url = (localStorage.getItem(STORAGE_URL_KEY) || '').trim();
  const pin = (localStorage.getItem(STORAGE_PIN_KEY) || '').trim();
  if (!url || !pin) {
    switchTab('ajustes');
    throw new Error('Primero configura la URL de Apps Script y tu PIN en Ajustes.');
  }

  // Usar text/plain evita CORS preflight (OPTIONS) que Google Apps Script no soporta.
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, pin, ...payload })
  });

  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch (e) {
    throw new Error('Respuesta inesperada de Apps Script. Verifica que la Web App esté publicada como "Cualquier persona".');
  }

  if (!data.ok) {
    throw new Error(data.error || 'Error desconocido en el servidor.');
  }
  if (
    action === 'save_pending_trips' ||
    action === 'update_pending_trip' ||
    action === 'delete_pending_trips' ||
    action === 'finalize_invoice' ||
    action === 'set_invoice_paid_status' ||
    action === 'register_reparo_nc'
  ) {
    state.search.loaded = false;
  }
  return data;
}

/* ========================= CONEXIÓN Y AJUSTES ========================= */
async function saveConnectionSettings() {
  const url = document.getElementById('cfgUrl').value.trim();
  const pin = document.getElementById('cfgPin').value.trim();
  if (!url || !pin) {
    showToast('Ingresa la URL de Apps Script y tu PIN.', 'err');
    return;
  }
  localStorage.setItem(STORAGE_URL_KEY, url);
  localStorage.setItem(STORAGE_PIN_KEY, pin);
  await testConnection(false);
}

async function testConnection(silent = false) {
  const pill = document.getElementById('connPill');
  if (!silent) showLoader('Probando conexión con Google Drive y Sheets...');
  try {
    const res = await apiCall('get_catalog', {});
    state.connected = true;
    state.catalog = res.catalog;
    state.authUser = res.auth_user || { is_admin: true, id: 'ADMIN', nombre: 'Admin General', permisos: {} };
    pill.textContent = state.authUser.is_admin ? '● Admin' : `● ${state.authUser.nombre}`;
    pill.className = 'status-pill ok';
    document.getElementById('setupBanner').style.display = 'none';
    const invBanner = document.getElementById('inviteWelcomeBanner');
    if (invBanner) invBanner.style.display = 'none';

    const info = res.status || {};
    const yearBadge = document.getElementById('homeYearBadge');
    if (yearBadge) {
      const sheetName = String(info.spreadsheet_name || '').trim();
      const yearMatch = sheetName.match(/\b(20\d{2})\b/);
      const isTest = /PRUEBA/i.test(sheetName);
      if (yearMatch) {
        yearBadge.textContent = isTest ? `${yearMatch[1]} PRUEBA` : yearMatch[1];
        yearBadge.title = sheetName;
        yearBadge.classList.toggle('is-test', isTest);
        yearBadge.style.display = 'inline-flex';
      } else if (sheetName) {
        yearBadge.textContent = sheetName;
        yearBadge.title = sheetName;
        yearBadge.classList.toggle('is-test', isTest);
        yearBadge.style.display = 'inline-flex';
      } else {
        yearBadge.style.display = 'none';
      }
    }
    document.getElementById('connDetails').innerHTML = `
      <div><b>Sesión:</b> ${escapeHtml(state.authUser.nombre)} ${state.authUser.is_admin ? '(Admin General)' : '(Usuario)'}</div>
      <div><b>Planilla:</b> ${escapeHtml(info.spreadsheet_name || 'Conectada')}</div>
      <div><b>Carpeta Facturas:</b> ${escapeHtml(info.root_folder_name || 'Facturas Sociedad')}</div>
      <div><b>Carpeta Combustible:</b> ${escapeHtml(info.fuel_folder_name || 'Combustible')}</div>
      <div><b>Carpeta Mantenciones:</b> ${escapeHtml(info.maint_folder_name || 'Mantenciones y Compras')}</div>
      ${info.user_email ? `<div><b>Cuenta Gmail:</b> ${escapeHtml(info.user_email)}</div>` : ''}
      <div><b>Gemini API Key:</b> ${info.gemini_configured ? '✅ Configurada' : '❌ Falta configurar GEMINI_API_KEY en Apps Script'}</div>
    `;
    renderClientConfigs();
    renderFlotaConfigs();
    renderChoferesConfig();
    renderUsersConfig();
    populateFuelTruckSelects();
    populateMaintTruckSelects();
    populateChoferesModSelects();
    applyPermissionsUI();
    if (canAccessModule('insumos')) {
      loadInsumosDashboard(false);
    }
    if (state.choferesMod.pendingSharedTarget && canAccessModule('choferes')) {
      consumePendingShareTargetIfAny();
    }
    if (!silent) showToast(`Conectado como ${state.authUser.nombre}.`, 'ok');
  } catch (err) {
    state.connected = false;
    pill.textContent = '● Sin conexión';
    pill.className = 'status-pill err';
    document.getElementById('setupBanner').style.display = 'block';
    document.getElementById('connDetails').innerHTML = `<span style="color:#fca5a5;">${escapeHtml(err.message)}</span>`;
    if (!silent) showToast(err.message, 'err');
  } finally {
    if (!silent) hideLoader();
  }
}

function getClientConfig(clienteName) {
  const norm = String(clienteName || '').trim().toUpperCase();
  const found = (state.catalog.client_configs || []).find(
    (c) => String(c.cliente || '').trim().toUpperCase() === norm
  );
  if (found) return found;
  const titleCase = norm
    ? norm.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())
    : 'Varios';
  return {
    cliente: norm,
    carpeta_drive: titleCase,
    nombre_archivo: titleCase,
    correos_para: '',
    correos_cc: '',
    modo_default: 'individual',
    notas: '',
    rut: ''
  };
}

function toggleClientConfigCard(idx) {
  if (state.clientsExpanded.has(idx)) {
    state.clientsExpanded.delete(idx);
  } else {
    state.clientsExpanded.add(idx);
  }
  renderClientConfigs();
}

function renderClientConfigs() {
  const container = document.getElementById('clientConfigList');
  const configs = state.catalog.client_configs || [];
  if (!configs.length) {
    container.innerHTML = '<p class="muted">Conecta tu Apps Script para cargar el directorio de clientes.</p>';
    return;
  }

  const q = String(document.getElementById('clientConfigSearch')?.value || '').trim().toLowerCase();
  const rows = configs
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => {
      if (!q) return true;
      return `${c.cliente || ''} ${c.rut || ''} ${c.carpeta_drive || ''} ${c.correos_para || ''}`
        .toLowerCase()
        .includes(q);
    });

  if (!rows.length) {
    container.innerHTML = '<p class="muted">No se encontraron clientes con ese filtro.</p>';
    return;
  }

  const ro = !(isAdmin() || hasPerm('ajustes_editar'));
  container.innerHTML = rows
    .map(({ c, idx }) => {
      const isOpen = state.clientsExpanded.has(idx) || !c.cliente;
      const modoTxt = c.modo_default === 'agrupada' ? 'Agrupada' : 'Individual';
      return `
      <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
        <div class="fuel-hist-summary" onclick="toggleClientConfigCard(${idx})">
          <div class="fuel-hist-top">
            <div>
              <span class="fuel-hist-chev">▸</span>
              <b>${escapeHtml(c.cliente || 'Nuevo cliente')}</b>
              ${c.rut ? `<span class="small muted"> · ${escapeHtml(c.rut)}</span>` : ''}
            </div>
            <span class="badge badge-info">${modoTxt}</span>
          </div>
          <div class="small muted" style="margin-top:2px; padding-left:18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            Carpeta: ${escapeHtml(c.carpeta_drive || '-')} · ${escapeHtml(c.correos_para || 'Sin correos')}
          </div>
        </div>
        <div class="fuel-hist-details" style="padding-top:10px;">
          <fieldset ${ro ? 'disabled' : ''} style="border:0; padding:0; margin:0; min-width:0;">
          <div class="form-grid">
            <div class="field">
              <label>Cliente (Planilla)</label>
              <input type="text" value="${escapeHtml(c.cliente)}" onchange="state.catalog.client_configs[${idx}].cliente = this.value.toUpperCase().trim()" />
            </div>
            <div class="field">
              <label>Modo Facturación</label>
              <select onchange="state.catalog.client_configs[${idx}].modo_default = this.value">
                <option value="agrupada" ${c.modo_default === 'agrupada' ? 'selected' : ''}>Agrupada</option>
                <option value="individual" ${c.modo_default !== 'agrupada' ? 'selected' : ''}>Individual</option>
              </select>
            </div>
            <div class="field">
              <label>Carpeta en Facturas Sociedad</label>
              <input type="text" value="${escapeHtml(c.carpeta_drive)}" onchange="state.catalog.client_configs[${idx}].carpeta_drive = this.value.trim()" />
            </div>
            <div class="field">
              <label>Nombre en archivo PDF</label>
              <input type="text" value="${escapeHtml(c.nombre_archivo)}" onchange="state.catalog.client_configs[${idx}].nombre_archivo = this.value.trim()" />
            </div>
            <div class="field">
              <label>RUT Facturación SII</label>
              <input type="text" placeholder="Ej. 76.346.702-3" value="${escapeHtml(c.rut || '')}" onchange="state.catalog.client_configs[${idx}].rut = this.value.trim()" />
            </div>
            <div class="field">
              <label>Plazo Pago (días)</label>
              <input type="number" min="1" max="180" value="${Number(c.plazo_dias) || 30}" onchange="state.catalog.client_configs[${idx}].plazo_dias = Math.max(1, parseInt(this.value, 10) || 30)" />
            </div>
            <div class="field full">
              <label>Correos Para (separados por coma)</label>
              <input type="text" placeholder="correo1@empresa.cl, correo2@empresa.cl" value="${escapeHtml(c.correos_para)}" onchange="state.catalog.client_configs[${idx}].correos_para = this.value.trim()" />
            </div>
            <div class="field full">
              <label>Correos CC (opcional)</label>
              <input type="text" value="${escapeHtml(c.correos_cc || '')}" onchange="state.catalog.client_configs[${idx}].correos_cc = this.value.trim()" />
            </div>
          </div>
          </fieldset>
        </div>
      </div>
    `;
    })
    .join('');
}

function addClientConfigRow() {
  const newIdx = state.catalog.client_configs.length;
  state.catalog.client_configs.push({
    cliente: '',
    carpeta_drive: '',
    nombre_archivo: '',
    correos_para: '',
    correos_cc: '',
    modo_default: 'individual',
    notas: '',
    rut: ''
  });
  state.clientsExpanded.add(newIdx);
  renderClientConfigs();
}

async function saveClientConfigs() {
  const valid = state.catalog.client_configs.filter((c) => c.cliente && c.cliente.trim());
  showLoader('Guardando directorio de clientes en Google Sheets...');
  try {
    const res = await apiCall('save_client_config', { client_configs: valid });
    state.catalog.client_configs = res.client_configs || valid;
    state.invoicedGroups = []; // Forzar recarga en Pagos con los nuevos plazos/RUTs
    renderClientConfigs();
    showToast('Directorio de clientes guardado en App_Config_Clientes.', 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ========================= COMPRESIÓN DE FOTOS ========================= */
function compressImage(file, maxDim = 1500, quality = 0.80) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen no válida.'));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (Math.max(w, h) > maxDim) {
          const scale = maxDim / Math.max(w, h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        const sizeKb = Math.round((base64.length * 3) / 4 / 1024);
        resolve({ dataUrl, base64, sizeKb, width: w, height: h });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error leyendo archivo.'));
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.readAsDataURL(file);
  });
}

/* ========================= ETAPA 1: CAPTURA Y EXTRACCIÓN ========================= */
let _pdfJsPromise = null;
function ensurePdfJsLoaded() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (_pdfJsPromise) return _pdfJsPromise;
  _pdfJsPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    sc.onload = () => {
      if (!window.pdfjsLib) return reject(new Error('No se pudo inicializar el lector de PDF.'));
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    sc.onerror = () => {
      _pdfJsPromise = null;
      reject(new Error('Error cargando lector de PDF (requiere conexión a internet).'));
    };
    document.head.appendChild(sc);
  });
  return _pdfJsPromise;
}

async function renderPdfFileToJpegs(file, maxDim = 1500, quality = 0.82) {
  const pdfjsLib = await ensurePdfJsLoaded();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const totalPages = pdf.numPages || 0;
  const stem = (file.name || 'documento').replace(/\.pdf$/i, '').replace(/[^\w\-]+/g, '_');
  const pagesOut = [];

  for (let p = 1; p <= totalPages; p++) {
    showLoader(`Convirtiendo PDF "${file.name}" (pág. ${p} de ${totalPages})...`);
    const page = await pdf.getPage(p);
    const vp1 = page.getViewport({ scale: 1 });
    const baseMax = Math.max(vp1.width, vp1.height) || 842;
    const scale = Math.min(2.6, Math.max(1.5, maxDim / baseMax));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1];
    const sizeKb = Math.round((base64.length * 3) / 4 / 1024);
    pagesOut.push({
      name: totalPages > 1 ? `${stem}_p${String(p).padStart(2, '0')}.jpg` : `${stem}.jpg`,
      base64,
      dataUrl,
      sizeKb
    });
  }
  return pagesOut;
}

async function handleFilesSelected(fileList, inputEl) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  showLoader(`Optimizando ${files.length} archivo(s)...`);
  try {
    let addedPages = 0;
    for (const file of files) {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (isPdf) {
        const pdfPages = await renderPdfFileToJpegs(file, 1800, 0.86);
        for (const pg of pdfPages) {
          state.photoQueue.push({
            id: 'ph_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            name: pg.name,
            base64: pg.base64,
            dataUrl: pg.dataUrl,
            sizeKb: pg.sizeKb
          });
          addedPages++;
        }
      } else {
        const compressed = await compressImage(file, 1800, 0.84);
        const idx = state.photoQueue.length + 1;
        const baseName = file.name && !/^image\./i.test(file.name)
          ? file.name.replace(/\.[^.]+$/, '') + '.jpg'
          : `foto_${String(idx).padStart(2, '0')}.jpg`;
        state.photoQueue.push({
          id: 'ph_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          name: baseName,
          base64: compressed.base64,
          dataUrl: compressed.dataUrl,
          sizeKb: compressed.sizeKb
        });
        addedPages++;
      }
    }
    renderPhotoQueue();
    savePhotoQueueBackup();
    if (files.some((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''))) {
      showToast(`📄 PDF convertido: ${addedPages} página(s) lista(s) para analizar con IA.`, 'ok');
    }
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    if (inputEl) inputEl.value = '';
    hideLoader();
  }
}

function renderPhotoQueue() {
  const queueEl = document.getElementById('photoQueue');
  const countEl = document.getElementById('queueCount');
  const controlsEl = document.getElementById('queueControls');

  const totalKb = state.photoQueue.reduce((s, p) => s + p.sizeKb, 0);
  countEl.textContent = `${state.photoQueue.length} foto(s)` + (totalKb ? ` · ${(totalKb / 1024).toFixed(1)} MB` : '');
  controlsEl.style.display = state.photoQueue.length ? 'flex' : 'none';

  queueEl.innerHTML = state.photoQueue
    .map(
      (p, i) => `
      <div class="photo-tile">
        <span class="photo-badge">#${i + 1}</span>
        <img src="${p.dataUrl}" alt="${escapeHtml(p.name)}" onclick="openLightbox('${p.dataUrl}', '#${i + 1} ${escapeHtml(p.name)}')" />
        <div class="photo-actions">
          <button title="Mover izquierda" onclick="movePhoto(${i}, -1)" ${i === 0 ? 'disabled' : ''}>◀</button>
          <button title="Mover derecha" onclick="movePhoto(${i}, 1)" ${i === state.photoQueue.length - 1 ? 'disabled' : ''}>▶</button>
          <button class="del" title="Quitar" onclick="removePhoto(${i})">✕</button>
        </div>
      </div>
    `
    )
    .join('');
}

function movePhoto(idx, dir) {
  const target = idx + dir;
  if (target < 0 || target >= state.photoQueue.length) return;
  const tmp = state.photoQueue[idx];
  state.photoQueue[idx] = state.photoQueue[target];
  state.photoQueue[target] = tmp;
  renderPhotoQueue();
  savePhotoQueueBackup();
}

function removePhoto(idx) {
  state.photoQueue.splice(idx, 1);
  renderPhotoQueue();
  savePhotoQueueBackup();
}

function clearPhotoQueue() {
  state.photoQueue = [];
  state.extractedTrips = [];
  state.unassignedDocs = [];
  renderPhotoQueue();
  savePhotoQueueBackup();
  document.getElementById('extractedSection').style.display = 'none';
  document.getElementById('stage1Success').style.display = 'none';
}

async function analyzePhotos() {
  if (!state.photoQueue.length) return;
  document.getElementById('stage1Success').style.display = 'none';
  const totalPhotos = state.photoQueue.length;
  const tStart = Date.now();
  const CHUNK_SIZE = 5;

  try {
    const photosPayload = state.photoQueue.map((p, idx) => ({
      name: `${String(idx + 1).padStart(2, '0')}_${p.name}`,
      orig_id: p.id,
      base64: p.base64
    }));

    let res = null;
    let preferredModel = '';
    let totalReforzadas = 0;
    const modelosUsados = new Set();

    try {
      const allExtracciones = [];
      const totalChunks = Math.ceil(photosPayload.length / CHUNK_SIZE);

      for (let c = 0; c < totalChunks; c++) {
        const from = c * CHUNK_SIZE;
        const to = Math.min(from + CHUNK_SIZE, photosPayload.length);
        const chunk = photosPayload.slice(from, to);

        if (totalChunks > 1) {
          showLoader(`Analizando lote ${c + 1} de ${totalChunks} (fotos ${from + 1}–${to} de ${totalPhotos}) con Gemini IA...`);
        } else {
          showLoader(`Analizando ${totalPhotos} foto(s) con Gemini IA...`);
        }

        const chunkRes = await apiCall('extract_photos_chunk', {
          photos: chunk,
          preferred_model: preferredModel
        });

        const chunkExts = chunkRes.extracciones || [];
        chunkExts.forEach((doc, localIdx) => {
          doc.indice_imagen = from + localIdx + 1;
          allExtracciones.push(doc);
        });

        if (chunkRes.modelo_usado) {
          preferredModel = chunkRes.modelo_usado;
          modelosUsados.add(chunkRes.modelo_usado);
        }
        totalReforzadas += Number(chunkRes.reforzadas_flash || 0);
      }

      showLoader(`Cuadrando ${totalPhotos} foto(s) y verificando duplicados...`);
      res = await apiCall('build_trips_from_extractions', {
        extracciones: allExtracciones,
        check_duplicates: true
      });
    } catch (chunkErr) {
      // Respaldo automático si Apps Script aún no fue re-desplegado con extract_photos_chunk
      const msg = String(chunkErr && chunkErr.message || '').toLowerCase();
      if (msg.includes('no reconocida') || msg.includes('desconocida')) {
        showLoader(`Analizando ${totalPhotos} foto(s) con Gemini IA...`);
        res = await apiCall('process_photos', {
          photos: photosPayload,
          check_duplicates: true
        });
        if (res.modelo_usado) modelosUsados.add(res.modelo_usado);
        totalReforzadas += Number(res.reforzadas_flash || 0);
      } else {
        throw chunkErr;
      }
    }

    // Mapear nombres enviados de vuelta al dataUrl local para vista previa
    const idToPhoto = {};
    state.photoQueue.forEach((p, idx) => {
      idToPhoto[`${String(idx + 1).padStart(2, '0')}_${p.name}`] = p;
    });

    state.extractedTrips = (res.viajes || []).map((t) => {
      t._localPhotos = (t.archivos || []).map((fname) => idToPhoto[fname]).filter(Boolean);
      return t;
    });
    state.unassignedDocs = res.sin_asignar || [];

    renderExtractedTrips();
    document.getElementById('extractedSection').style.display = 'block';
    document.getElementById('extractedSection').scrollIntoView({ behavior: 'smooth' });

    const elapsedSec = Math.max(1, Math.round((Date.now() - tStart) / 1000));
    const modelLabel = Array.from(modelosUsados).join(', ');
    const extraParts = [`${elapsedSec}s`];
    if (modelLabel) extraParts.push(modelLabel);
    if (totalReforzadas > 0) extraParts.push(`${totalReforzadas} reforz. Flash`);
    showToast(`Listo: ${state.extractedTrips.length} viaje(s) (${extraParts.join(' · ')}).`, 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function renderExtractedTrips() {
  const listEl = document.getElementById('extractedTripsList');
  const sumEl = document.getElementById('extractedSummary');
  const unEl = document.getElementById('unassignedBox');

  const verdes = state.extractedTrips.filter((t) => t.semaforo === 'VERDE').length;
  const amarillos = state.extractedTrips.filter((t) => t.semaforo === 'AMARILLO').length;
  const rojos = state.extractedTrips.filter((t) => t.semaforo === 'ROJO').length;
  sumEl.innerHTML = `
    <span class="badge badge-verde">🟢 ${verdes} Verde</span>
    <span class="badge badge-amarillo">🟡 ${amarillos} Amarillo</span>
    <span class="badge badge-rojo">🔴 ${rojos} Rojo</span>
  `;

  if (state.unassignedDocs.length) {
    unEl.innerHTML = `
      <div class="alert-banner">
        <b>${state.unassignedDocs.length} foto(s) sin asignar:</b>
        ${state.unassignedDocs.map((d) => escapeHtml(d.archivo + ' (' + d.tipo_documento + ')')).join(', ')}
      </div>
    `;
  } else {
    unEl.innerHTML = '';
  }

  const clientesOpts = (state.catalog.clientes || [])
    .map((c) => `<option value="${escapeHtml(c)}"></option>`)
    .join('');
  const choferesOpts = (state.catalog.choferes || [])
    .map((c) => `<option value="${escapeHtml(c)}"></option>`)
    .join('');
  const depOpts = (state.catalog.depositos || [])
    .map((d) => `<option value="${escapeHtml(d)}"></option>`)
    .join('');

  listEl.innerHTML = `
    <datalist id="dlClientes">${clientesOpts}</datalist>
    <datalist id="dlChoferes">${choferesOpts}</datalist>
    <datalist id="dlDepositos">${depOpts}</datalist>
    ${state.extractedTrips.map((t, idx) => renderTripCardHtml(t, idx)).join('')}
  `;
}

function renderTripCardHtml(t, idx) {
  const semClass = t.semaforo === 'VERDE' ? 'badge-verde' : t.semaforo === 'AMARILLO' ? 'badge-amarillo' : 'badge-rojo';
  const semIcon = t.semaforo === 'VERDE' ? '🟢' : t.semaforo === 'AMARILLO' ? '🟡' : '🔴';

  const thumbs = (t._localPhotos || [])
    .map(
      (p) => `<img class="thumb-mini" src="${p.dataUrl}" onclick="openLightbox('${p.dataUrl}', '${escapeHtml(p.name)}')" />`
    )
    .join('');

  const msgs = [
    ...(t.errores || []).map((m) => `<li class="msg-item msg-err">❌ ${escapeHtml(m)}</li>`),
    ...(t.alertas || []).map((m) => `<li class="msg-item msg-warn">⚠️ ${escapeHtml(m)}</li>`),
    ...(t.notas_resueltas || []).map((m) => `<li class="msg-item msg-ok">✅ ${escapeHtml(m)}</li>`)
  ].join('');

  const approveBtn =
    t.semaforo === 'AMARILLO'
      ? `<button class="btn btn-sm btn-warning" onclick="approveManualTrip(${idx})">✔ Aprobar</button>`
      : '';

  return `
    <div class="trip-card ${t.semaforo}">
      <div class="trip-head">
        <div>
          <strong>${escapeHtml(t.id)} · ${escapeHtml(t.cliente || 'SIN CLIENTE')}</strong>
          <span class="badge ${semClass}" style="margin-left:6px;">${semIcon} ${t.semaforo}</span>
        </div>
        <div class="btn-row">
          ${approveBtn}
          <span class="money">${formatCLP(t.valor_neto)} neto</span>
        </div>
      </div>

      ${thumbs ? `<div class="thumb-strip">${thumbs}</div>` : ''}
      ${msgs ? `<ul class="msg-list">${msgs}</ul>` : ''}

      <div class="form-grid cols-3">
        <div class="field">
          <label>Cliente</label>
          <select onchange="updateExtractedCliente(${idx}, this.value, this)">
            ${(() => {
              const cur = String(t.cliente || '').trim().toUpperCase();
              const base = getAllClientesOptions();
              if (cur && !base.includes(cur)) base.unshift(cur);
              return [`<option value="">(Seleccionar)</option>`]
                .concat(base.map((cl) => `<option value="${escapeHtml(cl)}" ${cur === cl ? 'selected' : ''}>${escapeHtml(cl)}</option>`))
                .concat([`<option value="__OTRO__">➕ Otro (escribir)...</option>`])
                .join('');
            })()}
          </select>
        </div>
        <div class="field">
          <label>N° Guía</label>
          <input type="text" value="${escapeHtml(t.numero_guia || '')}" onchange="updateExtractedField(${idx}, 'numero_guia', this.value)" />
        </div>
        <div class="field">
          <label>Contenedor</label>
          <input type="text" value="${escapeHtml(t.contenedor_excel || t.contenedor_normalizado || '')}" onchange="updateExtractedContainer(${idx}, this.value)" />
        </div>
        <div class="field">
          <label>Nave</label>
          <input type="text" value="${escapeHtml(t.nave || '')}" onchange="updateExtractedField(${idx}, 'nave', this.value.toUpperCase())" />
        </div>
        <div class="field">
          <label>Fecha Viaje</label>
          <input type="date" value="${escapeHtml(t.fecha_viaje || '')}" onchange="updateExtractedField(${idx}, 'fecha_viaje', this.value)" />
        </div>
        <div class="field">
          <label>Depósito</label>
          <select onchange="updateExtractedDeposito(${idx}, this.value, this)">
            ${(() => {
              const cur = String(t.deposito || t.deposito_raw || '').trim().toUpperCase();
              const base = (state.catalog.depositos || []).slice();
              if (cur && !base.includes(cur)) base.unshift(cur);
              return [`<option value="">(Seleccionar)</option>`]
                .concat(base.map((dep) => `<option value="${escapeHtml(dep)}" ${cur === dep ? 'selected' : ''}>${escapeHtml(dep)}</option>`))
                .concat([`<option value="__OTRO__">➕ Otro (escribir)...</option>`])
                .join('');
            })()}
          </select>
        </div>
        <div class="field">
          <label>Fecha Devolución</label>
          <input type="date" value="${escapeHtml(t.fecha_devolucion || '')}" onchange="updateExtractedField(${idx}, 'fecha_devolucion', this.value)" />
        </div>
        <div class="field">
          <label>Flete Base Neto</label>
          <input type="number" value="${t.valor_flete ?? ''}" onchange="updateExtractedField(${idx}, 'valor_flete', Number(this.value))" />
        </div>
        <div class="field">
          <label>Adicional Neto</label>
          <input type="number" value="${t.valor_adicional ?? 0}" onchange="updateExtractedField(${idx}, 'valor_adicional', Number(this.value))" />
        </div>
        <div class="field">
          <label>Concepto Adicional</label>
          <input type="text" placeholder="Ej. ESTADIA" value="${escapeHtml(t.detalle_adicional || '')}" onchange="updateExtractedField(${idx}, 'detalle_adicional', this.value)" />
        </div>
        <div class="field">
          <label>Patente Camión</label>
          <select onchange="updateExtractedPlateSelect(${idx}, this.value, this)">
            ${(() => {
              const cur = String(t.camion || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
              const base = getAllCamionPlatesOptions();
              if (cur && !base.includes(cur)) base.unshift(cur);
              const opts = [`<option value="">(Seleccionar)</option>`]
                .concat(base.map((p) => `<option value="${escapeHtml(p)}" ${cur === p ? 'selected' : ''}>${escapeHtml(p)}</option>`))
                .concat([`<option value="__OTRO__">➕ Otra patente (escribir)...</option>`]);
              return opts.join('');
            })()}
          </select>
        </div>
        <div class="field">
          <label>Chofer</label>
          <select onchange="updateExtractedChofer(${idx}, this.value, this)">
            ${(() => {
              const cur = String(t.chofer || '').trim().toUpperCase();
              const base = (state.catalog.choferes || []).slice();
              if (cur && !base.includes(cur)) base.unshift(cur);
              const opts = [`<option value="">(Seleccionar)</option>`]
                .concat(base.map((ch) => `<option value="${escapeHtml(ch)}" ${cur === ch ? 'selected' : ''}>${escapeHtml(ch)}</option>`))
                .concat([`<option value="__OTRO__">➕ Otro (escribir)...</option>`]);
              return opts.join('');
            })()}
          </select>
        </div>
        <div class="field">
          <label>Etiqueta (Col J)</label>
          <select onchange="updateExtractedColJ(${idx}, this.value)">
            ${['', 'POR PAGAR', 'PORTEO', 'SIN IVA']
              .map((opt) => `<option value="${opt}" ${(t.detalle_col_j || '') === opt ? 'selected' : ''}>${opt || '(Vacío)'}</option>`)
              .join('')}
          </select>
        </div>
      </div>
    </div>
  `;
}

function updateExtractedField(idx, field, val) {
  state.extractedTrips[idx][field] = val;
  if (field === 'cliente_raw') state.extractedTrips[idx].cliente = val;
  if (field === 'deposito_raw') state.extractedTrips[idx].deposito = String(val || '').trim().toUpperCase();
  if (field === 'valor_flete' || field === 'valor_adicional') {
    const f = Number(state.extractedTrips[idx].valor_flete) || 0;
    const a = Number(state.extractedTrips[idx].valor_adicional) || 0;
    state.extractedTrips[idx].valor_neto = f + a;
  }
}

function updateExtractedDeposito(idx, val, selectEl) {
  let finalVal = val;
  if (val === '__OTRO__') {
    const custom = prompt('Escribe el nombre del depósito:');
    if (custom && custom.trim()) {
      finalVal = custom.trim().toUpperCase();
      state.extractedTrips[idx].deposito_raw = finalVal;
      state.extractedTrips[idx].deposito = finalVal;
      renderExtractedTrips();
      return;
    }
    if (selectEl) selectEl.value = String(state.extractedTrips[idx].deposito || '').trim().toUpperCase();
    return;
  }
  state.extractedTrips[idx].deposito_raw = finalVal;
  state.extractedTrips[idx].deposito = finalVal;
}

function getAllCamionPlatesOptions() {
  const trailerSet = new Set();
  (state.catalog.flota_empresas || []).forEach((f) => {
    const te = String(f.tipo_equipo || '').trim().toUpperCase();
    if (te === 'SEMIRREMOLQUE' || te === 'RAMPLA') {
      const p = String(f.patente || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (p) trailerSet.add(p);
    }
  });
  const ordered = [];
  const seen = new Set();
  const add = (raw) => {
    const p = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!p || seen.has(p) || trailerSet.has(p)) return;
    seen.add(p);
    ordered.push(p);
  };
  // 1. Flota propia primero (solo camiones)
  (state.catalog.flota_propia && state.catalog.flota_propia.length
    ? state.catalog.flota_propia
    : ['DKXP21', 'DKXP22', 'BBPS68', 'YW8114']
  ).forEach(add);
  // 2. Camiones registrados en App_Flota_Empresas (excluyendo semirremolques/ramplas e inactivos)
  (state.catalog.flota_empresas || []).forEach((f) => {
    if (f.activo === 'NO') return;
    const te = String(f.tipo_equipo || 'CAMION').trim().toUpperCase();
    if (te === 'SEMIRREMOLQUE' || te === 'RAMPLA') return;
    add(f.patente);
  });
  // 3. Patentes extras guardadas localmente en este dispositivo
  try {
    const saved = JSON.parse(localStorage.getItem('stp_extra_plates') || '[]');
    if (Array.isArray(saved)) saved.forEach(add);
  } catch {}
  // 4. Patentes frecuentes vistas en viajes pendientes
  (state.pendingTrips || []).forEach((t) => add(t.camion));
  return ordered;
}

function rememberExtraPlate(plate) {
  const p = String(plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!p) return;
  try {
    const saved = JSON.parse(localStorage.getItem('stp_extra_plates') || '[]');
    const list = Array.isArray(saved) ? saved : [];
    if (!list.includes(p)) {
      list.push(p);
      localStorage.setItem('stp_extra_plates', JSON.stringify(list.slice(-30)));
    }
  } catch {}
}

function updateExtractedPlateSelect(idx, val, selectEl) {
  if (val === '__OTRO__') {
    const custom = prompt('Escribe la patente del camión (ej. ABCD12):');
    const clean = String(custom || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (clean) {
      rememberExtraPlate(clean);
      updateExtractedPlate(idx, clean, true);
      return;
    }
    if (selectEl) selectEl.value = String(state.extractedTrips[idx].camion || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    return;
  }
  updateExtractedPlate(idx, val, true);
}

function updateExtractedPlate(idx, val, shouldRender) {
  const plate = String(val || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const t = state.extractedTrips[idx];
  t.camion = plate;
  if (!t.detalle_col_j_editado) {
    const propia = new Set(state.catalog.flota_propia || ['DKXP21', 'DKXP22', 'BBPS68', 'YW8114']);
    const esTerc = Boolean((plate && !propia.has(plate)) || (!plate && t.chofer === 'CRIS'));
    t.es_tercero = esTerc;
    t.detalle_col_j = esTerc ? 'POR PAGAR' : '';
  }
  if (shouldRender) renderExtractedTrips();
}

function updateExtractedContainer(idx, val) {
  state.extractedTrips[idx].contenedor_guia = val;
  if (state.extractedTrips[idx].tiene_eir) state.extractedTrips[idx].contenedor_eir = val;
}

function getAllClientesOptions() {
  const set = new Set(state.catalog.clientes || []);
  (state.catalog.client_configs || []).forEach((c) => {
    const nm = String(c.cliente || '').trim().toUpperCase();
    if (nm) set.add(nm);
  });
  return [...set].sort();
}

function updateExtractedCliente(idx, val, selectEl) {
  let finalVal = val;
  if (val === '__OTRO__') {
    const custom = prompt('Escribe el nombre del cliente:');
    if (custom && custom.trim()) {
      finalVal = custom.trim().toUpperCase();
      state.extractedTrips[idx].cliente_raw = finalVal;
      state.extractedTrips[idx].cliente = finalVal;
      renderExtractedTrips();
      return;
    }
    if (selectEl) selectEl.value = String(state.extractedTrips[idx].cliente || '').trim().toUpperCase();
    return;
  }
  state.extractedTrips[idx].cliente_raw = finalVal;
  state.extractedTrips[idx].cliente = finalVal;
}

function updateExtractedChofer(idx, val, selectEl) {
  let finalVal = val;
  if (val === '__OTRO__') {
    const custom = prompt('Escribe el nombre del chofer:');
    if (custom && custom.trim()) {
      finalVal = custom.trim().toUpperCase();
      state.extractedTrips[idx].chofer = finalVal;
      state.extractedTrips[idx].chofer_editado = true;
      renderExtractedTrips();
      return;
    }
    if (selectEl) selectEl.value = String(state.extractedTrips[idx].chofer || '').trim().toUpperCase();
    return;
  }
  state.extractedTrips[idx].chofer = finalVal;
  state.extractedTrips[idx].chofer_editado = true;
}

function updateExtractedColJ(idx, val) {
  state.extractedTrips[idx].detalle_col_j = val;
  state.extractedTrips[idx].detalle_col_j_editado = true;
}

async function approveManualTrip(idx) {
  state.extractedTrips[idx].aprobado_manual = true;
  await recalculateExtracted();
}

async function recalculateExtracted() {
  showLoader('Recalculando semáforo y validaciones...');
  try {
    const cleanTrips = state.extractedTrips.map(({ _localPhotos, ...rest }) => rest);
    const res = await apiCall('recalculate_trips', {
      trips: cleanTrips,
      check_duplicates: true
    });
    const prevPhotos = state.extractedTrips.map((t) => t._localPhotos || []);
    state.extractedTrips = (res.viajes || []).map((t, i) => {
      t._localPhotos = prevPhotos[i] || [];
      return t;
    });
    renderExtractedTrips();
    showToast('Viajes recalculados.', 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function savePendingTrips() {
  const includeYellow = document.getElementById('chkSaveYellow').checked;
  const allowed = includeYellow ? ['VERDE', 'AMARILLO'] : ['VERDE'];
  const toSave = state.extractedTrips.filter((t) => allowed.includes(t.semaforo));

  if (!toSave.length) {
    showToast('No hay viajes en VERDE (o marca incluir AMARILLO) para guardar.', 'err');
    return;
  }

  showLoader(`Guardando ${toSave.length} viaje(s) en Registro Viajes y subiendo fotos a Drive...`);
  try {
    const payloadTrips = toSave.map(({ _localPhotos, ...rest }) => ({
      ...rest,
      photos_data: (_localPhotos || []).map((p) => ({
        name: p.name,
        base64: p.base64
      }))
    }));

    const res = await apiCall('save_pending_trips', { trips: payloadTrips });
    const box = document.getElementById('stage1Success');
    box.style.display = 'block';
    box.innerHTML = `
      <div style="font-weight:700; margin-bottom:6px;">✅ ¡Guardado en Google Drive y Registro Viajes!</div>
      <div class="small">
        • Viajes agregados (pendientes de facturar): <b>${res.agregados}</b><br/>
        • Omitidos por duplicado: <b>${res.omitidos_duplicados || 0}</b><br/>
        • Fotos respaldadas en Drive: <b>${res.fotos_guardadas || 0}</b>
      </div>
      <div class="btn-row" style="margin-top:10px;">
        <button class="btn btn-sm btn-primary" onclick="clearPhotoQueue(); switchTab('facturar'); loadPendingTrips();">
          🧾 Ir a Pendientes por Facturar
        </button>
        <button class="btn btn-sm btn-outline" onclick="clearPhotoQueue()">
          📷 Capturar más guías
        </button>
      </div>
    `;
    state.pendingTrips = []; // Forzar recarga en pestaña Facturar
    showToast(`${res.agregados} viaje(s) guardado(s) como pendientes.`, 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ========================= ETAPA 2: PENDIENTES Y FACTURACIÓN ========================= */
async function loadPendingTrips() {
  showLoader('Cargando viajes pendientes desde Registro Viajes...');
  try {
    const res = await apiCall('get_pending_trips', {});
    state.pendingTrips = res.pendientes || [];
    state.selectedPendingRows.clear();

    const clients = [...new Set(state.pendingTrips.map((t) => t.cliente || 'SIN CLIENTE'))].sort();
    if (!clients.includes(state.selectedClientFilter)) {
      state.selectedClientFilter = clients[0] || null;
    }
    renderPendingSection();
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function renderPendingSection() {
  const chipsEl = document.getElementById('pendingClientChips');
  const listEl = document.getElementById('pendingListContainer');
  document.getElementById('stage2Success').style.display = 'none';

  if (!state.pendingTrips.length) {
    chipsEl.innerHTML = '';
    listEl.innerHTML = '<p class="muted">🎉 No tienes viajes pendientes por facturar en <b>Registro Viajes</b>.</p>';
    document.getElementById('billingBox').style.display = 'none';
    return;
  }

  const counts = {};
  state.pendingTrips.forEach((t) => {
    const c = t.cliente || 'SIN CLIENTE';
    counts[c] = (counts[c] || 0) + 1;
  });

  const clients = Object.keys(counts).sort();
  chipsEl.innerHTML = clients
    .map(
      (c) => `
      <button class="chip ${c === state.selectedClientFilter ? 'active' : ''}" onclick="selectPendingClient('${escapeHtml(c)}')">
        <span>${escapeHtml(c)}</span>
        <span class="cnt">${counts[c]}</span>
      </button>
    `
    )
    .join('');

  const filtered = state.pendingTrips.filter((t) => (t.cliente || 'SIN CLIENTE') === state.selectedClientFilter);
  const selectedForClient = filtered.filter((t) => state.selectedPendingRows.has(t.row_num));

  // Para KITTY: botones rápidos para seleccionar todas las guías de una misma NAVE en 1 toque
  let naveChipsHtml = '';
  if (state.selectedClientFilter === 'KITTY' && filtered.length) {
    const naveCounts = {};
    filtered.forEach((t) => {
      const nv = (t.nave || 'SIN NAVE').trim().toUpperCase();
      naveCounts[nv] = (naveCounts[nv] || 0) + 1;
    });
    const naves = Object.keys(naveCounts).sort();
    naveChipsHtml = `
      <div style="margin-bottom:10px;">
        <div class="small muted" style="margin-bottom:4px;">🚢 Seleccionar por Nave (Kitty factura por nave):</div>
        <div class="chips" style="margin:0;">
          ${naves
            .map(
              (nv) => `
              <button class="chip" onclick="selectPendingByNave('${escapeHtml(nv)}')">
                <span>${escapeHtml(nv)}</span>
                <span class="cnt">${naveCounts[nv]}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  const canEditPending = hasPerm('viajes_editar');
  const canBillPending = isAdmin();
  const showCheckboxes = canBillPending || canEditPending;

  listEl.innerHTML = `
    ${canBillPending ? naveChipsHtml : ''}
    <div class="btn-row" style="margin-bottom:10px; justify-content:space-between; align-items:center;">
      <span class="small muted">${filtered.length} viaje(s) pendiente(s) de <b>${escapeHtml(state.selectedClientFilter)}</b></span>
      ${
        showCheckboxes
          ? `<div class="btn-row">
              <button class="btn btn-sm btn-outline" onclick="selectAllPendingForClient(true)">Marcar todos</button>
              <button class="btn btn-sm btn-outline" onclick="selectAllPendingForClient(false)">Ninguno</button>
              ${canEditPending ? `<button class="btn btn-sm btn-danger" onclick="deleteSelectedPendingTrips()" ${selectedForClient.length === 0 ? 'disabled' : ''}>🗑️ Eliminar${selectedForClient.length ? ` (${selectedForClient.length})` : ''}</button>` : ''}
            </div>`
          : ''
      }
    </div>
    ${filtered
      .map((t) => {
        const checked = showCheckboxes && state.selectedPendingRows.has(t.row_num);
        const photoBadge =
          t.fotos_count > 0
            ? `<span class="badge badge-verde">📷 ${t.fotos_count} foto(s)</span>`
            : `<span class="badge badge-amarillo">⚠️ Sin fotos</span>`;
        return `
          <div class="pending-item ${checked ? 'selected' : ''}">
            ${showCheckboxes ? `<input type="checkbox" ${checked ? 'checked' : ''} onchange="togglePendingRow(${t.row_num}, this.checked)" />` : ''}
            <div class="pending-body">
              <div class="pending-top">
                <strong>Guía ${escapeHtml(t.numero_guia || 'S/N')} · ${escapeHtml(t.contenedor || 'S/N')}</strong>
                <span class="money">${formatCLP(t.valor_neto)}</span>
              </div>
              <div class="small muted" style="margin-top:3px;">
                Fila ${t.row_num} · Viaje: ${escapeHtml(_formatDateCl(t.fecha_viaje))} · Chofer: ${escapeHtml(t.chofer || '-')} · Camión: ${escapeHtml(t.camion || '-')}
                ${t.nave ? ` · Nave: <b>${escapeHtml(t.nave)}</b>` : ''}
                ${t.detalle_col_l ? ` · <b>${escapeHtml(t.detalle_col_l)}</b>` : ''}
                ${t.detalle_col_j ? ` · [${escapeHtml(t.detalle_col_j)}]` : ''}
              </div>
              <div class="btn-row" style="margin-top:7px; align-items:center;">
                ${photoBadge}
                ${canEditPending ? `<button class="btn btn-sm btn-outline" onclick="openEditPendingModal(${t.row_num})">✏️ Editar / +Fotos</button>` : ''}
              </div>
            </div>
          </div>
        `;
      })
      .join('')}
  `;

  updateBillingBox();
}

function selectPendingClient(cliente) {
  state.selectedClientFilter = cliente;
  state.selectedPendingRows.clear();
  state.siiFormatMode = 'auto';
  renderPendingSection();
}

function selectAllPendingForClient(selectAll) {
  const filtered = state.pendingTrips.filter((t) => (t.cliente || 'SIN CLIENTE') === state.selectedClientFilter);
  filtered.forEach((t) => {
    if (selectAll) state.selectedPendingRows.add(t.row_num);
    else state.selectedPendingRows.delete(t.row_num);
  });
  renderPendingSection();
}

function selectPendingByNave(naveUpper) {
  state.selectedPendingRows.clear();
  const filtered = state.pendingTrips.filter((t) => (t.cliente || 'SIN CLIENTE') === state.selectedClientFilter);
  filtered.forEach((t) => {
    const nv = (t.nave || 'SIN NAVE').trim().toUpperCase();
    if (nv === naveUpper) state.selectedPendingRows.add(t.row_num);
  });
  renderPendingSection();
}

function togglePendingRow(rowNum, isChecked) {
  if (isChecked) state.selectedPendingRows.add(rowNum);
  else state.selectedPendingRows.delete(rowNum);
  renderPendingSection();
}

async function deleteSelectedPendingTrips() {
  const selected = state.pendingTrips.filter((t) => state.selectedPendingRows.has(t.row_num));
  if (!selected.length) {
    showToast('Marca al menos un viaje para eliminar.', 'err');
    return;
  }

  const guiasList = selected.map((t) => `• Guía ${t.numero_guia || 'S/N'} (${t.contenedor || 'S/N'})`).join('\n');
  const ok = confirm(
    `¿Eliminar ${selected.length} viaje(s) pendiente(s) de Registro Viajes y enviar sus fotos a la papelera de Google Drive?\n\n${guiasList}`
  );
  if (!ok) return;

  showLoader(`Eliminando ${selected.length} registro(s)...`);
  try {
    const res = await apiCall('delete_pending_trips', {
      row_numbers: selected.map((t) => t.row_num)
    });
    state.selectedPendingRows.clear();
    await loadPendingTrips();
    showToast(
      `Eliminados ${res.eliminados || 0} registro(s) y ${res.fotos_eliminadas || 0} foto(s) enviadas a la papelera de Drive.`,
      'ok'
    );
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function updateBillingBox() {
  const box = document.getElementById('billingBox');
  if (!isAdmin()) {
    box.style.display = 'none';
    return;
  }
  const selected = state.pendingTrips.filter((t) => state.selectedPendingRows.has(t.row_num));

  if (!selected.length) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  const cliente = state.selectedClientFilter || selected[0].cliente || 'CLIENTE';
  const cfg = getClientConfig(cliente);

  document.getElementById('billingClientTitle').textContent = `Facturar a ${cliente}`;
  document.getElementById('billingCountBadge').textContent = `${selected.length} viaje(s)`;

  const neto = selected.reduce((sum, t) => sum + (Number(t.valor_neto) || 0), 0);
  const iva = Math.round(neto * 0.19);
  const total = neto + iva;

  document.getElementById('totNeto').textContent = formatCLP(neto);
  document.getElementById('totIva').textContent = formatCLP(iva);
  document.getElementById('totTotal').textContent = formatCLP(total);

  renderSiiCopyPanel(selected);

  // Solo pre-llenar si el cliente cambió o está vacío
  const folderInput = document.getElementById('invFolderInput');
  const labelInput = document.getElementById('invFileLabelInput');
  if (folderInput.dataset.forClient !== cliente) {
    folderInput.value = cfg.carpeta_drive || cliente;
    folderInput.dataset.forClient = cliente;
    labelInput.value = cfg.nombre_archivo || cfg.carpeta_drive || cliente;
  }

  updateInvoicePreview();
}

function updateInvoicePreview() {
  const cliente = state.selectedClientFilter || '';
  const cfg = getClientConfig(cliente);
  const num = document.getElementById('invNumInput').value.trim() || 'XXXX';
  const label = document.getElementById('invFileLabelInput').value.trim() || cfg.nombre_archivo || cliente;
  const selected = state.pendingTrips.filter((t) => state.selectedPendingRows.has(t.row_num));
  const guiasPrefix = selected.length === 1 ? 'Guia' : 'Guias';

  document.getElementById('invFileNamesPreview').innerHTML = `
    📁 Carpeta: <b>Facturas Sociedad / ${escapeHtml(document.getElementById('invFolderInput').value || cfg.carpeta_drive)}</b><br/>
    📄 Archivos: <code>Fact ${escapeHtml(num)} ${escapeHtml(label)}.pdf</code> y <code>${guiasPrefix} Fact ${escapeHtml(num)} ${escapeHtml(label)}.pdf</code>
  `;

  const toList = cfg.correos_para || '⚠️ Sin correos configurados (puedes agregarlos en Ajustes)';
  document.getElementById('invEmailPreview').innerHTML = `
    ✉️ Asunto: <b>FACT ${escapeHtml(num)} SOCIEDAD DE TRANSPORTES PARDO AMPUERO</b><br/>
    👥 Para: ${escapeHtml(toList)}
  `;
}

function formatContainerSii(raw) {
  const cleaned = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const m = cleaned.match(/^([A-Z]{4})(\d{6})(\d)$/);
  if (m) return `${m[1]} ${m[2]}-${m[3]}`;
  return String(raw || '').replace(/\./g, '').trim().toUpperCase();
}

function formatGuiaLineSii(t) {
  const guia = String(t.numero_guia || 'S/N').trim();
  const cont = formatContainerSii(t.contenedor || '');
  return cont ? `GUIA ${guia} ${cont}` : `GUIA ${guia}`;
}

function formatGuiaCompactSii(t, style) {
  const guia = String(t.numero_guia || 'S/N').trim();
  const cleaned = String(t.contenedor || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const m = cleaned.match(/^([A-Z]{4})(\d{6})(\d)$/);
  const cont = m ? `${m[1]}${m[2]}-${m[3]}` : formatContainerSii(t.contenedor || '').replace(/\s+/g, '');
  let pref = 'G.';
  if (style === true || style === 'G') pref = 'G';
  else if (style === 'none') pref = '';
  return cont ? `${pref}${guia} ${cont}` : `${pref}${guia}`;
}

// Ancho proporcional real en fuente Helvetica (unidades AFM/1000) usada por el PDF del SII.
// Calibrado con PDFs reales del SII: la columna Descripción admite ~24.250 u (usamos 23.800 u de margen seguro).
const SII_HELVETICA_WIDTHS = {
  ' ': 278, '.': 278, '/': 278, '-': 333, ':': 278, ',': 278,
  '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556, '8': 556, '9': 556,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500,
  K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611,
  U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611
};
const MAX_SII_PDF_LINE_WIDTH = 23800;

function siiPdfHelveticaWidth(str) {
  let w = 0;
  const s = String(str || '').toUpperCase();
  for (let i = 0; i < s.length; i++) {
    w += SII_HELVETICA_WIDTHS[s[i]] || 667;
  }
  return w;
}

// Replica exacta de validaFacEx.js del portal SII (MAX_LIN_IMP = 18 => tope 17 líneas impresas)
function siiLineasXFrase(frase) {
  let ret = 1;
  let temp = (frase || '').length;
  while (temp > 45) {
    temp -= 45;
    ret += 1;
  }
  return ret;
}

function siiCalcDescLines(desc) {
  if (!desc) return 0;
  let ind1 = desc.indexOf('\n');
  if (ind1 === -1) return siiLineasXFrase(desc);
  let cant = 0;
  let ind0 = 0;
  while (ind1 !== -1) {
    cant += siiLineasXFrase(desc.substring(ind0, ind1));
    ind0 = ind1 + 1;
    ind1 = desc.indexOf('\n', ind0);
  }
  // Bug real del SII: substring(ind0, -1) evalúa substring(0, ind0)
  cant += siiLineasXFrase(desc.substring(0, ind0));
  return cant;
}

function siiCalcTotalPrintedLines(nItems, descriptions) {
  let total = nItems + Math.floor(nItems / 4);
  for (const d of descriptions) {
    if (d) total += siiCalcDescLines(d);
  }
  return total;
}

function buildGrupalDescriptionSii(items, hasEstadias) {
  const nItems = hasEstadias ? 2 : 1;
  const normal = items.map((x) => x.linea).join('\n');
  const normalLines = siiCalcTotalPrintedLines(nItems, [normal]);
  if (normalLines <= 17) {
    return { text: normal, compacted: false, label: '1 por línea', siiLines: normalLines };
  }

  // Nivel 2: exactamente 2 guías por línea, eligiendo el estilo uniforme más legible
  // que garantice que TODAS las filas quepan en el ancho real Helvetica del PDF del SII (y <= 45 chars).
  const tiers = [
    { style: 'G.', sep: ' / ' },
    { style: 'G', sep: ' / ' },
    { style: 'G', sep: '/' },
    { style: 'none', sep: '/' }
  ];

  let chosenPairs = null;
  for (const tier of tiers) {
    const candidate = [];
    let allFit = true;
    for (let i = 0; i < items.length; i += 2) {
      if (i + 1 < items.length) {
        const a = formatGuiaCompactSii(items[i].trip, tier.style);
        const b = formatGuiaCompactSii(items[i + 1].trip, tier.style);
        const line = `${a}${tier.sep}${b}`;
        if (line.length > 45 || siiPdfHelveticaWidth(line) > MAX_SII_PDF_LINE_WIDTH) {
          allFit = false;
        }
        candidate.push(line);
      } else {
        candidate.push(formatGuiaCompactSii(items[i].trip, tier.style));
      }
    }
    chosenPairs = candidate;
    if (allFit) break;
  }

  const paired = (chosenPairs || []).join('\n');
  const pairedLines = siiCalcTotalPrintedLines(nItems, [paired]);
  if (pairedLines <= 17) {
    return { text: paired, compacted: true, label: '2 por línea (auto SII)', siiLines: pairedLines };
  }

  // Nivel 3 (17+ guías): bloque continuo sin saltos de línea
  const flat = items.map((x) => formatGuiaCompactSii(x.trip, 'G')).join(' / ');
  const flatLines = siiCalcTotalPrintedLines(nItems, [flat]);
  return { text: flat, compacted: true, label: 'bloque continuo (auto SII)', siiLines: flatLines };
}

function parseAdicionalFromColL(colL) {
  const txt = String(colL || '').trim().toUpperCase();
  if (!txt || txt.startsWith('ANULADA') || txt.startsWith('[NC')) return 0;
  const mMil = txt.match(/(?:^|\s|\+)(\d{1,3})\s*MIL\b/);
  if (mMil) return parseInt(mMil[1], 10) * 1000;
  const mNum = txt.match(/(?:^|\s|\+|\$)(\d{1,3}(?:\.\d{3})+|\d{4,6})\b/);
  if (mNum) return parseInt(mNum[1].replace(/\./g, ''), 10) || 0;
  return 0;
}

function setSiiFormatMode(mode) {
  state.siiFormatMode = mode;
  const selected = state.pendingTrips.filter((t) => state.selectedPendingRows.has(t.row_num));
  if (selected.length) renderSiiCopyPanel(selected);
}

function parseRutSii(raw) {
  const clean = String(raw || '').replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 2) return null;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  return { body, dv };
}

function setKittyField(field, val) {
  if (!state.kittyMeta) state.kittyMeta = { devo: 'SAI', adu: 'SAI', tramo: 'SAI - STGO - SAI' };
  state.kittyMeta[field] = String(val || '').trim().toUpperCase();
  const selected = state.pendingTrips.filter((t) => state.selectedPendingRows.has(t.row_num));
  if (selected.length) renderSiiCopyPanel(selected);
}

function renderSiiCopyPanel(selected) {
  const panel = document.getElementById('siiCopyPanel');
  if (!panel) return;

  const cliente = String(state.selectedClientFilter || selected[0].cliente || '').trim().toUpperCase();
  const cfg = getClientConfig(cliente);
  const rutInfo = parseRutSii(cfg.rut);

  const items = selected.map((t) => {
    const valorNeto = Math.round(Number(t.valor_neto) || 0);
    const parsedAdd = parseAdicionalFromColL(t.detalle_col_l);
    const adicional = parsedAdd > 0 && parsedAdd < valorNeto ? parsedAdd : 0;
    const fleteBase = valorNeto - adicional;
    return {
      trip: t,
      linea: formatGuiaLineSii(t),
      valorNeto,
      adicional,
      fleteBase
    };
  });

  const uniqueBases = [...new Set(items.map((x) => x.fleteBase))];
  const canGroup = items.length >= 2 && uniqueBases.length === 1 && uniqueBases[0] > 0;
  const mode = state.siiFormatMode === 'linea' ? 'linea' : (canGroup ? 'grupal' : 'linea');

  state._siiCopyValues = {};
  let copyIdx = 0;
  const regCopy = (val) => {
    const key = 'c' + (++copyIdx);
    state._siiCopyValues[key] = String(val);
    return key;
  };

  let rutHtml = '';
  if (rutInfo) {
    const kRutBody = regCopy(rutInfo.body);
    rutHtml = `
      <div class="sii-row sii-rut-row">
        <div class="sii-row-top">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="small muted">RUT Receptor:</span>
            <span class="sii-code">${escapeHtml(rutInfo.body)}</span>
            <span class="muted">-</span>
            <span class="rut-dv-pill">${escapeHtml(rutInfo.dv)}</span>
          </div>
          <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kRutBody}', this)">📋 Copiar RUT</button>
        </div>
      </div>
    `;
  } else {
    rutHtml = `
      <div class="sii-row sii-rut-row">
        <div class="sii-row-top">
          <span class="small muted">RUT Receptor: <i>sin configurar para ${escapeHtml(cliente)}</i></span>
          <button class="btn btn-sm btn-outline" onclick="switchTab('ajustes')">⚙️ Agregar RUT</button>
        </div>
      </div>
    `;
  }

  const buildPkgHtml = (modo, lineas) => {
    const netoEsperado = lineas.reduce(
      (s, l) => s + Math.round((Number(l.cantidad) || 0) * (Number(l.precio) || 0)),
      0
    );
    const pkg = {
      app: 'guias-stp-sii',
      version: 1,
      cliente,
      rut_body: rutInfo ? rutInfo.body : '',
      rut_dv: rutInfo ? rutInfo.dv : '',
      modo,
      neto_esperado: netoEsperado,
      lineas
    };
    const kPkg = regCopy(JSON.stringify(pkg));
    const nLin = lineas.length;
    const warnMax =
      nLin > 10
        ? `<div class="small" style="color:#b45309; margin-top:4px;">⚠️ El portal gratuito del SII admite hasta 10 líneas por factura (esta selección tiene ${nLin}).</div>`
        : '';
    return `
      <div class="sii-row" style="border-color:#2563eb; background:#eff6ff;">
        <button class="btn btn-primary btn-block" onclick="copySiiKey('${kPkg}', this)">⚡ Copiar paquete SII (${nLin} ${nLin === 1 ? 'línea' : 'líneas'}) — Extensión Chrome</button>
        <div class="small muted" style="margin-top:4px; text-align:center;">Luego en el SII haz 1 clic en <b>⚡ Pegar y Autocompletar</b></div>
        ${warnMax}
      </div>
    `;
  };

  const isKitty = cliente === 'KITTY';
  if (isKitty) {
    if (!state.kittyMeta) {
      state.kittyMeta = { devo: 'SAI', adu: 'SAI', tramo: 'SAI - STGO - SAI' };
    }
    const km = state.kittyMeta;
    const distinctNaves = [...new Set(items.map((x) => String(x.trip.nave || 'SIN NAVE').trim().toUpperCase()))];
    const multiNaveWarn =
      distinctNaves.length > 1
        ? `<div class="alert-banner" style="margin-bottom:8px; padding:8px 10px;">⚠️ Marcaste viajes de <b>${distinctNaves.length} naves distintas</b> (${escapeHtml(distinctNaves.join(', '))}). Kitty solicita facturar por nave.</div>`
        : '';

    const tramoPresets = [
      'SAI - STGO - SAI',
      'SAI - VALPO - SAI',
      'SAI - STGO - VALPO',
      'VALPO - STGO - SAI',
      'VALPO - STGO - VALPO'
    ];
    const kittyControls = `
      <div class="sii-row" style="padding:8px 10px;">
        <div class="small muted" style="margin-bottom:6px;">Datos descripción Kitty (editables):</div>
        <div class="form-grid cols-3">
          <div class="field">
            <label>DEVO</label>
            <input type="text" value="${escapeHtml(km.devo)}" onchange="setKittyField('devo', this.value)" />
          </div>
          <div class="field">
            <label>ADU</label>
            <input type="text" value="${escapeHtml(km.adu)}" onchange="setKittyField('adu', this.value)" />
          </div>
          <div class="field">
            <label>TRAMO</label>
            <input type="text" value="${escapeHtml(km.tramo)}" onchange="setKittyField('tramo', this.value)" />
          </div>
        </div>
        <div class="chips" style="margin:8px 0 0;">
          ${tramoPresets
            .map(
              (tr) => `<button class="chip ${km.tramo === tr ? 'active' : ''}" style="padding:4px 8px; font-size:11.5px;" onclick="setKittyField('tramo', '${tr}')">${tr}</button>`
            )
            .join('')}
        </div>
      </div>
    `;

    const kittyDrafts = items.map((it) => {
      const depUpper = String(it.trip.deposito || '').toUpperCase();
      const devoVal = depUpper.includes('VALPO') && km.devo === 'SAI' ? 'VALPO' : km.devo;
      const naveVal = String(it.trip.nave || '').trim().toUpperCase() || 'SIN NAVE';
      return {
        it,
        descNormal: `DEVO: ${devoVal}\nADU: ${km.adu}\nTRAMO: ${km.tramo}\nNAVE: ${naveVal}`,
        descCompact: `DEVO: ${devoVal} / ADU: ${km.adu} / TRAMO: ${km.tramo} / NAVE: ${naveVal}`
      };
    });
    const kittyLinesNormal = siiCalcTotalPrintedLines(
      kittyDrafts.length,
      kittyDrafts.map((d) => d.descNormal)
    );
    const useKittyCompact = kittyLinesNormal > 17;
    const kittySiiLines = useKittyCompact
      ? siiCalcTotalPrintedLines(
          kittyDrafts.length,
          kittyDrafts.map((d) => d.descCompact)
        )
      : kittyLinesNormal;

    const kittyCompactBanner = useKittyCompact
      ? kittySiiLines <= 17
        ? `<div class="sii-row" style="padding:6px 10px; background:#eff6ff; border-color:#93c5fd; color:#1e40af; font-size:12px;">⚡ <b>Compactado automáticamente a 1 línea</b> para cumplir el tope del SII (${kittySiiLines}/17 líneas impresas).</div>`
        : `<div class="alert-banner" style="margin-bottom:8px; padding:8px 10px;">⚠️ Incluso compactado suma <b>${kittySiiLines}/17 líneas impresas</b> (tope del SII). Divide en 2 facturas de máximo 5 guías.</div>`
      : '';

    const kittyLineas = [];
    const kittyRowsHtml = kittyDrafts
      .map(({ it, descNormal, descCompact }) => {
        const descBlock = useKittyCompact ? descCompact : descNormal;
        kittyLineas.push({
          nombre: it.linea,
          cantidad: 1,
          precio: it.valorNeto,
          descripcion: descBlock
        });
        const kNom = regCopy(it.linea);
        const kDesc = regCopy(descBlock);
        const kPre = regCopy(it.valorNeto);
        return `
          <div class="sii-row">
            <div class="sii-row-top">
              <span class="sii-code">${escapeHtml(it.linea)}</span>
              <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kNom}', this)">📋 Copiar Nombre</button>
            </div>
            <div class="sii-meta">
              <span>Descrip.: <b>☑ Sí</b></span>
              <span>Cantidad: <b>1</b></span>
              <span>Precio: <b>${it.valorNeto}</b></span>
              <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kPre}', this)">📋 Precio</button>
            </div>
            <pre class="glosa-pre" style="margin-top:8px;">${escapeHtml(descBlock)}</pre>
            <button class="btn btn-sm btn-primary btn-block" onclick="copySiiKey('${kDesc}', this)">📋 Copiar Descrip. Kitty</button>
          </div>
        `;
      })
      .join('');

    const pkgHtml = buildPkgHtml('kitty', kittyLineas);
    panel.innerHTML = `
      ${pkgHtml}
      ${rutHtml}
      ${multiNaveWarn}
      ${kittyCompactBanner}
      ${kittyControls}
      <div class="sii-head">
        <span class="small muted">Formato SII <b>KITTY</b> (1 línea por guía + Descrip. ☑ Sí):</span>
      </div>
      ${kittyRowsHtml}
    `;
    return;
  }

  const toggleHtml = canGroup
    ? `<div class="btn-row">
         <button class="btn btn-sm ${mode === 'grupal' ? 'btn-primary' : 'btn-outline'}" onclick="setSiiFormatMode('grupal')">Grupal</button>
         <button class="btn btn-sm ${mode === 'linea' ? 'btn-primary' : 'btn-outline'}" onclick="setSiiFormatMode('linea')">Por línea</button>
       </div>`
    : '';

  if (mode === 'grupal') {
    const unitPrice = uniqueBases[0];
    const totalEstadias = items.reduce((s, x) => s + x.adicional, 0);
    const descPack = buildGrupalDescriptionSii(items, totalEstadias > 0);
    const bloqueGuias = descPack.text;

    const grupalLineas = [
      {
        nombre: 'VIAJES REALIZADOS',
        cantidad: items.length,
        precio: unitPrice,
        descripcion: bloqueGuias
      }
    ];
    if (totalEstadias > 0) {
      grupalLineas.push({
        nombre: 'Suma Total Estadias',
        cantidad: 1,
        precio: totalEstadias,
        descripcion: ''
      });
    }
    const pkgHtml = buildPkgHtml('grupal', grupalLineas);
    const compactNote = descPack.compacted
      ? descPack.siiLines <= 17
        ? `<div class="sii-row" style="padding:6px 10px; background:#eff6ff; border-color:#93c5fd; color:#1e40af; font-size:12px;">⚡ <b>Formato ${escapeHtml(descPack.label)}</b> activado automáticamente para cumplir el tope del SII (${descPack.siiLines}/17 líneas impresas).</div>`
        : `<div class="alert-banner" style="margin-bottom:8px; padding:8px 10px;">⚠️ Esta selección suma <b>${descPack.siiLines}/17 líneas impresas</b> en el SII. Conviene dividirla en 2 facturas.</div>`
      : '';

    const kNom = regCopy('VIAJES REALIZADOS');
    const kPrecio = regCopy(unitPrice);
    const kDesc = regCopy(bloqueGuias);

    let html = `
      ${pkgHtml}
      ${rutHtml}
      ${compactNote}
      <div class="sii-head">
        <span class="small muted">Formato SII (<b>Grupal · mismo valor</b>):</span>
        ${toggleHtml}
      </div>
      <div class="sii-row">
        <div class="sii-row-top">
          <span class="sii-code">VIAJES REALIZADOS</span>
          <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kNom}', this)">📋 Copiar Nombre</button>
        </div>
        <div class="sii-meta">
          <span>Descrip.: <b>☑ Sí</b></span>
          <span>Cantidad: <b>${items.length}</b></span>
          <span>Precio: <b>${unitPrice}</b></span>
          <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kPrecio}', this)">📋 Precio</button>
        </div>
        <pre class="glosa-pre" style="margin-top:8px;">${escapeHtml(bloqueGuias)}</pre>
        <button class="btn btn-sm btn-primary btn-block" onclick="copySiiKey('${kDesc}', this)">📋 Copiar Descrip. (${items.length} guías)</button>
      </div>
    `;

    if (totalEstadias > 0) {
      const kEstNom = regCopy('Suma Total Estadias');
      const kEstPre = regCopy(totalEstadias);
      html += `
        <div class="sii-row">
          <div class="sii-row-top">
            <span class="sii-code">Suma Total Estadias</span>
            <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kEstNom}', this)">📋 Copiar Nombre</button>
          </div>
          <div class="sii-meta">
            <span>Descrip.: <b>☐ No</b></span>
            <span>Cantidad: <b>1</b></span>
            <span>Precio: <b>${totalEstadias}</b></span>
            <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kEstPre}', this)">📋 Precio</button>
          </div>
        </div>
      `;
    }

    panel.innerHTML = html;
    return;
  }

  // Modo individual o varios viajes con valores distintos (1 línea SII por viaje)
  const indLineas = items.map((it) => ({
    nombre: it.linea,
    cantidad: 1,
    precio: it.valorNeto,
    descripcion: ''
  }));
  const pkgHtml = buildPkgHtml('linea', indLineas);

  const rowsHtml = items
    .map((it) => {
      const kLin = regCopy(it.linea);
      const kPre = regCopy(it.valorNeto);
      const nota = it.trip.detalle_col_l ? `<span>Detalle: <b>${escapeHtml(it.trip.detalle_col_l)}</b></span>` : '';
      return `
        <div class="sii-row">
          <div class="sii-row-top">
            <span class="sii-code">${escapeHtml(it.linea)}</span>
            <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kLin}', this)">📋 Copiar</button>
          </div>
          <div class="sii-meta">
            <span>Cantidad: <b>1</b></span>
            <span>Precio: <b>${it.valorNeto}</b></span>
            <button class="btn btn-sm btn-outline" onclick="copySiiKey('${kPre}', this)">📋 Precio</button>
            ${nota}
          </div>
        </div>
      `;
    })
    .join('');

  panel.innerHTML = `
    ${pkgHtml}
    ${rutHtml}
    <div class="sii-head">
      <span class="small muted">Formato SII (<b>1 línea por viaje</b> · Descrip. ☐ No):</span>
      ${toggleHtml}
    </div>
    ${rowsHtml}
  `;
}

async function copySiiKey(key, btnEl) {
  const txt = (state._siiCopyValues && state._siiCopyValues[key]) || '';
  if (!txt) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(txt);
    copied = true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {}
  }

  if (copied) {
    if (btnEl) {
      btnEl.classList.add('btn-copied');
      if (!btnEl.dataset.origLabel) btnEl.dataset.origLabel = btnEl.textContent;
      btnEl.textContent = '✅ Copiado';
    }
    showToast('Copiado al portapapeles.', 'ok');
  } else {
    showToast('No se pudo copiar automáticamente; selecciona el texto manualmente.', 'err');
  }
}

function openEditPendingModal(rowNum, tripObj = null) {
  const t = tripObj || state.pendingTrips.find((x) => x.row_num === rowNum) || state.search.trips.find((x) => x.row_num === rowNum);
  if (!t) return;
  const isFact = Boolean(String(t.numero_factura || '').trim());
  const titleEl = document.getElementById('editPendingModalTitle');
  const warnEl = document.getElementById('epInvoicedWarning');
  if (titleEl) {
    titleEl.textContent = isFact
      ? `Editar Viaje Facturado (Fact. N° ${t.numero_factura})`
      : 'Editar Viaje Pendiente (Reparo Previo)';
  }
  if (warnEl) {
    if (isFact) {
      warnEl.style.display = 'block';
      warnEl.innerHTML = `⚠️ <b>Guía ya facturada (Fact. N° ${escapeHtml(t.numero_factura)}).</b> Puedes corregir libremente Depósito, Chofer, Camión, Nave, Fechas o Detalles. Si modificas Cliente, Guía, Contenedor o Valor Neto, recuerda que la factura emitida en el SII no cambia automáticamente.`;
    } else {
      warnEl.style.display = 'none';
      warnEl.innerHTML = '';
    }
  }
  document.getElementById('epRow').value = t.row_num;
  populateEpClienteSelect(t.cliente || '');
  document.getElementById('epGuia').value = t.numero_guia || '';
  document.getElementById('epContenedor').value = t.contenedor || '';
  document.getElementById('epNave').value = t.nave || '';
  document.getElementById('epFechaViaje').value = t.fecha_viaje || '';
  document.getElementById('epDeposito').value = t.deposito || '';
  document.getElementById('epFechaDev').value = t.fecha_devolucion || '';
  document.getElementById('epValor').value = t.valor_neto || '';
  document.getElementById('epColJ').value = t.detalle_col_j || '';
  document.getElementById('epColL').value = t.detalle_col_l || '';
  populateEpCamionSelect(t.camion || '');
  populateEpChoferSelect(t.chofer || '');
  document.getElementById('epAddPhotos').value = '';
  document.getElementById('editPendingModal').classList.add('open');
}

function populateEpClienteSelect(currentVal) {
  const sel = document.getElementById('epCliente');
  if (!sel) return;
  const cur = String(currentVal || '').trim().toUpperCase();
  const base = getAllClientesOptions();
  if (cur && !base.includes(cur)) base.unshift(cur);
  sel.innerHTML = [`<option value="">(Seleccionar)</option>`]
    .concat(base.map((cl) => `<option value="${escapeHtml(cl)}" ${cur === cl ? 'selected' : ''}>${escapeHtml(cl)}</option>`))
    .concat([`<option value="__OTRO__">➕ Otro (escribir)...</option>`])
    .join('');
  sel.dataset.prev = cur;
}

function handleEpClienteChange(sel) {
  if (!sel) return;
  if (sel.value === '__OTRO__') {
    const custom = prompt('Escribe el nombre del cliente:');
    if (custom && custom.trim()) {
      populateEpClienteSelect(custom.trim().toUpperCase());
      return;
    }
    sel.value = sel.dataset.prev || '';
    return;
  }
  sel.dataset.prev = sel.value;
}

function populateEpCamionSelect(currentVal) {
  const sel = document.getElementById('epCamion');
  if (!sel) return;
  const cur = String(currentVal || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const base = getAllCamionPlatesOptions();
  if (cur && !base.includes(cur)) base.unshift(cur);
  sel.innerHTML = [`<option value="">(Seleccionar)</option>`]
    .concat(base.map((p) => `<option value="${escapeHtml(p)}" ${cur === p ? 'selected' : ''}>${escapeHtml(p)}</option>`))
    .concat([`<option value="__OTRO__">➕ Otra patente (escribir)...</option>`])
    .join('');
  sel.dataset.prev = cur;
}

function handleEpCamionChange(sel) {
  if (!sel) return;
  if (sel.value === '__OTRO__') {
    const custom = prompt('Escribe la patente del camión (ej. ABCD12):');
    const clean = String(custom || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (clean) {
      rememberExtraPlate(clean);
      populateEpCamionSelect(clean);
      return;
    }
    sel.value = sel.dataset.prev || '';
    return;
  }
  sel.dataset.prev = sel.value;
}

function populateEpChoferSelect(currentVal) {
  const sel = document.getElementById('epChofer');
  if (!sel) return;
  const cur = String(currentVal || '').trim().toUpperCase();
  const base = (state.catalog.choferes || []).slice();
  if (cur && !base.includes(cur)) base.unshift(cur);
  sel.innerHTML = [`<option value="">(Seleccionar)</option>`]
    .concat(base.map((ch) => `<option value="${escapeHtml(ch)}" ${cur === ch ? 'selected' : ''}>${escapeHtml(ch)}</option>`))
    .concat([`<option value="__OTRO__">➕ Otro (escribir)...</option>`])
    .join('');
  sel.dataset.prev = cur;
}

function handleEpChoferChange(sel) {
  if (!sel) return;
  if (sel.value === '__OTRO__') {
    const custom = prompt('Escribe el nombre del chofer:');
    if (custom && custom.trim()) {
      populateEpChoferSelect(custom.trim().toUpperCase());
      return;
    }
    sel.value = sel.dataset.prev || '';
    return;
  }
  sel.dataset.prev = sel.value;
}

async function submitEditPending() {
  const rowNum = Number(document.getElementById('epRow').value);
  const files = Array.from(document.getElementById('epAddPhotos').files || []);
  showLoader('Actualizando viaje en Registro Viajes...');
  try {
    const extraPhotos = [];
    for (let i = 0; i < files.length; i++) {
      const c = await compressImage(files[i], 1800, 0.84);
      extraPhotos.push({ name: files[i].name || `extra_${i + 1}.jpg`, base64: c.base64 });
    }

    await apiCall('update_pending_trip', {
      row_num: rowNum,
      updates: {
        cliente: document.getElementById('epCliente').value.trim().toUpperCase(),
        numero_guia: document.getElementById('epGuia').value.trim(),
        contenedor: document.getElementById('epContenedor').value.trim().toUpperCase(),
        nave: document.getElementById('epNave').value.trim().toUpperCase(),
        fecha_viaje: document.getElementById('epFechaViaje').value,
        deposito: document.getElementById('epDeposito').value.trim().toUpperCase(),
        fecha_devolucion: document.getElementById('epFechaDev').value,
        valor_neto: Number(document.getElementById('epValor').value) || 0,
        detalle_col_j: document.getElementById('epColJ').value,
        detalle_col_l: document.getElementById('epColL').value.trim().toUpperCase(),
        camion: document.getElementById('epCamion').value.trim().toUpperCase(),
        chofer: document.getElementById('epChofer').value.trim().toUpperCase()
      },
      extra_photos: extraPhotos
    });
    closeModal('editPendingModal');
    showToast('Viaje actualizado correctamente.', 'ok');
    state.invoicedGroups = [];
    if (document.getElementById('tab-buscar')?.classList.contains('active')) {
      await loadSearchTrips(false);
    } else {
      await loadPendingTrips();
    }
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function base64ToUint8Array(base64) {
  const bin = atob(String(base64 || ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function extractFolioFromSiiPdfBytes(uint8Array) {
  try {
    const pdfjsLib = await ensurePdfJsLoaded();
    const pdf = await pdfjsLib.getDocument({ data: uint8Array.slice() }).promise;
    const page = await pdf.getPage(1);
    const tc = await page.getTextContent();
    const text = (tc.items || []).map((it) => it.str || '').join(' ').replace(/\s+/g, ' ');
    const patterns = [
      /FACTURA\s+ELECTR[OÓ]NICA[\s\S]{0,60}?N[°ºo]?\s*(\d{1,10})\b/i,
      /NOTA\s+DE\s+CR[EÉ]DITO[\s\S]{0,60}?N[°ºo]?\s*(\d{1,10})\b/i,
      /N[°º]\s*(\d{1,10})\b/i,
      /Folio\s*[:#N°º]*\s*(\d{1,10})\b/i
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[1]) return m[1].replace(/^0+/, '') || m[1];
    }
  } catch {
    // Silencioso si PDF.js no está disponible offline
  }
  return '';
}

function renderCapturedSiiPdfBanner() {
  const banner = document.getElementById('invPdfCapturedBanner');
  const textEl = document.getElementById('invPdfCapturedText');
  const fileInput = document.getElementById('invPdfInput');
  if (!banner || !textEl) return;

  const cap = state.capturedSiiPdf;
  if (!cap || !cap.base64) {
    banner.style.display = 'none';
    if (fileInput) fileInput.style.display = '';
    return;
  }

  const kb = Math.max(1, Math.round((cap.sizeBytes || Math.round(cap.base64.length * 0.75)) / 1024));
  const label = cap.folio ? `Fact ${cap.folio}` : (cap.filename || 'Factura SII');
  textEl.innerHTML = `✅ <b>PDF recibido directo del SII</b> (${escapeHtml(label)} · ${kb} KB) — sin descargar al PC`;
  banner.style.display = 'flex';
  if (fileInput) fileInput.style.display = 'none';
}

function clearCapturedSiiPdf() {
  state.capturedSiiPdf = null;
  renderCapturedSiiPdfBanner();
}

async function handleManualInvPdfSelected(inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  if (state.capturedSiiPdf) clearCapturedSiiPdf();

  const numInput = document.getElementById('invNumInput');
  if (numInput && !numInput.value.trim()) {
    try {
      const buf = await file.arrayBuffer();
      const folio = await extractFolioFromSiiPdfBytes(new Uint8Array(buf));
      if (folio && !numInput.value.trim()) {
        numInput.value = folio;
        if (typeof updateInvoicePreview === 'function') updateInvoicePreview();
        showToast(`N° Factura ${folio} detectado automáticamente desde el PDF.`, 'ok');
      }
    } catch {
      // No bloquear selección manual
    }
  }
}

async function applyCapturedSiiPdfFromExtension(payload) {
  if (!payload || !payload.base64Pdf) return;
  let folio = String(payload.folio || '').trim();
  if (!folio) {
    folio = await extractFolioFromSiiPdfBytes(base64ToUint8Array(payload.base64Pdf));
  }

  state.capturedSiiPdf = {
    base64: payload.base64Pdf,
    filename: payload.filename || (folio ? `Factura_SII_${folio}.pdf` : 'Factura_SII.pdf'),
    sizeBytes: Number(payload.sizeBytes) || Math.round(payload.base64Pdf.length * 0.75),
    folio
  };

  const fileInput = document.getElementById('invPdfInput');
  if (fileInput) fileInput.value = '';

  const numInput = document.getElementById('invNumInput');
  if (numInput && folio) {
    numInput.value = folio;
    if (typeof updateInvoicePreview === 'function') updateInvoicePreview();
  }

  renderCapturedSiiPdfBanner();

  const invSection = document.getElementById('invPdfCapturedBanner');
  if (invSection && invSection.offsetParent !== null) {
    invSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  showToast(
    `📄 PDF del SII recibido en memoria${folio ? ' (Fact ' + folio + ')' : ''}. Listo para cerrar factura.`,
    'ok'
  );
}

window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data) return;
  if (event.data.source === 'stp-sii-extension' && event.data.type === 'SII_PDF_CAPTURED') {
    applyCapturedSiiPdfFromExtension(event.data.payload);
  }
});

// Avisar a pwa_bridge.js si ya existe un PDF recién capturado esperando
setTimeout(() => {
  window.postMessage({ source: 'stp-pwa', type: 'PWA_READY_FOR_SII_PDF' }, '*');
}, 400);

async function finalizeInvoice() {
  const selected = state.pendingTrips.filter((t) => state.selectedPendingRows.has(t.row_num));
  if (!selected.length) {
    showToast('Selecciona al menos un viaje.', 'err');
    return;
  }

  const invNum = document.getElementById('invNumInput').value.trim();
  const invDate = document.getElementById('invDateInput').value || todayIso();
  const folderName = document.getElementById('invFolderInput').value.trim();
  const fileLabel = document.getElementById('invFileLabelInput').value.trim();
  const createDraft = document.getElementById('chkCreateDraft').checked;
  const pdfFile = document.getElementById('invPdfInput').files[0] || null;

  if (!invNum) {
    showToast('Ingresa el N° de Factura emitida en el SII.', 'err');
    return;
  }

  showLoader('Actualizando Registro Viajes, armando PDF de guías y creando borrador en Gmail...');
  try {
    let pdfBase64 = state.capturedSiiPdf ? state.capturedSiiPdf.base64 : null;
    if (!pdfBase64 && pdfFile) {
      pdfBase64 = await readFileAsBase64(pdfFile);
    }

    const res = await apiCall('finalize_invoice', {
      row_numbers: selected.map((t) => t.row_num),
      cliente: state.selectedClientFilter,
      numero_factura: invNum,
      fecha_factura: invDate,
      carpeta_drive: folderName,
      nombre_archivo: fileLabel,
      pdf_factura_base64: pdfBase64,
      crear_borrador_gmail: createDraft
    });

    state.lastInvoiceResult = res;
    const box = document.getElementById('stage2Success');
    box.style.display = 'block';
    box.innerHTML = `
      <div style="font-weight:700; margin-bottom:6px;">✅ ¡Factura ${escapeHtml(invNum)} procesada por completo!</div>
      <div class="small" style="line-height:1.6;">
        • Filas actualizadas en <b>Registro Viajes</b>: <b>${res.filas_actualizadas}</b><br/>
        • Carpeta Drive: <b>Facturas Sociedad / ${escapeHtml(res.carpeta_usada)}</b><br/>
        ${res.pdf_factura_url ? `• Factura PDF: <a href="${res.pdf_factura_url}" target="_blank" style="color:var(--primary);">${escapeHtml(res.pdf_factura_name)}</a><br/>` : ''}
        ${res.pdf_guias_url ? `• Guías PDF (${res.fotos_en_pdf} pág.): <a href="${res.pdf_guias_url}" target="_blank" style="color:var(--primary);">${escapeHtml(res.pdf_guias_name)}</a><br/>` : '• ⚠️ Los viajes seleccionados no tenían fotos guardadas (no se generó PDF de guías).<br/>'}
        ${res.draft_created ? `• Borrador Gmail creado: <b>${escapeHtml(res.draft_subject)}</b> → <a href="https://mail.google.com/mail/u/0/#drafts" target="_blank" style="color:#86efac;">Abrir Borradores en Gmail</a>` : ''}
        ${res.draft_warning ? `<br/>• ⚠️ ${escapeHtml(res.draft_warning)}` : ''}
      </div>
      <div class="btn-row" style="margin-top:10px;">
        ${res.pdf_factura_download ? `<a class="btn btn-sm btn-outline" href="${res.pdf_factura_download}" target="_blank">⬇️ Descargar Factura</a>` : ''}
        ${res.pdf_guias_download ? `<a class="btn btn-sm btn-outline" href="${res.pdf_guias_download}" target="_blank">⬇️ Descargar PDF Guías</a>` : ''}
      </div>
    `;

    document.getElementById('invNumInput').value = '';
    document.getElementById('invPdfInput').value = '';
    clearCapturedSiiPdf();
    state.invoicedGroups = []; // refrescar pestaña 3
    showToast(`Factura ${invNum} cerrada y borrador listo.`, 'ok');

    // Recargar lista de pendientes manteniendo visible el cuadro de éxito
    const resPend = await apiCall('get_pending_trips', {});
    state.pendingTrips = resPend.pendientes || [];
    state.selectedPendingRows.clear();
    const clients = [...new Set(state.pendingTrips.map((t) => t.cliente || 'SIN CLIENTE'))].sort();
    if (!clients.includes(state.selectedClientFilter)) {
      state.selectedClientFilter = clients[0] || null;
    }
    renderPendingSection();
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ========================= ETAPA 3: PAGOS Y REPAROS / NOTAS DE CRÉDITO ========================= */
async function loadInvoicedHistory() {
  showLoader('Cargando facturas emitidas e historial...');
  try {
    const res = await apiCall('get_invoiced_history', { limit: 120 });
    state.invoicedGroups = res.facturas || [];
    state.reparosLog = res.reparos || [];
    renderPagosSection();
    renderInvoicedHistory();
    renderReparosLog();
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function onPagosFilterChange() {
  const mEl = document.getElementById('pagosMonthFilter');
  state.pagosFilterMonth = mEl ? mEl.value : 'ALL';
  state.pagosLimit = 15;
  renderPagosSection();
}

function togglePagosCard(key) {
  if (!state.pagosExpanded) state.pagosExpanded = new Set();
  if (state.pagosExpanded.has(key)) state.pagosExpanded.delete(key);
  else state.pagosExpanded.add(key);
  renderPagosSection();
}

function showMorePagos() {
  state.pagosLimit = (state.pagosLimit || 15) + 15;
  renderPagosSection();
}

function onInvFilterChange() {
  const mEl = document.getElementById('invMonthFilter');
  state.invFilterMonth = mEl ? mEl.value : 'ALL';
  state.invLimit = 10;
  renderInvoicedHistory();
}

function toggleInvCard(key) {
  if (state.invExpanded.has(key)) state.invExpanded.delete(key);
  else state.invExpanded.add(key);
  renderInvoicedHistory();
}

function showMoreInvoiced() {
  state.invLimit += 15;
  renderInvoicedHistory();
}

function setInvPaidFilter(val) {
  const sel = document.getElementById('invPaidFilter');
  if (sel) {
    sel.value = val;
    onPagosFilterChange();
  }
}

function _formatDateCl(isoStr) {
  const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (isoStr || '-');
}

function _buildReminderText(grp) {
  const totalIva = grp.total_iva || Math.round((Number(grp.total_neto) || 0) * 1.19);
  const fVenc = _formatDateCl(grp.fecha_vencimiento);
  return [
    `Estimados,`,
    `Junto con saludar, les recordamos el pago de la Factura N° ${grp.numero_factura} por un monto total de ${formatCLP(totalIva)}, con fecha de vencimiento ${fVenc}.`,
    ``,
    `Datos de transferencia:`,
    `Rut: 76.346.702-3`,
    `Sociedad de transportes pardo ampuero y cia ltda.`,
    `Banco de Chile - Cuenta Corriente N° 01920422700`,
    ``,
    `En caso de haber realizado el pago recientemente, favor omitir este mensaje.`,
    `ATTE: SOCIEDAD DE TRANSPORTES PARDO AMPUERO`
  ].join('\n');
}

async function copyInvoiceReminderWhatsapp(factNum, cliente, btnEl) {
  const grp = state.invoicedGroups.find(
    (g) => String(g.numero_factura) === String(factNum) && String(g.cliente) === String(cliente)
  );
  if (!grp) return;
  const txt = _buildReminderText(grp);
  try {
    await navigator.clipboard.writeText(txt);
    if (btnEl) {
      btnEl.classList.add('btn-copied');
      btnEl.textContent = '✅ Copiado';
    }
    showToast('Recordatorio copiado. Pégalo en WhatsApp.', 'ok');
  } catch {
    showToast('No se pudo copiar automáticamente.', 'err');
  }
}

async function createInvoiceReminderDraft(factNum, cliente) {
  const grp = state.invoicedGroups.find(
    (g) => String(g.numero_factura) === String(factNum) && String(g.cliente) === String(cliente)
  );
  if (!grp) return;
  showLoader(`Creando borrador de recordatorio en Gmail (Fact ${factNum})...`);
  try {
    const res = await apiCall('create_reminder_draft', {
      numero_factura: grp.numero_factura,
      cliente: grp.cliente,
      total_iva: grp.total_iva || Math.round((Number(grp.total_neto) || 0) * 1.19),
      fecha_vencimiento: grp.fecha_vencimiento || ''
    });
    showToast(res.warning || `✉️ Borrador de recordatorio creado en Gmail (${res.to || 'sin destinatario'}).`, 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function editInvoicePaymentDays(factNum, cliente) {
  const grp = state.invoicedGroups.find(
    (g) => String(g.numero_factura) === String(factNum) && String(g.cliente) === String(cliente)
  );
  if (!grp) return;
  const currentDays = grp.plazo_dias || 30;
  const raw = prompt(
    `Plazo de pago (días) para Factura N° ${factNum} de ${cliente}:\n\n• Escribe los días (ej. 5, 15, 20, 30, 45)\n• Escribe 0 para volver al plazo habitual del cliente.`,
    String(currentDays)
  );
  if (raw === null) return;
  const days = parseInt(String(raw).trim(), 10);
  if (isNaN(days) || days < 0 || days > 365) {
    showToast('Ingresa un número de días válido (0 a 365).', 'err');
    return;
  }

  showLoader('Actualizando plazo de pago...');
  try {
    const res = await apiCall('set_invoice_payment_days', {
      numero_factura: grp.numero_factura,
      cliente: grp.cliente,
      plazo_dias: days,
      fecha_factura: grp.fecha_factura || ''
    });
    grp.plazo_dias = res.plazo_dias;
    grp.plazo_personalizado = Boolean(res.plazo_personalizado);
    grp.fecha_vencimiento = res.fecha_vencimiento || grp.fecha_vencimiento;
    grp.dias_para_vencer = res.dias_para_vencer;
    renderPagosSection();
    showToast(`📅 Factura ${factNum}: plazo actualizado a ${res.plazo_dias} días (vence ${_formatDateCl(res.fecha_vencimiento)}).`, 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function toggleInvoicePaid(factNum, cliente, markPaid) {
  const grp = state.invoicedGroups.find(
    (g) => String(g.numero_factura) === String(factNum) && String(g.cliente) === String(cliente)
  );
  if (!grp || !grp.viajes || !grp.viajes.length) return;

  let nota = grp.nota_cobranza || '';
  if (markPaid) {
    const inputNota = prompt(
      `¿Marcar Factura N° ${factNum} de ${cliente} (${formatCLP(grp.total_iva || Math.round(grp.total_neto * 1.19))}) como PAGADA (SI en Col K)?\n\nNota opcional (ej. Transferencia, Factoring Mama) o deja vacío:`,
      nota
    );
    if (inputNota === null) return;
    nota = inputNota.trim();
  } else {
    if (!confirm(`¿Volver Factura N° ${factNum} de ${cliente} a IMPAGA (NO en Col K)?`)) return;
    nota = '';
  }

  showLoader(markPaid ? 'Marcando factura como pagada...' : 'Volviendo factura a impaga...');
  try {
    const res = await apiCall('set_invoice_paid_status', {
      row_numbers: grp.viajes.map((v) => v.row_num),
      numero_factura: grp.numero_factura,
      cliente: grp.cliente,
      pagado: markPaid,
      nota
    });
    grp.pagada = markPaid;
    grp.pagada_parcial = false;
    grp.fecha_pago = res.fecha_pago || '';
    grp.nota_cobranza = res.nota_cobranza || '';
    grp.viajes.forEach((v) => {
      v.flete_pagado = markPaid;
    });
    renderPagosSection();
    renderInvoicedHistory();
    showToast(
      markPaid
        ? `✅ Factura ${factNum} marcada como PAGADA (SI en Col K).`
        : `↩️ Factura ${factNum} marcada como IMPAGA (NO en Col K).`,
      'ok'
    );
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function _parseInvNum(g) {
  const n = parseInt(String(g.numero_factura || '').replace(/[^\d]/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

function _buildStatusBadgeHtml(g) {
  const d = g.dias_para_vencer;
  if (g.pagada) return `<span class="badge badge-verde" style="margin-left:5px;">✅ Pagada</span>`;
  if (d !== null && d !== undefined && d < 0) return `<span class="badge badge-rojo" style="margin-left:5px;">🔴 Vencida hace ${Math.abs(d)}d</span>`;
  if (d !== null && d !== undefined && d === 0) return `<span class="badge badge-amarillo" style="margin-left:5px;">🟡 Vence HOY</span>`;
  if (d !== null && d !== undefined && d <= 7) return `<span class="badge badge-amarillo" style="margin-left:5px;">🟡 Vence en ${d}d</span>`;
  if (d !== null && d !== undefined) return `<span class="badge badge-info" style="margin-left:5px;">⏳ Faltan ${d}d</span>`;
  return `<span class="badge badge-amarillo" style="margin-left:5px;">⏳ Impaga</span>`;
}

function renderPagosSection() {
  const container = document.getElementById('pagosListContainer');
  if (!container) return;
  const q = (document.getElementById('searchPagosInput')?.value || '').trim().toLowerCase();

  // Poblar selector de meses en Pagos
  const monthsSet = new Set();
  state.invoicedGroups.forEach((g) => {
    const ym = String(g.fecha_factura || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) monthsSet.add(ym);
  });
  const mSel = document.getElementById('pagosMonthFilter');
  if (mSel) {
    const months = Array.from(monthsSet).sort().reverse();
    const curM = state.pagosFilterMonth || 'ALL';
    mSel.innerHTML =
      `<option value="ALL" ${curM === 'ALL' ? 'selected' : ''}>Todos los meses</option>` +
      months
        .map((m) => `<option value="${escapeHtml(m)}" ${curM === m ? 'selected' : ''}>${escapeHtml(_formatMonthLabel(m))}</option>`)
        .join('');
  }

  // Barra resumen de Cobranzas (sobre impagas)
  const sumBar = document.getElementById('cobranzaSummaryBar');
  if (sumBar) {
    let vencCnt = 0, vencSum = 0;
    let proxCnt = 0, proxSum = 0;
    let okCnt = 0, okSum = 0;
    state.invoicedGroups.forEach((g) => {
      if (g.pagada) return;
      const tot = g.total_iva || Math.round((Number(g.total_neto) || 0) * 1.19);
      const d = g.dias_para_vencer;
      if (d !== null && d !== undefined && d < 0) {
        vencCnt++; vencSum += tot;
      } else if (d !== null && d !== undefined && d <= 7) {
        proxCnt++; proxSum += tot;
      } else {
        okCnt++; okSum += tot;
      }
    });
    sumBar.innerHTML = `
      <button type="button" class="cob-kpi red" onclick="setInvPaidFilter('URGENT')">
        <div class="cob-kpi-lbl">🔴 Vencidas (${vencCnt})</div>
        <div class="cob-kpi-val">${formatCLP(vencSum)}</div>
        <div class="cob-kpi-sub">Total c/IVA</div>
      </button>
      <button type="button" class="cob-kpi yellow" onclick="setInvPaidFilter('URGENT')">
        <div class="cob-kpi-lbl">🟡 Por vencer ≤7d (${proxCnt})</div>
        <div class="cob-kpi-val">${formatCLP(proxSum)}</div>
        <div class="cob-kpi-sub">Total c/IVA</div>
      </button>
      <button type="button" class="cob-kpi green" onclick="setInvPaidFilter('UNPAID')">
        <div class="cob-kpi-lbl">🟢 Al día impagas (${okCnt})</div>
        <div class="cob-kpi-val">${formatCLP(okSum)}</div>
        <div class="cob-kpi-sub">Total c/IVA</div>
      </button>
    `;
  }

  const paidFilter = document.getElementById('invPaidFilter')?.value || 'UNPAID';
  const filtered = state.invoicedGroups.filter((g) => {
    const ym = String(g.fecha_factura || '').slice(0, 7);
    if (state.pagosFilterMonth && state.pagosFilterMonth !== 'ALL' && ym !== state.pagosFilterMonth) return false;
    if (paidFilter === 'URGENT') {
      if (g.pagada) return false;
      if (g.dias_para_vencer === null || g.dias_para_vencer === undefined || g.dias_para_vencer > 7) return false;
    }
    if (paidFilter === 'UNPAID' && g.pagada) return false;
    if (paidFilter === 'PAID' && !g.pagada) return false;
    if (!q) return true;
    const hay = [
      g.numero_factura,
      g.cliente,
      g.fecha_factura,
      g.nota_cobranza || '',
      ...(g.viajes || []).map((v) => `${v.numero_guia} ${v.contenedor}`)
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  if (paidFilter === 'URGENT' || paidFilter === 'UNPAID') {
    filtered.sort((a, b) => _parseInvNum(a) - _parseInvNum(b));
  } else {
    filtered.sort((a, b) => _parseInvNum(b) - _parseInvNum(a));
  }

  if (!filtered.length) {
    container.innerHTML = '<p class="muted">No hay facturas para mostrar con ese filtro.</p>';
    return;
  }

  const limit = state.pagosLimit || 15;
  const visible = filtered.slice(0, limit);
  const remaining = filtered.length - visible.length;
  if (!state.pagosExpanded) state.pagosExpanded = new Set();

  container.innerHTML =
    visible
      .map((g) => {
        const key = `${g.numero_factura}|${g.cliente}`;
        const keyEsc = escapeHtml(key).replace(/'/g, '&#39;');
        const isOpen = state.pagosExpanded.has(key);
        const totalIva = g.total_iva || Math.round((Number(g.total_neto) || 0) * 1.19);
        const statusBadge = _buildStatusBadgeHtml(g);
        const paidBtn = g.pagada
          ? `<button class="btn btn-sm btn-outline" onclick="toggleInvoicePaid('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}', false)">↩️ Marcar Impaga</button>`
          : `<button class="btn btn-sm btn-success" onclick="toggleInvoicePaid('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}', true)">💰 Marcar Pagada</button>`;
        const reminderBtns = !g.pagada
          ? `<button class="btn btn-sm btn-outline" onclick="editInvoicePaymentDays('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}')">📅 Plazo (${g.plazo_dias || 30}d)</button>
             <button class="btn btn-sm btn-outline" onclick="createInvoiceReminderDraft('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}')">✉️ Recordatorio Gmail</button>
             <button class="btn btn-sm btn-outline" onclick="copyInvoiceReminderWhatsapp('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}', this)">💬 Copiar WhatsApp</button>`
          : '';
        const vencTxt = g.fecha_vencimiento ? ` · Vence: ${_formatDateCl(g.fecha_vencimiento)} (${g.plazo_dias || 30}d)` : '';
        const notaTxt = g.nota_cobranza ? ` · 🏷️ ${escapeHtml(g.nota_cobranza)}` : '';
        const pagoTxt = g.pagada && g.fecha_pago ? ` · Pagada: ${_formatDateCl(g.fecha_pago)}` : '';

        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="togglePagosCard('${keyEsc}')">
              <div class="fuel-hist-top">
                <div>
                  <span class="fuel-hist-chev">▸</span>
                  <b>Fact ${escapeHtml(g.numero_factura)}</b> · <b>${escapeHtml(g.cliente)}</b>
                  <span class="badge badge-info" style="margin-left:5px;">${g.viajes.length} viaje(s)</span>
                  ${statusBadge}
                </div>
                <span class="money">${formatCLP(totalIva)}</span>
              </div>
              <div class="small muted" style="margin-top:2px; padding-left:18px;">
                Emisión: ${_formatDateCl(g.fecha_factura)}${vencTxt}${pagoTxt}${notaTxt} · Neto: ${formatCLP(g.total_neto)}
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              <div class="small muted">
                Guías: ${g.viajes.map((v) => escapeHtml(v.numero_guia || 'S/N')).join(', ')}
              </div>
              <div class="fuel-hist-actions">
                <button class="btn btn-sm btn-primary" onclick="openInvoicePdfViewer('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}')">📄 Ver / Compartir Factura</button>
                ${isAdmin() ? `${paidBtn}${reminderBtns}` : ''}
              </div>
            </div>
          </div>
        `;
      })
      .join('') +
    (remaining > 0
      ? `<button class="btn btn-sm btn-outline btn-block" style="margin-top:8px;" onclick="showMorePagos()">Mostrar más (${remaining} restantes)</button>`
      : '');
}

function renderInvoicedHistory() {
  const container = document.getElementById('invoicedListContainer');
  if (!container) return;
  const q = (document.getElementById('searchInvoiceInput')?.value || '').trim().toLowerCase();

  const monthsSet = new Set();
  state.invoicedGroups.forEach((g) => {
    const ym = String(g.fecha_factura || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) monthsSet.add(ym);
  });
  const mSel = document.getElementById('invMonthFilter');
  if (mSel) {
    const months = Array.from(monthsSet).sort().reverse();
    const curM = state.invFilterMonth || 'ALL';
    mSel.innerHTML =
      `<option value="ALL" ${curM === 'ALL' ? 'selected' : ''}>Todos los meses</option>` +
      months
        .map((m) => `<option value="${escapeHtml(m)}" ${curM === m ? 'selected' : ''}>${escapeHtml(_formatMonthLabel(m))}</option>`)
        .join('');
  }

  const filtered = state.invoicedGroups.filter((g) => {
    const ym = String(g.fecha_factura || '').slice(0, 7);
    if (state.invFilterMonth && state.invFilterMonth !== 'ALL' && ym !== state.invFilterMonth) return false;
    if (!q) return true;
    const hay = [
      g.numero_factura,
      g.cliente,
      g.fecha_factura,
      ...(g.viajes || []).map((v) => `${v.numero_guia} ${v.contenedor}`)
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  filtered.sort((a, b) => _parseInvNum(b) - _parseInvNum(a));

  if (!filtered.length) {
    container.innerHTML = '<p class="muted">No se encontraron facturas emitidas con ese filtro.</p>';
    return;
  }

  const visible = filtered.slice(0, state.invLimit || 10);
  const remaining = filtered.length - visible.length;

  container.innerHTML =
    visible
      .map((g) => {
        const key = `${g.numero_factura}|${g.cliente}`;
        const keyEsc = escapeHtml(key).replace(/'/g, '&#39;');
        const isOpen = state.invExpanded.has(key);
        const totalIva = g.total_iva || Math.round((Number(g.total_neto) || 0) * 1.19);
        const statusBadge = g.pagada
          ? `<span class="badge badge-verde" style="margin-left:5px;">✅ Pagada</span>`
          : `<span class="badge badge-amarillo" style="margin-left:5px;">⏳ Impaga</span>`;

        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleInvCard('${keyEsc}')">
              <div class="fuel-hist-top">
                <div>
                  <span class="fuel-hist-chev">▸</span>
                  <b>Fact ${escapeHtml(g.numero_factura)}</b> · <b>${escapeHtml(g.cliente)}</b>
                  <span class="badge badge-info" style="margin-left:5px;">${g.viajes.length} viaje(s)</span>
                  ${statusBadge}
                </div>
                <span class="money">${formatCLP(totalIva)}</span>
              </div>
              <div class="small muted" style="margin-top:2px; padding-left:18px;">
                Fecha Fact: ${_formatDateCl(g.fecha_factura)} · Neto: ${formatCLP(g.total_neto)}
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              <div class="small muted">
                Guías: ${g.viajes.map((v) => escapeHtml(v.numero_guia || 'S/N')).join(', ')}
              </div>
              ${
                isAdmin()
                  ? `<div class="fuel-hist-actions">
                      <button class="btn btn-sm btn-warning" onclick="openReparoModal('${escapeHtml(g.numero_factura)}', '${escapeHtml(g.cliente)}')">
                        🛠️ Reparo / Nota de Crédito
                      </button>
                    </div>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('') +
    (remaining > 0
      ? `<button class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreInvoiced()">Mostrar más (${remaining} restantes)</button>`
      : '');
}

function toggleReparoLogCard(idx) {
  if (state.reparosExpanded.has(idx)) state.reparosExpanded.delete(idx);
  else state.reparosExpanded.add(idx);
  renderReparosLog();
}

function showMoreReparosLog() {
  state.reparosLimit += 15;
  renderReparosLog();
}

function renderReparosLog() {
  const container = document.getElementById('reparosLogContainer');
  if (!state.reparosLog.length) {
    container.innerHTML = '<p class="muted">Aún no hay reparos ni notas de crédito registrados.</p>';
    return;
  }
  const visible = state.reparosLog.slice(0, state.reparosLimit || 10);
  const remaining = state.reparosLog.length - visible.length;
  container.innerHTML =
    visible
      .map((r, idx) => {
        const isOpen = state.reparosExpanded.has(idx);
        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleReparoLogCard(${idx})">
              <div class="fuel-hist-top">
                <div>
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(r.tipo)}</b> · Fact ${escapeHtml(r.numero_factura)} (${escapeHtml(r.cliente)})
                </div>
                <span class="small muted">${escapeHtml(_formatDateCl(r.fecha))}</span>
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              <div class="small">
                ${r.numero_nc ? `NC N° <b>${escapeHtml(r.numero_nc)}</b> · ` : ''}
                ${r.monto_nc ? `Monto NC Neto: <b>${formatCLP(r.monto_nc)}</b> · ` : ''}
                ${escapeHtml(r.motivo)}
              </div>
              ${r.pdf_nc_url ? `<div class="fuel-hist-actions"><a class="btn btn-sm btn-outline" href="${r.pdf_nc_url}" target="_blank">📄 Ver PDF Nota de Crédito</a></div>` : ''}
            </div>
          </div>
        `;
      })
      .join('') +
    (remaining > 0
      ? `<button class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreReparosLog()">Mostrar más (${remaining} restantes)</button>`
      : '');
}

function openReparoModal(factNum, cliente) {
  const grp = state.invoicedGroups.find(
    (g) => String(g.numero_factura) === String(factNum) && String(g.cliente) === String(cliente)
  );
  if (!grp) return;

  document.getElementById('reparoModalTitle').textContent = `Reparo / NC — Fact ${factNum} (${cliente})`;
  document.getElementById('repFactNum').value = factNum;
  document.getElementById('repCliente').value = cliente;
  document.getElementById('repTipo').value = 'NOTA_CREDITO_PARCIAL';
  document.getElementById('repNcNum').value = '';
  document.getElementById('repFecha').value = todayIso();
  document.getElementById('repNuevoValor').value = '';
  document.getElementById('repMontoNc').value = '';
  document.getElementById('repMotivo').value = '';
  document.getElementById('repPdfInput').value = '';
  document.getElementById('repUpdateSheet').checked = true;
  document.getElementById('repReleaseTrips').checked = true;
  document.getElementById('repCreateDraft').checked = true;

  const sel = document.getElementById('repTripRow');
  sel.innerHTML =
    '<option value="">(Toda la factura / ajuste general)</option>' +
    (grp.viajes || [])
      .map(
        (v) =>
          `<option value="${v.row_num}">Fila ${v.row_num} · Guía ${escapeHtml(v.numero_guia || 'S/N')} · ${escapeHtml(v.contenedor || '')} · Actual: ${formatCLP(v.valor_neto)}</option>`
      )
      .join('');

  onReparoTypeChange();
  document.getElementById('reparoModal').classList.add('open');
}

function onReparoTypeChange() {
  const tipo = document.getElementById('repTipo').value;
  const isAnulacion = tipo === 'NOTA_CREDITO_ANULACION';
  const isCorr = tipo === 'CORRECCION_DATOS';

  document.getElementById('repRowWrap').style.display = isAnulacion ? 'none' : 'flex';
  document.getElementById('repNcNumWrap').style.display = isCorr ? 'none' : 'flex';
  document.getElementById('repNuevoValorWrap').style.display = isAnulacion ? 'none' : 'flex';
  document.getElementById('repDifWrap').style.display = isCorr ? 'none' : 'flex';
  document.getElementById('repPdfWrap').style.display = isCorr ? 'none' : 'flex';
  document.getElementById('repUpdateSheetWrap').style.display = isAnulacion ? 'none' : 'flex';
  document.getElementById('repReleaseWrap').style.display = isAnulacion ? 'flex' : 'none';
  document.getElementById('repDraftWrap').style.display = isCorr ? 'none' : 'flex';
}

async function submitReparoNc() {
  const factNum = document.getElementById('repFactNum').value;
  const cliente = document.getElementById('repCliente').value;
  const tipo = document.getElementById('repTipo').value;
  const motivo = document.getElementById('repMotivo').value.trim();

  if (!motivo) {
    showToast('Indica el motivo del reparo u observación.', 'err');
    return;
  }

  const grp = state.invoicedGroups.find(
    (g) => String(g.numero_factura) === String(factNum) && String(g.cliente) === String(cliente)
  );
  const allRows = (grp ? grp.viajes : []).map((v) => v.row_num);
  const selectedRow = document.getElementById('repTripRow').value
    ? Number(document.getElementById('repTripRow').value)
    : null;

  showLoader('Registrando reparo y actualizando Drive/Sheets...');
  try {
    let pdfBase64 = null;
    const pdfFile = document.getElementById('repPdfInput').files[0] || null;
    if (pdfFile) {
      pdfBase64 = await readFileAsBase64(pdfFile);
    }

    const res = await apiCall('register_reparo_nc', {
      tipo,
      numero_factura: factNum,
      cliente,
      row_num: selectedRow,
      all_invoice_rows: allRows,
      numero_nc: document.getElementById('repNcNum').value.trim(),
      fecha: document.getElementById('repFecha').value || todayIso(),
      nuevo_valor_neto: document.getElementById('repNuevoValor').value
        ? Number(document.getElementById('repNuevoValor').value)
        : null,
      monto_nc_neto: document.getElementById('repMontoNc').value
        ? Number(document.getElementById('repMontoNc').value)
        : null,
      motivo,
      actualizar_planilla: document.getElementById('repUpdateSheet').checked,
      liberar_a_pendientes: document.getElementById('repReleaseTrips').checked,
      crear_borrador_gmail: document.getElementById('repCreateDraft').checked,
      pdf_nc_base64: pdfBase64
    });

    closeModal('reparoModal');
    state.pendingTrips = []; // refrescar por si liberó viajes
    showToast(res.message || 'Reparo registrado correctamente.', 'ok');
    await loadInvoicedHistory();
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}


/* ============================================================================
 * AJUSTES: FLOTA PROPIA Y EMPRESAS (RUTs)
 * ============================================================================ */

function getActiveOwnFleet() {
  const list = state.catalog.flota_empresas || [];
  // Solo camiones propios activos (para Combustible y controles de motor)
  const active = list.filter(
    (f) => f.tipo === 'PROPIO' && f.activo !== 'NO' && f.patente && (f.tipo_equipo || 'CAMION') !== 'SEMIRREMOLQUE'
  );
  if (active.length) return active;
  return [
    { patente: 'DKXP22', rut: '76.346.702-3', empresa: 'Sociedad de Transportes Pardo Ampuero y Cía. Ltda.', tipo: 'PROPIO', activo: 'SI', tipo_equipo: 'CAMION', dueno: 'Renato' },
    { patente: 'DKXP21', rut: '76.632.091-0', empresa: 'Transportes Renato Pardo Lizama EIRL', tipo: 'PROPIO', activo: 'SI', tipo_equipo: 'CAMION', dueno: 'Renato' },
    { patente: 'YW8114', rut: '77.869.787-4', empresa: 'Transportes Jose Pardo Ampuero SPA', tipo: 'PROPIO', activo: 'SI', tipo_equipo: 'CAMION', dueno: 'José' },
    { patente: 'BBPS68', rut: '78.273.034-7', empresa: 'Transportes y Servicios Pardo SPA', tipo: 'PROPIO', activo: 'SI', tipo_equipo: 'CAMION', dueno: 'Daniel' }
  ];
}

function getActiveOwnEquipos() {
  const list = state.catalog.flota_empresas || [];
  const active = list.filter((f) => f.tipo === 'PROPIO' && f.activo !== 'NO' && f.patente);
  if (active.length) return active;
  return getActiveOwnFleet();
}

function setFlotaTypeFilter(val) {
  state.flotaTypeFilter = val || 'TODOS';
  renderFlotaConfigs();
}

function renderFlotaConfigs() {
  const container = document.getElementById('flotaConfigList');
  if (!container) return;
  const list = state.catalog.flota_empresas || [];

  const totalCount = list.length;
  const camionesCount = list.filter((f) => (f.tipo_equipo || 'CAMION') !== 'SEMIRREMOLQUE').length;
  const semisCount = totalCount - camionesCount;
  const flt = state.flotaTypeFilter || 'TODOS';
  document.querySelectorAll('#flotaTypeFilterChips .chip').forEach((btn) => {
    const df = btn.dataset.filter;
    btn.classList.toggle('active', df === flt);
    if (df === 'TODOS') btn.textContent = `Todos (${totalCount})`;
    else if (df === 'CAMION') btn.textContent = `🚛 Camiones (${camionesCount})`;
    else if (df === 'SEMIRREMOLQUE') btn.textContent = `🚚 Semirremolques (${semisCount})`;
  });

  if (!list.length) {
    container.innerHTML = '<p class="muted">Conecta tu Apps Script para cargar los equipos y RUTs.</p>';
    return;
  }

  const indexed = list
    .map((f, idx) => ({ f, idx }))
    .filter(({ f }) => {
      const isSemi = f.tipo_equipo === 'SEMIRREMOLQUE';
      if (flt === 'CAMION') return !isSemi;
      if (flt === 'SEMIRREMOLQUE') return isSemi;
      return true;
    });

  if (!indexed.length) {
    container.innerHTML = '<p class="muted">No hay equipos en esta categoría. Toca <b>+ Equipo</b> para agregar uno.</p>';
    return;
  }

  const ro = !(isAdmin() || hasPerm('ajustes_editar'));
  container.innerHTML = indexed
    .map(
      ({ f, idx }) => `
      <div class="client-config-card">
        <fieldset ${ro ? 'disabled' : ''} style="border:0; padding:0; margin:0; min-width:0;">
        <div class="form-grid">
          <div class="field">
            <label>Patente</label>
            <input type="text" value="${escapeHtml(f.patente)}" style="text-transform:uppercase;"
              onchange="state.catalog.flota_empresas[${idx}].patente = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '')" />
          </div>
          <div class="field">
            <label>Equipo</label>
            <select onchange="state.catalog.flota_empresas[${idx}].tipo_equipo = this.value; renderFlotaConfigs();">
              <option value="CAMION" ${(f.tipo_equipo || 'CAMION') !== 'SEMIRREMOLQUE' ? 'selected' : ''}>🚛 CAMION</option>
              <option value="SEMIRREMOLQUE" ${f.tipo_equipo === 'SEMIRREMOLQUE' ? 'selected' : ''}>🚚 SEMIRREMOLQUE</option>
            </select>
          </div>
          <div class="field">
            <label>Dueño</label>
            <input type="text" placeholder="Ej. Renato, Daniel, José, Sociedad" value="${escapeHtml(f.dueno || '')}"
              onchange="state.catalog.flota_empresas[${idx}].dueno = this.value.trim()" />
          </div>
          <div class="field">
            <label>RUT Empresa</label>
            <input type="text" placeholder="Ej. 76.346.702-3" value="${escapeHtml(f.rut || '')}"
              onchange="state.catalog.flota_empresas[${idx}].rut = this.value.trim()" />
          </div>
          <div class="field full">
            <label>Razón Social / Empresa</label>
            <input type="text" placeholder="Ej. Transportes ..." value="${escapeHtml(f.empresa || '')}"
              onchange="state.catalog.flota_empresas[${idx}].empresa = this.value.trim()" />
          </div>
          <div class="field">
            <label>Propiedad</label>
            <select onchange="state.catalog.flota_empresas[${idx}].tipo = this.value">
              <option value="PROPIO" ${f.tipo === 'PROPIO' ? 'selected' : ''}>PROPIO</option>
              <option value="TERCERO" ${f.tipo === 'TERCERO' ? 'selected' : ''}>TERCERO</option>
            </select>
          </div>
          <div class="field">
            <label>Activo</label>
            <select onchange="state.catalog.flota_empresas[${idx}].activo = this.value">
              <option value="SI" ${f.activo !== 'NO' ? 'selected' : ''}>SI</option>
              <option value="NO" ${f.activo === 'NO' ? 'selected' : ''}>NO</option>
            </select>
          </div>
        </div>
        </fieldset>
      </div>
    `
    )
    .join('');
}

function addFlotaRow() {
  if (!Array.isArray(state.catalog.flota_empresas)) {
    state.catalog.flota_empresas = [];
  }
  const defaultTipoEquipo = state.flotaTypeFilter === 'SEMIRREMOLQUE' ? 'SEMIRREMOLQUE' : 'CAMION';
  state.catalog.flota_empresas.unshift({
    patente: '',
    rut: '',
    empresa: '',
    tipo: 'PROPIO',
    activo: 'SI',
    tipo_equipo: defaultTipoEquipo,
    dueno: ''
  });
  renderFlotaConfigs();
}

async function saveFlotaConfigs() {
  const valid = (state.catalog.flota_empresas || []).filter((f) => f.patente && f.patente.trim());
  showLoader('Guardando flota y RUTs en Google Sheets...');
  try {
    const res = await apiCall('save_flota_empresas', { flota_empresas: valid });
    state.catalog.flota_empresas = res.flota_empresas || valid;
    renderFlotaConfigs();
    renderChoferesConfig();
    populateFuelTruckSelects();
    populateMaintTruckSelects();
    renderFuelPurchaseItems();
    showToast('Flota y empresas guardadas en App_Flota_Empresas.', 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ========================= AJUSTES: CHOFERES ========================= */

function _formatRutInput(raw) {
  const clean = String(raw || '').toUpperCase().replace(/[^0-9K]/g, '');
  if (clean.length < 2) return clean;
  const body = clean.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dv = clean.slice(-1);
  return `${body}-${dv}`;
}

function setChoferesFilter(val) {
  state.choferesFilter = val || 'TODOS';
  state.choferesLimit = 10;
  document.querySelectorAll('#choferFilterChips .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === state.choferesFilter);
  });
  renderChoferesConfig();
}

function onChoferesSearch(val) {
  state.choferesSearch = String(val || '').trim().toLowerCase();
  state.choferesLimit = 10;
  renderChoferesConfig();
}

function showMoreChoferes() {
  state.choferesLimit += 10;
  renderChoferesConfig();
}

function toggleChoferCard(idx) {
  if (state.choferesExpanded.has(idx)) {
    state.choferesExpanded.delete(idx);
  } else {
    state.choferesExpanded.add(idx);
  }
  renderChoferesConfig();
}

function updateChoferField(idx, field, val) {
  const list = state.catalog.choferes_config || [];
  if (!list[idx]) return;
  if (field === 'alias') {
    list[idx].alias = String(val || '').trim().toUpperCase();
  } else if (field === 'rut') {
    list[idx].rut = _formatRutInput(val);
  } else if (field === 'patente_asignada') {
    list[idx].patente_asignada = String(val || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  } else {
    list[idx][field] = String(val || '').trim();
  }
}

function renderChoferesConfig() {
  const container = document.getElementById('choferesConfigList');
  const moreWrap = document.getElementById('choferesMoreWrap');
  if (!container) return;
  const list = state.catalog.choferes_config || [];
  if (!list.length) {
    container.innerHTML = '<p class="muted">Conecta tu Apps Script para cargar los choferes o toca <b>+ Chofer</b> para agregar uno.</p>';
    if (moreWrap) moreWrap.innerHTML = '';
    return;
  }

  // Lista de camiones desde flota_empresas para asociar patente
  const trucks = (state.catalog.flota_empresas || []).filter(
    (f) => (f.tipo_equipo || 'CAMION') !== 'SEMIRREMOLQUE' && f.patente
  );

  // Filtrar conservando índice real en state.catalog.choferes_config
  const q = state.choferesSearch || '';
  const flt = state.choferesFilter || 'TODOS';
  const indexed = list
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => {
      if (flt === 'ACTIVOS' && c.activo === 'NO') return false;
      if (flt === 'INACTIVOS' && c.activo !== 'NO') return false;
      if (flt === 'PROPIO' && c.tipo !== 'PROPIO') return false;
      if (flt === 'TERCERO' && c.tipo !== 'TERCERO') return false;
      if (q) {
        const hay = `${c.alias || ''} ${c.nombre_completo || ''} ${c.rut || ''} ${c.patente_asignada || ''} ${c.aliases_ia || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  if (!indexed.length) {
    container.innerHTML = '<p class="muted">No hay choferes que coincidan con el filtro actual.</p>';
    if (moreWrap) moreWrap.innerHTML = '';
    return;
  }

  const visible = indexed.slice(0, state.choferesLimit);

  const ro = !(isAdmin() || hasPerm('ajustes_editar'));
  container.innerHTML = visible
    .map(({ c, idx }) => {
      const isOpen = state.choferesExpanded.has(idx);
      const isActive = c.activo !== 'NO';
      const patBadge = c.patente_asignada
        ? `<span class="badge badge-info">🚛 ${escapeHtml(c.patente_asignada)}</span>`
        : '<span class="badge" style="background:rgba(148,163,184,0.18); color:#cbd5e1;">Sin patente</span>';
      const tipoBadge = c.tipo === 'TERCERO'
        ? '<span class="badge badge-warn">Tercero</span>'
        : '<span class="badge badge-ok">Propio</span>';
      const statusBadge = isActive
        ? ''
        : '<span class="badge badge-rojo">Inactivo</span>';

      // Opciones de patente (camiones registrados + patente actual si no está en la lista)
      const knownPats = new Set(trucks.map((t) => t.patente));
      let patOptions = `<option value="">— Sin patente asignada —</option>`;
      trucks.forEach((t) => {
        const label = `${t.patente}${t.dueno ? ` (${t.dueno})` : ''}${t.tipo === 'TERCERO' ? ' · Tercero' : ''}`;
        patOptions += `<option value="${escapeHtml(t.patente)}" ${c.patente_asignada === t.patente ? 'selected' : ''}>${escapeHtml(label)}</option>`;
      });
      if (c.patente_asignada && !knownPats.has(c.patente_asignada)) {
        patOptions += `<option value="${escapeHtml(c.patente_asignada)}" selected>${escapeHtml(c.patente_asignada)} (externa)</option>`;
      }

      return `
        <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
          <div class="fuel-hist-summary" onclick="toggleChoferCard(${idx})">
            <div class="fuel-hist-top">
              <div style="min-width:0;">
                <span class="fuel-hist-chev">▸</span>
                <b>👷 ${escapeHtml(c.alias || 'Nuevo chofer')}</b>
                ${c.nombre_completo ? `<span class="small muted"> · ${escapeHtml(c.nombre_completo)}</span>` : ''}
                ${c.rut ? `<div class="small muted" style="margin-left:16px;">RUT: ${escapeHtml(c.rut)}</div>` : ''}
              </div>
              <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                ${patBadge}
                ${tipoBadge}
                ${statusBadge}
              </div>
            </div>
          </div>
          <div class="fuel-hist-details" style="padding-top:10px;">
            <fieldset ${ro ? 'disabled' : ''} style="border:0; padding:0; margin:0; min-width:0;">
            <div class="form-grid">
              <div class="field">
                <label>Alias en Planilla *</label>
                <input type="text" placeholder="Ej. ANDRES, MATIAS V" style="text-transform:uppercase;"
                  value="${escapeHtml(c.alias || '')}"
                  onchange="updateChoferField(${idx}, 'alias', this.value); renderChoferesConfig();" />
              </div>
              <div class="field">
                <label>RUT</label>
                <input type="text" placeholder="Ej. 12.345.678-9"
                  value="${escapeHtml(c.rut || '')}"
                  onchange="updateChoferField(${idx}, 'rut', this.value); this.value = state.catalog.choferes_config[${idx}].rut; renderChoferesConfig();" />
              </div>
              <div class="field full">
                <label>Nombre Completo</label>
                <input type="text" placeholder="Ej. Andrés Maturana Salgado"
                  value="${escapeHtml(c.nombre_completo || '')}"
                  onchange="updateChoferField(${idx}, 'nombre_completo', this.value); renderChoferesConfig();" />
              </div>
              <div class="field">
                <label>Patente Asociada</label>
                <select onchange="updateChoferField(${idx}, 'patente_asignada', this.value); renderChoferesConfig();">
                  ${patOptions}
                </select>
              </div>
              <div class="field">
                <label>Teléfono</label>
                <input type="tel" placeholder="Ej. +56 9 1234 5678"
                  value="${escapeHtml(c.telefono || '')}"
                  onchange="updateChoferField(${idx}, 'telefono', this.value)" />
              </div>
              <div class="field">
                <label>Tipo</label>
                <select onchange="updateChoferField(${idx}, 'tipo', this.value); renderChoferesConfig();">
                  <option value="PROPIO" ${c.tipo !== 'TERCERO' ? 'selected' : ''}>PROPIO</option>
                  <option value="TERCERO" ${c.tipo === 'TERCERO' ? 'selected' : ''}>TERCERO</option>
                </select>
              </div>
              <div class="field">
                <label>Activo</label>
                <select onchange="updateChoferField(${idx}, 'activo', this.value); renderChoferesConfig();">
                  <option value="SI" ${isActive ? 'selected' : ''}>SI</option>
                  <option value="NO" ${!isActive ? 'selected' : ''}>NO</option>
                </select>
              </div>
              <div class="field full">
                <label>Aliases IA (separados por coma)</label>
                <input type="text" placeholder="Ej. andres, andres maturana, maturana"
                  value="${escapeHtml(c.aliases_ia || '')}"
                  onchange="updateChoferField(${idx}, 'aliases_ia', this.value)" />
              </div>
              <div class="field full">
                <label>Notas (opcional)</label>
                <input type="text" placeholder="Ej. Cuenta bancaria, observaciones..."
                  value="${escapeHtml(c.notas || '')}"
                  onchange="updateChoferField(${idx}, 'notas', this.value)" />
              </div>
            </div>
            </fieldset>
            ${ro ? '' : `
            <div style="display:flex; justify-content:flex-end; margin-top:10px;">
              <button type="button" class="btn btn-sm btn-danger" onclick="removeChoferRow(${idx})">🗑️ Quitar chofer</button>
            </div>`}
          </div>
        </div>
      `;
    })
    .join('');

  if (moreWrap) {
    if (indexed.length > visible.length) {
      const rem = indexed.length - visible.length;
      moreWrap.innerHTML = `<button type="button" class="btn btn-outline btn-block" onclick="showMoreChoferes()">Mostrar más (${rem} restantes)</button>`;
    } else {
      moreWrap.innerHTML = `<div class="small muted" style="text-align:center;">Mostrando ${visible.length} de ${indexed.length} choferes</div>`;
    }
  }
}

function addChoferRow() {
  if (!Array.isArray(state.catalog.choferes_config)) {
    state.catalog.choferes_config = [];
  }
  // Desplazar índices expandidos +1 al insertar al inicio
  const nextExpanded = new Set([0]);
  state.choferesExpanded.forEach((i) => nextExpanded.add(i + 1));
  state.choferesExpanded = nextExpanded;

  state.catalog.choferes_config.unshift({
    alias: '',
    nombre_completo: '',
    rut: '',
    patente_asignada: '',
    tipo: 'PROPIO',
    telefono: '',
    aliases_ia: '',
    activo: 'SI',
    notas: ''
  });
  state.choferesFilter = 'TODOS';
  state.choferesSearch = '';
  const searchEl = document.getElementById('choferSearchInput');
  if (searchEl) searchEl.value = '';
  document.querySelectorAll('#choferFilterChips .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === 'TODOS');
  });
  renderChoferesConfig();
}

function removeChoferRow(idx) {
  const list = state.catalog.choferes_config || [];
  const target = list[idx];
  if (!target) return;
  const label = target.alias || target.nombre_completo || 'este chofer';
  if (!confirm(`¿Quitar a "${label}" de la lista? (Recuerda presionar Guardar para aplicar el cambio en Google Sheets)`)) {
    return;
  }
  list.splice(idx, 1);
  const nextExpanded = new Set();
  state.choferesExpanded.forEach((i) => {
    if (i < idx) nextExpanded.add(i);
    else if (i > idx) nextExpanded.add(i - 1);
  });
  state.choferesExpanded = nextExpanded;
  renderChoferesConfig();
  showToast('Chofer quitado de la lista. Presiona Guardar para confirmar en Sheets.', 'info');
}

async function saveChoferesConfig() {
  const raw = state.catalog.choferes_config || [];
  const valid = [];
  const seen = new Set();
  for (const c of raw) {
    const alias = String(c.alias || '').trim().toUpperCase();
    if (!alias) continue;
    if (seen.has(alias)) {
      showToast(`Alias duplicado: "${alias}". Cada chofer debe tener un alias único.`, 'err');
      return;
    }
    seen.add(alias);
    valid.push({
      alias,
      nombre_completo: String(c.nombre_completo || '').trim(),
      rut: _formatRutInput(c.rut),
      patente_asignada: String(c.patente_asignada || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''),
      tipo: c.tipo === 'TERCERO' ? 'TERCERO' : 'PROPIO',
      telefono: String(c.telefono || '').trim(),
      aliases_ia: String(c.aliases_ia || '').trim(),
      activo: c.activo === 'NO' ? 'NO' : 'SI',
      notas: String(c.notas || '').trim()
    });
  }

  showLoader('Guardando choferes en Google Sheets...');
  try {
    const res = await apiCall('save_choferes', { choferes_config: valid });
    state.catalog.choferes_config = res.choferes_config || valid;
    if (Array.isArray(res.choferes)) {
      state.catalog.choferes = res.choferes;
    }
    state.choferesExpanded.clear();
    renderChoferesConfig();
    showToast('Choferes guardados en App_Choferes.', 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ============================================================================
 * MÓDULO 1: COMBUSTIBLE Y RENDIMIENTO
 * ============================================================================ */

function formatLiters(val) {
  const n = Math.round((Number(val) || 0) * 10) / 10;
  return n.toString().replace('.', ',') + ' L';
}

function populateFuelTruckSelects() {
  const fleet = getActiveOwnFleet();
  const selLoad = document.getElementById('loadCamionSelect');
  if (selLoad) {
    const prev = selLoad.value;
    selLoad.innerHTML = fleet
      .map((f) => `<option value="${escapeHtml(f.patente)}">${escapeHtml(f.patente)} — ${escapeHtml(f.empresa || f.rut)}</option>`)
      .join('');
    if (prev && fleet.some((f) => f.patente === prev)) selLoad.value = prev;
  }

  const selInit = document.getElementById('initBalCamion');
  if (selInit) {
    selInit.innerHTML =
      fleet.map((f) => `<option value="${escapeHtml(f.patente)}">${escapeHtml(f.patente)} (${escapeHtml(f.rut)})</option>`).join('') +
      `<option value="ESTANQUE_GENERAL">Estanque general (sin asignar a camión)</option>`;
  }

  updateSelectedTruckStockHint();
}

/* ---------- 1. COMPRAS (GUÍA IA + MANUAL) ---------- */

function _addDaysIso(isoDate, days) {
  const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dt = m
    ? new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), 12, 0, 0)
    : new Date();
  dt.setDate(dt.getDate() + (days || 0));
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const da = String(dt.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

function updateFuelPaymentDateAuto() {
  const fechaEl = document.getElementById('fuelDate');
  const condEl = document.getElementById('fuelCondicionPago');
  const payEl = document.getElementById('fuelFechaPago');
  if (!fechaEl || !condEl || !payEl) return;
  const baseDate = fechaEl.value || todayIso();
  const cond = condEl.value;
  if (cond === 'CREDITO_15') {
    payEl.value = _addDaysIso(baseDate, 15);
  } else if (cond === 'CONTADO') {
    payEl.value = baseDate;
  } else if (!payEl.value) {
    payEl.value = baseDate;
  }
}

function detectFuelPaymentConditionFromVendor() {
  const prov = String(document.getElementById('fuelProveedor')?.value || '').toUpperCase();
  const condEl = document.getElementById('fuelCondicionPago');
  if (!condEl || !prov) return;
  if (/\b(COPEC|SHELL|PETROBRAS|ARAMCO|ENEX|TERPEL|ESMAX)\b/.test(prov)) {
    condEl.value = 'CONTADO';
    updateFuelPaymentDateAuto();
  } else if (/\b(SAN ANDRES|ALEX GONZALEZ)\b/.test(prov)) {
    condEl.value = 'CREDITO_15';
    updateFuelPaymentDateAuto();
  }
}

function resetFuelPurchaseForm() {
  clearFuelGuidePhoto();
  const d = document.getElementById('fuelDate');
  if (d) d.value = todayIso();
  const g = document.getElementById('fuelGuiaNum');
  if (g) g.value = '';
  const fn = document.getElementById('fuelFactNum');
  if (fn) fn.value = '';
  const p = document.getElementById('fuelProveedor');
  if (p) p.value = '';
  const cp = document.getElementById('fuelCondicionPago');
  if (cp) cp.value = 'CREDITO_15';
  updateFuelPaymentDateAuto();
  const pr = document.getElementById('fuelPrecioUnit');
  if (pr) pr.value = '';
  const n = document.getElementById('fuelNota');
  if (n) n.value = '';

  const fleet = getActiveOwnFleet();
  const first = fleet[0] || { patente: 'DKXP22', rut: '76.346.702-3', empresa: '' };
  state.fuel.purchaseItems = [
    {
      camion: first.patente,
      rut: first.rut,
      empresa: first.empresa,
      litros: '',
      destino: 'ESTANQUE'
    }
  ];
  renderFuelPurchaseItems();
}

async function handleFuelGuideSelected(fileList, inputEl) {
  const file = fileList && fileList[0];
  if (!file) return;
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  try {
    showLoader(isPdf ? 'Cargando factura PDF...' : 'Preparando foto de la guía...');
    const thumbEl = document.getElementById('fuelGuideThumb');
    const pdfBadge = document.getElementById('fuelGuidePdfBadge');

    if (isPdf) {
      const base64 = await readFileAsBase64(file);
      const sizeKb = Math.round((base64.length * 3) / 4 / 1024);
      state.fuel.guidePhoto = {
        name: file.name || 'factura_combustible.pdf',
        base64,
        dataUrl: '',
        mimeType: 'application/pdf'
      };
      thumbEl.style.display = 'none';
      pdfBadge.style.display = 'flex';
      document.getElementById('fuelGuideFileName').textContent = `${state.fuel.guidePhoto.name} (${sizeKb} KB · PDF)`;
    } else {
      const comp = await compressImage(file, 1800, 0.84);
      state.fuel.guidePhoto = {
        name: file.name || 'guia_petroleo.jpg',
        base64: comp.base64,
        dataUrl: comp.dataUrl,
        mimeType: 'image/jpeg'
      };
      thumbEl.src = comp.dataUrl;
      thumbEl.style.display = 'block';
      pdfBadge.style.display = 'none';
      document.getElementById('fuelGuideFileName').textContent = `${state.fuel.guidePhoto.name} (${comp.sizeKb} KB)`;
    }
    document.getElementById('fuelGuidePreviewBox').style.display = 'block';
  } catch (err) {
    showToast(err.message || 'No se pudo cargar el archivo.', 'err');
  } finally {
    hideLoader();
    if (inputEl) inputEl.value = '';
  }
}

function clearFuelGuidePhoto() {
  state.fuel.guidePhoto = null;
  const box = document.getElementById('fuelGuidePreviewBox');
  if (box) box.style.display = 'none';
}

async function analyzeFuelGuidePhoto() {
  if (!state.fuel.guidePhoto) {
    showToast('Primero selecciona una foto de guía o una factura PDF.', 'err');
    return;
  }
  const isPdf = state.fuel.guidePhoto.mimeType === 'application/pdf';
  showLoader(isPdf ? 'Leyendo factura PDF con Gemini IA...' : 'Leyendo guía de petróleo con Gemini IA...');
  try {
    const res = await apiCall('extract_fuel_guide', { photo: state.fuel.guidePhoto });
    const g = res.guia || {};
    if (g.fecha) document.getElementById('fuelDate').value = g.fecha;
    if (g.numero_guia) document.getElementById('fuelGuiaNum').value = g.numero_guia;
    if (g.numero_factura) document.getElementById('fuelFactNum').value = g.numero_factura;
    if (g.proveedor) {
      document.getElementById('fuelProveedor').value = g.proveedor;
      detectFuelPaymentConditionFromVendor();
    }
    updateFuelPaymentDateAuto();
    if (g.precio_unitario) document.getElementById('fuelPrecioUnit').value = g.precio_unitario;
    if (g.observacion) document.getElementById('fuelNota').value = g.observacion;

    if (Array.isArray(g.items) && g.items.length) {
      state.fuel.purchaseItems = g.items.map((it) => ({
        camion: it.camion || '',
        rut: it.rut || '',
        empresa: it.empresa || '',
        litros: it.litros || '',
        destino: it.destino || (g.tipo_documento === 'factura' ? 'DIRECTO' : 'ESTANQUE'),
        rut_corregido: Boolean(it.rut_corregido)
      }));
    }
    renderFuelPurchaseItems();
    const docLabel = g.tipo_documento === 'factura' ? 'Factura PDF leída' : 'Guía leída';
    showToast(`${docLabel}: ${state.fuel.purchaseItems.length} línea(s) detectada(s). Revisa y guarda.`, 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function addFuelPurchaseRow() {
  state.fuel.purchaseItems.push({
    camion: '',
    rut: '',
    empresa: '',
    litros: '',
    destino: 'ESTANQUE'
  });
  renderFuelPurchaseItems();
}

function removeFuelPurchaseRow(idx) {
  state.fuel.purchaseItems.splice(idx, 1);
  if (!state.fuel.purchaseItems.length) {
    addFuelPurchaseRow();
    return;
  }
  renderFuelPurchaseItems();
}

function onFuelItemTruckChange(idx, patente) {
  const item = state.fuel.purchaseItems[idx];
  if (!item) return;
  item.camion = patente;
  const f = getActiveOwnFleet().find((x) => x.patente === patente);
  if (f) {
    item.rut = f.rut;
    item.empresa = f.empresa;
  }
  renderFuelPurchaseItems();
}

function renderFuelPurchaseItems() {
  const container = document.getElementById('fuelPurchaseItems');
  if (!container) return;
  const fleet = getActiveOwnFleet();

  container.innerHTML = state.fuel.purchaseItems
    .map((it, idx) => {
      const options =
        `<option value="">— Seleccionar —</option>` +
        fleet
          .map(
            (f) =>
              `<option value="${escapeHtml(f.patente)}" ${it.camion === f.patente ? 'selected' : ''}>${escapeHtml(f.patente)} (${escapeHtml(f.rut)})</option>`
          )
          .join('') +
        (it.camion && !fleet.some((f) => f.patente === it.camion)
          ? `<option value="${escapeHtml(it.camion)}" selected>${escapeHtml(it.camion)}</option>`
          : '');

      return `
        <div class="fuel-item-card">
          <div class="form-grid">
            <div class="field">
              <label>Camión / RUT</label>
              <select onchange="onFuelItemTruckChange(${idx}, this.value)">${options}</select>
            </div>
            <div class="field">
              <label>Litros *</label>
              <input type="number" step="0.1" inputmode="decimal" placeholder="Ej. 500"
                value="${escapeHtml(it.litros)}"
                oninput="state.fuel.purchaseItems[${idx}].litros = this.value; recalcFuelPurchaseTotals()" />
            </div>
            <div class="field">
              <label>Destino</label>
              <select onchange="state.fuel.purchaseItems[${idx}].destino = this.value">
                <option value="ESTANQUE" ${it.destino !== 'DIRECTO' ? 'selected' : ''}>🛢️ A Estanque (5.000 L)</option>
                <option value="DIRECTO" ${it.destino === 'DIRECTO' ? 'selected' : ''}>🚛 Directo a Camión</option>
              </select>
            </div>
            <div class="field" style="justify-content:flex-end;">
              <button type="button" class="btn btn-sm btn-outline" onclick="removeFuelPurchaseRow(${idx})">🗑️ Quitar</button>
            </div>
          </div>
          ${it.empresa ? `<div class="small muted" style="margin-top:6px;">${escapeHtml(it.empresa)} · RUT ${escapeHtml(it.rut)}${it.rut_corregido ? ' <span class="badge badge-info">RUT ajustado</span>' : ''}</div>` : ''}
        </div>
      `;
    })
    .join('');

  recalcFuelPurchaseTotals();
}

function recalcFuelPurchaseTotals() {
  const precio = Number(document.getElementById('fuelPrecioUnit')?.value) || 0;
  let sumL = 0;
  (state.fuel.purchaseItems || []).forEach((it) => {
    sumL += Number(it.litros) || 0;
  });
  const elL = document.getElementById('fuelSumLitros');
  const elT = document.getElementById('fuelSumTotal');
  if (elL) elL.textContent = formatLiters(sumL);
  if (elT) elT.textContent = formatCLP(sumL * precio);
}

function _normDocNumFuelJS(val) {
  const s = String(val || '').trim().toUpperCase();
  if (!s || s === 'S/N' || s === 'SALDO-INICIAL') return '';
  const digits = s.replace(/[^\d]/g, '');
  if (digits && digits.length === s.replace(/[^A-Z0-9]/g, '').length) {
    return String(parseInt(digits, 10));
  }
  return s.replace(/[^A-Z0-9]/g, '');
}

function _normVendorFuelJS(val) {
  return String(val || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 18);
}

async function submitFuelPurchase(forceDuplicate = false) {
  const fecha = document.getElementById('fuelDate').value || todayIso();
  const numero_guia = document.getElementById('fuelGuiaNum').value.trim();
  const numero_factura = document.getElementById('fuelFactNum').value.trim();
  const proveedor = document.getElementById('fuelProveedor').value.trim();
  const condicion_pago = document.getElementById('fuelCondicionPago').value || 'CREDITO_15';
  const fecha_pago = document.getElementById('fuelFechaPago').value || (condicion_pago === 'CREDITO_15' ? _addDaysIso(fecha, 15) : fecha);
  const estado_pago = condicion_pago === 'CONTADO' ? 'PAGADO' : 'PENDIENTE';
  const precio_unitario = Number(document.getElementById('fuelPrecioUnit').value) || 0;
  const nota = document.getElementById('fuelNota').value.trim();

  const validItems = (state.fuel.purchaseItems || [])
    .filter((it) => Number(it.litros) > 0)
    .map((it) => ({
      camion: it.camion,
      rut: it.rut,
      empresa: it.empresa,
      litros: Number(it.litros),
      destino: it.destino || 'ESTANQUE',
      precio_unit: precio_unitario,
      total: Math.round(Number(it.litros) * precio_unitario)
    }));

  if (!validItems.length) {
    showToast('Ingresa al menos una línea con litros mayores a 0.', 'err');
    return;
  }

  // Chequeo rápido local de duplicados (mismo proveedor + N° guía o N° factura)
  if (!forceDuplicate && state.fuel.dashboard && Array.isArray(state.fuel.dashboard.compras)) {
    const gNorm = _normDocNumFuelJS(numero_guia);
    const fNorm = _normDocNumFuelJS(numero_factura);
    const pNorm = _normVendorFuelJS(proveedor);
    if (gNorm || fNorm) {
      const dups = state.fuel.dashboard.compras.filter((c) => {
        const rProv = _normVendorFuelJS(c.proveedor);
        const provOk = !pNorm || !rProv || pNorm === rProv || rProv.includes(pNorm) || pNorm.includes(rProv);
        if (!provOk) return false;
        const rGuia = _normDocNumFuelJS(c.numero_guia);
        const rFact = _normDocNumFuelJS(c.numero_factura);
        return (gNorm && rGuia === gNorm) || (!gNorm && fNorm && rFact === fNorm);
      });
      if (dups.length) {
        const docTxt = gNorm ? `Guía ${numero_guia}` : `Factura ${numero_factura}`;
        const fDisp = typeof formatDisplayDate === 'function' ? formatDisplayDate(dups[0].fecha) : dups[0].fecha;
        const ok = confirm(
          `⚠️ Posible duplicado: ya existe ${docTxt} de ${dups[0].proveedor || 'este proveedor'} (${fDisp}, ${dups.length} línea(s)).\n\n¿Seguro que quieres guardarla nuevamente?`
        );
        if (!ok) return;
        forceDuplicate = true;
      }
    }
  }

  showLoader('Guardando compra en Google Sheets y respaldo en Drive...');
  try {
    const res = await apiCall('save_fuel_purchase', {
      fecha,
      numero_guia,
      numero_factura,
      proveedor,
      condicion_pago,
      fecha_pago,
      estado_pago,
      precio_unitario,
      nota,
      force_duplicate: forceDuplicate,
      items: validItems,
      photo: state.fuel.guidePhoto
        ? {
            name: state.fuel.guidePhoto.name,
            base64: state.fuel.guidePhoto.base64,
            mimeType: state.fuel.guidePhoto.mimeType
          }
        : null
    });
    if (res.duplicate_warning) {
      hideLoader();
      const ok = confirm(`⚠️ Posible duplicado: ${res.message}\n\n¿Deseas guardarla de todas formas?`);
      if (ok) {
        await submitFuelPurchase(true);
      }
      return;
    }
    resetFuelPurchaseForm();
    showToast(`✅ Compra guardada (${res.saved_count} línea(s)).`, 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function deleteFuelPurchaseUI(purchaseIdsArg, label) {
  const ids = Array.isArray(purchaseIdsArg) ? purchaseIdsArg : [purchaseIdsArg];
  const msg =
    ids.length > 1
      ? `¿Eliminar ${label || 'esta guía'} completa (${ids.length} líneas)?`
      : '¿Eliminar esta línea de compra de petróleo?';
  if (!confirm(msg)) return;
  showLoader(ids.length > 1 ? `Eliminando ${ids.length} líneas...` : 'Eliminando compra...');
  try {
    const res = await apiCall('delete_fuel_purchase', { purchase_ids: ids });
    showToast(`Compra eliminada (${res.deleted_count || ids.length} línea(s)).`, 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function toggleFuelPaymentStatusUI(purchaseIdsArg, targetStatus) {
  const ids = Array.isArray(purchaseIdsArg) ? purchaseIdsArg : [purchaseIdsArg];
  showLoader('Actualizando estado de pago...');
  try {
    const res = await apiCall('update_fuel_payment_status', { purchase_ids: ids, estado_pago: targetStatus });
    showToast(
      targetStatus === 'PAGADO'
        ? `✅ Marcado como pagado (${res.updated_count || ids.length} línea(s)).`
        : `⏳ Marcado como pendiente (${res.updated_count || ids.length} línea(s)).`,
      'ok'
    );
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function updateEditFuelPayDateAuto() {
  const baseDate = document.getElementById('efpFecha').value || todayIso();
  const cond = document.getElementById('efpCondPago').value;
  if (cond === 'CREDITO_15') {
    document.getElementById('efpFechaPago').value = _addDaysIso(baseDate, 15);
    document.getElementById('efpEstadoPago').value = 'PENDIENTE';
  } else if (cond === 'CONTADO') {
    document.getElementById('efpFechaPago').value = baseDate;
    document.getElementById('efpEstadoPago').value = 'PAGADO';
  }
}

function openEditFuelPurchaseModal(purchaseId) {
  const dash = state.fuel.dashboard;
  const item = dash && (dash.compras || []).find((c) => c.id === purchaseId);
  if (!item) return;

  const fleet = getActiveOwnFleet();
  const selCam = document.getElementById('efpCamion');
  selCam.innerHTML =
    `<option value="">— Sin camión —</option>` +
    fleet.map((f) => `<option value="${escapeHtml(f.patente)}">${escapeHtml(f.patente)} (${escapeHtml(f.rut)})</option>`).join('') +
    (item.camion && !fleet.some((f) => f.patente === item.camion)
      ? `<option value="${escapeHtml(item.camion)}">${escapeHtml(item.camion)}</option>`
      : '');

  document.getElementById('efpId').value = item.id;
  document.getElementById('efpFecha').value = item.fecha || todayIso();
  document.getElementById('efpGuia').value = item.numero_guia || '';
  document.getElementById('efpFactura').value = item.numero_factura || '';
  document.getElementById('efpProveedor').value = item.proveedor || '';
  selCam.value = item.camion || '';
  document.getElementById('efpLitros').value = item.litros || '';
  document.getElementById('efpPrecio').value = item.precio_unit || '';
  document.getElementById('efpNota').value = item.nota || '';

  const cond = item.condicion_pago || 'CREDITO_15';
  document.getElementById('efpCondPago').value = cond;
  document.getElementById('efpFechaPago').value =
    item.fecha_pago || (cond === 'CREDITO_15' ? _addDaysIso(item.fecha || todayIso(), 15) : item.fecha || todayIso());
  document.getElementById('efpEstadoPago').value =
    item.estado_pago || (cond === 'CONTADO' ? 'PAGADO' : 'PENDIENTE');

  // Detectar si hay más líneas con la misma guía y fecha
  const siblings = (dash.compras || []).filter(
    (c) => item.numero_guia && c.numero_guia === item.numero_guia && c.fecha === item.fecha
  );
  const bulkWrap = document.getElementById('efpBulkWrap');
  if (siblings.length > 1) {
    bulkWrap.style.display = 'flex';
    document.getElementById('efpApplyToGuide').checked = true;
    document.getElementById('efpBulkLabel').textContent =
      `Aplicar fecha compra, proveedor, guía, pago y nota a las ${siblings.length} líneas de la Guía ${item.numero_guia}`;
  } else {
    bulkWrap.style.display = 'none';
    document.getElementById('efpApplyToGuide').checked = false;
  }

  document.getElementById('editFuelPurchaseModal').classList.add('open');
}

async function submitEditFuelPurchase() {
  const purchase_id = document.getElementById('efpId').value;
  if (!purchase_id) return;
  showLoader('Guardando cambios en compra...');
  try {
    const res = await apiCall('update_fuel_purchase', {
      purchase_id,
      fecha: document.getElementById('efpFecha').value,
      numero_guia: document.getElementById('efpGuia').value.trim(),
      numero_factura: document.getElementById('efpFactura').value.trim(),
      proveedor: document.getElementById('efpProveedor').value.trim(),
      camion: document.getElementById('efpCamion').value,
      litros: Number(document.getElementById('efpLitros').value) || 0,
      precio_unit: Number(document.getElementById('efpPrecio').value) || 0,
      condicion_pago: document.getElementById('efpCondPago').value,
      fecha_pago: document.getElementById('efpFechaPago').value,
      estado_pago: document.getElementById('efpEstadoPago').value,
      nota: document.getElementById('efpNota').value.trim(),
      apply_payment_to_guide: document.getElementById('efpApplyToGuide').checked
    });
    closeModal('editFuelPurchaseModal');
    showToast(`✅ Compra actualizada (${res.updated_rows || 1} fila(s)).`, 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function openAttachFuelInvoiceModal(purchaseId) {
  const dash = state.fuel.dashboard;
  const item = dash && (dash.compras || []).find((c) => c.id === purchaseId);
  document.getElementById('attFuelPurchaseId').value = purchaseId;
  document.getElementById('attFuelNum').value = item ? item.numero_factura || '' : '';
  document.getElementById('attFuelPdf').value = '';
  document.getElementById('attFuelSummary').innerHTML = item
    ? `<b>${escapeHtml(item.camion || 'Sin patente')}</b> · ${formatLiters(item.litros)} · Guía ${escapeHtml(item.numero_guia || 'S/N')} (${escapeHtml(item.fecha)})`
    : '';
  document.getElementById('attachFuelInvModal').classList.add('open');
}

async function submitAttachFuelInvoice() {
  const purchase_id = document.getElementById('attFuelPurchaseId').value;
  const numero_factura = document.getElementById('attFuelNum').value.trim();
  const pdfFile = document.getElementById('attFuelPdf').files[0] || null;
  if (!numero_factura && !pdfFile) {
    showToast('Ingresa el N° de Factura o selecciona el PDF.', 'err');
    return;
  }
  showLoader('Subiendo factura de combustible a Drive...');
  try {
    let pdfPayload = null;
    if (pdfFile) {
      const b64 = await readFileAsBase64(pdfFile);
      pdfPayload = { name: pdfFile.name, base64: b64 };
    }
    await apiCall('attach_fuel_invoice', {
      purchase_id,
      numero_factura,
      pdf: pdfPayload
    });
    closeModal('attachFuelInvModal');
    showToast('✅ Factura vinculada y respaldada en Drive.', 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- 2. CARGAS DESDE ESTANQUE ---------- */

function onLoadTipoChange() {
  const isThird = document.getElementById('loadTipoCamion').value === 'TERCERO';
  document.getElementById('loadOwnTruckWrap').style.display = isThird ? 'none' : 'flex';
  document.getElementById('loadThirdPatWrap').style.display = isThird ? 'flex' : 'none';
  document.getElementById('loadThirdChoferWrap').style.display = isThird ? 'flex' : 'none';
  updateSelectedTruckStockHint();
}

function setQuickLoadLiters(val) {
  document.getElementById('loadLitros').value = val;
}

function updateSelectedTruckStockHint() {
  const box = document.getElementById('loadTruckStockHint');
  if (!box) return;
  const isThird = document.getElementById('loadTipoCamion')?.value === 'TERCERO';
  if (isThird) {
    box.style.display = 'block';
    box.className = 'stock-hint-box';
    box.innerHTML = 'ℹ️ Carga a <b>camión tercero</b>: se descontará del estanque de 5.000 L y quedará registrada aparte.';
    return;
  }

  const camion = document.getElementById('loadCamionSelect')?.value;
  const dash = state.fuel.dashboard;
  if (!camion || !dash || !Array.isArray(dash.stock_camiones)) {
    box.style.display = 'none';
    return;
  }

  const st = dash.stock_camiones.find((x) => x.patente === camion);
  if (!st) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  if (st.saldo_estanque >= 0) {
    box.className = 'stock-hint-box ok';
    box.innerHTML = `🛢️ En estanque — <b>${escapeHtml(camion)}</b>: tiene <b>+${formatLiters(st.saldo_estanque)}</b> disponibles (compró ${formatLiters(st.comprado_estanque)} · cargó ${formatLiters(st.cargado_estanque)})`;
  } else {
    box.className = 'stock-hint-box warn';
    box.innerHTML = `⚠️ En estanque — <b>${escapeHtml(camion)}</b>: está pasado en <b>${formatLiters(Math.abs(st.saldo_estanque))}</b> (compró ${formatLiters(st.comprado_estanque)} · cargó ${formatLiters(st.cargado_estanque)})`;
  }
}

async function submitFuelLoad() {
  const fecha = document.getElementById('loadDate').value || todayIso();
  const tipo_camion = document.getElementById('loadTipoCamion').value;
  const camion =
    tipo_camion === 'TERCERO'
      ? document.getElementById('loadThirdPatente').value.trim().toUpperCase()
      : document.getElementById('loadCamionSelect').value;
  const chofer_tercero = tipo_camion === 'TERCERO' ? document.getElementById('loadThirdChofer').value.trim() : '';
  const litros = Number(document.getElementById('loadLitros').value) || 0;
  const nota = document.getElementById('loadNota').value.trim();

  if (!camion) {
    showToast('Indica la patente del camión.', 'err');
    return;
  }
  if (litros <= 0) {
    showToast('Ingresa los litros cargados (mayor a 0).', 'err');
    return;
  }

  showLoader('Registrando carga de petróleo...');
  try {
    await apiCall('save_fuel_load', {
      fecha,
      camion,
      tipo_camion,
      litros,
      chofer_tercero,
      nota
    });
    document.getElementById('loadLitros').value = '';
    document.getElementById('loadNota').value = '';
    if (tipo_camion === 'TERCERO') {
      document.getElementById('loadThirdPatente').value = '';
      document.getElementById('loadThirdChofer').value = '';
    }
    showToast(`⛽ Carga registrada: ${formatLiters(litros)} a ${camion}.`, 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function deleteFuelLoadUI(loadId) {
  if (!confirm('¿Eliminar esta carga registrada?')) return;
  showLoader('Eliminando carga...');
  try {
    await apiCall('delete_fuel_load', { load_id: loadId });
    showToast('Carga eliminada.', 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- AJUSTE SALDO INICIAL ESTANQUE ---------- */

function openInitialBalanceModal() {
  populateFuelTruckSelects();
  document.getElementById('initBalLitros').value = '';
  document.getElementById('initBalPrecio').value = '';
  document.getElementById('fuelInitialModal').classList.add('open');
}

async function submitInitialBalance() {
  const camionSel = document.getElementById('initBalCamion').value;
  const litros = Number(document.getElementById('initBalLitros').value) || 0;
  const precio = Number(document.getElementById('initBalPrecio').value) || 0;
  if (litros <= 0) {
    showToast('Ingresa los litros iniciales (mayor a 0).', 'err');
    return;
  }

  const camion = camionSel === 'ESTANQUE_GENERAL' ? '' : camionSel;
  const f = getActiveOwnFleet().find((x) => x.patente === camion);

  showLoader('Guardando saldo inicial en estanque...');
  try {
    await apiCall('save_fuel_purchase', {
      fecha: todayIso(),
      numero_guia: 'SALDO-INICIAL',
      proveedor: 'SALDO INICIAL ESTANQUE',
      condicion_pago: 'CONTADO',
      fecha_pago: todayIso(),
      estado_pago: 'PAGADO',
      precio_unitario: precio,
      nota: 'Ajuste inicial de petróleo disponible en estanque 5.000 L',
      items: [
        {
          camion,
          rut: f ? f.rut : '',
          empresa: f ? f.empresa : 'Estanque General',
          litros,
          destino: 'ESTANQUE',
          precio_unit: precio,
          total: Math.round(litros * precio)
        }
      ]
    });
    closeModal('fuelInitialModal');
    showToast(`⚖️ Saldo inicial guardado: +${formatLiters(litros)}.`, 'ok');
    await loadFuelDashboard(true);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- 3. DASHBOARD, STOCK Y RENDIMIENTO ---------- */

async function loadFuelDashboard(showSpinner = true) {
  const monthSel = document.getElementById('fuelMonthSelect');
  const selectedMonth = monthSel && monthSel.value ? monthSel.value : '';
  if (showSpinner) showLoader('Actualizando combustible y rendimiento...');
  try {
    const res = await apiCall('get_fuel_dashboard', { month_filter: selectedMonth });
    state.fuel.dashboard = res;
    if (Array.isArray(res.flota_empresas) && res.flota_empresas.length) {
      state.catalog.flota_empresas = res.flota_empresas;
      populateFuelTruckSelects();
    }
    renderFuelDashboard();
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    if (showSpinner) hideLoader();
  }
}

function _formatMonthLabel(ym) {
  if (ym === 'ALL') return 'Todo el año (acumulado)';
  const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) return ym;
  const names = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${names[parseInt(m[2], 10) - 1] || m[2]} ${m[1]}`;
}

function renderFuelDashboard() {
  const dash = state.fuel.dashboard;
  if (!dash) return;

  // 1) Mini barra estanque en tab Cargas
  const est = dash.estanque || { capacidad: 5000, stock_actual: 0, porcentaje: 0, ingresados: 0, salidos: 0 };
  const miniEl = document.getElementById('miniTankStock');
  if (miniEl) {
    miniEl.textContent = `${formatLiters(est.stock_actual)} (${est.porcentaje}%)`;
  }
  updateSelectedTruckStockHint();

  // 2) Gauge Estanque en tab Rendimiento
  const gaugeBox = document.getElementById('fuelTankGaugeBox');
  if (gaugeBox) {
    gaugeBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:baseline;">
        <span style="font-size:22px; font-weight:800; color:var(--primary);">${formatLiters(est.stock_actual)}</span>
        <span class="small muted">de ${formatLiters(est.capacidad)} (${est.porcentaje}%)</span>
      </div>
      <div class="tank-gauge-track">
        <div class="tank-gauge-fill" style="width:${Math.max(0, Math.min(100, est.porcentaje))}%;"></div>
      </div>
      <div class="tank-stats-row">
        <div class="tank-stat">
          <div class="lbl">Ingresado</div>
          <div class="val">${formatLiters(est.ingresados)}</div>
        </div>
        <div class="tank-stat">
          <div class="lbl">Cargado</div>
          <div class="val">${formatLiters(est.salidos)}</div>
        </div>
        <div class="tank-stat">
          <div class="lbl">Precio prom.</div>
          <div class="val">${dash.avg_price_litro ? formatCLP(dash.avg_price_litro) + '/L' : '—'}</div>
        </div>
      </div>
    `;
  }

  // 3) Stock por camión en estanque (con filtro mes / semana / acumulado)
  populateFuelStockPeriodSelect();
  renderFuelTruckStock();

  // 4) Selector de meses
  const monthSel = document.getElementById('fuelMonthSelect');
  if (monthSel) {
    const months = dash.available_months || [];
    const current = dash.month_filter || 'ALL';
    monthSel.innerHTML =
      months.map((m) => `<option value="${escapeHtml(m)}" ${m === current ? 'selected' : ''}>${escapeHtml(_formatMonthLabel(m))}</option>`).join('') +
      `<option value="ALL" ${current === 'ALL' ? 'selected' : ''}>Todo el año (acumulado)</option>`;
  }

  // 5) Rendimiento L/viaje por camión
  const rendBox = document.getElementById('fuelRendimientoList');
  if (rendBox) {
    const rList = dash.rendimiento || [];
    if (!rList.length) {
      rendBox.innerHTML = '<p class="muted">Aún no hay movimientos para este período.</p>';
    } else {
      rendBox.innerHTML = rList
        .map((r) => {
          const kpi = r.litros_por_viaje != null ? `${r.litros_por_viaje.toString().replace('.', ',')} L / viaje` : 'Sin viajes';
          return `
            <div class="rend-card">
              <div class="rend-head">
                <div>
                  <div class="truck-plate">${escapeHtml(r.patente)}</div>
                  <div class="small muted">${escapeHtml(r.empresa || '')}</div>
                </div>
                <div class="rend-kpi">${kpi}</div>
              </div>
              <div class="rend-metrics">
                <div>Viajes: <b>${r.viajes}</b></div>
                <div>Consumido: <b>${formatLiters(r.litros_consumidos)}</b></div>
                <div>Comprado mes: <b>${formatLiters(r.litros_comprados)}</b></div>
                <div>Gasto aprox.: <b>${formatCLP(r.gasto_estimado)}</b></div>
                <div>Flete neto: <b>${formatCLP(r.flete_neto)}</b></div>
                <div>En estanque: <b style="color:${r.saldo_estanque < 0 ? '#fca5a5' : '#86efac'};">${r.saldo_estanque >= 0 ? '+' : ''}${formatLiters(r.saldo_estanque)}</b></div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  // Terceros en el período
  const tercBox = document.getElementById('fuelTercerosBox');
  if (tercBox) {
    const t = dash.terceros_mes || { litros: 0, cargas: [] };
    if (t.litros > 0) {
      tercBox.innerHTML = `
        <div class="fuel-hist-row">
          <div class="fuel-hist-top">
            <b>🚚 Petróleo entregado a Terceros (${_formatMonthLabel(dash.month_filter)})</b>
            <span class="badge badge-info">${formatLiters(t.litros)}</span>
          </div>
          <div class="small muted" style="margin-top:6px;">
            ${t.cargas.map((c) => `${escapeHtml(_formatDateCl(c.fecha))} · <b>${escapeHtml(c.camion)}</b>${c.chofer ? ' (' + escapeHtml(c.chofer) + ')' : ''}: ${formatLiters(c.litros)}`).join('<br/>')}
          </div>
        </div>
      `;
    } else {
      tercBox.innerHTML = '';
    }
  }

  // 6) Historial de Compras (compacto, colapsable y con filtros rápidos)
  renderFuelComprasHistory();

  // 7) Historial de Cargas (compacto, colapsable y con filtros rápidos)
  renderFuelCargasHistory();
}


function setFuelHistStatus(st) {
  state.fuel.histStatus = st;
  state.fuel.histLimit = 10;
  renderFuelComprasHistory();
}

function onFuelHistFilterChange() {
  const mEl = document.getElementById('fuelHistMonthFilter');
  const sEl = document.getElementById('fuelHistSearch');
  state.fuel.histMonth = mEl ? mEl.value : 'ALL';
  state.fuel.histSearch = sEl ? sEl.value.trim().toLowerCase() : '';
  state.fuel.histLimit = 10;
  renderFuelComprasHistory();
}

function toggleFuelHistGroup(groupKey) {
  if (state.fuel.expandedGroups.has(groupKey)) {
    state.fuel.expandedGroups.delete(groupKey);
  } else {
    state.fuel.expandedGroups.add(groupKey);
  }
  renderFuelComprasHistory();
}

function showMoreFuelHist() {
  state.fuel.histLimit += 15;
  renderFuelComprasHistory();
}

function renderFuelComprasHistory() {
  const compBox = document.getElementById('fuelComprasHistory');
  if (!compBox) return;
  const dash = state.fuel.dashboard;
  const compras = (dash && dash.compras) || [];

  // Agrupar por Guía o Factura
  const groupsMap = new Map();
  const monthsSet = new Set();
  compras.forEach((c) => {
    const ym = String(c.fecha || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) monthsSet.add(ym);
    const key = c.numero_guia
      ? `G|${c.fecha}|${c.numero_guia}`
      : c.numero_factura
      ? `F|${c.fecha}|${c.numero_factura}`
      : `I|${c.id}`;
    if (!groupsMap.has(key)) {
      groupsMap.set(key, { key, items: [] });
    }
    groupsMap.get(key).items.push(c);
  });

  const allGroups = Array.from(groupsMap.values()).map((grp) => {
    const items = grp.items;
    const first = items[0];
    const allPaid = items.every((x) => x.estado_pago === 'PAGADO' || x.condicion_pago === 'CONTADO');
    return {
      key: grp.key,
      items,
      first,
      ym: String(first.fecha || '').slice(0, 7),
      allPaid,
      sumL: items.reduce((acc, x) => acc + (Number(x.litros) || 0), 0),
      sumTot: items.reduce((acc, x) => acc + (Number(x.total) || 0), 0),
      fechaPago: (items.find((x) => x.fecha_pago) || {}).fecha_pago || '',
      guiaUrl: (items.find((x) => x.guia_url) || {}).guia_url || '',
      factUrl: (items.find((x) => x.factura_url) || {}).factura_url || ''
    };
  });

  // Poblar selector de meses del historial
  const mSel = document.getElementById('fuelHistMonthFilter');
  if (mSel) {
    const months = Array.from(monthsSet).sort().reverse();
    const curM = state.fuel.histMonth || 'ALL';
    mSel.innerHTML =
      `<option value="ALL" ${curM === 'ALL' ? 'selected' : ''}>Todos los meses</option>` +
      months
        .map((m) => `<option value="${escapeHtml(m)}" ${curM === m ? 'selected' : ''}>${escapeHtml(_formatMonthLabel(m))}</option>`)
        .join('');
  }

  // Chips de estado con contadores
  const pendCount = allGroups.filter((g) => !g.allPaid).length;
  const paidCount = allGroups.filter((g) => g.allPaid).length;
  const chipsEl = document.getElementById('fuelHistStatusChips');
  if (chipsEl) {
    const curSt = state.fuel.histStatus || 'ALL';
    chipsEl.innerHTML = `
      <button type="button" class="chip ${curSt === 'ALL' ? 'active' : ''}" onclick="setFuelHistStatus('ALL')">Todos (${allGroups.length})</button>
      <button type="button" class="chip ${curSt === 'PENDIENTE' ? 'active' : ''}" onclick="setFuelHistStatus('PENDIENTE')">⏳ Pendientes (${pendCount})</button>
      <button type="button" class="chip ${curSt === 'PAGADO' ? 'active' : ''}" onclick="setFuelHistStatus('PAGADO')">✅ Pagados (${paidCount})</button>
    `;
  }

  // Filtrar
  const q = (state.fuel.histSearch || '').toLowerCase();
  const filtered = allGroups.filter((g) => {
    if (state.fuel.histStatus === 'PENDIENTE' && g.allPaid) return false;
    if (state.fuel.histStatus === 'PAGADO' && !g.allPaid) return false;
    if (state.fuel.histMonth && state.fuel.histMonth !== 'ALL' && g.ym !== state.fuel.histMonth) return false;
    if (q) {
      const hay = [
        g.first.numero_guia,
        g.first.numero_factura,
        g.first.proveedor,
        g.first.fecha,
        g.fechaPago,
        ...g.items.map((x) => `${x.camion} ${x.empresa}`)
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    compBox.innerHTML = '<p class="muted">No hay compras que coincidan con este filtro.</p>';
    return;
  }

  const visible = filtered.slice(0, state.fuel.histLimit || 10);
  const remaining = filtered.length - visible.length;

  compBox.innerHTML =
    visible
      .map((g) => {
        const { key, items, first, allPaid, sumL, sumTot, fechaPago, guiaUrl, factUrl } = g;
        const isOpen = state.fuel.expandedGroups.has(key);
        const docTitle = first.numero_guia
          ? `Guía ${first.numero_guia}`
          : first.numero_factura
          ? `Factura ${first.numero_factura}`
          : 'Compra s/n';

        const destBadge =
          first.destino === 'DIRECTO'
            ? '<span class="badge badge-info">🚛 Directo</span>'
            : '<span class="badge badge-ok">🛢️ Estanque</span>';

        const payBadge = allPaid
          ? `<span class="badge badge-ok">✅ Pagado</span>`
          : fechaPago
          ? `<span class="badge badge-warn">⏳ ${escapeHtml(_formatDateCl(fechaPago))}</span>`
          : `<span class="badge badge-warn">⏳ Sin fecha</span>`;

        const docBtn = factUrl
          ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(factUrl)}" target="_blank" rel="noopener">📄 Ver Factura</a>`
          : guiaUrl
          ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(guiaUrl)}" target="_blank" rel="noopener">🖼️ Ver Guía</a>`
          : '';

        const canFuelEdit = hasPerm('comb_editar');
        const idsJson = escapeHtml(JSON.stringify(items.map((x) => x.id)));
        const payBtn = !canFuelEdit
          ? ''
          : allPaid
          ? `<button class="btn btn-sm btn-outline" onclick='toggleFuelPaymentStatusUI(${idsJson}, "PENDIENTE")'>↩️ Pendiente</button>`
          : `<button class="btn btn-sm btn-outline" onclick='toggleFuelPaymentStatusUI(${idsJson}, "PAGADO")'>✅ Marcar ${items.length > 1 ? 'guía pagada' : 'pagado'}</button>`;

        const linesHtml =
          items.length > 1
            ? items
                .map(
                  (it) => `
                <div class="fuel-hist-line">
                  <span><b>${escapeHtml(it.camion || 'Estanque')}</b> · ${formatLiters(it.litros)} · ${formatCLP(it.total)}</span>
                  ${
                    canFuelEdit
                      ? `<span style="display:flex; gap:4px;">
                          <button class="btn btn-sm btn-outline" style="padding:3px 7px;" onclick="openEditFuelPurchaseModal('${escapeHtml(it.id)}')" title="Editar línea">✏️</button>
                          <button class="btn btn-sm btn-outline" style="padding:3px 7px;" onclick="deleteFuelPurchaseUI('${escapeHtml(it.id)}')" title="Eliminar línea">🗑️</button>
                        </span>`
                      : ''
                  }
                </div>
              `
                )
                .join('')
            : '';

        const keyEsc = escapeHtml(key).replace(/'/g, '&#39;');
        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleFuelHistGroup('${keyEsc}')">
              <div class="fuel-hist-top">
                <div style="min-width:0;">
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(docTitle)}</b>${items.length === 1 && first.camion ? ` · <b>${escapeHtml(first.camion)}</b>` : ` · <span class="small muted">${items.length} cam.</span>`}
                  · <b>${formatLiters(sumL)}</b>
                </div>
                <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                  ${destBadge}
                  ${payBadge}
                </div>
              </div>
              <div class="small muted" style="margin-top:3px; padding-left:18px; display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                <span>${escapeHtml(_formatDateCl(first.fecha))} · ${escapeHtml(first.proveedor || 'Sin proveedor')}</span>
                <b>${sumTot ? formatCLP(sumTot) : ''}</b>
              </div>
            </div>
            <div class="fuel-hist-details">
              ${linesHtml}
              <div class="fuel-hist-actions">
                ${docBtn}
                ${payBtn}
                ${canFuelEdit ? `<button class="btn btn-sm btn-outline" onclick="openEditFuelPurchaseModal('${escapeHtml(first.id)}')">✏️ Editar</button>` : ''}
                ${canFuelEdit ? `<button class="btn btn-sm btn-outline" onclick='deleteFuelPurchaseUI(${idsJson}, "${escapeHtml(docTitle)}")' title="Eliminar ${items.length > 1 ? 'guía completa' : 'compra'}">🗑️</button>` : ''}
              </div>
            </div>
          </div>
        `;
      })
      .join('') +
    (remaining > 0
      ? `<button class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreFuelHist()">Mostrar más (${remaining} restantes)</button>`
      : '');
}


function setFuelCargasTruck(truck) {
  state.fuel.cargasTruck = truck;
  state.fuel.cargasLimit = 10;
  renderFuelCargasHistory();
}

function onFuelCargasFilterChange() {
  const mEl = document.getElementById('fuelCargasMonthFilter');
  const sEl = document.getElementById('fuelCargasSearch');
  state.fuel.cargasMonth = mEl ? mEl.value : 'ALL';
  state.fuel.cargasSearch = sEl ? sEl.value.trim().toLowerCase() : '';
  state.fuel.cargasLimit = 10;
  renderFuelCargasHistory();
}

function toggleFuelCargaCard(loadId) {
  if (state.fuel.cargasExpanded.has(loadId)) {
    state.fuel.cargasExpanded.delete(loadId);
  } else {
    state.fuel.cargasExpanded.add(loadId);
  }
  renderFuelCargasHistory();
}

function showMoreFuelCargas() {
  state.fuel.cargasLimit += 15;
  renderFuelCargasHistory();
}

function renderFuelCargasHistory() {
  const cargBox = document.getElementById('fuelCargasHistory');
  if (!cargBox) return;
  const dash = state.fuel.dashboard;
  const cargas = (dash && dash.cargas) || [];

  const monthsSet = new Set();
  const trucksCount = {};
  let tercerosCount = 0;
  cargas.forEach((c) => {
    const ym = String(c.fecha || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) monthsSet.add(ym);
    if (c.tipo_camion === 'TERCERO') {
      tercerosCount++;
    } else if (c.camion) {
      trucksCount[c.camion] = (trucksCount[c.camion] || 0) + 1;
    }
  });

  // Selector de meses
  const mSel = document.getElementById('fuelCargasMonthFilter');
  if (mSel) {
    const months = Array.from(monthsSet).sort().reverse();
    const curM = state.fuel.cargasMonth || 'ALL';
    mSel.innerHTML =
      `<option value="ALL" ${curM === 'ALL' ? 'selected' : ''}>Todos los meses</option>` +
      months
        .map((m) => `<option value="${escapeHtml(m)}" ${curM === m ? 'selected' : ''}>${escapeHtml(_formatMonthLabel(m))}</option>`)
        .join('');
  }

  // Chips por camión
  const chipsEl = document.getElementById('fuelCargasTruckChips');
  if (chipsEl) {
    const curT = state.fuel.cargasTruck || 'ALL';
    const ownPlates = Object.keys(trucksCount).sort();
    chipsEl.innerHTML =
      `<button type="button" class="chip ${curT === 'ALL' ? 'active' : ''}" onclick="setFuelCargasTruck('ALL')">Todos (${cargas.length})</button>` +
      ownPlates
        .map(
          (pat) =>
            `<button type="button" class="chip ${curT === pat ? 'active' : ''}" onclick="setFuelCargasTruck('${escapeHtml(pat)}')">${escapeHtml(pat)} (${trucksCount[pat]})</button>`
        )
        .join('') +
      (tercerosCount > 0
        ? `<button type="button" class="chip ${curT === 'TERCERO' ? 'active' : ''}" onclick="setFuelCargasTruck('TERCERO')">Terceros (${tercerosCount})</button>`
        : '');
  }

  // Filtrar
  const q = (state.fuel.cargasSearch || '').toLowerCase();
  const filtered = cargas.filter((c) => {
    const ym = String(c.fecha || '').slice(0, 7);
    if (state.fuel.cargasTruck === 'TERCERO' && c.tipo_camion !== 'TERCERO') return false;
    if (state.fuel.cargasTruck && state.fuel.cargasTruck !== 'ALL' && state.fuel.cargasTruck !== 'TERCERO' && c.camion !== state.fuel.cargasTruck) return false;
    if (state.fuel.cargasMonth && state.fuel.cargasMonth !== 'ALL' && ym !== state.fuel.cargasMonth) return false;
    if (q) {
      const hay = `${c.camion} ${c.fecha} ${c.origen} ${c.chofer_tercero || ''} ${c.nota || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    cargBox.innerHTML = '<p class="muted">No hay cargas que coincidan con este filtro.</p>';
    return;
  }

  const visible = filtered.slice(0, state.fuel.cargasLimit || 10);
  const remaining = filtered.length - visible.length;

  cargBox.innerHTML =
    visible
      .map((c) => {
        const isOpen = state.fuel.cargasExpanded.has(c.id);
        const origBadge =
          c.origen === 'DIRECTO'
            ? '<span class="badge badge-info">Directo</span>'
            : c.tipo_camion === 'TERCERO'
            ? '<span class="badge badge-warn">Tercero</span>'
            : '<span class="badge badge-ok">Estanque</span>';
        const idEsc = escapeHtml(c.id).replace(/'/g, '&#39;');
        const detailTxt = [c.chofer_tercero ? `Chofer: ${c.chofer_tercero}` : '', c.nota || ''].filter(Boolean).join(' · ');

        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleFuelCargaCard('${idEsc}')">
              <div class="fuel-hist-top">
                <div>
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(c.camion)}</b> · <b>${formatLiters(c.litros)}</b>
                  <span class="small muted">(${escapeHtml(_formatDateCl(c.fecha))})</span>
                </div>
                ${origBadge}
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              ${detailTxt ? `<div class="small muted">${escapeHtml(detailTxt)}</div>` : '<div class="small muted">Sin observaciones.</div>'}
              ${
                hasPerm('comb_editar')
                  ? `<div class="fuel-hist-actions">
                      ${
                        c.origen !== 'DIRECTO'
                          ? `<button class="btn btn-sm btn-outline" onclick="deleteFuelLoadUI('${idEsc}')">🗑️ Eliminar carga</button>`
                          : `<span class="small muted">Carga automática desde compra directa (se elimina desde Compras).</span>`
                      }
                    </div>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('') +
    (remaining > 0
      ? `<button class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreFuelCargas()">Mostrar más (${remaining} restantes)</button>`
      : '');
}

/* ========================= GESTIÓN DE USUARIOS Y PERMISOS (ADMIN) ========================= */
function _summarizeUserPerms(p) {
  const perms = p || {};
  const writeKeys = ['viajes_capturar', 'viajes_editar', 'comb_comprar', 'comb_cargar', 'comb_editar', 'mant_registrar', 'mant_comprar', 'mant_editar', 'insumos_comprar', 'insumos_editar', 'ajustes_editar'];
  const readKeys = ['viajes_ver', 'comb_ver', 'mant_ver', 'insumos_ver', 'ajustes_ver'];
  const writes = writeKeys.filter((k) => perms[k]).length;
  const reads = readKeys.filter((k) => perms[k]).length;
  if (writes === 0 && reads === 0) return 'Sin permisos';
  if (writes === 0) return 'Solo lectura';
  return `${reads + writes} permisos`;
}

function toggleUserCard(idx) {
  if (state.usersExpanded.has(idx)) state.usersExpanded.delete(idx);
  else state.usersExpanded.add(idx);
  renderUsersConfig();
}

function toggleUserPinVisibility(idx) {
  if (state.usersPinVisible.has(idx)) state.usersPinVisible.delete(idx);
  else state.usersPinVisible.add(idx);
  renderUsersConfig();
}

function generateRandomPin(idx) {
  const list = state.catalog.usuarios_permisos || [];
  if (!list[idx]) return;
  const pin = String(Math.floor(1000 + Math.random() * 9000));
  list[idx].pin = pin;
  state.usersPinVisible.add(idx);
  renderUsersConfig();
}

function addUserPermissionRow() {
  if (!Array.isArray(state.catalog.usuarios_permisos)) state.catalog.usuarios_permisos = [];
  const idx = state.catalog.usuarios_permisos.length;
  state.catalog.usuarios_permisos.push({
    id: '',
    nombre: '',
    pin: String(Math.floor(1000 + Math.random() * 9000)),
    activo: true,
    permisos: {
      viajes_ver: true,
      viajes_capturar: false,
      viajes_editar: false,
      comb_ver: true,
      comb_comprar: false,
      comb_cargar: false,
      comb_editar: false,
      mant_ver: true,
      mant_registrar: false,
      mant_comprar: false,
      mant_editar: false,
      insumos_ver: true,
      insumos_comprar: false,
      insumos_editar: false,
      ajustes_ver: false,
      ajustes_editar: false
    },
    nota: ''
  });
  state.usersExpanded.add(idx);
  state.usersPinVisible.add(idx);
  renderUsersConfig();
}

function removeUserPermissionRow(idx) {
  const list = state.catalog.usuarios_permisos || [];
  const u = list[idx];
  if (!u) return;
  if (!confirm(`¿Eliminar el acceso de "${u.nombre || 'este usuario'}"? (Recuerda presionar Guardar para aplicar el cambio).`)) return;
  list.splice(idx, 1);
  state.usersExpanded.clear();
  state.usersPinVisible.clear();
  renderUsersConfig();
}

function updateUserField(idx, field, val) {
  const list = state.catalog.usuarios_permisos || [];
  if (!list[idx]) return;
  list[idx][field] = val;
}

function updateUserPerm(idx, permKey, val) {
  const list = state.catalog.usuarios_permisos || [];
  if (!list[idx]) return;
  if (!list[idx].permisos) list[idx].permisos = {};
  list[idx].permisos[permKey] = Boolean(val);
}

function applyUserPreset(idx, preset) {
  const list = state.catalog.usuarios_permisos || [];
  if (!list[idx]) return;
  if (preset === 'readonly') {
    list[idx].permisos = {
      viajes_ver: true,
      viajes_capturar: false,
      viajes_editar: false,
      comb_ver: true,
      comb_comprar: false,
      comb_cargar: false,
      comb_editar: false,
      mant_ver: true,
      mant_registrar: false,
      mant_comprar: false,
      mant_editar: false,
      insumos_ver: true,
      insumos_comprar: false,
      insumos_editar: false,
      ajustes_ver: true,
      ajustes_editar: false
    };
  } else if (preset === 'fuel_photos') {
    list[idx].permisos = {
      viajes_ver: true,
      viajes_capturar: false,
      viajes_editar: false,
      comb_ver: true,
      comb_comprar: true,
      comb_cargar: true,
      comb_editar: false,
      mant_ver: false,
      mant_registrar: false,
      mant_comprar: false,
      mant_editar: false,
      insumos_ver: false,
      insumos_comprar: false,
      insumos_editar: false,
      ajustes_ver: false,
      ajustes_editar: false
    };
  } else if (preset === 'operator') {
    list[idx].permisos = {
      viajes_ver: true,
      viajes_capturar: true,
      viajes_editar: false,
      comb_ver: true,
      comb_comprar: true,
      comb_cargar: true,
      comb_editar: false,
      mant_ver: true,
      mant_registrar: true,
      mant_comprar: false,
      mant_editar: false,
      insumos_ver: true,
      insumos_comprar: true,
      insumos_editar: false,
      ajustes_ver: true,
      ajustes_editar: false
    };
  } else if (preset === 'all') {
    list[idx].permisos = {
      viajes_ver: true,
      viajes_capturar: true,
      viajes_editar: true,
      comb_ver: true,
      comb_comprar: true,
      comb_cargar: true,
      comb_editar: true,
      mant_ver: true,
      mant_registrar: true,
      mant_comprar: true,
      mant_editar: true,
      insumos_ver: true,
      insumos_comprar: true,
      insumos_editar: true,
      ajustes_ver: true,
      ajustes_editar: true
    };
  } else if (preset === 'clear') {
    list[idx].permisos = {
      viajes_ver: false,
      viajes_capturar: false,
      viajes_editar: false,
      comb_ver: false,
      comb_comprar: false,
      comb_cargar: false,
      comb_editar: false,
      mant_ver: false,
      mant_registrar: false,
      mant_comprar: false,
      mant_editar: false,
      insumos_ver: false,
      insumos_comprar: false,
      insumos_editar: false,
      ajustes_ver: false,
      ajustes_editar: false
    };
  }
  renderUsersConfig();
  showToast('Preset aplicado. Recuerda guardar los cambios.', 'info');
}

async function copyUserInviteLink(idx) {
  const list = state.catalog.usuarios_permisos || [];
  const u = list[idx];
  if (!u) return;
  const gasUrl = (localStorage.getItem(STORAGE_URL_KEY) || '').trim();
  if (!gasUrl) {
    showToast('Primero configura la URL de Apps Script en Conexión.', 'err');
    return;
  }
  const baseUrl = window.location.origin + window.location.pathname;
  const inviteUrl = `${baseUrl}?api=${encodeURIComponent(gasUrl)}&u=${encodeURIComponent(u.nombre || 'Usuario')}`;
  const msg =
    `Hola ${u.nombre || ''}! Aquí tienes el acceso a la App de Transporte Pardo Ampuero:\n` +
    `${inviteUrl}\n\n` +
    `Al abrir el enlace, solo ingresa tu PIN personal: ${u.pin || '(pendiente)'}\n` +
    `(Luego puedes tocar "Agregar a la pantalla de inicio" para dejarla como app).`;

  try {
    await navigator.clipboard.writeText(msg);
    showToast(`📲 Invitación copiada para ${u.nombre || 'usuario'}. ¡Pégala en WhatsApp!`, 'ok');
  } catch (e) {
    prompt('Copia este mensaje para enviarlo por WhatsApp:', msg);
  }
}

function renderUsersConfig() {
  const container = document.getElementById('usersConfigList');
  if (!container) return;
  const list = state.catalog.usuarios_permisos || [];

  if (!list.length) {
    container.innerHTML = '<p class="muted">Aún no has creado usuarios adicionales. Toca <b>+ Usuario</b> para darle acceso a tu papá, hermano o equipo.</p>';
    return;
  }

  container.innerHTML = list
    .map((u, idx) => {
      const p = u.permisos || {};
      const isOpen = state.usersExpanded.has(idx);
      const showPin = state.usersPinVisible.has(idx);
      const statusBadge = u.activo !== false
        ? '<span class="badge badge-ok">✅ Activo</span>'
        : '<span class="badge badge-rojo">⛔ Desactivado</span>';
      const permBadge = `<span class="badge badge-info">${escapeHtml(_summarizeUserPerms(p))}</span>`;

      return `
        <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
          <div class="fuel-hist-summary" onclick="toggleUserCard(${idx})">
            <div class="fuel-hist-top">
              <div style="min-width:0;">
                <span class="fuel-hist-chev">▸</span>
                <b>👤 ${escapeHtml(u.nombre || 'Nuevo usuario')}</b>
                ${u.nota ? `<span class="small muted"> · ${escapeHtml(u.nota)}</span>` : ''}
              </div>
              <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                ${permBadge}
                ${statusBadge}
              </div>
            </div>
          </div>
          <div class="fuel-hist-details" style="padding-top:10px;">
            <div class="form-grid">
              <div class="field">
                <label>Nombre *</label>
                <input type="text" value="${escapeHtml(u.nombre || '')}" placeholder="Ej. Papá" onchange="updateUserField(${idx}, 'nombre', this.value)" />
              </div>
              <div class="field">
                <label>PIN personal (mín. 4) *</label>
                <div class="pin-input-row">
                  <input type="${showPin ? 'text' : 'password'}" value="${escapeHtml(u.pin || '')}" placeholder="Ej. 4821" onchange="updateUserField(${idx}, 'pin', this.value)" />
                  <button type="button" class="btn btn-sm btn-outline" onclick="toggleUserPinVisibility(${idx})" title="Mostrar/Ocultar PIN">${showPin ? '🙈' : '👁️'}</button>
                  <button type="button" class="btn btn-sm btn-outline" onclick="generateRandomPin(${idx})" title="Generar PIN aleatorio">🎲</button>
                </div>
              </div>
              <div class="field full">
                <label>Nota (opcional)</label>
                <input type="text" value="${escapeHtml(u.nota || '')}" placeholder="Ej. Dueño YW8114" onchange="updateUserField(${idx}, 'nota', this.value)" />
              </div>
            </div>

            <label class="checkbox-row" style="margin-top:8px;">
              <input type="checkbox" ${u.activo !== false ? 'checked' : ''} onchange="updateUserField(${idx}, 'activo', this.checked); renderUsersConfig();" />
              <span><b>Acceso activo</b> (desmarca para pausar sin borrar el usuario)</span>
            </label>

            <div class="perm-group-title">Presets rápidos</div>
            <div class="perm-presets">
              <button type="button" class="btn btn-sm btn-outline" onclick="applyUserPreset(${idx}, 'readonly')">👁️ Solo lectura</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="applyUserPreset(${idx}, 'fuel_photos')">⛽ + Combustible</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="applyUserPreset(${idx}, 'operator')">📝 Operador</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="applyUserPreset(${idx}, 'all')">✅ Todos</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="applyUserPreset(${idx}, 'clear')">🧹 Limpiar</button>
            </div>

            <div class="perm-group-title">Viajes (Facturar SII, Pagos e Historial son solo Admin)</div>
            <div class="perm-toggle-grid">
              <label class="perm-toggle-row">
                <span>👁️ Ver viajes pendientes y buscar guías</span>
                <input type="checkbox" ${p.viajes_ver ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'viajes_ver', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>📷 Subir fotos y capturar viajes nuevos</span>
                <input type="checkbox" ${p.viajes_capturar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'viajes_capturar', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>✏️ Editar / eliminar viajes pendientes</span>
                <input type="checkbox" ${p.viajes_editar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'viajes_editar', this.checked)" />
              </label>
            </div>

            <div class="perm-group-title">Combustible</div>
            <div class="perm-toggle-grid">
              <label class="perm-toggle-row">
                <span>📊 Ver panel, estanque, historial y rendimiento</span>
                <input type="checkbox" ${p.comb_ver ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'comb_ver', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>🛢️ Subir fotos de guías / compras de petróleo</span>
                <input type="checkbox" ${p.comb_comprar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'comb_comprar', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>⛽ Registrar cargas de estanque / camión</span>
                <input type="checkbox" ${p.comb_cargar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'comb_cargar', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>✏️ Editar, marcar pagado o eliminar combustible</span>
                <input type="checkbox" ${p.comb_editar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'comb_editar', this.checked)" />
              </label>
            </div>

            <div class="perm-group-title">Mantenimiento de Equipos</div>
            <div class="perm-toggle-grid">
              <label class="perm-toggle-row">
                <span>🔧 Ver bitácora, documentos y alertas de equipos</span>
                <input type="checkbox" ${p.mant_ver ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'mant_ver', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>📋 Registrar mantenciones y rellenos en bitácora</span>
                <input type="checkbox" ${p.mant_registrar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'mant_registrar', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>✏️ Editar / eliminar mantenciones, docs y base aceite</span>
                <input type="checkbox" ${p.mant_editar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'mant_editar', this.checked)" />
              </label>
            </div>

            <div class="perm-group-title">Insumos y Bodega</div>
            <div class="perm-toggle-grid">
              <label class="perm-toggle-row">
                <span>📦 Ver stock valorizado, historial y kardex</span>
                <input type="checkbox" ${p.insumos_ver ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'insumos_ver', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>🛒 Subir compras de insumos con IA</span>
                <input type="checkbox" ${p.insumos_comprar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'insumos_comprar', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>✏️ Editar compras, ajustar stock y alertas mínimas</span>
                <input type="checkbox" ${p.insumos_editar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'insumos_editar', this.checked)" />
              </label>
            </div>

            <div class="perm-group-title">Ajustes (Clientes, Flota/RUTs y Choferes · Usuarios es solo Admin)</div>
            <div class="perm-toggle-grid">
              <label class="perm-toggle-row">
                <span>👁️ Ver Clientes, Flota/RUTs y Choferes</span>
                <input type="checkbox" ${p.ajustes_ver ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'ajustes_ver', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>✏️ Editar y guardar Clientes, Flota/RUTs y Choferes</span>
                <input type="checkbox" ${p.ajustes_editar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'ajustes_editar', this.checked)" />
              </label>
            </div>

            <div class="perm-group-title" style="margin-top:10px;">👷 Choferes y Quincenas</div>
            <div class="perm-toggle-grid">
              <label class="perm-toggle-row">
                <span>👁️ Ver Quincenas e Historial</span>
                <input type="checkbox" ${p.choferes_ver ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'choferes_ver', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>💸 Registrar Anticipos / Extras</span>
                <input type="checkbox" ${p.choferes_pagar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'choferes_pagar', this.checked)" />
              </label>
              <label class="perm-toggle-row">
                <span>✅ Cerrar Quincenas (Col O) y Eliminar</span>
                <input type="checkbox" ${p.choferes_cerrar ? 'checked' : ''} onchange="updateUserPerm(${idx}, 'choferes_cerrar', this.checked)" />
              </label>
            </div>

            <div class="fuel-hist-actions" style="margin-top:12px;">
              <button type="button" class="btn btn-sm btn-primary" onclick="copyUserInviteLink(${idx})">📲 Copiar link WhatsApp</button>
              <button type="button" class="btn btn-sm btn-danger" onclick="removeUserPermissionRow(${idx})">🗑️ Eliminar</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

async function saveUsersPermissions() {
  showLoader('Guardando usuarios y permisos en Google Sheets...');
  try {
    const res = await apiCall('save_users_permissions', {
      usuarios_permisos: state.catalog.usuarios_permisos || []
    });
    state.catalog.usuarios_permisos = res.usuarios_permisos || [];
    renderUsersConfig();
    showToast('✅ Usuarios y permisos guardados en Google Sheets.', 'ok');
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}


/* ---------- STOCK POR CAMIÓN CON SELECTOR MES / SEMANA ---------- */

function _getWeekRangeIso(weeksAgo = 0) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const day = d.getDay(); // 0=Dom, 1=Lun...
  const diffToMon = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMon - weeksAgo * 7);
  const start = new Date(d.getTime());
  const end = new Date(d.getTime());
  end.setDate(end.getDate() + 6);
  const fmt = (dt) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  return { start: fmt(start), end: fmt(end) };
}

function populateFuelStockPeriodSelect() {
  const sel = document.getElementById('fuelStockPeriodSelect');
  const dash = state.fuel.dashboard;
  if (!sel || !dash) return;

  const prev = sel.value;
  const curMonth = todayIso().slice(0, 7);
  const months = dash.available_months || [curMonth];
  const w0 = _getWeekRangeIso(0);
  const w1 = _getWeekRangeIso(1);

  const opts = [];
  months.forEach((m) => {
    opts.push(`<option value="${escapeHtml(m)}">Mes: ${escapeHtml(_formatMonthLabel(m))}</option>`);
  });
  opts.push(`<option value="THIS_WEEK">Esta semana (${_formatDateCl(w0.start)} al ${_formatDateCl(w0.end)})</option>`);
  opts.push(`<option value="LAST_WEEK">Semana pasada (${_formatDateCl(w1.start)} al ${_formatDateCl(w1.end)})</option>`);
  opts.push(`<option value="ALL">Todo el año (acumulado)</option>`);

  sel.innerHTML = opts.join('');
  if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
    sel.value = prev;
  } else if (months.includes(curMonth)) {
    sel.value = curMonth;
  }
}

function renderFuelTruckStock() {
  const stockGrid = document.getElementById('fuelTruckStockGrid');
  const dash = state.fuel.dashboard;
  if (!stockGrid || !dash) return;

  const list = dash.stock_camiones || [];
  if (!list.length) {
    stockGrid.innerHTML = '<p class="muted">Sin camiones propios configurados.</p>';
    return;
  }

  const period = document.getElementById('fuelStockPeriodSelect')?.value || 'ALL';
  const w0 = _getWeekRangeIso(0);
  const w1 = _getWeekRangeIso(1);

  const inPeriod = (isoDate) => {
    const s = String(isoDate || '').slice(0, 10);
    if (!s) return false;
    if (period === 'ALL') return true;
    if (period === 'THIS_WEEK') return s >= w0.start && s <= w0.end;
    if (period === 'LAST_WEEK') return s >= w1.start && s <= w1.end;
    return s.slice(0, 7) === period;
  };

  const periodLabel =
    period === 'ALL'
      ? 'Acumulado'
      : period === 'THIS_WEEK'
      ? 'Esta semana'
      : period === 'LAST_WEEK'
      ? 'Semana pasada'
      : _formatMonthLabel(period);

  const compByTruck = {};
  const cargByTruck = {};

  if (period === 'ALL') {
    list.forEach((st) => {
      compByTruck[st.patente] = st.comprado_estanque;
      cargByTruck[st.patente] = st.cargado_estanque;
    });
  } else {
    (dash.compras || []).forEach((c) => {
      if (c.destino !== 'ESTANQUE' || !c.camion || !inPeriod(c.fecha)) return;
      compByTruck[c.camion] = (compByTruck[c.camion] || 0) + (Number(c.litros) || 0);
    });
    (dash.cargas || []).forEach((c) => {
      if (c.origen !== 'ESTANQUE' || c.tipo_camion !== 'PROPIO' || !c.camion || !inPeriod(c.fecha)) return;
      cargByTruck[c.camion] = (cargByTruck[c.camion] || 0) + (Number(c.litros) || 0);
    });
  }

  stockGrid.innerHTML = list
    .map((st) => {
      const isNeg = st.saldo_estanque < 0;
      const badgeTxt = isNeg
        ? `Pasado en ${formatLiters(Math.abs(st.saldo_estanque))}`
        : `Disponible: +${formatLiters(st.saldo_estanque)}`;
      const compP = Math.round((compByTruck[st.patente] || 0) * 10) / 10;
      const cargP = Math.round((cargByTruck[st.patente] || 0) * 10) / 10;

      return `
        <div class="truck-stock-card ${isNeg ? 'neg' : 'pos'}">
          <div class="truck-plate">${escapeHtml(st.patente)}</div>
          <div class="small muted" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(st.empresa || st.rut)}</div>
          <div class="stock-pill ${isNeg ? 'neg' : 'pos'}">${badgeTxt}</div>
          <div class="small muted" style="margin-top:6px;">
            <span style="opacity:0.8;">${escapeHtml(periodLabel)}:</span><br/>
            Compró: <b>${formatLiters(compP)}</b> · Cargó: <b>${formatLiters(cargP)}</b>
          </div>
        </div>
      `;
    })
    .join('');
}


/* ========================================================================== */
/* ================ MÓDULO 2.1: MANTENIMIENTO DE EQUIPOS ==================== */
/* ========================================================================== */

const MANT_TIPO_LABELS = {
  CAMBIO_ACEITE_MOTOR: '🛢️ Cambio Aceite Motor',
  CAMBIO_FILTROS: '🔩 Cambio de Filtros',
  RELLENO_ACEITE: '💧 Relleno de Aceite',
  ACEITE_CAJA_DIF: '⚙️ Aceite Caja / Dif.',
  REPARACION: '🔧 Reparación',
  FRENOS: '🛑 Frenos',
  NEUMATICOS: '🛞 Neumáticos',
  ENGRASE: '🧴 Engrase',
  LUCES_ELECTRICO: '💡 Luces / Eléctrico',
  PATAS_APOYO: '🦿 Patas de Apoyo',
  PINAS_TWISTLOCKS: '🔒 Piñas / Twistlocks',
  SOLDADURA_ESTRUCTURA: '🔥 Soldadura / Estructura',
  REVISION_TECNICA: '📋 Revisión Técnica',
  OTRO: '📝 Otro'
};

const MANT_CAT_LABELS = {
  ACEITE: 'Aceites y Lubricantes',
  FILTRO: 'Filtros',
  REFRIGERANTE: 'Refrigerante / AdBlue',
  REPUESTO: 'Repuestos',
  NEUMATICO: 'Neumáticos',
  OTRO: 'Otros'
};

function _normInsumoCatClient(cat) {
  const c = String(cat || 'OTRO').trim().toUpperCase();
  if (c === 'ACEITE' || c === 'ACEITE_MOTOR' || c === 'ACEITE_OTRO' || c === 'LUBRICANTE') return 'ACEITE';
  if (c === 'FILTRO' || c.startsWith('FILTRO_')) return 'FILTRO';
  if (c === 'REFRIGERANTE' || c === 'ADBLUE') return 'REFRIGERANTE';
  if (c === 'REPUESTO' || c === 'REPUESTOS') return 'REPUESTO';
  if (c === 'NEUMATICO' || c === 'NEUMATICOS') return 'NEUMATICO';
  return 'OTRO';
}

function _getInsumoCatLabel(cat) {
  return MANT_CAT_LABELS[_normInsumoCatClient(cat)] || 'Otros';
}

function _fmtUnitLabel(cant, unidad) {
  const u = String(unidad || 'UNIDAD').trim().toUpperCase();
  const n = Number(cant) || 0;
  const plural = Math.abs(n) !== 1;
  if (u === 'BALDE') return plural ? 'baldes' : 'balde';
  if (u === 'BIDON') return plural ? 'bidones' : 'bidón';
  if (u === 'TAMBOR') return plural ? 'tambores' : 'tambor';
  if (u === 'LITRO') return plural ? 'litros' : 'litro';
  if (u === 'CAJA') return plural ? 'cajas' : 'caja';
  if (u === 'JUEGO') return plural ? 'juegos' : 'juego';
  return plural ? 'unid.' : 'unid.';
}

function _getMaintEquiposAll() {
  const dash = state.maint.dashboard;
  if (dash && Array.isArray(dash.trucks_summary) && dash.trucks_summary.length) {
    return dash.trucks_summary;
  }
  return getActiveOwnEquipos().map((f) => ({
    patente: f.patente,
    tipo_equipo: f.tipo_equipo === 'SEMIRREMOLQUE' ? 'SEMIRREMOLQUE' : 'CAMION',
    dueno: f.dueno || '',
    empresa: f.empresa || ''
  }));
}

function _getEquipoType(pat) {
  const p = String(pat || '').trim().toUpperCase();
  const eq = _getMaintEquiposAll().find((x) => x.patente === p);
  return eq && eq.tipo_equipo === 'SEMIRREMOLQUE' ? 'SEMIRREMOLQUE' : 'CAMION';
}

function _getOwnPatentesList(onlyType = 'ALL') {
  const all = _getMaintEquiposAll();
  const filtered = all.filter((e) => onlyType === 'ALL' || (e.tipo_equipo || 'CAMION') === onlyType);
  const pats = filtered.map((e) => e.patente).filter(Boolean).sort();
  if (pats.length) return pats;
  if (onlyType === 'SEMIRREMOLQUE') return [];
  const fromCat = state.catalog && Array.isArray(state.catalog.flota_propia) && state.catalog.flota_propia.length
    ? state.catalog.flota_propia
    : ['BBPS68', 'DKXP21', 'DKXP22', 'YW8114'];
  return fromCat.slice().sort();
}

function _buildGroupedEquiposOptionsHtml() {
  const camiones = _getOwnPatentesList('CAMION');
  const trailers = _getOwnPatentesList('SEMIRREMOLQUE');
  let html = '';
  if (camiones.length) {
    html += `<optgroup label="🚛 Camiones">` +
      camiones.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('') +
      `</optgroup>`;
  }
  if (trailers.length) {
    html += `<optgroup label="🚚 Semirremolques">` +
      trailers.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('') +
      `</optgroup>`;
  }
  return html;
}

function populateMaintTruckSelects() {
  const allPats = _getOwnPatentesList('ALL');
  const camPats = _getOwnPatentesList('CAMION');
  const optsGrouped = _buildGroupedEquiposOptionsHtml();
  const optsCamOnly = camPats.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
  const optsWithGen = `<option value="GENERAL">Bodega General (todos)</option>` + optsGrouped;

  const logSel = document.getElementById('mantLogCamion');
  if (logSel) {
    const prev = logSel.value;
    logSel.innerHTML = optsGrouped;
    if (prev && allPats.includes(prev)) logSel.value = prev;
  }

  const compDef = document.getElementById('mantCompCamionDefault');
  if (compDef) {
    const prev = compDef.value;
    compDef.innerHTML = optsWithGen;
    if (prev) compDef.value = prev;
  }

  const msaCam = document.getElementById('msaCamion');
  if (msaCam) {
    const prev = msaCam.value;
    msaCam.innerHTML = optsWithGen;
    if (prev) msaCam.value = prev;
  }

  // Base de cambio de aceite: solo camiones
  const mobCam = document.getElementById('mobCamion');
  if (mobCam) {
    const prev = mobCam.value;
    mobCam.innerHTML = optsCamOnly;
    if (prev && camPats.includes(prev)) mobCam.value = prev;
  }

  const mdlCam = document.getElementById('mdlCamion');
  if (mdlCam) {
    const prev = mdlCam.value;
    mdlCam.innerHTML = optsGrouped;
    if (prev && allPats.includes(prev)) mdlCam.value = prev;
  }
}

async function loadMaintDashboard(showBusy = false, monthOverride = null) {
  if (!state.connected) return;
  if (showBusy) showLoader('Actualizando mantenimiento, documentos y alertas...');
  try {
    const reqMonth = monthOverride !== null ? monthOverride : (state.maint.costMonth || '');
    const res = await apiCall('get_maint_dashboard', reqMonth ? { month_filter: reqMonth } : {});
    state.maint.dashboard = res;
    if (!state.maint.costMonth && res.month_filter) {
      state.maint.costMonth = res.month_filter;
    }
    populateMaintTruckSelects();
    _populateMaintDatalist();
    _populateMaintMonthSelects();
    _updateHomeMaintAlertBadge();
    renderMaintTruckSummary();
    renderMaintBitacoraHistory();
    renderMaintComprasHistory();
    renderMaintAlerts();
    renderMaintOilOverview();
    renderMaintCostsSummary();
    renderMaintDocsLegalList();
    renderMaintStockList();
    renderMaintLogStockItems();
    onMantLogCamionChange();
    applyPermissionsUI();
  } catch (err) {
    showToast(err.message || 'Error al cargar mantenimiento.', 'err');
  } finally {
    if (showBusy) hideLoader();
  }
}

function _updateHomeMaintAlertBadge() {
  const pill = document.getElementById('homeMaintAlertPill');
  const dash = state.maint.dashboard;
  if (!pill || !dash) return;
  const alerts = dash.alerts || [];
  const redCount = alerts.filter((a) => a.nivel === 'ROJO').length;
  if (alerts.length > 0) {
    pill.style.display = 'inline-flex';
    pill.className = 'badge ' + (redCount > 0 ? 'badge-rojo' : 'badge-amarillo');
    pill.textContent = `${alerts.length} alerta${alerts.length > 1 ? 's' : ''}`;
  } else {
    pill.style.display = 'none';
  }
}

function _populateMaintDatalist() {
  const dl = document.getElementById('mantInsumosDatalist');
  const dash = state.maint.dashboard;
  if (!dl || !dash) return;
  const seen = new Set();
  const opts = [];
  (dash.stock || []).forEach((s) => {
    const k = String(s.insumo || '').trim();
    if (k && !seen.has(k.toLowerCase())) {
      seen.add(k.toLowerCase());
      opts.push(`<option value="${escapeHtml(k)}"></option>`);
    }
  });
  dl.innerHTML = opts.join('');
}

function _populateMaintMonthSelects() {
  const dash = state.maint.dashboard;
  if (!dash) return;
  const months = dash.available_months || [todayIso().slice(0, 7)];
  const html =
    `<option value="ALL">Todos los meses</option>` +
    months.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(_formatMonthLabel(m))}</option>`).join('');

  ['mantBitMonthFilter', 'mantCompMonthFilter'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value;
    el.innerHTML = html;
    if (prev && Array.from(el.options).some((o) => o.value === prev)) el.value = prev;
    else el.value = 'ALL';
  });

  const costSel = document.getElementById('mantCostMonthFilter');
  if (costSel) {
    costSel.innerHTML = html;
    const targetVal = state.maint.costMonth || dash.month_filter || 'ALL';
    if (Array.from(costSel.options).some((o) => o.value === targetVal)) costSel.value = targetVal;
    else costSel.value = 'ALL';
  }
}

/* ---------- 1. RESUMEN POR PATENTE (CAMIONES ARRIBA, SEMIRREMOLQUES ABAJO) ---------- */

function selectMaintEquipType(eqType) {
  state.maint.equipType = eqType || 'ALL';
  state.maint.selectedTruck = 'ALL';
  document.querySelectorAll('#mantEquipTypeFilter .chip').forEach((b) => {
    b.classList.toggle('active', b.dataset.eq === state.maint.equipType);
  });
  renderMaintTruckSummary();
}

function selectMaintTruckChip(pat) {
  state.maint.selectedTruck = pat;
  if (pat !== 'ALL') {
    const logSel = document.getElementById('mantLogCamion');
    if (logSel && Array.from(logSel.options).some((o) => o.value === pat)) {
      logSel.value = pat;
      onMantLogCamionChange();
    }
  }
  renderMaintTruckSummary();
  renderMaintBitacoraHistory();
}

function _getTruckAlertLevel(pat, onlyTypes = null) {
  const dash = state.maint.dashboard;
  if (!dash) return '';
  const alerts = (dash.alerts || []).filter((a) => {
    if (a.camion !== pat) return false;
    if (onlyTypes && !onlyTypes.includes(a.tipo)) return false;
    return true;
  });
  if (alerts.some((a) => a.nivel === 'ROJO')) return 'ROJO';
  if (alerts.some((a) => a.nivel === 'AMARILLO')) return 'AMARILLO';
  return '';
}

function _renderSingleEquipoSummaryCard(t, dash) {
  const isTrailer = t.tipo_equipo === 'SEMIRREMOLQUE';
  const docShort = {
    PERMISO_CIRCULACION: 'Permiso',
    SOAP: 'SOAP',
    REVISION_TECNICA: 'Rev. Téc',
    GASES: 'Gases'
  };
  const truckDocs = (dash.docs_legales || []).filter((d) => d.camion === t.patente);
  const docsHtml = truckDocs.length
    ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:8px;">` +
      truckDocs.map((d) => {
        const bCls = d.estado === 'ROJO' ? 'badge-rojo' : d.estado === 'AMARILLO' ? 'badge-amarillo' : 'badge-ok';
        const lbl = docShort[d.tipo_documento] || d.tipo_documento;
        const vencCl = d.fecha_vencimiento ? _formatDateCl(d.fecha_vencimiento) : '—';
        return `<span class="badge ${bCls}">${escapeHtml(lbl)}: ${escapeHtml(vencCl)}</span>`;
      }).join('') +
      `</div>`
    : '';

  const gastoTotal = Number(t.gasto_total_periodo ?? (Number(t.gasto_insumos_consumidos_periodo || 0) + Number(t.gasto_taller_periodo || 0) + Number(t.gasto_docs_periodo || 0)));
  const gIns = Number(t.gasto_insumos_consumidos_periodo || 0);
  const gTal = Number(t.gasto_taller_periodo || 0);
  const gDoc = Number(t.gasto_docs_periodo || 0);

  if (isTrailer) {
    const lastWork = t.ultima_mantencion_fecha
      ? `${_formatDateCl(t.ultima_mantencion_fecha)} · ${t.ultima_mantencion_trabajo || 'Mantención'}`
      : 'Sin mantenciones registradas aún';
    return `
      <div class="maint-item-box" style="margin-top:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div style="min-width:0;">
            <b style="font-size:15px;">🚚 ${escapeHtml(t.patente)}</b>
            <div class="small muted">${escapeHtml(t.empresa || '')}${t.dueno ? ' · ' + escapeHtml(t.dueno) : ''}</div>
          </div>
          <span class="badge badge-info">Semirremolque</span>
        </div>

        <div class="maint-kpi-grid" style="margin-top:8px;">
          <div class="maint-kpi-box">
            <div class="cob-kpi-lbl">Última mantención</div>
            <div class="cob-kpi-val" style="font-size:13px;">${t.ultima_mantencion_fecha ? escapeHtml(_formatDateCl(t.ultima_mantencion_fecha)) : '—'}</div>
            <div class="cob-kpi-sub" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.ultima_mantencion_trabajo || 'Sin trabajos aún')}</div>
          </div>
          <div class="maint-kpi-box">
            <div class="cob-kpi-lbl">Gasto período</div>
            <div class="cob-kpi-val">${formatCLP(gastoTotal)}</div>
            <div class="cob-kpi-sub">Ins ${formatCLP(gIns)} · Tall ${formatCLP(gTal)}${gDoc > 0 ? ' · Doc ' + formatCLP(gDoc) : ''}</div>
          </div>
        </div>
        ${docsHtml}
      </div>
    `;
  }

  // Tarjeta de CAMIÓN (estilo original exacto de foto 1)
  const oilCls = t.estado_aceite === 'ROJO' ? 'rojo' : t.estado_aceite === 'AMARILLO' ? 'amarillo' : 'ok';
  const rellCls = t.estado_relleno === 'ROJO' ? 'rojo' : t.estado_relleno === 'AMARILLO' ? 'amarillo' : 'ok';
  const oilSub = t.estado_aceite === 'SIN_BASE'
    ? 'Sin fecha de cambio registrada (toca ⚖️ Base aceite)'
    : t.viajes_restantes <= 0
    ? `¡Cambio vencido! (+${Math.abs(t.viajes_restantes)} viajes)`
    : `${t.viajes_desde_cambio} viajes desde cambio · faltan ${t.viajes_restantes} (~${t.dias_estimados} días)`;

  const oilStocks = (dash.stock || []).filter(
    (s) => s.camion === t.patente && s.categoria === 'ACEITE_MOTOR'
  );
  const oilStockTxt = oilStocks.length
    ? oilStocks.map((s) => `${escapeHtml(s.insumo)}: <b>${s.stock_cant} ${escapeHtml(s.unidad.toLowerCase())}</b>`).join(' · ')
    : 'Sin aceite motor cargado en stock';

  return `
    <div class="maint-item-box" style="margin-top:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <b style="font-size:15px;">🚛 ${escapeHtml(t.patente)}</b>
          <div class="small muted">${escapeHtml(t.empresa || '')}</div>
        </div>
        <span class="badge ${oilCls === 'rojo' ? 'badge-rojo' : oilCls === 'amarillo' ? 'badge-amarillo' : 'badge-ok'}">
          ${t.viajes_desde_cambio} / ${t.meta_viajes} viajes
        </span>
      </div>

      <div class="maint-progress-track">
        <div class="maint-progress-fill ${oilCls}" style="width:${t.pct_aceite}%;"></div>
      </div>
      <div class="small muted" style="display:flex; justify-content:space-between; gap:6px;">
        <span>${escapeHtml(oilSub)}</span>
        <span>${t.ultimo_cambio_fecha ? 'Último: ' + escapeHtml(_formatDateCl(t.ultimo_cambio_fecha)) : 'Sin fecha base'}</span>
      </div>

      <div class="maint-kpi-grid">
        <div class="maint-kpi-box ${rellCls}">
          <div class="cob-kpi-lbl">Relleno desde cambio</div>
          <div class="cob-kpi-val">${t.relleno_mes_actual} L / 20 L</div>
          <div class="cob-kpi-sub">${t.estado_relleno === 'ROJO' ? '⚠️ Supera tope de 20 L' : 'Desde último cambio'}</div>
        </div>
        <div class="maint-kpi-box">
          <div class="cob-kpi-lbl">Gasto período</div>
          <div class="cob-kpi-val">${formatCLP(gastoTotal)}</div>
          <div class="cob-kpi-sub">Insumos ${formatCLP(gIns)} · Taller ${formatCLP(gTal)}${gDoc > 0 ? ' · Docs ' + formatCLP(gDoc) : ''}</div>
        </div>
      </div>

      <div class="small muted" style="margin-top:8px;">
        📦 ${oilStockTxt}
      </div>
      ${docsHtml}
    </div>
  `;
}

function renderMaintTruckSummary() {
  const chipsEl = document.getElementById('mantTruckChips');
  const boxEl = document.getElementById('mantTruckSummaryBox');
  const dash = state.maint.dashboard;
  if (!chipsEl || !boxEl) return;
  if (!dash) {
    boxEl.innerHTML = '<p class="muted">Conecta para ver el resumen de la flota.</p>';
    return;
  }

  const allEquipos = dash.trucks_summary || [];
  const eqType = state.maint.equipType || 'ALL';
  const filteredByType = allEquipos.filter((t) => eqType === 'ALL' || (t.tipo_equipo || 'CAMION') === eqType);
  const sel = state.maint.selectedTruck || 'ALL';

  // Ordenar chips: primero Camiones, luego Semirremolques
  const sortedForChips = filteredByType.slice().sort((a, b) => {
    const aT = a.tipo_equipo === 'SEMIRREMOLQUE' ? 1 : 0;
    const bT = b.tipo_equipo === 'SEMIRREMOLQUE' ? 1 : 0;
    if (aT !== bT) return aT - bT;
    return a.patente.localeCompare(b.patente);
  });

  chipsEl.innerHTML =
    `<button type="button" class="chip ${sel === 'ALL' ? 'active' : ''}" onclick="selectMaintTruckChip('ALL')">Todos (${sortedForChips.length})</button>` +
    sortedForChips
      .map((t) => {
        const lvl = _getTruckAlertLevel(t.patente);
        const alertCls = lvl === 'ROJO' ? 'chip-alert-rojo' : lvl === 'AMARILLO' ? 'chip-alert-amarillo' : '';
        const dot = lvl === 'ROJO' ? '🔴 ' : lvl === 'AMARILLO' ? '🟡 ' : '';
        return `<button type="button" class="chip ${alertCls} ${sel === t.patente ? 'active' : ''}" onclick="selectMaintTruckChip('${escapeHtml(t.patente)}')">${dot}${escapeHtml(t.patente)}</button>`;
      })
      .join('');

  const listToShow = sel === 'ALL' ? sortedForChips : sortedForChips.filter((t) => t.patente === sel);
  if (!listToShow.length) {
    boxEl.innerHTML = '<p class="muted">Sin equipos configurados para esta selección.</p>';
    return;
  }

  const camiones = listToShow.filter((t) => (t.tipo_equipo || 'CAMION') !== 'SEMIRREMOLQUE');
  const trailers = listToShow.filter((t) => t.tipo_equipo === 'SEMIRREMOLQUE');

  let html = '';
  if (camiones.length) {
    if (trailers.length) {
      html += `<div class="small muted" style="font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin:12px 0 4px;">🚛 Camiones (${camiones.length})</div>`;
    }
    html += camiones.map((t) => _renderSingleEquipoSummaryCard(t, dash)).join('');
  }
  if (trailers.length) {
    html += `<div class="small muted" style="font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin:16px 0 4px;">🚚 Semirremolques (${trailers.length})</div>`;
    html += trailers.map((t) => _renderSingleEquipoSummaryCard(t, dash)).join('');
  }
  boxEl.innerHTML = html;
}

/* ---------- 2. FORMULARIO BITÁCORA (TALLER PROPIO/EXTERNO + IA + STOCK + EDICIÓN) ---------- */

function setMaintTallerType(tType) {
  state.maint.tallerType = tType === 'EXTERNO' ? 'EXTERNO' : 'PROPIO';
  const isExt = state.maint.tallerType === 'EXTERNO';
  const btnP = document.getElementById('btnTallerPropio');
  const btnE = document.getElementById('btnTallerExterno');
  if (btnP) btnP.classList.toggle('active', !isExt);
  if (btnE) btnE.classList.toggle('active', isExt);

  const iaBox = document.getElementById('mantTallerIaBox');
  const numDocWrap = document.getElementById('mantLogNumDocWrap');
  if (iaBox) iaBox.style.display = isExt ? 'block' : 'none';
  if (numDocWrap) numDocWrap.style.display = isExt ? 'flex' : 'none';

  const lugarEl = document.getElementById('mantLogLugar');
  if (lugarEl) {
    const cur = (lugarEl.value || '').trim();
    if (isExt && (!cur || cur === 'Patio')) lugarEl.value = 'Taller Externo';
    if (!isExt && (!cur || cur === 'Taller Externo')) lugarEl.value = 'Patio';
  }
}

async function analyzeMaintTallerDoc() {
  const rawText = (document.getElementById('mantTallerRawText')?.value || '').trim();
  if (!state.maint.logFile && !rawText) {
    showToast('Sube una foto/PDF de la boleta o pega el texto del taller primero.', 'err');
    return;
  }
  showLoader('Leyendo documento de taller con Gemini IA...');
  try {
    const res = await apiCall('extract_maint_taller', {
      photo: state.maint.logFile ? {
        name: state.maint.logFile.name,
        base64: state.maint.logFile.base64,
        mimeType: state.maint.logFile.mimeType
      } : null,
      raw_text: rawText
    });
    const d = res.doc || {};
    if (d.fecha) document.getElementById('mantLogFecha').value = d.fecha;
    if (d.camion_sugerido) {
      const selCam = document.getElementById('mantLogCamion');
      if (selCam && Array.from(selCam.options).some((o) => o.value === d.camion_sugerido)) {
        selCam.value = d.camion_sugerido;
        onMantLogCamionChange();
      }
    }
    if (d.tipo_trabajo) {
      const selT = document.getElementById('mantLogTipo');
      if (selT && Array.from(selT.options).some((o) => o.value === d.tipo_trabajo)) {
        selT.value = d.tipo_trabajo;
        onMantLogTipoChange();
      }
    }
    if (d.trabajo_realizado) document.getElementById('mantLogTrabajo').value = d.trabajo_realizado;
    if (d.proveedor_taller) {
      document.getElementById('mantLogProveedor').value = d.proveedor_taller;
      document.getElementById('mantLogLugar').value = d.proveedor_taller;
    }
    if (d.numero_documento) document.getElementById('mantLogNumDoc').value = d.numero_documento;
    if (d.costo_taller > 0) document.getElementById('mantLogCosto').value = String(d.costo_taller);
    if (d.observacion) document.getElementById('mantLogNota').value = d.observacion;
    showToast('✨ IA completó los datos del taller. Revisa y guarda.', 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo leer el documento de taller.', 'err');
  } finally {
    hideLoader();
  }
}

function onMantLogCamionChange() {
  const cam = document.getElementById('mantLogCamion')?.value || '';
  const isTrailer = _getEquipoType(cam) === 'SEMIRREMOLQUE';
  const tipoSel = document.getElementById('mantLogTipo');
  if (tipoSel) {
    const motorOnly = ['CAMBIO_ACEITE_MOTOR', 'CAMBIO_FILTROS', 'RELLENO_ACEITE', 'ACEITE_CAJA_DIF'];
    Array.from(tipoSel.options).forEach((opt) => {
      const hide = isTrailer && motorOnly.includes(opt.value);
      opt.hidden = hide;
      opt.disabled = hide;
    });
    if (isTrailer && motorOnly.includes(tipoSel.value)) {
      tipoSel.value = 'FRENOS';
    }
  }
  onMantLogTipoChange();
  renderMaintLogStockItems();
}

function onMantLogTipoChange() {
  const tipo = document.getElementById('mantLogTipo')?.value || '';
  const wrap = document.getElementById('mantLogRellenoWrap');
  if (wrap) {
    wrap.style.display = tipo === 'RELLENO_ACEITE' ? 'flex' : 'none';
  }
}

function setQuickMaintRefill(liters) {
  const inp = document.getElementById('mantLogLitrosRelleno');
  if (inp) inp.value = String(liters);
}

function _getAvailableStockForLog() {
  const dash = state.maint.dashboard;
  if (!dash) return [];
  const cam = document.getElementById('mantLogCamion')?.value || '';
  return (dash.stock || []).filter(
    (s) => s.camion === cam || s.camion === 'GENERAL'
  );
}

function addMaintLogStockRow() {
  const avail = _getAvailableStockForLog();
  if (!avail.length) {
    showToast('No hay insumos en stock para esta patente aún. Registra compras/stock en el Módulo de Insumos.', 'info');
    return;
  }
  const first = avail[0];
  state.maint.logStockItems.push({
    stock_key: first.key,
    camion_stock: first.camion,
    insumo: first.insumo,
    categoria: first.categoria,
    unidad: first.unidad,
    litros_por_unidad: first.litros_por_unidad || 0,
    costo_unit: first.costo_unit_prom || 0,
    cantidad: 1
  });
  renderMaintLogStockItems();
}

function removeMaintLogStockRow(idx) {
  state.maint.logStockItems.splice(idx, 1);
  renderMaintLogStockItems();
}

function onMantLogStockSelectChange(idx, stockKey) {
  const avail = _getAvailableStockForLog();
  const found = avail.find((s) => s.key === stockKey);
  if (!found || !state.maint.logStockItems[idx]) return;
  state.maint.logStockItems[idx] = {
    stock_key: found.key,
    camion_stock: found.camion,
    insumo: found.insumo,
    categoria: found.categoria,
    unidad: found.unidad,
    litros_por_unidad: found.litros_por_unidad || 0,
    costo_unit: found.costo_unit_prom || 0,
    cantidad: state.maint.logStockItems[idx].cantidad || 1
  };
  renderMaintLogStockItems();
}

function updateMaintLogStockQty(idx, val) {
  if (!state.maint.logStockItems[idx]) return;
  state.maint.logStockItems[idx].cantidad = Number(val) || 0;
  renderMaintLogStockItems();
}

function renderMaintLogStockItems() {
  const container = document.getElementById('mantLogStockItems');
  if (!container) return;
  const items = state.maint.logStockItems || [];
  if (!items.length) {
    container.innerHTML = '<p class="small muted" style="margin:0;">Opcional: toca <b>+ Del stock</b> para descontar bidones o filtros del inventario de esta patente.</p>';
    return;
  }
  const avail = _getAvailableStockForLog();
  let sumEst = 0;
  const rowsHtml = items
    .map((it, idx) => {
      const unitCost = Number(it.costo_unit) || 0;
      const subEst = Math.round((Number(it.cantidad) || 0) * unitCost);
      sumEst += subEst;
      const opts = avail
        .map((s) => {
          const pTxt = s.costo_unit_prom > 0 ? ` · ${formatCLP(s.costo_unit_prom)}/u` : '';
          const lbl = `${s.insumo} (${s.camion}) — disp: ${s.stock_cant} ${s.unidad.toLowerCase()}${pTxt}`;
          return `<option value="${escapeHtml(s.key)}" ${s.key === it.stock_key ? 'selected' : ''}>${escapeHtml(lbl)}</option>`;
        })
        .join('');
      return `
        <div class="maint-item-box">
          <div class="form-grid">
            <div class="field full">
              <label>Insumo en bodega</label>
              <select onchange="onMantLogStockSelectChange(${idx}, this.value)">${opts}</select>
            </div>
            <div class="field">
              <label>Cantidad (${escapeHtml((it.unidad || 'UNIDAD').toLowerCase())})${subEst > 0 ? ' · ' + formatCLP(subEst) : ''}</label>
              <input type="number" step="0.25" inputmode="decimal" value="${escapeHtml(it.cantidad)}" onchange="updateMaintLogStockQty(${idx}, this.value)" />
            </div>
            <div class="field" style="justify-content:flex-end;">
              <button type="button" class="btn btn-sm btn-danger" onclick="removeMaintLogStockRow(${idx})">🗑️ Quitar</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML =
    rowsHtml +
    (sumEst > 0 ? `<div class="small" style="margin-top:6px; text-align:right;"><b>Costo estimado insumos: ${formatCLP(sumEst)}</b></div>` : '');
}

async function handleMaintFileSelected(fileList, inputEl, target) {
  const file = fileList && fileList[0];
  if (!file) return;
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  try {
    showLoader(isPdf ? 'Cargando PDF...' : 'Preparando imagen...');
    let fileObj = null;
    if (isPdf) {
      const base64 = await readFileAsBase64(file);
      const sizeKb = Math.round((base64.length * 3) / 4 / 1024);
      fileObj = {
        name: file.name || 'documento.pdf',
        base64,
        dataUrl: '',
        mimeType: 'application/pdf',
        sizeKb
      };
    } else {
      const comp = await compressImage(file, 1800, 0.84);
      fileObj = {
        name: file.name || 'foto.jpg',
        base64: comp.base64,
        dataUrl: comp.dataUrl,
        mimeType: 'image/jpeg',
        sizeKb: comp.sizeKb
      };
    }

    if (target === 'doc') {
      state.maint.docFile = fileObj;
      _renderMaintFilePreview('mantDocPreview', fileObj, 'clearMaintDocInput()');
    } else {
      state.maint.logFile = fileObj;
      _renderMaintFilePreview('mantLogFilePreview', fileObj, 'clearMaintLogFile()');
    }
  } catch (err) {
    showToast(err.message || 'No se pudo cargar el archivo.', 'err');
  } finally {
    hideLoader();
    if (inputEl) inputEl.value = '';
  }
}

function _renderMaintFilePreview(elId, fileObj, clearFnCall) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (!fileObj) {
    el.innerHTML = '';
    return;
  }
  const isPdf = fileObj.mimeType === 'application/pdf';
  el.innerHTML = `
    <div class="maint-item-box" style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px; min-width:0;">
        ${isPdf
          ? '<span style="font-size:24px;">📄</span>'
          : `<img src="${fileObj.dataUrl}" style="width:46px; height:46px; object-fit:cover; border-radius:8px; cursor:pointer;" onclick="openLightbox('${fileObj.dataUrl}', '${escapeHtml(fileObj.name)}')" />`
        }
        <div style="min-width:0;">
          <div style="font-weight:600; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(fileObj.name)}</div>
          <div class="small muted">${fileObj.sizeKb || 0} KB · ${isPdf ? 'PDF' : 'Imagen'}</div>
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-outline" onclick="${clearFnCall}">✕</button>
    </div>
  `;
}

function clearMaintLogFile() {
  state.maint.logFile = null;
  _renderMaintFilePreview('mantLogFilePreview', null, '');
}

function editMaintLogRow(logId) {
  const dash = state.maint.dashboard;
  if (!dash) return;
  const item = (dash.bitacora || []).find((b) => b.id === logId);
  if (!item) return;

  state.maint.editingLogId = item.id;
  const titleEl = document.getElementById('mantLogFormTitle');
  const cancelBtn = document.getElementById('mantLogCancelEditBtn');
  const submitBtn = document.getElementById('mantLogSubmitBtn');
  if (titleEl) titleEl.textContent = `✏️ Editando Mantención (${item.camion})`;
  if (cancelBtn) cancelBtn.style.display = 'inline-flex';
  if (submitBtn) submitBtn.textContent = '💾 Guardar Cambios (actualiza stock)';

  document.getElementById('mantLogEditId').value = item.id;
  document.getElementById('mantLogFecha').value = item.fecha || todayIso();
  const selCam = document.getElementById('mantLogCamion');
  if (selCam) selCam.value = item.camion;
  onMantLogCamionChange();

  setMaintTallerType(item.tipo_taller === 'EXTERNO' ? 'EXTERNO' : 'PROPIO');
  const selTipo = document.getElementById('mantLogTipo');
  if (selTipo) selTipo.value = item.tipo || 'OTRO';
  onMantLogTipoChange();

  document.getElementById('mantLogTrabajo').value = item.trabajo_realizado || '';
  document.getElementById('mantLogLugar').value = item.lugar_taller || '';
  document.getElementById('mantLogLitrosRelleno').value = item.litros_relleno ? String(item.litros_relleno) : '';
  document.getElementById('mantLogCosto').value = item.costo_taller ? String(item.costo_taller) : '';
  document.getElementById('mantLogProveedor').value = item.proveedor_taller || '';
  const numDocEl = document.getElementById('mantLogNumDoc');
  if (numDocEl) numDocEl.value = item.numero_documento || '';
  document.getElementById('mantLogNota').value = item.nota || '';

  // Reconstruir insumos usados para que puedan ajustarse con reversa automática
  const avail = _getAvailableStockForLog();
  state.maint.logStockItems = (Array.isArray(item.insumos_usados) ? item.insumos_usados : []).map((u) => {
    const match = avail.find(
      (s) => s.camion === u.camion_stock && s.insumo.toLowerCase() === String(u.insumo || '').toLowerCase()
    );
    return {
      stock_key: match ? match.key : `${u.camion_stock}|${String(u.insumo || '').toUpperCase()}`,
      camion_stock: u.camion_stock || item.camion,
      insumo: u.insumo,
      categoria: u.categoria || 'OTRO',
      unidad: u.unidad || 'UNIDAD',
      litros_por_unidad: u.litros_por_unidad || 0,
      costo_unit: u.costo_unit || (match ? match.costo_unit_prom : 0) || 0,
      cantidad: u.cantidad || 1
    };
  });
  renderMaintLogStockItems();

  const card = document.getElementById('mantLogFormCard');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEditMaintLog() {
  state.maint.editingLogId = '';
  const editEl = document.getElementById('mantLogEditId');
  if (editEl) editEl.value = '';
  const titleEl = document.getElementById('mantLogFormTitle');
  const cancelBtn = document.getElementById('mantLogCancelEditBtn');
  const submitBtn = document.getElementById('mantLogSubmitBtn');
  if (titleEl) titleEl.textContent = 'Registrar Trabajo / Mantención';
  if (cancelBtn) cancelBtn.style.display = 'none';
  if (submitBtn) submitBtn.textContent = '💾 Guardar en Bitácora';

  document.getElementById('mantLogTrabajo').value = '';
  document.getElementById('mantLogLitrosRelleno').value = '';
  document.getElementById('mantLogCosto').value = '';
  document.getElementById('mantLogProveedor').value = '';
  const numDocEl = document.getElementById('mantLogNumDoc');
  if (numDocEl) numDocEl.value = '';
  const rawEl = document.getElementById('mantTallerRawText');
  if (rawEl) rawEl.value = '';
  document.getElementById('mantLogNota').value = '';
  state.maint.logStockItems = [];
  clearMaintLogFile();
  setMaintTallerType('PROPIO');
  renderMaintLogStockItems();
}

async function submitMaintLog() {
  const editId = (state.maint.editingLogId || document.getElementById('mantLogEditId')?.value || '').trim();
  const fecha = document.getElementById('mantLogFecha')?.value || todayIso();
  const camion = document.getElementById('mantLogCamion')?.value || '';
  const tipo = document.getElementById('mantLogTipo')?.value || 'OTRO';
  const tipoTaller = state.maint.tallerType || 'PROPIO';
  const trabajo = (document.getElementById('mantLogTrabajo')?.value || '').trim();
  const lugar = (document.getElementById('mantLogLugar')?.value || '').trim();
  const litrosRelleno = Number(document.getElementById('mantLogLitrosRelleno')?.value) || 0;
  const costo = Number(document.getElementById('mantLogCosto')?.value) || 0;
  const proveedor = (document.getElementById('mantLogProveedor')?.value || '').trim();
  const numeroDoc = (document.getElementById('mantLogNumDoc')?.value || '').trim();
  const nota = (document.getElementById('mantLogNota')?.value || '').trim();

  if (!camion) {
    showToast('Selecciona una patente.', 'err');
    return;
  }
  if (!trabajo) {
    showToast('Describe el trabajo realizado.', 'err');
    return;
  }

  showLoader(editId ? 'Actualizando mantención y ajustando stock...' : 'Guardando registro en Bitácora...');
  try {
    const action = editId ? 'update_maint_log' : 'save_maint_log';
    const payload = {
      fecha,
      camion,
      tipo,
      tipo_taller: tipoTaller,
      trabajo_realizado: trabajo,
      lugar_taller: lugar,
      litros_relleno: litrosRelleno,
      costo_taller: costo,
      proveedor_taller: proveedor,
      numero_documento: numeroDoc,
      nota,
      insumos_usados: state.maint.logStockItems || [],
      photo: state.maint.logFile ? {
        name: state.maint.logFile.name,
        base64: state.maint.logFile.base64,
        mimeType: state.maint.logFile.mimeType
      } : null
    };
    if (editId) payload.log_id = editId;

    const res = await apiCall(action, payload);
    cancelEditMaintLog();

    const msgAction = editId ? 'actualizada' : 'guardada';
    showToast(`✅ Mantención ${msgAction} para ${camion}${res.insumos_descontados ? ` (${res.insumos_descontados} insumo/s descontados)` : ''}.`, 'ok');
    await loadMaintDashboard(false);
    if (state.insumos.dashboard) loadInsumosDashboard(false);
  } catch (err) {
    showToast(err.message || 'Error al guardar mantención.', 'err');
  } finally {
    hideLoader();
  }
}

async function deleteMaintLogRow(logId) {
  if (!confirm('¿Eliminar este registro de bitácora? (Si descontó stock, se devolverá automáticamente al inventario).')) return;
  showLoader('Eliminando registro...');
  try {
    await apiCall('delete_maint_log', { log_id: logId });
    showToast('🗑️ Registro eliminado y stock revertido.', 'ok');
    await loadMaintDashboard(false);
    if (state.insumos.dashboard) loadInsumosDashboard(false);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function toggleMaintBitCard(id) {
  if (state.maint.bitExpanded.has(id)) state.maint.bitExpanded.delete(id);
  else state.maint.bitExpanded.add(id);
  renderMaintBitacoraHistory();
}

function renderMaintBitacoraHistory() {
  const chipsEl = document.getElementById('mantBitTruckChips');
  const container = document.getElementById('mantBitacoraHistory');
  const dash = state.maint.dashboard;
  if (!container) return;

  const truckFilter = state.maint.selectedTruck || 'ALL';
  if (chipsEl && dash) {
    const eqs = (dash.trucks_summary || []).slice().sort((a, b) => {
      const aT = a.tipo_equipo === 'SEMIRREMOLQUE' ? 1 : 0;
      const bT = b.tipo_equipo === 'SEMIRREMOLQUE' ? 1 : 0;
      if (aT !== bT) return aT - bT;
      return a.patente.localeCompare(b.patente);
    });
    chipsEl.innerHTML =
      `<button type="button" class="chip ${truckFilter === 'ALL' ? 'active' : ''}" onclick="selectMaintTruckChip('ALL')">Todos</button>` +
      eqs.map((t) => `<button type="button" class="chip ${truckFilter === t.patente ? 'active' : ''}" onclick="selectMaintTruckChip('${escapeHtml(t.patente)}')">${t.tipo_equipo === 'SEMIRREMOLQUE' ? '🚚 ' : '🚛 '}${escapeHtml(t.patente)}</button>`).join('');
  }

  if (!dash) {
    container.innerHTML = '<p class="muted">Sin datos cargados.</p>';
    return;
  }

  const monthFilter = document.getElementById('mantBitMonthFilter')?.value || 'ALL';
  const tallerFilter = document.getElementById('mantBitTallerFilter')?.value || 'ALL';
  const tipoFilter = document.getElementById('mantBitTipoFilter')?.value || 'ALL';
  const q = (document.getElementById('mantBitSearch')?.value || '').trim().toLowerCase();

  let list = (dash.bitacora || []).filter((b) => {
    if (truckFilter !== 'ALL' && b.camion !== truckFilter) return false;
    if (monthFilter !== 'ALL' && String(b.fecha || '').slice(0, 7) !== monthFilter) return false;
    if (tallerFilter !== 'ALL' && (b.tipo_taller || 'PROPIO') !== tallerFilter) return false;
    if (tipoFilter !== 'ALL' && b.tipo !== tipoFilter) return false;
    if (q) {
      const insTxt = (Array.isArray(b.insumos_usados) ? b.insumos_usados.map((u) => u.insumo).join(' ') : '');
      const hay = `${b.camion} ${b.trabajo_realizado} ${b.lugar_taller} ${b.proveedor_taller} ${b.numero_documento || ''} ${b.nota} ${insTxt}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!list.length) {
    container.innerHTML = '<p class="muted">No hay mantenciones registradas con estos filtros.</p>';
    return;
  }

  const shown = list.slice(0, state.maint.bitLimit);
  const canEdit = hasPerm('mant_editar');

  container.innerHTML =
    shown
      .map((b) => {
        const isOpen = state.maint.bitExpanded.has(b.id);
        const tipoLbl = MANT_TIPO_LABELS[b.tipo] || b.tipo;
        const insList = Array.isArray(b.insumos_usados) ? b.insumos_usados : [];
        const isExt = b.tipo_taller === 'EXTERNO';
        const costoTot = Number(b.costo_total || ((b.costo_taller || 0) + (b.costo_insumos || 0)));

        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleMaintBitCard('${escapeHtml(b.id)}')">
              <div class="fuel-hist-top">
                <div style="min-width:0;">
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(b.camion)}</b> · <span class="small">${escapeHtml(_formatDateCl(b.fecha))}</span>
                  <div style="font-size:13px; margin-top:2px;">${escapeHtml(b.trabajo_realizado)}</div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  <span class="badge badge-info">${escapeHtml(tipoLbl)}</span>
                  <div style="margin-top:3px;">
                    <span class="badge ${isExt ? 'badge-amarillo' : 'badge-ok'}">${isExt ? '🏭 Externo' : '🏠 Propio'}</span>
                  </div>
                  ${b.litros_relleno > 0 ? `<div class="small" style="color:var(--yellow); margin-top:3px;">+${b.litros_relleno} L</div>` : ''}
                  ${costoTot > 0 ? `<div class="small" style="margin-top:2px;"><b>${formatCLP(costoTot)}</b></div>` : ''}
                </div>
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              <div class="small muted"><b>Lugar / Taller:</b> ${escapeHtml(b.lugar_taller || 'Patio')}${b.proveedor_taller ? ' · ' + escapeHtml(b.proveedor_taller) : ''}${b.numero_documento ? ' · Doc #' + escapeHtml(b.numero_documento) : ''}</div>
              ${(b.costo_insumos > 0 || b.costo_taller > 0) ? `
                <div class="small muted" style="margin-top:3px;">
                  <b>Costo:</b> Insumos ${formatCLP(b.costo_insumos || 0)} + Taller ${formatCLP(b.costo_taller || 0)} = <b>${formatCLP(costoTot)}</b>
                </div>
              ` : ''}
              ${b.nota ? `<div class="small muted" style="margin-top:3px;"><b>Nota:</b> ${escapeHtml(b.nota)}</div>` : ''}
              ${insList.length ? `
                <div class="small" style="margin-top:6px;">
                  <b>Insumos descontados:</b>
                  ${insList.map((u) => `<div>• ${escapeHtml(u.insumo)}: ${u.cantidad} ${escapeHtml((u.unidad || '').toLowerCase())} (${escapeHtml(u.camion_stock)})${u.costo_subtotal > 0 ? ' — ' + formatCLP(u.costo_subtotal) : ''}</div>`).join('')}
                </div>
              ` : ''}
              <div class="small muted" style="margin-top:6px;">Registrado por: ${escapeHtml(b.creado_por || '—')}</div>
              <div class="fuel-hist-actions" style="margin-top:8px;">
                ${b.respaldo_url ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(b.respaldo_url)}" target="_blank" rel="noopener">📎 Respaldo Drive</a>` : ''}
                ${canEdit ? `<button type="button" class="btn btn-sm btn-outline" onclick="editMaintLogRow('${escapeHtml(b.id)}')">✏️ Editar</button>` : ''}
                ${canEdit ? `<button type="button" class="btn btn-sm btn-danger" onclick="deleteMaintLogRow('${escapeHtml(b.id)}')">🗑️ Eliminar</button>` : ''}
              </div>
            </div>
          </div>
        `;
      })
      .join('') +
    (list.length > shown.length
      ? `<button type="button" class="btn btn-sm btn-outline btn-block" style="margin-top:8px;" onclick="state.maint.bitLimit += 10; renderMaintBitacoraHistory();">Mostrar más (${list.length - shown.length} restantes)</button>`
      : '');
}

/* ---------- MÓDULO 4: INSUMOS Y BODEGA (DASHBOARD, COMPRAS IA, STOCK Y KARDEX) ---------- */

function _getInsumosDash() {
  return state.insumos.dashboard || state.maint.dashboard;
}

async function loadInsumosDashboard(showBusy = false) {
  if (!state.connected) return;
  if (showBusy) showLoader('Actualizando insumos, stock y kardex...');
  try {
    const res = await apiCall('get_insumos_dashboard', {});
    state.insumos.dashboard = res;
    populateMaintTruckSelects();
    _populateInsumosDatalistAndMonths();
    _updateHomeInsumosAlertBadge();
    renderMaintComprasHistory();
    renderInsumosStockKpis();
    renderInsumosStockAlerts();
    renderMaintStockList();
    renderInsumosMovimientos();
    applyPermissionsUI();
  } catch (err) {
    showToast(err.message || 'Error al cargar insumos y bodega.', 'err');
  } finally {
    if (showBusy) hideLoader();
  }
}

function _updateHomeInsumosAlertBadge() {
  const pill = document.getElementById('homeInsumosAlertPill');
  const dash = state.insumos.dashboard;
  if (!pill || !dash) return;
  const alerts = dash.alerts || [];
  const redCount = alerts.filter((a) => a.nivel === 'ROJO').length;
  if (alerts.length > 0) {
    pill.style.display = 'inline-flex';
    pill.className = 'badge ' + (redCount > 0 ? 'badge-rojo' : 'badge-amarillo');
    pill.textContent = `${alerts.length} stock`;
  } else {
    pill.style.display = 'none';
  }
}

function _populateInsumosDatalistAndMonths() {
  const dash = _getInsumosDash();
  if (!dash) return;
  const dl = document.getElementById('mantInsumosDatalist');
  if (dl) {
    const seen = new Set();
    const opts = [];
    (dash.stock || []).forEach((s) => {
      const k = String(s.insumo || '').trim();
      if (k && !seen.has(k.toLowerCase())) {
        seen.add(k.toLowerCase());
        opts.push(`<option value="${escapeHtml(k)}"></option>`);
      }
    });
    if (opts.length) dl.innerHTML = opts.join('');
  }

  const months = dash.available_months || [todayIso().slice(0, 7)];
  const html =
    `<option value="ALL">Todos los meses</option>` +
    months.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(_formatMonthLabel(m))}</option>`).join('');

  ['mantCompMonthFilter', 'insMovMonthFilter'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value;
    el.innerHTML = html;
    if (prev && Array.from(el.options).some((o) => o.value === prev)) el.value = prev;
    else el.value = 'ALL';
  });
}

function clearMaintDocInput() {
  state.maint.docFile = null;
  _renderMaintFilePreview('mantDocPreview', null, '');
  const txt = document.getElementById('mantDocRawText');
  if (txt) txt.value = '';
}

function cancelEditMaintPurchase() {
  state.insumos.editingGrupoId = '';
  const banner = document.getElementById('insEditPurchaseBanner');
  if (banner) banner.style.display = 'none';
  const btn = document.getElementById('btnSubmitMaintPurchase');
  if (btn) btn.textContent = '💾 Guardar Compra';
  document.getElementById('mantCompFecha').value = todayIso();
  document.getElementById('mantCompNumDoc').value = '';
  document.getElementById('mantCompProveedor').value = '';
  document.getElementById('mantCompNota').value = '';
  clearMaintDocInput();
  resetMaintPurchaseForm();
}

function editMaintPurchaseGroup(grpId) {
  const dash = _getInsumosDash();
  if (!dash) return;
  const rows = (dash.compras || []).filter((c) => c.grupo_id === grpId);
  if (!rows.length) return;
  const first = rows[0];

  state.insumos.editingGrupoId = grpId;
  const banner = document.getElementById('insEditPurchaseBanner');
  if (banner) banner.style.display = 'block';
  const btn = document.getElementById('btnSubmitMaintPurchase');
  if (btn) btn.textContent = '💾 Actualizar Compra';

  document.getElementById('mantCompFecha').value = first.fecha || todayIso();
  const selTd = document.getElementById('mantCompTipoDoc');
  if (selTd && first.tipo_doc) selTd.value = first.tipo_doc;
  document.getElementById('mantCompNumDoc').value = first.numero_documento || '';
  document.getElementById('mantCompProveedor').value = first.proveedor || '';
  const selEst = document.getElementById('mantCompEstadoPago');
  if (selEst && first.estado_pago) selEst.value = first.estado_pago;
  document.getElementById('mantCompNota').value = first.nota || '';

  state.maint.purchaseItems = rows.map((r) => ({
    insumo: r.insumo,
    categoria: _normInsumoCatClient(r.categoria),
    camion: r.camion || 'GENERAL',
    cantidad: Number(r.cantidad) || 1,
    unidad: r.unidad || 'UNIDAD',
    litros_por_unidad: Number(r.litros_por_unidad) || 0,
    precio_unit: Number(r.precio_unit) || 0,
    subtotal: Number(r.subtotal) || 0,
    destino: r.destino || (r.ingresa_stock === false ? 'NO_STOCK' : 'BODEGA'),
    ingresa_stock: (r.destino || (r.ingresa_stock === false ? 'NO_STOCK' : 'BODEGA')) === 'BODEGA'
  }));
  renderMaintPurchaseItems();
  const card = document.getElementById('mantPurchaseFormCard');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetMaintPurchaseForm() {
  state.maint.purchaseItems = [
    {
      insumo: '',
      categoria: 'ACEITE',
      camion: 'GENERAL',
      cantidad: 1,
      unidad: 'BALDE',
      litros_por_unidad: 20,
      precio_unit: 0,
      subtotal: 0,
      destino: 'BODEGA',
      ingresa_stock: true
    }
  ];
  renderMaintPurchaseItems();
}

function addMaintPurchaseRow(item = null) {
  const defCam = document.getElementById('mantCompCamionDefault')?.value || 'GENERAL';
  state.maint.purchaseItems.push(
    item || {
      insumo: '',
      categoria: 'ACEITE',
      camion: defCam,
      cantidad: 1,
      unidad: 'BALDE',
      litros_por_unidad: 20,
      precio_unit: 0,
      subtotal: 0,
      destino: 'BODEGA',
      ingresa_stock: true
    }
  );
  renderMaintPurchaseItems();
}

function removeMaintPurchaseRow(idx) {
  state.maint.purchaseItems.splice(idx, 1);
  renderMaintPurchaseItems();
}

function applyDefaultCamionToPurchaseItems() {
  const defCam = document.getElementById('mantCompCamionDefault')?.value || 'GENERAL';
  (state.maint.purchaseItems || []).forEach((it) => {
    it.camion = defCam;
  });
  renderMaintPurchaseItems();
}

function updateMaintPurchaseItemField(idx, field, val) {
  const it = state.maint.purchaseItems[idx];
  if (!it) return;
  if (field === 'cantidad' || field === 'litros_por_unidad' || field === 'precio_unit' || field === 'subtotal') {
    it[field] = Number(val) || 0;
    if (field === 'cantidad' || field === 'precio_unit') {
      it.subtotal = Math.round((Number(it.cantidad) || 0) * (Number(it.precio_unit) || 0));
    }
  } else if (field === 'destino') {
    it.destino = String(val || 'BODEGA').toUpperCase();
    it.ingresa_stock = it.destino === 'BODEGA';
    renderMaintPurchaseItems();
    return;
  } else if (field === 'unidad') {
    it.unidad = String(val || 'UNIDAD');
    if (it.unidad === 'BALDE') it.litros_por_unidad = 20;
    else if (it.unidad === 'BIDON') it.litros_por_unidad = 4;
    else if (it.unidad === 'TAMBOR') it.litros_por_unidad = 200;
    else if (it.unidad === 'LITRO') it.litros_por_unidad = 1;
    else it.litros_por_unidad = 0;
    renderMaintPurchaseItems();
    return;
  } else {
    it[field] = val;
  }
  recalcMaintPurchaseTotals();
}

function recalcMaintPurchaseTotals() {
  const items = state.maint.purchaseItems || [];
  let sum = 0;
  items.forEach((it, idx) => {
    sum += Math.round(Number(it.subtotal) || 0);
    const subEl = document.getElementById('mpSub_' + idx);
    if (subEl && document.activeElement !== subEl) {
      subEl.value = it.subtotal || 0;
    }
  });
  const cntEl = document.getElementById('mantCompSumItems');
  const totEl = document.getElementById('mantCompSumTotal');
  if (cntEl) cntEl.textContent = String(items.length);
  if (totEl) totEl.textContent = formatCLP(sum);
}

function renderMaintPurchaseItems() {
  const container = document.getElementById('mantPurchaseItems');
  if (!container) return;
  const items = state.maint.purchaseItems || [];
  const pats = _getOwnPatentesList();

  if (!items.length) {
    container.innerHTML = '<p class="small muted">Presiona <b>+ Agregar ítem</b> o lee un documento con IA.</p>';
    recalcMaintPurchaseTotals();
    return;
  }

  const uniLabels = {
    BALDE: 'Balde (19–20L)',
    BIDON: 'Bidón (4–5L)',
    UNIDAD: 'Unidad',
    CAJA: 'Caja',
    JUEGO: 'Juego',
    TAMBOR: 'Tambor',
    LITRO: 'Litro'
  };

  container.innerHTML = items
    .map((it, idx) => {
      const normCat = _normInsumoCatClient(it.categoria);
      it.categoria = normCat;
      const dest = it.destino || (it.ingresa_stock === false ? 'NO_STOCK' : 'BODEGA');
      it.destino = dest;

      const camOpts =
        `<option value="GENERAL" ${it.camion === 'GENERAL' ? 'selected' : ''}>Bodega General</option>` +
        pats.map((p) => `<option value="${escapeHtml(p)}" ${it.camion === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('');

      const catOpts = Object.keys(MANT_CAT_LABELS)
        .map((k) => `<option value="${k}" ${normCat === k ? 'selected' : ''}>${escapeHtml(MANT_CAT_LABELS[k])}</option>`)
        .join('');

      const uniOpts = Object.keys(uniLabels)
        .map((u) => `<option value="${u}" ${it.unidad === u ? 'selected' : ''}>${escapeHtml(uniLabels[u])}</option>`)
        .join('');

      return `
        <div class="maint-item-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <b class="small">Ítem #${idx + 1}</b>
            <button type="button" class="btn btn-sm btn-danger" onclick="removeMaintPurchaseRow(${idx})">✕</button>
          </div>
          <div class="form-grid">
            <div class="field full">
              <label>Insumo / Repuesto *</label>
              <input type="text" list="mantInsumosDatalist" value="${escapeHtml(it.insumo || '')}" placeholder="Ej. Aceite Motor 20W50, Filtro FL14000, Codo escape..." onchange="updateMaintPurchaseItemField(${idx}, 'insumo', this.value)" />
            </div>
            <div class="field">
              <label>Destino *</label>
              <select onchange="updateMaintPurchaseItemField(${idx}, 'destino', this.value)">
                <option value="BODEGA" ${dest === 'BODEGA' ? 'selected' : ''}>📦 Ingresar a Bodega</option>
                <option value="DIRECTO" ${dest === 'DIRECTO' ? 'selected' : ''}>⚡ Consumo directo a equipo</option>
                <option value="NO_STOCK" ${dest === 'NO_STOCK' ? 'selected' : ''}>📝 Solo compra (sin stock)</option>
              </select>
            </div>
            <div class="field">
              <label>${dest === 'DIRECTO' ? 'Equipo (obligatorio) *' : 'Patente / Bodega'}</label>
              <select onchange="updateMaintPurchaseItemField(${idx}, 'camion', this.value)">${camOpts}</select>
            </div>
            <div class="field">
              <label>Categoría</label>
              <select onchange="updateMaintPurchaseItemField(${idx}, 'categoria', this.value)">${catOpts}</select>
            </div>
            <div class="field">
              <label>Unidad</label>
              <select onchange="updateMaintPurchaseItemField(${idx}, 'unidad', this.value)">${uniOpts}</select>
            </div>
            <div class="field">
              <label>Cantidad</label>
              <input type="number" step="0.5" inputmode="decimal" value="${escapeHtml(it.cantidad)}" oninput="updateMaintPurchaseItemField(${idx}, 'cantidad', this.value)" />
            </div>
            <div class="field">
              <label>Costo Unit. ($)</label>
              <input type="number" inputmode="numeric" value="${escapeHtml(it.precio_unit || 0)}" oninput="updateMaintPurchaseItemField(${idx}, 'precio_unit', this.value)" />
            </div>
            <div class="field full">
              <label>Subtotal ($)</label>
              <input id="mpSub_${idx}" type="number" inputmode="numeric" value="${escapeHtml(it.subtotal || 0)}" oninput="updateMaintPurchaseItemField(${idx}, 'subtotal', this.value)" />
            </div>
          </div>
          ${dest === 'DIRECTO' ? `<div class="small muted" style="margin-top:6px;">⚡ Se registrará automáticamente como gasto directo en la bitácora de <b>${escapeHtml(it.camion === 'GENERAL' ? '(elige patente)' : it.camion)}</b> sin quedar en estante.</div>` : ''}
        </div>
      `;
    })
    .join('');

  recalcMaintPurchaseTotals();
}

async function analyzeMaintDoc() {
  const rawText = (document.getElementById('mantDocRawText')?.value || '').trim();
  if (!state.maint.docFile && !rawText) {
    showToast('Sube una foto/PDF o pega el texto del cobro antes de leer con IA.', 'err');
    return;
  }

  showLoader('Leyendo documento de insumos con Gemini IA...');
  try {
    const res = await apiCall('extract_insumos_doc', {
      photo: state.maint.docFile ? {
        name: state.maint.docFile.name,
        base64: state.maint.docFile.base64,
        mimeType: state.maint.docFile.mimeType
      } : null,
      raw_text: rawText
    });

    const doc = res.doc || {};
    if (doc.fecha) document.getElementById('mantCompFecha').value = doc.fecha;
    const td = String(doc.tipo_documento || 'FACTURA').toUpperCase();
    const selTd = document.getElementById('mantCompTipoDoc');
    if (selTd && Array.from(selTd.options).some((o) => o.value === td)) selTd.value = td;
    if (doc.numero_documento) document.getElementById('mantCompNumDoc').value = doc.numero_documento;
    if (doc.proveedor) document.getElementById('mantCompProveedor').value = doc.proveedor;
    if (doc.camion_sugerido) {
      const selCam = document.getElementById('mantCompCamionDefault');
      if (selCam && Array.from(selCam.options).some((o) => o.value === doc.camion_sugerido)) {
        selCam.value = doc.camion_sugerido;
      }
    }
    if (doc.observacion) document.getElementById('mantCompNota').value = doc.observacion;

    if (Array.isArray(doc.items) && doc.items.length) {
      state.maint.purchaseItems = doc.items;
      renderMaintPurchaseItems();
    }
    showToast(`✨ IA leyó ${(doc.items || []).length} ítem(s). Revisa y guarda.`, 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo analizar el documento.', 'err');
  } finally {
    hideLoader();
  }
}

async function submitMaintPurchase() {
  const validItems = (state.maint.purchaseItems || []).filter((it) => String(it.insumo || '').trim() && Number(it.cantidad) > 0);
  if (!validItems.length) {
    showToast('Agrega al menos un insumo con nombre y cantidad mayor a 0.', 'err');
    return;
  }
  for (const it of validItems) {
    if (it.destino === 'DIRECTO' && (!it.camion || it.camion === 'GENERAL')) {
      showToast(`Para consumo directo en "${it.insumo}", elige una patente específica.`, 'err');
      return;
    }
  }

  const isEdit = Boolean(state.insumos.editingGrupoId);
  showLoader(isEdit ? 'Actualizando compra y stock...' : 'Guardando compra y actualizando bodega...');
  try {
    const action = isEdit ? 'update_insumos_purchase' : 'save_insumos_purchase';
    const payload = {
      grupo_id: state.insumos.editingGrupoId || undefined,
      fecha: document.getElementById('mantCompFecha')?.value || todayIso(),
      tipo_documento: document.getElementById('mantCompTipoDoc')?.value || 'FACTURA',
      numero_documento: (document.getElementById('mantCompNumDoc')?.value || '').trim(),
      proveedor: (document.getElementById('mantCompProveedor')?.value || '').trim(),
      camion: document.getElementById('mantCompCamionDefault')?.value || 'GENERAL',
      estado_pago: document.getElementById('mantCompEstadoPago')?.value || 'PAGADO',
      nota: (document.getElementById('mantCompNota')?.value || '').trim(),
      items: validItems,
      photo: state.maint.docFile ? {
        name: state.maint.docFile.name,
        base64: state.maint.docFile.base64,
        mimeType: state.maint.docFile.mimeType
      } : null
    };
    const res = await apiCall(action, payload);

    cancelEditMaintPurchase();
    const dirMsg = res.consumos_directos > 0 ? `, ${res.consumos_directos} directo(s) a Mantenimiento` : '';
    showToast(`✅ Compra ${isEdit ? 'actualizada' : 'guardada'} (${res.items_guardados} ítem/s${dirMsg}).`, 'ok');
    await loadInsumosDashboard(false);
    if (state.maint.dashboard) loadMaintDashboard(false);
  } catch (err) {
    showToast(err.message || 'Error al guardar compra.', 'err');
  } finally {
    hideLoader();
  }
}

function selectMaintCompTruckChip(pat) {
  state.maint.compTruck = pat;
  state.maint.compLimit = 10;
  renderMaintComprasHistory();
}

function toggleMaintCompCard(grpId) {
  if (state.maint.compExpanded.has(grpId)) state.maint.compExpanded.delete(grpId);
  else state.maint.compExpanded.add(grpId);
  renderMaintComprasHistory();
}

async function toggleMaintPurchasePayment(grpId, nextStatus) {
  showLoader('Actualizando estado de pago...');
  try {
    await apiCall('update_insumos_purchase_payment', { grupo_id: grpId, estado_pago: nextStatus });
    showToast(`Estado actualizado a ${nextStatus}.`, 'ok');
    await loadInsumosDashboard(false);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

async function deleteMaintPurchaseGroup(grpId) {
  if (!confirm('¿Eliminar esta compra completa? También se revertirán sus movimientos de stock y consumos directos asociados.')) return;
  showLoader('Eliminando compra...');
  try {
    await apiCall('delete_insumos_purchase', { grupo_id: grpId });
    showToast('🗑️ Compra eliminada y stock revertido.', 'ok');
    await loadInsumosDashboard(false);
    if (state.maint.dashboard) loadMaintDashboard(false);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function renderMaintComprasHistory() {
  const chipsEl = document.getElementById('mantCompTruckChips');
  const container = document.getElementById('mantComprasHistory');
  const dash = _getInsumosDash();
  if (!container) return;

  const pats = _getOwnPatentesList();
  const selTruck = state.maint.compTruck || 'ALL';
  if (chipsEl) {
    chipsEl.innerHTML =
      `<button type="button" class="chip ${selTruck === 'ALL' ? 'active' : ''}" onclick="selectMaintCompTruckChip('ALL')">Todas</button>` +
      `<button type="button" class="chip ${selTruck === 'GENERAL' ? 'active' : ''}" onclick="selectMaintCompTruckChip('GENERAL')">General</button>` +
      pats.map((p) => `<button type="button" class="chip ${selTruck === p ? 'active' : ''}" onclick="selectMaintCompTruckChip('${escapeHtml(p)}')">${escapeHtml(p)}</button>`).join('');
  }

  if (!dash) {
    container.innerHTML = '<p class="muted">Sin datos cargados.</p>';
    return;
  }

  const monthFilter = document.getElementById('mantCompMonthFilter')?.value || 'ALL';
  const catFilter = document.getElementById('mantCompCatFilter')?.value || 'ALL';
  const q = (document.getElementById('mantCompSearch')?.value || '').trim().toLowerCase();

  const groupsMap = {};
  (dash.compras || []).forEach((c) => {
    if (selTruck !== 'ALL' && c.camion !== selTruck) return;
    if (monthFilter !== 'ALL' && String(c.fecha || '').slice(0, 7) !== monthFilter) return;
    if (catFilter !== 'ALL' && _normInsumoCatClient(c.categoria) !== catFilter) return;
    if (q) {
      const hay = `${c.insumo} ${c.proveedor} ${c.numero_documento} ${c.camion} ${c.nota} ${_getInsumoCatLabel(c.categoria)}`.toLowerCase();
      if (!hay.includes(q)) return;
    }
    if (!groupsMap[c.grupo_id]) {
      groupsMap[c.grupo_id] = {
        grupo_id: c.grupo_id,
        fecha: c.fecha,
        tipo_doc: c.tipo_doc,
        numero_documento: c.numero_documento,
        proveedor: c.proveedor,
        estado_pago: c.estado_pago,
        doc_url: c.doc_url,
        nota: c.nota,
        total: 0,
        items: []
      };
    }
    groupsMap[c.grupo_id].total += Number(c.subtotal) || 0;
    groupsMap[c.grupo_id].items.push(c);
  });

  const groups = Object.values(groupsMap).sort((a, b) => (b.fecha + b.grupo_id).localeCompare(a.fecha + a.grupo_id));
  if (!groups.length) {
    container.innerHTML = '<p class="muted">No hay compras registradas con estos filtros.</p>';
    return;
  }

  const canEdit = hasPerm('insumos_editar') || hasPerm('mant_editar');
  const shown = groups.slice(0, state.maint.compLimit);

  container.innerHTML =
    shown
      .map((g) => {
        const isOpen = state.maint.compExpanded.has(g.grupo_id);
        const isPaid = g.estado_pago === 'PAGADO';
        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleMaintCompCard('${escapeHtml(g.grupo_id)}')">
              <div class="fuel-hist-top">
                <div style="min-width:0;">
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(g.proveedor || 'Compra')}</b>
                  <span class="small muted"> · ${escapeHtml(_formatDateCl(g.fecha))}</span>
                  <div class="small muted">${escapeHtml(g.tipo_doc)}${g.numero_documento ? ' #' + escapeHtml(g.numero_documento) : ''} · ${g.items.length} ítem(s)</div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  <b>${formatCLP(g.total)}</b>
                  <div style="margin-top:3px;">
                    <span class="badge ${isPaid ? 'badge-ok' : 'badge-amarillo'}">${isPaid ? '✅ PAGADO' : '⏳ PENDIENTE'}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              ${g.items
                .map((it) => {
                  const dest = it.destino || (it.ingresa_stock === false ? 'NO_STOCK' : 'BODEGA');
                  const destTag = dest === 'DIRECTO'
                    ? ' · ⚡ Directo a equipo'
                    : dest === 'BODEGA'
                    ? ' · 📦 Bodega'
                    : ' · Solo compra';
                  return `
                    <div class="fuel-hist-line">
                      <div style="min-width:0;">
                        <b>${escapeHtml(it.insumo)}</b> <span class="badge badge-info">${escapeHtml(it.camion)}</span>
                        <div class="small muted">${it.cantidad} ${escapeHtml(_fmtUnitLabel(it.cantidad, it.unidad))} · ${formatCLP(it.precio_unit || 0)} c/u · ${escapeHtml(_getInsumoCatLabel(it.categoria))}${destTag}</div>
                      </div>
                      <b>${formatCLP(it.subtotal)}</b>
                    </div>
                  `;
                })
                .join('')}
              ${g.nota ? `<div class="small muted" style="margin-top:6px;"><b>Nota:</b> ${escapeHtml(g.nota)}</div>` : ''}
              <div class="fuel-hist-actions" style="margin-top:8px;">
                ${g.doc_url ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(g.doc_url)}" target="_blank" rel="noopener">📎 Ver documento</a>` : ''}
                ${canEdit ? `<button type="button" class="btn btn-sm btn-outline" onclick="editMaintPurchaseGroup('${escapeHtml(g.grupo_id)}')">✏️ Editar</button>` : ''}
                ${canEdit ? `<button type="button" class="btn btn-sm btn-outline" onclick="toggleMaintPurchasePayment('${escapeHtml(g.grupo_id)}', '${isPaid ? 'PENDIENTE' : 'PAGADO'}')">${isPaid ? 'Marcar Pendiente' : '✅ Marcar Pagado'}</button>` : ''}
                ${canEdit ? `<button type="button" class="btn btn-sm btn-danger" onclick="deleteMaintPurchaseGroup('${escapeHtml(g.grupo_id)}')">🗑️ Eliminar</button>` : ''}
              </div>
            </div>
          </div>
        `;
      })
      .join('') +
    (groups.length > shown.length
      ? `<button type="button" class="btn btn-sm btn-outline btn-block" style="margin-top:8px;" onclick="state.maint.compLimit += 10; renderMaintComprasHistory();">Mostrar más (${groups.length - shown.length} restantes)</button>`
      : '');
}

/* ---------- STOCK Y ALERTAS ---------- */

function renderMaintAlerts() {
  const box = document.getElementById('mantAlertsBox');
  const dash = state.maint.dashboard;
  if (!box) return;
  if (!dash) {
    box.innerHTML = '<p class="muted">Cargando alertas...</p>';
    return;
  }
  const alerts = dash.alerts || [];
  if (!alerts.length) {
    box.innerHTML = '<div class="success-box" style="margin:0;">✅ Todo al día: sin alertas de cambio de aceite, rellenos ni stock bajo.</div>';
    return;
  }

  box.innerHTML = alerts
    .map((a) => {
      const cls = a.nivel === 'ROJO' ? 'rojo' : 'amarillo';
      const ico = a.nivel === 'ROJO' ? '🔴' : '🟡';
      return `
        <div class="maint-alert-item ${cls}">
          <div style="font-weight:700; font-size:13.5px;">${ico} ${escapeHtml(a.titulo)}</div>
          <div class="small muted">${escapeHtml(a.detalle)}</div>
        </div>
      `;
    })
    .join('');
}

function renderMaintOilOverview() {
  const box = document.getElementById('mantOilOverviewList');
  const dash = state.maint.dashboard;
  if (!box || !dash) return;
  // Solo camiones (semirremolques no tienen motor ni alertas de aceite)
  const trucks = (dash.trucks_summary || []).filter((t) => (t.tipo_equipo || 'CAMION') !== 'SEMIRREMOLQUE');
  if (!trucks.length) {
    box.innerHTML = '<p class="muted">Sin camiones propios.</p>';
    return;
  }

  box.innerHTML = trucks
    .map((t) => {
      const oilCls = t.estado_aceite === 'ROJO' ? 'rojo' : t.estado_aceite === 'AMARILLO' ? 'amarillo' : 'ok';
      const rellBadge = t.estado_relleno === 'ROJO'
        ? 'badge-rojo'
        : t.estado_relleno === 'AMARILLO'
        ? 'badge-amarillo'
        : 'badge-ok';
      return `
        <div class="maint-item-box">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <b>🚛 ${escapeHtml(t.patente)}</b>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="badge ${oilCls === 'rojo' ? 'badge-rojo' : oilCls === 'amarillo' ? 'badge-amarillo' : 'badge-ok'}">${t.viajes_desde_cambio}/${t.meta_viajes} viajes</span>
              <span class="badge ${rellBadge}">Relleno: ${t.relleno_mes_actual} L</span>
            </div>
          </div>
          <div class="maint-progress-track">
            <div class="maint-progress-fill ${oilCls}" style="width:${t.pct_aceite}%;"></div>
          </div>
          <div class="small muted" style="display:flex; justify-content:space-between; gap:6px;">
            <span>${t.estado_aceite === 'SIN_BASE' ? 'Sin fecha base de cambio' : t.viajes_restantes <= 0 ? '⚠️ Toca cambio de aceite' : `${t.viajes_desde_cambio} viajes desde cambio · faltan ${t.viajes_restantes} (~${t.dias_estimados} días)`}</span>
            <span>Ritmo: ${t.ritmo_diario} v/día</span>
          </div>
        </div>
      `;
    })
    .join('');
}

async function onMaintCostMonthChange() {
  const val = document.getElementById('mantCostMonthFilter')?.value || 'ALL';
  state.maint.costMonth = val;
  await loadMaintDashboard(true, val);
}

function renderMaintCostsSummary() {
  const box = document.getElementById('mantCostsSummaryBox');
  const dash = state.maint.dashboard;
  if (!box) return;
  if (!dash) {
    box.innerHTML = '<p class="muted">Sin datos cargados.</p>';
    return;
  }

  const owners = dash.costs_by_owner || [];
  const equipos = dash.trucks_summary || [];
  let grandTotal = 0;
  owners.forEach((o) => { grandTotal += Number(o.gasto_total) || 0; });

  const ownersHtml = owners.length
    ? owners.map((o) => `
        <div class="maint-item-box" style="margin-top:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="min-width:0;">
              <b>👤 ${escapeHtml(o.dueno)}</b>
              <div class="small muted">${escapeHtml((o.equipos || []).join(' · '))}</div>
            </div>
            <b style="font-size:15px;">${formatCLP(o.gasto_total)}</b>
          </div>
          <div class="small muted" style="margin-top:4px;">
            Insumos: ${formatCLP(o.gasto_insumos)} · Taller: ${formatCLP(o.gasto_taller)} · Docs: ${formatCLP(o.gasto_docs)}
          </div>
        </div>
      `).join('')
    : '<p class="muted">Sin costos registrados en este período.</p>';

  const eqWithCost = equipos.filter((e) => (Number(e.gasto_total_periodo) || 0) > 0);
  const eqHtml = eqWithCost.length
    ? `<div class="small muted" style="font-weight:700; margin:12px 0 4px;">Detalle por Equipo</div>` +
      eqWithCost.map((e) => `
        <div class="maint-stock-row">
          <div style="min-width:0;">
            <b>${e.tipo_equipo === 'SEMIRREMOLQUE' ? '🚚' : '🚛'} ${escapeHtml(e.patente)}</b>
            <span class="small muted"> · ${escapeHtml(e.dueno || '')}</span>
            <div class="small muted">Ins ${formatCLP(e.gasto_insumos_consumidos_periodo || 0)} · Tall ${formatCLP(e.gasto_taller_periodo || 0)} · Doc ${formatCLP(e.gasto_docs_periodo || 0)}</div>
          </div>
          <b>${formatCLP(e.gasto_total_periodo || 0)}</b>
        </div>
      `).join('')
    : '';

  box.innerHTML = `
    <div class="maint-kpi-box" style="margin-bottom:8px;">
      <div class="cob-kpi-lbl">Total Mantenimiento Período (${escapeHtml(dash.month_filter === 'ALL' ? 'Todo el historial' : _formatMonthLabel(dash.month_filter))})</div>
      <div class="cob-kpi-val">${formatCLP(grandTotal)}</div>
    </div>
    ${ownersHtml}
    ${eqHtml}
  `;
}

function selectMaintStockTruckChip(pat) {
  state.maint.stockTruck = pat;
  state.insumos.stockLimit = 10;
  renderMaintStockList();
}

function toggleInsumosStockCard(key) {
  if (state.insumos.stockExpanded.has(key)) state.insumos.stockExpanded.delete(key);
  else state.insumos.stockExpanded.add(key);
  renderMaintStockList();
}

function renderInsumosStockKpis() {
  const el = document.getElementById('insStockKpis');
  const dash = state.insumos.dashboard;
  if (!el) return;
  if (!dash || !dash.kpis) {
    el.innerHTML = '';
    return;
  }
  const k = dash.kpis;
  const alertTot = (k.alertas_rojas || 0) + (k.alertas_amarillas || 0);
  const alertCls = k.alertas_rojas > 0 ? 'rojo' : k.alertas_amarillas > 0 ? 'amarillo' : 'ok';
  el.innerHTML = `
    <div class="maint-kpi-box">
      <div class="cob-kpi-lbl">Valor en Bodega</div>
      <div class="cob-kpi-val">${formatCLP(k.valor_stock_total || 0)}</div>
    </div>
    <div class="maint-kpi-box ${alertCls}">
      <div class="cob-kpi-lbl">Ítems / Alertas</div>
      <div class="cob-kpi-val">${k.items_con_stock || 0} <span class="small muted">/ ${alertTot} alerta${alertTot === 1 ? '' : 's'}</span></div>
    </div>
  `;
}

function renderInsumosStockAlerts() {
  const box = document.getElementById('insStockAlertsBox');
  const dash = state.insumos.dashboard;
  if (!box) return;
  if (!dash) {
    box.innerHTML = '';
    return;
  }
  const alerts = dash.alerts || [];
  if (!alerts.length) {
    box.innerHTML = '<div class="success-box" style="margin:0;">✅ Bodega al día: sin alertas de stock bajo ni agotado.</div>';
    return;
  }
  box.innerHTML = alerts
    .map((a) => `
      <div class="maint-alert-item ${a.nivel === 'ROJO' ? 'rojo' : 'amarillo'}">
        <div style="font-weight:700; font-size:13.5px;">${a.nivel === 'ROJO' ? '🔴' : '🟡'} ${escapeHtml(a.titulo)}</div>
        <div class="small muted">${escapeHtml(a.detalle)}</div>
      </div>
    `)
    .join('');
}

function renderMaintStockList() {
  const chipsEl = document.getElementById('mantStockTruckChips');
  const listEl = document.getElementById('mantStockList');
  const dash = _getInsumosDash();
  if (!listEl) return;

  const pats = _getOwnPatentesList();
  const sel = state.maint.stockTruck || 'ALL';
  const alertsList = (dash && dash.alerts) || [];
  const getStockLvl = (pat) => {
    const a = alertsList.filter((x) => x.tipo === 'STOCK' && x.camion === pat);
    if (a.some((x) => x.nivel === 'ROJO')) return 'ROJO';
    if (a.some((x) => x.nivel === 'AMARILLO')) return 'AMARILLO';
    return 'OK';
  };

  if (chipsEl) {
    chipsEl.innerHTML =
      `<button type="button" class="chip ${sel === 'ALL' ? 'active' : ''}" onclick="selectMaintStockTruckChip('ALL')">Todas</button>` +
      `<button type="button" class="chip ${sel === 'GENERAL' ? 'active' : ''}" onclick="selectMaintStockTruckChip('GENERAL')">General</button>` +
      pats.map((p) => {
        const lvl = getStockLvl(p);
        const alertCls = lvl === 'ROJO' ? 'chip-alert-rojo' : lvl === 'AMARILLO' ? 'chip-alert-amarillo' : '';
        const dot = lvl === 'ROJO' ? '🔴 ' : lvl === 'AMARILLO' ? '🟡 ' : '';
        return `<button type="button" class="chip ${alertCls} ${sel === p ? 'active' : ''}" onclick="selectMaintStockTruckChip('${escapeHtml(p)}')">${dot}${escapeHtml(p)}</button>`;
      }).join('');
  }

  if (!dash) {
    listEl.innerHTML = '<p class="muted">Sin datos cargados.</p>';
    return;
  }

  const catFilter = document.getElementById('insStockCatFilter')?.value || 'ALL';
  const q = (document.getElementById('insStockSearch')?.value || '').trim().toLowerCase();

  const items = (dash.stock || []).filter((s) => {
    if (sel !== 'ALL' && s.camion !== sel) return false;
    if (catFilter !== 'ALL' && _normInsumoCatClient(s.categoria) !== catFilter) return false;
    if (q) {
      const hay = `${s.insumo} ${s.camion} ${_getInsumoCatLabel(s.categoria)} ${s.unidad}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!items.length) {
    listEl.innerHTML = '<p class="muted">Aún no hay insumos en bodega para esta selección. Sube una compra o toca <b>⚖️ Ajuste / Inicial</b>.</p>';
    return;
  }

  const canEdit = hasPerm('insumos_editar') || hasPerm('mant_editar');
  const shown = items.slice(0, state.insumos.stockLimit);

  listEl.innerHTML =
    shown
      .map((s) => {
        const isOpen = state.insumos.stockExpanded.has(s.key);
        const badgeCls = s.estado === 'ROJO' ? 'badge-rojo' : s.estado === 'AMARILLO' ? 'badge-amarillo' : 'badge-ok';
        const prefillArg = encodeURIComponent(JSON.stringify({
          camion: s.camion,
          insumo: s.insumo,
          categoria: _normInsumoCatClient(s.categoria),
          unidad: s.unidad,
          litros_por_unidad: s.litros_por_unidad,
          min_stock: s.min_stock,
          costo_unit: s.costo_unit || s.costo_unit_prom || 0,
          stock_cant: s.stock_cant
        }));
        const uCost = Number(s.costo_unit || s.costo_unit_prom || 0);
        const valTot = Number(s.valor_stock || (s.stock_cant > 0 ? Math.round(s.stock_cant * uCost) : 0));

        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleInsumosStockCard('${escapeHtml(s.key)}')">
              <div class="fuel-hist-top">
                <div style="min-width:0;">
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(s.insumo)}</b>
                  <span class="badge badge-info" style="margin-left:4px;">${escapeHtml(s.camion)}</span>
                  <div class="small muted">${escapeHtml(_getInsumoCatLabel(s.categoria))}${uCost > 0 ? ` · ${formatCLP(uCost)} c/u` : ''}</div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  <span class="badge ${badgeCls}">${s.stock_cant} ${escapeHtml(_fmtUnitLabel(s.stock_cant, s.unidad))}</span>
                  ${valTot > 0 ? `<div class="small" style="margin-top:3px;"><b>${formatCLP(valTot)}</b></div>` : ''}
                </div>
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              <div class="small muted">
                <b>Entradas:</b> ${s.comprado_cant} ${escapeHtml(_fmtUnitLabel(s.comprado_cant, s.unidad))} ·
                <b>Salidas:</b> ${s.usado_cant} ${escapeHtml(_fmtUnitLabel(s.usado_cant, s.unidad))}
                ${s.min_stock > 0 ? ` · <b>Mínimo alerta:</b> ≤ ${s.min_stock}` : ''}
              </div>
              ${s.ultima_fecha ? `<div class="small muted" style="margin-top:3px;"><b>Último movimiento:</b> ${escapeHtml(_formatDateCl(s.ultima_fecha))}</div>` : ''}
              ${canEdit ? `
                <div class="fuel-hist-actions" style="margin-top:8px;">
                  <button type="button" class="btn btn-sm btn-outline" onclick="openStockAdjustModal(JSON.parse(decodeURIComponent('${prefillArg}')))">⚙️ Ajustar stock / mínimo</button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      })
      .join('') +
    (items.length > shown.length
      ? `<button type="button" class="btn btn-sm btn-outline btn-block" style="margin-top:8px;" onclick="state.insumos.stockLimit += 10; renderMaintStockList();">Mostrar más (${items.length - shown.length} restantes)</button>`
      : '');
}

/* ---------- MÓDULO 4: KARDEX / MOVIMIENTOS Y ANÁLISIS ---------- */

function selectInsumosMovType(type) {
  state.insumos.movType = type;
  state.insumos.movLimit = 10;
  document.querySelectorAll('#insMovTypeChips .chip').forEach((c) => {
    const fn = c.getAttribute('onclick') || '';
    c.classList.toggle('active', fn.includes(`'${type}'`));
  });
  renderInsumosMovimientos();
}

function toggleInsumosMovCard(id) {
  if (state.insumos.movExpanded.has(id)) state.insumos.movExpanded.delete(id);
  else state.insumos.movExpanded.add(id);
  renderInsumosMovimientos();
}

function renderInsumosMovimientos() {
  const dash = state.insumos.dashboard;
  const finBox = document.getElementById('insFinSummaryBox');
  const topBox = document.getElementById('insTopConsumedList');
  const listEl = document.getElementById('insMovimientosList');
  if (!listEl) return;

  if (!dash) {
    listEl.innerHTML = '<p class="muted">Sin datos cargados.</p>';
    return;
  }

  const k = dash.kpis || {};
  if (finBox) {
    finBox.innerHTML = `
      <div class="maint-kpi-box">
        <div class="cob-kpi-lbl">Comprado (${escapeHtml(_formatMonthLabel(dash.current_month || ''))})</div>
        <div class="cob-kpi-val">${formatCLP(k.total_comprado_mes || 0)}</div>
      </div>
      <div class="maint-kpi-box">
        <div class="cob-kpi-lbl">Capital en Bodega</div>
        <div class="cob-kpi-val">${formatCLP(k.valor_stock_total || 0)}</div>
      </div>
      ${(k.pendiente_pago || 0) > 0 ? `
        <div class="maint-kpi-box amarillo" style="grid-column:1 / -1;">
          <div class="cob-kpi-lbl">Compras Pendientes de Pago</div>
          <div class="cob-kpi-val">${formatCLP(k.pendiente_pago)}</div>
        </div>
      ` : ''}
    `;
  }

  if (topBox) {
    const top = k.top_consumidos || [];
    if (!top.length) {
      topBox.innerHTML = '<p class="small muted">Aún no hay consumos registrados desde Mantenimiento.</p>';
    } else {
      topBox.innerHTML = top
        .map((t) => `
          <div class="maint-stock-row">
            <div style="min-width:0;">
              <b>${escapeHtml(t.insumo)}</b>
              <div class="small muted">${escapeHtml(_getInsumoCatLabel(t.categoria))} · ${t.total_usado} ${escapeHtml(_fmtUnitLabel(t.total_usado, t.unidad))}</div>
            </div>
            <b>${t.total_costo > 0 ? formatCLP(t.total_costo) : '—'}</b>
          </div>
        `)
        .join('');
    }
  }

  const selType = state.insumos.movType || 'ALL';
  const monthFilter = document.getElementById('insMovMonthFilter')?.value || 'ALL';
  const q = (document.getElementById('insMovSearch')?.value || '').trim().toLowerCase();

  const list = (dash.movimientos || []).filter((mv) => {
    if (selType !== 'ALL') {
      if (selType === 'ENTRADA' && mv.tipo_mov !== 'ENTRADA' && mv.tipo_mov !== 'INICIAL') return false;
      if (selType === 'SALIDA' && mv.tipo_mov !== 'SALIDA' && mv.tipo_mov !== 'SALIDA_MANTENCION') return false;
      if (selType === 'SALIDA_DIRECTA' && mv.tipo_mov !== 'SALIDA_DIRECTA') return false;
      if (selType === 'AJUSTE' && mv.tipo_mov !== 'AJUSTE' && mv.tipo_mov !== 'AJUSTE_SALIDA' && mv.ref_id !== 'AJUSTE') return false;
    }
    if (monthFilter !== 'ALL' && String(mv.fecha || '').slice(0, 7) !== monthFilter) return false;
    if (q) {
      const hay = `${mv.insumo} ${mv.camion} ${mv.nota} ${mv.tipo_mov} ${_getInsumoCatLabel(mv.categoria)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!list.length) {
    listEl.innerHTML = '<p class="muted">No hay movimientos de kardex con estos filtros.</p>';
    return;
  }

  const shown = list.slice(0, state.insumos.movLimit);
  listEl.innerHTML =
    shown
      .map((mv) => {
        const isOpen = state.insumos.movExpanded.has(mv.id);
        const sign = mv.es_salida ? '−' : '+';
        const isAjuste = mv.tipo_mov === 'AJUSTE' || mv.tipo_mov === 'AJUSTE_SALIDA';
        const badgeCls = mv.tipo_mov === 'SALIDA_DIRECTA'
          ? 'badge-amarillo'
          : isAjuste
          ? 'badge-info'
          : mv.es_salida
          ? 'badge-rojo'
          : 'badge-ok';
        const typeLbl = mv.tipo_mov === 'SALIDA_DIRECTA'
          ? '⚡ Directo'
          : isAjuste
          ? '⚖️ Ajuste'
          : mv.es_salida
          ? '🔧 Salida Mant.'
          : '➕ Entrada';

        return `
          <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
            <div class="fuel-hist-summary" onclick="toggleInsumosMovCard('${escapeHtml(mv.id)}')">
              <div class="fuel-hist-top">
                <div style="min-width:0;">
                  <span class="fuel-hist-chev">▸</span>
                  <b>${escapeHtml(mv.insumo)}</b>
                  <span class="badge badge-info" style="margin-left:4px;">${escapeHtml(mv.camion)}</span>
                  <div class="small muted">${escapeHtml(_formatDateCl(mv.fecha))} · ${escapeHtml(typeLbl)}</div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  <span class="badge ${badgeCls}">${sign}${mv.cantidad} ${escapeHtml(_fmtUnitLabel(mv.cantidad, mv.unidad))}</span>
                  ${mv.costo_total > 0 ? `<div class="small muted" style="margin-top:2px;">${formatCLP(mv.costo_total)}</div>` : ''}
                </div>
              </div>
            </div>
            <div class="fuel-hist-details" style="padding-top:8px;">
              <div class="small muted"><b>Categoría:</b> ${escapeHtml(_getInsumoCatLabel(mv.categoria))}${mv.costo_unit > 0 ? ` · <b>Costo unit.:</b> ${formatCLP(mv.costo_unit)}` : ''}</div>
              ${mv.nota ? `<div class="small muted" style="margin-top:3px;"><b>Detalle:</b> ${escapeHtml(mv.nota)}</div>` : ''}
              ${mv.ref_id ? `<div class="small muted" style="margin-top:3px;"><b>Ref.:</b> ${escapeHtml(mv.ref_id)}</div>` : ''}
            </div>
          </div>
        `;
      })
      .join('') +
    (list.length > shown.length
      ? `<button type="button" class="btn btn-sm btn-outline btn-block" style="margin-top:8px;" onclick="state.insumos.movLimit += 10; renderInsumosMovimientos();">Mostrar más (${list.length - shown.length} restantes)</button>`
      : '');
}

/* ---------- MODALES: AJUSTE DE STOCK Y BASE DE CAMBIO DE ACEITE ---------- */

function _findExistingStockItem(camion, insumoName) {
  const dash = _getInsumosDash();
  const list = (dash && dash.stock) || [];
  const cam = String(camion || 'GENERAL').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'GENERAL';
  const norm = String(insumoName || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
  if (!norm) return null;
  return list.find((s) => {
    const sCam = String(s.camion || 'GENERAL').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'GENERAL';
    const sNorm = String(s.insumo || '')
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Z0-9]+/g, ' ')
      .trim();
    return sCam === cam && sNorm === norm;
  }) || null;
}

function updateMsaStockHint() {
  const wrap = document.getElementById('msaStockHintWrap');
  const box = document.getElementById('msaStockHint');
  if (!wrap || !box) return;
  const t = document.getElementById('msaTipoMov')?.value || 'FIJAR';
  const ins = (document.getElementById('msaInsumo')?.value || '').trim();
  if (t === 'SOLO_MINIMO' || !ins) {
    wrap.style.display = 'none';
    return;
  }
  const cam = document.getElementById('msaCamion')?.value || 'GENERAL';
  const existing = _findExistingStockItem(cam, ins);
  const rawCant = document.getElementById('msaCantidad')?.value;
  const cant = rawCant === '' || rawCant === undefined ? NaN : Number(rawCant);
  const actual = existing ? Number(existing.stock_cant || 0) : 0;

  if (t === 'FIJAR') {
    if (isNaN(cant)) {
      box.textContent = existing
        ? `Stock actual en sistema: ${actual}. Indica la cantidad real en bodega.`
        : 'Insumo nuevo en esta bodega. Se fijará con la cantidad indicada.';
    } else {
      const diff = Math.round((cant - actual) * 100) / 100;
      const diffTxt = diff === 0 ? 'sin cambio' : diff > 0 ? `ajuste +${diff}` : `ajuste ${diff}`;
      box.textContent = existing
        ? `En sistema: ${actual} → quedará en ${cant} (${diffTxt})`
        : `Nuevo en bodega → quedará en ${cant}`;
    }
  } else if (t === 'INICIAL') {
    const nxt = isNaN(cant) ? actual : Math.round((actual + cant) * 100) / 100;
    box.textContent = `En sistema: ${actual} → quedará en ${nxt} (+${isNaN(cant) ? 0 : cant})`;
  } else if (t === 'SALIDA') {
    const nxt = isNaN(cant) ? actual : Math.round((actual - cant) * 100) / 100;
    box.textContent = `En sistema: ${actual} → quedará en ${nxt} (−${isNaN(cant) ? 0 : cant})`;
  }
  wrap.style.display = 'block';
}

function onMsaTipoMovChange() {
  const t = document.getElementById('msaTipoMov')?.value || 'FIJAR';
  const wrap = document.getElementById('msaCantWrap');
  const lbl = document.getElementById('msaCantLabel');
  if (wrap) wrap.style.display = t === 'SOLO_MINIMO' ? 'none' : 'flex';
  if (lbl) {
    lbl.textContent = t === 'FIJAR'
      ? 'Stock exacto en bodega *'
      : t === 'SALIDA'
      ? 'Cantidad a restar *'
      : 'Cantidad a sumar *';
  }
  updateMsaStockHint();
}

function onMsaUnidadChange() {
  const u = document.getElementById('msaUnidad')?.value || 'BALDE';
  const lpu = document.getElementById('msaLpu');
  if (!lpu) return;
  if (u === 'BALDE') lpu.value = '20';
  else if (u === 'BIDON') lpu.value = '4';
  else if (u === 'TAMBOR') lpu.value = '200';
  else if (u === 'LITRO') lpu.value = '1';
  else lpu.value = '0';
}

function openStockAdjustModal(prefill = null) {
  populateMaintTruckSelects();
  document.getElementById('msaTipoMov').value = 'FIJAR';
  document.getElementById('msaCamion').value = prefill && prefill.camion ? prefill.camion : (state.maint.stockTruck !== 'ALL' ? state.maint.stockTruck : 'GENERAL');
  document.getElementById('msaInsumo').value = prefill ? (prefill.insumo || '') : '';
  document.getElementById('msaCategoria').value = prefill ? _normInsumoCatClient(prefill.categoria) : 'ACEITE';
  document.getElementById('msaUnidad').value = prefill ? (prefill.unidad || 'BALDE') : 'BALDE';
  document.getElementById('msaLpu').value = prefill ? String(prefill.litros_por_unidad || 0) : '20';
  document.getElementById('msaCantidad').value = prefill && prefill.stock_cant !== undefined ? String(prefill.stock_cant) : '';
  const costEl = document.getElementById('msaCostoUnit');
  if (costEl) costEl.value = prefill && prefill.costo_unit ? String(prefill.costo_unit) : '';
  document.getElementById('msaMinStock').value = prefill && prefill.min_stock !== undefined ? String(prefill.min_stock) : '1';
  document.getElementById('msaNota').value = '';
  onMsaTipoMovChange();
  document.getElementById('maintStockAdjustModal').classList.add('open');
}

async function submitMaintStockAdjust() {
  const insumo = (document.getElementById('msaInsumo')?.value || '').trim();
  if (!insumo) {
    showToast('Indica el nombre del insumo.', 'err');
    return;
  }
  const tipoMov = document.getElementById('msaTipoMov')?.value || 'FIJAR';
  const rawCant = document.getElementById('msaCantidad')?.value;
  const cantidad = rawCant === '' || rawCant === undefined ? NaN : Number(rawCant);
  if (tipoMov === 'FIJAR') {
    if (isNaN(cantidad) || cantidad < 0) {
      showToast('Indica el stock exacto (0 o mayor).', 'err');
      return;
    }
  } else if (tipoMov !== 'SOLO_MINIMO' && (isNaN(cantidad) || cantidad <= 0)) {
    showToast('Indica una cantidad mayor a 0.', 'err');
    return;
  }

  showLoader('Guardando ajuste de inventario...');
  try {
    await apiCall('save_insumos_stock_adjust', {
      camion: document.getElementById('msaCamion')?.value || 'GENERAL',
      insumo,
      categoria: document.getElementById('msaCategoria')?.value || 'OTRO',
      unidad: document.getElementById('msaUnidad')?.value || 'BALDE',
      litros_por_unidad: Number(document.getElementById('msaLpu')?.value) || 0,
      tipo_mov: tipoMov,
      cantidad: isNaN(cantidad) ? 0 : cantidad,
      costo_unit: Number(document.getElementById('msaCostoUnit')?.value) || 0,
      min_stock: document.getElementById('msaMinStock')?.value,
      nota: (document.getElementById('msaNota')?.value || '').trim()
    });
    closeModal('maintStockAdjustModal');
    showToast('✅ Stock / alerta actualizado.', 'ok');
    await loadInsumosDashboard(false);
    if (state.maint.dashboard) loadMaintDashboard(false);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- CONTEO RÁPIDO / CARGA MASIVA DE BODEGA ---------- */

function _inferInsumoCatAndUnit(name, rawLine = '') {
  const s = `${name} ${rawLine}`
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  let categoria = 'OTRO';
  let unidad = 'UNIDAD';

  if (/\b(FILTRO|FL\d+|LF\d+|FS\d+|WF\d+|P55\d+|AF\d+|FF\d+|SEPARADOR)\b/.test(s)) {
    categoria = 'FILTRO';
    unidad = 'UNIDAD';
  } else if (/\b(ACEITE|20W50|15W40|80W90|85W140|10W40|5W30|GRASA|LUBRICANTE|HIDRAULICO|ATF)\b/.test(s)) {
    categoria = 'ACEITE';
    unidad = 'BALDE';
  } else if (/\b(REFRIGERANTE|COOLANT|ANTICONGELANTE|ADBLUE|UREA|AGUA DESTILADA)\b/.test(s)) {
    categoria = 'REFRIGERANTE';
    unidad = 'BIDON';
  } else if (/\b(NEUMATICO|LLANTA|CAMARA)\b/.test(s)) {
    categoria = 'NEUMATICO';
    unidad = 'UNIDAD';
  } else if (/\b(PATIN|FRENO|BALATA|PULMON|BATERIA|CODO|ESCAPE|MAXI|CORREA|MANGUERA|RODAMIENTO|RETEN|AMPOLLA|FOCO|EMPAQUETADURA|REPUESTO)\b/.test(s)) {
    categoria = 'REPUESTO';
    unidad = 'UNIDAD';
  }

  if (/\bBALDES?\b/.test(s)) unidad = 'BALDE';
  else if (/\bBIDON(ES)?\b/.test(s)) unidad = 'BIDON';
  else if (/\bJUEGOS?\b/.test(s)) unidad = 'JUEGO';
  else if (/\bCAJAS?\b/.test(s)) unidad = 'CAJA';
  else if (/\bTAMBOR(ES)?\b/.test(s)) unidad = 'TAMBOR';
  else if (/\bLITROS?\b/.test(s)) unidad = 'LITRO';

  return { categoria, unidad };
}

function _matchExistingInsumoByCode(camion, rawName) {
  const dash = _getInsumosDash();
  const list = (dash && dash.stock) || [];
  if (!list.length) return null;
  const cam = String(camion || 'GENERAL').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'GENERAL';
  const tokens = String(rawName || '').toUpperCase().match(/[A-Z]{1,3}\d{3,}[A-Z0-9]*/g) || [];
  if (!tokens.length) return null;
  for (const tok of tokens) {
    const hit = list.find((s) => {
      const sCam = String(s.camion || 'GENERAL').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'GENERAL';
      return sCam === cam && String(s.insumo || '').toUpperCase().includes(tok);
    });
    if (hit) return hit;
  }
  return null;
}

function _buildQuickStockTruckOptions(selectedVal) {
  const pats = _getOwnPatentesList();
  const sel = selectedVal || 'GENERAL';
  return (
    `<option value="GENERAL" ${sel === 'GENERAL' ? 'selected' : ''}>General</option>` +
    pats.map((p) => `<option value="${escapeHtml(p)}" ${sel === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')
  );
}

function openQuickStockModal() {
  const defSel = document.getElementById('iqsCamionDefault');
  const defCam = state.maint.stockTruck && state.maint.stockTruck !== 'ALL' ? state.maint.stockTruck : 'GENERAL';
  if (defSel) defSel.innerHTML = _buildQuickStockTruckOptions(defCam);

  const pasteBox = document.getElementById('iqsPasteBox');
  const pasteTxt = document.getElementById('iqsPasteText');
  if (pasteBox) pasteBox.style.display = 'none';
  if (pasteTxt) pasteTxt.value = '';

  const container = document.getElementById('iqsRowsContainer');
  if (container) {
    container.innerHTML = '';
    addQuickStockRow({ camion: defCam });
    addQuickStockRow({ camion: defCam });
  }
  document.getElementById('insQuickStockModal').classList.add('open');
}

function toggleQuickStockPasteBox(forceState) {
  const box = document.getElementById('iqsPasteBox');
  if (!box) return;
  const show = forceState !== undefined ? forceState : box.style.display === 'none';
  box.style.display = show ? 'block' : 'none';
  if (show) document.getElementById('iqsPasteText')?.focus();
}

function addQuickStockRow(prefill = {}) {
  const container = document.getElementById('iqsRowsContainer');
  if (!container) return;
  const defCam = prefill.camion || document.getElementById('iqsCamionDefault')?.value || 'GENERAL';
  const cat = prefill.categoria || 'FILTRO';
  const uni = prefill.unidad || 'UNIDAD';
  const cant = prefill.cantidad !== undefined && prefill.cantidad !== '' ? String(prefill.cantidad) : '';
  const ins = prefill.insumo || '';

  const row = document.createElement('div');
  row.className = 'iqs-row';
  row.style.cssText = 'padding:8px; border-radius:10px; background:rgba(15,23,42,.5); border:1px solid var(--border); display:grid; grid-template-columns:68px minmax(0,1fr) 32px; gap:6px; align-items:center;';
  row.innerHTML = `
    <input type="number" step="0.5" min="0" inputmode="decimal" class="iqs-cant" placeholder="Cant." value="${escapeHtml(cant)}" style="text-align:center; font-weight:700;" />
    <input type="text" class="iqs-insumo" list="mantInsumosDatalist" placeholder="Insumo (ej. FL14000NN aceite)" value="${escapeHtml(ins)}" oninput="onQuickStockInsumoInput(this)" />
    <button type="button" class="btn btn-sm btn-outline" style="padding:6px 0; text-align:center;" onclick="this.closest('.iqs-row').remove()" title="Quitar fila">✕</button>
    <div style="grid-column:1 / -1; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr); gap:6px;">
      <select class="iqs-camion" style="font-size:12px;">${_buildQuickStockTruckOptions(defCam)}</select>
      <select class="iqs-cat" style="font-size:12px;">
        <option value="ACEITE" ${cat === 'ACEITE' ? 'selected' : ''}>Aceites</option>
        <option value="FILTRO" ${cat === 'FILTRO' ? 'selected' : ''}>Filtros</option>
        <option value="REFRIGERANTE" ${cat === 'REFRIGERANTE' ? 'selected' : ''}>Refrig./AdBlue</option>
        <option value="REPUESTO" ${cat === 'REPUESTO' ? 'selected' : ''}>Repuestos</option>
        <option value="NEUMATICO" ${cat === 'NEUMATICO' ? 'selected' : ''}>Neumáticos</option>
        <option value="OTRO" ${cat === 'OTRO' ? 'selected' : ''}>Otros</option>
      </select>
      <select class="iqs-uni" style="font-size:12px;">
        <option value="UNIDAD" ${uni === 'UNIDAD' ? 'selected' : ''}>Unidad</option>
        <option value="BALDE" ${uni === 'BALDE' ? 'selected' : ''}>Balde</option>
        <option value="BIDON" ${uni === 'BIDON' ? 'selected' : ''}>Bidón</option>
        <option value="JUEGO" ${uni === 'JUEGO' ? 'selected' : ''}>Juego</option>
        <option value="CAJA" ${uni === 'CAJA' ? 'selected' : ''}>Caja</option>
        <option value="TAMBOR" ${uni === 'TAMBOR' ? 'selected' : ''}>Tambor</option>
        <option value="LITRO" ${uni === 'LITRO' ? 'selected' : ''}>Litro</option>
      </select>
    </div>
  `;
  container.appendChild(row);
}

function onQuickStockInsumoInput(inputEl) {
  const row = inputEl.closest('.iqs-row');
  if (!row) return;
  const val = inputEl.value.trim();
  if (val.length < 3) return;
  const { categoria, unidad } = _inferInsumoCatAndUnit(val);
  const catSel = row.querySelector('.iqs-cat');
  const uniSel = row.querySelector('.iqs-uni');
  if (catSel && categoria !== 'OTRO') catSel.value = categoria;
  if (uniSel) uniSel.value = unidad;
}

function parseQuickStockText() {
  const raw = (document.getElementById('iqsPasteText')?.value || '').trim();
  if (!raw) {
    showToast('Pega primero tu lista de insumos.', 'err');
    return;
  }

  const ownPats = _getOwnPatentesList().map((p) => p.toUpperCase());
  let currentCam = document.getElementById('iqsCamionDefault')?.value || 'GENERAL';
  const parsed = [];

  raw.split(/\r?\n/).forEach((lineRaw) => {
    const line = lineRaw.trim();
    if (!line) return;

    const cleanUpper = line.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanUpper === 'GENERAL' || cleanUpper === 'BODEGAGENERAL' || cleanUpper === 'BODEGA') {
      currentCam = 'GENERAL';
      return;
    }
    if (ownPats.includes(cleanUpper)) {
      currentCam = cleanUpper;
      return;
    }
    if (/^[A-Z]{2,4}\d{2,4}$/.test(cleanUpper) && line.split(/\s+/).length === 1) {
      currentCam = cleanUpper;
      return;
    }

    const m = line.match(/^(\d+(?:[.,]\d+)?)\s*(?:x\s*)?(.*)$/i);
    if (!m) return;
    const cant = Number(m[1].replace(',', '.'));
    if (isNaN(cant)) return;

    let rest = (m[2] || '').trim();
    const { categoria, unidad } = _inferInsumoCatAndUnit(rest, line);

    rest = rest
      .replace(/^(?:baldes?|bidon(?:es)?|juegos?|cajas?|tambores?|litros?|unidades?)\s+/i, '')
      .replace(/^de\s+/i, '')
      .replace(/^de(?=[A-Z0-9]{2,})/i, '')
      .trim();

    if (!rest) return;

    const matched = _matchExistingInsumoByCode(currentCam, rest);
    const finalName = matched ? matched.insumo : rest.charAt(0).toUpperCase() + rest.slice(1);
    const finalCat = matched ? _normInsumoCatClient(matched.categoria) : categoria;
    const finalUni = matched ? matched.unidad : unidad;

    parsed.push({
      camion: currentCam,
      cantidad: cant,
      insumo: finalName,
      categoria: finalCat,
      unidad: finalUni
    });
  });

  if (!parsed.length) {
    showToast('No se reconocieron líneas con cantidad (ej. "2 de FL14000NN aceite").', 'err');
    return;
  }

  const container = document.getElementById('iqsRowsContainer');
  if (container) {
    // Limpia filas vacías antes de agregar las parseadas
    Array.from(container.querySelectorAll('.iqs-row')).forEach((r) => {
      const insVal = (r.querySelector('.iqs-insumo')?.value || '').trim();
      if (!insVal) r.remove();
    });
    parsed.forEach((p) => addQuickStockRow(p));
  }
  toggleQuickStockPasteBox(false);
  showToast(`✅ ${parsed.length} insumo(s) cargados. Revisa y guarda.`, 'ok');
}

async function submitQuickStockBatch() {
  const rows = Array.from(document.querySelectorAll('#iqsRowsContainer .iqs-row'));
  const items = [];
  for (const r of rows) {
    const insumo = (r.querySelector('.iqs-insumo')?.value || '').trim();
    const rawCant = r.querySelector('.iqs-cant')?.value;
    if (!insumo) continue;
    const cantidad = rawCant === '' || rawCant === undefined ? NaN : Number(rawCant);
    if (isNaN(cantidad) || cantidad < 0) {
      showToast(`Indica una cantidad válida (0 o mayor) para "${insumo}".`, 'err');
      return;
    }
    const unidad = r.querySelector('.iqs-uni')?.value || 'UNIDAD';
    const lpu = unidad === 'BALDE' ? 20 : unidad === 'BIDON' ? 4 : unidad === 'TAMBOR' ? 200 : unidad === 'LITRO' ? 1 : 0;
    items.push({
      camion: r.querySelector('.iqs-camion')?.value || 'GENERAL',
      insumo,
      categoria: r.querySelector('.iqs-cat')?.value || 'OTRO',
      unidad,
      litros_por_unidad: lpu,
      cantidad
    });
  }

  if (!items.length) {
    showToast('Agrega al menos un insumo con su cantidad.', 'err');
    return;
  }

  showLoader(`Fijando stock de ${items.length} insumo(s)...`);
  try {
    const res = await apiCall('save_insumos_stock_batch', {
      camion_default: document.getElementById('iqsCamionDefault')?.value || 'GENERAL',
      items
    });
    closeModal('insQuickStockModal');
    showToast(`✅ Inventario actualizado (${res.updated_count || items.length} insumo(s)).`, 'ok');
    await loadInsumosDashboard(false);
    if (state.maint.dashboard) loadMaintDashboard(false);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}

function openOilBaselineModal(prefillCamion = '') {
  populateMaintTruckSelects();
  const sel = document.getElementById('mobCamion');
  if (sel && prefillCamion && Array.from(sel.options).some((o) => o.value === prefillCamion)) {
    sel.value = prefillCamion;
  } else if (sel && state.maint.selectedTruck && state.maint.selectedTruck !== 'ALL') {
    sel.value = state.maint.selectedTruck;
  }
  prefillOilBaselineModal();
  document.getElementById('maintOilBaselineModal').classList.add('open');
}

function prefillOilBaselineModal() {
  const cam = document.getElementById('mobCamion')?.value || '';
  const dash = state.maint.dashboard;
  const info = dash && (dash.trucks_summary || []).find((t) => t.patente === cam);
  document.getElementById('mobFecha').value = info && info.ultimo_cambio_fecha ? info.ultimo_cambio_fecha : todayIso();
  document.getElementById('mobViajesInit').value = info ? String(info.viajes_iniciales_base || 0) : '0';
  document.getElementById('mobMetaViajes').value = info ? String(info.meta_viajes || 60) : '60';
}

async function submitMaintOilBaseline() {
  const camion = document.getElementById('mobCamion')?.value || '';
  if (!camion) return;
  showLoader('Guardando base de cambio de aceite...');
  try {
    await apiCall('save_maint_oil_baseline', {
      camion,
      fecha_ultimo_cambio: document.getElementById('mobFecha')?.value || '',
      viajes_iniciales: Number(document.getElementById('mobViajesInit')?.value) || 0,
      meta_viajes: Number(document.getElementById('mobMetaViajes')?.value) || 60
    });
    closeModal('maintOilBaselineModal');
    showToast(`✅ Base de aceite actualizada para ${camion}.`, 'ok');
    await loadMaintDashboard(false);
    if (state.insumos.dashboard) loadInsumosDashboard(false);
  } catch (err) {
    showToast(err.message, 'err');
  } finally {
    hideLoader();
  }
}


/* ---------- DOCUMENTOS LEGALES DE FLOTA (PERMISO · SOAP · REV. TÉCNICA · GASES) ---------- */

const MANT_DOC_LABELS = {
  PERMISO_CIRCULACION: '🏛️ Permiso de Circulación',
  SOAP: '🛡️ SOAP',
  REVISION_TECNICA: '🔍 Revisión Técnica',
  GASES: '💨 Certificado Gases'
};

function selectMaintDocsEquipType(eqType) {
  state.maint.docsEquipType = eqType || 'ALL';
  state.maint.docsTruck = 'ALL';
  document.querySelectorAll('#mantDocsEquipFilter .chip').forEach((b) => {
    b.classList.toggle('active', b.dataset.eq === state.maint.docsEquipType);
  });
  renderMaintDocsLegalList();
}

function selectMaintDocsTruckChip(pat) {
  state.maint.docsTruck = pat;
  renderMaintDocsLegalList();
}

async function openMaintDocFolderDrive(patOverride = '') {
  const pat = patOverride || (state.maint.docsTruck !== 'ALL' ? state.maint.docsTruck : 'GENERAL');
  showLoader('Abriendo carpeta en Google Drive...');
  try {
    const res = await apiCall('get_maint_doc_folder', { camion: pat });
    if (res && res.folder_url) {
      window.open(res.folder_url, '_blank', 'noopener');
    } else {
      showToast('No se obtuvo el enlace de la carpeta en Drive.', 'err');
    }
  } catch (err) {
    showToast(err.message || 'Error al abrir carpeta Drive.', 'err');
  } finally {
    hideLoader();
  }
}

function onMdlCamionChange() {
  const cam = document.getElementById('mdlCamion')?.value || '';
  const isTrailer = _getEquipoType(cam) === 'SEMIRREMOLQUE';
  const tipoSel = document.getElementById('mdlTipo');
  if (!tipoSel) return;
  Array.from(tipoSel.options).forEach((opt) => {
    if (opt.value === 'GASES') {
      opt.hidden = isTrailer;
      opt.disabled = isTrailer;
    }
  });
  if (isTrailer && tipoSel.value === 'GASES') {
    tipoSel.value = 'REVISION_TECNICA';
  }
}

function renderMaintDocsLegalList() {
  const chipsEl = document.getElementById('mantDocsTruckChips');
  const listEl = document.getElementById('mantDocsLegalList');
  const dash = state.maint.dashboard;
  if (!listEl) return;

  const eqFilter = state.maint.docsEquipType || 'ALL';
  const allPats = _getOwnPatentesList(eqFilter);
  const sel = state.maint.docsTruck || 'ALL';
  if (chipsEl) {
    chipsEl.innerHTML =
      `<button type="button" class="chip ${sel === 'ALL' ? 'active' : ''}" onclick="selectMaintDocsTruckChip('ALL')">Todos (${allPats.length})</button>` +
      allPats.map((p) => {
        const lvl = _getTruckAlertLevel(p, ['DOCUMENTO']);
        const alertCls = lvl === 'ROJO' ? 'chip-alert-rojo' : lvl === 'AMARILLO' ? 'chip-alert-amarillo' : '';
        const dot = lvl === 'ROJO' ? '🔴 ' : lvl === 'AMARILLO' ? '🟡 ' : '';
        return `<button type="button" class="chip ${alertCls} ${sel === p ? 'active' : ''}" onclick="selectMaintDocsTruckChip('${escapeHtml(p)}')">${dot}${escapeHtml(p)}</button>`;
      }).join('');
  }

  if (!dash) {
    listEl.innerHTML = '<p class="muted">Sin datos cargados.</p>';
    return;
  }

  const docs = (dash.docs_legales || []).filter((d) => {
    const dType = d.tipo_equipo || _getEquipoType(d.camion);
    if (eqFilter !== 'ALL' && dType !== eqFilter) return false;
    if (sel !== 'ALL' && d.camion !== sel) return false;
    return true;
  });
  if (!docs.length) {
    listEl.innerHTML = '<p class="muted">No hay documentos legales registrados para esta selección.</p>';
    return;
  }

  const canEdit = hasPerm('mant_editar') || hasPerm('mant_registrar');
  listEl.innerHTML = docs
    .map((d) => {
      const cls = d.estado === 'ROJO' ? 'rojo' : d.estado === 'AMARILLO' ? 'amarillo' : '';
      const badgeCls = d.estado === 'ROJO' ? 'badge-rojo' : d.estado === 'AMARILLO' ? 'badge-amarillo' : 'badge-ok';
      const lbl = MANT_DOC_LABELS[d.tipo_documento] || d.tipo_documento;
      const statusTxt = d.dias_restantes === null
        ? 'Sin vencimiento'
        : d.dias_restantes < 0
        ? `Vencido hace ${Math.abs(d.dias_restantes)} d`
        : d.dias_restantes === 0
        ? 'Vence hoy'
        : `Vence en ${d.dias_restantes} d`;

      const prefillArg = encodeURIComponent(JSON.stringify(d));
      return `
        <div class="maint-stock-row ${cls}">
          <div style="min-width:0;">
            <div style="font-weight:700; font-size:13.5px;">
              ${escapeHtml(lbl)} <span class="badge badge-info">${escapeHtml(d.camion)}</span>
            </div>
            <div class="small muted">
              Vence: <b>${escapeHtml(_formatDateCl(d.fecha_vencimiento))}</b>${d.entidad ? ' · ' + escapeHtml(d.entidad) : ''}
            </div>
            <div class="small muted">
              ${d.numero_folio ? escapeHtml(d.numero_folio) : ''}${d.monto > 0 ? ' · ' + formatCLP(d.monto) : ''}
            </div>
          </div>
          <div style="text-align:right; flex-shrink:0;">
            <span class="badge ${badgeCls}">${escapeHtml(statusTxt)}</span>
            <div style="margin-top:4px; display:flex; gap:4px; justify-content:flex-end;">
              ${d.link_drive ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(d.link_drive)}" target="_blank" rel="noopener">📎</a>` : ''}
              ${canEdit ? `<button type="button" class="btn btn-sm btn-outline" onclick="openMaintDocLegalModal(JSON.parse(decodeURIComponent('${prefillArg}')))">✏️</button>` : ''}
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

function openMaintDocLegalModal(prefill = null) {
  populateMaintTruckSelects();
  document.getElementById('mdlId').value = prefill ? (prefill.id || '') : '';
  document.getElementById('mdlCamion').value = prefill && prefill.camion ? prefill.camion : (state.maint.docsTruck !== 'ALL' ? state.maint.docsTruck : _getOwnPatentesList()[0]);
  onMdlCamionChange();
  document.getElementById('mdlTipo').value = prefill && prefill.tipo_documento ? prefill.tipo_documento : 'REVISION_TECNICA';
  document.getElementById('mdlEmision').value = prefill ? (prefill.fecha_emision || '') : todayIso();
  document.getElementById('mdlVencimiento').value = prefill ? (prefill.fecha_vencimiento || '') : '';
  document.getElementById('mdlEntidad').value = prefill ? (prefill.entidad || '') : '';
  document.getElementById('mdlNumero').value = prefill ? (prefill.numero_folio || '') : '';
  document.getElementById('mdlMonto').value = prefill && prefill.monto ? String(prefill.monto) : '';
  document.getElementById('mdlNota').value = prefill ? (prefill.nota || '') : '';
  const fInp = document.getElementById('mdlFileInput');
  if (fInp) fInp.value = '';
  document.getElementById('maintDocLegalModal').classList.add('open');
}

async function submitMaintDocLegal() {
  const camion = document.getElementById('mdlCamion')?.value || '';
  const tipo = document.getElementById('mdlTipo')?.value || '';
  const venc = document.getElementById('mdlVencimiento')?.value || '';
  if (!camion || !tipo || !venc) {
    showToast('Completa Patente, Tipo y Fecha de Vencimiento.', 'err');
    return;
  }

  let photoPayload = null;
  const fInp = document.getElementById('mdlFileInput');
  const file = fInp && fInp.files && fInp.files[0];

  showLoader('Guardando documento legal...');
  try {
    if (file) {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (isPdf) {
        const base64 = await readFileAsBase64(file);
        photoPayload = { name: file.name, base64, mimeType: 'application/pdf' };
      } else {
        const comp = await compressImage(file, 1800, 0.84);
        photoPayload = { name: file.name, base64: comp.base64, mimeType: 'image/jpeg' };
      }
    }

    await apiCall('save_maint_doc_legal', {
      id: document.getElementById('mdlId')?.value || '',
      camion,
      tipo_documento: tipo,
      fecha_emision: document.getElementById('mdlEmision')?.value || '',
      fecha_vencimiento: venc,
      entidad: (document.getElementById('mdlEntidad')?.value || '').trim(),
      numero_folio: (document.getElementById('mdlNumero')?.value || '').trim(),
      monto: Number(document.getElementById('mdlMonto')?.value) || 0,
      nota: (document.getElementById('mdlNota')?.value || '').trim(),
      photo: photoPayload
    });
    closeModal('maintDocLegalModal');
    showToast(`✅ Documento guardado para ${camion}.`, 'ok');
    await loadMaintDashboard(false);
  } catch (err) {
    showToast(err.message || 'Error al guardar documento.', 'err');
  } finally {
    hideLoader();
  }
}

/* ============================================================================
 * MÓDULO 5: FLUJO DE CAJA Y PAGOS POR CUBRIR (EXCLUSIVO ADMIN)
 * ============================================================================ */

const FLUJO_CAT_META = {
  PETROLEO:  { ico: '⛽', lbl: 'Petróleo' },
  CHEQUE:    { ico: '🧾', lbl: 'Cheque / Repuestos' },
  CREDITO:   { ico: '🏦', lbl: 'Crédito' },
  TARJETA:   { ico: '💳', lbl: 'Tarjeta' },
  TERCERO:   { ico: '🤝', lbl: 'Tercero / Socio' },
  IMPUESTOS: { ico: '🏛️', lbl: 'Impuestos' },
  CHOFERES:  { ico: '👷', lbl: 'Choferes' },
  OTRO:      { ico: '📌', lbl: 'Otro' }
};

function _flujoCurrentMonthIso() {
  return todayIso().slice(0, 7);
}

function _flujoFmtMoney(num) {
  const n = Math.round(Number(num) || 0);
  const abs = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-$' : '$') + abs;
}

function _flujoFmtDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

function _flujoFmtTimestamp(ts) {
  const m = String(ts || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2}))?/);
  if (!m) return '';
  return `${m[3]}/${m[2]}${m[4] ? ' ' + m[4] : ''}`;
}

async function loadFlujoDashboard(showOverlay = true) {
  if (!state.connected || !isAdmin()) return;
  const monthInp = document.getElementById('flujoMonthInput');
  let m = (state.flujo.month || (monthInp && monthInp.value) || _flujoCurrentMonthIso()).trim();
  if (!/^\d{4}-\d{2}$/.test(m)) m = _flujoCurrentMonthIso();
  state.flujo.month = m;
  if (monthInp) monthInp.value = m;

  if (showOverlay) showLoader('Cargando Flujo de Caja...');
  try {
    const data = await apiCall('get_flujo_caja_dashboard', { month_filter: m });
    state.flujo.dashboard = data;
    state.flujo.month = data.month || m;
    if (monthInp) monthInp.value = state.flujo.month;
    state.flujo.plantillaDraft = Array.isArray(data.plantilla)
      ? data.plantilla.map((x) => ({ ...x }))
      : [];
    state.flujo.limit = 10;
    renderFlujoBalance();
    renderFlujoPagosList();
    renderFlujoPlantilla();
  } catch (err) {
    showToast(err.message || 'No se pudo cargar Flujo de Caja.', 'err');
  } finally {
    if (showOverlay) hideLoader();
  }
}

function onFlujoMonthChange() {
  const inp = document.getElementById('flujoMonthInput');
  if (!inp || !/^\d{4}-\d{2}$/.test(inp.value)) return;
  state.flujo.month = inp.value;
  loadFlujoDashboard(true);
}

function shiftFlujoMonth(delta) {
  const cur = state.flujo.month || _flujoCurrentMonthIso();
  const [yStr, mStr] = cur.split('-');
  const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
  const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  state.flujo.month = next;
  const inp = document.getElementById('flujoMonthInput');
  if (inp) inp.value = next;
  loadFlujoDashboard(true);
}

function renderFlujoBalance() {
  const box = document.getElementById('flujoBalanceCard');
  const dash = state.flujo.dashboard;
  if (!box || !dash || !dash.resumen) return;
  const r = dash.resumen;

  const factParts = [];
  if (r.facturas_atrasadas_count > 0) {
    factParts.push(`${r.facturas_atrasadas_count} mes(es) ant.`);
  }
  if (r.facturas_mes_count > 0) {
    factParts.push(`${r.facturas_mes_count} vencen este mes`);
  }
  const factSub = factParts.length
    ? `${factParts.join(' · ')} — toca para ver detalle`
    : 'Sin facturas impagas por vencer este mes';
  const futNote = r.facturas_futuras_count > 0
    ? `<div class="flujo-bal-sub">Meses siguientes: ${_flujoFmtMoney(r.facturas_futuras_total)} (${r.facturas_futuras_count} fact.)</div>`
    : '';

  const bankUpd = r.saldo_banco_updated
    ? `Actualizado ${_flujoFmtTimestamp(r.saldo_banco_updated)} — toca para editar`
    : 'Toca para ingresar tu saldo bancario actual';

  const pagSubParts = [`${r.pendientes_count} pendiente(s)`];
  if (r.total_pagado_mes > 0) pagSubParts.push(`Ya pagado: ${_flujoFmtMoney(r.total_pagado_mes)}`);
  if (r.sin_monto_count > 0) pagSubParts.push(`⚠ ${r.sin_monto_count} sin monto`);

  const saldoClass = r.saldo_mes >= 0 ? 'pos' : 'neg';

  box.innerHTML = `
    <div class="flujo-bal-row clickable" onclick="openFlujoFacturasModal()">
      <div class="flujo-bal-lbl">
        <div>📥 FACTURAS POR COBRAR</div>
        <div class="flujo-bal-sub">${escapeHtml(factSub)}</div>
        ${futNote}
      </div>
      <div class="flujo-bal-val" style="color:var(--primary);">${_flujoFmtMoney(r.facturas_por_cobrar)}</div>
    </div>

    <div class="flujo-bal-row clickable" onclick="openFlujoBancoModal()">
      <div class="flujo-bal-lbl">
        <div>🏦 SALDO BANCO <span class="badge badge-info" style="font-size:10px; margin-left:4px;">✏️ Editar</span></div>
        <div class="flujo-bal-sub">${escapeHtml(bankUpd)}</div>
      </div>
      <div class="flujo-bal-val" style="color:var(--green);">${_flujoFmtMoney(r.saldo_banco)}</div>
    </div>

    <div class="flujo-bal-row">
      <div class="flujo-bal-lbl">
        <div>📤 TOTAL A PAGAR</div>
        <div class="flujo-bal-sub">${escapeHtml(pagSubParts.join(' · '))}</div>
      </div>
      <div class="flujo-bal-val" style="color:var(--yellow);">− ${_flujoFmtMoney(r.total_por_pagar)}</div>
    </div>

    <div class="flujo-bal-total">
      <div>
        <div style="font-size:13px; font-weight:800; letter-spacing:0.3px;">SALDO MES</div>
        <div class="flujo-bal-sub">${r.saldo_mes >= 0 ? 'Proyección a favor' : 'Falta cubrir caja'}</div>
      </div>
      <div class="flujo-bal-total-val ${saldoClass}">${_flujoFmtMoney(r.saldo_mes)}</div>
    </div>
  `;
}

function selectFlujoFilter(filterKey) {
  state.flujo.filter = filterKey;
  state.flujo.limit = 10;
  document.querySelectorAll('#flujoFilterChips .chip').forEach((c) => {
    c.classList.toggle('active', c.dataset.filter === filterKey);
  });
  renderFlujoPagosList();
}

function toggleFlujoItemExpand(itemId) {
  if (state.flujo.expanded.has(itemId)) state.flujo.expanded.delete(itemId);
  else state.flujo.expanded.add(itemId);
  renderFlujoPagosList();
}

function showMoreFlujoItems() {
  state.flujo.limit += 10;
  renderFlujoPagosList();
}

function renderFlujoPagosList() {
  const container = document.getElementById('flujoPagosList');
  const badge = document.getElementById('flujoListCountBadge');
  const dash = state.flujo.dashboard;
  if (!container) return;
  if (!dash || !Array.isArray(dash.items)) {
    container.innerHTML = '<p class="muted">Presiona actualizar para cargar tus pagos.</p>';
    return;
  }

  const filter = state.flujo.filter || 'PENDIENTE';
  const q = (document.getElementById('flujoSearchInput')?.value || '').trim().toLowerCase();

  const filtered = dash.items.filter((it) => {
    if (filter === 'PENDIENTE' && it.estado !== 'PENDIENTE') return false;
    if (filter === 'PAGADO' && it.estado !== 'PAGADO') return false;
    if (filter === 'URGENTE') {
      if (it.estado !== 'PENDIENTE') return false;
      if (it.dias_para_vencer === null || it.dias_para_vencer > 5) return false;
    }
    if (filter === 'PETROLEO' && it.origen !== 'COMBUSTIBLE') return false;
    if (filter === 'CHEQUE' && it.categoria !== 'CHEQUE' && it.categoria !== 'CREDITO' && it.medio_pago !== 'CHEQUE') return false;

    if (q) {
      const hay = [it.concepto, it.categoria, it.numero_doc, it.nota, it.medio_pago, _flujoFmtDate(it.fecha_cobro)]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (badge) badge.textContent = `${filtered.length} ítem${filtered.length === 1 ? '' : 's'}`;

  if (!filtered.length) {
    container.innerHTML = `<p class="muted" style="margin:8px 0;">No hay pagos en esta vista.</p>`;
    return;
  }

  const visible = filtered.slice(0, state.flujo.limit);
  let html = '';

  visible.forEach((it) => {
    const isPaid = it.estado === 'PAGADO';
    const isExp = state.flujo.expanded.has(it.id);
    const cat = FLUJO_CAT_META[it.categoria] || FLUJO_CAT_META.OTRO;
    const isFuel = it.origen === 'COMBUSTIBLE';
    const isChofer = it.origen === 'CHOFERES';

    let cardCls = 'flujo-item-card';
    let dateBadge = '';
    if (isPaid) {
      cardCls += ' pagado';
      dateBadge = `<span class="badge badge-ok">✅ Pagado${it.fecha_pago ? ' ' + _flujoFmtDate(it.fecha_pago) : ''}</span>`;
    } else if (it.fecha_cobro) {
      const fStr = _flujoFmtDate(it.fecha_cobro);
      if (it.dias_para_vencer !== null && it.dias_para_vencer < 0) {
        cardCls += ' vencido';
        dateBadge = `<span class="badge badge-rojo">🔴 Vencido ${fStr} (${Math.abs(it.dias_para_vencer)}d)</span>`;
      } else if (it.dias_para_vencer !== null && it.dias_para_vencer === 0) {
        cardCls += ' proximo';
        dateBadge = `<span class="badge badge-warn">🟡 Hoy ${fStr}</span>`;
      } else if (it.dias_para_vencer !== null && it.dias_para_vencer <= 5) {
        cardCls += ' proximo';
        dateBadge = `<span class="badge badge-warn">🟡 ${fStr} (${it.dias_para_vencer}d)</span>`;
      } else {
        dateBadge = `<span class="badge badge-info">📅 ${fStr}</span>`;
      }
    } else {
      dateBadge = `<span class="badge">⚪ Sin fecha</span>`;
    }

    const atrasadoBadge = it.es_atrasado_mes_ant
      ? `<span class="badge badge-rojo">⏮ Mes ant.</span>`
      : '';
    const amountHtml = it.monto > 0
      ? _flujoFmtMoney(it.monto)
      : `<span style="color:var(--muted); font-size:12px; font-weight:600;">Por definir</span>`;

    const safeId = escapeHtml(it.id).replace(/'/g, "\\'");

    html += `
      <div class="${cardCls}">
        <div class="flujo-item-head" onclick="toggleFlujoItemExpand('${safeId}')">
          <div class="flujo-item-main">
            <div class="flujo-item-title">${escapeHtml(it.concepto)}</div>
            <div class="flujo-item-meta">
              <span class="badge">${cat.ico} ${escapeHtml(cat.lbl)}</span>
              ${dateBadge}
              ${atrasadoBadge}
            </div>
          </div>
          <div class="flujo-item-right">
            <div class="flujo-item-amount">${amountHtml}</div>
            ${isChofer ? `
              <span class="badge badge-ok" title="Sincronizado desde Choferes y Quincenas">👷</span>
            ` : `
              <button type="button"
                class="flujo-pay-btn ${isPaid ? 'paid' : ''}"
                title="${isPaid ? 'Marcar como pendiente' : 'Marcar como pagado'}"
                onclick="event.stopPropagation(); toggleFlujoPago('${safeId}')">
                ${isPaid ? '↩️' : '✅'}
              </button>
            `}
          </div>
        </div>
        ${isExp ? `
          <div class="flujo-item-body">
            <div style="display:flex; flex-direction:column; gap:4px; margin-bottom:10px;">
              <div><span class="muted">Medio:</span> <b>${escapeHtml(it.medio_pago || '-')}</b>${it.numero_doc ? ` · <span class="muted">Doc/Cheque:</span> <b>${escapeHtml(it.numero_doc)}</b>` : ''}</div>
              ${it.nota ? `<div><span class="muted">Nota:</span> ${escapeHtml(it.nota)}</div>` : ''}
              ${isFuel ? `<div class="small muted">⚡ Sincronizado con <b>Combustible</b>: marcarlo pagado aquí actualiza también la guía/factura en Combustible.</div>` : ''}
              ${isChofer ? `<div class="small muted">⚡ Sincronizado automáticamente desde <b>Módulo 3: Choferes y Quincenas</b> (sin duplicar en Flujo de Caja).${it.link_comprobante ? ` · <a href="${escapeHtml(it.link_comprobante)}" target="_blank" style="color:#93c5fd;">Ver comprobante</a>` : ''}</div>` : ''}
            </div>
            ${isChofer ? `
              <div class="btn-row">
                <button type="button" class="btn btn-sm btn-outline" style="flex:1;" onclick="openModule('choferes')">👷 Abrir Choferes y Quincenas</button>
              </div>
            ` : `
              <div class="btn-row">
                <button type="button" class="btn btn-sm ${isPaid ? 'btn-outline' : 'btn-success'}" style="flex:1;" onclick="toggleFlujoPago('${safeId}')">
                  ${isPaid ? '↩️ Volver a Pendiente' : '✅ Marcar Pagado'}
                </button>
                ${!isFuel ? `
                  <button type="button" class="btn btn-sm btn-outline" onclick="openFlujoPagoModal('${safeId}')">✏️ Editar</button>
                  <button type="button" class="btn btn-sm btn-danger" onclick="deleteFlujoPagoItem('${safeId}')">🗑️</button>
                ` : ''}
              </div>
            `}
          </div>
        ` : ''}
      </div>
    `;
  });

  if (filtered.length > visible.length) {
    html += `
      <button type="button" class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreFlujoItems()">
        Mostrar más (${filtered.length - visible.length} restantes)
      </button>
    `;
  }

  container.innerHTML = html;
}

/* ---------- MODALES: SALDO BANCO, FACTURAS POR COBRAR, CREAR/EDITAR PAGO ---------- */

function openFlujoBancoModal() {
  const cur = state.flujo.dashboard?.resumen?.saldo_banco || 0;
  const inp = document.getElementById('fbSaldoInput');
  if (inp) inp.value = cur || '';
  document.getElementById('flujoBancoModal').classList.add('open');
  if (inp) setTimeout(() => inp.focus(), 120);
}

async function submitFlujoSaldoBanco() {
  const val = Number(document.getElementById('fbSaldoInput')?.value || 0);
  if (isNaN(val)) {
    showToast('Ingresa un monto válido.', 'err');
    return;
  }
  showLoader('Actualizando saldo banco...');
  try {
    const res = await apiCall('save_flujo_saldo_banco', { saldo_banco: Math.round(val) });
    closeModal('flujoBancoModal');
    if (state.flujo.dashboard && state.flujo.dashboard.resumen) {
      const r = state.flujo.dashboard.resumen;
      r.saldo_banco = res.saldo_banco;
      r.saldo_banco_updated = res.saldo_banco_updated;
      r.saldo_mes = r.facturas_por_cobrar + r.saldo_banco - r.total_por_pagar;
      renderFlujoBalance();
    } else {
      await loadFlujoDashboard(false);
    }
    showToast('✅ Saldo banco actualizado.', 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo guardar el saldo.', 'err');
  } finally {
    hideLoader();
  }
}

function openFlujoFacturasModal() {
  const dash = state.flujo.dashboard;
  if (!dash) return;
  const list = dash.facturas_por_cobrar || [];
  const sub = document.getElementById('flujoFacturasModalSub');
  const box = document.getElementById('flujoFacturasModalList');

  if (sub) {
    sub.textContent = `Incluye ${list.length} factura(s) impaga(s) que vencen en ${dash.month} o meses anteriores — Total c/IVA: ${_flujoFmtMoney(dash.resumen.facturas_por_cobrar)}.`;
  }
  if (box) {
    if (!list.length) {
      box.innerHTML = '<p class="muted" style="margin:6px 0;">No hay facturas impagas vencidas o por vencer en este mes.</p>';
    } else {
      box.innerHTML = list.map((f) => {
        const vStr = _flujoFmtDate(f.fecha_vencimiento) || _flujoFmtDate(f.fecha_factura) || '-';
        const bCls = f.es_mes_anterior || (f.dias_para_vencer !== null && f.dias_para_vencer < 0)
          ? 'badge-rojo'
          : 'badge-warn';
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 10px; border-radius:10px; background:#0b1220; border:1px solid var(--border);">
            <div style="min-width:0;">
              <div style="font-weight:700; font-size:13.5px;">Fact. ${escapeHtml(f.numero_factura)} — ${escapeHtml(f.cliente)}</div>
              <div class="small muted" style="margin-top:2px;">
                <span class="badge ${bCls}" style="font-size:10.5px;">Vence ${escapeHtml(vStr)}</span>
                ${f.nota_cobranza ? ` · ${escapeHtml(f.nota_cobranza)}` : ''}
              </div>
            </div>
            <div style="font-weight:800; font-size:14px; white-space:nowrap;">${_flujoFmtMoney(f.total_iva)}</div>
          </div>
        `;
      }).join('');
    }
  }
  document.getElementById('flujoFacturasModal').classList.add('open');
}

function openFlujoPagoModal(editId = '') {
  const isEdit = Boolean(editId);
  const item = isEdit
    ? (state.flujo.dashboard?.items || []).find((x) => x.id === editId && x.origen === 'MANUAL')
    : null;

  document.getElementById('flujoPagoModalTitle').textContent = isEdit ? 'Editar Pago' : 'Agregar Pago / Cheque';
  document.getElementById('fpId').value = item ? item.id : '';
  document.getElementById('fpConcepto').value = item ? item.concepto : '';
  document.getElementById('fpCategoria').value = item ? item.categoria : 'CHEQUE';
  document.getElementById('fpMonto').value = item ? item.monto : '';
  document.getElementById('fpFechaCobro').value = item ? (item.fecha_cobro || '') : todayIso();
  document.getElementById('fpMedioPago').value = item ? (item.medio_pago || 'TRANSFERENCIA') : 'CHEQUE';
  document.getElementById('fpNumeroDoc').value = item ? (item.numero_doc || '') : '';
  document.getElementById('fpNota').value = item ? (item.nota || '') : '';
  document.getElementById('fpCuotas').value = 1;

  const cuotasWrap = document.getElementById('fpCuotasWrap');
  const cuotasHint = document.getElementById('fpCuotasHint');
  if (cuotasWrap) cuotasWrap.style.display = isEdit ? 'none' : 'flex';
  if (cuotasHint) cuotasHint.style.display = isEdit ? 'none' : 'block';

  document.getElementById('flujoPagoModal').classList.add('open');
}

async function submitFlujoPago() {
  const concepto = (document.getElementById('fpConcepto')?.value || '').trim();
  if (!concepto) {
    showToast('Ingresa el concepto o detalle del pago.', 'err');
    return;
  }
  const id = (document.getElementById('fpId')?.value || '').trim();
  const payload = {
    id,
    mes: state.flujo.month || _flujoCurrentMonthIso(),
    concepto,
    categoria: document.getElementById('fpCategoria')?.value || 'OTRO',
    monto: Number(document.getElementById('fpMonto')?.value) || 0,
    fecha_cobro: document.getElementById('fpFechaCobro')?.value || '',
    medio_pago: document.getElementById('fpMedioPago')?.value || 'TRANSFERENCIA',
    numero_doc: (document.getElementById('fpNumeroDoc')?.value || '').trim(),
    nota: (document.getElementById('fpNota')?.value || '').trim(),
    cuotas: id ? 1 : (parseInt(document.getElementById('fpCuotas')?.value, 10) || 1)
  };

  showLoader(id ? 'Guardando cambios...' : 'Registrando pago...');
  try {
    const res = await apiCall('save_flujo_pago', payload);
    closeModal('flujoPagoModal');
    const msg = res.count > 1
      ? `✅ Se crearon ${res.count} cuotas/cheques consecutivos.`
      : (id ? '✅ Pago actualizado.' : '✅ Pago agregado al Flujo de Caja.');
    showToast(msg, 'ok');
    await loadFlujoDashboard(false);
  } catch (err) {
    showToast(err.message || 'Error al guardar el pago.', 'err');
  } finally {
    hideLoader();
  }
}

async function toggleFlujoPago(itemId) {
  const item = (state.flujo.dashboard?.items || []).find((x) => x.id === itemId);
  if (!item) return;
  const nextStatus = item.estado === 'PAGADO' ? 'PENDIENTE' : 'PAGADO';

  showLoader(nextStatus === 'PAGADO' ? 'Marcando como pagado...' : 'Volviendo a pendiente...');
  try {
    await apiCall('toggle_flujo_pago_status', {
      id: item.id,
      origen: item.origen,
      estado: nextStatus,
      purchase_ids: item.purchase_ids || []
    });
    // Si era petróleo, invalidar caché de Combustible para que refleje el nuevo estado
    if (item.origen === 'COMBUSTIBLE') {
      state.fuel.dashboard = null;
    }
    showToast(nextStatus === 'PAGADO' ? `✅ "${item.concepto}" marcado pagado.` : `↩️ "${item.concepto}" vuelto a pendiente.`, 'ok');
    await loadFlujoDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo actualizar el estado.', 'err');
  } finally {
    hideLoader();
  }
}

async function deleteFlujoPagoItem(itemId) {
  const item = (state.flujo.dashboard?.items || []).find((x) => x.id === itemId && x.origen === 'MANUAL');
  if (!item) return;
  if (!confirm(`¿Eliminar "${item.concepto}" (${_flujoFmtMoney(item.monto)}) del Flujo de Caja?`)) return;

  showLoader('Eliminando pago...');
  try {
    await apiCall('delete_flujo_pago', { id: item.id });
    showToast('🗑️ Pago eliminado.', 'ok');
    await loadFlujoDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo eliminar el pago.', 'err');
  } finally {
    hideLoader();
  }
}

async function loadFlujoFijosDelMes() {
  const m = state.flujo.month || _flujoCurrentMonthIso();
  if (!confirm(`¿Cargar tu plantilla de pagos fijos mensuales para ${m}? (No duplica los que ya estén creados en este mes)`)) return;
  showLoader('Cargando pagos fijos del mes...');
  try {
    const res = await apiCall('load_flujo_fijos_mes', { mes: m });
    if (res.added > 0) {
      showToast(`⚡ Se agregaron ${res.added} pago(s) fijo(s) para ${m}.`, 'ok');
    } else {
      showToast(`Todos tus pagos fijos ya estaban cargados en ${m}.`, 'info');
    }
    await loadFlujoDashboard(false);
  } catch (err) {
    showToast(err.message || 'Error al cargar fijos del mes.', 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- PLANTILLA DE FIJOS MENSUALES ---------- */

function renderFlujoPlantilla() {
  const box = document.getElementById('flujoPlantillaList');
  if (!box) return;
  const list = state.flujo.plantillaDraft || [];
  if (!list.length) {
    box.innerHTML = '<p class="muted">Sin pagos fijos configurados. Toca "➕ Agregar" para crear uno.</p>';
    return;
  }

  box.innerHTML = list.map((it, idx) => `
    <div class="flujo-tpl-row">
      <div class="field full">
        <label>Concepto</label>
        <input type="text" value="${escapeHtml(it.concepto || '')}" placeholder="Ej. Crédito camión" oninput="updateFlujoTplField(${idx}, 'concepto', this.value)" />
      </div>
      <div class="field">
        <label>Categoría</label>
        <select onchange="updateFlujoTplField(${idx}, 'categoria', this.value)">
          ${['CREDITO', 'TARJETA', 'CHEQUE', 'TERCERO', 'IMPUESTOS', 'CHOFERES', 'OTRO'].map((k) => {
            const m = FLUJO_CAT_META[k];
            return `<option value="${k}" ${it.categoria === k ? 'selected' : ''}>${m.ico} ${m.lbl}</option>`;
          }).join('')}
        </select>
      </div>
      <div class="field">
        <label>Día cobro (1-31)</label>
        <input type="number" inputmode="numeric" min="0" max="31" value="${it.dia_cobro || ''}" placeholder="Ej. 10" oninput="updateFlujoTplField(${idx}, 'dia_cobro', parseInt(this.value, 10) || 0)" />
      </div>
      <div class="field">
        <label>Monto ref. (0 = por definir)</label>
        <input type="number" inputmode="numeric" value="${it.monto_ref || ''}" placeholder="0" oninput="updateFlujoTplField(${idx}, 'monto_ref', Number(this.value) || 0)" />
      </div>
      <div class="field" style="justify-content:flex-end;">
        <label>&nbsp;</label>
        <button type="button" class="btn btn-sm btn-danger" onclick="removeFlujoPlantillaRow(${idx})">🗑️ Quitar</button>
      </div>
    </div>
  `).join('');
}

function updateFlujoTplField(idx, field, val) {
  if (!state.flujo.plantillaDraft[idx]) return;
  state.flujo.plantillaDraft[idx][field] = val;
}

function addFlujoPlantillaRow() {
  state.flujo.plantillaDraft.push({
    id: 'FIJO-' + Date.now(),
    concepto: '',
    categoria: 'CREDITO',
    dia_cobro: 15,
    monto_ref: 0,
    medio_pago: 'TRANSFERENCIA',
    nota: ''
  });
  renderFlujoPlantilla();
}

function removeFlujoPlantillaRow(idx) {
  state.flujo.plantillaDraft.splice(idx, 1);
  renderFlujoPlantilla();
}

async function saveFlujoPlantilla() {
  const clean = (state.flujo.plantillaDraft || []).filter((x) => String(x.concepto || '').trim());
  showLoader('Guardando plantilla de fijos...');
  try {
    const res = await apiCall('save_flujo_plantilla', { plantilla: clean });
    state.flujo.plantillaDraft = (res.plantilla || []).map((x) => ({ ...x }));
    if (state.flujo.dashboard) state.flujo.dashboard.plantilla = res.plantilla || [];
    renderFlujoPlantilla();
    showToast('✅ Plantilla de pagos fijos guardada.', 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo guardar la plantilla.', 'err');
  } finally {
    hideLoader();
  }
}

/* ==================== BUSCADOR DE GUÍAS Y VIAJES (MÓD. 0.1) ==================== */

function _normSearchGuide(str) {
  return String(str || '').trim().replace(/^0+(?=\d)/, '');
}

function _normSearchCont(str) {
  return String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function _parseBatchSearchTokens(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return [];
  const rawSegments = text.split(/[\r\n,;|]+/);
  const tokens = [];
  const seen = new Set();

  rawSegments.forEach((seg) => {
    const cleanSeg = seg.trim();
    if (!cleanSeg) return;
    // Si el segmento completo parece un contenedor con espacio (ej. "FFAU 345.119-2"), conservarlo junto
    if (/^[A-Za-z]{4}\s*\d{3}\.?\d{3}-?\d$/.test(cleanSeg)) {
      const key = cleanSeg.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        tokens.push(cleanSeg);
      }
      return;
    }
    cleanSeg.split(/\s+/).forEach((part) => {
      const p = part.trim();
      if (!p) return;
      const key = p.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        tokens.push(p);
      }
    });
  });
  return tokens;
}

function _matchTripByBatchToken(trip, rawToken) {
  const tok = String(rawToken || '').trim();
  if (!tok) return false;
  const tokGuide = _normSearchGuide(tok);
  const tokCont = _normSearchCont(tok);
  const tripGuide = _normSearchGuide(trip.numero_guia);
  const tripCont = trip.contenedor_norm || _normSearchCont(trip.contenedor);

  if (tripGuide && tokGuide && tripGuide.toLowerCase() === tokGuide.toLowerCase()) return true;
  if (tripCont && tokCont) {
    if (tripCont === tokCont) return true;
    // Permitir buscar solo los dígitos del contenedor si tiene al menos 6 caracteres
    if (tokCont.length >= 6 && tripCont.includes(tokCont)) return true;
  }
  return false;
}

async function loadSearchTrips(showSuccessToast = false) {
  if (!state.connected) {
    showToast('Primero conéctate en Ajustes.', 'err');
    return;
  }
  if (showSuccessToast) {
    // Al presionar "Actualizar", limpiar búsqueda y filtros para dejar la pantalla en blanco
    state.search.query = '';
    state.search.status = 'ALL';
    state.search.month = 'ALL';
    state.search.batchText = '';
    state.search.batchTokens = [];
    state.search.limit = 10;
    state.search.expanded.clear();
    const inp = document.getElementById('searchTripsInput');
    if (inp) inp.value = '';
    const clr = document.getElementById('btnClearSearchSingle');
    if (clr) clr.style.display = 'none';
    const hint = document.getElementById('searchSingleBatchHint');
    if (hint) {
      hint.style.display = 'none';
      hint.innerHTML = '';
    }
    const ta = document.getElementById('searchBatchTextarea');
    if (ta) ta.value = '';
    document.querySelectorAll('#searchStatusChips .chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.status === 'ALL');
    });
    const mSel = document.getElementById('searchMonthFilter');
    if (mSel) mSel.value = 'ALL';
  }
  showLoader('Cargando registro de viajes...');
  try {
    const res = await apiCall('search_trips', {});
    state.search.trips = Array.isArray(res.viajes) ? res.viajes : [];
    state.search.loaded = true;
    state.search.photosCache = {};
    renderSearchTrips();
    if (state.resumenFlota && state.resumenFlota.initialized) {
      renderResumenFlota();
    }
    if (showSuccessToast) {
      showToast(`✅ ${state.search.trips.length} viaje(s) cargados en el buscador.`, 'ok');
    }
  } catch (err) {
    const c = document.getElementById('searchTripsListContainer');
    if (c) c.innerHTML = `<p class="muted">Error al cargar viajes: ${escapeHtml(err.message || err)}</p>`;
    showToast(err.message || 'No se pudo cargar el buscador.', 'err');
  } finally {
    hideLoader();
  }
}

function setSearchMode(mode) {
  state.search.mode = mode === 'batch' ? 'batch' : 'single';
  state.search.limit = 10;
  const btnS = document.getElementById('btnSearchModeSingle');
  const btnB = document.getElementById('btnSearchModeBatch');
  const boxS = document.getElementById('searchSingleBox');
  const boxB = document.getElementById('searchBatchBox');
  if (btnS) btnS.classList.toggle('active', state.search.mode === 'single');
  if (btnB) btnB.classList.toggle('active', state.search.mode === 'batch');
  if (boxS) boxS.style.display = state.search.mode === 'single' ? 'block' : 'none';
  if (boxB) boxB.style.display = state.search.mode === 'batch' ? 'block' : 'none';
  renderSearchTrips();
}

function setSearchStatusFilter(status) {
  state.search.status = status || 'ALL';
  state.search.limit = 10;
  document.querySelectorAll('#searchStatusChips .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.status === state.search.status);
  });
  renderSearchTrips();
}

function onSearchMonthChange(val) {
  state.search.month = val || 'ALL';
  state.search.limit = 10;
  renderSearchTrips();
}

function onSearchSingleInput(val) {
  state.search.query = String(val || '');
  state.search.limit = 10;
  const clr = document.getElementById('btnClearSearchSingle');
  if (clr) clr.style.display = state.search.query.trim() ? 'inline-flex' : 'none';

  // Detectar si pegó varias guías separadas por coma o espacio
  const hint = document.getElementById('searchSingleBatchHint');
  const possibleTokens = _parseBatchSearchTokens(state.search.query);
  const looksMulti = possibleTokens.length >= 2 && /[,;\n]/.test(state.search.query);
  if (hint) {
    if (looksMulti) {
      hint.style.display = 'block';
      hint.innerHTML = `<button type="button" class="btn btn-sm btn-outline" onclick="switchSingleToBatch()">📋 Detectamos ${possibleTokens.length} guías — Verificar como lote</button>`;
    } else {
      hint.style.display = 'none';
      hint.innerHTML = '';
    }
  }
  renderSearchTrips();
}

function switchSingleToBatch() {
  const txt = state.search.query || '';
  const ta = document.getElementById('searchBatchTextarea');
  if (ta) ta.value = txt;
  state.search.batchText = txt;
  state.search.batchTokens = _parseBatchSearchTokens(txt);
  setSearchMode('batch');
}

function clearSearchSingle() {
  state.search.query = '';
  state.search.limit = 10;
  const inp = document.getElementById('searchTripsInput');
  if (inp) inp.value = '';
  const clr = document.getElementById('btnClearSearchSingle');
  if (clr) clr.style.display = 'none';
  const hint = document.getElementById('searchSingleBatchHint');
  if (hint) {
    hint.style.display = 'none';
    hint.innerHTML = '';
  }
  renderSearchTrips();
}

function runSearchBatch() {
  const ta = document.getElementById('searchBatchTextarea');
  const raw = ta ? ta.value : '';
  state.search.batchText = raw;
  state.search.batchTokens = _parseBatchSearchTokens(raw);
  state.search.limit = 20;
  if (!state.search.batchTokens.length) {
    showToast('Pega al menos una guía o contenedor para verificar.', 'err');
  }
  renderSearchTrips();
}

function clearSearchBatch() {
  state.search.batchText = '';
  state.search.batchTokens = [];
  const ta = document.getElementById('searchBatchTextarea');
  if (ta) ta.value = '';
  renderSearchTrips();
}

function toggleSearchCard(rowNum) {
  const key = String(rowNum);
  if (state.search.expanded.has(key)) state.search.expanded.delete(key);
  else state.search.expanded.add(key);
  renderSearchTrips();
}

function showMoreSearchTrips() {
  state.search.limit = (state.search.limit || 10) + 10;
  renderSearchTrips();
}

function copyMissingSearchTokens() {
  const tokens = state.search.lastMissingTokens || [];
  if (!tokens.length) return;
  const text = tokens.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(`📋 ${tokens.length} guía(s) faltante(s) copiadas.`, 'ok'));
  } else {
    prompt('Copia las guías faltantes:', text);
  }
}

function copySearchTripSummary(rowNum) {
  const t = state.search.trips.find((x) => x.row_num === rowNum);
  if (!t) return;
  const estadoTxt = t.estado === 'FACTURADA'
    ? `Facturada N° ${t.numero_factura} (${_formatDateCl(t.fecha_factura)}) — ${t.pagada ? 'Pagada' : 'Impaga'}`
    : 'Pendiente de facturar';
  const line = `Guía ${t.numero_guia || 'S/N'} | ${t.contenedor || 'S/C'} | ${t.cliente} | Viaje ${_formatDateCl(t.fecha_viaje)} | ${formatCLP(t.valor_neto)} | ${estadoTxt}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(line).then(() => showToast('📋 Resumen copiado.', 'ok'));
  } else {
    prompt('Resumen del viaje:', line);
  }
}

function openEditPendingFromSearch(rowNum) {
  const t = state.search.trips.find((x) => x.row_num === rowNum);
  if (!t) {
    showToast('No se encontró este viaje en el buscador.', 'err');
    return;
  }
  openEditPendingModal(rowNum, t);
}

function _renderSearchTripCardHtml(t, matchedTokenLabel = '') {
  const key = String(t.row_num);
  const isOpen = state.search.expanded.has(key);
  const isFact = t.estado === 'FACTURADA';
  const mainBadge = isFact
    ? `<span class="badge badge-info">✅ Fact. ${escapeHtml(t.numero_factura)}</span>`
    : `<span class="badge badge-amarillo">⏳ Pendiente</span>`;
  const payBadge = isFact
    ? (t.pagada
        ? `<span class="badge badge-verde">🟢 Pagada</span>`
        : `<span class="badge badge-rojo">🔴 Impaga</span>`)
    : '';
  const tokBadge = matchedTokenLabel
    ? `<span class="badge badge-info" style="opacity:0.85;">Match: ${escapeHtml(matchedTokenLabel)}</span>`
    : '';

  const canEditTrip = hasPerm('viajes_editar') || isAdmin();
  const cachedPhotos = state.search.photosCache[t.row_num] || null;
  const hasPhotos = Number(t.fotos_count) > 0 && Array.isArray(t.file_ids) && t.file_ids.length > 0;

  let photosGalleryHtml = '';
  if (cachedPhotos && cachedPhotos.length) {
    photosGalleryHtml = `
      <div class="search-photo-gallery">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="small"><b>📷 Fotos de esta guía (${cachedPhotos.length})</b></span>
          ${cachedPhotos.length > 1 ? `<button type="button" class="btn btn-sm btn-primary" onclick="shareSearchTripPhotos(${t.row_num}, -1)">📤 Compartir todas</button>` : ''}
        </div>
        <div class="search-photo-grid">
          ${cachedPhotos.map((ph, idx) => `
            <div class="search-photo-card">
              <img src="${ph.dataUrl}" alt="${escapeHtml(ph.name)}" onclick="openSearchTripPhotoLightbox(${t.row_num}, ${idx})" />
              <div class="search-photo-card-bar">
                <button type="button" class="btn btn-primary" onclick="shareSearchTripPhotos(${t.row_num}, ${idx})" title="Compartir">📤</button>
                <button type="button" class="btn btn-outline" onclick="downloadSearchTripPhoto(${t.row_num}, ${idx})" title="Descargar">💾</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
      <div class="fuel-hist-summary" onclick="toggleSearchCard(${t.row_num})">
        <div class="fuel-hist-top">
          <div style="min-width:0;">
            <span class="fuel-hist-chev">▸</span>
            <b>Guía ${escapeHtml(t.numero_guia || 'S/N')}</b> · <span>${escapeHtml(t.contenedor || 'Sin contenedor')}</span>
          </div>
          <span class="money">${formatCLP(t.valor_neto)}</span>
        </div>
        <div class="small muted" style="margin-top:3px; padding-left:18px; display:flex; flex-wrap:wrap; align-items:center; gap:5px;">
          <span><b>${escapeHtml(t.cliente)}</b></span>
          <span>· ${_formatDateCl(t.fecha_viaje)}</span>
          ${mainBadge}
          ${payBadge}
          ${tokBadge}
        </div>
      </div>
      <div class="fuel-hist-details" style="padding-top:8px;">
        <div class="search-detail-grid">
          <div class="search-detail-item"><span class="lbl">Nave</span>${escapeHtml(t.nave || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Depósito</span>${escapeHtml(t.deposito || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Fecha devolución</span>${t.fecha_devolucion ? _formatDateCl(t.fecha_devolucion) : '—'}</div>
          <div class="search-detail-item"><span class="lbl">Camión / Chofer</span>${escapeHtml(t.camion || '—')} · ${escapeHtml(t.chofer || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Detalle (Col J)</span>${escapeHtml(t.detalle_col_j || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Adicional (Col L)</span>${escapeHtml(t.detalle_col_l || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Pago chofer (Col O)</span>${escapeHtml(t.pago_chofer || 'NO')}</div>
          <div class="search-detail-item"><span class="lbl">Ubicación Sheets</span>Fila #${t.row_num}${hasPhotos ? ` · <a href="javascript:void(0)" onclick="loadAndViewSearchTripPhotos(${t.row_num})" style="color:#60a5fa; text-decoration:underline;">📷 ${t.fotos_count} foto(s)</a>` : ''}</div>
          ${isFact ? `
            <div class="search-detail-item"><span class="lbl">Factura / Fecha</span>N° ${escapeHtml(t.numero_factura)} · ${_formatDateCl(t.fecha_factura)}</div>
            <div class="search-detail-item"><span class="lbl">Estado cobro</span>${t.pagada ? '🟢 Pagada' : '🔴 Impaga'}${t.cobranza_nota ? ` (${escapeHtml(t.cobranza_nota)})` : ''}</div>
          ` : ''}
        </div>
        ${photosGalleryHtml}
        <div class="btn-row" style="margin-top:10px;">
          ${hasPhotos ? `<button type="button" class="btn btn-sm btn-primary" onclick="loadAndViewSearchTripPhotos(${t.row_num})">📷 Ver foto${t.fotos_count > 1 ? `s (${t.fotos_count})` : ''}</button>` : ''}
          ${canEditTrip ? `<button type="button" class="btn btn-sm btn-outline" onclick="openEditPendingFromSearch(${t.row_num})">✏️ Editar viaje</button>` : ''}
          <button type="button" class="btn btn-sm btn-outline" onclick="copySearchTripSummary(${t.row_num})">📋 Copiar resumen</button>
        </div>
      </div>
    </div>
  `;
}

async function loadAndViewSearchTripPhotos(rowNum) {
  const t = state.search.trips.find((x) => x.row_num === rowNum);
  if (!t || !Array.isArray(t.file_ids) || !t.file_ids.length) {
    showToast('Este viaje no tiene fotos vinculadas en Drive.', 'err');
    return;
  }

  let photos = state.search.photosCache[rowNum];
  if (!photos) {
    showLoader('Cargando foto(s) desde Drive...');
    try {
      const res = await apiCall('get_trip_photos', { file_ids: t.file_ids });
      photos = (res.fotos || []).map((f, idx) => {
        const mime = f.mime_type || 'image/jpeg';
        return {
          id: f.id,
          name: f.name || `Guia_${t.numero_guia || rowNum}_foto${idx + 1}.jpg`,
          mime_type: mime,
          base64: f.base64,
          dataUrl: `data:${mime};base64,${f.base64}`,
          drive_url: f.drive_url || ''
        };
      });
      state.search.photosCache[rowNum] = photos;
    } catch (err) {
      showToast(err.message || 'No se pudieron cargar las fotos desde Drive.', 'err');
      return;
    } finally {
      hideLoader();
    }
  }

  if (!photos || !photos.length) {
    showToast('No se encontraron archivos disponibles en Drive para este viaje.', 'err');
    return;
  }

  state.search.expanded.add(String(rowNum));
  state.resumenFlota.expanded.add(String(rowNum));
  renderSearchTrips();
  if (state.resumenFlota && state.resumenFlota.initialized) {
    renderResumenFlota();
  }

  // Si hay 1 sola foto, abrirla directamente en pantalla grande con botones Compartir/Descargar
  if (photos.length === 1) {
    openSearchTripPhotoLightbox(rowNum, 0);
  }
}

function openSearchTripPhotoLightbox(rowNum, idx) {
  const t = state.search.trips.find((x) => x.row_num === rowNum);
  const photos = state.search.photosCache[rowNum] || [];
  const ph = photos[idx];
  if (!ph) return;
  const guiaLabel = t ? `Guía ${t.numero_guia || 'S/N'} · ${t.contenedor || ''}`.trim() : ph.name;
  const cleanFile = t
    ? `Guia_${String(t.numero_guia || rowNum).replace(/[^a-zA-Z0-9_-]/g, '')}_foto${idx + 1}.jpg`
    : ph.name;
  openLightbox(ph.dataUrl, `${guiaLabel} (Foto ${idx + 1}/${photos.length})`, {
    dataUrl: ph.dataUrl,
    filename: cleanFile,
    title: guiaLabel,
    shareText: t ? `Guía ${t.numero_guia || 'S/N'} — ${t.contenedor || ''} (${t.cliente || ''})` : '',
    driveUrl: ph.drive_url || ''
  });
}

async function shareSearchTripPhotos(rowNum, singleIdx = -1) {
  const t = state.search.trips.find((x) => x.row_num === rowNum);
  const photos = state.search.photosCache[rowNum] || [];
  if (!photos.length) return;
  const targetList = singleIdx >= 0 ? [photos[singleIdx]].filter(Boolean) : photos;
  if (!targetList.length) return;

  const guiaSafe = String((t && t.numero_guia) || rowNum).replace(/[^a-zA-Z0-9_-]/g, '');
  const files = targetList.map((ph, i) => {
    const num = singleIdx >= 0 ? singleIdx + 1 : i + 1;
    return _dataUrlToFile(ph.dataUrl, `Guia_${guiaSafe}_foto${num}.jpg`, ph.mime_type || 'image/jpeg');
  });

  try {
    if (navigator.canShare && navigator.canShare({ files })) {
      await navigator.share({
        files,
        title: t ? `Guía ${t.numero_guia || 'S/N'}` : 'Foto de guía',
        text: t ? `Guía ${t.numero_guia || 'S/N'} — ${t.contenedor || ''} (${t.cliente || ''})` : ''
      });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  targetList.forEach((ph, i) => {
    const num = singleIdx >= 0 ? singleIdx + 1 : i + 1;
    setTimeout(() => _triggerDownloadDataUrl(ph.dataUrl, `Guia_${guiaSafe}_foto${num}.jpg`), i * 180);
  });
  showToast(`💾 ${targetList.length} foto(s) descargada(s) — listas para compartir.`, 'ok');
}

function downloadSearchTripPhoto(rowNum, idx) {
  const t = state.search.trips.find((x) => x.row_num === rowNum);
  const photos = state.search.photosCache[rowNum] || [];
  const ph = photos[idx];
  if (!ph) return;
  const guiaSafe = String((t && t.numero_guia) || rowNum).replace(/[^a-zA-Z0-9_-]/g, '');
  _triggerDownloadDataUrl(ph.dataUrl, `Guia_${guiaSafe}_foto${idx + 1}.jpg`);
  showToast('💾 Foto descargada.', 'ok');
}

/* ==================== VISOR Y COMPARTIR PDF DE FACTURAS (PAGOS) ==================== */

async function openInvoicePdfViewer(factNum, cliente) {
  const key = `${factNum}|${cliente}`;
  let data = state.invoiceFilesCache[key];

  if (!data) {
    showLoader(`Buscando PDF de Factura ${factNum} en Drive...`);
    try {
      const res = await apiCall('get_invoice_files', {
        numero_factura: factNum,
        cliente
      });
      data = {
        numero_factura: res.numero_factura || factNum,
        cliente,
        factura_pdf: res.factura_pdf || null,
        guias_pdf: res.guias_pdf || null
      };
      state.invoiceFilesCache[key] = data;
    } catch (err) {
      showToast(err.message || 'No se pudo obtener el PDF desde Drive.', 'err');
      return;
    } finally {
      hideLoader();
    }
  }

  if (!data.factura_pdf && !data.guias_pdf) {
    showToast(`No se encontró el archivo PDF de la Factura N° ${factNum} en Drive.`, 'err');
    return;
  }

  state.invoicePdfModalState = {
    numero_factura: factNum,
    cliente,
    factura_pdf: data.factura_pdf,
    guias_pdf: data.guias_pdf,
    activeDoc: data.factura_pdf ? 'factura' : 'guias',
    pageNum: 1,
    totalPages: 1
  };

  document.getElementById('invoicePdfModal').classList.add('open');
  await _renderInvoicePdfModal();
}

async function switchInvoicePdfDoc(docType) {
  if (!state.invoicePdfModalState) return;
  state.invoicePdfModalState.activeDoc = docType === 'guias' ? 'guias' : 'factura';
  state.invoicePdfModalState.pageNum = 1;
  await _renderInvoicePdfModal();
}

async function stepInvoicePdfPage(delta) {
  const st = state.invoicePdfModalState;
  if (!st) return;
  const next = st.pageNum + delta;
  if (next < 1 || next > st.totalPages) return;
  st.pageNum = next;
  await _renderInvoicePdfModal();
}

async function _renderInvoicePdfModal() {
  const st = state.invoicePdfModalState;
  if (!st) return;

  const doc = st.activeDoc === 'guias' ? st.guias_pdf : st.factura_pdf;
  if (!doc) return;

  const titleEl = document.getElementById('invPdfModalTitle');
  if (titleEl) {
    const label = st.activeDoc === 'guias' ? 'PDF Guías' : 'Factura';
    titleEl.textContent = `${label} N° ${st.numero_factura} · ${st.cliente}`;
  }

  const switchEl = document.getElementById('invPdfDocSwitch');
  if (switchEl) {
    if (st.factura_pdf && st.guias_pdf) {
      switchEl.style.display = 'flex';
      switchEl.innerHTML = `
        <button type="button" class="chip ${st.activeDoc === 'factura' ? 'active' : ''}" onclick="switchInvoicePdfDoc('factura')">📄 Factura PDF</button>
        <button type="button" class="chip ${st.activeDoc === 'guias' ? 'active' : ''}" onclick="switchInvoicePdfDoc('guias')">📎 PDF Guías</button>
      `;
    } else {
      switchEl.style.display = 'none';
      switchEl.innerHTML = '';
    }
  }

  const actEl = document.getElementById('invPdfActions');
  if (actEl) {
    actEl.innerHTML = `
      <button type="button" class="btn btn-sm btn-primary" onclick="shareInvoicePdfDoc('${st.activeDoc}')">📤 Compartir ${st.activeDoc === 'guias' ? 'Guías' : 'Factura'}</button>
      ${st.factura_pdf && st.guias_pdf ? `<button type="button" class="btn btn-sm btn-success" onclick="shareInvoicePdfDoc('both')">📤 Compartir Ambos</button>` : ''}
      <button type="button" class="btn btn-sm btn-outline" onclick="downloadInvoicePdfDoc('${st.activeDoc}')">💾 Descargar</button>
      ${doc.drive_url ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(doc.drive_url)}" target="_blank" rel="noopener" style="text-decoration:none;">🔗 Drive</a>` : ''}
    `;
  }

  const wrap = document.getElementById('invPdfPreviewWrap');
  const navEl = document.getElementById('invPdfPageNav');
  const pageLbl = document.getElementById('invPdfPageLabel');
  if (wrap) wrap.innerHTML = '<p class="muted small">Renderizando PDF...</p>';

  try {
    const pdfjsLib = await ensurePdfJsLoaded();
    const bytes = base64ToUint8Array(doc.base64);
    const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    st.totalPages = pdf.numPages || 1;
    if (st.pageNum > st.totalPages) st.pageNum = 1;

    const page = await pdf.getPage(st.pageNum);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    canvas.style.borderRadius = '6px';
    canvas.style.background = '#ffffff';
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;

    if (wrap) {
      wrap.innerHTML = '';
      wrap.appendChild(canvas);
    }
    if (navEl && pageLbl) {
      if (st.totalPages > 1) {
        navEl.style.display = 'flex';
        pageLbl.textContent = `Página ${st.pageNum} de ${st.totalPages}`;
      } else {
        navEl.style.display = 'none';
      }
    }
  } catch (err) {
    if (wrap) {
      wrap.innerHTML = `<p class="muted small">No se pudo previsualizar el PDF aquí (${escapeHtml(err.message || err)}). Puedes usar <b>Compartir</b>, <b>Descargar</b> o <b>Drive</b>.</p>`;
    }
    if (navEl) navEl.style.display = 'none';
  }
}

function _pdfBase64ToFile(doc) {
  const bytes = base64ToUint8Array(doc.base64);
  return new File([bytes], doc.name || 'Factura.pdf', { type: doc.mime_type || 'application/pdf' });
}

function _downloadPdfDoc(doc) {
  const dataUrl = `data:${doc.mime_type || 'application/pdf'};base64,${doc.base64}`;
  _triggerDownloadDataUrl(dataUrl, doc.name || 'Factura.pdf');
}

async function shareInvoicePdfDoc(which = 'factura') {
  const st = state.invoicePdfModalState;
  if (!st) return;

  const docs = [];
  if (which === 'both') {
    if (st.factura_pdf) docs.push(st.factura_pdf);
    if (st.guias_pdf) docs.push(st.guias_pdf);
  } else if (which === 'guias') {
    if (st.guias_pdf) docs.push(st.guias_pdf);
  } else {
    if (st.factura_pdf) docs.push(st.factura_pdf);
  }
  if (!docs.length) return;

  const files = docs.map(_pdfBase64ToFile);
  try {
    if (navigator.canShare && navigator.canShare({ files })) {
      await navigator.share({
        files,
        title: `Factura N° ${st.numero_factura} - ${st.cliente}`,
        text: `Adjunto ${docs.length > 1 ? 'Factura y Guías' : 'documento'} N° ${st.numero_factura} (${st.cliente}).`
      });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  docs.forEach((d, i) => setTimeout(() => _downloadPdfDoc(d), i * 220));
  showToast(`💾 ${docs.length} PDF(s) descargado(s) — listos para compartir por WhatsApp o correo.`, 'ok');
}

function downloadInvoicePdfDoc(which = 'factura') {
  const st = state.invoicePdfModalState;
  if (!st) return;
  const doc = which === 'guias' ? st.guias_pdf : st.factura_pdf;
  if (!doc) return;
  _downloadPdfDoc(doc);
  showToast(`💾 Descargado: ${doc.name}`, 'ok');
}

function renderSearchTrips() {
  const listEl = document.getElementById('searchTripsListContainer');
  const sumEl = document.getElementById('searchSummaryBar');
  const batchBox = document.getElementById('searchBatchResultBox');
  if (!listEl) return;

  const all = state.search.trips || [];

  // Poblar selector de meses
  const mSel = document.getElementById('searchMonthFilter');
  if (mSel) {
    const monthsSet = new Set();
    all.forEach((t) => {
      const ym = String(t.fecha_viaje || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) monthsSet.add(ym);
    });
    const months = Array.from(monthsSet).sort().reverse();
    const curM = state.search.month || 'ALL';
    mSel.innerHTML =
      `<option value="ALL" ${curM === 'ALL' ? 'selected' : ''}>Todos los meses</option>` +
      months.map((m) => `<option value="${escapeHtml(m)}" ${curM === m ? 'selected' : ''}>${escapeHtml(_formatMonthLabel(m))}</option>`).join('');
  }

  // ==================== MODO LOTE (VARIAS GUÍAS) ====================
  if (state.search.mode === 'batch') {
    const tokens = state.search.batchTokens || [];
    if (!tokens.length) {
      if (sumEl) sumEl.textContent = `Total en Registro Viajes: ${all.length} viaje(s).`;
      if (batchBox) {
        batchBox.style.display = 'none';
        batchBox.innerHTML = '';
      }
      listEl.innerHTML = '<p class="muted">Pega una lista de guías o contenedores arriba y presiona <b>"Verificar lote"</b>.</p>';
      return;
    }

    const foundPairs = []; // { token, trip }
    const foundRowSet = new Set();
    const missingTokens = [];
    let foundTokenCount = 0;

    tokens.forEach((tok) => {
      const matches = all.filter((t) => _matchTripByBatchToken(t, tok));
      if (matches.length) {
        foundTokenCount++;
        matches.forEach((m) => {
          if (!foundRowSet.has(m.row_num)) {
            foundRowSet.add(m.row_num);
            foundPairs.push({ token: tok, trip: m });
          }
        });
      } else {
        missingTokens.push(tok);
      }
    });

    state.search.lastMissingTokens = missingTokens;

    if (sumEl) {
      sumEl.textContent = `Verificadas ${tokens.length} referencia(s) contra ${all.length} viaje(s) registrados.`;
    }

    if (batchBox) {
      batchBox.style.display = 'block';
      batchBox.innerHTML = `
        <div class="search-batch-summary">
          <div class="search-batch-stat ok">
            <div class="num">${foundTokenCount}</div>
            <div class="small">✅ Ingresadas</div>
          </div>
          <div class="search-batch-stat ${missingTokens.length ? 'miss' : 'ok'}">
            <div class="num">${missingTokens.length}</div>
            <div class="small">${missingTokens.length ? '❌ NO encontradas' : '🎉 Todo ingresado'}</div>
          </div>
        </div>
        ${missingTokens.length ? `
          <div class="search-missing-box">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <b>❌ Guías / Contenedores NO encontrados (${missingTokens.length}):</b>
              <div class="btn-row" style="margin:0;">
                <button type="button" class="btn btn-sm btn-outline" onclick="copyMissingSearchTokens()">📋 Copiar faltantes</button>
                ${hasPerm('viajes_capturar') ? `<button type="button" class="btn btn-sm btn-primary" onclick="switchTab('capturar')">📷 Capturar</button>` : ''}
              </div>
            </div>
            <div class="search-missing-chips">
              ${missingTokens.map((tk) => `<span class="search-missing-chip">${escapeHtml(tk)}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      `;
    }

    if (!foundPairs.length) {
      listEl.innerHTML = '<p class="muted">Ninguna de las guías buscadas aparece ingresada en <code>Registro Viajes</code>.</p>';
      return;
    }

    const visible = foundPairs.slice(0, state.search.limit || 20);
    const remaining = foundPairs.length - visible.length;
    listEl.innerHTML =
      visible.map((p) => _renderSearchTripCardHtml(p.trip, p.token)).join('') +
      (remaining > 0
        ? `<button type="button" class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreSearchTrips()">Mostrar más (${remaining} restante(s))</button>`
        : '');
    return;
  }

  // ==================== MODO BÚSQUEDA RÁPIDA ====================
  if (batchBox) {
    batchBox.style.display = 'none';
    batchBox.innerHTML = '';
  }

  const rawQ = (state.search.query || '').trim();
  const qLower = rawQ.toLowerCase();
  const qGuide = _normSearchGuide(rawQ).toLowerCase();
  const qCont = _normSearchCont(rawQ);
  const stFilter = state.search.status || 'ALL';
  const mFilter = state.search.month || 'ALL';

  // Sin búsqueda ni filtro activo: mantener la pantalla limpia en vez de listar los 900+ viajes
  if (!rawQ && stFilter === 'ALL' && mFilter === 'ALL') {
    if (sumEl) {
      sumEl.textContent = `Base lista: ${all.length} viaje(s) cargados desde Registro Viajes.`;
    }
    listEl.innerHTML = '<p class="muted">Escribe un <b>N° de guía, contenedor, factura, cliente, chofer, patente o nave</b> para buscar — o selecciona un filtro (ej. <b>Pendientes</b> o un mes).</p>';
    return;
  }

  const filtered = all.filter((t) => {
    if (stFilter === 'PENDIENTE' && t.estado !== 'PENDIENTE') return false;
    if (stFilter === 'FACTURADA' && t.estado !== 'FACTURADA') return false;
    if (stFilter === 'IMPAGA' && (t.estado !== 'FACTURADA' || t.pagada)) return false;
    if (stFilter === 'PAGADA' && (t.estado !== 'FACTURADA' || !t.pagada)) return false;

    if (mFilter !== 'ALL') {
      const ym = String(t.fecha_viaje || '').slice(0, 7);
      if (ym !== mFilter) return false;
    }

    if (!rawQ) return true;

    const tripGuide = _normSearchGuide(t.numero_guia).toLowerCase();
    const tripCont = t.contenedor_norm || _normSearchCont(t.contenedor);
    if (qGuide && tripGuide && tripGuide.includes(qGuide)) return true;
    if (qCont && qCont.length >= 3 && tripCont && tripCont.includes(qCont)) return true;

    const hay = [
      t.numero_guia,
      t.contenedor,
      t.numero_factura,
      t.cliente,
      t.chofer,
      t.camion,
      t.nave,
      t.deposito,
      t.detalle_col_j,
      t.detalle_col_l
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(qLower);
  });

  if (sumEl) {
    sumEl.textContent = rawQ
      ? `Encontrados: ${filtered.length} viaje(s) de ${all.length} totales.`
      : `Mostrando ${Math.min(filtered.length, state.search.limit || 10)} de ${filtered.length} viaje(s) (Total en planilla: ${all.length}).`;
  }

  if (!filtered.length) {
    if (rawQ) {
      const hasExtraFilters = stFilter !== 'ALL' || mFilter !== 'ALL';
      listEl.innerHTML = `
        <div class="search-notfound-box">
          <div style="font-size:15px; font-weight:800; color:#fecaca;">❌ No encontrada: "${escapeHtml(rawQ)}"</div>
          <p class="small muted" style="margin:6px 0 10px;">
            ${hasExtraFilters
              ? 'No hubo coincidencias con los filtros activos (estado/mes). Prueba cambiar el chip a "Todas" y "Todos los meses".'
              : 'Esta guía o contenedor no aparece registrada en Registro Viajes.'}
          </p>
          <div class="btn-row" style="justify-content:center;">
            ${hasExtraFilters ? `<button type="button" class="btn btn-sm btn-outline" onclick="setSearchStatusFilter('ALL'); document.getElementById('searchMonthFilter').value='ALL'; onSearchMonthChange('ALL');">Ver en Todas</button>` : ''}
            ${hasPerm('viajes_capturar') ? `<button type="button" class="btn btn-sm btn-primary" onclick="switchTab('capturar')">📷 Ir a Capturar</button>` : ''}
          </div>
        </div>
      `;
    } else {
      listEl.innerHTML = '<p class="muted">No hay viajes que coincidan con los filtros seleccionados.</p>';
    }
    return;
  }

  const visible = filtered.slice(0, state.search.limit || 10);
  const remaining = filtered.length - visible.length;
  listEl.innerHTML =
    visible.map((t) => _renderSearchTripCardHtml(t)).join('') +
    (remaining > 0
      ? `<button type="button" class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreSearchTrips()">Mostrar 10 más (${remaining} restante(s))</button>`
      : '');
}

/* ========================= RESUMEN / FLOTA (MÓD. 1 — HOJA 8) ========================= */

function _rfLocalIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function _rfNormalizePlate(p) {
  return String(p || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function _rfGetFleetCatalogMaps() {
  const ownMap = new Map();
  const allMap = new Map();
  const semiSet = new Set();
  const list = state.catalog.flota_empresas || [];

  list.forEach((f) => {
    const pat = _rfNormalizePlate(f.patente);
    if (!pat) return;
    const tipoEq = String(f.tipo_equipo || 'CAMION').trim().toUpperCase();
    if (tipoEq === 'SEMIRREMOLQUE' || tipoEq === 'RAMPLA' || tipoEq === 'CHASIS') {
      semiSet.add(pat);
      return;
    }
    const isOwn = String(f.tipo || '').trim().toUpperCase() === 'PROPIO';
    const isActive = String(f.activo || 'SI').trim().toUpperCase() !== 'NO';
    const meta = {
      patente: pat,
      dueno: String(f.dueno || '').trim(),
      empresa: String(f.empresa || '').trim(),
      isOwn,
      isActive
    };
    allMap.set(pat, meta);
    if (isOwn && isActive) {
      ownMap.set(pat, meta);
    }
  });

  // Fallback solo si no hay camiones propios cargados en flota_empresas (nunca agregar semirremolques)
  const fallbackOwn = (state.catalog.flota_propia && state.catalog.flota_propia.length)
    ? state.catalog.flota_propia
    : ['DKXP21', 'DKXP22', 'BBPS68', 'YW8114'];
  fallbackOwn.forEach((raw) => {
    const pat = _rfNormalizePlate(raw);
    if (!pat || semiSet.has(pat)) return;
    if (!ownMap.has(pat)) {
      const existing = allMap.get(pat);
      const meta = existing
        ? { ...existing, isOwn: true, isActive: true }
        : { patente: pat, dueno: '', empresa: '', isOwn: true, isActive: true };
      ownMap.set(pat, meta);
      allMap.set(pat, meta);
    }
  });

  return { ownMap, allMap, semiSet };
}

function initResumenFlotaDates() {
  state.resumenFlota.initialized = true;
  setResumenDatePreset(state.resumenFlota.preset || 'THIS_MONTH', false);
}

function setResumenDatePreset(preset, shouldRender = true) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  let start = '';
  let end = '';

  if (preset === 'THIS_MONTH') {
    start = _rfLocalIsoDate(new Date(y, m, 1));
    end = _rfLocalIsoDate(now);
  } else if (preset === 'PREV_MONTH') {
    start = _rfLocalIsoDate(new Date(y, m - 1, 1));
    end = _rfLocalIsoDate(new Date(y, m, 0));
  } else if (preset === 'Q1') {
    start = _rfLocalIsoDate(new Date(y, m, 1));
    end = _rfLocalIsoDate(new Date(y, m, 15));
  } else if (preset === 'Q2') {
    start = _rfLocalIsoDate(new Date(y, m, 16));
    end = _rfLocalIsoDate(new Date(y, m + 1, 0));
  } else if (preset === 'LAST_7') {
    const d7 = new Date(now);
    d7.setDate(d7.getDate() - 6);
    start = _rfLocalIsoDate(d7);
    end = _rfLocalIsoDate(now);
  } else {
    preset = 'ALL';
    start = '';
    end = '';
  }

  state.resumenFlota.preset = preset;
  state.resumenFlota.fechaInicio = start;
  state.resumenFlota.fechaFin = end;
  state.resumenFlota.limit = 10;

  const inpIni = document.getElementById('rfFechaInicio');
  const inpFin = document.getElementById('rfFechaFin');
  if (inpIni) inpIni.value = start;
  if (inpFin) inpFin.value = end;

  document.querySelectorAll('#rfQuickDateChips .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === preset);
  });

  if (shouldRender && state.search.loaded) {
    renderResumenFlota();
  }
}

function onResumenDateChange() {
  const inpIni = document.getElementById('rfFechaInicio');
  const inpFin = document.getElementById('rfFechaFin');
  state.resumenFlota.fechaInicio = inpIni ? String(inpIni.value || '').trim() : '';
  state.resumenFlota.fechaFin = inpFin ? String(inpFin.value || '').trim() : '';
  state.resumenFlota.preset = 'CUSTOM';
  state.resumenFlota.limit = 10;

  document.querySelectorAll('#rfQuickDateChips .chip').forEach((btn) => {
    btn.classList.remove('active');
  });

  renderResumenFlota();
}

function onResumenPatenteChange(val) {
  state.resumenFlota.patente = val || 'ALL';
  state.resumenFlota.limit = 10;
  renderResumenFlota();
}

function selectResumenTruck(patenteKey) {
  state.resumenFlota.patente = patenteKey || 'ALL';
  state.resumenFlota.limit = 10;
  const sel = document.getElementById('rfPatenteFilter');
  if (sel) sel.value = state.resumenFlota.patente;
  renderResumenFlota();
}

function onResumenSearchInput(val) {
  state.resumenFlota.query = String(val || '');
  state.resumenFlota.limit = 10;
  renderResumenFlota();
}

function setResumenStatusFilter(status) {
  state.resumenFlota.status = status || 'ALL';
  state.resumenFlota.limit = 10;
  document.querySelectorAll('#rfStatusChips .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.status === state.resumenFlota.status);
  });
  renderResumenFlota();
}

function toggleResumenCard(rowNum) {
  const key = String(rowNum);
  if (state.resumenFlota.expanded.has(key)) state.resumenFlota.expanded.delete(key);
  else state.resumenFlota.expanded.add(key);
  renderResumenFlota();
}

function showMoreResumenTrips() {
  state.resumenFlota.limit = (state.resumenFlota.limit || 10) + 10;
  renderResumenFlota();
}

async function loadResumenFlota(showSuccessToast = false) {
  if (!state.connected) {
    showToast('Primero conéctate en Ajustes.', 'err');
    return;
  }
  if (!state.resumenFlota.initialized) {
    initResumenFlotaDates();
  }
  showLoader('Cargando viajes desde Registro Viajes...');
  try {
    const res = await apiCall('search_trips', {});
    state.search.trips = Array.isArray(res.viajes) ? res.viajes : [];
    state.search.loaded = true;
    state.search.photosCache = {};
    renderResumenFlota();
    if (showSuccessToast) {
      showToast(`✅ Resumen actualizado (${state.search.trips.length} viajes en planilla).`, 'ok');
    }
  } catch (err) {
    const c = document.getElementById('rfTripsListContainer');
    if (c) c.innerHTML = `<p class="muted">Error al cargar viajes: ${escapeHtml(err.message || err)}</p>`;
    showToast(err.message || 'No se pudo cargar el Resumen / Flota.', 'err');
  } finally {
    hideLoader();
  }
}

function _computeResumenFlotaData() {
  const all = state.search.trips || [];
  const { ownMap, allMap, semiSet } = _rfGetFleetCatalogMaps();
  const rf = state.resumenFlota;

  const fIni = (rf.fechaInicio || '').trim();
  const fFin = (rf.fechaFin || '').trim();
  const stFilter = rf.status || 'ALL';
  const rawQ = (rf.query || '').trim();
  const qLower = rawQ.toLowerCase();
  const qGuide = _normSearchGuide(rawQ).toLowerCase();

  // 1. Filtrar por fecha, estado y texto
  const baseFiltered = all.filter((t) => {
    const fv = String(t.fecha_viaje || '').slice(0, 10);
    if (fIni && (!fv || fv < fIni)) return false;
    if (fFin && (!fv || fv > fFin)) return false;

    if (stFilter === 'PENDIENTE' && t.estado !== 'PENDIENTE') return false;
    if (stFilter === 'FACTURADA' && t.estado !== 'FACTURADA') return false;

    if (rawQ) {
      const tripGuide = _normSearchGuide(t.numero_guia).toLowerCase();
      if (qGuide && tripGuide && tripGuide.includes(qGuide)) return true;
      const hay = [
        t.numero_guia,
        t.contenedor,
        t.cliente,
        t.chofer,
        t.camion,
        t.nave,
        t.numero_factura
      ].join(' ').toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  // 2. Filtrar por patente seleccionada
  const patFilter = rf.patente || 'ALL';
  const trips = baseFiltered.filter((t) => {
    const pat = _rfNormalizePlate(t.camion);
    if (patFilter === 'ALL') return true;
    if (patFilter === 'PROPIA') return Boolean(pat && ownMap.has(pat));
    if (patFilter === 'TERCEROS') return !pat || !ownMap.has(pat);
    if (patFilter === 'SIN_PATENTE') return !pat;
    return pat === patFilter;
  });

  // Ordenar por fecha_viaje descendente, luego row_num descendente
  trips.sort((a, b) => {
    const da = String(a.fecha_viaje || '');
    const db = String(b.fecha_viaje || '');
    if (da !== db) return db.localeCompare(da);
    return (b.row_num || 0) - (a.row_num || 0);
  });

  // 3. KPIs
  let neto = 0;
  let propCount = 0;
  let tercCount = 0;
  const driversMap = new Map();

  trips.forEach((t) => {
    const v = Number(t.valor_neto) || 0;
    neto += v;
    const pat = _rfNormalizePlate(t.camion);
    if (pat && ownMap.has(pat)) propCount++;
    else tercCount++;

    const ch = String(t.chofer || '').trim().toUpperCase() || 'SIN CHOFER';
    const curD = driversMap.get(ch) || { chofer: ch, viajes: 0, neto: 0 };
    curD.viajes++;
    curD.neto += v;
    driversMap.set(ch, curD);
  });

  const cantViajes = trips.length;
  const iva = Math.round(neto * 0.19);
  const totalIva = neto + iva;
  const promViaje = cantViajes ? Math.round(neto / cantViajes) : 0;

  // 4. Agrupación por camión (para comparativa)
  const truckStatsMap = new Map();
  if (patFilter === 'ALL' || patFilter === 'PROPIA') {
    ownMap.forEach((meta, pat) => {
      truckStatsMap.set(pat, {
        key: pat,
        label: pat,
        dueno: meta.dueno || '',
        isOwn: true,
        viajes: 0,
        neto: 0,
        drivers: new Map()
      });
    });
  }

  trips.forEach((t) => {
    const pat = _rfNormalizePlate(t.camion);
    if (pat && semiSet.has(pat)) return;
    const key = pat || 'SIN_PATENTE';
    const meta = pat ? allMap.get(pat) : null;
    const isOwn = Boolean(pat && ownMap.has(pat));
    let rec = truckStatsMap.get(key);
    if (!rec) {
      rec = {
        key,
        label: pat || 'SIN PATENTE',
        dueno: meta ? meta.dueno : '',
        isOwn,
        viajes: 0,
        neto: 0,
        drivers: new Map()
      };
      truckStatsMap.set(key, rec);
    }
    rec.viajes++;
    rec.neto += Number(t.valor_neto) || 0;
    const ch = String(t.chofer || '').trim().toUpperCase() || 'SIN CHOFER';
    rec.drivers.set(ch, (rec.drivers.get(ch) || 0) + 1);
  });

  const truckStats = Array.from(truckStatsMap.values()).sort((a, b) => {
    if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
    if (b.viajes !== a.viajes) return b.viajes - a.viajes;
    return a.label.localeCompare(b.label);
  });

  const driversList = Array.from(driversMap.values()).sort((a, b) => b.viajes - a.viajes || a.chofer.localeCompare(b.chofer));

  return {
    all,
    trips,
    ownMap,
    allMap,
    semiSet,
    kpis: { cantViajes, neto, iva, totalIva, promViaje, propCount, tercCount },
    truckStats,
    driversList
  };
}

function _renderResumenTripCardHtml(t, showPlateBadge) {
  const isOpen = state.resumenFlota.expanded.has(String(t.row_num));
  const isFact = t.estado === 'FACTURADA';
  const canEditTrip = isAdmin() || hasPerm('viajes_editar');
  const mainBadge = isFact
    ? `<span class="badge badge-ok">✅ Fact. ${escapeHtml(t.numero_factura)}</span>`
    : `<span class="badge badge-warn">⏳ Pendiente</span>`;
  const plateBadge = showPlateBadge && t.camion
    ? `<span class="badge badge-info">🚛 ${escapeHtml(t.camion)}</span>`
    : '';

  const neto = Number(t.valor_neto) || 0;
  const iva = Math.round(neto * 0.19);
  const totalIva = neto + iva;

  const cachedPhotos = state.search.photosCache[t.row_num] || null;
  const hasPhotos = Number(t.fotos_count) > 0 && Array.isArray(t.file_ids) && t.file_ids.length > 0;

  let photosGalleryHtml = '';
  if (cachedPhotos && cachedPhotos.length) {
    photosGalleryHtml = `
      <div class="search-photo-gallery">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="small"><b>📷 Fotos de esta guía (${cachedPhotos.length})</b></span>
          ${cachedPhotos.length > 1 ? `<button type="button" class="btn btn-sm btn-primary" onclick="shareSearchTripPhotos(${t.row_num}, -1)">📤 Compartir todas</button>` : ''}
        </div>
        <div class="search-photo-grid">
          ${cachedPhotos.map((ph, idx) => `
            <div class="search-photo-card">
              <img src="${ph.dataUrl}" alt="${escapeHtml(ph.name)}" onclick="openSearchTripPhotoLightbox(${t.row_num}, ${idx})" />
              <div class="search-photo-card-bar">
                <button type="button" class="btn btn-primary" onclick="shareSearchTripPhotos(${t.row_num}, ${idx})" title="Compartir">📤</button>
                <button type="button" class="btn btn-outline" onclick="downloadSearchTripPhoto(${t.row_num}, ${idx})" title="Descargar">💾</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="fuel-hist-card ${isOpen ? 'open' : ''}">
      <div class="fuel-hist-summary" onclick="toggleResumenCard(${t.row_num})">
        <div class="fuel-hist-top">
          <div style="min-width:0;">
            <span class="fuel-hist-chev">▸</span>
            <b>Guía ${escapeHtml(t.numero_guia || 'S/N')}</b> · <span>${escapeHtml(t.cliente)}</span>
          </div>
          <span class="money">${formatCLP(neto)}</span>
        </div>
        <div class="small muted" style="margin-top:3px; padding-left:18px; display:flex; flex-wrap:wrap; align-items:center; gap:5px;">
          <span>👷 <b>${escapeHtml(t.chofer || 'Sin chofer')}</b></span>
          <span>· 📅 ${_formatDateCl(t.fecha_viaje)}</span>
          ${plateBadge}
          ${mainBadge}
        </div>
      </div>
      <div class="fuel-hist-details" style="padding-top:8px;">
        <div class="search-detail-grid">
          <div class="search-detail-item"><span class="lbl">Contenedor</span>${escapeHtml(t.contenedor || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Camión / Chofer</span>${escapeHtml(t.camion || '—')} · ${escapeHtml(t.chofer || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Neto / IVA / Total</span>${formatCLP(neto)} · ${formatCLP(iva)} · <b>${formatCLP(totalIva)}</b></div>
          <div class="search-detail-item"><span class="lbl">Nave / Depósito</span>${escapeHtml(t.nave || '—')} · ${escapeHtml(t.deposito || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Fecha devolución</span>${t.fecha_devolucion ? _formatDateCl(t.fecha_devolucion) : '—'}</div>
          <div class="search-detail-item"><span class="lbl">Detalle / Adicional</span>${escapeHtml(t.detalle_col_j || '—')} / ${escapeHtml(t.detalle_col_l || '—')}</div>
          <div class="search-detail-item"><span class="lbl">Pago chofer (Col O)</span>${escapeHtml(t.pago_chofer || 'NO')}</div>
          ${isFact ? `
            <div class="search-detail-item"><span class="lbl">Factura / Cobro</span>N° ${escapeHtml(t.numero_factura)} (${_formatDateCl(t.fecha_factura)}) · ${t.pagada ? '🟢 Pagada' : '🔴 Impaga'}</div>
          ` : `
            <div class="search-detail-item"><span class="lbl">Ubicación Sheets</span>Fila #${t.row_num}</div>
          `}
        </div>
        ${photosGalleryHtml}
        <div class="btn-row" style="margin-top:10px;">
          ${hasPhotos ? `<button type="button" class="btn btn-sm btn-primary" onclick="loadAndViewSearchTripPhotos(${t.row_num})">📷 Ver foto${t.fotos_count > 1 ? `s (${t.fotos_count})` : ''}</button>` : ''}
          ${canEditTrip ? `<button type="button" class="btn btn-sm btn-outline" onclick="openEditPendingFromSearch(${t.row_num})">✏️ Editar viaje</button>` : ''}
          <button type="button" class="btn btn-sm btn-outline" onclick="copySearchTripSummary(${t.row_num})">📋 Copiar resumen</button>
        </div>
      </div>
    </div>
  `;
}

function renderResumenFlota() {
  const kpiEl = document.getElementById('rfKpiGrid');
  const compEl = document.getElementById('rfComparativaBox');
  const headEl = document.getElementById('rfListHeader');
  const listEl = document.getElementById('rfTripsListContainer');
  const selEl = document.getElementById('rfPatenteFilter');
  if (!kpiEl || !listEl) return;

  const data = _computeResumenFlotaData();
  const { all, trips, ownMap, allMap, semiSet, kpis, truckStats, driversList } = data;
  const rf = state.resumenFlota;

  // Poblar dropdown de camiones (solo camiones, excluyendo semirremolques)
  if (selEl) {
    const otherPlates = new Set();
    let hasSinPatente = false;
    all.forEach((t) => {
      const p = _rfNormalizePlate(t.camion);
      if (!p) hasSinPatente = true;
      else if (!ownMap.has(p) && !semiSet.has(p)) otherPlates.add(p);
    });
    const ownArr = Array.from(ownMap.values()).sort((a, b) => a.patente.localeCompare(b.patente));
    const otherArr = Array.from(otherPlates).sort();
    const curVal = rf.patente || 'ALL';

    let opts = `
      <option value="ALL" ${curVal === 'ALL' ? 'selected' : ''}>Todos los camiones (Comparativa)</option>
      <option value="PROPIA" ${curVal === 'PROPIA' ? 'selected' : ''}>Flota Propia (${ownArr.length} camiones)</option>
      <option value="TERCEROS" ${curVal === 'TERCEROS' ? 'selected' : ''}>Solo Terceros</option>
    `;
    if (ownArr.length) {
      opts += `<optgroup label="Flota Propia (Camiones)">` +
        ownArr.map((m) => `<option value="${escapeHtml(m.patente)}" ${curVal === m.patente ? 'selected' : ''}>${escapeHtml(m.patente)}${m.dueno ? ` (${escapeHtml(m.dueno)})` : ''}</option>`).join('') +
        `</optgroup>`;
    }
    if (otherArr.length || hasSinPatente) {
      opts += `<optgroup label="Terceros / Otros">` +
        otherArr.map((p) => {
          const meta = allMap.get(p);
          return `<option value="${escapeHtml(p)}" ${curVal === p ? 'selected' : ''}>${escapeHtml(p)}${meta && meta.dueno ? ` (${escapeHtml(meta.dueno)})` : ''}</option>`;
        }).join('') +
        (hasSinPatente ? `<option value="SIN_PATENTE" ${curVal === 'SIN_PATENTE' ? 'selected' : ''}>Sin patente</option>` : '') +
        `</optgroup>`;
    }
    selEl.innerHTML = opts;
  }

  // 1. Render Strip limpio: Bloque Viajes + Bloque Valores unificado
  const subTrips = rf.patente === 'ALL' && kpis.cantViajes > 0
    ? `<div class="rf-sum-sub">${kpis.propCount} prop. · ${kpis.tercCount} terc.</div>`
    : '';

  kpiEl.innerHTML = `
    <div class="rf-sum-trips">
      <div class="rf-sum-lbl">Viajes</div>
      <div class="rf-sum-trips-num">${kpis.cantViajes}</div>
      ${subTrips}
    </div>
    <div class="rf-sum-money">
      <div class="rf-money-cell">
        <div class="rf-sum-lbl">Neto</div>
        <div class="rf-sum-val">${formatCLP(kpis.neto)}</div>
      </div>
      <div class="rf-money-cell">
        <div class="rf-sum-lbl">IVA 19%</div>
        <div class="rf-sum-val">${formatCLP(kpis.iva)}</div>
      </div>
      <div class="rf-money-cell total">
        <div class="rf-sum-lbl">Total c/IVA</div>
        <div class="rf-sum-val">${formatCLP(kpis.totalIva)}</div>
      </div>
    </div>
  `;

  // 2. Render Comparativa limpia de camiones o Resumen del camión seleccionado
  if (compEl) {
    const isMultiMode = rf.patente === 'ALL' || rf.patente === 'PROPIA' || rf.patente === 'TERCEROS';
    if (isMultiMode) {
      const maxTrips = Math.max(1, ...truckStats.map((x) => x.viajes));
      const ownStats = truckStats.filter((x) => x.isOwn);
      const ownAvg = ownStats.length
        ? (ownStats.reduce((s, x) => s + x.viajes, 0) / ownStats.length).toFixed(1)
        : null;

      if (!truckStats.length) {
        compEl.innerHTML = '';
      } else {
        compEl.innerHTML = `
          <div class="rf-comp-box">
            <div class="rf-comp-header">
              <b style="font-size:13px;">Comparativa por camión (${truckStats.length})</b>
              ${ownAvg !== null ? `<span class="small muted">Prom. propia: <b>${ownAvg}</b> viajes</span>` : ''}
            </div>
            <div class="rf-comp-list">
              ${truckStats.map((tr) => {
                const pct = Math.round((tr.viajes / maxTrips) * 100);
                const drSummary = Array.from(tr.drivers.entries())
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 3)
                  .map(([ch, n]) => `${ch} (${n})`)
                  .join(' · ');
                return `
                  <div class="rf-truck-row ${tr.viajes === 0 ? 'zero-trips' : ''}" onclick="selectResumenTruck('${escapeHtml(tr.key)}')" title="Ver detalle de este camión">
                    <div class="rf-truck-top">
                      <div class="rf-truck-name">
                        <b>${escapeHtml(tr.label)}</b>
                        ${tr.dueno ? `<span class="small muted">${escapeHtml(tr.dueno)}</span>` : ''}
                        ${!tr.isOwn ? `<span class="badge badge-warn">Tercero</span>` : ''}
                      </div>
                      <div class="rf-truck-right">
                        <span class="rf-truck-count">${tr.viajes} viaje${tr.viajes === 1 ? '' : 's'}</span>
                        <span class="rf-truck-neto">${formatCLP(tr.neto)}</span>
                        <span class="muted">›</span>
                      </div>
                    </div>
                    <div class="rf-truck-bar-track">
                      <div class="rf-truck-bar-fill ${tr.isOwn ? '' : 'tercero'}" style="width:${tr.viajes ? Math.max(pct, 4) : 0}%;"></div>
                    </div>
                    <div class="rf-truck-sub">
                      ${drSummary ? escapeHtml(drSummary) : 'Sin viajes en este período'}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }
    } else {
      const meta = allMap.get(rf.patente);
      const label = rf.patente === 'SIN_PATENTE' ? 'Sin patente' : rf.patente;
      const drInline = driversList
        .map((d) => `<b>${escapeHtml(d.chofer)}</b> (${d.viajes})`)
        .join(' · ');
      compEl.innerHTML = `
        <div class="rf-comp-box" style="padding:10px 12px;">
          <div class="rf-comp-header" style="margin-bottom:${drInline ? '4px' : '0'};">
            <div>
              <b style="font-size:14px;">${escapeHtml(label)}</b>
              ${meta && meta.dueno ? `<span class="small muted"> · ${escapeHtml(meta.dueno)}</span>` : ''}
            </div>
            <button type="button" class="btn btn-sm btn-outline" onclick="selectResumenTruck('ALL')">← Todos los camiones</button>
          </div>
          ${drInline ? `<div class="rf-drivers-inline">Choferes: ${drInline}</div>` : ''}
        </div>
      `;
    }
  }

  // 3. Cabecera de listado + viajes con paginación de 10 en 10
  const rangoTxt = (rf.fechaInicio || rf.fechaFin)
    ? `${rf.fechaInicio ? _formatDateCl(rf.fechaInicio) : 'Inicio'} — ${rf.fechaFin ? _formatDateCl(rf.fechaFin) : 'Hoy'}`
    : 'Todo el historial';

  if (headEl) {
    headEl.innerHTML = `
      <span><b>Listado de viajes</b> (${trips.length})</span>
      <span>${escapeHtml(rangoTxt)}</span>
    `;
  }

  if (!trips.length) {
    listEl.innerHTML = `<p class="muted">No hay viajes registrados para los filtros seleccionados.</p>`;
    return;
  }

  const showPlateBadge = rf.patente === 'ALL' || rf.patente === 'PROPIA' || rf.patente === 'TERCEROS';
  const visible = trips.slice(0, rf.limit || 10);
  const remaining = trips.length - visible.length;

  listEl.innerHTML =
    visible.map((t) => _renderResumenTripCardHtml(t, showPlateBadge)).join('') +
    (remaining > 0
      ? `<button type="button" class="btn btn-outline btn-block" style="margin-top:8px;" onclick="showMoreResumenTrips()">Mostrar 10 más (${remaining} restante(s))</button>`
      : '');
}

function copyResumenFlotaWhatsApp() {
  if (!state.search.loaded) {
    showToast('Primero espera a que carguen los viajes.', 'err');
    return;
  }
  const { kpis, truckStats, driversList } = _computeResumenFlotaData();
  const rf = state.resumenFlota;
  const rangoTxt = (rf.fechaInicio || rf.fechaFin)
    ? `${rf.fechaInicio ? _formatDateCl(rf.fechaInicio) : 'Inicio'} al ${rf.fechaFin ? _formatDateCl(rf.fechaFin) : 'Hoy'}`
    : 'Todo el historial';

  const patLabel = rf.patente === 'ALL'
    ? 'Toda la Flota'
    : rf.patente === 'PROPIA'
      ? 'Flota Propia'
      : rf.patente === 'TERCEROS'
        ? 'Terceros / Otros'
        : rf.patente === 'SIN_PATENTE'
          ? 'Sin patente'
          : `Camión ${rf.patente}`;

  const lines = [
    `📊 *RESUMEN FLOTA — ${patLabel}*`,
    `📅 Período: ${rangoTxt}`,
    `🚚 Cant. Viajes: ${kpis.cantViajes}`,
    `💵 Total Neto: ${formatCLP(kpis.neto)}`,
    `🧾 IVA (19%): ${formatCLP(kpis.iva)}`,
    `💰 Total c/IVA: ${formatCLP(kpis.totalIva)}`
  ];

  if (rf.patente === 'ALL' || rf.patente === 'PROPIA' || rf.patente === 'TERCEROS') {
    if (truckStats.length) {
      lines.push('', '*Detalle por camión:*');
      truckStats.forEach((tr) => {
        lines.push(`• ${tr.label}${tr.dueno ? ` (${tr.dueno})` : ''}: ${tr.viajes} viaje(s) · Neto ${formatCLP(tr.neto)}`);
      });
    }
  } else if (driversList.length) {
    lines.push('', '*Choferes:*');
    driversList.forEach((d) => {
      lines.push(`• ${d.chofer}: ${d.viajes} viaje(s) · Neto ${formatCLP(d.neto)}`);
    });
  }

  const text = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast('📋 Resumen copiado para WhatsApp.', 'ok'));
  } else {
    prompt('Copia el resumen:', text);
  }
}


/* ==========================================================================
   MÓDULO 3: CHOFERES Y QUINCENAS
   - Liquidación quincenal (1-15 / 16-fin) conectada a Registro Viajes ($50.000/viaje)
   - Extras/Bonos (ej. viaje a región), Anticipos con descuento automático
   - Web Share Target (Android PWA) + Galería + Lectura IA de comprobantes (3 capas)
   - Etiquetado por camión de socio (Mod. 7 y Mod. 5 sin duplicación)
   - Cierre/reapertura Col O y resumen listo para WhatsApp
   ========================================================================== */

function _chFmtMoney(n) {
  const v = Math.round(Number(n) || 0);
  return '$' + v.toLocaleString('es-CL');
}

function _chFmtDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return String(iso || '-');
  const [y, m, d] = String(iso).split('-');
  return `${d}/${m}/${y}`;
}

function _chEnsurePeriodState() {
  if (!state.choferesMod.month) {
    state.choferesMod.month = todayIso().slice(0, 7);
  }
  if (!state.choferesMod.quincena) {
    const day = parseInt(todayIso().slice(8, 10), 10) || 1;
    state.choferesMod.quincena = day <= 15 ? 'Q1' : 'Q2';
  }
  const mInp = document.getElementById('chMonthInput');
  const hInp = document.getElementById('chHistMonthInput');
  if (mInp) mInp.value = state.choferesMod.month;
  if (hInp) hInp.value = state.choferesMod.month;
  const b1 = document.getElementById('btnChQ1');
  const b2 = document.getElementById('btnChQ2');
  if (b1) b1.classList.toggle('active', state.choferesMod.quincena === 'Q1');
  if (b2) b2.classList.toggle('active', state.choferesMod.quincena === 'Q2');
}

function populateChoferesModSelects() {
  _chEnsurePeriodState();
  const choferes = (state.catalog.choferes_config || []).filter((c) => c.activo !== 'NO');
  const aliases = choferes.length
    ? choferes.map((c) => c.alias).sort()
    : (state.catalog.choferes || []).slice().sort();

  ['chPagoChofer', 'chEditChofer'].forEach((id) => {
    const chSel = document.getElementById(id);
    if (!chSel) return;
    const prev = chSel.value;
    chSel.innerHTML = `<option value="">-- Seleccionar chofer --</option>` +
      aliases.map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
    if (prev) chSel.value = prev;
  });

  const camiones = (state.catalog.flota_empresas || []).filter(
    (f) => f.activo !== 'NO' && (!f.tipo_equipo || f.tipo_equipo === 'CAMION')
  );
  const truckOpts = [
    `<option value="SOCIEDAD">SOCIEDAD (General)</option>`,
    ...camiones.map((f) => {
      const dueno = f.dueno || 'Sociedad';
      return `<option value="${escapeHtml(f.patente)}">${escapeHtml(f.patente)} · ${escapeHtml(dueno)}</option>`;
    })
  ].join('');

  ['chPagoCamion', 'chCloseCamion', 'chEditCamion'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value;
    el.innerHTML = truckOpts;
    if (prev) el.value = prev;
  });

  const fInp = document.getElementById('chPagoFecha');
  if (fInp && !fInp.value) {
    fInp.value = todayIso();
    onChoferPagoFechaChange();
  }
}

function _chResolveTruckOwner(patente) {
  const pat = String(patente || '').trim().toUpperCase();
  if (!pat || pat === 'SOCIEDAD') {
    return { camion: 'SOCIEDAD', dueno: 'Sociedad', defaultSocio: false };
  }
  const found = (state.catalog.flota_empresas || []).find(
    (f) => String(f.patente || '').toUpperCase() === pat
  );
  if (found) {
    const dueno = String(found.dueno || 'Sociedad').trim() || 'Sociedad';
    return { camion: pat, dueno, defaultSocio: dueno.toLowerCase() !== 'sociedad' };
  }
  return { camion: pat, dueno: 'Sociedad', defaultSocio: false };
}

function stepChoferesMonth(delta) {
  _chEnsurePeriodState();
  const [y, m] = state.choferesMod.month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  state.choferesMod.month = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  _chEnsurePeriodState();
  loadChoferesDashboard(true);
}

function onChoferesMonthChange() {
  const val = document.getElementById('chMonthInput')?.value;
  if (val && /^\d{4}-\d{2}$/.test(val)) {
    state.choferesMod.month = val;
    _chEnsurePeriodState();
    loadChoferesDashboard(true);
  }
}

function onChoferesHistMonthChange() {
  const val = document.getElementById('chHistMonthInput')?.value;
  if (val && /^\d{4}-\d{2}$/.test(val)) {
    state.choferesMod.month = val;
    _chEnsurePeriodState();
    loadChoferesDashboard(true);
  }
}

function setChoferesQuincena(q) {
  state.choferesMod.quincena = q === 'Q2' ? 'Q2' : 'Q1';
  state.choferesMod.limit = 10;
  _chEnsurePeriodState();
  loadChoferesDashboard(true);
}

function setChoferesFilter(f) {
  state.choferesMod.filter = f;
  state.choferesMod.limit = 10;
  document.querySelectorAll('#chFilterChips .chip').forEach((el) => {
    el.classList.toggle('active', el.dataset.chFilter === f);
  });
  renderChoferesQuincenas();
}

function onChoferesSearchInput(val) {
  state.choferesMod.search = String(val || '').trim().toLowerCase();
  state.choferesMod.limit = 10;
  renderChoferesQuincenas();
}

function setChoferesHistFilter(f) {
  state.choferesMod.histFilter = f;
  state.choferesMod.histLimit = 10;
  document.querySelectorAll('#chHistChips .chip').forEach((el) => {
    el.classList.toggle('active', el.dataset.chHfilter === f);
  });
  renderChoferesHistorial();
}

function onChoferesHistSearch(val) {
  state.choferesMod.histSearch = String(val || '').trim().toLowerCase();
  state.choferesMod.histLimit = 10;
  renderChoferesHistorial();
}

async function loadChoferesDashboard(showLoading = true) {
  if (!state.connected) return;
  _chEnsurePeriodState();
  if (showLoading) showLoader('Cargando quincena de choferes...');
  try {
    const res = await apiCall('get_choferes_dashboard', {
      mes: state.choferesMod.month,
      quincena: state.choferesMod.quincena
    });
    state.choferesMod.dashboard = res;
    renderChoferesQuincenas();
    renderChoferesHistorial();
    updateChoferesHomeBadge();
  } catch (err) {
    showToast(err.message || 'No se pudo cargar Choferes y Quincenas.', 'err');
  } finally {
    if (showLoading) hideLoader();
  }
}

function updateChoferesHomeBadge() {
  const pill = document.getElementById('homeChoferesAlertPill');
  if (!pill) return;
  const pend = state.choferesMod.dashboard?.kpis?.pendientes_count || 0;
  if (pend > 0) {
    pill.textContent = `${pend} pend.`;
    pill.style.display = 'inline-flex';
  } else {
    pill.style.display = 'none';
  }
}

/* ---------- RENDER QUINCENAS (ACORDEÓN + PAGINACIÓN 10 EN 10) ---------- */

function toggleChoferCardExpand(alias) {
  if (state.choferesMod.expanded.has(alias)) {
    state.choferesMod.expanded.delete(alias);
  } else {
    state.choferesMod.expanded.add(alias);
  }
  renderChoferesQuincenas();
}

function showMoreChoferesQuincenas() {
  state.choferesMod.limit += 10;
  renderChoferesQuincenas();
}

function renderChoferesQuincenas() {
  const dash = state.choferesMod.dashboard;
  const kpiEl = document.getElementById('chKpiGrid');
  const listEl = document.getElementById('choferesQuincenasList');
  if (!kpiEl || !listEl) return;

  if (!dash) {
    kpiEl.innerHTML = '';
    listEl.innerHTML = `<div class="card small muted">Presiona <b>🔄 Actualizar</b> para cargar los viajes de esta quincena.</div>`;
    return;
  }

  const f = state.choferesMod.filter || 'TODOS';
  const q = state.choferesMod.search || '';
  const all = (dash.liquidaciones || []).filter((item) => {
    if (f === 'PENDIENTES' && item.cerrada) return false;
    if (f === 'CERRADOS' && !item.cerrada) return false;
    if (q) {
      const hay = `${item.chofer} ${item.nombre_completo || ''} ${item.camion_sugerido || ''} ${item.dueno_sugerido || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // KPIs dinámicos sincronizados con el filtro activo (solo viajes en flota propia)
  const kViajes = all.reduce((acc, it) => acc + (Number(it.total_viajes) || 0), 0);
  const kDevengado = all.reduce((acc, it) => acc + (Number(it.total_devengado) || 0), 0);
  const kAnticipos = all.reduce((acc, it) => acc + (Number(it.total_anticipos) || 0), 0);
  const kSaldo = all.reduce((acc, it) => acc + (it.cerrada ? 0 : Math.max(0, Number(it.saldo_por_transferir) || 0)), 0);
  const filterTag = f === 'PENDIENTES' ? ' (Pend.)' : (f === 'CERRADOS' ? ' (Cerrados)' : '');

  kpiEl.innerHTML = `
    <div class="ch-kpi">
      <div class="ch-kpi-lbl">Viajes Flota Propia${filterTag}</div>
      <div class="ch-kpi-val">${kViajes}</div>
    </div>
    <div class="ch-kpi">
      <div class="ch-kpi-lbl">Total Devengado</div>
      <div class="ch-kpi-val">${_chFmtMoney(kDevengado)}</div>
    </div>
    <div class="ch-kpi">
      <div class="ch-kpi-lbl">Anticipos</div>
      <div class="ch-kpi-val" style="color:#fbbf24;">-${_chFmtMoney(kAnticipos)}</div>
    </div>
    <div class="ch-kpi accent">
      <div class="ch-kpi-lbl">Saldo a Pagar</div>
      <div class="ch-kpi-val">${_chFmtMoney(kSaldo)}</div>
    </div>
  `;

  const exclEl = document.getElementById('chExcluidosNote');
  if (exclEl) {
    const ex = dash.excluidos_terceros || { total: 0, detalle: [] };
    if (ex.total > 0) {
      exclEl.style.display = 'block';
      exclEl.innerHTML = `ℹ️ <b>${ex.total} viaje${ex.total === 1 ? '' : 's'} en camión de tercero</b> excluido${ex.total === 1 ? '' : 's'} de pago choferes (${escapeHtml((ex.detalle || []).join(', '))}) — se liquidan por factura en <b>Mod. 7 Terceros</b>.`;
    } else {
      exclEl.style.display = 'none';
      exclEl.innerHTML = '';
    }
  }

  if (!all.length) {
    listEl.innerHTML = `<div class="card small muted" style="text-align:center;">No hay viajes ni movimientos de choferes para este filtro en <b>${escapeHtml(dash.bounds?.label || dash.quincena)}</b>.</div>`;
    return;
  }

  const canPagar = hasPerm('choferes_pagar');
  const canCerrar = hasPerm('choferes_cerrar');
  const visible = all.slice(0, state.choferesMod.limit);

  let html = '';
  visible.forEach((it) => {
    const isExp = state.choferesMod.expanded.has(it.chofer);
    const safeAlias = escapeHtml(it.chofer).replace(/'/g, "\\'");
    const statusBadge = it.cerrada
      ? `<span class="badge badge-ok">✅ Cerrada Col O</span>`
      : `<span class="badge badge-warn">⏳ Pendiente (${it.viajes_pendientes}/${it.total_viajes})</span>`;
    const tipoBadge = it.tipo_chofer === 'TERCERO'
      ? `<span class="badge">🚚 Tercero</span>`
      : '';
    const truckBadge = (it.desglose_camiones && it.desglose_camiones.length > 1)
      ? `<span class="badge badge-info">🚛 ${it.desglose_camiones.map((d) => `${escapeHtml(d.camion)} (${d.viajes})`).join(' · ')}</span>`
      : (it.camion_sugerido && it.camion_sugerido !== 'SOCIEDAD'
          ? `<span class="badge badge-info">🚛 ${escapeHtml(it.camion_sugerido)} (${escapeHtml(it.dueno_sugerido)})</span>`
          : '');

    const saldoMostrar = it.cerrada ? it.saldo_neto : it.saldo_por_transferir;

    html += `
      <div class="ch-card ${it.cerrada ? 'cerrada' : ''}">
        <div class="ch-card-head" onclick="toggleChoferCardExpand('${safeAlias}')">
          <div class="ch-card-main">
            <div class="ch-card-title">
              <span>${escapeHtml(it.chofer)}</span>
              ${tipoBadge}
            </div>
            <div class="ch-card-meta">
              <span class="badge">🚚 ${it.total_viajes} viaje${it.total_viajes === 1 ? '' : 's'}</span>
              ${truckBadge}
              ${statusBadge}
            </div>
          </div>
          <div class="ch-card-right">
            <div class="small muted">${it.cerrada ? 'Liquidado' : 'A pagar'}</div>
            <div class="ch-card-saldo">${_chFmtMoney(saldoMostrar)}</div>
          </div>
        </div>
        ${isExp ? `
          <div class="ch-card-body">
            <div class="ch-breakdown">
              <div class="ch-breakdown-row"><span class="muted">Viajes (${it.total_viajes} × ${_chFmtMoney(it.tarifa_viaje)}):</span><b>${_chFmtMoney(it.total_viajes_monto)}</b></div>
              <div class="ch-breakdown-row"><span class="muted">Extras / Bonos:</span><b style="color:#86efac;">+${_chFmtMoney(it.total_extras)}</b></div>
              <div class="ch-breakdown-row"><span class="muted">Anticipos:</span><b style="color:#fbbf24;">-${_chFmtMoney(it.total_anticipos)}</b></div>
              <div class="ch-breakdown-row"><span class="muted">Descuentos:</span><b style="color:#fca5a5;">-${_chFmtMoney(it.total_descuentos)}</b></div>
              ${it.total_cierre_pagado > 0 ? `<div class="ch-breakdown-row"><span class="muted">Transferido cierre:</span><b>${_chFmtMoney(it.total_cierre_pagado)}</b></div>` : ''}
              <div class="ch-breakdown-row"><span class="muted">Saldo por transferir:</span><b style="color:#a5b4fc;">${_chFmtMoney(it.saldo_por_transferir)}</b></div>
            </div>

            ${it.movimientos.length ? `
              <div class="small" style="font-weight:700; margin-top:8px;">💸 Anticipos, Extras y Pagos (${it.movimientos.length})</div>
              <div class="ch-sublist">
                ${it.movimientos.map((m) => {
                  const sign = (m.tipo === 'BONO_EXTRA') ? '+' : '-';
                  const clr = (m.tipo === 'BONO_EXTRA') ? '#86efac' : (m.tipo === 'ANTICIPO' ? '#fbbf24' : '#93c5fd');
                  const safeMid = escapeHtml(m.id).replace(/'/g, "\\'");
                  return `
                    <div class="ch-subitem">
                      <div class="ch-subitem-left">
                        <div><b>${_chFmtDate(m.fecha)}</b> · ${escapeHtml(m.concepto || m.tipo)}</div>
                        <div class="small muted">
                          ${escapeHtml(m.tipo)}${m.a_cuenta_socio ? ` · 🚛 A cta. ${escapeHtml(m.dueno_imputado)} (${escapeHtml(m.camion_imputado)})` : ''}
                          ${m.link_comprobante ? ` · <a href="${escapeHtml(m.link_comprobante)}" target="_blank" style="color:#93c5fd;">Comprobante</a>` : ''}
                        </div>
                      </div>
                      <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                        <b style="color:${clr};">${sign}${_chFmtMoney(m.monto)}</b>
                        ${canCerrar ? `<button type="button" class="btn btn-sm btn-danger" style="padding:3px 7px;" onclick="deleteChoferPagoItem('${safeMid}')">🗑️</button>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : ''}

            <div class="small" style="font-weight:700; margin-top:8px;">📋 Viajes en la quincena (${it.viajes.length})</div>
            <div class="ch-sublist">
              ${it.viajes.length ? it.viajes.map((v) => `
                <div class="ch-subitem">
                  <div class="ch-subitem-left">
                    <div><b>${_chFmtDate(v.fecha)}</b> · ${escapeHtml(v.cliente || '-')} ${v.guia ? `· Guía ${escapeHtml(v.guia)}` : ''}</div>
                    <div class="small muted">${escapeHtml(v.contenedor || 'Sin contenedor')}${v.camion ? ` · 🚛 ${escapeHtml(v.camion)}` : ''}</div>
                  </div>
                  <span class="badge ${v.pagado ? 'badge-ok' : 'badge-warn'}">${v.pagado ? 'Col O: SI' : 'Col O: NO'}</span>
                </div>
              `).join('') : '<div class="small muted">Sin viajes registrados en Registro Viajes para este rango.</div>'}
            </div>

            <div class="ch-actions-grid">
              <button type="button" class="btn btn-sm btn-primary" onclick="shareChoferWhatsApp('${safeAlias}')">📲 WhatsApp</button>
              ${canPagar ? `<button type="button" class="btn btn-sm btn-outline" onclick="openChoferExtraModal('${safeAlias}')">⭐ + Extra / Bono</button>` : ''}
              ${canPagar ? `<button type="button" class="btn btn-sm btn-outline" onclick="prefillChoferAnticipo('${safeAlias}')">💸 + Anticipo</button>` : ''}
              ${canCerrar ? (
                it.cerrada
                  ? `<button type="button" class="btn btn-sm btn-outline" onclick="reopenChoferQuincena('${safeAlias}')">↩️ Reabrir Col O</button>`
                  : `<button type="button" class="btn btn-sm btn-success" onclick="openChoferCloseModal('${safeAlias}')">✅ Cerrar Quincena</button>`
              ) : ''}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  });

  if (all.length > visible.length) {
    html += `<button type="button" class="btn btn-outline btn-block" onclick="showMoreChoferesQuincenas()">Mostrar más (${all.length - visible.length} restantes)</button>`;
  }
  listEl.innerHTML = html;
}

/* ---------- RESUMEN WHATSAPP ---------- */

function _findChoferLiq(alias) {
  return (state.choferesMod.dashboard?.liquidaciones || []).find((x) => x.chofer === alias) || null;
}

function shareChoferWhatsApp(alias) {
  const it = _findChoferLiq(alias);
  const dash = state.choferesMod.dashboard;
  if (!it || !dash) return;

  const lines = [
    `*LIQUIDACIÓN QUINCENAL — ${it.chofer}*`,
    `Período: ${dash.bounds?.label || dash.quincena} (${dash.mes})`,
    `────────────────────`,
    `• Viajes realizados: *${it.total_viajes}* × ${_chFmtMoney(it.tarifa_viaje)} = *${_chFmtMoney(it.total_viajes_monto)}*`
  ];
  if (it.total_extras > 0) {
    lines.push(`• Extras / Bonos: *+${_chFmtMoney(it.total_extras)}*`);
    it.movimientos.filter((m) => m.tipo === 'BONO_EXTRA').forEach((m) => {
      lines.push(`   - ${_chFmtDate(m.fecha)} ${m.concepto}: +${_chFmtMoney(m.monto)}`);
    });
  }
  if (it.total_anticipos > 0) {
    lines.push(`• Anticipos descontados: *-${_chFmtMoney(it.total_anticipos)}*`);
    it.movimientos.filter((m) => m.tipo === 'ANTICIPO').forEach((m) => {
      lines.push(`   - ${_chFmtDate(m.fecha)} ${m.concepto}: -${_chFmtMoney(m.monto)}`);
    });
  }
  if (it.total_descuentos > 0) {
    lines.push(`• Otros descuentos: *-${_chFmtMoney(it.total_descuentos)}*`);
  }
  lines.push(`────────────────────`);
  lines.push(`*TOTAL A PAGAR: ${_chFmtMoney(it.saldo_neto)}*`);
  if (it.total_cierre_pagado > 0 && it.saldo_por_transferir !== it.saldo_neto) {
    lines.push(`Transferido cierre: ${_chFmtMoney(it.total_cierre_pagado)} | Saldo: ${_chFmtMoney(it.saldo_por_transferir)}`);
  }

  const msg = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(msg).catch(() => {});
  }
  const phoneDigits = String(it.telefono || '').replace(/[^\d]/g, '');
  const waUrl = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank');
  showToast('Resumen copiado y abierto en WhatsApp.', 'ok');
}

/* ---------- MODALES: EXTRA RÁPIDO Y CIERRE COL O ---------- */

function openChoferExtraModal(alias) {
  const it = _findChoferLiq(alias);
  if (!it) return;
  state.choferesMod.extraTarget = it;
  document.getElementById('chExtraTitle').textContent = `⭐ Extra / Bono — ${it.chofer}`;
  document.getElementById('chExtraMonto').value = '';
  document.getElementById('chExtraFecha').value = todayIso();
  document.getElementById('chExtraConcepto').value = '';
  document.getElementById('choferExtraModal').classList.add('open');
}

async function submitChoferExtraModal() {
  const target = state.choferesMod.extraTarget;
  if (!target) return;
  const monto = Math.round(Number(document.getElementById('chExtraMonto').value || 0));
  const fecha = document.getElementById('chExtraFecha').value || todayIso();
  const concepto = String(document.getElementById('chExtraConcepto').value || '').trim() || 'Extra viaje región';
  if (monto <= 0) {
    showToast('Ingresa un monto mayor a $0.', 'err');
    return;
  }
  showLoader('Guardando extra...');
  try {
    await apiCall('save_chofer_pago', {
      chofer: target.chofer,
      tipo: 'BONO_EXTRA',
      monto,
      fecha,
      mes: state.choferesMod.month,
      quincena: state.choferesMod.quincena,
      concepto,
      camion_imputado: target.camion_sugerido || 'SOCIEDAD',
      dueno_imputado: target.dueno_sugerido || 'Sociedad',
      a_cuenta_socio: Boolean(target.a_cuenta_socio_default)
    });
    closeModal('choferExtraModal');
    showToast(`Extra de ${_chFmtMoney(monto)} agregado a ${target.chofer}.`, 'ok');
    await loadChoferesDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo guardar el extra.', 'err');
  } finally {
    hideLoader();
  }
}

function _computeChoferCloseDistribution(target, totalMonto) {
  const monto = Math.max(0, Math.round(Number(totalMonto) || 0));
  const list = Array.isArray(target?.desglose_camiones) ? target.desglose_camiones : [];
  if (!list.length || monto <= 0) return [];

  const sumSaldo = list.reduce((a, d) => a + Math.max(0, Number(d.saldo_sugerido) || 0), 0);
  const sumViajes = list.reduce((a, d) => a + Math.max(0, Number(d.viajes) || 0), 0);
  const useSaldo = sumSaldo > 0;
  const denom = useSaldo ? sumSaldo : (sumViajes || list.length);

  let assigned = 0;
  const out = list.map((d) => {
    const weight = useSaldo ? Math.max(0, Number(d.saldo_sugerido) || 0) : Math.max(0, Number(d.viajes) || 0);
    const share = denom > 0 ? Math.round((monto * weight) / denom) : 0;
    assigned += share;
    return {
      camion: d.camion,
      dueno: d.dueno,
      empresa: d.empresa || '',
      viajes: d.viajes || 0,
      a_cuenta_socio: Boolean(d.a_cuenta_socio),
      monto: share
    };
  });

  // Ajustar diferencia de redondeo ($1-$2) en el camión principal
  const diff = monto - assigned;
  if (diff !== 0 && out.length) {
    out[0].monto = Math.max(0, out[0].monto + diff);
  }
  return out.filter((x) => x.monto > 0);
}

function renderChoferCloseDistribution() {
  const box = document.getElementById('chCloseAutoBox');
  const target = state.choferesMod.closeTarget;
  if (!box || !target) return;

  const monto = Math.round(Number(document.getElementById('chCloseMonto')?.value || 0));
  const dist = _computeChoferCloseDistribution(target, monto);

  if (!dist.length) {
    box.innerHTML = `<div class="small muted">Ingresa un monto mayor a $0 para ver la imputación automática por patente.</div>`;
    return;
  }

  box.innerHTML = `
    <div class="small" style="font-weight:700; margin-bottom:6px;">🚛 Se imputará automáticamente por patente/empresa:</div>
    <div class="ch-sublist" style="margin:0;">
      ${dist.map((d) => `
        <div class="ch-subitem">
          <div class="ch-subitem-left">
            <div><b>${escapeHtml(d.camion)}</b> · ${escapeHtml(d.dueno)} <span class="muted">(${d.viajes} viaje${d.viajes === 1 ? '' : 's'})</span></div>
            <div class="small muted">${d.empresa ? escapeHtml(d.empresa) : 'Flota propia'}${d.a_cuenta_socio ? ' · A cta. socio (Mod. 7)' : ''}</div>
          </div>
          <b style="color:#a5b4fc;">${_chFmtMoney(d.monto)}</b>
        </div>
      `).join('')}
    </div>
  `;
}

function openChoferCloseModal(alias) {
  const it = _findChoferLiq(alias);
  if (!it) return;
  populateChoferesModSelects();
  state.choferesMod.closeTarget = it;
  document.getElementById('chCloseTitle').textContent = `✅ Cerrar Quincena — ${it.chofer}`;
  document.getElementById('chCloseSummary').innerHTML = `
    <div>Se marcarán <b>${it.viajes_pendientes} viaje${it.viajes_pendientes === 1 ? '' : 's'}</b> con <b>Col O = SI</b> en <code>Registro Viajes</code>.</div>
    <div style="margin-top:4px;">Devengado: <b>${_chFmtMoney(it.total_devengado)}</b> · Anticipos: <b>-${_chFmtMoney(it.total_anticipos)}</b> · Saldo a transferir: <b style="color:#a5b4fc;">${_chFmtMoney(it.saldo_por_transferir)}</b></div>
  `;
  const chkReg = document.getElementById('chCloseRegPago');
  chkReg.checked = it.saldo_por_transferir > 0;
  document.getElementById('chCloseMonto').value = it.saldo_por_transferir || 0;
  document.getElementById('chCloseFecha').value = todayIso();
  document.getElementById('chCloseCamion').value = it.camion_sugerido || 'SOCIEDAD';
  onChoferCloseCamionChange();
  document.getElementById('chCloseACuentaSocio').checked = Boolean(it.a_cuenta_socio_default);
  const chkAuto = document.getElementById('chCloseAutoDist');
  if (chkAuto) chkAuto.checked = Array.isArray(it.desglose_camiones) && it.desglose_camiones.length > 0;
  toggleChoferClosePagoFields();
  renderChoferCloseDistribution();
  document.getElementById('choferCloseModal').classList.add('open');
}

function toggleChoferClosePagoFields() {
  const show = Boolean(document.getElementById('chCloseRegPago')?.checked);
  const auto = Boolean(document.getElementById('chCloseAutoDist')?.checked);
  const f = document.getElementById('chClosePagoFields');
  const autoBox = document.getElementById('chCloseAutoBox');
  const manBox = document.getElementById('chCloseManualTruckBox');
  if (f) f.style.display = show ? 'block' : 'none';
  if (autoBox) autoBox.style.display = (show && auto) ? 'block' : 'none';
  if (manBox) manBox.style.display = (show && !auto) ? 'block' : 'none';
  if (show && auto) renderChoferCloseDistribution();
}

function onChoferCloseCamionChange() {
  const pat = document.getElementById('chCloseCamion')?.value || 'SOCIEDAD';
  const info = _chResolveTruckOwner(pat);
  const dEl = document.getElementById('chCloseDueno');
  if (dEl) dEl.value = info.dueno;
  const sEl = document.getElementById('chCloseACuentaSocio');
  if (sEl) sEl.checked = info.defaultSocio;
}

async function submitChoferCloseQuincena() {
  const target = state.choferesMod.closeTarget;
  if (!target) return;
  const registrarPago = Boolean(document.getElementById('chCloseRegPago')?.checked);
  const montoPago = Math.round(Number(document.getElementById('chCloseMonto')?.value || 0));
  const useAutoDist = Boolean(document.getElementById('chCloseAutoDist')?.checked);
  if (registrarPago && montoPago <= 0) {
    showToast('Ingresa el monto transferido o desmarca la casilla de registrar pago.', 'err');
    return;
  }
  const distribucion = (registrarPago && useAutoDist)
    ? _computeChoferCloseDistribution(target, montoPago)
    : [];

  showLoader('Cerrando quincena en Registro Viajes...');
  try {
    await apiCall('close_chofer_quincena', {
      chofer: target.chofer,
      row_numbers: target.pending_row_nums,
      reopen: false,
      registrar_pago: registrarPago,
      monto_pago: montoPago,
      fecha_pago: document.getElementById('chCloseFecha')?.value || todayIso(),
      mes: state.choferesMod.month,
      quincena: state.choferesMod.quincena,
      camion_imputado: document.getElementById('chCloseCamion')?.value || 'SOCIEDAD',
      dueno_imputado: document.getElementById('chCloseDueno')?.value || 'Sociedad',
      a_cuenta_socio: Boolean(document.getElementById('chCloseACuentaSocio')?.checked),
      distribucion_pagos: distribucion
    });
    closeModal('choferCloseModal');
    state.flujo.dashboard = null; // Invalida caché Flujo de Caja
    showToast(`Quincena cerrada para ${target.chofer} (Col O = SI).`, 'ok');
    await loadChoferesDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo cerrar la quincena.', 'err');
  } finally {
    hideLoader();
  }
}

async function reopenChoferQuincena(alias) {
  const it = _findChoferLiq(alias);
  if (!it || !it.paid_row_nums.length) return;
  if (!confirm(`¿Volver a marcar Col O = NO en los ${it.paid_row_nums.length} viajes de ${it.chofer} en esta quincena?`)) return;
  showLoader('Reabriendo Col O...');
  try {
    await apiCall('close_chofer_quincena', {
      chofer: it.chofer,
      row_numbers: it.paid_row_nums,
      reopen: true
    });
    showToast(`Quincena reabierta para ${it.chofer}.`, 'info');
    await loadChoferesDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo reabrir.', 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- FORMULARIO NUEVO ANTICIPO / PAGO + IA + WEB SHARE TARGET ---------- */

function prefillChoferAnticipo(alias) {
  const it = _findChoferLiq(alias);
  populateChoferesModSelects();
  resetChoferPagoForm();
  document.getElementById('chPagoTipo').value = 'ANTICIPO';
  document.getElementById('chPagoChofer').value = alias;
  if (it) {
    document.getElementById('chPagoCamion').value = it.camion_sugerido || 'SOCIEDAD';
    onChoferPagoCamionChange();
    document.getElementById('chPagoACuentaSocio').checked = Boolean(it.a_cuenta_socio_default);
  } else {
    onChoferPagoChoferChange();
  }
  document.getElementById('chPagoQuincena').value = state.choferesMod.quincena || 'Q1';
  switchTab('choferes-pago');
}

function resetChoferPagoForm() {
  clearChoferReceiptFile();
  const aiB = document.getElementById('chAiBanner');
  if (aiB) { aiB.style.display = 'none'; aiB.innerHTML = ''; }
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal('chPagoTipo', 'ANTICIPO');
  setVal('chPagoChofer', '');
  setVal('chPagoFecha', todayIso());
  setVal('chPagoMonto', '');
  setVal('chPagoConcepto', '');
  setVal('chPagoBanco', '');
  setVal('chPagoNumOp', '');
  setVal('chPagoCamion', 'SOCIEDAD');
  setVal('chPagoDueno', 'Sociedad');
  setVal('chPagoDestIA', '');
  const chk = document.getElementById('chPagoACuentaSocio');
  if (chk) chk.checked = false;
  onChoferPagoFechaChange();
}

function onChoferPagoTipoChange() {
  const tipo = document.getElementById('chPagoTipo')?.value || 'ANTICIPO';
  const cInp = document.getElementById('chPagoConcepto');
  if (cInp && !cInp.value.trim()) {
    if (tipo === 'BONO_EXTRA') cInp.placeholder = 'Ej: Extra viaje 7ª Región';
    else if (tipo === 'CIERRE_QUINCENA') cInp.placeholder = 'Ej: Cierre quincena';
    else if (tipo === 'DESCUENTO') cInp.placeholder = 'Ej: Descuento manual';
    else cInp.placeholder = 'Ej: Anticipo quincena';
  }
}

function onChoferPagoChoferChange() {
  const alias = document.getElementById('chPagoChofer')?.value || '';
  if (!alias) return;
  const cfg = (state.catalog.choferes_config || []).find((c) => c.alias === alias);
  const pat = cfg && cfg.patente_asignada ? cfg.patente_asignada : 'SOCIEDAD';
  const camSel = document.getElementById('chPagoCamion');
  if (camSel) {
    camSel.value = pat;
    if (camSel.value !== pat) camSel.value = 'SOCIEDAD';
  }
  onChoferPagoCamionChange();
}

function onChoferPagoCamionChange() {
  const pat = document.getElementById('chPagoCamion')?.value || 'SOCIEDAD';
  const info = _chResolveTruckOwner(pat);
  const dEl = document.getElementById('chPagoDueno');
  if (dEl) dEl.value = info.dueno;
  const sEl = document.getElementById('chPagoACuentaSocio');
  if (sEl) sEl.checked = info.defaultSocio;
}

function onChoferPagoFechaChange() {
  const f = document.getElementById('chPagoFecha')?.value || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
    const day = parseInt(f.slice(8, 10), 10) || 1;
    const qSel = document.getElementById('chPagoQuincena');
    if (qSel) qSel.value = day <= 15 ? 'Q1' : 'Q2';
  }
}

function _chReadFileForUpload(file) {
  return new Promise((resolve, reject) => {
    const mime = file.type || 'image/jpeg';
    if (mime.includes('pdf') || (file.name || '').toLowerCase().endsWith('.pdf')) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        resolve({
          name: file.name || 'comprobante.pdf',
          mimeType: 'application/pdf',
          dataUrl,
          base64: dataUrl.split(',')[1] || ''
        });
      };
      reader.onerror = () => reject(new Error('No se pudo leer el PDF.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1600;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const outUrl = canvas.toDataURL('image/jpeg', 0.86);
        resolve({
          name: file.name || 'comprobante.jpg',
          mimeType: 'image/jpeg',
          dataUrl: outUrl,
          base64: outUrl.split(',')[1] || ''
        });
      };
      img.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

async function handleChoferReceiptSelected(fileList, inputEl) {
  const file = fileList && fileList[0];
  if (inputEl) inputEl.value = '';
  if (!file) return;
  try {
    const prepared = await _chReadFileForUpload(file);
    _setChoferReceiptPreview(prepared);
  } catch (err) {
    showToast(err.message || 'Error al cargar archivo.', 'err');
  }
}

function _setChoferReceiptPreview(fileObj) {
  state.choferesMod.receiptFile = fileObj;
  const box = document.getElementById('chReceiptPreviewBox');
  const thumb = document.getElementById('chReceiptThumb');
  const pdfBadge = document.getElementById('chReceiptPdfBadge');
  const nameEl = document.getElementById('chReceiptName');
  const stEl = document.getElementById('chReceiptStatus');
  if (!box) return;
  box.style.display = 'block';
  if (fileObj.mimeType.includes('pdf')) {
    if (thumb) thumb.style.display = 'none';
    if (pdfBadge) pdfBadge.style.display = 'inline-flex';
  } else {
    if (thumb) { thumb.src = fileObj.dataUrl; thumb.style.display = 'block'; }
    if (pdfBadge) pdfBadge.style.display = 'none';
  }
  if (nameEl) nameEl.textContent = fileObj.name || 'comprobante.jpg';
  if (stEl) stEl.textContent = 'Listo para analizar con IA';
}

function clearChoferReceiptFile() {
  state.choferesMod.receiptFile = null;
  const box = document.getElementById('chReceiptPreviewBox');
  if (box) box.style.display = 'none';
}

async function analyzeChoferReceipt() {
  const fileObj = state.choferesMod.receiptFile;
  if (!fileObj || !fileObj.base64) {
    showToast('Primero sube o comparte un comprobante.', 'err');
    return;
  }
  showLoader('Leyendo comprobante con IA...');
  try {
    const res = await apiCall('extract_chofer_comprobante', {
      file: {
        base64: fileObj.base64,
        mimeType: fileObj.mimeType,
        name: fileObj.name
      }
    });
    const ext = res.extraccion || {};
    populateChoferesModSelects();

    if (ext.monto > 0) document.getElementById('chPagoMonto').value = ext.monto;
    if (ext.fecha) {
      document.getElementById('chPagoFecha').value = ext.fecha;
      onChoferPagoFechaChange();
    }
    if (ext.quincena) document.getElementById('chPagoQuincena').value = ext.quincena;
    if (ext.chofer) document.getElementById('chPagoChofer').value = ext.chofer;
    if (ext.concepto) document.getElementById('chPagoConcepto').value = ext.concepto;
    if (ext.banco) document.getElementById('chPagoBanco').value = ext.banco;
    if (ext.numero_operacion) document.getElementById('chPagoNumOp').value = ext.numero_operacion;
    if (ext.camion_imputado) {
      const camSel = document.getElementById('chPagoCamion');
      camSel.value = ext.camion_imputado;
      if (camSel.value !== ext.camion_imputado) camSel.value = 'SOCIEDAD';
      onChoferPagoCamionChange();
    }
    if (typeof ext.a_cuenta_socio === 'boolean') {
      document.getElementById('chPagoACuentaSocio').checked = ext.a_cuenta_socio;
    }
    document.getElementById('chPagoDestIA').value =
      [ext.destinatario_nombre, ext.destinatario_rut].filter(Boolean).join(' · ');

    const stEl = document.getElementById('chReceiptStatus');
    if (stEl) {
      stEl.textContent = `Leído con ${res.modelo_usado || 'Gemini'}${res.reforzado_flash ? ' (refuerzo Flash)' : ''}`;
    }

    const banner = document.getElementById('chAiBanner');
    if (banner) {
      const sem = res.semaforo || 'AMARILLO';
      const badgeCls = sem === 'VERDE' ? 'badge-ok' : (sem === 'ROJO' ? 'badge-rojo' : 'badge-warn');
      const warns = (res.advertencias || []).map((w) => `<li>${escapeHtml(w)}</li>`).join('');
      banner.style.display = 'block';
      banner.innerHTML = `
        <div class="card" style="margin:0; padding:10px 12px; background:rgba(15,23,42,0.65);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span class="badge ${badgeCls}">Semáforo IA: ${escapeHtml(sem)}</span>
            <span class="small muted">Destinatario: <b>${escapeHtml(ext.destinatario_nombre || '-')}</b></span>
          </div>
          ${warns ? `<ul class="small" style="margin:6px 0 0 18px; color:#fcd34d;">${warns}</ul>` : '<div class="small muted" style="margin-top:6px;">Revisa los datos precargados y presiona <b>Confirmar y Guardar</b>.</div>'}
        </div>
      `;
    }
    showToast('Comprobante analizado. Confirma los datos y guarda.', 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo analizar el comprobante.', 'err');
  } finally {
    hideLoader();
  }
}

async function consumePendingShareTargetIfAny() {
  state.choferesMod.pendingSharedTarget = false;
  if (!('caches' in window)) return;
  try {
    const shareCache = await caches.open('guias-stp-share-inbox');
    const cachedResp = await shareCache.match('./_shared_file');
    if (!cachedResp) return;

    const blob = await cachedResp.blob();
    const fileName = decodeURIComponent(cachedResp.headers.get('X-File-Name') || 'comprobante_compartido.jpg');
    const mimeType = cachedResp.headers.get('Content-Type') || blob.type || 'image/jpeg';
    await shareCache.delete('./_shared_file');

    const file = new File([blob], fileName, { type: mimeType });
    openModule('choferes');
    switchTab('choferes-pago');
    resetChoferPagoForm();

    const prepared = await _chReadFileForUpload(file);
    _setChoferReceiptPreview(prepared);
    showToast('Comprobante recibido desde Compartir. Analizando con IA...', 'info');
    await analyzeChoferReceipt();
  } catch (err) {
    showToast('No se pudo cargar el comprobante compartido.', 'err');
  }
}

async function submitChoferPago() {
  const chofer = document.getElementById('chPagoChofer')?.value || '';
  const tipo = document.getElementById('chPagoTipo')?.value || 'ANTICIPO';
  const fecha = document.getElementById('chPagoFecha')?.value || todayIso();
  const quincena = document.getElementById('chPagoQuincena')?.value || 'Q1';
  const monto = Math.round(Number(document.getElementById('chPagoMonto')?.value || 0));
  const concepto = String(document.getElementById('chPagoConcepto')?.value || '').trim();
  const banco = String(document.getElementById('chPagoBanco')?.value || '').trim();
  const numero_operacion = String(document.getElementById('chPagoNumOp')?.value || '').trim();
  const camion_imputado = document.getElementById('chPagoCamion')?.value || 'SOCIEDAD';
  const dueno_imputado = document.getElementById('chPagoDueno')?.value || 'Sociedad';
  const a_cuenta_socio = Boolean(document.getElementById('chPagoACuentaSocio')?.checked);
  const destinatario_ia = document.getElementById('chPagoDestIA')?.value || '';

  if (!chofer) { showToast('Selecciona un chofer.', 'err'); return; }
  if (monto <= 0) { showToast('Ingresa un monto mayor a $0.', 'err'); return; }

  const payload = {
    chofer,
    tipo,
    fecha,
    mes: fecha.slice(0, 7),
    quincena,
    monto,
    concepto,
    banco,
    numero_operacion,
    camion_imputado,
    dueno_imputado,
    a_cuenta_socio,
    destinatario_ia
  };
  if (state.choferesMod.receiptFile && state.choferesMod.receiptFile.base64) {
    payload.comprobante_file = {
      base64: state.choferesMod.receiptFile.base64,
      mimeType: state.choferesMod.receiptFile.mimeType,
      name: state.choferesMod.receiptFile.name
    };
  }

  showLoader('Guardando movimiento y respaldando comprobante...');
  try {
    await apiCall('save_chofer_pago', payload);
    state.choferesMod.month = payload.mes;
    state.choferesMod.quincena = payload.quincena;
    state.flujo.dashboard = null; // Invalida caché Flujo de Caja
    resetChoferPagoForm();
    showToast('Movimiento guardado correctamente.', 'ok');
    switchTab('choferes-quincenas');
    await loadChoferesDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo guardar el movimiento.', 'err');
  } finally {
    hideLoader();
  }
}

/* ---------- HISTORIAL DE MOVIMIENTOS (ACORDEÓN + PAGINACIÓN 10 EN 10) ---------- */

function toggleChoferHistExpand(id) {
  if (state.choferesMod.histExpanded.has(id)) {
    state.choferesMod.histExpanded.delete(id);
  } else {
    state.choferesMod.histExpanded.add(id);
  }
  renderChoferesHistorial();
}

function showMoreChoferesHistorial() {
  state.choferesMod.histLimit += 10;
  renderChoferesHistorial();
}

function renderChoferesHistorial() {
  const dash = state.choferesMod.dashboard;
  const container = document.getElementById('choferesHistorialList');
  if (!container) return;
  if (!dash) {
    container.innerHTML = `<div class="card small muted">Sin datos cargados todavía.</div>`;
    return;
  }

  const f = state.choferesMod.histFilter || 'ALL';
  const q = state.choferesMod.histSearch || '';
  const all = (dash.historial_mes || []).filter((m) => {
    if (f === 'SOCIO' && !m.a_cuenta_socio) return false;
    if (f !== 'ALL' && f !== 'SOCIO' && m.tipo !== f) return false;
    if (q) {
      const hay = `${m.chofer} ${m.concepto} ${m.camion_imputado} ${m.dueno_imputado} ${m.banco} ${m.numero_operacion}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!all.length) {
    container.innerHTML = `<div class="card small muted" style="text-align:center;">No hay movimientos registrados para este mes/filtro.</div>`;
    return;
  }

  const canEdit = hasPerm('choferes_pagar') || hasPerm('choferes_cerrar');
  const canDelete = hasPerm('choferes_cerrar');
  const visible = all.slice(0, state.choferesMod.histLimit);
  let html = '';

  visible.forEach((m) => {
    const isExp = state.choferesMod.histExpanded.has(m.id);
    const safeId = escapeHtml(m.id).replace(/'/g, "\\'");
    const tipoLabels = {
      ANTICIPO: { lbl: 'Anticipo', cls: 'badge-warn' },
      CIERRE_QUINCENA: { lbl: 'Cierre Quincena', cls: 'badge-ok' },
      BONO_EXTRA: { lbl: 'Extra / Bono', cls: 'badge-info' },
      DESCUENTO: { lbl: 'Descuento', cls: 'badge-rojo' }
    };
    const tl = tipoLabels[m.tipo] || { lbl: m.tipo, cls: '' };

    html += `
      <div class="ch-card">
        <div class="ch-card-head" onclick="toggleChoferHistExpand('${safeId}')">
          <div class="ch-card-main">
            <div class="ch-card-title">${escapeHtml(m.chofer)} <span class="badge ${tl.cls}">${tl.lbl}</span></div>
            <div class="ch-card-meta">
              <span class="badge">📅 ${_chFmtDate(m.fecha)} (${escapeHtml(m.quincena)})</span>
              ${m.a_cuenta_socio ? `<span class="badge badge-info">🚛 A cta. ${escapeHtml(m.dueno_imputado)} (${escapeHtml(m.camion_imputado)})</span>` : ''}
            </div>
          </div>
          <div class="ch-card-right">
            <div class="ch-card-saldo">${_chFmtMoney(m.monto)}</div>
          </div>
        </div>
        ${isExp ? `
          <div class="ch-card-body">
            <div style="display:flex; flex-direction:column; gap:4px; font-size:13px;">
              <div><span class="muted">Concepto:</span> <b>${escapeHtml(m.concepto || '-')}</b></div>
              <div><span class="muted">Imputación:</span> <b>${escapeHtml(m.camion_imputado)} (${escapeHtml(m.dueno_imputado)})</b> · A cta. socio: <b>${m.a_cuenta_socio ? 'SÍ' : 'NO'}</b></div>
              ${m.banco || m.numero_operacion ? `<div><span class="muted">Banco / Op.:</span> ${escapeHtml(m.banco || '-')} ${m.numero_operacion ? '· #' + escapeHtml(m.numero_operacion) : ''}</div>` : ''}
              ${m.destinatario_ia ? `<div><span class="muted">Destinatario IA:</span> ${escapeHtml(m.destinatario_ia)}</div>` : ''}
              <div class="small muted">Registrado por ${escapeHtml(m.creado_por || '-')} · ${escapeHtml(m.creado_en || '')}</div>
            </div>
            <div class="btn-row" style="margin-top:10px;">
              ${m.link_comprobante ? `<a class="btn btn-sm btn-outline" style="flex:1; text-align:center;" href="${escapeHtml(m.link_comprobante)}" target="_blank">🖼️ Ver Comprobante Drive</a>` : ''}
              ${canEdit ? `<button type="button" class="btn btn-sm btn-outline" onclick="openChoferEditPagoModal('${safeId}')">✏️ Editar</button>` : ''}
              ${canDelete ? `<button type="button" class="btn btn-sm btn-danger" onclick="deleteChoferPagoItem('${safeId}')">🗑️ Eliminar</button>` : ''}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  });

  if (all.length > visible.length) {
    html += `<button type="button" class="btn btn-outline btn-block" onclick="showMoreChoferesHistorial()">Mostrar más (${all.length - visible.length} restantes)</button>`;
  }
  container.innerHTML = html;
}

function openChoferEditPagoModal(id) {
  const list = state.choferesMod.dashboard?.historial_mes || [];
  const item = list.find((m) => m.id === id);
  if (!item) {
    showToast('No se encontró el movimiento para editar.', 'err');
    return;
  }
  populateChoferesModSelects();
  document.getElementById('chEditId').value = item.id;
  document.getElementById('chEditTipo').value = item.tipo || 'ANTICIPO';
  const chSel = document.getElementById('chEditChofer');
  if (chSel) {
    if (item.chofer && !Array.from(chSel.options).some((o) => o.value === item.chofer)) {
      const opt = document.createElement('option');
      opt.value = item.chofer;
      opt.textContent = item.chofer;
      chSel.appendChild(opt);
    }
    chSel.value = item.chofer || '';
  }
  document.getElementById('chEditFecha').value = item.fecha || todayIso();
  document.getElementById('chEditQuincena').value = item.quincena || 'Q1';
  document.getElementById('chEditMonto').value = item.monto || 0;
  document.getElementById('chEditConcepto').value = item.concepto || '';
  document.getElementById('chEditBanco').value = item.banco || '';
  document.getElementById('chEditNumOp').value = item.numero_operacion || '';
  const camSel = document.getElementById('chEditCamion');
  if (camSel) {
    camSel.value = item.camion_imputado || 'SOCIEDAD';
    if (camSel.value !== (item.camion_imputado || 'SOCIEDAD')) camSel.value = 'SOCIEDAD';
  }
  document.getElementById('chEditDueno').value = item.dueno_imputado || 'Sociedad';
  document.getElementById('chEditACuentaSocio').checked = Boolean(item.a_cuenta_socio);
  document.getElementById('choferEditPagoModal').classList.add('open');
}

function onChoferEditFechaChange() {
  const f = document.getElementById('chEditFecha')?.value || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
    const day = parseInt(f.slice(8, 10), 10) || 1;
    const qSel = document.getElementById('chEditQuincena');
    if (qSel) qSel.value = day <= 15 ? 'Q1' : 'Q2';
  }
}

function onChoferEditCamionChange() {
  const pat = document.getElementById('chEditCamion')?.value || 'SOCIEDAD';
  const info = _chResolveTruckOwner(pat);
  const dEl = document.getElementById('chEditDueno');
  if (dEl) dEl.value = info.dueno;
  const sEl = document.getElementById('chEditACuentaSocio');
  if (sEl) sEl.checked = info.defaultSocio;
}

async function submitChoferEditPago() {
  const id = document.getElementById('chEditId')?.value || '';
  const chofer = document.getElementById('chEditChofer')?.value || '';
  const tipo = document.getElementById('chEditTipo')?.value || 'ANTICIPO';
  const fecha = document.getElementById('chEditFecha')?.value || todayIso();
  const quincena = document.getElementById('chEditQuincena')?.value || 'Q1';
  const monto = Math.round(Number(document.getElementById('chEditMonto')?.value || 0));
  const concepto = String(document.getElementById('chEditConcepto')?.value || '').trim();
  const banco = String(document.getElementById('chEditBanco')?.value || '').trim();
  const numero_operacion = String(document.getElementById('chEditNumOp')?.value || '').trim();
  const camion_imputado = document.getElementById('chEditCamion')?.value || 'SOCIEDAD';
  const dueno_imputado = document.getElementById('chEditDueno')?.value || 'Sociedad';
  const a_cuenta_socio = Boolean(document.getElementById('chEditACuentaSocio')?.checked);

  if (!chofer) { showToast('Selecciona un chofer.', 'err'); return; }
  if (monto <= 0) { showToast('Ingresa un monto mayor a $0.', 'err'); return; }

  showLoader('Guardando cambios...');
  try {
    await apiCall('update_chofer_pago', {
      id,
      chofer,
      tipo,
      fecha,
      mes: fecha.slice(0, 7),
      quincena,
      monto,
      concepto,
      banco,
      numero_operacion,
      camion_imputado,
      dueno_imputado,
      a_cuenta_socio
    });
    closeModal('choferEditPagoModal');
    state.flujo.dashboard = null;
    showToast('Movimiento actualizado.', 'ok');
    await loadChoferesDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo actualizar el movimiento.', 'err');
  } finally {
    hideLoader();
  }
}

async function deleteChoferPagoItem(id) {
  if (!confirm('¿Eliminar este movimiento de chofer?')) return;
  showLoader('Eliminando movimiento...');
  try {
    await apiCall('delete_chofer_pago', { id });
    state.flujo.dashboard = null;
    showToast('Movimiento eliminado.', 'info');
    await loadChoferesDashboard(false);
  } catch (err) {
    showToast(err.message || 'No se pudo eliminar.', 'err');
  } finally {
    hideLoader();
  }
}


/* ============================================================================
   MÓDULO 7: LIQUIDACIONES (SOCIOS / DUEÑOS Y TERCEROS / FLETEROS)
   Exclusivo Admin General (APP_PIN)
============================================================================ */

const _LIQ_MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function _liqCurrentMonthIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function _liqMonthLabelEs(monthIso) {
  if (!monthIso || !/^\d{4}-\d{2}$/.test(monthIso)) return monthIso || '';
  const [y, m] = monthIso.split('-').map(Number);
  return `${_LIQ_MONTH_NAMES_ES[(m || 1) - 1] || m} ${y}`;
}

function _liqFmtDateCL(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

function _liqFmtShortDayMonth(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  return `${iso.slice(8, 10)}-${iso.slice(5, 7)}`;
}

function _liqAddDaysIso(iso, days) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  dt.setDate(dt.getDate() + (parseInt(days, 10) || 0));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function _liqReadFileBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const comma = res.indexOf(',');
      resolve({
        name: file.name || 'archivo',
        mimeType: file.type || 'application/octet-stream',
        base64: comma >= 0 ? res.slice(comma + 1) : res
      });
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function initLiquidacionesModule() {
  if (!state.liq.month) {
    state.liq.month = _liqCurrentMonthIso();
  }
  const mInput = document.getElementById('liqSocioMonthInput');
  if (mInput) mInput.value = state.liq.month;

  if (!state.liq.sociosCatalog.length) {
    loadLiqSociosCatalog();
  } else {
    renderLiqSociosPills();
  }
}

/* ========================= 7A. SOCIOS / DUEÑOS ========================= */

async function loadLiqSociosCatalog() {
  const pillsEl = document.getElementById('liqSociosPills');
  if (pillsEl) pillsEl.innerHTML = '<span class="small muted">Cargando socios...</span>';
  try {
    const res = await apiCall('get_liq_socios_catalog');
    state.liq.sociosCatalog = res.socios || [];
    renderLiqSociosPills();
  } catch (err) {
    if (pillsEl) pillsEl.innerHTML = `<span class="small" style="color:#fca5a5;">${escapeHtml(err.message)}</span>`;
  }
}

function renderLiqSociosPills() {
  const pillsEl = document.getElementById('liqSociosPills');
  if (!pillsEl) return;
  const list = state.liq.sociosCatalog || [];
  if (!list.length) {
    pillsEl.innerHTML = '<span class="small muted">Sin socios configurados en Ajustes → Flota</span>';
    return;
  }
  pillsEl.innerHTML = list.map((s) => {
    const active = state.liq.selectedSocio === s.nombre ? 'active' : '';
    return `<button type="button" class="liq-pill ${active}" onclick="selectLiqSocio('${escapeHtml(s.nombre)}')">${escapeHtml(s.nombre)}</button>`;
  }).join('');
}

function selectLiqSocio(nombre) {
  if (state.liq.sheet && state.liq.sheet.dirty && state.liq.selectedSocio && state.liq.selectedSocio !== nombre) {
    if (!confirm(`Tienes cambios sin guardar en ${state.liq.selectedSocio}. ¿Cambiar a ${nombre} igualmente?`)) {
      return;
    }
  }
  state.liq.selectedSocio = nombre;
  renderLiqSociosPills();
  loadLiqSocio(false);
}

function onLiqSocioMonthChange() {
  const inp = document.getElementById('liqSocioMonthInput');
  if (!inp || !inp.value) return;
  state.liq.month = inp.value;
  if (state.liq.selectedSocio) {
    loadLiqSocio(false);
  }
}

function stepLiqSocioMonth(delta) {
  const cur = state.liq.month || _liqCurrentMonthIso();
  const [y, m] = cur.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0);
  state.liq.month = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  const inp = document.getElementById('liqSocioMonthInput');
  if (inp) inp.value = state.liq.month;
  if (state.liq.selectedSocio) {
    loadLiqSocio(false);
  }
}

function _mergeLiqAutoList(savedList, autoList, excludedSet) {
  const out = Array.isArray(savedList) ? savedList.map((it) => Object.assign({}, it)) : [];
  const seenKeys = new Set(out.map((x) => x.source_key).filter(Boolean));
  (autoList || []).forEach((item) => {
    if (item.source_key && (seenKeys.has(item.source_key) || excludedSet.has(item.source_key))) return;
    out.push(Object.assign({}, item));
  });
  return out;
}

function _buildLiqSocioSheetModel(res) {
  const auto = res.auto || {};
  const savedDatos = res.saved && res.saved.datos ? res.saved.datos : null;
  const excludedKeys = Array.isArray(savedDatos && savedDatos.excluded_keys) ? savedDatos.excluded_keys.slice() : [];
  const excludedSet = new Set(excludedKeys);

  const hasCustomNeto = savedDatos && savedDatos.ingreso_neto_custom !== null && savedDatos.ingreso_neto_custom !== undefined;
  const hasCustomIva = savedDatos && savedDatos.iva_custom !== null && savedDatos.iva_custom !== undefined;

  return {
    ingreso_neto_custom: hasCustomNeto ? Number(savedDatos.ingreso_neto_custom) : null,
    iva_custom: hasCustomIva ? Number(savedDatos.iva_custom) : null,
    ingresos_extras: Array.isArray(savedDatos && savedDatos.ingresos_extras) ? savedDatos.ingresos_extras.map((x) => Object.assign({}, x)) : [],
    petroleo: _mergeLiqAutoList(savedDatos && savedDatos.petroleo, auto.petroleo, excludedSet),
    creditos: _mergeLiqAutoList(savedDatos && savedDatos.creditos, auto.creditos, excludedSet),
    gastos_app: _mergeLiqAutoList(savedDatos && savedDatos.gastos_app, auto.gastos_app, excludedSet),
    gastos_extras: Array.isArray(savedDatos && savedDatos.gastos_extras) ? savedDatos.gastos_extras.map((x) => Object.assign({}, x)) : [],
    abonos: _mergeLiqAutoList(savedDatos && savedDatos.abonos, auto.choferes, excludedSet),
    excluded_keys: excludedKeys,
    dirty: false
  };
}

function _computeLiqSocioTotals() {
  const raw = state.liq.socioRaw;
  const sh = state.liq.sheet;
  if (!raw || !sh) return null;
  const auto = raw.auto || {};

  const ingresoNeto = sh.ingreso_neto_custom !== null ? Math.round(Number(sh.ingreso_neto_custom) || 0) : Math.round(Number(auto.ingreso_neto) || 0);
  const ivaFactura = sh.iva_custom !== null ? Math.round(Number(sh.iva_custom) || 0) : Math.round(Number(auto.iva_factura) || 0);
  const sumArr = (arr) => (arr || []).reduce((acc, it) => acc + Math.round(Number(it.monto) || 0), 0);

  const totalExtrasIng = sumArr(sh.ingresos_extras);
  const totalIngresos = ingresoNeto + ivaFactura + totalExtrasIng;

  const totalPetroleo = sumArr(sh.petroleo);
  const totalCreditos = sumArr(sh.creditos);
  const totalGastosApp = sumArr(sh.gastos_app);
  const totalGastosExtras = sumArr(sh.gastos_extras);
  const totalGastosPrevios = totalPetroleo + totalCreditos + totalGastosApp + totalGastosExtras;

  const saldoDisponible = totalIngresos - totalGastosPrevios;
  const totalAbonos = sumArr(sh.abonos);
  const totalEnContra = totalGastosPrevios + totalAbonos;
  const saldoFinal = totalIngresos - totalEnContra;

  return {
    ingresoNeto,
    ivaFactura,
    totalExtrasIng,
    totalIngresos,
    totalPetroleo,
    totalCreditos,
    totalGastosApp,
    totalGastosExtras,
    totalGastosPrevios,
    saldoDisponible,
    totalAbonos,
    totalEnContra,
    saldoFinal
  };
}

async function loadLiqSocio(forceReload) {
  const socio = state.liq.selectedSocio;
  if (!socio) {
    renderLiqSocioSheet();
    return;
  }
  const mes = state.liq.month || _liqCurrentMonthIso();
  const container = document.getElementById('liqSocioContainer');
  if (container) {
    container.innerHTML = `<div class="liq-empty-state"><div class="small">Cargando liquidación de <b>${escapeHtml(socio)}</b> (${escapeHtml(_liqMonthLabelEs(mes))})...</div></div>`;
  }
  try {
    const res = await apiCall('get_liq_socio', { socio, mes });
    state.liq.socioRaw = res;
    state.liq.sheet = _buildLiqSocioSheetModel(res);
    renderLiqSocioSheet();
    if (forceReload) showToast(`Liquidación de ${socio} actualizada.`, 'info');
  } catch (err) {
    if (container) {
      container.innerHTML = `<div class="liq-empty-state"><div style="color:#fca5a5;">${escapeHtml(err.message)}</div></div>`;
    }
  }
}

function _renderLiqRows(sectionKey, items, emptyText) {
  if (!items || !items.length) {
    return `<div class="liq-row" style="grid-template-columns:1fr;"><span class="small muted">${escapeHtml(emptyText)}</span></div>`;
  }
  return items.map((it, idx) => {
    const autoBadge = it.auto ? '<span class="liq-auto-tag">Auto</span>' : '';
    const subParts = [];
    if (it.detalle) subParts.push(escapeHtml(it.detalle));
    return `
      <div class="liq-row">
        <div class="liq-row-label">
          <div class="liq-row-title">${escapeHtml(it.concepto || 'Sin concepto')}</div>
          ${(autoBadge || subParts.length) ? `<div class="liq-row-sub">${autoBadge}${subParts.join(' · ')}</div>` : ''}
        </div>
        <div class="liq-row-amount" title="Toca para editar" onclick="openLiqItemModal('${sectionKey}', ${idx})">${formatCLP(it.monto)}</div>
        <div class="liq-row-actions">
          <button type="button" class="liq-icon-btn" title="Editar" onclick="openLiqItemModal('${sectionKey}', ${idx})">✏️</button>
          <button type="button" class="liq-icon-btn" title="Quitar" onclick="removeLiqItem('${sectionKey}', ${idx})">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderLiqSocioSheet() {
  const container = document.getElementById('liqSocioContainer');
  if (!container) return;

  if (!state.liq.selectedSocio || !state.liq.socioRaw || !state.liq.sheet) {
    container.innerHTML = `
      <div class="liq-empty-state">
        <div class="liq-empty-ico">🤝</div>
        <div style="font-weight:700; color:var(--text); margin-bottom:4px;">Selecciona un socio</div>
        <div class="small">Elige Daniel, Renato o José para cargar únicamente su liquidación del mes.</div>
      </div>
    `;
    return;
  }

  const raw = state.liq.socioRaw;
  const sh = state.liq.sheet;
  const t = _computeLiqSocioTotals();
  const auto = raw.auto || {};
  const socio = raw.socio || {};
  const patentesTxt = (socio.camiones || []).join(', ') || (socio.patentes || []).join(', ');
  const mesLabel = _liqMonthLabelEs(raw.mes);
  const mesPagoLabel = _liqMonthLabelEs(raw.mes_pago);
  const savedInfo = raw.saved && raw.saved.actualizado_en ? `Guardado ${raw.saved.actualizado_en}` : 'Sin guardar aún';
  const dirtyBadge = sh.dirty
    ? '<span class="badge badge-warn">Sin guardar</span>'
    : `<span class="small muted">${escapeHtml(savedInfo)}</span>`;

  const saldoClass = t.saldoFinal > 0 ? 'pos' : (t.saldoFinal < 0 ? 'neg' : 'zero');
  const saldoHint = t.saldoFinal > 0
    ? 'Saldo a favor del socio'
    : (t.saldoFinal < 0 ? 'Saldo en contra (pasado)' : 'Saldado en cero');

  container.innerHTML = `
    <div class="liq-meta-strip">
      <div>
        <strong style="color:var(--text);">${escapeHtml(socio.nombre)}</strong>
        ${patentesTxt ? `<span> · ${escapeHtml(patentesTxt)}</span>` : ''}
        <div class="small muted">Viajes de ${escapeHtml(mesLabel)} → Pagos y abonos en ${escapeHtml(mesPagoLabel)}</div>
      </div>
      <div>${dirtyBadge}</div>
    </div>

    <!-- 1. INGRESOS -->
    <div class="liq-sheet">
      <div class="liq-sec-head">
        <span>1. Ingresos (${escapeHtml(mesLabel)})</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('ingresos_extras', -1)">+ Ingreso extra</button>
      </div>

      <div class="liq-row">
        <div class="liq-row-label">
          <div class="liq-row-title">INGRESO MES</div>
          <div class="liq-row-sub">
            ${sh.ingreso_neto_custom !== null ? '<span class="liq-auto-tag" style="background:rgba(234,179,8,0.18);color:#fde047;">Editado</span>' : '<span class="liq-auto-tag">Viajes</span>'}
            <button type="button" class="liq-add-inline" style="padding:0; font-size:11.5px;" onclick="openLiqViajesModal()">Ver ${auto.cant_viajes || 0} viaje(s)</button>
          </div>
        </div>
        <div class="liq-row-amount" title="Toca para editar" onclick="editLiqBaseIncome('ingreso_neto')">${formatCLP(t.ingresoNeto)}</div>
        <div class="liq-row-actions">
          <button type="button" class="liq-icon-btn" title="Editar" onclick="editLiqBaseIncome('ingreso_neto')">✏️</button>
        </div>
      </div>

      <div class="liq-row">
        <div class="liq-row-label">
          <div class="liq-row-title">IVA Factura</div>
          <div class="liq-row-sub">
            ${sh.iva_custom !== null ? '<span class="liq-auto-tag" style="background:rgba(234,179,8,0.18);color:#fde047;">Editado</span>' : '<span class="liq-auto-tag">19%</span>'}
            <span>${auto.cant_sin_iva ? `${auto.cant_sin_iva} viaje(s) sin IVA excluidos` : 'Sobre viajes afectos'}</span>
          </div>
        </div>
        <div class="liq-row-amount" title="Toca para editar" onclick="editLiqBaseIncome('iva_factura')">${formatCLP(t.ivaFactura)}</div>
        <div class="liq-row-actions">
          <button type="button" class="liq-icon-btn" title="Editar" onclick="editLiqBaseIncome('iva_factura')">✏️</button>
        </div>
      </div>

      <div class="liq-subhead">
        <span>➕ Ingresos extras / Reembolsos a favor</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('ingresos_extras', -1)">+ Ingreso extra</button>
      </div>
      ${_renderLiqRows('ingresos_extras', sh.ingresos_extras, 'Sin ingresos extras (ej. reembolso de repuesto, préstamo a favor).')}

      <div class="liq-subtotal-row">
        <span>Total ingreso mes</span>
        <span>${formatCLP(t.totalIngresos)}</span>
      </div>
    </div>

    <!-- 2. GASTOS PREVIOS (CON LOS QUE PARTE EL MES) -->
    <div class="liq-sheet">
      <div class="liq-sec-head">
        <span>2. Gastos previos (inicio de mes)</span>
        <span style="font-variant-numeric:tabular-nums;">${formatCLP(t.totalGastosPrevios)}</span>
      </div>

      <div class="liq-subhead">
        <span>⛽ Petróleo (cargas del mes · fecha cheque)</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('petroleo', -1)">+ Petróleo</button>
      </div>
      ${_renderLiqRows('petroleo', sh.petroleo, 'Sin compras de petróleo registradas en este mes.')}

      <div class="liq-subhead">
        <span>🏦 Crédito / Cuotas fijas</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('creditos', -1)">+ Cuota fija</button>
      </div>
      ${_renderLiqRows('creditos', sh.creditos, 'Sin cuotas fijas de crédito para este mes.')}

      <div class="liq-subhead">
        <span>🔧 Gastos de la App (Mantención / Documentos)</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('gastos_app', -1)">+ Agregar</button>
      </div>
      ${_renderLiqRows('gastos_app', sh.gastos_app, 'Sin gastos de mantención o documentos en este mes.')}

      <div class="liq-subhead">
        <span>🧾 Gastos extras previos (TC, neumáticos, otros)</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('gastos_extras', -1)">+ Gasto extra</button>
      </div>
      ${_renderLiqRows('gastos_extras', sh.gastos_extras, 'Sin gastos extras agregados.')}

      <div class="liq-subtotal-row">
        <span>Subtotal gastos previos</span>
        <span>${formatCLP(t.totalGastosPrevios)}</span>
      </div>
      <div class="liq-disponible-row">
        <span>Saldo inicial disponible</span>
        <span>${formatCLP(t.saldoDisponible)}</span>
      </div>
    </div>

    <!-- 3. ABONOS Y PAGOS DURANTE EL MES -->
    <div class="liq-sheet">
      <div class="liq-sec-head">
        <span>3. Abonos y pagos durante el mes</span>
        <button type="button" class="liq-add-inline" onclick="openLiqItemModal('abonos', -1)">+ Abono / Pago</button>
      </div>
      ${_renderLiqRows('abonos', sh.abonos, 'Aún no registras abonos ni pagos a chofer en este mes.')}
      <div class="liq-subtotal-row">
        <span>Total abonos y pagos</span>
        <span>${formatCLP(t.totalAbonos)}</span>
      </div>
    </div>

    <!-- 4. RESUMEN FINAL -->
    <div class="liq-summary-box">
      <div class="liq-summary-grid">
        <div class="liq-summary-cell">
          <div class="lbl">A favor (Ingresos)</div>
          <div class="val" style="color:#86efac;">${formatCLP(t.totalIngresos)}</div>
        </div>
        <div class="liq-summary-cell">
          <div class="lbl">En contra (Gastos + Abonos)</div>
          <div class="val" style="color:#fca5a5;">${formatCLP(t.totalEnContra)}</div>
        </div>
      </div>

      <div class="liq-saldo-final ${saldoClass}">
        <div>
          <div style="font-size:13px; font-weight:700;">Total Líquido / Saldo</div>
          <div class="small muted">${escapeHtml(saldoHint)}</div>
        </div>
        <div class="val">${formatCLP(t.saldoFinal)}</div>
      </div>

      <div class="btn-row" style="margin-top:12px;">
        <button type="button" class="btn btn-success" style="flex:1.2;" onclick="saveLiqSocioSheet()">💾 Guardar</button>
        <button type="button" class="btn btn-outline" style="flex:1;" onclick="copyLiqSocioWhatsApp()">📲 WhatsApp</button>
        <button type="button" class="btn btn-outline" style="flex:0.8;" onclick="printLiqSocioPdf()">🖨️ PDF</button>
      </div>

      ${sh.excluded_keys.length ? `
        <div style="text-align:center; margin-top:10px;">
          <button type="button" class="liq-add-inline" style="color:var(--muted); font-weight:500;" onclick="restoreLiqExcludedSuggestions()">
            ${sh.excluded_keys.length} sugerencia(s) automática(s) oculta(s) · Restaurar
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function editLiqBaseIncome(field) {
  const raw = state.liq.socioRaw;
  const sh = state.liq.sheet;
  if (!raw || !sh) return;
  const autoVal = field === 'ingreso_neto' ? (raw.auto.ingreso_neto || 0) : (raw.auto.iva_factura || 0);
  const curVal = field === 'ingreso_neto'
    ? (sh.ingreso_neto_custom !== null ? sh.ingreso_neto_custom : autoVal)
    : (sh.iva_custom !== null ? sh.iva_custom : autoVal);
  const label = field === 'ingreso_neto' ? 'INGRESO MES (Neto)' : 'IVA Factura';
  const input = prompt(`${label}\nValor automático desde viajes: ${formatCLP(autoVal)}\nIngresa el monto (deja vacío para volver al automático):`, String(curVal));
  if (input === null) return;
  const trimmed = String(input).trim();
  if (trimmed === '') {
    if (field === 'ingreso_neto') sh.ingreso_neto_custom = null;
    else sh.iva_custom = null;
  } else {
    const num = Math.max(0, Math.round(Number(trimmed.replace(/[^0-9-]/g, '')) || 0));
    if (field === 'ingreso_neto') sh.ingreso_neto_custom = num;
    else sh.iva_custom = num;
  }
  sh.dirty = true;
  renderLiqSocioSheet();
}

function openLiqItemModal(sectionKey, idx) {
  const sh = state.liq.sheet;
  if (!sh) return;
  const titles = {
    ingresos_extras: 'Ingreso extra',
    petroleo: 'Cheque / Compra de petróleo',
    creditos: 'Cuota fija / Crédito',
    gastos_app: 'Gasto de equipo',
    gastos_extras: 'Gasto extra previo',
    abonos: 'Abono o pago durante el mes'
  };
  document.getElementById('liqItemSection').value = sectionKey;
  document.getElementById('liqItemIndex').value = String(idx);
  document.getElementById('liqItemModalTitle').textContent = (idx >= 0 ? '✏️ Editar ' : '➕ ') + (titles[sectionKey] || 'Ítem');

  const existing = idx >= 0 && sh[sectionKey] ? sh[sectionKey][idx] : null;
  document.getElementById('liqItemConcepto').value = existing ? (existing.concepto || '') : '';
  document.getElementById('liqItemMonto').value = existing ? String(existing.monto || '') : '';
  document.getElementById('liqItemFecha').value = existing ? (existing.fecha || '') : '';
  document.getElementById('liqItemDetalle').value = existing ? (existing.detalle || '') : '';

  openModal('liqItemModal');
  setTimeout(() => {
    const el = document.getElementById('liqItemConcepto');
    if (el) el.focus();
  }, 60);
}

function submitLiqItemModal() {
  const sh = state.liq.sheet;
  if (!sh) return;
  const sectionKey = document.getElementById('liqItemSection').value;
  const idx = parseInt(document.getElementById('liqItemIndex').value, 10);
  const concepto = document.getElementById('liqItemConcepto').value.trim();
  const monto = Math.max(0, Math.round(Number(document.getElementById('liqItemMonto').value) || 0));
  const fecha = document.getElementById('liqItemFecha').value.trim();
  const detalle = document.getElementById('liqItemDetalle').value.trim();

  if (!concepto) {
    showToast('Ingresa un concepto.', 'warn');
    return;
  }

  if (!Array.isArray(sh[sectionKey])) sh[sectionKey] = [];
  if (idx >= 0 && sh[sectionKey][idx]) {
    sh[sectionKey][idx] = Object.assign({}, sh[sectionKey][idx], {
      concepto,
      monto,
      fecha,
      detalle,
      auto: false
    });
  } else {
    sh[sectionKey].push({
      concepto,
      monto,
      fecha,
      detalle,
      auto: false
    });
  }
  sh.dirty = true;
  closeModal('liqItemModal');
  renderLiqSocioSheet();
}

function removeLiqItem(sectionKey, idx) {
  const sh = state.liq.sheet;
  if (!sh || !Array.isArray(sh[sectionKey]) || !sh[sectionKey][idx]) return;
  const item = sh[sectionKey][idx];
  sh[sectionKey].splice(idx, 1);
  if (item.source_key && sh.excluded_keys.indexOf(item.source_key) === -1) {
    sh.excluded_keys.push(item.source_key);
  }
  sh.dirty = true;
  renderLiqSocioSheet();
}

function restoreLiqExcludedSuggestions() {
  const sh = state.liq.sheet;
  const raw = state.liq.socioRaw;
  if (!sh || !raw) return;
  sh.excluded_keys = [];
  const emptySet = new Set();
  sh.petroleo = _mergeLiqAutoList(sh.petroleo, raw.auto.petroleo, emptySet);
  sh.creditos = _mergeLiqAutoList(sh.creditos, raw.auto.creditos, emptySet);
  sh.gastos_app = _mergeLiqAutoList(sh.gastos_app, raw.auto.gastos_app, emptySet);
  sh.abonos = _mergeLiqAutoList(sh.abonos, raw.auto.choferes, emptySet);
  sh.dirty = true;
  renderLiqSocioSheet();
  showToast('Sugerencias automáticas restauradas.', 'info');
}

function openLiqViajesModal() {
  const raw = state.liq.socioRaw;
  if (!raw) return;
  const viajes = (raw.auto && raw.auto.viajes) || [];
  document.getElementById('liqViajesModalTitle').textContent = `Viajes ${raw.socio.nombre} — ${_liqMonthLabelEs(raw.mes)} (${viajes.length})`;
  const body = document.getElementById('liqViajesModalBody');
  if (!viajes.length) {
    body.innerHTML = '<p class="small muted">No hay viajes registrados para este socio en el mes seleccionado.</p>';
  } else {
    body.innerHTML = `
      <div class="liq-sheet" style="margin-bottom:0;">
        ${viajes.map((v) => `
          <div class="liq-row" style="grid-template-columns:minmax(0,1fr) auto;">
            <div class="liq-row-label">
              <div class="liq-row-title">${escapeHtml(_liqFmtDateCL(v.fecha))} · ${escapeHtml(v.cliente || 'Sin cliente')}</div>
              <div class="liq-row-sub">
                <span>Guía ${escapeHtml(v.guia || 'S/N')}</span>
                ${v.contenedor ? `<span>· ${escapeHtml(v.contenedor)}</span>` : ''}
                <span>· ${escapeHtml(v.camion)}</span>
                ${v.sin_iva ? '<span class="badge badge-warn">SIN IVA</span>' : ''}
              </div>
            </div>
            <div class="liq-row-amount" style="cursor:default;">${formatCLP(v.valor_neto)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }
  openModal('liqViajesModal');
}

async function saveLiqSocioSheet() {
  const raw = state.liq.socioRaw;
  const sh = state.liq.sheet;
  if (!raw || !sh) return;
  const t = _computeLiqSocioTotals();
  showLoader(`Guardando liquidación de ${raw.socio.nombre}...`);
  try {
    const res = await apiCall('save_liq_socio', {
      socio: raw.socio.nombre,
      mes: raw.mes,
      total_ingresos: t.totalIngresos,
      total_gastos_previos: t.totalGastosPrevios,
      total_abonos: t.totalAbonos,
      estado: t.saldoFinal === 0 ? 'CERRADA' : 'ABIERTA',
      datos: {
        ingreso_neto_custom: sh.ingreso_neto_custom,
        iva_custom: sh.iva_custom,
        ingresos_extras: sh.ingresos_extras,
        petroleo: sh.petroleo,
        creditos: sh.creditos,
        gastos_app: sh.gastos_app,
        gastos_extras: sh.gastos_extras,
        abonos: sh.abonos,
        excluded_keys: sh.excluded_keys
      }
    });
    sh.dirty = false;
    state.flujo.dashboard = null; // Invalidar caché de Flujo de Caja
    raw.saved = Object.assign({}, raw.saved || {}, { actualizado_en: res.actualizado_en, estado: res.estado });
    renderLiqSocioSheet();
    showToast(`Liquidación de ${raw.socio.nombre} guardada y sincronizada con Flujo de Caja.`, 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo guardar la liquidación.', 'err');
  } finally {
    hideLoader();
  }
}

function copyLiqSocioWhatsApp() {
  const raw = state.liq.socioRaw;
  const sh = state.liq.sheet;
  if (!raw || !sh) return;
  const t = _computeLiqSocioTotals();
  const mesLabel = _liqMonthLabelEs(raw.mes);
  const lines = [
    `*LIQUIDACIÓN ${raw.socio.nombre.toUpperCase()} — ${mesLabel.toUpperCase()}*`,
    '',
    '*INGRESOS*',
    `• Ingreso mes: ${formatCLP(t.ingresoNeto)}`,
    `• IVA Factura: ${formatCLP(t.ivaFactura)}`
  ];
  sh.ingresos_extras.forEach((it) => lines.push(`• ${it.concepto}: ${formatCLP(it.monto)}`));
  lines.push(`*Total Ingresos: ${formatCLP(t.totalIngresos)}*`, '');

  lines.push('*GASTOS PREVIOS*');
  const prevAll = [...sh.petroleo, ...sh.creditos, ...sh.gastos_app, ...sh.gastos_extras];
  if (!prevAll.length) lines.push('• Sin gastos previos');
  prevAll.forEach((it) => lines.push(`• ${it.concepto}: ${formatCLP(it.monto)}`));
  lines.push(`_Saldo disponible inicial: ${formatCLP(t.saldoDisponible)}_`, '');

  if (sh.abonos.length) {
    lines.push('*ABONOS Y PAGOS DEL MES*');
    sh.abonos.forEach((it) => lines.push(`• ${it.concepto}: ${formatCLP(it.monto)}`));
    lines.push('');
  }

  lines.push(
    `*Total Gastos y Abonos: ${formatCLP(t.totalEnContra)}*`,
    `*SALDO FINAL: ${formatCLP(t.saldoFinal)}*`
  );

  const txt = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => {
      showToast('Resumen copiado para WhatsApp.', 'ok');
    }).catch(() => {
      window.prompt('Copia el resumen para WhatsApp:', txt);
    });
  } else {
    window.prompt('Copia el resumen para WhatsApp:', txt);
  }
}

function printLiqSocioPdf() {
  const raw = state.liq.socioRaw;
  const sh = state.liq.sheet;
  if (!raw || !sh) return;
  const t = _computeLiqSocioTotals();
  const mesLabel = _liqMonthLabelEs(raw.mes);
  const prevAll = [...sh.petroleo, ...sh.creditos, ...sh.gastos_app, ...sh.gastos_extras];

  const rowHtml = (label, val, bold) => `
    <tr style="${bold ? 'font-weight:700; background:#f1f5f9;' : ''}">
      <td style="padding:6px 10px; border:1px solid #cbd5e1;">${escapeHtml(label)}</td>
      <td style="padding:6px 10px; border:1px solid #cbd5e1; text-align:right; font-variant-numeric:tabular-nums;">${formatCLP(val)}</td>
    </tr>
  `;

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Liquidación ${escapeHtml(raw.socio.nombre)} ${escapeHtml(mesLabel)}</title>
    <style>body{font-family:Arial,sans-serif;color:#0f172a;padding:24px;max-width:620px;margin:0 auto;} table{width:100%;border-collapse:collapse;font-size:13px;} h2{margin:0 0 4px;} .sub{color:#475569;font-size:12px;margin-bottom:16px;}</style>
    </head><body>
    <h2>Liquidación ${escapeHtml(raw.socio.nombre)} — ${escapeHtml(mesLabel)}</h2>
    <div class="sub">Sociedad de Transportes Pardo Ampuero y Cía. Ltda. · Camiones: ${escapeHtml((raw.socio.camiones || []).join(', '))}</div>
    <table>
      ${rowHtml('INGRESO MES', t.ingresoNeto, false)}
      ${rowHtml('IVA Factura', t.ivaFactura, false)}
      ${sh.ingresos_extras.map((x) => rowHtml(x.concepto, x.monto, false)).join('')}
      ${rowHtml('Total ingreso mes', t.totalIngresos, true)}
      <tr><td colspan="2" style="height:10px;border:none;"></td></tr>
      ${prevAll.map((x) => rowHtml(x.concepto + (x.detalle ? ` (${x.detalle})` : ''), x.monto, false)).join('')}
      ${sh.abonos.map((x) => rowHtml(x.concepto, x.monto, false)).join('')}
      ${rowHtml('Total Gastos y Abonos', t.totalEnContra, true)}
      <tr><td colspan="2" style="height:10px;border:none;"></td></tr>
      ${rowHtml('SALDO FINAL', t.saldoFinal, true)}
    </table>
    <script>window.onload=function(){window.print();};</script>
    </body></html>`;

  const w = window.open('', '_blank');
  if (!w) {
    showToast('Permite ventanas emergentes para exportar a PDF.', 'warn');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

/* ========================= 7B. TERCEROS / FLETEROS ========================= */

async function loadLiqTercerosCatalog() {
  const pillsEl = document.getElementById('liqTercerosPills');
  if (pillsEl) pillsEl.innerHTML = '<span class="small muted">Cargando terceros...</span>';
  try {
    const res = await apiCall('get_liq_terceros_catalog');
    state.liq.tercerosCatalog = res.terceros || [];
    renderLiqTercerosPills();
  } catch (err) {
    if (pillsEl) pillsEl.innerHTML = `<span class="small" style="color:#fca5a5;">${escapeHtml(err.message)}</span>`;
  }
}

function renderLiqTercerosPills() {
  const pillsEl = document.getElementById('liqTercerosPills');
  if (!pillsEl) return;
  const list = state.liq.tercerosCatalog || [];
  if (!list.length) {
    pillsEl.innerHTML = '<span class="small muted">No se encontraron viajes de terceros en Registro Viajes</span>';
    return;
  }
  pillsEl.innerHTML = list.map((t) => {
    const active = state.liq.selectedTercero === t.nombre ? 'active' : '';
    return `<button type="button" class="liq-pill ${active}" onclick="selectLiqTercero('${escapeHtml(t.nombre)}')">${escapeHtml(t.nombre)}</button>`;
  }).join('');
}

function selectLiqTercero(nombre) {
  state.liq.selectedTercero = nombre;
  state.liq.terceroMonthFilter = 'ALL';
  state.liq.terceroPendingLimit = 10;
  state.liq.terceroSelectedRows = new Set();
  state.liq.terceroHistExpanded = new Set();
  state.liq.terceroHistLimit = 10;
  renderLiqTercerosPills();
  loadLiqTercero(false);
}

async function refreshLiqTercerosView() {
  await loadLiqTercerosCatalog();
  if (state.liq.selectedTercero) {
    await loadLiqTercero(true);
  }
}

async function loadLiqTercero(showNotify) {
  const terc = state.liq.selectedTercero;
  if (!terc) return;
  const container = document.getElementById('liqTerceroContainer');
  if (container) {
    container.innerHTML = `<div class="liq-empty-state"><div class="small">Cargando guías y facturas de <b>${escapeHtml(terc)}</b>...</div></div>`;
  }
  try {
    const res = await apiCall('get_liq_tercero', { tercero: terc });
    state.liq.terceroData = res;
    state.liq.terceroSelectedRows = new Set();
    renderLiqTerceroView();
    if (showNotify) showToast(`Datos de ${terc} actualizados.`, 'info');
  } catch (err) {
    if (container) {
      container.innerHTML = `<div class="liq-empty-state"><div style="color:#fca5a5;">${escapeHtml(err.message)}</div></div>`;
    }
  }
}

function _getFilteredTerceroPendingGuides() {
  const data = state.liq.terceroData;
  if (!data) return [];
  const mf = state.liq.terceroMonthFilter || 'ALL';
  const filtered = (data.guias_pendientes || []).filter((g) => mf === 'ALL' || String(g.fecha || '').slice(0, 7) === mf);
  return filtered.slice().sort((a, b) =>
    String(b.fecha || '').localeCompare(String(a.fecha || '')) || ((b.row_num || 0) - (a.row_num || 0))
  );
}

function setLiqTerceroMonthFilter(val) {
  state.liq.terceroMonthFilter = val || 'ALL';
  state.liq.terceroPendingLimit = 10;
  state.liq.terceroSelectedRows = new Set();
  renderLiqTerceroView();
}

function showMoreLiqTerceroPending() {
  state.liq.terceroPendingLimit = (state.liq.terceroPendingLimit || 10) + 10;
  renderLiqTerceroView();
}

function toggleLiqTerceroGuideRow(rowNum) {
  if (state.liq.terceroSelectedRows.has(rowNum)) {
    state.liq.terceroSelectedRows.delete(rowNum);
  } else {
    state.liq.terceroSelectedRows.add(rowNum);
  }
  renderLiqTerceroView();
}

function toggleLiqTerceroSelectAll() {
  const filtered = _getFilteredTerceroPendingGuides();
  if (!filtered.length) return;
  const allSel = filtered.every((g) => state.liq.terceroSelectedRows.has(g.row_num));
  if (allSel) {
    filtered.forEach((g) => state.liq.terceroSelectedRows.delete(g.row_num));
  } else {
    filtered.forEach((g) => state.liq.terceroSelectedRows.add(g.row_num));
  }
  renderLiqTerceroView();
}

function setLiqTerceroHistFilter(f) {
  state.liq.terceroHistFilter = f;
  state.liq.terceroHistLimit = 10;
  renderLiqTerceroView();
}

function toggleLiqTerceroHistExpand(id) {
  if (state.liq.terceroHistExpanded.has(id)) state.liq.terceroHistExpanded.delete(id);
  else state.liq.terceroHistExpanded.add(id);
  renderLiqTerceroView();
}

function showMoreLiqTerceroHist() {
  state.liq.terceroHistLimit += 10;
  renderLiqTerceroView();
}

function renderLiqTerceroView() {
  const container = document.getElementById('liqTerceroContainer');
  if (!container) return;
  const data = state.liq.terceroData;
  if (!state.liq.selectedTercero || !data) {
    container.innerHTML = `
      <div class="liq-empty-state">
        <div class="liq-empty-ico">🚛</div>
        <div style="font-weight:700; color:var(--text); margin-bottom:4px;">Selecciona un tercero</div>
        <div class="small">Elige un fletero para enviar sus guías por WhatsApp y recepcionar su factura.</div>
      </div>
    `;
    return;
  }

  const allPending = data.guias_pendientes || [];
  const monthsSet = Array.from(new Set(allPending.map((g) => String(g.fecha || '').slice(0, 7)).filter(Boolean))).sort().reverse();
  const pending = _getFilteredTerceroPendingGuides();
  const selGuides = pending.filter((g) => state.liq.terceroSelectedRows.has(g.row_num));
  const allSel = pending.length > 0 && selGuides.length === pending.length;

  const selNeto = selGuides.reduce((a, g) => a + (g.valor_neto || 0), 0);
  const selIva = selGuides.reduce((a, g) => a + (g.sin_iva ? 0 : Math.round((g.valor_neto || 0) * 0.19)), 0);
  const selTotal = selNeto + selIva;

  // Historial filtrado
  const allLiqs = data.liquidaciones || [];
  const hf = state.liq.terceroHistFilter || 'ALL';
  const filteredLiqs = allLiqs.filter((l) => hf === 'ALL' || l.estado === hf);
  const visiblePending = pending.slice(0, state.liq.terceroPendingLimit || 10);
  const visibleLiqs = filteredLiqs.slice(0, state.liq.terceroHistLimit);

  container.innerHTML = `
    <!-- BLOQUE A: GUÍAS PENDIENTES -->
    <div class="liq-sheet">
      <div class="liq-sec-head">
        <span>Guías pendientes (${pending.length})</span>
        <div style="display:flex; align-items:center; gap:8px;">
          ${monthsSet.length > 1 ? `
            <select style="padding:3px 6px; font-size:12px; width:auto;" onchange="setLiqTerceroMonthFilter(this.value)">
              <option value="ALL" ${state.liq.terceroMonthFilter === 'ALL' ? 'selected' : ''}>Todos los meses</option>
              ${monthsSet.map((m) => `<option value="${m}" ${state.liq.terceroMonthFilter === m ? 'selected' : ''}>${escapeHtml(_liqMonthLabelEs(m))}</option>`).join('')}
            </select>
          ` : ''}
          ${pending.length ? `<button type="button" class="liq-add-inline" onclick="toggleLiqTerceroSelectAll()">${allSel ? 'Desmarcar' : 'Todas'}</button>` : ''}
        </div>
      </div>

      ${!pending.length
        ? '<div class="liq-row" style="grid-template-columns:1fr;"><span class="small muted">No hay guías pendientes por liquidar para este tercero.</span></div>'
        : visiblePending.map((g) => {
          const checked = state.liq.terceroSelectedRows.has(g.row_num) ? 'checked' : '';
          return `
            <label class="liq-terc-guide-row">
              <input type="checkbox" ${checked} onchange="toggleLiqTerceroGuideRow(${g.row_num})" />
              <div class="liq-row-label">
                <div class="liq-row-title">${escapeHtml(_liqFmtDateCL(g.fecha))} · Guía ${escapeHtml(g.guia || 'S/N')}</div>
                <div class="liq-row-sub">
                  <span>${escapeHtml(g.cliente || 'Sin cliente')}</span>
                  ${g.contenedor ? `<span>· ${escapeHtml(g.contenedor)}</span>` : ''}
                  ${g.camion ? `<span>· ${escapeHtml(g.camion)}</span>` : ''}
                </div>
              </div>
              <div class="liq-row-amount" style="cursor:default;">${formatCLP(g.valor_neto)}</div>
            </label>
          `;
        }).join('')}
      ${pending.length > visiblePending.length ? `
        <div style="padding:8px 12px; border-top:1px solid rgba(51,65,85,0.35);">
          <button type="button" class="btn btn-sm btn-outline" style="width:100%;" onclick="showMoreLiqTerceroPending()">
            Mostrar más (${pending.length - visiblePending.length} restantes)
          </button>
        </div>
      ` : ''}
    </div>

    ${pending.length ? `
      <div class="liq-terc-sticky-total">
        <div>
          <strong>${selGuides.length} seleccionada(s)</strong>
          <div class="small muted">Neto ${formatCLP(selNeto)} · IVA ${formatCLP(selIva)}</div>
        </div>
        <div style="font-size:15px; font-weight:800;">Total ${formatCLP(selTotal)}</div>
      </div>
      <div class="btn-row" style="margin-bottom:16px;">
        <button type="button" class="btn btn-outline" style="flex:1;" ${selGuides.length ? '' : 'disabled'} onclick="sendLiqTerceroWhatsApp()">📲 Enviar por WhatsApp</button>
        <button type="button" class="btn btn-primary" style="flex:1;" ${selGuides.length ? '' : 'disabled'} onclick="openLiqTerceroFacturaModal('')">🧾 Recepcionar Factura</button>
      </div>
    ` : ''}

    <!-- BLOQUE B: FACTURAS Y LOTES DEL TERCERO -->
    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
      <strong style="font-size:14px;">Facturas y Lotes (${filteredLiqs.length})</strong>
      <div class="chips" style="margin:0;">
        <button type="button" class="chip ${hf === 'ALL' ? 'active' : ''}" onclick="setLiqTerceroHistFilter('ALL')">Todos</button>
        <button type="button" class="chip ${hf === 'ENVIADO' ? 'active' : ''}" onclick="setLiqTerceroHistFilter('ENVIADO')">Enviados</button>
        <button type="button" class="chip ${hf === 'PENDIENTE' ? 'active' : ''}" onclick="setLiqTerceroHistFilter('PENDIENTE')">Pend. pago</button>
        <button type="button" class="chip ${hf === 'PAGADO' ? 'active' : ''}" onclick="setLiqTerceroHistFilter('PAGADO')">Pagados</button>
      </div>
    </div>

    ${!visibleLiqs.length
      ? '<div class="liq-empty-state" style="padding:20px;"><span class="small muted">Sin facturas o lotes en este filtro.</span></div>'
      : visibleLiqs.map((l) => {
        const exp = state.liq.terceroHistExpanded.has(l.id);
        const stBadge = l.estado === 'PAGADO'
          ? '<span class="badge badge-verde">Pagado</span>'
          : (l.estado === 'PENDIENTE' ? '<span class="badge badge-warn">Pend. 30d</span>' : '<span class="badge" style="background:rgba(56,189,248,0.16);color:#7dd3fc;">Enviado</span>');
        const title = l.numero_factura ? `Factura #${l.numero_factura}` : `Lote enviado (${l.cant_guias} guías)`;
        const amt = l.monto_total > 0 ? formatCLP(l.monto_total) : formatCLP(l.monto_guias_neto);
        return `
          <div class="flujo-item-card ${l.estado === 'PAGADO' ? 'paid' : ''}" style="margin-bottom:8px;">
            <div class="flujo-item-head" onclick="toggleLiqTerceroHistExpand('${escapeHtml(l.id)}')">
              <div class="flujo-item-main">
                <div class="flujo-item-title">${escapeHtml(title)} ${stBadge}</div>
                <div class="flujo-item-meta small muted">
                  <span>${l.cant_guias} guía(s)</span>
                  ${l.fecha_vencimiento ? `<span>· Vence ${escapeHtml(_liqFmtDateCL(l.fecha_vencimiento))}</span>` : `<span>· Envío ${escapeHtml(_liqFmtDateCL(l.fecha_envio))}</span>`}
                </div>
              </div>
              <div class="flujo-item-right">
                <div class="flujo-item-amount">${amt}</div>
                <span class="small muted">${exp ? '▲' : '▼'}</span>
              </div>
            </div>
            ${exp ? `
              <div class="flujo-item-body">
                <div class="small muted" style="margin-bottom:8px;">
                  ${l.fecha_factura ? `Emisión: <b>${escapeHtml(_liqFmtDateCL(l.fecha_factura))}</b> · ` : ''}
                  ${l.monto_neto ? `Neto: ${formatCLP(l.monto_neto)} · IVA: ${formatCLP(l.monto_iva)} · ` : ''}
                  ${l.flujo_pago_id ? '🔗 Vinculado a Flujo de Caja' : 'Sin factura adjunta aún'}
                  ${l.nota ? `<div style="margin-top:4px;">Nota: ${escapeHtml(l.nota)}</div>` : ''}
                </div>
                <div class="btn-row">
                  ${!l.numero_factura ? `<button type="button" class="btn btn-sm btn-primary" style="flex:1;" onclick="openLiqTerceroFacturaModal('${escapeHtml(l.id)}')">🧾 Adjuntar Factura (IA)</button>` : ''}
                  ${l.link_factura ? `<a class="btn btn-sm btn-outline" href="${escapeHtml(l.link_factura)}" target="_blank" rel="noopener">📄 Ver PDF/Foto</a>` : ''}
                  ${l.numero_factura ? `<button type="button" class="btn btn-sm ${l.estado === 'PAGADO' ? 'btn-outline' : 'btn-success'}" onclick="toggleLiqTerceroPaid('${escapeHtml(l.id)}', '${l.estado === 'PAGADO' ? 'PENDIENTE' : 'PAGADO'}')">${l.estado === 'PAGADO' ? '↩️ Pendiente' : '✅ Marcar Pagado'}</button>` : ''}
                  <button type="button" class="btn btn-sm btn-outline" style="color:#fca5a5;" onclick="deleteLiqTerceroItem('${escapeHtml(l.id)}')">🗑️</button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}

    ${filteredLiqs.length > visibleLiqs.length ? `
      <button type="button" class="btn btn-sm btn-outline" style="width:100%; margin-top:6px;" onclick="showMoreLiqTerceroHist()">
        Mostrar más (${filteredLiqs.length - visibleLiqs.length} restantes)
      </button>
    ` : ''}
  `;
}

async function sendLiqTerceroWhatsApp() {
  const data = state.liq.terceroData;
  if (!data) return;
  const pending = _getFilteredTerceroPendingGuides();
  const sel = pending.filter((g) => state.liq.terceroSelectedRows.has(g.row_num));
  if (!sel.length) return;

  const neto = sel.reduce((a, g) => a + (g.valor_neto || 0), 0);
  const iva = sel.reduce((a, g) => a + (g.sin_iva ? 0 : Math.round((g.valor_neto || 0) * 0.19)), 0);
  const total = neto + iva;

  const lines = [
    `Hola ${data.tercero}, te envío el detalle de guías para facturar:`,
    ''
  ];
  sel.forEach((g) => {
    lines.push(`• ${_liqFmtDateCL(g.fecha)} | Guía ${g.guia || 'S/N'} | ${g.contenedor || '-'} | ${g.cliente || '-'} | ${formatCLP(g.valor_neto)}`);
  });
  lines.push(
    '',
    `Cantidad: ${sel.length} guía(s)`,
    `Neto: ${formatCLP(neto)}`,
    `IVA (19%): ${formatCLP(iva)}`,
    `*Total Factura: ${formatCLP(total)}*`
  );
  const msg = lines.join('\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(msg); } catch (e) {}
  }

  const phone = String(data.telefono || '').replace(/[^0-9]/g, '');
  const waUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank', 'noopener');

  if (confirm('¿Deseas guardar estas guías como lote ENVIADO para esperar su factura?')) {
    showLoader('Guardando lote enviado...');
    try {
      await apiCall('save_liq_tercero', {
        tercero: data.tercero,
        guias: sel
      });
      showToast('Lote registrado como enviado.', 'ok');
      await refreshLiqTercerosView();
    } catch (err) {
      showToast(err.message || 'No se pudo guardar el lote.', 'err');
    } finally {
      hideLoader();
    }
  }
}

function openLiqTerceroFacturaModal(existingLotId) {
  const data = state.liq.terceroData;
  if (!data) return;
  state.liq.terceroFactFile = null;
  document.getElementById('liqTercFactEditId').value = existingLotId || '';
  const fileInput = document.getElementById('liqTercFactFile');
  if (fileInput) fileInput.value = '';
  document.getElementById('liqTercFactFileStatus').textContent = 'Sin archivo seleccionado.';
  document.getElementById('btnLiqTercAnalyzeAI').disabled = true;
  document.getElementById('liqTercFactDiffWarn').style.display = 'none';

  let guias = [];
  if (existingLotId) {
    const lot = (data.liquidaciones || []).find((l) => l.id === existingLotId);
    guias = lot ? (lot.guias || []) : [];
    document.getElementById('liqTercFactTitle').textContent = `🧾 Adjuntar Factura — ${data.tercero}`;
  } else {
    const pending = _getFilteredTerceroPendingGuides();
    guias = pending.filter((g) => state.liq.terceroSelectedRows.has(g.row_num));
    document.getElementById('liqTercFactTitle').textContent = `🧾 Recepcionar Factura — ${data.tercero}`;
  }

  const neto = guias.reduce((a, g) => a + (g.valor_neto || 0), 0);
  const iva = guias.reduce((a, g) => a + (g.sin_iva ? 0 : Math.round((g.valor_neto || 0) * 0.19)), 0);
  const total = neto + iva;
  const todayIso = new Date().toISOString().slice(0, 10);

  const resumenEl = document.getElementById('liqTercFactResumenGuias');
  resumenEl.dataset.expectedNeto = String(neto);
  resumenEl.innerHTML = `Guías asociadas: <b>${guias.length}</b> · Neto guías: <b>${formatCLP(neto)}</b> · Total estimado: <b>${formatCLP(total)}</b>`;

  document.getElementById('liqTercFactNum').value = '';
  document.getElementById('liqTercFactFecha').value = todayIso;
  document.getElementById('liqTercFactVenc').value = _liqAddDaysIso(todayIso, 30);
  document.getElementById('liqTercFactNeto').value = neto ? String(neto) : '';
  document.getElementById('liqTercFactIva').value = iva ? String(iva) : '';
  document.getElementById('liqTercFactTotal').value = total ? String(total) : '';
  document.getElementById('liqTercFactNota').value = '';

  openModal('liqTerceroFacturaModal');
}

async function onLiqTerceroFilePicked(input) {
  const file = input && input.files && input.files[0];
  const statusEl = document.getElementById('liqTercFactFileStatus');
  const btnAi = document.getElementById('btnLiqTercAnalyzeAI');
  if (!file) {
    state.liq.terceroFactFile = null;
    if (statusEl) statusEl.textContent = 'Sin archivo seleccionado.';
    if (btnAi) btnAi.disabled = true;
    return;
  }
  try {
    state.liq.terceroFactFile = await _liqReadFileBase64(file);
    if (statusEl) statusEl.textContent = `📎 ${file.name} (${Math.round(file.size / 1024)} KB) listo para leer con IA.`;
    if (btnAi) btnAi.disabled = false;
  } catch (err) {
    showToast(err.message, 'err');
  }
}

async function analyzeLiqTerceroFacturaAI() {
  if (!state.liq.terceroFactFile) return;
  showLoader('Leyendo factura con IA...');
  try {
    const res = await apiCall('extract_liq_tercero_factura', { file: state.liq.terceroFactFile });
    const ext = res.extraccion || {};
    if (ext.numero_factura) document.getElementById('liqTercFactNum').value = ext.numero_factura;
    if (ext.fecha_factura) document.getElementById('liqTercFactFecha').value = ext.fecha_factura;
    if (ext.fecha_vencimiento) document.getElementById('liqTercFactVenc').value = ext.fecha_vencimiento;
    if (ext.monto_neto) document.getElementById('liqTercFactNeto').value = String(ext.monto_neto);
    document.getElementById('liqTercFactIva').value = String(ext.monto_iva || 0);
    if (ext.monto_total) document.getElementById('liqTercFactTotal').value = String(ext.monto_total);

    const expectedNeto = Number(document.getElementById('liqTercFactResumenGuias').dataset.expectedNeto || 0);
    const diffWarn = document.getElementById('liqTercFactDiffWarn');
    if (expectedNeto > 0 && ext.monto_neto > 0 && Math.abs(ext.monto_neto - expectedNeto) > 100) {
      diffWarn.style.display = 'block';
      diffWarn.textContent = `⚠️ Atención: El neto leído (${formatCLP(ext.monto_neto)}) difiere del neto de las guías (${formatCLP(expectedNeto)}). Revisa antes de guardar.`;
    } else {
      diffWarn.style.display = 'none';
    }
    showToast(`Factura leída (${res.modelo_usado || 'IA'}). Revisa y guarda.`, 'ok');
  } catch (err) {
    showToast(err.message || 'No se pudo leer la factura con IA.', 'err');
  } finally {
    hideLoader();
  }
}

function onLiqTercFactFechaChange() {
  const f = document.getElementById('liqTercFactFecha').value;
  if (f) {
    document.getElementById('liqTercFactVenc').value = _liqAddDaysIso(f, 30);
  }
}

function onLiqTercFactNetoInput() {
  const neto = Math.max(0, Math.round(Number(document.getElementById('liqTercFactNeto').value) || 0));
  const iva = Math.round(neto * 0.19);
  document.getElementById('liqTercFactIva').value = String(iva);
  document.getElementById('liqTercFactTotal').value = String(neto + iva);
}

function recalcLiqTercFactTotal() {
  const neto = Math.max(0, Math.round(Number(document.getElementById('liqTercFactNeto').value) || 0));
  const iva = Math.max(0, Math.round(Number(document.getElementById('liqTercFactIva').value) || 0));
  document.getElementById('liqTercFactTotal').value = String(neto + iva);
}

async function submitLiqTerceroFactura() {
  const data = state.liq.terceroData;
  if (!data) return;
  const editId = document.getElementById('liqTercFactEditId').value.trim();
  const numFactura = document.getElementById('liqTercFactNum').value.trim();
  const fechaFactura = document.getElementById('liqTercFactFecha').value.trim();
  const fechaVenc = document.getElementById('liqTercFactVenc').value.trim();
  const montoNeto = Math.max(0, Math.round(Number(document.getElementById('liqTercFactNeto').value) || 0));
  const montoIva = Math.max(0, Math.round(Number(document.getElementById('liqTercFactIva').value) || 0));
  const montoTotal = Math.max(0, Math.round(Number(document.getElementById('liqTercFactTotal').value) || 0));
  const nota = document.getElementById('liqTercFactNota').value.trim();

  if (!numFactura) {
    showToast('Ingresa el N° de factura.', 'warn');
    return;
  }
  if (montoTotal <= 0) {
    showToast('Ingresa el monto total de la factura.', 'warn');
    return;
  }

  let guias;
  if (!editId) {
    const pending = _getFilteredTerceroPendingGuides();
    guias = pending.filter((g) => state.liq.terceroSelectedRows.has(g.row_num));
  }

  showLoader('Guardando factura y enviando a Flujo de Caja (30d)...');
  try {
    await apiCall('save_liq_tercero', {
      id: editId || undefined,
      tercero: data.tercero,
      guias,
      numero_factura: numFactura,
      fecha_factura: fechaFactura,
      fecha_vencimiento: fechaVenc,
      monto_neto: montoNeto,
      monto_iva: montoIva,
      monto_total: montoTotal,
      nota,
      file: state.liq.terceroFactFile || undefined
    });
    closeModal('liqTerceroFacturaModal');
    state.flujo.dashboard = null; // Invalidar caché de Flujo de Caja
    showToast('Factura guardada y programada a 30 días en Flujo de Caja.', 'ok');
    await refreshLiqTercerosView();
  } catch (err) {
    showToast(err.message || 'No se pudo guardar la factura.', 'err');
  } finally {
    hideLoader();
  }
}

async function toggleLiqTerceroPaid(id, nuevoEstado) {
  showLoader('Actualizando estado de pago...');
  try {
    await apiCall('toggle_liq_tercero_estado', { id, estado: nuevoEstado });
    state.flujo.dashboard = null;
    showToast(nuevoEstado === 'PAGADO' ? 'Factura marcada como pagada.' : 'Factura vuelta a pendiente.', 'ok');
    await loadLiqTercero(false);
  } catch (err) {
    showToast(err.message || 'No se pudo actualizar el estado.', 'err');
  } finally {
    hideLoader();
  }
}

async function deleteLiqTerceroItem(id) {
  if (!confirm('¿Eliminar este lote/factura? Sus guías volverán a quedar pendientes y se quitará del Flujo de Caja.')) return;
  showLoader('Eliminando...');
  try {
    await apiCall('delete_liq_tercero', { id });
    state.flujo.dashboard = null;
    showToast('Registro eliminado.', 'info');
    await refreshLiqTercerosView();
  } catch (err) {
    showToast(err.message || 'No se pudo eliminar.', 'err');
  } finally {
    hideLoader();
  }
}
