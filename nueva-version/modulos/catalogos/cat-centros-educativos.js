let centrosOriginales = [];
let listaDistritosActivos = [];

window.inicializarCentrosEducativos = async function () {
    const btnNuevo = document.getElementById('btnNuevoCentro');
    if (btnNuevo) {
        btnNuevo.onclick = () => {
            document.getElementById('form-centro-educativo')?.reset();
            document.getElementById('centro-id').value = '';
            document.getElementById('centro-distrito').innerHTML = '<option value="">Seleccione primero una Regional...</option>';
            document.getElementById('centro-activo').checked = true;
            document.getElementById('tituloModalCentro').textContent = 'Nuevo Centro Educativo';
            bootstrap.Modal.getOrCreateInstance(document.getElementById('modalCentro')).show();
        };
    }

    document.getElementById('centro-regional')?.addEventListener('change', (e) => {
        filtrarSelectDistritos(e.target.value);
    });

    document.getElementById('centro-telefono')?.addEventListener('input', (e) => {
        e.target.value = formatearTelefonoVisual(e.target.value);
    });

    document.getElementById('form-centro-educativo')?.addEventListener('submit', guardarCentroEducativo);

        let timerBusquedaCentro = null;
    document.getElementById('txtBuscarCentro')?.addEventListener('input', (e) => {
        clearTimeout(timerBusquedaCentro);
        const q = e.target.value;
        timerBusquedaCentro = setTimeout(async () => {
            try {
                centrosOriginales = await centrosService.buscar(q);
                renderizarCentros(centrosOriginales);
            } catch (error) {
                mensajeError(obtenerMensajeErrorSupabase(error));
            }
        }, 300);
    });


    await cargarCatalogosSelectCentro();
    await cargarCentrosEducativos();
};

async function cargarCatalogosSelectCentro() {
    const [regionales, distritos] = await Promise.all([
        regionalesService.obtenerRegionales(),
        regionalesService.obtenerDistritos()
    ]);

    listaDistritosActivos = distritos.filter(d => d.activo);
    const selReg = document.getElementById('centro-regional');
    if (selReg) {
        selReg.innerHTML = '<option value="">Seleccione Regional...</option>' +
            regionales.filter(r => r.activo).map(r =>
                `<option value="${r.id_regional}">${r.codigo_regional} - ${r.nombre_regional}</option>`
            ).join('');
    }
}

function filtrarSelectDistritos(idRegional, idDistritoSeleccionado = '') {
    const selDist = document.getElementById('centro-distrito');
    if (!selDist) return;

    if (!idRegional) {
        selDist.innerHTML = '<option value="">Seleccione primero una Regional...</option>';
        return;
    }

    const filtrados = listaDistritosActivos
        .filter(d => String(d.id_regional) === String(idRegional))
        .sort((a, b) => a.codigo_distrito.localeCompare(b.codigo_distrito, 'es', { numeric: true }));

    selDist.innerHTML = '<option value="">Seleccione Distrito...</option>' +
        filtrados.map(d =>
            `<option value="${d.id_distrito}">${d.codigo_distrito} - ${d.nombre_distrito}</option>`
        ).join('');

    if (idDistritoSeleccionado) selDist.value = idDistritoSeleccionado;
}

function formatearTelefonoVisual(valor) {
    const nums = (valor || '').replace(/\D/g, '').slice(0, 10);
    if (!nums.length) return '';
    if (nums.length <= 3) return `(${nums}`;
    if (nums.length <= 6) return `(${nums.slice(0, 3)}) ${nums.slice(3)}`;
    return `(${nums.slice(0, 3)}) ${nums.slice(3, 6)}-${nums.slice(6)}`;
}

async function cargarCentrosEducativos() {
    centrosOriginales = await centrosService.obtenerTodos();
    renderizarCentros(centrosOriginales);
}

