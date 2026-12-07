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
        const texto = filtro.toLowerCase().trim();
        lista.innerHTML = '';
        const opciones = Array.from(select.options).filter(o => o.value !== '');
        const filtradas = opciones.filter(o => o.text.toLowerCase().includes(texto));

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
                    select.dispatchEvent(new Event('change'));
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

    new MutationObserver(sincronizarTexto).observe(select, { childList: true });
    sincronizarTexto();

    select.addEventListener('change', sincronizarTexto);
    new MutationObserver(sincronizarTexto).observe(select, { childList: true });
    sincronizarTexto();
}

let modulosPermitidosUsuario = [];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Desactivar el auto-toggle de Bootstrap en el navbar para evitar que choque con nuestro control
    document.querySelectorAll('#menuPrincipalNavbar [data-bs-toggle="dropdown"]').forEach(el => {
        el.removeAttribute('data-bs-toggle');
    });

    iniciarAplicacion();
    desactivarAutocompletadoGlobal();

});

// 2. Control único para abrir/cerrar submenús del navbar
document.addEventListener('click', function (e) {
    const toggle = e.target.closest('#menuPrincipalNavbar .dropdown-toggle');

    if (toggle) {
        e.preventDefault();
        e.stopPropagation();

        if (toggle.classList.contains('disabled')) return;

        const menu = toggle.nextElementSibling;
        if (!menu) return;

        const estabaAbierto = menu.classList.contains('show');

        document.querySelectorAll('#menuPrincipalNavbar .dropdown-menu.show').forEach(m => {
            m.classList.remove('show');
            m.previousElementSibling?.classList.remove('show');
            m.previousElementSibling?.setAttribute('aria-expanded', 'false');
        });

        if (!estabaAbierto) {
            menu.classList.add('show');
            toggle.classList.add('show');
            toggle.setAttribute('aria-expanded', 'true');
        }
        return;
    }

    if (!e.target.closest('#menuPrincipalNavbar .dropdown')) {
        document.querySelectorAll('#menuPrincipalNavbar .dropdown-menu.show').forEach(m => {
            m.classList.remove('show');
            m.previousElementSibling?.classList.remove('show');
            m.previousElementSibling?.setAttribute('aria-expanded', 'false');
        });
    }
});

async function iniciarAplicacion() {
    const { data } = await supabaseClient.auth.getSession();
    const sesion = data.session;

    if (!sesion) {
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('usuario').textContent = sesion.user.email;

    // 1. Cargar y aplicar permisos del menú según el rol del usuario
    await aplicarPermisosMenu(sesion.user.email);

    configurarMenus();

    await cargarCentroSidebar();

    // 2. Cargar dashboard si tiene permiso, o el primer módulo que sí tenga permitido
    if (modulosPermitidosUsuario.includes('dashboard')) {
        cargarModulo('dashboard');
    } else if (modulosPermitidosUsuario.length > 0) {
        cargarModulo(modulosPermitidosUsuario[0]);
    }
}


async function aplicarPermisosMenu(emailUsuario) {
    const { data, error } = await supabaseClient
        .from('usuarios_tabla')
        .select(`
            activo,
            roles_tabla (
                activo,
                rol_permisos_tabla (
                    activo,
                    permisos_tabla (
                        modulo,
                        accion,
                        activo
                    )
                )
            )
        `)
        .eq('email', emailUsuario)
        .single();

    if (error || !data?.activo || !data?.roles_tabla?.activo) {
        console.warn('Usuario sin rol activo o sin permisos configurados', error);
        modulosPermitidosUsuario = [];
    } else {
        modulosPermitidosUsuario = data.roles_tabla.rol_permisos_tabla
            .filter(rp => rp.activo && rp.permisos_tabla?.activo && rp.permisos_tabla?.accion === 'ver')
            .map(rp => rp.permisos_tabla.modulo);
    }

    // Desactivar visualmente los enlaces [data-modulo] sin permiso (pero dejarlos visibles)
    document.querySelectorAll('#menuPrincipalNavbar [data-modulo]').forEach(enlace => {
        const modulo = enlace.getAttribute('data-modulo');

        if (!modulosPermitidosUsuario.includes(modulo)) {
            enlace.classList.add('disabled', 'text-muted');
            enlace.setAttribute('aria-disabled', 'true');
            enlace.setAttribute('tabindex', '-1');
            enlace.style.pointerEvents = 'none';
            enlace.style.opacity = '0.5';
        } else {
            enlace.classList.remove('disabled', 'text-muted');
            enlace.removeAttribute('aria-disabled');
            enlace.removeAttribute('tabindex');
            enlace.style.pointerEvents = '';
            enlace.style.opacity = '';
        }
    });



