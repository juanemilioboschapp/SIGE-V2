let provinciasOriginales = [];
let municipiosOriginales = [];
let sectoresOriginales = [];

let provinciaEditando = null;
let municipioEditando = null;
let sectorEditando = null;

let guardandoUbicacion = false;

// ==========================================
// 1. PROVINCIAS
// ==========================================
async function cargarProvincias() {
  provinciasOriginales = await obtenerProvincias();
  renderizarProvincias(provinciasOriginales);
  llenarCombosProvincias();
}

function renderizarProvincias(lista) {
  const tbody = document.getElementById('tbodyProvincias');
  tbody.innerHTML = '';

  lista.forEach(p => {
    tbody.innerHTML += `
      <tr>
        <td>${p.provincia}</td>
        <td>
          ${p.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-prov" data-id="${p.id_provincia}" title="Editar provincia">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-prov ${p.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${p.id_provincia}" data-activo="${p.activo}"
            title="${p.activo ? 'Inactivar provincia' : 'Activar provincia'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  configurarBotonesProvincias();
}

function llenarCombosProvincias() {
  const act = provinciasOriginales.filter(p => p.activo);
  const opciones = '<option value="">Seleccione Provincia...</option>' +
    act.map(p => `<option value="${p.id_provincia}">${p.provincia}</option>`).join('');

  document.getElementById('selProvinciaMun').innerHTML = opciones;
  document.getElementById('selProvinciaSec').innerHTML = opciones;
}

function configurarBotonesProvincias() {
  document.querySelectorAll('.btn-editar-prov').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      provinciaEditando = provinciasOriginales.find(p => p.id_provincia === id);
      document.getElementById('tituloModalProvincia').textContent = 'Editar Provincia';
      document.getElementById('txtNombreProvincia').value = provinciaEditando.provincia;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('modalProvincia')).show();
    });
  });

  document.querySelectorAll('.btn-estado-prov').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      const accion = nuevoEstado ? 'activar' : 'inactivar';

      // 1. PRIMERO pregunta y espera la respuesta del usuario
      const confirmado = await confirmarAccion(
        'Confirmar acción',
        `¿Desea ${accion} esta provincia?`
      );

      // 2. Si presiona "No" o cancela, se detiene AQUÍ sin tocar Supabase
      if (!confirmado) return;

      // 3. SOLO si presiona "Sí", ejecuta el cambio en Supabase
      const { error } = await cambiarEstadoProvincia(id, nuevoEstado);
      if (error) return mensajeError('No se pudo cambiar el estado: ' + error.message);

      mensajeExito(`Provincia ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
      cargarProvincias();
    });
  });
}


// ==========================================
// 2. MUNICIPIOS
// ==========================================
async function cargarMunicipios() {
  municipiosOriginales = await obtenerMunicipios();
  renderizarMunicipios(municipiosOriginales);
}

function renderizarMunicipios(lista) {
  const tbody = document.getElementById('tbodyMunicipios');
  tbody.innerHTML = '';

  lista.forEach(m => {
    const prov = m.provincias_tabla?.provincia || 'Sin provincia';
    tbody.innerHTML += `
      <tr>
        <td>${prov}</td>
        <td>${m.municipio}</td>
        <td>
          ${m.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-mun" data-id="${m.id_municipio}" title="Editar municipio">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-mun ${m.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${m.id_municipio}" data-activo="${m.activo}"
            title="${m.activo ? 'Inactivar municipio' : 'Activar municipio'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  configurarBotonesMunicipios();
}

function configurarBotonesMunicipios() {
  document.querySelectorAll('.btn-editar-mun').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      municipioEditando = municipiosOriginales.find(m => m.id_municipio === id);
      document.getElementById('tituloModalMunicipio').textContent = 'Editar Municipio';
      document.getElementById('selProvinciaMun').value = municipioEditando.id_provincia;
      document.getElementById('txtNombreMunicipio').value = municipioEditando.municipio;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('modalMunicipio')).show();
    });
  });

  document.querySelectorAll('.btn-estado-mun').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      const accion = nuevoEstado ? 'activar' : 'inactivar';

      // 1. Primero pregunta y espera confirmación
      const confirmado = await confirmarAccion(
        'Confirmar acción',
        `¿Desea ${accion} este municipio?`
      );

      // 2. Si cancela, se detiene aquí
      if (!confirmado) return;

      // 3. Solo si confirma, actualiza en Supabase
      const { error } = await cambiarEstadoMunicipio(id, nuevoEstado);
      if (error) return mensajeError('No se pudo cambiar el estado: ' + error.message);

      mensajeExito(`Municipio ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
      cargarMunicipios();
    });
  });
}