function renderizarCentros(lista) {
    const tbody = document.getElementById('tbodyCentros');
    tbody.innerHTML = '';

    lista.forEach(item => {
        const reg = item.regionales_educativas_tabla;
        const dist = item.distritos_educativos_tabla;
        const ubicacionEducativa = reg && dist
            ? `${reg.codigo_regional}-${dist.codigo_distrito} (${dist.nombre_distrito})`
            : (reg ? `Regional ${reg.codigo_regional}` : '-');

        tbody.innerHTML += `
          <tr>
            <td class="fw-semibold">${item.codigo_sigerd}</td>
            <td>${item.codigo_planta || '-'}</td>
            <td>${item.nombre}</td>
            <td>${ubicacionEducativa}</td>
            <td>${formatearTelefonoVisual(item.telefono)}</td>
            <td>
              ${item.activo
                ? '<span class="badge bg-success">Activo</span>'
                : '<span class="badge bg-danger">Inactivo</span>'}
            </td>
            <td class="btn-acciones">
              <button class="btn btn-sm btn-outline-primary btn-editar-centro" data-id="${item.id}" title="Editar centro">
                <i class="bi bi-pencil-fill"></i>
              </button>
              <button class="btn btn-sm btn-estado-centro ${item.activo ? 'btn-danger' : 'btn-success'}"
                data-id="${item.id}" data-activo="${item.activo}"
                title="${item.activo ? 'Inactivar centro' : 'Activar centro'}">
                <i class="bi bi-power"></i>
              </button>
            </td>
          </tr>`;
    });

            document.querySelectorAll('.btn-editar-centro').forEach(btn => {
        btn.addEventListener('click', () => {
            const c = centrosOriginales.find(x => x.id === Number(btn.dataset.id));
            if (!c) return;
            const idReg = c.id_regional || '';

            document.getElementById('centro-id').value = c.id_centro;
            document.getElementById('centro-codigo-sigerd').value = c.codigo_sigerd;
            document.getElementById('centro-codigo-planta').value = c.codigo_planta || '';
            document.getElementById('centro-regional').value = idReg;
            filtrarSelectDistritos(idReg, c.id_distrito || '');
            document.getElementById('centro-nombre').value = c.nombre;
            document.getElementById('centro-direccion').value = c.direccion || '';
            document.getElementById('centro-telefono').value = formatearTelefonoVisual(c.telefono);
            document.getElementById('centro-director').value = c.director || '';
            document.getElementById('centro-coordinador').value = c.coordinador_registro || '';
            document.getElementById('centro-activo').checked = c.activo;
            document.getElementById('tituloModalCentro').textContent = 'Editar Centro Educativo';
            bootstrap.Modal.getOrCreateInstance(document.getElementById('modalCentro')).show();
        });
    });

    document.querySelectorAll('.btn-estado-centro').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = Number(btn.dataset.id);
            const nuevoEstado = btn.dataset.activo !== 'true';
            if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} este centro educativo?`))) return;

            try {
                await centrosService.guardar({ activo: nuevoEstado }, id);
                mensajeExito(`Centro ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
                await cargarCentrosEducativos();
            } catch (error) {
                mensajeError(obtenerMensajeErrorSupabase(error));
            }
        });
    });

}

async function guardarCentroEducativo(e) {
    e.preventDefault();
    const id = document.getElementById('centro-id').value;
    const datos = {
        codigo_sigerd: document.getElementById('centro-codigo-sigerd').value.trim(),
        codigo_planta: document.getElementById('centro-codigo-planta').value.trim() || null,
        id_regional: Number(document.getElementById('centro-regional').value),
        id_distrito: Number(document.getElementById('centro-distrito').value),
        nombre: document.getElementById('centro-nombre').value.trim(),
        direccion: document.getElementById('centro-direccion').value.trim() || null,
        telefono: document.getElementById('centro-telefono').value,
        director: document.getElementById('centro-director').value.trim() || null,
        coordinador_registro: document.getElementById('centro-coordinador').value.trim() || null,
        activo: document.getElementById('centro-activo').checked
    };

    try {
            await centrosService.guardar(datos, id ? Number(id) : null);
        bootstrap.Modal.getOrCreateInstance(document.getElementById('modalCentro')).hide();
        mensajeExito(`Centro ${id ? 'actualizado' : 'creado'} correctamente`);
        await cargarCentrosEducativos();
    } catch (error) {
        mensajeError(obtenerMensajeErrorSupabase(error));
    }
}
