function mensajeExito(texto) {

    Swal.fire({
        icon: 'success',
        title: 'Éxito',
        text: texto,
        timer: 1500,
        showConfirmButton: false
    });

}

function mensajeError(texto) {

    Swal.fire({
        icon: 'error',
        title: 'Error',
        text: texto,
        allowOutsideClick: false,
        allowEscapeKey: false,
        returnFocus: false,
        confirmButtonText: 'OK',
        focusConfirm: true,
        stopKeydownPropagation: true,
        keydownListenerCapture: true
    });

}

function mensajeAdvertencia(texto) {

    Swal.fire({
        icon: 'warning',
        title: 'Advertencia',
        text: texto,
        allowOutsideClick: false,
        allowEscapeKey: false,
        returnFocus: false,
        confirmButtonText: 'OK',
        focusConfirm: true,
        returnFocus: false,
        stopKeydownPropagation: true,
        keydownListenerCapture: true
    });

}

async function confirmarAccion(titulo, texto) {

    const resultado =
        await Swal.fire({

            title: titulo,
            text: texto,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sí',
            cancelButtonText: 'No',
            reverseButtons: true,
            allowOutsideClick: false,
            allowEscapeKey: false,
            returnFocus: false,
            stopKeydownPropagation: true,
            keydownListenerCapture: true
        });

    return resultado.isConfirmed;

}

// Devuelve la fecha actual en formato dd/mm/yyyy
function obtenerFechaHoyDMY() {
    const hoy = new Date();
    const dia = String(hoy.getDate()).padStart(2, '0');
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const anio = hoy.getFullYear();
    return `${dia}/${mes}/${anio}`;
}

// Convierte "dd/mm/yyyy" -> "yyyy-mm-dd" (para guardar en Supabase)
// Retorna null si la fecha está incompleta o no es válida (ej. 31/02/2026)
function convertirDMYaISO(fechaDMY) {
    if (!fechaDMY) return null;
    const partes = fechaDMY.trim().split('/');
    if (partes.length !== 3) return null;

    const [diaStr, mesStr, anioStr] = partes;
    if (diaStr.length !== 2 || mesStr.length !== 2 || anioStr.length !== 4) return null;

    const dia = Number(diaStr);
    const mes = Number(mesStr);
    const anio = Number(anioStr);

    const fechaObj = new Date(anio, mes - 1, dia);
    const esValida =
        fechaObj.getFullYear() === anio &&
        fechaObj.getMonth() === mes - 1 &&
        fechaObj.getDate() === dia;

    if (!esValida) return null;
    return `${anioStr}-${mesStr}-${diaStr}`;
}

// Convierte "yyyy-mm-dd" (desde Supabase) -> "dd/mm/yyyy" (para mostrar en pantalla)
function convertirISOaDMY(fechaISO) {
    if (!fechaISO) return '';
    const soloFecha = String(fechaISO).split('T')[0];
    const partes = soloFecha.split('-');
    if (partes.length !== 3) return fechaISO;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

// Aplica máscara automática dd/mm/yyyy mientras el usuario escribe
function activarMascaraFechaDMY(selector = '.fecha-dmy') {
    document.querySelectorAll(selector).forEach(input => {
        input.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, '').slice(0, 8);
            if (v.length >= 5) {
                v = `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}`;
            } else if (v.length >= 3) {
                v = `${v.slice(0, 2)}/${v.slice(2)}`;
            }
            e.target.value = v;
        });
    });
}

// Traduce códigos de error técnicos de Supabase/PostgreSQL a mensajes amigables
function obtenerMensajeErrorSupabase(error, mensajeDuplicado = 'Este registro ya existe en el sistema.') {
    if (!error) return 'Ocurrió un error inesperado.';
    
    // 23505 = Unique violation (Registro duplicado)
    if (error.code === '23505') {
        return mensajeDuplicado;
    }
    
    // 23503 = Foreign key violation (Registro en uso)
    if (error.code === '23503') {
        return 'No se puede completar la acción porque este registro está vinculado a otros datos.';
    }

    return error.message;
}

