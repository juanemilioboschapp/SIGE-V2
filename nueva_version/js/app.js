let modulosPermitidosUsuario = [];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Desactivar el auto-toggle de Bootstrap en el navbar para evitar que choque con nuestro control
    document.querySelectorAll('#menuPrincipalNavbar [data-bs-toggle="dropdown"]').forEach(el => {
        el.removeAttribute('data-bs-toggle');
    });

    iniciarAplicacion();
    desactivarAutocompletadoGlobal();
    activarSaltoAutomaticoEnCombos();
    inicializarDiccionarioOrtografiaGlobal();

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

    // Desactivar el menú desplegable padre si TODOS sus hijos quedaron desactivados
    document.querySelectorAll('#menuPrincipalNavbar .nav-item.dropdown').forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        const hijosActivos = Array.from(dropdown.querySelectorAll('.dropdown-item[data-modulo]'))
            .filter(el => !el.classList.contains('disabled'));

        if (hijosActivos.length === 0 && toggle) {
            toggle.classList.add('disabled', 'text-muted');
            toggle.setAttribute('aria-disabled', 'true');
            toggle.style.pointerEvents = 'none';
            toggle.style.opacity = '0.5';
        } else if (toggle) {
            toggle.classList.remove('disabled', 'text-muted');
            toggle.removeAttribute('aria-disabled');
            toggle.style.pointerEvents = '';
            toggle.style.opacity = '';
        }
    });
}

// Posicionar el cursor automáticamente en el primer campo visible al abrir cualquier modal
    document.addEventListener('shown.bs.modal', (e) => {
        desactivarAutocompletadoGlobal(e.target);
        const primerCampo = e.target.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
        if (primerCampo) {
            primerCampo.focus();
        }
    });

function configurarMenus() {
    // Configurar clics en los módulos
    document.querySelectorAll('[data-modulo]').forEach(menu => {
        menu.addEventListener('click', function (e) {
            e.preventDefault();

            const moduloSeleccionado = this.dataset.modulo;
            if (this.classList.contains('disabled') || !modulosPermitidosUsuario.includes(moduloSeleccionado)) {
                return;
            }

            document.querySelectorAll('[data-modulo], .top-navbar .nav-link').forEach(item => {
                item.classList.remove('activo');
            });

            this.classList.add('activo');

            const dropdownPadre = this.closest('.dropdown');
            if (dropdownPadre) {
                const togglePadre = dropdownPadre.querySelector('.dropdown-toggle');
                if (togglePadre) togglePadre.classList.add('activo');
            }

            // Cerrar cualquier submenú abierto al seleccionar una opción
            document.querySelectorAll('.top-navbar .dropdown-menu.show').forEach(m => {
                m.classList.remove('show');
                m.previousElementSibling?.classList.remove('show');
                m.previousElementSibling?.setAttribute('aria-expanded', 'false');
            });

            const navbarCollapse = document.getElementById('menuPrincipalNavbar');
            if (navbarCollapse && navbarCollapse.classList.contains('show') && window.bootstrap) {
                bootstrap.Collapse.getOrCreateInstance(navbarCollapse).hide();
            }

            cargarModulo(moduloSeleccionado);
        });
    });

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);
}

const scriptsCargados = new Set();

function cargarScriptUnaVez(src) {
    if (scriptsCargados.has(src)) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => {
            scriptsCargados.add(src);
            resolve();
        };
        script.onerror = () => reject(new Error(`No se pudo cargar: ${src}`));
        document.body.appendChild(script);
    });
}

const CONFIG_MODULOS = {
    'modalidades': { fn: 'cargarModalidades' },
    'secciones': { fn: 'cargarSecciones' },
    'grados': { fn: 'cargarGrados' },
    'anos-escolares': { fn: 'cargarAnosEscolares' },
    'componentes-curriculares': { fn: 'inicializarComponentesCurriculares' },
    'titulos': { fn: 'inicializarTitulos' },
    'tipos-ordenanza': { fn: 'inicializarTiposOrdenanza' },
    'ordenanzas': { fn: 'inicializarOrdenanzas' },
    'detalle-ordenanza-curricular': { fn: 'inicializarDetalleOrdenanzaCurricular' },
    'estructura-curricular': { fn: 'inicializarEstructuraCurricular' },
    'datos-centro': { fn: 'inicializarDatosCentro' },
    'inscripcion': { fn: 'inicializarInscripcion' },
    'reinscripcion': { fn: 'inicializarReinscripcion' },
    'modificar-inscripcion': { fn: 'inicializarModificarInscripcion' },
    'orden-listado': { fn: 'inicializarOrdenListado' },
    'condicion-final': { fn: 'inicializarCondicionFinal', servicios: ['services/condicion-final.service.js'] },
    'actualizar-estudiante': { fn: 'inicializarActualizarEstudiante' },
    'personal': { fn: 'inicializarPersonal' },
    'asignacion-docentes': { fn: 'inicializarAsignacionDocentes' },
    'calificaciones': { fn: 'inicializarCalificaciones' },
    'ordenanzas-evaluacion': { fn: 'inicializarOrdenanzasEvaluacion' },
    'config-evaluacion': { fn: 'inicializarConfigEvaluacion' },
    'calendario-evaluaciones': { fn: 'inicializarCalendarioEvaluaciones' },
    'calificaciones-pendientes': { fn: 'inicializarCalificacionesPendientes' },
    'traslados': { fn: 'inicializarTraslados' },
    'usuarios': { fn: 'inicializarUsuarios' },
    'roles': { fn: 'inicializarRoles' },
    'permisos': { fn: 'inicializarPermisos' },
    // Catálogos
    'cat-ubicacion': { fn: 'inicializarCatUbicacion' },
    'cat-oficialias': { fn: 'inicializarCatOficialias' },
    'cat-laboral': { fn: 'inicializarCatLaboral' },
    'cat-academico-salud': { fn: 'inicializarCatAcademicoSalud' },
    'cat-documentos': { fn: 'inicializarCatDocumentos' },
    'cat-centros-educativos': { fn: 'inicializarCentrosEducativos' },
    'cat-regionales': { fn: 'inicializarCatRegionales' },
    'cat-salud-estudiantes': { fn: 'inicializarCatSaludEstudiantes' },
    'cat-ortografia': { fn: 'inicializarCatOrtografia' },
    'cat-dispositivos': { fn: 'inicializarCatDispositivos' },
    'cat-autorizaciones': { fn: 'inicializarCatAutorizaciones' },
    'cat-territorio': { fn: 'inicializarCatTerritorio' },
    'cat-condicion-academica': {
        fn: 'initCatCondicionAcademica',
        servicios: ['services/condicion-final.service.js']
    }
};