// ==========================================
// 3. SECTORES (CASCADA PROVINCIA -> MUNICIPIO)
// ==========================================
async function cargarSectores() {
  sectoresOriginales = await obtenerSectores();
  renderizarSectores(sectoresOriginales);
}

function renderizarSectores(lista) {
  const tbody = document.getElementById('tbodySectores');
  tbody.innerHTML = '';

  lista.forEach(s => {
    const prov = s.municipios_tabla?.provincias_tabla?.provincia || 'Sin provincia';
    const mun = s.municipios_tabla?.municipio || 'Sin municipio';

    tbody.innerHTML += `
      <tr>
        <td>${prov}</td>
        <td>${mun}</td>
        <td>${s.sector}</td>
        <td>
          ${s.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-sec" data-id="${s.id_sector}" title="Editar sector">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-sec ${s.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${s.id_sector}" data-activo="${s.activo}"
            title="${s.activo ? 'Inactivar sector' : 'Activar sector'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  configurarBotonesSectores();
}

async function llenarComboMunicipiosSec(idProvincia, idMunicipioSeleccionar = null) {
  const selMun = document.getElementById('selMunicipioSec');
  selMun.innerHTML = '<option value="">Seleccione Municipio...</option>';
  selMun.disabled = true;

  if (!idProvincia) return;

  const municipios = await obtenerMunicipios(idProvincia);
  selMun.innerHTML += municipios
    .map(m => `<option value="${m.id_municipio}">${m.municipio}</option>`)
    .join('');

  selMun.disabled = false;
  if (idMunicipioSeleccionar) selMun.value = idMunicipioSeleccionar;
}

function configurarBotonesSectores() {
  document.querySelectorAll('.btn-editar-sec').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      sectorEditando = sectoresOriginales.find(s => s.id_sector === id);
      const idProv = sectorEditando.municipios_tabla?.id_provincia || '';

      document.getElementById('tituloModalSector').textContent = 'Editar Sector';
      document.getElementById('selProvinciaSec').value = idProv;
      await llenarComboMunicipiosSec(idProv, sectorEditando.id_municipio);
      document.getElementById('txtNombreSector').value = sectorEditando.sector;

      bootstrap.Modal.getOrCreateInstance(document.getElementById('modalSector')).show();
    });
  });

  document.querySelectorAll('.btn-estado-sec').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      const accion = nuevoEstado ? 'activar' : 'inactivar';

      // 1. Primero pregunta y espera confirmación
      const confirmado = await confirmarAccion(
        'Confirmar acción',
        `¿Desea ${accion} este sector?`
      );

      // 2. Si cancela, se detiene aquí sin modificar nada
      if (!confirmado) return;

      // 3. Solo si confirma, actualiza en Supabase
      const { error } = await cambiarEstadoSector(id, nuevoEstado);
      if (error) return mensajeError('No se pudo cambiar el estado: ' + error.message);

      mensajeExito(`Sector ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
      cargarSectores();
    });
  });
}


