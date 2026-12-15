document.getElementById('frmLogin').addEventListener('submit', iniciarSesion);

async function iniciarSesion(e) {
    e.preventDefault();

    const correo = document.getElementById('correo').value.trim().toLowerCase();
    const clave = document.getElementById('clave').value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: correo,
        password: clave
    });

    if (error) {
        mensajeError(error.message);
        return;
    }

    // Verificar si el usuario existe y está activo en usuarios_tabla
    const { data: perfil, error: errPerfil } = await supabaseClient
        .from('usuarios_tabla')
        .select('id_usuario, activo, roles_tabla(activo)')
        .eq('email', correo)
        .maybeSingle();

    if (errPerfil || !perfil || perfil.activo === false || perfil.roles_tabla?.activo === false) {
        await supabaseClient.auth.signOut();
        Swal.fire({
            iconHtml: `<svg xmlns="http://w3.org" width="54" height="54" fill="#f59e0b" viewBox="0 0 16 16">
                <path d="M11 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4m0 5.996V14H3s-1 0-1-1 1-4 6-4q.845.002 1.544.107a4.5 4.5 0 0 0-.803.918A11 11 0 0 0 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664zM9 13a1 1 0 0 1 1-1v-1a2 2 0 1 1 4 0v1a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zm3-3a1 1 0 0 0-1 1v1h2v-1a1 1 0 0 0-1-1"/>
            </svg>`,
            customClass: {
                icon: 'border-0'
            },
            title: 'Acceso Restringido',
            text: 'Tu cuenta se encuentra inactiva temporalmente. Comunícate con la administración del centro para habilitarla.',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#0b57d0'
        });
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
