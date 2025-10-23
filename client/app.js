// ====== Config básica ======
const els = {
  codigo: document.getElementById('codigo'),
  consola: document.getElementById('consola'),
  errores: document.getElementById('errores'),
  tablaBody: document.querySelector('#tabla-simbolos tbody'),
  btnInterpretar: document.getElementById('btn-interpretar'),
  btnConfig: document.getElementById('btn-config'),
  btnCopiarConsola: document.getElementById('btn-copiar-consola'),
  btnLimpiarErrores: document.getElementById('btn-limpiar-errores'),
  btnSimbolos: document.getElementById('btn-simbolos'),
  status: document.getElementById('status'),
  selectEjemplo: document.getElementById('select-ejemplo'),
  chkAuto: document.getElementById('chk-auto'),
  chkDibujar: document.getElementById('chk-dibujar'),
  astDot: document.getElementById('ast-dot'),
  astSvg: document.getElementById('ast-svg'),
  btnDescargarDot: document.getElementById('btn-descargar-dot')
};

const LS_API = 'simplicode_api';
let API_URL = localStorage.getItem(LS_API) || 'http://localhost:3003';

function setStatus(msg) { els.status.textContent = msg; }
function clearStatus() { setStatus('Listo.'); }

function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

// ====== Ejemplos ======
const EJEMPLOS = [
  {
    id: 'suma',
    nombre: 'Suma + if/else',
    code: `ingresar x como entero con valor 10;
      imprimir x + 5;
      si (x < 10) { imprimir "menor"; } de lo contrario { imprimir "mayor"; }`
  },
  {
    id: 'while-dountil',
    nombre: 'Mientras y Hacer...Hasta',
    code: `ingresar x como entero con valor 0;
mientras (x < 3) { imprimir x; x = x + 1; }

ingresar k como entero con valor 0;
hacer { imprimir k; k = k + 1; } hasta (k == 3)`
  },
  {
    id: 'for-decl',
    nombre: 'For con declaración en init',
    code: `para (ingresar i como entero con valor 0; i < 3; i = i + 1) {
  imprimir i;
}`
  },
  {
    id: 'for-assign',
    nombre: 'For con asignación',
    code: `ingresar i como entero con valor 0;
para (i = 0; i < 3; i = i + 1) { imprimir i; }`
  },
  {
    id: 'funciones',
    nombre: 'Funciones y retorno',
    code: `func suma(a, b) { retornar a + b; }
imprimir suma(7, 8);

func fact(n) {
  si (n == 0) { retornar 1; }
  retornar n * fact(n - 1);
}
imprimir fact(5);`
  },
  {
    id: 'scope-if',
    nombre: 'Ámbito en IF',
    code: `ingresar x como entero con valor 1;
si (verdadero) { ingresar x como entero con valor 2; imprimir x; }
imprimir x;`
  },
  {
    id: 'break-continue',
    nombre: 'Romper / Continuar',
    code: `para (ingresar i como entero con valor 0; i < 6; i = i + 1) {
  si (i == 2) { continuar; }
  si (i == 5) { romper; }
  imprimir i;
}`
  }
    ,{
    id: 'while-continuar-romper',
    nombre: 'While + continuar/romper',
    code: `ingresar i como entero con valor 0;
mientras (i < 6) {
  i = i + 1;
  si (i % 2 == 1) { continuar; }
  imprimir i;           // imprime 2, 4, 6...
  si (i == 4) { romper; } // ...pero corta en 4 → imprime 2 y 4
}`
  },
  {
    id: 'for-continuar-romper',
    nombre: 'For + continuar/romper',
    code: `para (ingresar j como entero con valor 0; j < 6; j = j + 1) {
  si (j == 2) { continuar; } // salta el 2
  imprimir j;
  si (j == 4) { romper; }    // corta en 4
}`
  }



];

function cargarEjemplos() {
  els.selectEjemplo.innerHTML = '<option value="">— Cargar ejemplo —</option>';
  EJEMPLOS.forEach(e => {
    const opt = document.createElement('option');
    opt.value = e.id;
    opt.textContent = e.nombre;
    els.selectEjemplo.appendChild(opt);
  });
}

els.selectEjemplo.addEventListener('change', () => {
  const id = els.selectEjemplo.value;
  const ej = EJEMPLOS.find(x => x.id === id);
  if (!ej) return;
  els.codigo.value = ej.code;
  if (els.chkAuto.checked) ejecutar();
});

// ====== Pedir API ======
els.btnConfig.addEventListener('click', async () => {
  const nuevo = prompt('URL del servidor (POST /interpretar):', API_URL);
  if (!nuevo) return;
  API_URL = nuevo.trim();
  localStorage.setItem(LS_API, API_URL);
  setStatus('API guardada.');
  await sleep(800);
  clearStatus();
});

// ====== Core: llamar backend ======
async function interpretar(codigo) {
  const url = `${API_URL.replace(/\/+$/,'')}/interpretar`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ codigo })
  });
  if (!resp.ok) {
    const txt = await resp.text().catch(()=> '');
    throw new Error(`HTTP ${resp.status}: ${txt || resp.statusText}`);
  }
  return resp.json();
}

function renderConsola(texto) {
  els.consola.textContent = texto || '';
}