// Formatea solo dígitos a 000-0000000-0
function formatearCedulaVisual(valor) {
    const v = String(valor || '').replace(/\D/g, '').slice(0, 11);
    if (v.length > 10) return `${v.slice(0, 3)}-${v.slice(3, 10)}-${v.slice(10)}`;
    if (v.length > 3) return `${v.slice(0, 3)}-${v.slice(3)}`;
    return v;
}

// Formatea solo dígitos a (000) 000-0000
function formatearTelefonoVisual(valor) {
    const v = String(valor || '').replace(/\D/g, '').slice(0, 10);
    if (v.length > 6) return `(${v.slice(0, 3)}) ${v.slice(3, 6)}-${v.slice(6)}`;
    if (v.length > 3) return `(${v.slice(0, 3)}) ${v.slice(3)}`;
    if (v.length > 0) return `(${v}`;
    return '';
}

// Quita guiones, paréntesis y espacios para guardar limpio en Supabase
function limpiarSoloDigitos(valor) {
    return String(valor || '').replace(/\D/g, '');
}

// Activa las máscaras visuales en tiempo real en los inputs
function activarMascaraCedula(selector = '.mascara-cedula') {
    document.querySelectorAll(selector).forEach(input => {
        input.addEventListener('input', e => {
            e.target.value = formatearCedulaVisual(e.target.value);
        });
    });
}

function activarMascaraTelefono(selector = '.mascara-telefono') {
    document.querySelectorAll(selector).forEach(input => {
        input.addEventListener('input', e => {
            e.target.value = formatearTelefonoVisual(e.target.value);
        });
    });
}

function activarBuscadorSelect(selector, placeholder = 'Escriba para buscar...') {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!el) return null;

  // Si ya tenía un buscador previo, lo eliminamos para reconstruirlo con las nuevas opciones
  if (el.nextElementSibling && el.nextElementSibling.classList.contains('buscador-select-wrap')) {
    el.nextElementSibling.remove();
  }

  el.classList.add('d-none');

  const wrap = document.createElement('div');
  wrap.className = 'buscador-select-wrap position-relative';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'form-control form-control-sm';
  input.placeholder = placeholder;
  input.disabled = el.disabled;
  input.autocomplete = 'off';

  const menu = document.createElement('div');
  menu.className = 'dropdown-menu w-100 shadow-sm p-0';
  menu.style.maxHeight = '210px';
  menu.style.overflowY = 'auto';
  menu.style.zIndex = '1060';

  wrap.appendChild(input);
  wrap.appendChild(menu);
  el.insertAdjacentElement('afterend', wrap);

  const sincronizarTexto = () => {
    const opt = el.options[el.selectedIndex];
    input.value = opt && opt.value !== '' ? opt.text : '';
  };

  const renderOpciones = (filtro = '') => {
    const q = filtro.toLowerCase().trim();
    menu.innerHTML = '';
    Array.from(el.options).forEach(opt => {
      if (opt.value === '') return;
      if (q && !opt.text.toLowerCase().includes(q)) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown-item small py-1' + (opt.value === el.value ? ' active' : '');
      btn.textContent = opt.text;
      btn.addEventListener('mousedown', e => {
        e.preventDefault();
        el.value = opt.value;
        input.value = opt.text;
        menu.classList.remove('show');
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      menu.appendChild(btn);
    });
  };

  input.addEventListener('focus', () => {
    if (input.disabled) return;
    input.select();
    renderOpciones('');
    menu.classList.add('show');
  });

  input.addEventListener('input', () => {
    renderOpciones(input.value);
    menu.classList.add('show');
  });

  input.addEventListener('blur', () => {
    setTimeout(() => {
      menu.classList.remove('show');
      sincronizarTexto();
    }, 150);
  });

  el._sincronizarBuscador = sincronizarTexto;
  el._inputBuscador = input;
  sincronizarTexto();
  return wrap;
}

function setValorSelect(selector, valor) {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!el) return;
  el.value = valor !== null && valor !== undefined ? String(valor) : '';
  if (el._sincronizarBuscador) el._sincronizarBuscador();
}

