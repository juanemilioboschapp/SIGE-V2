document
    .getElementById('frmLogin')
    .addEventListener('submit', iniciarSesion);

async function iniciarSesion(e) {

    e.preventDefault();

    const correo =
        document.getElementById('correo').value.trim();

    const clave =
        document.getElementById('clave').value;

    const { data, error } =
        await supabaseClient.auth.signInWithPassword({

            email: correo,
            password: clave

        });

    if (error) {

        alert(error.message);
        return;
    }

    alert('Inicio de sesión correcto');

    window.location.href = 'index.html';
}