let modalDatosCentro = null;

async function inicializarDatosCentro() {

    modalDatosCentro =
        new bootstrap.Modal(
            document.getElementById(
                'modalDatosCentro'
            ),
            {
                backdrop: 'static',
                keyboard: false
            }
        );

    configurarEventosDatosCentro();

}

function configurarEventosDatosCentro() {

    document
        .getElementById(
            'btnNuevoCentro'
        )
        .addEventListener(
            'click',
            nuevoCentro
        );

}

function nuevoCentro() {

    document.getElementById(
        'tituloModalCentro'
    ).textContent =
        'Nuevo Centro';

    modalDatosCentro.show();

}