// ==========================================
// 4. EVENTOS DE BOTONES NUEVO, GUARDAR Y BUSCADORES
// ==========================================
function configurarEventosUbicacion() {
  // --- PROVINCIAS ---
  document.getElementById('btnNuevaProvincia').addEventListener('click', () => {
    provinciaEditando = null;
    document.getElementById('tituloModalProvincia').textContent = 'Nueva Provincia';
    document.getElementById('txtNombreProvincia').value = '';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalProvincia')).show();
  });

  document.getElementById('btnGuardarProvincia').addEventListener('click', async () => {
    if (guardandoUbicacion) return;
    const nombre = document.getElementById('txtNombreProvincia').value.trim();
    if (!nombre) return mensajeAdvertencia('Ingrese el nombre de la provincia');

    guardandoUbicacion = true;
    const { error } = await guardarProvincia(provinciaEditando?.id_provincia, nombre);
    guardandoUbicacion = false;

    if (error) return mensajeError(obtenerMensajeErrorSupabase(error, 'Ya existe una provincia con ese nombre.'));
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalProvincia')).hide();
    mensajeExito(provinciaEditando ? 'Provincia actualizada' : 'Provincia registrada');
    cargarProvincias();
  });

  document.getElementById('txtBuscarProvincia').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    renderizarProvincias(provinciasOriginales.filter(p => p.provincia.toLowerCase().includes(q)));
  });

  // --- MUNICIPIOS ---
  document.getElementById('btnNuevoMunicipio').addEventListener('click', () => {
    municipioEditando = null;
    document.getElementById('tituloModalMunicipio').textContent = 'Nuevo Municipio';
    document.getElementById('selProvinciaMun').value = '';
    document.getElementById('txtNombreMunicipio').value = '';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalMunicipio')).show();
  });

  document.getElementById('btnGuardarMunicipio').addEventListener('click', async () => {
    if (guardandoUbicacion) return;
    const idProv = document.getElementById('selProvinciaMun').value;
    const nombre = document.getElementById('txtNombreMunicipio').value.trim();
    if (!idProv || !nombre) return mensajeAdvertencia('Complete provincia y municipio');

    guardandoUbicacion = true;
    const { error } = await guardarMunicipio(municipioEditando?.id_municipio, idProv, nombre);
    guardandoUbicacion = false;

   if (error) return mensajeError(obtenerMensajeErrorSupabase(error, 'Este municipio ya está registrado en la provincia seleccionada.'));
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalMunicipio')).hide();
    mensajeExito(municipioEditando ? 'Municipio actualizado' : 'Municipio registrado');
    cargarMunicipios();
  });

  document.getElementById('txtBuscarMunicipio').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    renderizarMunicipios(municipiosOriginales.filter(m =>
      m.municipio.toLowerCase().includes(q) ||
      (m.provincias_tabla?.provincia || '').toLowerCase().includes(q)
    ));
  });
  // --- SECTORES ---
  document.getElementById('selProvinciaSec').addEventListener('change', (e) => {
    llenarComboMunicipiosSec(e.target.value);
  });

  document.getElementById('btnNuevoSector').addEventListener('click', () => {
    sectorEditando = null;
    document.getElementById('tituloModalSector').textContent = 'Nuevo Sector';
    document.getElementById('selProvinciaSec').value = '';
    document.getElementById('selMunicipioSec').innerHTML = '<option value="">Seleccione Municipio...</option>';
    document.getElementById('selMunicipioSec').disabled = true;
    document.getElementById('txtNombreSector').value = '';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalSector')).show();
  });

  document.getElementById('btnGuardarSector').addEventListener('click', async () => {
    if (guardandoUbicacion) return;
    const idMun = document.getElementById('selMunicipioSec').value;
    const nombre = document.getElementById('txtNombreSector').value.trim();
    if (!idMun || !nombre) return mensajeAdvertencia('Seleccione municipio e ingrese el sector');

    guardandoUbicacion = true;
    const { error } = await guardarSector(sectorEditando?.id_sector, idMun, nombre);
    guardandoUbicacion = false;

    if (error) return mensajeError(obtenerMensajeErrorSupabase(error, 'Este sector ya está registrado en el municipio seleccionado.'));
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalSector')).hide();
    mensajeExito(sectorEditando ? 'Sector actualizado' : 'Sector registrado');
    cargarSectores();
  });

  document.getElementById('txtBuscarSector').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    renderizarSectores(sectoresOriginales.filter(s =>
      s.sector.toLowerCase().includes(q) ||
      (s.municipios_tabla?.municipio || '').toLowerCase().includes(q) ||
      (s.municipios_tabla?.provincias_tabla?.provincia || '').toLowerCase().includes(q)
    ));
  });
}


// ==========================================
// 5. INICIALIZACIÓN DEL MÓDULO
// ==========================================
async function inicializarCatUbicacion() {
  configurarEventosUbicacion();
  await cargarProvincias();
  await cargarMunicipios();
  await cargarSectores();
}
