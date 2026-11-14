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