function habilitarSelectBuscable(selector, habilitar) {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!el) return;
  el.disabled = !habilitar;
  if (el._inputBuscador) {
    el._inputBuscador.disabled = !habilitar;
    if (!habilitar) el._inputBuscador.value = '';
  }
}

function hacerSelectBuscable(idSelect) {
    const select = document.getElementById(idSelect);
    if (!select || select.dataset.buscableActivo === 'true') return;
    select.dataset.buscableActivo = 'true';

    const wrapper = document.createElement('div');
    wrapper.className = 'position-relative';
    wrapper.style.width = select.parentElement?.classList.contains('input-group') ? '1%' : '100%';
    wrapper.style.flex = '1 1 auto';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.style.display = 'none';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control form-control-sm';
    input.placeholder = 'Escriba para filtrar...';
    input.autocomplete = 'off';
    wrapper.appendChild(input);

    const lista = document.createElement('div');
    lista.className = 'list-group position-absolute w-100 shadow-sm';
    lista.style.cssText = 'z-index: 1055; max-height: 200px; overflow-y: auto; display: none;';
    wrapper.appendChild(lista);

    const sincronizarTexto = () => {
        const opt = select.options[select.selectedIndex];
        input.value = (opt && opt.value) ? opt.text : '';
    };

    const renderizarOpciones = (filtro = '') => {
        const texto = normalizarParaBusqueda(filtro);
        lista.innerHTML = '';
        const opciones = Array.from(select.options).filter(o => o.value !== '');
        const filtradas = opciones.filter(o => normalizarParaBusqueda(o.text).includes(texto));

        if (filtradas.length === 0) {
            lista.innerHTML = '<div class="list-group-item list-group-item-light small text-muted py-1">Sin coincidencias</div>';
        } else {
            filtradas.forEach(opt => {
                const item = document.createElement('button');
                item.type = 'button';
                item.className = 'list-group-item list-group-item-action py-1 px-2 small';
                item.textContent = opt.text;
                item.addEventListener('mousedown', (e) => {
                    e.preventDefault();
                    select.value = opt.value;
                    input.value = opt.text;
                    lista.style.display = 'none';
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                });
                lista.appendChild(item);
            });
        }
        lista.style.display = 'block';
    };

    input.addEventListener('focus', () => { input.select(); renderizarOpciones(''); });
    input.addEventListener('input', () => renderizarOpciones(input.value));
    input.addEventListener('blur', () => {
        setTimeout(() => {
            lista.style.display = 'none';
            if (!input.value.trim()) {
                select.value = '';
                select.dispatchEvent(new Event('change'));
            } else {
                sincronizarTexto();
            }
        }, 150);
    });

    new MutationObserver(() => {
        sincronizarTexto();
        if (document.activeElement === input || lista.style.display === 'block') {
            renderizarOpciones(input.value);
        }
    }).observe(select, { childList: true });

    select.addEventListener('change', sincronizarTexto);
    sincronizarTexto();
    select._sincronizarVisual = sincronizarTexto;
}

function aplicarMascaraCedula(input) {
    if (!input) return;
    const formatear = () => {
        input.value = formatearCedulaVisual(input.value);
    };
    input.addEventListener('input', formatear);
    formatear();
}

function aplicarMascaraTelefono(input) {
    if (!input) return;
    const formatear = () => {
        input.value = formatearTelefonoVisual(input.value);
    };
    input.addEventListener('input', formatear);
    formatear();
}

function limpiarSoloDigitos(valor) {
    const limpio = String(valor || '').replace(/\D/g, '');
    return limpio.length > 0 ? limpio : null;
}

