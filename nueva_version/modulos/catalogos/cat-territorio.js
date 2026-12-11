let listaProvinciasTerr = [];
let listaMunicipiosTerr = [];
let listaSectoresTerr = [];

let provSeleccionadaTerr = null;
let munSeleccionadoTerr = null;

async function inicializarCatTerritorio() {
    provSeleccionadaTerr = null;
    munSeleccionadoTerr = null;

    activarFormatoNombrePropio(['txtNuevaProvinciaCat', 'txtNuevoMunicipioCat', 'txtNuevoSectorCat']);

    // Eventos de agregar
    document.getElementById('btnAgregarProvinciaCat')?.addEventListener('click', agregarProvinciaTerr);
    document.getElementById('btnAgregarMunicipioCat')?.addEventListener('click', agregarMunicipioTerr);
    document.getElementById('btnAgregarSectorCat')?.addEventListener('click', agregarSectorTerr);

    // Eventos Enter en inputs de creación
    document.getElementById('txtNuevaProvinciaCat')?.addEventListener('keypress', e => {
        if (e.key === 'Enter') { e.preventDefault(); agregarProvinciaTerr(); }
    });
    document.getElementById('txtNuevoMunicipioCat')?.addEventListener('keypress', e => {
        if (e.key === 'Enter') { e.preventDefault(); agregarMunicipioTerr(); }
    });
    document.getElementById('txtNuevoSectorCat')?.addEventListener('keypress', e => {
        if (e.key === 'Enter') { e.preventDefault(); agregarSectorTerr(); }
    });

    // Eventos de filtrado en tiempo real
    document.getElementById('txtFiltroProvinciaCat')?.addEventListener('input', renderizarTablaProvinciasTerr);
    document.getElementById('txtFiltroMunicipioCat')?.addEventListener('input', renderizarTablaMunicipiosTerr);
    document.getElementById('txtFiltroSectorCat')?.addEventListener('input', renderizarTablaSectoresTerr);

    await cargarProvinciasTerr();
}

// =========================================================
// 1. PROVINCIAS
// =========================================================
async function cargarProvinciasTerr() {
    try {
        listaProvinciasTerr = await obtenerTodasProvinciasCat();
        renderizarTablaProvinciasTerr();
    } catch (err) {
        console.error(err);
        mensajeError('Error cargando provincias.');
    }
}

