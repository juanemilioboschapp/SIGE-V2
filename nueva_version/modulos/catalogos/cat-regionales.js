let regionalesOriginales = [];
let distritosOriginales = [];
let modalRegionalInstancia = null;
let modalDistritoInstancia = null;

window.inicializarCatRegionales = async function () {
    modalRegionalInstancia = new bootstrap.Modal(document.getElementById('modalRegional'));
    modalDistritoInstancia = new bootstrap.Modal(document.getElementById('modalDistrito'));

    document.getElementById('btnNuevaRegional')?.addEventListener('click', abrirModalNuevaRegional);
    document.getElementById('btnNuevoDistrito')?.addEventListener('click', abrirModalNuevoDistrito);
    document.getElementById('form-regional')?.addEventListener('submit', guardarRegional);
    document.getElementById('form-distrito')?.addEventListener('submit', guardarDistrito);

    document.getElementById('txtBuscarRegional')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        renderizarRegionales(regionalesOriginales.filter(r =>
            r.codigo_regional.toLowerCase().includes(q) || r.nombre_regional.toLowerCase().includes(q)
        ));
    });

    document.getElementById('txtBuscarDistrito')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        renderizarDistritos(distritosOriginales.filter(d => {
            const reg = d.regionales_educativas_tabla?.nombre_regional || '';
            return d.codigo_distrito.toLowerCase().includes(q) || d.nombre_distrito.toLowerCase().includes(q) || reg.toLowerCase().includes(q);
        }));
    });

    await cargarRegionales();
    await cargarDistritos();
};

async function cargarRegionales() {
    regionalesOriginales = await regionalesService.obtenerRegionales();
    renderizarRegionales(regionalesOriginales);

    const select = document.getElementById('distrito-regional');
    if (select) {
        select.innerHTML = '<option value="">Seleccione Regional...</option>' +
            regionalesOriginales.filter(r => r.activo).map(r =>
                `<option value="${r.id_regional}">Regional ${r.codigo_regional} - ${r.nombre_regional}</option>`
            ).join('');
    }
}

function renderizarRegionales(lista) {
    const tbody = document.getElementById('tbodyRegionales');
    tbody.innerHTML = '';

    lista.forEach(item => {
        tbody.innerHTML += `
          <tr>
            <td>${item.codigo_regional}</td>
            <td>${item.nombre_regional}</td>
            <td>
              ${item.activo
                ? '<span class="badge bg-success">Activo</span>'
                : '<span class="badge bg-danger">Inactivo</span>'}
            </td>
            <td class="btn-acciones">
              <button class="btn btn-sm btn-outline-primary btn-editar-regional" data-id="${item.id_regional}" title="Editar regional">
                <i class="bi bi-pencil-fill"></i>
              </button>
              <button class="btn btn-sm btn-estado-regional ${item.activo ? 'btn-danger' : 'btn-success'}"
                data-id="${item.id_regional}" data-activo="${item.activo}"
                title="${item.activo ? 'Inactivar regional' : 'Activar regional'}">
                <i class="bi bi-power"></i>
              </button>
            </td>
          </tr>`;
    });

    document.querySelectorAll('.btn-editar-regional').forEach(btn => {
        btn.addEventListener('click', () => {
            const reg = regionalesOriginales.find(x => x.id_regional === Number(btn.dataset.id));
            document.getElementById('regional-id').value = reg.id_regional;
            document.getElementById('regional-codigo').value = reg.codigo_regional;
            document.getElementById('regional-nombre').value = reg.nombre_regional;
            document.getElementById('regional-activo').checked = reg.activo;
            document.getElementById('tituloModalRegional').textContent = 'Editar Regional';
            modalRegionalInstancia.show();
        });
    });

    document.querySelectorAll('.btn-estado-regional').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = Number(btn.dataset.id);
            const nuevoEstado = btn.dataset.activo !== 'true';
            if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} esta regional?`))) return;

            try {
                await regionalesService.guardarRegional({ activo: nuevoEstado }, id);
                mensajeExito(`Regional ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
                await cargarRegionales();
                await cargarDistritos();
            } catch (error) {
                mensajeError(obtenerMensajeErrorSupabase(error));
            }
        });
    });
}

async function cargarDistritos() {
    const lista = await regionalesService.obtenerDistritos();
    lista.sort((a, b) => {
        const regA = a.regionales_educativas_tabla?.codigo_regional || '';
        const regB = b.regionales_educativas_tabla?.codigo_regional || '';
        if (regA !== regB) return regA.localeCompare(regB, 'es', { numeric: true });
        return a.codigo_distrito.localeCompare(b.codigo_distrito, 'es', { numeric: true });
    });
    distritosOriginales = lista;
    renderizarDistritos(distritosOriginales);
}