function normalizarParaBusqueda(texto) {
    return String(texto || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

const DICCIONARIO_ORTOGRAFIA_NOMBRES = {
    // Nombres frecuentes con tilde
    'jose': 'José', 'maria': 'María', 'jesus': 'Jesús', 'angel': 'Ángel',
    'ramon': 'Ramón', 'andres': 'Andrés', 'hector': 'Héctor', 'victor': 'Víctor',
    'oscar': 'Óscar', 'cesar': 'César', 'ruben': 'Rubén', 'martin': 'Martín',
    'joaquin': 'Joaquín', 'sebastian': 'Sebastián', 'adrian': 'Adrián', 'julian': 'Julián',
    'fabian': 'Fabián', 'damian': 'Damián', 'matias': 'Matías', 'elias': 'Elías',
    'isaias': 'Isaías', 'josue': 'Josué', 'noe': 'Noé', 'moises': 'Moisés',
    'salomon': 'Salomón', 'simon': 'Simón', 'leon': 'León', 'raul': 'Raúl',
    'saul': 'Saúl', 'belen': 'Belén', 'ines': 'Inés', 'rocio': 'Rocío',
    'lucia': 'Lucía', 'sofia': 'Sofía', 'monica': 'Mónica', 'veronica': 'Verónica',
    'estefania': 'Estefanía', 'analia': 'Analía', 'noemi': 'Noemí', 'celia': 'Celia',
    'cesia': 'Cesia', 'genesis': 'Génesis', 'jeremias': 'Jeremías', 'nehemias': 'Nehemías',
    'zoe': 'Zoé', 'chloe': 'Chloé', 'rene': 'René', 'agustin': 'Agustín',
    'benjamin': 'Benjamín', 'efrain': 'Efraín', 'valentin': 'Valentín', 'fermin': 'Fermín',

    // Apellidos y sectores frecuentes con tilde / ñ
    'rodriguez': 'Rodríguez', 'perez': 'Pérez', 'garcia': 'García', 'hernandez': 'Hernández',
    'gonzalez': 'González', 'gonsalez': 'González', 'sanchez': 'Sánchez', 'ramirez': 'Ramírez',
    'martinez': 'Martínez', 'lopez': 'López', 'diaz': 'Díaz', 'jimenez': 'Jiménez',
    'gimenez': 'Jiménez', 'gomez': 'Gómez', 'fernandez': 'Fernández', 'alvarez': 'Álvarez',
    'nunez': 'Núñez', 'nuñez': 'Núñez', 'pena': 'Peña', 'peña': 'Peña',
    'mejia': 'Mejía', 'mejias': 'Mejías', 'benitez': 'Benítez', 'suarez': 'Suárez',
    'vazquez': 'Vázquez', 'vasquez': 'Vásquez', 'dominguez': 'Domínguez', 'gutierrez': 'Gutiérrez',
    'chavez': 'Chávez', 'mendez': 'Méndez', 'guzman': 'Guzmán', 'caceres': 'Cáceres',
    'baez': 'Báez', 'urena': 'Ureña', 'ureña': 'Ureña', 'alcantara': 'Alcántara',
    'encarnacion': 'Encarnación', 'concepcion': 'Concepción', 'asuncion': 'Asunción',
    'cortes': 'Cortés', 'ibanez': 'Ibáñez', 'ibáñez': 'Ibáñez', 'ordonez': 'Ordóñez',
    'ordóñez': 'Ordóñez', 'munoz': 'Muñoz', 'muñoz': 'Muñoz', 'castaneda': 'Castañeda',
    'castañeda': 'Castañeda', 'montana': 'Montaña', 'montaña': 'Montaña',
    'velazquez': 'Velázquez', 'velasquez': 'Velásquez', 'marquez': 'Márquez',
    'estevez': 'Estévez', 'tellez': 'Téllez', 'yepez': 'Yépez', 'bermudez': 'Bermúdez',
    'henriquez': 'Henríquez', 'enriquez': 'Enríquez', 'araujo': 'Araújo',
    'calderon': 'Calderón', 'padron': 'Padrón', 'rendon': 'Rendón', 'chacon': 'Chacón',
    'moron': 'Morón', 'bautista': 'Bautista', 'sepulveda': 'Sepúlveda', 'avila': 'Ávila',
    'davila': 'Dávila', 'zelaya': 'Zelaya', 'cordoba': 'Córdoba', 'maldonado': 'Maldonado'
};

function formatearNombrePropio(texto) {
    if (!texto) return '';
    const conectores = ['de', 'del', 'la', 'las', 'los', 'y', 'e'];
    const dictBD = window.DICCIONARIO_ORTOGRAFIA_BD || {};

    return String(texto)
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .split(' ')
        .map((palabra) => {
            if (conectores.includes(palabra)) {
                return palabra;
            }
            if (dictBD[palabra]) {
                return dictBD[palabra];
            }
            return palabra.charAt(0).toUpperCase() + palabra.slice(1);
        })
        .join(' ');
}

function activarFormatoNombrePropio(idsCampos) {
    idsCampos.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('blur', () => {
            el.value = formatearNombrePropio(el.value);
        });
    });
}

