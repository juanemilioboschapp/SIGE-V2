let modulosPermitidosUsuario = [];


// Control directo y seguro para los submenús desplegables del menú superior
document.addEventListener('click', function (e) {
    const toggle = e.target.closest('.top-navbar .dropdown-toggle');

    if (toggle) {
        e.preventDefault();
        e.stopImmediatePropagation(); // Evita doble clic si Bootstrap también lo escucha

        const menu = toggle.nextElementSibling;
        if (!menu) return;

        const estabaAbierto = menu.classList.contains('show');

        // Cerrar cualquier otro submenú abierto
        document.querySelectorAll('.top-navbar .dropdown-menu.show').forEach(m => {
            m.classList.remove('show');
            m.previousElementSibling?.classList.remove('show');
            m.previousElementSibling?.setAttribute('aria-expanded', 'false');
        });

        // Abrir el actual si estaba cerrado
        if (!estabaAbierto) {
            menu.classList.add('show');
            toggle.classList.add('show');
            toggle.setAttribute('aria-expanded', 'true');
        }
        return;
    }

    // Si se hace clic fuera del menú, cerrar los desplegables
    if (!e.target.closest('.top-navbar .dropdown')) {
        document.querySelectorAll('.top-navbar .dropdown-menu.show').forEach(m => {
            m.classList.remove('show');
            m.previousElementSibling?.classList.remove('show');
            m.previousElementSibling?.setAttribute('aria-expanded', 'false');
        });
    }
}, true); // Fase de captura para interceptar antes que cualquier otro script



document.addEventListener('DOMContentLoaded', iniciarAplicacion);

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
    const primerCampo = e.target.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
    if (primerCampo) {
        primerCampo.focus();
    }
});

function configurarMenus() {
    // 1. Inicializar explícitamente todos los dropdowns del menú superior
    document.querySelectorAll('.top-navbar .dropdown-toggle').forEach(toggle => {
        if (window.bootstrap && bootstrap.Dropdown) {
            bootstrap.Dropdown.getOrCreateInstance(toggle);
        } else {
            // Respaldo manual por si bootstrap.bundle.min.js no cargó
            toggle.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                if (this.classList.contains('disabled')) return;

                const menu = this.nextElementSibling;
                const abierto = menu.classList.contains('show');
                document.querySelectorAll('.top-navbar .dropdown-menu.show').forEach(m => m.classList.remove('show'));
                if (!abierto) menu.classList.add('show');
            });
        }
    });

    // Cerrar submenús si se hace clic fuera (para el respaldo manual)
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.top-navbar .dropdown')) {
            document.querySelectorAll('.top-navbar .dropdown-menu.show').forEach(m => m.classList.remove('show'));
        }
    });

    // 2. Configurar clics en los módulos
    document.querySelectorAll('[data-modulo]').forEach(menu => {
        menu.addEventListener('click', function (e) {
            e.preventDefault();

            // Bloquear si el menú está desactivado o no tiene permiso
            const moduloSeleccionado = this.dataset.modulo;
            if (this.classList.contains('disabled') || !modulosPermitidosUsuario.includes(moduloSeleccionado)) {
                return;
            }

            // Limpiar estado activo anterior
            document.querySelectorAll('[data-modulo], .top-navbar .nav-link').forEach(item => {
                item.classList.remove('activo');
            });

            // Marcar el enlace actual como activo
            this.classList.add('activo');

            // Si está dentro de un dropdown, marcar también el menú padre
            const dropdownPadre = this.closest('.dropdown');
            if (dropdownPadre) {
                const togglePadre = dropdownPadre.querySelector('.dropdown-toggle');
                if (togglePadre) togglePadre.classList.add('activo');
            }

            // Cerrar el menú colapsable en pantallas móviles/tablets
            const navbarCollapse = document.getElementById('menuPrincipalNavbar');
            if (navbarCollapse && navbarCollapse.classList.contains('show') && window.bootstrap) {
                bootstrap.Collapse.getOrCreateInstance(navbarCollapse).hide();
            }

            cargarModulo(moduloSeleccionado);
        });
    });

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);
}