function renderizarDistritos(lista) {
    const tbody = document.getElementById('tbodyDistritos');
    tbody.innerHTML = '';

    lista.forEach(item => {
        const reg = item.regionales_educativas_tabla;
        const codCompleto = reg ? `${reg.codigo_regional}-${item.codigo_distrito}` : item.codigo_distrito;
        const nomReg = reg ? `Regional ${reg.codigo_regional} (${reg.nombre_regional})` : '-';

        tbody.innerHTML += `
          <tr>
            <td>${nomReg}</td>
            <td class="fw-semibold">${codCompleto}</td>
            <td>${item.nombre_distrito}</td>
            <td>
              ${item.activo
                ? '<span class="badge bg-success">Activo</span>'
                : '<span class="badge bg-danger">Inactivo</span>'}
            </td>
            <td class="btn-acciones">
              <button class="btn btn-sm btn-outline-primary btn-editar-distrito" data-id="${item.id_distrito}" title="Editar distrito">
                <i class="bi bi-pencil-fill"></i>
              </button>
              <button class="btn btn-sm btn-estado-distrito ${item.activo ? 'btn-danger' : 'btn-success'}"
                data-id="${item.id_distrito}" data-activo="${item.activo}"
                title="${item.activo ? 'Inactivar distrito' : 'Activar distrito'}">
                <i class="bi bi-power"></i>
              </button>
            </td>
          </tr>`;
    });

    document.querySelectorAll('.btn-editar-distrito').forEach(btn => {
        btn.addEventListener('click', () => {
            const reg = distritosOriginales.find(x => x.id_distrito === Number(btn.dataset.id));
            document.getElementById('distrito-id').value = reg.id_distrito;
            document.getElementById('distrito-regional').value = reg.id_regional;
            document.getElementById('distrito-codigo').value = reg.codigo_distrito;
            document.getElementById('distrito-nombre').value = reg.nombre_distrito;
            document.getElementById('distrito-activo').checked = reg.activo;
            document.getElementById('tituloModalDistrito').textContent = 'Editar Distrito Educativo';
            modalDistritoInstancia.show();
        });
    });

    document.querySelectorAll('.btn-estado-distrito').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = Number(btn.dataset.id);
            const nuevoEstado = btn.dataset.activo !== 'true';
            if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} este distrito?`))) return;

            try {
                await regionalesService.guardarDistrito({ activo: nuevoEstado }, id);
                mensajeExito(`Distrito ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
                await cargarDistritos();
            } catch (error) {
                mensajeError(obtenerMensajeErrorSupabase(error));
            }
        });
    });
}

function abrirModalNuevaRegional() {
    document.getElementById('form-regional').reset();
    document.getElementById('regional-id').value = '';
    document.getElementById('regional-activo').checked = true;
    document.getElementById('tituloModalRegional').textContent = 'Nueva Regional';
    modalRegionalInstancia.show();
}

async function guardarRegional(e) {
    e.preventDefault();
    const id = document.getElementById('regional-id').value;
    const datos = {
        codigo_regional: document.getElementById('regional-codigo').value.trim(),
        nombre_regional: document.getElementById('regional-nombre').value.trim(),
        activo: document.getElementById('regional-activo').checked
    };
    try {
        await regionalesService.guardarRegional(datos, id ? Number(id) : null);
        modalRegionalInstancia.hide();
        mensajeExito(`Regional ${id ? 'actualizada' : 'creada'} correctamente`);
        await cargarRegionales();
        await cargarDistritos();
    } catch (error) {
        mensajeError(obtenerMensajeErrorSupabase(error));
    }
}

function abrirModalNuevoDistrito() {
    document.getElementById('form-distrito').reset();
    document.getElementById('distrito-id').value = '';
    document.getElementById('distrito-activo').checked = true;
    document.getElementById('tituloModalDistrito').textContent = 'Nuevo Distrito Educativo';
    modalDistritoInstancia.show();
}

async function guardarDistrito(e) {
    e.preventDefault();
    const id = document.getElementById('distrito-id').value;
    const datos = {
        id_regional: Number(document.getElementById('distrito-regional').value),
        codigo_distrito: document.getElementById('distrito-codigo').value.trim(),
        nombre_distrito: document.getElementById('distrito-nombre').value.trim(),
        activo: document.getElementById('distrito-activo').checked
    };
    try {
        await regionalesService.guardarDistrito(datos, id ? Number(id) : null);
        modalDistritoInstancia.hide();
        mensajeExito(`Distrito ${id ? 'actualizado' : 'creado'} correctamente`);
        await cargarDistritos();
    } catch (error) {
        mensajeError(obtenerMensajeErrorSupabase(error));
    }
}
