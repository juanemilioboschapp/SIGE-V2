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
