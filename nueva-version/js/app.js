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

}

async function cerrarSesion() {

    await supabaseClient.auth.signOut();

    window.location.href = 'login.html';

}