function renderizarTablaProvinciasTerr() {
    const tbody = document.getElementById('tbodyProvinciasCat');
    const filtro = normalizarParaBusqueda(document.getElementById('txtFiltroProvinciaCat')?.value || '');
    const filtradas = listaProvinciasTerr.filter(p => normalizarParaBusqueda(p.provincia).includes(filtro));

    document.getElementById('badgeCountProv').textContent = filtradas.length;

    if (filtradas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted small py-3">Sin resultados.</td></tr>';
        return;
    }

    tbody.innerHTML = filtradas.map(p => {
        const seleccionada = provSeleccionadaTerr && Number(provSeleccionadaTerr.id_provincia) === Number(p.id_provincia);
        const claseFila = seleccionada ? 'table-primary fw-semibold' : '';
        const badgeEstado = p.activo
            ? '<span class="badge bg-success">Activa</span>'
            : '<span class="badge bg-secondary">Inactiva</span>';

        return `
            <tr class="${claseFila}" style="cursor: pointer;" onclick="seleccionarProvinciaTerr(${p.id_provincia})">
                <td class="small">${p.provincia}</td>
                <td class="text-center">${badgeEstado}</td>
                <td class="text-end" onclick="event.stopPropagation();">
                    <button type="button" class="btn btn-outline-primary btn-sm py-0 px-1" onclick="editarNombreProvinciaTerr(${p.id_provincia})" title="Editar nombre">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-${p.activo ? 'warning' : 'success'} btn-sm py-0 px-1" onclick="alternarEstadoProvinciaTerr(${p.id_provincia})" title="${p.activo ? 'Desactivar' : 'Activar'}">
                        <i class="bi bi-power"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function agregarProvinciaTerr() {
    await ejecutarConBloqueoBoton('btnAgregarProvinciaCat', async () => {
        const inp = document.getElementById('txtNuevaProvinciaCat');
        const nombre = inp.value.trim();
        if (!nombre) return mensajeError('Escriba el nombre de la provincia.');

        try {
            const creada = await crearProvinciaCat(nombre);
            inp.value = '';
            await cargarProvinciasTerr();
            await seleccionarProvinciaTerr(creada.id_provincia);
        } catch (err) {
            console.error(err);
            mensajeError('No se pudo agregar la provincia (puede que ya exista).');
        }
    }, 'Guardando...');
}

async function editarNombreProvinciaTerr(idProvincia) {
    const prov = listaProvinciasTerr.find(p => Number(p.id_provincia) === Number(idProvincia));
    if (!prov) return;

    const { value: nuevoNombre } = await Swal.fire({
        title: 'Editar Provincia',
        input: 'text',
        inputValue: prov.provincia,
        showCancelButton: true,
        confirmButtonText: 'Actualizar',
        cancelButtonText: 'Cancelar',
        inputValidator: val => (!val || !val.trim()) ? 'El nombre no puede estar vacío.' : null
    });

    if (nuevoNombre && nuevoNombre.trim() !== prov.provincia) {
        try {
            await actualizarProvinciaCat(idProvincia, { provincia: nuevoNombre.trim() });
            await cargarProvinciasTerr();
            if (provSeleccionadaTerr && Number(provSeleccionadaTerr.id_provincia) === Number(idProvincia)) {
                provSeleccionadaTerr.provincia = nuevoNombre.trim();
                document.getElementById('lblTituloMunicipiosCat').innerHTML = `<i class="bi bi-building me-1"></i> 2. Municipios (${provSeleccionadaTerr.provincia})`;
            }
        } catch (err) {
            console.error(err);
            mensajeError('Error al actualizar la provincia.');
        }
    }
}

async function alternarEstadoProvinciaTerr(idProvincia) {
    const prov = listaProvinciasTerr.find(p => Number(p.id_provincia) === Number(idProvincia));
    if (!prov) return;

    try {
        await actualizarProvinciaCat(idProvincia, { activo: !prov.activo });
        await cargarProvinciasTerr();
    } catch (err) {
        console.error(err);
        mensajeError('No se pudo cambiar el estado.');
    }
}

async function seleccionarProvinciaTerr(idProvincia) {
    provSeleccionadaTerr = listaProvinciasTerr.find(p => Number(p.id_provincia) === Number(idProvincia)) || null;
    munSeleccionadoTerr = null;
    listaSectoresTerr = [];

    renderizarTablaProvinciasTerr();

    // Habilitar panel Municipios
    const inpMun = document.getElementById('txtNuevoMunicipioCat');
    const btnMun = document.getElementById('btnAgregarMunicipioCat');
    const filMun = document.getElementById('txtFiltroMunicipioCat');

    if (provSeleccionadaTerr) {
        document.getElementById('lblTituloMunicipiosCat').innerHTML = `<i class="bi bi-building me-1"></i> 2. Municipios (${provSeleccionadaTerr.provincia})`;
        inpMun.disabled = false;
        inpMun.placeholder = `Nuevo municipio en ${provSeleccionadaTerr.provincia}...`;
        btnMun.disabled = false;
        filMun.disabled = false;
        filMun.value = '';
    }

    // Resetear y bloquear panel Sectores hasta que elijan municipio
    document.getElementById('lblTituloSectoresCat').innerHTML = '<i class="bi bi-houses me-1"></i> 3. Barrios / Sectores';
    document.getElementById('txtNuevoSectorCat').disabled = true;
    document.getElementById('txtNuevoSectorCat').placeholder = 'Seleccione un municipio...';
    document.getElementById('btnAgregarSectorCat').disabled = true;
    document.getElementById('txtFiltroSectorCat').disabled = true;
    document.getElementById('badgeCountSec').textContent = '0';
    document.getElementById('tbodySectoresCat').innerHTML = '<tr><td colspan="3" class="text-center text-muted small py-3">Seleccione un municipio en el centro.</td></tr>';

    await cargarMunicipiosTerr();
}

// =========================================================
// 2. MUNICIPIOS
// =========================================================
async function cargarMunicipiosTerr() {
    if (!provSeleccionadaTerr) return;
    try {
        listaMunicipiosTerr = await obtenerMunicipiosPorProvinciaCat(provSeleccionadaTerr.id_provincia);
        renderizarTablaMunicipiosTerr();
    } catch (err) {
        console.error(err);
        mensajeError('Error cargando municipios.');
    }
}

function renderizarTablaMunicipiosTerr() {
    const tbody = document.getElementById('tbodyMunicipiosCat');
    const filtro = normalizarParaBusqueda(document.getElementById('txtFiltroMunicipioCat')?.value || '');
    const filtrados = listaMunicipiosTerr.filter(m => normalizarParaBusqueda(m.municipio).includes(filtro));

    document.getElementById('badgeCountMun').textContent = filtrados.length;

    if (filtrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted small py-3">No hay municipios registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = filtrados.map(m => {
        const seleccionado = munSeleccionadoTerr && Number(munSeleccionadoTerr.id_municipio) === Number(m.id_municipio);
        const claseFila = seleccionado ? 'table-primary fw-semibold' : '';
        const badgeEstado = m.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';

        return `
            <tr class="${claseFila}" style="cursor: pointer;" onclick="seleccionarMunicipioTerr(${m.id_municipio})">
                <td class="small">${m.municipio}</td>
                <td class="text-center">${badgeEstado}</td>
                <td class="text-end" onclick="event.stopPropagation();">
                    <button type="button" class="btn btn-outline-primary btn-sm py-0 px-1" onclick="editarNombreMunicipioTerr(${m.id_municipio})" title="Editar nombre">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-${m.activo ? 'warning' : 'success'} btn-sm py-0 px-1" onclick="alternarEstadoMunicipioTerr(${m.id_municipio})" title="${m.activo ? 'Desactivar' : 'Activar'}">
                        <i class="bi bi-power"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function agregarMunicipioTerr() {
    if (!provSeleccionadaTerr) return mensajeError('Seleccione una provincia primero.');
    await ejecutarConBloqueoBoton('btnAgregarMunicipioCat', async () => {
        const inp = document.getElementById('txtNuevoMunicipioCat');
        const nombre = inp.value.trim();
        if (!nombre) return mensajeError('Escriba el nombre del municipio.');

        try {
            const creado = await crearMunicipioCat(provSeleccionadaTerr.id_provincia, nombre);
            inp.value = '';
            await cargarMunicipiosTerr();
            await seleccionarMunicipioTerr(creado.id_municipio);
        } catch (err) {
            console.error(err);
            mensajeError('No se pudo agregar el municipio.');
        }
    }, 'Guardando...');
}

async function editarNombreMunicipioTerr(idMunicipio) {
    const mun = listaMunicipiosTerr.find(m => Number(m.id_municipio) === Number(idMunicipio));
    if (!mun) return;

    const { value: nuevoNombre } = await Swal.fire({
        title: 'Editar Municipio',
        input: 'text',
        inputValue: mun.municipio,
        showCancelButton: true,
        confirmButtonText: 'Actualizar',
        cancelButtonText: 'Cancelar',
        inputValidator: val => (!val || !val.trim()) ? 'El nombre no puede estar vacío.' : null
    });

    if (nuevoNombre && nuevoNombre.trim() !== mun.municipio) {
        try {
            await actualizarMunicipioCat(idMunicipio, { municipio: nuevoNombre.trim() });
            await cargarMunicipiosTerr();
            if (munSeleccionadoTerr && Number(munSeleccionadoTerr.id_municipio) === Number(idMunicipio)) {
                munSeleccionadoTerr.municipio = nuevoNombre.trim();
                document.getElementById('lblTituloSectoresCat').innerHTML = `<i class="bi bi-houses me-1"></i> 3. Sectores (${munSeleccionadoTerr.municipio})`;
            }
        } catch (err) {
            console.error(err);
            mensajeError('Error al actualizar el municipio.');
        }
    }
}

async function alternarEstadoMunicipioTerr(idMunicipio) {
    const mun = listaMunicipiosTerr.find(m => Number(m.id_municipio) === Number(idMunicipio));
    if (!mun) return;

    try {
        await actualizarMunicipioCat(idMunicipio, { activo: !mun.activo });
        await cargarMunicipiosTerr();
    } catch (err) {
        console.error(err);
        mensajeError('No se pudo cambiar el estado.');
    }
}

async function seleccionarMunicipioTerr(idMunicipio) {
    munSeleccionadoTerr = listaMunicipiosTerr.find(m => Number(m.id_municipio) === Number(idMunicipio)) || null;
    renderizarTablaMunicipiosTerr();

    const inpSec = document.getElementById('txtNuevoSectorCat');
    const btnSec = document.getElementById('btnAgregarSectorCat');
    const filSec = document.getElementById('txtFiltroSectorCat');

    if (munSeleccionadoTerr) {
        document.getElementById('lblTituloSectoresCat').innerHTML = `<i class="bi bi-houses me-1"></i> 3. Sectores (${munSeleccionadoTerr.municipio})`;
        inpSec.disabled = false;
        inpSec.placeholder = `Nuevo barrio/sector en ${munSeleccionadoTerr.municipio}...`;
        btnSec.disabled = false;
        filSec.disabled = false;
        filSec.value = '';
        setTimeout(() => inpSec.focus(), 100);
    }

    await cargarSectoresTerr();
}

// =========================================================
// 3. SECTORES / BARRIOS
// =========================================================
async function cargarSectoresTerr() {
    if (!munSeleccionadoTerr) return;
    try {
        listaSectoresTerr = await obtenerSectoresPorMunicipioCat(munSeleccionadoTerr.id_municipio);
        renderizarTablaSectoresTerr();
    } catch (err) {
        console.error(err);
        mensajeError('Error cargando sectores.');
    }
}

function renderizarTablaSectoresTerr() {
    const tbody = document.getElementById('tbodySectoresCat');
    const filtro = normalizarParaBusqueda(document.getElementById('txtFiltroSectorCat')?.value || '');
    const filtrados = listaSectoresTerr.filter(s => normalizarParaBusqueda(s.sector).includes(filtro));

    document.getElementById('badgeCountSec').textContent = filtrados.length;

    if (filtrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted small py-3">No hay barrios o sectores registrados.</td></tr>';
        return;
    }

    tbody.innerHTML = filtrados.map(s => {
        const badgeEstado = s.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';

        return `
            <tr>
                <td class="small">${s.sector}</td>
                <td class="text-center">${badgeEstado}</td>
                <td class="text-end">
                    <button type="button" class="btn btn-outline-primary btn-sm py-0 px-1" onclick="editarNombreSectorTerr(${s.id_sector})" title="Editar nombre">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-outline-${s.activo ? 'warning' : 'success'} btn-sm py-0 px-1" onclick="alternarEstadoSectorTerr(${s.id_sector})" title="${s.activo ? 'Desactivar' : 'Activar'}">
                        <i class="bi bi-power"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function agregarSectorTerr() {
    if (!munSeleccionadoTerr) return mensajeError('Seleccione un municipio primero.');
    await ejecutarConBloqueoBoton('btnAgregarSectorCat', async () => {
        const inp = document.getElementById('txtNuevoSectorCat');
        const nombre = inp.value.trim();
        if (!nombre) return mensajeError('Escriba el nombre del barrio o sector.');

        try {
            await crearSectorCat(munSeleccionadoTerr.id_municipio, nombre);
            inp.value = '';
            await cargarSectoresTerr();
            inp.focus();
                } catch (err) {
            console.error(err);
            mensajeError('No se pudo agregar el sector: ' + (err.message || 'Verifique los datos.'));
        }

    }, 'Guardando...');
}

async function editarNombreSectorTerr(idSector) {
    const sec = listaSectoresTerr.find(s => Number(s.id_sector) === Number(idSector));
    if (!sec) return;

    const { value: nuevoNombre } = await Swal.fire({
        title: 'Editar Barrio / Sector',
        input: 'text',
        inputValue: sec.sector,
        showCancelButton: true,
        confirmButtonText: 'Actualizar',
        cancelButtonText: 'Cancelar',
        inputValidator: val => (!val || !val.trim()) ? 'El nombre no puede estar vacío.' : null
    });

    if (nuevoNombre && nuevoNombre.trim() !== sec.sector) {
        try {
            await actualizarSectorCat(idSector, { sector: nuevoNombre.trim() });
            await cargarSectoresTerr();
        } catch (err) {
            console.error(err);
            mensajeError('Error al actualizar el sector.');
        }
    }
}

async function alternarEstadoSectorTerr(idSector) {
    const sec = listaSectoresTerr.find(s => Number(s.id_sector) === Number(idSector));
    if (!sec) return;

    try {
        await actualizarSectorCat(idSector, { activo: !sec.activo });
        await cargarSectoresTerr();
    } catch (err) {
        console.error(err);
        mensajeError('No se pudo cambiar el estado.');
    }
}
