document.addEventListener('DOMContentLoaded', iniciarAplicacion);

async function iniciarAplicacion() {

    const { data } =
        await supabaseClient.auth.getSession();

    const sesion =
        data.session;

    if (!sesion) {

        window.location.href =
            'login.html';

        return;

    }

    document.getElementById(
        'usuario'
    ).textContent =
        sesion.user.email;

    configurarMenus();

    await cargarCentroSidebar();

    cargarModulo(
        'dashboard'
    );

}

function configurarMenus() {

    document
        .querySelectorAll('[data-modulo]')
        .forEach(menu => {

            menu.addEventListener(
                'click',
                function(e) {

                    e.preventDefault();

                    document
                        .querySelectorAll('[data-modulo]')
                        .forEach(item =>
                            item.classList.remove('activo')
                        );

                    this.classList.add('activo');

                    cargarModulo(
                        this.dataset.modulo
                    );

                }
            );

        });

    document
        .getElementById('btnCerrarSesion')
        .addEventListener(
            'click',
            cerrarSesion
        );

}

async function cargarModulo(nombreModulo) {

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













}

async function cerrarSesion() {

    await supabaseClient.auth.signOut();

    window.location.href = 'login.html';

}