function renderErrores(errores) {
  if (!errores || !errores.length) {
    els.errores.textContent = 'Sin errores.';
    return;
  }
  const frag = document.createDocumentFragment();
  errores.forEach(e => {
    const div = document.createElement('div');
    div.className = 'err-item';
    div.innerHTML = `<strong>${e.tipo}</strong>: ${e.descripcion}`
      + (e.linea != null ? ` <span style="color:#9ca3af">(línea ${e.linea}${e.columna!=null?`, col ${e.columna}`:''})</span>` : '');
    frag.appendChild(div);
  });
  els.errores.innerHTML = '';
  els.errores.appendChild(frag);
}

function renderSimbolos(simbolos) {
  els.tablaBody.innerHTML = '';
  (simbolos || []).forEach(s => {
    const tr = document.createElement('tr');
    const tdId = document.createElement('td');
    const tdTipo = document.createElement('td');
    const tdValor = document.createElement('td');

    tdId.textContent = s.id ?? '';
    tdTipo.textContent = s.tipo ?? '';
    // valor puede ser nested
    let val = '';
    if (s.valor && typeof s.valor === 'object' && 'valor' in s.valor) {
      val = s.valor.valor;
    } else if (s.valor != null) {
      val = typeof s.valor === 'object' ? JSON.stringify(s.valor) : String(s.valor);
    }
    tdValor.textContent = val ?? '';

    tr.appendChild(tdId);
    tr.appendChild(tdTipo);
    tr.appendChild(tdValor);
    els.tablaBody.appendChild(tr);
  });
}

function renderAST(dot) {
  els.astDot.textContent = dot || '';
  els.astSvg.innerHTML = '';
  if (!dot) return;

  if (!els.chkDibujar.checked) return;

  // Soporte dual: Viz v1 (función) y Viz v2 (clase async)
  try {
    if (window.Viz && typeof window.Viz === 'function' && !window.Viz.prototype) {
      // ===== Viz v1 (funcional) =====
      const svg = window.Viz(dot, { format: 'svg', engine: 'dot' });
      els.astSvg.innerHTML = svg;
      return;
    }
  } catch (_) {
    /* caemos a v2 */
  }

  // ===== Viz v2 (class, async) =====
  if (window.Viz) {
    try {
      const viz = new window.Viz(); // instancia
      viz.renderSVGElement(dot)
        .then((el) => {
          els.astSvg.innerHTML = '';
          els.astSvg.appendChild(el);
        })
        .catch((e) => {
          console.error('Viz v2 error:', e);
          els.astSvg.innerHTML = `<div style="color:#ef4444">Error al dibujar AST con Viz: ${e.message}</div>`;
        });
    } catch (e) {
      console.error('Viz v2 instantiation error:', e);
      els.astSvg.innerHTML = `<div style="color:#ef4444">Error al dibujar AST con Viz: ${e.message}</div>`;
    }
  }
}


async function ejecutar() {
  const codigo = els.codigo.value;
  setStatus('Interpretando…');
  try {
    const data = await interpretar(codigo);
    // consola
    renderConsola((data.consola || []).join ? (data.consola.join('') || '') : String(data.consola || ''));
    // errores
    renderErrores(data.errores || []);
    // símbolos
    renderSimbolos(data.simbolos || []);
    // AST
    renderAST(data.ast || '');

    setStatus('OK');
  } catch (e) {
    renderConsola('');
    renderErrores([{ tipo:'Red', descripcion: e.message }]);
    renderSimbolos([]);
    renderAST('');
    setStatus('Error');
  } finally {
    await sleep(500);
    clearStatus();
  }
}

// ====== Eventos UI ======
els.btnInterpretar.addEventListener('click', ejecutar);

document.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey && ev.key === 'Enter') {
    ejecutar();
    ev.preventDefault();
  }
});

els.btnCopiarConsola.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(els.consola.textContent || '');
    setStatus('Consola copiada.');
  } catch {
    setStatus('No se pudo copiar.');
  }
  await sleep(700);
  clearStatus();
});

els.btnLimpiarErrores.addEventListener('click', () => {
  els.errores.textContent = 'Sin errores.';
});

els.btnSimbolos.addEventListener('click', () => {
  // refrescamos solo tabla con última respuesta no guardada; aquí simplemente volvemos a ejecutar
  ejecutar();
});

els.chkDibujar.addEventListener('change', () => {
  // re-render del DOT actual (lee del <pre>)
  renderAST(els.astDot.textContent);
});

// Descargar .dot
els.btnDescargarDot.addEventListener('click', () => {
  const dot = els.astDot.textContent || '';
  const blob = new Blob([dot], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ast.dot';
  a.click();
  URL.revokeObjectURL(a.href);
});

// Auto-ejecutar al pegar o escribir (suave)
let autoTimer = null;
function triggerAuto() {
  if (!els.chkAuto.checked) return;
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => ejecutar(), 350);
}
els.codigo.addEventListener('input', triggerAuto);
els.codigo.addEventListener('paste', triggerAuto);

// ====== Boot ======
cargarEjemplos();
// precarga un ejemplo amigable
if (!els.codigo.value.trim()) {
  const ej = EJEMPLOS[0];
  els.codigo.value = ej.code;
}
