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
        text: texto
    });

}

function mensajeAdvertencia(texto) {

    Swal.fire({
        icon: 'warning',
        title: 'Advertencia',
        text: texto
    });

}

async function confirmarAccion(
    titulo,
    texto
) {

    const resultado =
        await Swal.fire({

            title: titulo,

            text: texto,

            icon: 'question',

            showCancelButton: true,

            confirmButtonText: 'Sí',

            cancelButtonText: 'No',

            reverseButtons: true

        });

    return resultado.isConfirmed;

}