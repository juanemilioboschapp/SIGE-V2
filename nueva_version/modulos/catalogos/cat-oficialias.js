let oficialiasOriginales = [];
let oficialiaEditando = null;
let guardandoOficialia = false;

async function cargarOficialias() {
    const data = await obtenerOficialias();
    oficialiasOriginales = ordenarOficialias(data);
    renderizarOficialias(oficialiasOriginales);
}


function ordenarOficialias(lista) {
    if (!Array.isArray(lista)) return [];
    
    return [...lista].sort((a, b) => {
        const textoA = a.oficialia || a.nombre || '';
        const textoB = b.oficialia || b.nombre || '';

        const matchA = textoA.match(/\d+/);
        const matchB = textoB.match(/\d+/);

        const numA = matchA ? parseInt(matchA[0], 10) : 999;
        const numB = matchB ? parseInt(matchB[0], 10) : 999;

        if (numA !== numB) {
            return numA - numB;
        }
        return textoA.localeCompare(textoB, 'es', { numeric: true });
    });
}



function renderizarOficialias(lista) {
  const tbody = document.getElementById('tbodyOficialias');
  tbody.innerHTML = '';

  lista.forEach(o => {
    tbody.innerHTML += `
      <tr>
        <td>${o.oficialia}</td>
        <td>
          ${o.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-ofi" data-id="${o.id_oficialia}" title="Editar oficialía">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-ofi ${o.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${o.id_oficialia}" data-activo="${o.activo}"
            title="${o.activo ? 'Inactivar oficialía' : 'Activar oficialía'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  configurarBotonesOficialias();
}

function configurarBotonesOficialias() {
  document.querySelectorAll('.btn-editar-ofi').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      oficialiaEditando = oficialiasOriginales.find(o => o.id_oficialia === id);
      document.getElementById('tituloModalOficialia').textContent = 'Editar Oficialía';
      document.getElementById('txtNombreOficialia').value = oficialiaEditando.oficialia;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('modalOficialia')).show();
    });
  });

  document.querySelectorAll('.btn-estado-ofi').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      const accionTexto = nuevoEstado ? 'activar' : 'inactivar';

      const confirmado = await confirmarAccion(
        'Confirmar acción',
        `¿Desea ${accionTexto} esta oficialía?`
      );
      if (!confirmado) return;

      const { error } = await cambiarEstadoOficialia(id, nuevoEstado);
      if (error) return mensajeError('No se pudo cambiar el estado: ' + error.message);

      mensajeExito(`Oficialía ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
      cargarOficialias();
    });
  });
}

function configurarEventosOficialias() {
  document.getElementById('btnNuevaOficialia').addEventListener('click', () => {
    oficialiaEditando = null;
    document.getElementById('tituloModalOficialia').textContent = 'Nueva Oficialía';
    document.getElementById('txtNombreOficialia').value = '';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalOficialia')).show();
  });

  document.getElementById('btnGuardarOficialia').addEventListener('click', async () => {
    if (guardandoOficialia) return;
    const nombre = document.getElementById('txtNombreOficialia').value.trim();
    if (!nombre) return mensajeAdvertencia('Ingrese el nombre de la oficialía');

    guardandoOficialia = true;
    const { error } = await guardarOficialia(oficialiaEditando?.id_oficialia, nombre);
    guardandoOficialia = false;

    if (error) {
      return mensajeError(
        obtenerMensajeErrorSupabase(error, 'Ya existe una oficialía registrada con ese nombre.')
      );
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalOficialia')).hide();
    mensajeExito(oficialiaEditando ? 'Oficialía actualizada' : 'Oficialía registrada');
    cargarOficialias();
  });

  document.getElementById('txtBuscarOficialia').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    renderizarOficialias(oficialiasOriginales.filter(o => o.oficialia.toLowerCase().includes(q)));
  });
}



async function inicializarCatOficialias() {
  configurarEventosOficialias();
  await cargarOficialias();
}
