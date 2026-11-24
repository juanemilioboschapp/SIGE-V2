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

// Traduce códigos de error técnicos de Supabase/PostgreSQL a mensajes amigables
function obtenerMensajeErrorSupabase(error, mensajeDuplicado = 'Este registro ya existe en el sistema.') {
    if (!error) return 'Ocurrió un error inesperado.';
    
    // 23505 = Unique violation (Registro duplicado)
    if (error.code === '23505') {
        return mensajeDuplicado;
    }
    
    // 23503 = Foreign key violation (Registro en uso)
    if (error.code === '23503') {
        return 'No se puede completar la acción porque este registro está vinculado a otros datos.';
    }

    return error.message;
}

// Formatea solo dígitos a 000-0000000-0
function formatearCedulaVisual(valor) {
    const v = String(valor || '').replace(/\D/g, '').slice(0, 11);
    if (v.length > 10) return `${v.slice(0, 3)}-${v.slice(3, 10)}-${v.slice(10)}`;
    if (v.length > 3) return `${v.slice(0, 3)}-${v.slice(3)}`;
    return v;
}

// Formatea solo dígitos a (000) 000-0000
function formatearTelefonoVisual(valor) {
    const v = String(valor || '').replace(/\D/g, '').slice(0, 10);
    if (v.length > 6) return `(${v.slice(0, 3)}) ${v.slice(3, 6)}-${v.slice(6)}`;
    if (v.length > 3) return `(${v.slice(0, 3)}) ${v.slice(3)}`;
    if (v.length > 0) return `(${v}`;
    return '';
}

// Quita guiones, paréntesis y espacios para guardar limpio en Supabase
function limpiarSoloDigitos(valor) {
    return String(valor || '').replace(/\D/g, '');
}

// Activa las máscaras visuales en tiempo real en los inputs
function activarMascaraCedula(selector = '.mascara-cedula') {
    document.querySelectorAll(selector).forEach(input => {
        input.addEventListener('input', e => {
            e.target.value = formatearCedulaVisual(e.target.value);
        });
    });
}

function activarMascaraTelefono(selector = '.mascara-telefono') {
    document.querySelectorAll(selector).forEach(input => {
        input.addEventListener('input', e => {
            e.target.value = formatearTelefonoVisual(e.target.value);
        });
    });
}
