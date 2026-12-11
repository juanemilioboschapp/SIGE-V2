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


async function cargarModulo(nombreModulo) {

    document.addEventListener('shown.bs.modal', (e) => {
    desactivarAutocompletadoGlobal(e.target);
    const primerCampo = e.target.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
    if (primerCampo) {
        primerCampo.focus();
    }
    });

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
            script.onload = () => {
                if (typeof abrirModalReporte === 'function') abrirModalReporte(tipoRep);
            };
            document.body.appendChild(script);
            window.reportesModalCargado = true;
        } else if (typeof abrirModalReporte === 'function') {
            abrirModalReporte(tipoRep);
        }
        return;
    }

    const rutaHtml = nombreModulo.startsWith('cat-')
        ? `modulos/catalogos/${nombreModulo}.html`
        : `modulos/${nombreModulo}/${nombreModulo}.html`;

    const respuesta = await fetch(rutaHtml);
    const html = await respuesta.text();

    document.getElementById('contenidoPrincipal').innerHTML = html;

    document.getElementById('contenidoPrincipal').innerHTML = html;
    desactivarAutocompletadoGlobal(document.getElementById('contenidoPrincipal'));


    if (nombreModulo === 'modalidades') {
        if (!window.modalidadesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/modalidades/modalidades.js';
            script.onload = () => {
                if (typeof cargarModalidades === 'function') cargarModalidades();
            };
            document.body.appendChild(script);
            window.modalidadesCargado = true;
        } else if (typeof cargarModalidades === 'function') {
            cargarModalidades();
        }
    }

    if (nombreModulo === 'secciones') {
        if (!window.seccionesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/secciones/secciones.js';
            script.onload = () => {
                if (typeof cargarSecciones === 'function') cargarSecciones();
            };
            document.body.appendChild(script);
            window.seccionesCargado = true;
        } else if (typeof cargarSecciones === 'function') {
            cargarSecciones();
        }
    }

    if (nombreModulo === 'grados') {
        if (!window.gradosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/grados/grados.js';
            script.onload = () => {
                if (typeof cargarGrados === 'function') cargarGrados();
            };
            document.body.appendChild(script);
            window.gradosCargado = true;
        } else if (typeof cargarGrados === 'function') {
            cargarGrados();
        }
    }

        if (nombreModulo === 'anos-escolares') {
        if (!window.anosEscolaresCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/anos-escolares/anos-escolares.js';
            script.onload = () => {
                if (typeof cargarAnosEscolares === 'function') cargarAnosEscolares();
            };
            document.body.appendChild(script);
            window.anosEscolaresCargado = true;
        } else if (typeof cargarAnosEscolares === 'function') {
            cargarAnosEscolares();
        }
    }

    if (nombreModulo === 'componentes-curriculares') {
        if (!window.componentesCurricularesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/componentes-curriculares/componentes-curriculares.js';
            script.onload = () => {
                if (typeof inicializarComponentesCurriculares === 'function') inicializarComponentesCurriculares();
            };
            document.body.appendChild(script);
            window.componentesCurricularesCargado = true;
        } else if (typeof inicializarComponentesCurriculares === 'function') {
            inicializarComponentesCurriculares();
        }
    }

    if (nombreModulo === 'titulos') {
        if (!window.titulosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/titulos/titulos.js';
            script.onload = () => {
                if (typeof inicializarTitulos === 'function') inicializarTitulos();
            };
            document.body.appendChild(script);
            window.titulosCargado = true;
        } else if (typeof inicializarTitulos === 'function') {
            inicializarTitulos();
        }
    }

    if (nombreModulo === 'tipos-ordenanza') {
        if (!window.tiposOrdenanzaCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/tipos-ordenanza/tipos-ordenanza.js';
            script.onload = () => {
                if (typeof inicializarTiposOrdenanza === 'function') inicializarTiposOrdenanza();
            };
            document.body.appendChild(script);
            window.tiposOrdenanzaCargado = true;
        } else if (typeof inicializarTiposOrdenanza === 'function') {
            inicializarTiposOrdenanza();
        }
    }

        if (nombreModulo === 'ordenanzas') {
        if (!window.ordenanzasCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/ordenanzas/ordenanzas.js';
            script.onload = () => {
                if (typeof inicializarOrdenanzas === 'function') inicializarOrdenanzas();
            };
            document.body.appendChild(script);
            window.ordenanzasCargado = true;
        } else if (typeof inicializarOrdenanzas === 'function') {
            inicializarOrdenanzas();
        }
    }

    if (nombreModulo === 'detalle-ordenanza-curricular') {
        if (!window.detalleOrdenanzaCurricularCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/detalle-ordenanza-curricular/detalle-ordenanza-curricular.js';
            script.onload = () => {
                if (typeof inicializarDetalleOrdenanzaCurricular === 'function') inicializarDetalleOrdenanzaCurricular();
            };
            document.body.appendChild(script);
            window.detalleOrdenanzaCurricularCargado = true;
        } else if (typeof inicializarDetalleOrdenanzaCurricular === 'function') {
            inicializarDetalleOrdenanzaCurricular();
        }
    }

    if (nombreModulo === 'estructura-curricular') {
        if (!window.estructuraCurricularCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/estructura-curricular/estructura-curricular.js';
            script.onload = () => {
                if (typeof inicializarEstructuraCurricular === 'function') inicializarEstructuraCurricular();
            };
            document.body.appendChild(script);
            window.estructuraCurricularCargado = true;
        } else if (typeof inicializarEstructuraCurricular === 'function') {
            inicializarEstructuraCurricular();
        }
    }

    if (nombreModulo === 'datos-centro') {
        if (!window.datosCentroCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/datos-centro/datos-centro.js';
            script.onload = () => {
                if (typeof inicializarDatosCentro === 'function') inicializarDatosCentro();
            };
            document.body.appendChild(script);
            window.datosCentroCargado = true;
        } else if (typeof inicializarDatosCentro === 'function') {
            inicializarDatosCentro();
        }
    }

        if (nombreModulo === 'inscripcion') {
        if (!window.inscripcionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/inscripcion/inscripcion.js';
            script.onload = () => {
                if (typeof inicializarInscripcion === 'function') inicializarInscripcion();
            };
            document.body.appendChild(script);
            window.inscripcionCargado = true;
        } else if (typeof inicializarInscripcion === 'function') {
            inicializarInscripcion();
        }
    }

    if (nombreModulo === 'reinscripcion') {
        if (!window.reinscripcionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/reinscripcion/reinscripcion.js';
            script.onload = () => {
                if (typeof inicializarReinscripcion === 'function') inicializarReinscripcion();
            };
            document.body.appendChild(script);
            window.reinscripcionCargado = true;
        } else if (typeof inicializarReinscripcion === 'function') {
            inicializarReinscripcion();
        }
    }

    if (nombreModulo === 'modificar-inscripcion') {
        if (!window.modificarInscripcionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/modificar-inscripcion/modificar-inscripcion.js';
            script.onload = () => {
                if (typeof inicializarModificarInscripcion === 'function') inicializarModificarInscripcion();
            };
            document.body.appendChild(script);
            window.modificarInscripcionCargado = true;
        } else if (typeof inicializarModificarInscripcion === 'function') {
            inicializarModificarInscripcion();
        }
    }

    if (nombreModulo === 'orden-listado') {
        if (!window.ordenListadoCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/orden-listado/orden-listado.js';
            script.onload = () => {
                if (typeof inicializarOrdenListado === 'function') inicializarOrdenListado();
            };
            document.body.appendChild(script);
            window.ordenListadoCargado = true;
        } else if (typeof inicializarOrdenListado === 'function') {
            inicializarOrdenListado();
        }
    }

    if (nombreModulo === 'condicion-final') {
        if (!window.condicionFinalCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/condicion-final/condicion-final.js';
            script.onload = () => {
                if (typeof inicializarCondicionFinal === 'function') inicializarCondicionFinal();
            };
            document.body.appendChild(script);
            window.condicionFinalCargado = true;
        } else if (typeof inicializarCondicionFinal === 'function') {
            inicializarCondicionFinal();
        }
    }

    if (nombreModulo === 'actualizar-estudiante') {
        if (!window.actualizarEstudianteCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/actualizar-estudiante/actualizar-estudiante.js';
            script.onload = () => {
                if (typeof inicializarActualizarEstudiante === 'function') inicializarActualizarEstudiante();
            };
            document.body.appendChild(script);
            window.actualizarEstudianteCargado = true;
        } else if (typeof inicializarActualizarEstudiante === 'function') {
            inicializarActualizarEstudiante();
        }
    }

        if (nombreModulo === 'cat-ubicacion') {
        if (!window.catUbicacionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-ubicacion.js';
            script.onload = () => {
                if (typeof inicializarCatUbicacion === 'function') inicializarCatUbicacion();
            };
            document.body.appendChild(script);
            window.catUbicacionCargado = true;
        } else if (typeof inicializarCatUbicacion === 'function') {
            inicializarCatUbicacion();
        }
    }

    if (nombreModulo === 'cat-oficialias') {
        if (!window.catOficialiasCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-oficialias.js';
            script.onload = () => {
                if (typeof inicializarCatOficialias === 'function') inicializarCatOficialias();
            };
            document.body.appendChild(script);
            window.catOficialiasCargado = true;
        } else if (typeof inicializarCatOficialias === 'function') {
            inicializarCatOficialias();
        }
    }

    if (nombreModulo === 'cat-laboral') {
        if (!window.catLaboralCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-laboral.js';
            script.onload = () => {
                if (typeof inicializarCatLaboral === 'function') inicializarCatLaboral();
            };
            document.body.appendChild(script);
            window.catLaboralCargado = true;
        } else if (typeof inicializarCatLaboral === 'function') {
            inicializarCatLaboral();
        }
    }

    if (nombreModulo === 'cat-academico-salud') {
        if (!window.catAcademicoSaludCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-academico-salud.js';
            script.onload = () => {
                if (typeof inicializarCatAcademicoSalud === 'function') inicializarCatAcademicoSalud();
            };
            document.body.appendChild(script);
            window.catAcademicoSaludCargado = true;
        } else if (typeof inicializarCatAcademicoSalud === 'function') {
            inicializarCatAcademicoSalud();
        }
    }

     if (nombreModulo === 'cat-documentos') {
        if (!window.catDocumentosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-documentos.js';
            script.onload = () => {
                if (typeof inicializarCatDocumentos === 'function') inicializarCatDocumentos();
            };
            document.body.appendChild(script);
            window.catDocumentosCargado = true;
        } else if (typeof inicializarCatDocumentos === 'function') {
            inicializarCatDocumentos();
        }
    }

    if (nombreModulo === 'personal') {
        if (!window.personalCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/personal/personal.js';
            script.onload = () => {
                if (typeof inicializarPersonal === 'function') inicializarPersonal();
            };
            document.body.appendChild(script);
            window.personalCargado = true;
        } else if (typeof inicializarPersonal === 'function') {
            inicializarPersonal();
        }
    }

        if (nombreModulo === 'cat-centros-educativos') {
        if (!window.centrosEducativosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-centros-educativos.js';
            script.onload = () => {
                if (typeof inicializarCentrosEducativos === 'function') inicializarCentrosEducativos();
            };
            document.body.appendChild(script);
            window.centrosEducativosCargado = true;
        } else if (typeof inicializarCentrosEducativos === 'function') {
            inicializarCentrosEducativos();
        }
    }

    if (nombreModulo === 'cat-regionales') {
        if (!window.catRegionalesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-regionales.js';
            script.onload = () => {
                if (typeof inicializarCatRegionales === 'function') inicializarCatRegionales();
            };
            document.body.appendChild(script);
            window.catRegionalesCargado = true;
        } else if (typeof inicializarCatRegionales === 'function') {
            inicializarCatRegionales();
        }
    }

    if (nombreModulo === 'asignacion-docentes') {
        if (!window.asignacionDocentesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/asignacion-docentes/asignacion-docentes.js';
            script.onload = () => {
                if (typeof inicializarAsignacionDocentes === 'function') inicializarAsignacionDocentes();
            };
            document.body.appendChild(script);
            window.asignacionDocentesCargado = true;
        } else if (typeof inicializarAsignacionDocentes === 'function') {
            inicializarAsignacionDocentes();
        }
    }

    if (nombreModulo === 'calificaciones') {
        if (!window.calificacionesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/calificaciones/calificaciones.js';
            script.onload = () => {
                if (typeof inicializarCalificaciones === 'function') inicializarCalificaciones();
            };
            document.body.appendChild(script);
            window.calificacionesCargado = true;
        } else if (typeof inicializarCalificaciones === 'function') {
            inicializarCalificaciones();
        }
    }

    if (nombreModulo === 'ordenanzas-evaluacion') {
        if (!window.ordenanzasEvaluacionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/ordenanzas-evaluacion/ordenanzas-evaluacion.js';
            script.onload = () => {
                if (typeof inicializarOrdenanzasEvaluacion === 'function') inicializarOrdenanzasEvaluacion();
            };
            document.body.appendChild(script);
            window.ordenanzasEvaluacionCargado = true;
        } else if (typeof inicializarOrdenanzasEvaluacion === 'function') {
            inicializarOrdenanzasEvaluacion();
        }
    }

    if (nombreModulo === 'config-evaluacion') {
        if (!window.configEvaluacionCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/config-evaluacion/config-evaluacion.js';
            script.onload = () => {
                if (typeof inicializarConfigEvaluacion === 'function') inicializarConfigEvaluacion();
            };
            document.body.appendChild(script);
            window.configEvaluacionCargado = true;
        } else if (typeof inicializarConfigEvaluacion === 'function') {
            inicializarConfigEvaluacion();
        }
    }

    if (nombreModulo === 'calendario-evaluaciones') {
        if (!window.calendarioEvaluacionesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/calendario-evaluaciones/calendario-evaluaciones.js';
            script.onload = () => {
                if (typeof inicializarCalendarioEvaluaciones === 'function') inicializarCalendarioEvaluaciones();
            };
            document.body.appendChild(script);
            window.calendarioEvaluacionesCargado = true;
        } else if (typeof inicializarCalendarioEvaluaciones === 'function') {
            inicializarCalendarioEvaluaciones();
        }
    }

    if (nombreModulo === 'calificaciones-pendientes') {
        if (!window.calificacionesPendientesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/calificaciones-pendientes/calificaciones-pendientes.js';
            script.onload = () => {
                if (typeof inicializarCalificacionesPendientes === 'function') inicializarCalificacionesPendientes();
            };
            document.body.appendChild(script);
            window.calificacionesPendientesCargado = true;
        } else if (typeof inicializarCalificacionesPendientes === 'function') {
            inicializarCalificacionesPendientes();
        }
    }

    if (nombreModulo === 'traslados') {
        if (!window.trasladosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/traslados/traslados.js';
            script.onload = () => {
                if (typeof inicializarTraslados === 'function') inicializarTraslados();
            };
            document.body.appendChild(script);
            window.trasladosCargado = true;
        } else if (typeof inicializarTraslados === 'function') {
            inicializarTraslados();
        }
    }

    if (nombreModulo === 'usuarios') {
        if (!window.usuariosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/usuarios/usuarios.js';
            script.onload = () => {
                if (typeof inicializarUsuarios === 'function') inicializarUsuarios();
            };
            document.body.appendChild(script);
            window.usuariosCargado = true;
        } else if (typeof inicializarUsuarios === 'function') {
            inicializarUsuarios();
        }
    }

    if (nombreModulo === 'roles') {
        if (!window.rolesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/roles/roles.js';
            script.onload = () => {
                if (typeof inicializarRoles === 'function') inicializarRoles();
            };
            document.body.appendChild(script);
            window.rolesCargado = true;
        } else if (typeof inicializarRoles === 'function') {
            inicializarRoles();
        }
    }

    if (nombreModulo === 'permisos') {
        if (!window.permisosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/permisos/permisos.js';
            script.onload = () => {
                if (typeof inicializarPermisos === 'function') inicializarPermisos();
            };
            document.body.appendChild(script);
            window.permisosCargado = true;
        } else if (typeof inicializarPermisos === 'function') {
            inicializarPermisos();
        }
    }

    if (nombreModulo === 'cat-salud-estudiantes') {
        if (!window.catSaludEstudiantesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-salud-estudiantes.js';
            script.onload = () => {
                if (typeof inicializarCatSaludEstudiantes === 'function') inicializarCatSaludEstudiantes();
            };
            document.body.appendChild(script);
            window.catSaludEstudiantesCargado = true;
        } else if (typeof inicializarCatSaludEstudiantes === 'function') {
            inicializarCatSaludEstudiantes();
        }
    }

    if (nombreModulo === 'cat-ortografia') {
        if (!window.catOrtografiaCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-ortografia.js';
            script.onload = () => {
                if (typeof inicializarCatOrtografia === 'function') inicializarCatOrtografia();
            };
            document.body.appendChild(script);
            window.catOrtografiaCargado = true;
        } else if (typeof inicializarCatOrtografia === 'function') {
            inicializarCatOrtografia();
        }
    }

    if (nombreModulo === 'cat-dispositivos') {
        if (!window.catDispositivosCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-dispositivos.js';
            script.onload = () => {
                if (typeof inicializarCatDispositivos === 'function') inicializarCatDispositivos();
            };
            document.body.appendChild(script);
            window.catDispositivosCargado = true;
        } else if (typeof inicializarCatDispositivos === 'function') {
            inicializarCatDispositivos();
        }
    }

    if (nombreModulo === 'cat-autorizaciones') {
        if (!window.catAutorizacionesCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-autorizaciones.js';
            script.onload = () => {
                if (typeof inicializarCatAutorizaciones === 'function') inicializarCatAutorizaciones();
            };
            document.body.appendChild(script);
            window.catAutorizacionesCargado = true;
        } else if (typeof inicializarCatAutorizaciones === 'function') {
            inicializarCatAutorizaciones();
        }
    }

    if (nombreModulo === 'cat-territorio') {
        if (!window.catTerritorioCargado) {
            const script = document.createElement('script');
            script.src = 'modulos/catalogos/cat-territorio.js';
            script.onload = () => {
                if (typeof inicializarCatTerritorio === 'function') inicializarCatTerritorio();
            };
            document.body.appendChild(script);
            window.catTerritorioCargado = true;
        } else if (typeof inicializarCatTerritorio === 'function') {
            inicializarCatTerritorio();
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



