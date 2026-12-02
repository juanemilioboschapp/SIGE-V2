document.getElementById('frmLogin').addEventListener('submit', iniciarSesion);

async function iniciarSesion(e) {

    e.preventDefault();

    const correo = document.getElementById('correo').value.trim();
    const clave = document.getElementById('clave').value;
    const { data, error } = await supabaseClient.auth.signInWithPassword({email: correo, password: clave});

    if (error) {
        mensajeError(error.message);
        return;

    }

    mensajeExito('Inicio de sesión correcto.');
    window.location.href = 'index.html';
}

document.getElementById('lnkOlvideClave')?.addEventListener('click', async (e) => {
    e.preventDefault();

    const correoActual = document.getElementById('correo').value.trim();

    const { value: emailRecuperacion } = await Swal.fire({
        title: 'Recuperar contraseña',
        input: 'email',
        inputLabel: 'Ingresa tu correo registrado en el sistema',
        inputValue: correoActual,
        inputPlaceholder: 'correo@ejemplo.com',
        showCancelButton: true,
        confirmButtonText: 'Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#0b57d0',
        validationMessage: 'Por favor ingresa un correo electrónico válido'
    });

    if (!emailRecuperacion) return;

    const { error } = await supabaseClient.auth.resetPasswordForEmail(emailRecuperacion, {
        redirectTo: window.location.href
    });

    if (error) {
        mensajeError('No se pudo enviar el correo: ' + error.message);
        return;
    }

    mensajeExito('Se ha enviado un enlace de recuperación a tu correo electrónico.');
});

supabaseClient.auth.onAuthStateChange(async (event) => {
    if (event === 'PASSWORD_RECOVERY') {
        const { value: nuevaClave } = await Swal.fire({
            title: 'Nueva contraseña',
            input: 'password',
            inputLabel: 'Escribe tu nueva contraseña (mínimo 6 caracteres)',
            inputAttributes: { minlength: 6 },
            confirmButtonText: 'Guardar contraseña',
            confirmButtonColor: '#0b57d0',
            allowOutsideClick: false
        });

        if (nuevaClave && nuevaClave.length >= 6) {
            const { error } = await supabaseClient.auth.updateUser({ password: nuevaClave });
            if (error) {
                mensajeError('Error al actualizar: ' + error.message);
            } else {
                mensajeExito('Contraseña actualizada. Ya puedes iniciar sesión.');
            }
        }
    }
});