async function cargarModulo(nombreModulo) {
    // 1. Seguridad: impedir cargar el módulo si el rol no tiene permiso
    if (!modulosPermitidosUsuario.includes(nombreModulo)) {
        Swal.fire('Acceso denegado', 'No tienes permiso para acceder a este módulo.', 'warning');
        return;
    }

    try {
        // 2. Caso especial: Reportes en modal
        if (nombreModulo.startsWith('rep-')) {
            const tipoRep = nombreModulo.replace('rep-', '');
            await cargarScriptUnaVez('modulos/reportes/reportes.js');
            if (typeof window.abrirModalReporte === 'function') {
                window.abrirModalReporte(tipoRep);
            }
            return;
        }

        // 3. Cargar vista HTML con validación de respuesta
        const esCatalogo = nombreModulo.startsWith('cat-');
        const rutaHtml = esCatalogo
            ? `modulos/catalogos/${nombreModulo}.html`
            : `modulos/${nombreModulo}/${nombreModulo}.html`;

        const respuesta = await fetch(rutaHtml);
        if (!respuesta.ok) {
            throw new Error(`No se encontró la vista (${respuesta.status})`);
        }

        const contenedor = document.getElementById('contenidoPrincipal');
        contenedor.innerHTML = await respuesta.text();
        desactivarAutocompletadoGlobal(contenedor);

        // 4. Cargar servicios previos (si el módulo los pide) y su script JS
        const config = CONFIG_MODULOS[nombreModulo];
        if (!config) return;

        if (config.servicios) {
            for (const rutaServicio of config.servicios) {
                await cargarScriptUnaVez(rutaServicio);
            }
        }

        const rutaJs = esCatalogo
            ? `modulos/catalogos/${nombreModulo}.js`
            : `modulos/${nombreModulo}/${nombreModulo}.js`;

        await cargarScriptUnaVez(rutaJs);

        // 5. Ejecutar función de inicio del módulo
        if (config.fn && typeof window[config.fn] === 'function') {
            window[config.fn]();
        }
    } catch (error) {
        console.error('Error al cargar módulo:', nombreModulo, error);
        Swal.fire('Error', `Ocurrió un problema al cargar el módulo: ${error.message}`, 'error');
    }
}


async function cerrarSesion() {

    await supabaseClient.auth.signOut();

    window.location.href = 'login.html';

}

// Navegación global con la tecla Enter hacia el siguiente campo activo
document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;

    const actual = e.target;
    if (!actual || !actual.tagName) return;
    const etiqueta = actual.tagName;

    // Permitir Enter normal en botones, enlaces, checkboxes y áreas de texto multilínea
    if (etiqueta === 'BUTTON' || etiqueta === 'A' || etiqueta === 'TEXTAREA') return;
    if (etiqueta === 'INPUT' && ['button', 'submit', 'reset', 'checkbox', 'radio'].includes(actual.type)) return;

    // No interceptar Enter en cuadros de búsqueda rápida (ej. buscar estudiante o tutor)
    if (actual.id && actual.id.toLowerCase().includes('buscar')) return;

    e.preventDefault();

    // Acotar los campos a la pestaña activa, modal abierto o contenedor principal
    const contenedor = actual.closest('.tab-pane.active')
        || actual.closest('.modal.show')
        || document.getElementById('contenidoPrincipal')
        || document;

    const campos = Array.from(
        contenedor.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea')
    ).filter(el => !el.disabled && !el.readOnly && el.offsetParent !== null);

    const indice = campos.indexOf(actual);
    if (indice > -1 && indice + 1 < campos.length) {
        const siguiente = campos[indice + 1];
        siguiente.focus();
        if (siguiente.tagName === 'INPUT' && typeof siguiente.select === 'function') {
            siguiente.select();
        }
    }
});


function desactivarAutocompletadoGlobal(contenedor = document) {
    contenedor.querySelectorAll('form').forEach(form => {
        form.setAttribute('autocomplete', 'off');
    });

    contenedor.querySelectorAll('input, select, textarea').forEach((campo, idx) => {
        if (campo.type !== 'password') {
            campo.setAttribute('autocomplete', 'one-time-code');
            if (!campo.getAttribute('name')) {
                campo.setAttribute('name', `campo_no_autofill_${Date.now()}_${idx}`);
            }
        }
        campo.setAttribute('data-lpignore', 'true');
        campo.setAttribute('data-form-type', 'other');
    });
}