// Avanza automáticamente al siguiente campo visible al seleccionar una opción en cualquier combo
function activarSaltoAutomaticoEnCombos() {
    if (window._saltoCombosActivo) return;
    window._saltoCombosActivo = true;

    document.addEventListener('change', (e) => {
        const el = e.target;
        if (!el || el.tagName !== 'SELECT') return;
        // Solo saltar si eligió una opción válida (no "Seleccione...")
        if (!el.value) return;

        // Buscar el contenedor más cercano (pestaña activa, modal o formulario principal)
        const contenedor = el.closest('.tab-pane, .modal, form, #contenidoPrincipal') || document.body;

        // Obtener todos los campos interactivos visibles y habilitados dentro de ese contenedor
        const campos = Array.from(contenedor.querySelectorAll('input, select, textarea, button'))
            .filter(campo => {
                if (campo.disabled || campo.type === 'hidden') return false;
                // Ignorar elementos ocultos (incluidos los <select> ocultos por hacerSelectBuscable)
                if (campo.offsetParent === null) return false;
                // Ignorar botones secundarios de búsqueda si no son el botón principal de acción
                if (campo.tagName === 'BUTTON' && !campo.id.startsWith('btnAgregar') && !campo.id.startsWith('btnGuardar')) return false;
                return true;
            });

        // Si el <select> está oculto por hacerSelectBuscable, tomamos su <input> visible como referencia
        const referencia = (el.offsetParent === null && el.nextElementSibling?.tagName === 'INPUT')
            ? el.nextElementSibling
            : el;

        const indiceActual = campos.indexOf(referencia);
        if (indiceActual > -1 && indiceActual + 1 < campos.length) {
            // 180ms para esperar que cierre el blur (150ms) de hacerSelectBuscable
            setTimeout(() => {
                const siguiente = campos[indiceActual + 1];
                if (siguiente && !siguiente.disabled && siguiente.offsetParent !== null) {
                    siguiente.focus();
                    if (siguiente.tagName === 'INPUT' && (siguiente.type === 'text' || siguiente.type === 'email')) {
                        siguiente.select();
                    }
                }
            }, 180);
        }
    });
}