async function cargarModulo(nombreModulo) {

    // Seguridad: impedir cargar el módulo si el rol no tiene permiso
    if (!modulosPermitidosUsuario.includes(nombreModulo)) {
        Swal.fire('Acceso denegado', 'No tienes permiso para acceder a este módulo.', 'warning');
        return;
    }

    if (nombreModulo.startsWith('rep-')) {
        const tipoRep = nombreModulo.replace('rep-', '');
        if (!window.reportesModalCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/reportes/reportes.js';
            document.body.appendChild(script);
            window.reportesModalCargado = true;
            script.onload = () => abrirModalReporte(tipoRep);
        } else {
            abrirModalReporte(tipoRep);
        }
        return;
    }

    const rutaHtml = nombreModulo.startsWith('cat-')
        ? `modulos/catalogos/${nombreModulo}.html`
        : `modulos/${nombreModulo}/${nombreModulo}.html`;

    const respuesta =
        await fetch(rutaHtml);

    const html =
        await respuesta.text();

    document.getElementById(
        'contenidoPrincipal'
    ).innerHTML = html;


    if (nombreModulo === 'modalidades') {

        if (!window.modalidadesCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/modalidades/modalidades.js';

            document.body.appendChild(script);

            window.modalidadesCargado = true;

            script.onload = () => {

                cargarModalidades();

            };

        } else {

            cargarModalidades();
        }

    }

    if (nombreModulo === 'secciones') {

        if (!window.seccionesCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/secciones/secciones.js';

            document.body.appendChild(script);

            window.seccionesCargado = true;

            script.onload = () => {

                cargarSecciones();

            };

        } else {

            cargarSecciones();

        }

    }

    if (nombreModulo === 'grados') {

        if (!window.gradosCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/grados/grados.js';

            document.body.appendChild(script);

            window.gradosCargado = true;

            script.onload = () => {

                cargarGrados();

            };

        } else {

            cargarGrados();

        }

    }

    if (nombreModulo === 'anos-escolares') {

        if (!window.anosEscolaresCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/anos-escolares/anos-escolares.js';

            document.body.appendChild(script);

            window.anosEscolaresCargado = true;

            script.onload = () => {

                cargarAnosEscolares();

            };

        } else {

            cargarAnosEscolares();

        }

    }

    if (nombreModulo === 'componentes-curriculares') {

        if (!window.componentesCurricularesCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/componentes-curriculares/componentes-curriculares.js';

            document.body.appendChild(script);

            window.componentesCurricularesCargado = true;

            script.onload = () => {

                inicializarComponentesCurriculares();

            };

        } else {

            inicializarComponentesCurriculares();

        }

    }

    if (nombreModulo === 'titulos') {

        if (!window.titulosCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/titulos/titulos.js';

            document.body.appendChild(script);

            window.titulosCargado = true;

            script.onload = () => {

                inicializarTitulos();

            };

        } else {

            inicializarTitulos();

        }

    }

    if (nombreModulo === 'tipos-ordenanza') {

        if (!window.tiposOrdenanzaCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/tipos-ordenanza/tipos-ordenanza.js';

            document.body.appendChild(script);

            window.tiposOrdenanzaCargado = true;

            script.onload = () => {

                inicializarTiposOrdenanza();

            };

        } else {

            inicializarTiposOrdenanza();

        }

    }

    if (nombreModulo === 'ordenanzas') {

        if (!window.ordenanzasCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/ordenanzas/ordenanzas.js';

            document.body.appendChild(script);

            window.ordenanzasCargado = true;

            script.onload = () => {

                inicializarOrdenanzas();

            };

        } else {

            inicializarOrdenanzas();

        }

    }

    if (nombreModulo === 'detalle-ordenanza-curricular') {

        if (
            !window.detalleOrdenanzaCurricularCargado
        ) {

            const script =
                document.createElement(
                    'script'
                );

            script.src =
                'modulos/detalle-ordenanza-curricular/detalle-ordenanza-curricular.js';

            document.body.appendChild(
                script
            );

            window.detalleOrdenanzaCurricularCargado =
                true;

            script.onload = () => {

                inicializarDetalleOrdenanzaCurricular();

            };

        } else {

            inicializarDetalleOrdenanzaCurricular();

        }

    }

    if (nombreModulo === 'estructura-curricular') {

        if (
            !window.estructuraCurricularCargado
        ) {

            const script =
                document.createElement(
                    'script'
                );

            script.src =
                'modulos/estructura-curricular/estructura-curricular.js';

            document.body.appendChild(
                script
            );

            window.estructuraCurricularCargado =
                true;

            script.onload = () => {

                inicializarEstructuraCurricular();

            };

        } else {

            inicializarEstructuraCurricular();

        }

    }

    if (
    nombreModulo === 'datos-centro') {

        if (!window.datosCentroCargado) {

            const script =
                document.createElement(
                    'script'
                );

            script.src =
                'modulos/datos-centro/datos-centro.js';

            document.body.appendChild(
                script
            );

            window.datosCentroCargado =
                true;

            script.onload = () => {

                inicializarDatosCentro();

            };

        } else {

            inicializarDatosCentro();

        }

    }

    if (nombreModulo === 'inscripcion') {

        if (!window.inscripcionCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/inscripcion/inscripcion.js';

            document.body.appendChild(script);

            window.inscripcionCargado = true;

            script.onload = () => {

                inicializarInscripcion();

            };

        } else {

            inicializarInscripcion();

        }

    }


    if (nombreModulo === 'reinscripcion') {
        if (!window.reinscripcionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/reinscripcion/reinscripcion.js';
            document.body.appendChild(script);
            window.reinscripcionCargado = true;
            script.onload = () => {
                inicializarReinscripcion();
            };
        } else {
            inicializarReinscripcion();
        }
    }

    if (nombreModulo === 'modificar-inscripcion') {

        if (!window.modificarInscripcionCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/modificar-inscripcion/modificar-inscripcion.js';

            document.body.appendChild(script);

            window.modificarInscripcionCargado = true;

            script.onload = () => {

                inicializarModificarInscripcion();

            };

        } else {

            inicializarModificarInscripcion();

        }

    }

    if (nombreModulo === 'orden-listado') {

        if (!window.ordenListadoCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/orden-listado/orden-listado.js';

            document.body.appendChild(script);

            window.ordenListadoCargado = true;

            script.onload = () => {

                inicializarOrdenListado();

            };

        } else {

            inicializarOrdenListado();

        }

    }

    if (nombreModulo === 'condicion-final') {

    if (!window.condicionFinalCargado) {

        const script =
            document.createElement('script');

        script.src =
            'modulos/condicion-final/condicion-final.js';

        document.body.appendChild(script);

        window.condicionFinalCargado = true;

        script.onload = () => {

            inicializarCondicionFinal();

        };

    } else {

        inicializarCondicionFinal();

    }

    }

    if (nombreModulo === 'actualizar-estudiante') {

        if (!window.actualizarEstudianteCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/actualizar-estudiante/actualizar-estudiante.js';

            document.body.appendChild(script);

            window.actualizarEstudianteCargado = true;

            script.onload = () => {

                inicializarActualizarEstudiante();

            };

        } else {

            inicializarActualizarEstudiante();

        }

    }

    if (nombreModulo === 'cat-ubicacion') {

        if (!window.catUbicacionCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/catalogos/cat-ubicacion.js';

            script.onload = () => {
                inicializarCatUbicacion();
            };

            document.body.appendChild(script);
            window.catUbicacionCargado = true;

        } else {

            inicializarCatUbicacion();

        }

    }

    if (nombreModulo === 'cat-oficialias') {

        if (!window.catOficialiasCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/catalogos/cat-oficialias.js';

            document.body.appendChild(script);

            window.catOficialiasCargado = true;

            script.onload = () => {

                inicializarCatOficialias();

            };

        } else {

            inicializarCatOficialias();

        }

    }

    if (nombreModulo === 'cat-laboral') {

        if (!window.catLaboralCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/catalogos/cat-laboral.js';

            document.body.appendChild(script);

            window.catLaboralCargado = true;

            script.onload = () => {

                inicializarCatLaboral();

            };

        } else {

            inicializarCatLaboral();

        }

    }

    if (nombreModulo === 'cat-academico-salud') {

        if (!window.catAcademicoSaludCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/catalogos/cat-academico-salud.js';

            document.body.appendChild(script);

            window.catAcademicoSaludCargado = true;

            script.onload = () => {

                inicializarCatAcademicoSalud();

            };

        } else {

            inicializarCatAcademicoSalud();

        }

    }

    if (nombreModulo === 'personal') {

        if (!window.personalCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/personal/personal.js';

            document.body.appendChild(script);

            window.personalCargado = true;

            script.onload = () => {

                inicializarPersonal();

            };

        } else {

            inicializarPersonal();

        }

    }

    if (nombreModulo === 'cat-centros-educativos') {
        if (!window.centrosEducativosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-centros-educativos.js';
            document.body.appendChild(script);
            window.centrosEducativosCargado = true;
            script.onload = () => {
                inicializarCentrosEducativos();
            };
        } else {
            inicializarCentrosEducativos();
        }
    }

    if (nombreModulo === 'cat-regionales') {
        if (!window.catRegionalesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-regionales.js';
            document.body.appendChild(script);
            window.catRegionalesCargado = true;
            script.onload = () => {
                inicializarCatRegionales();
            };
        } else {
            inicializarCatRegionales();
        }
    }

    if (nombreModulo === 'asignacion-docentes') {

        if (!window.asignacionDocentesCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/asignacion-docentes/asignacion-docentes.js';

            document.body.appendChild(script);

            window.asignacionDocentesCargado = true;

            script.onload = () => {

                inicializarAsignacionDocentes();

            };

        } else {

            inicializarAsignacionDocentes();

        }

    }

    if (nombreModulo === 'calificaciones') {
    if (!window.calificacionesCargado) {
        const script = document.createElement('script');
        script.src = 'modulos/calificaciones/calificaciones.js';
        document.body.appendChild(script);
        window.calificacionesCargado = true;
        script.onload = () => {
            inicializarCalificaciones();
        };
    } else {
        inicializarCalificaciones();
    }
    }

    if (nombreModulo === 'ordenanzas-evaluacion') {
        if (!window.ordenanzasEvaluacionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/ordenanzas-evaluacion/ordenanzas-evaluacion.js';
            document.body.appendChild(script);
            window.ordenanzasEvaluacionCargado = true;
            script.onload = () => {
                inicializarOrdenanzasEvaluacion();
            };
        } else {
            inicializarOrdenanzasEvaluacion();
        }
    }

    if (nombreModulo === 'config-evaluacion') {
        if (!window.configEvaluacionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/config-evaluacion/config-evaluacion.js';
            document.body.appendChild(script);
            window.configEvaluacionCargado = true;
            script.onload = () => {
                inicializarConfigEvaluacion();
            };
        } else {
            inicializarConfigEvaluacion();
        }
    }

    if (nombreModulo === 'calendario-evaluaciones') {
        if (!window.calendarioEvaluacionesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/calendario-evaluaciones/calendario-evaluaciones.js';
            document.body.appendChild(script);
            window.calendarioEvaluacionesCargado = true;
            script.onload = () => {
                inicializarCalendarioEvaluaciones();
            };
        } else {
            inicializarCalendarioEvaluaciones();
    }
}

if (nombreModulo === 'calificaciones-pendientes') {
    if (!window.calificacionesPendientesCargado) {
        const script = document.createElement('script');
        script.src = 'modulos/calificaciones-pendientes/calificaciones-pendientes.js';
        document.body.appendChild(script);
        window.calificacionesPendientesCargado = true;
        script.onload = () => {
            inicializarCalificacionesPendientes();
        };
    } else {
        inicializarCalificacionesPendientes();
    }
}

if (nombreModulo === 'traslados') {
    if (!window.trasladosCargado) {
        const script = document.createElement('script');
        script.src = 'modulos/traslados/traslados.js';
        document.body.appendChild(script);
        window.trasladosCargado = true;
        script.onload = () => {
            inicializarTraslados();
        };
    } else {
        inicializarTraslados();
    }
}

if (nombreModulo.startsWith('rep-')) {
    const tipoRep = nombreModulo.replace('rep-', '');
    if (!window.reportesModalCargado) {
        const script = document.createElement('script');
        script.src = 'modulos/reportes/reportes.js';
        document.body.appendChild(script);
        window.reportesModalCargado = true;
        script.onload = () => abrirModalReporte(tipoRep);
    } else {
        abrirModalReporte(tipoRep);
    }
    return; // Importante: no reemplaza la pantalla principal activa
}

if (nombreModulo === 'usuarios') {
    if (!window.usuariosCargado) {
        const script = document.createElement('script');
        script.src = 'modulos/usuarios/usuarios.js';
        document.body.appendChild(script);
        window.usuariosCargado = true;
        script.onload = () => {
            inicializarUsuarios();
        };
    } else {
        inicializarUsuarios();
    }
}

if (nombreModulo === 'roles') {
    if (!window.rolesCargado) {
        const script = document.createElement('script');
        script.src = 'modulos/roles/roles.js';
        document.body.appendChild(script);
        window.rolesCargado = true;
        script.onload = () => {
            inicializarRoles();
        };
    } else {
        inicializarRoles();
    }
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
    const etiqueta = actual.tagName;

    // Permitir Enter normal en botones, enlaces y áreas de texto multilínea
    if (etiqueta === 'BUTTON' || etiqueta === 'A' || etiqueta === 'TEXTAREA') return;
    if (etiqueta === 'INPUT' && ['button', 'submit', 'reset'].includes(actual.type)) return;

    e.preventDefault();

    // Buscar todos los campos visibles y habilitados en el contenedor actual (modal o documento)
    const contenedor = actual.closest('.modal.show') || document;
    const campos = Array.from(
        contenedor.querySelectorAll('input:not([type="hidden"]), select, textarea')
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
