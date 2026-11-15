document.addEventListener(
    'DOMContentLoaded',
    iniciarAplicacion
);

async function iniciarAplicacion() {

    const { data } =
        await supabaseClient.auth.getSession();

    const sesion = data.session;

    if (!sesion) {

        window.location.href = 'login.html';
        return;
    }

    document.getElementById('usuario').textContent =
        sesion.user.email;

    configurarMenus();

    cargarModulo('dashboard');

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

    const respuesta =
        await fetch(
            `modulos/${nombreModulo}/${nombreModulo}.html`
        );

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

    if (nombreModulo === 'asignaturas') {

        if (!window.asignaturasCargado) {

            const script =
                document.createElement('script');

            script.src =
                'modulos/asignaturas/asignaturas.js';

            document.body.appendChild(script);

            window.asignaturasCargado = true;

            script.onload = () => {

                inicializarAsignaturas();

            };

        } else {

            inicializarAsignaturas();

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

}

async function cerrarSesion() {

    await supabaseClient.auth.signOut();

    window.location.href = 'login.html';

}