function hacerSelectBuscableRemoto(idSelect, fnBusquedaRemota, placeholder = 'Escriba código SIGERD o nombre de escuela...') {
    const select = document.getElementById(idSelect);
    if (!select || select.dataset.buscableRemotoActivo === 'true') return;
    select.dataset.buscableRemotoActivo = 'true';

    const wrapper = document.createElement('div');
    wrapper.className = 'position-relative';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.style.display = 'none';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control form-control-sm';
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    wrapper.appendChild(input);

    const lista = document.createElement('div');
    lista.className = 'list-group position-absolute w-100 shadow-sm';
    lista.style.cssText = 'z-index: 1055; max-height: 220px; overflow-y: auto; display: none;';
    wrapper.appendChild(lista);

    let timerBusqueda = null;

    const sincronizarTexto = () => {
        const opt = select.options[select.selectedIndex];
        input.value = (opt && opt.value) ? opt.text : '';
    };

    input.addEventListener('input', () => {
        clearTimeout(timerBusqueda);
        const q = input.value.trim();

        if (q.length < 2) {
            lista.innerHTML = '<div class="list-group-item list-group-item-light small text-muted py-1">Escriba al menos 2 caracteres...</div>';
            lista.style.display = 'block';
            return;
        }

        lista.innerHTML = '<div class="list-group-item list-group-item-light small text-muted py-1">Buscando centros...</div>';
        lista.style.display = 'block';

        timerBusqueda = setTimeout(async () => {
            try {
                const resultados = await fnBusquedaRemota(q);
                lista.innerHTML = '';

                if (!resultados || resultados.length === 0) {
                    lista.innerHTML = '<div class="list-group-item list-group-item-light small text-muted py-1">Sin coincidencias</div>';
                } else {
                    resultados.forEach(c => {
                        const nomDistrito = c.distritos_educativos_tabla?.nombre_distrito || '';
                        const etiqueta = nomDistrito
                            ? `${c.codigo_sigerd} - ${c.nombre} - ${nomDistrito}`
                            : `${c.codigo_sigerd} - ${c.nombre}`;

                        const item = document.createElement('button');
                        item.type = 'button';
                        item.className = 'list-group-item list-group-item-action py-1 px-2 small';
                        item.textContent = etiqueta;
                        item.addEventListener('mousedown', (e) => {
                            e.preventDefault();
                            select.innerHTML = `<option value="${c.id_centro}" selected>${etiqueta}</option>`;
                            select.value = c.id_centro;
                            input.value = etiqueta;
                            lista.style.display = 'none';
                            select.dispatchEvent(new Event('change', { bubbles: true }));
                        });
                        lista.appendChild(item);
                    });


                }
            } catch (err) {
                console.error(err);
                lista.innerHTML = '<div class="list-group-item text-danger small py-1">Error al buscar</div>';
            }
        }, 300);
    });

    input.addEventListener('focus', () => {
        if (input.value) input.select();
    });

    input.addEventListener('blur', () => {
        setTimeout(() => {
            lista.style.display = 'none';
            if (!input.value.trim()) {
                select.innerHTML = '<option value="">Seleccione...</option>';
                select.value = '';
                select.dispatchEvent(new Event('change'));
            } else {
                sincronizarTexto();
            }
        }, 150);
    });

    select.addEventListener('change', sincronizarTexto);
    sincronizarTexto();
}

//BLOQUEAR DOBLE CLIC EN BOTON PARA EVITAR QUE SE EJECUTE LA ACCION MAS DE UNA VEZ

async function ejecutarConBloqueoBoton(botonOrId, accionAsync, textoCargando = 'Procesando...') {
    const btn = typeof botonOrId === 'string'
        ? document.getElementById(botonOrId)
        : botonOrId;

    if (!btn) {
        return await accionAsync();
    }

    // Si ya está bloqueado por un clic anterior en curso, ignorar el doble clic
    if (btn.disabled || btn.dataset.procesando === 'true') {
        return;
    }

    const htmlOriginal = btn.innerHTML;
    btn.dataset.procesando = 'true';
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> ${textoCargando}`;

    try {
        return await accionAsync();
    } finally {
        btn.disabled = false;
        btn.dataset.procesando = 'false';
        btn.innerHTML = htmlOriginal;
    }
}

function actualizarTextoSelectBuscable(idSelect) {
    const select = document.getElementById(idSelect);
    if (!select) return;
    if (typeof select._sincronizarVisual === 'function') {
        select._sincronizarVisual();
    } else {
        const inp = select.parentElement?.querySelector('input[type="text"]');
        if (inp) {
            const opt = select.options[select.selectedIndex];
            inp.value = (opt && opt.value) ? opt.text : '';
        }
    }
}

