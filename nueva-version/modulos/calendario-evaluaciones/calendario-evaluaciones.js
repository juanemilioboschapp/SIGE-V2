let calEvalCatalogos = { anos: [], formas: [], campos: [] };
let calEvalLista = [];
let modalEditarCalEvalInstancia = null;

function getDbClientCalEval() {
    if (typeof supabaseClient !== 'undefined' && typeof supabaseClient.from === 'function') return supabaseClient;
    if (window.supabaseClient && typeof window.supabaseClient.from === 'function') return window.supabaseClient;
    if (typeof db !== 'undefined' && typeof db.from === 'function') return db;
    throw new Error('No se encontró la instancia inicializada de Supabase (supabaseClient).');
}

async function inicializarCalendarioEvaluaciones() {
    const contenedor = document.querySelector('.modulo-catalogo-container');
    if (!contenedor) return;

    const modalEl = document.getElementById('modalEditarCalEval');
    if (modalEl && window.bootstrap) {
        modalEditarCalEvalInstancia = bootstrap.Modal.getOrCreateInstance(modalEl);
    }

    configurarEventosCalendarioEvaluaciones(contenedor);
    await cargarCatalogosCalendarioEvaluaciones(contenedor);
}

async function cargarCatalogosCalendarioEvaluaciones(contenedor) {
    const db = getDbClientCalEval();
    try {
        const anioActual = new Date().getFullYear();
        let optAniosNum = '<option value="" selected>Año</option>';
        for (let y = anioActual + 2; y >= 2005; y--) {
            optAniosNum += `<option value="${y}">${y}</option>`;
        }
        contenedor.querySelector('#calEvalAnioNum').innerHTML = optAniosNum;
        document.getElementById('editCalEvalAnioNum').innerHTML = optAniosNum;

        const [resAnos, resFormas, resCampos] = await Promise.all([
            db.from('ano_escolar_tabla').select('id_ano, ano_escolar, activo').order('ano_escolar', { ascending: false }),
            db.from('formas_evaluacion_tabla').select('id_forma_evaluacion, forma_evaluacion').eq('activo', true).order('forma_evaluacion'),
            db.from('plantilla_evaluacion_campos_tabla').select('id_campo, id_forma_evaluacion, codigo_campo, nombre_mostrar, orden').eq('activo', true).order('orden')
        ]);

        if (resAnos.error) throw resAnos.error;
        if (resFormas.error) throw resFormas.error;
        if (resCampos.error) throw resCampos.error;

        calEvalCatalogos = { anos: resAnos.data || [], formas: resFormas.data || [], campos: resCampos.data || [] };

        const optAnos = `<option value="" selected>Año escolar</option>` +
            calEvalCatalogos.anos.map(a => `<option value="${a.id_ano}">${a.ano_escolar}</option>`).join('');

        contenedor.querySelector('#calEvalAno').innerHTML = optAnos;
        document.getElementById('editCalEvalAno').innerHTML = optAnos;
        contenedor.querySelector('#filtroCalEvalAno').innerHTML = `<option value="">Todos los años</option>` +
            calEvalCatalogos.anos.map(a => `<option value="${a.id_ano}">${a.ano_escolar}</option>`).join('');

        const optFormas = calEvalCatalogos.formas.map(f => `<option value="${f.id_forma_evaluacion}">${f.forma_evaluacion}</option>`).join('');
        contenedor.querySelector('#calEvalForma').innerHTML = `<option value="">-- Forma --</option>` + optFormas;
        document.getElementById('editCalEvalForma').innerHTML = `<option value="">-- Forma --</option>` + optFormas;
        contenedor.querySelector('#filtroCalEvalForma').innerHTML = `<option value="">Todas las formas</option>` + optFormas;

        await refrescarTablaCalendarioEvaluaciones(contenedor);
    } catch (err) {
        console.error('Error cargando catálogos:', err);
        mensajeError('Error al cargar catálogos: ' + obtenerMensajeErrorSupabase(err));
    }
}

function sincronizarCamposPorForma(idForma, selCampo, grupoSem, selSem, idCampoSel = null) {
    const formaObj = calEvalCatalogos.formas.find(f => String(f.id_forma_evaluacion) === String(idForma));
    const esSemestral = formaObj && formaObj.forma_evaluacion.toLowerCase().includes('semestr');

    const filtrados = calEvalCatalogos.campos.filter(c => String(c.id_forma_evaluacion) === String(idForma));
    selCampo.innerHTML = filtrados.length
        ? `<option value="">-- Seleccione convocatoria --</option>` + filtrados.map(c =>
            `<option value="${c.id_campo}" ${String(c.id_campo) === String(idCampoSel) ? 'selected' : ''}>${c.nombre_mostrar} (${c.codigo_campo})</option>`
          ).join('')
        : `<option value="">Sin campos configurados</option>`;

    const actualizarVisibilidadSemestre = () => {
        const campoObj = filtrados.find(c => String(c.id_campo) === String(selCampo.value));
        const textoCampo = `${campoObj?.codigo_campo || ''} ${campoObj?.nombre_mostrar || ''}`.toUpperCase();
        const esConvocatoriaAnual = textoCampo.includes('PEND') || textoCampo.includes('ESPECIAL');
        const mostrarSem = Boolean(esSemestral && !esConvocatoriaAnual);

        grupoSem.style.display = mostrarSem ? 'block' : 'none';
        if (mostrarSem) {
            selSem.setAttribute('required', 'required');
        } else {
            selSem.removeAttribute('required');
            selSem.value = ''; // Limpia el valor para que al guardar envíe semestre = null
        }
    };

    selCampo.onchange = actualizarVisibilidadSemestre;
    actualizarVisibilidadSemestre();
}


async function refrescarTablaCalendarioEvaluaciones(contenedor) {
    const db = getDbClientCalEval();
    const tbody = contenedor.querySelector('#tbodyCalendarioEval');
    const idAno = contenedor.querySelector('#filtroCalEvalAno').value;
    const idForma = contenedor.querySelector('#filtroCalEvalForma').value;

    let query = db.from('calendario_evaluaciones_tabla')
        .select('id_calendario_eval, id_ano, id_forma_evaluacion, id_campo, semestre, fecha_evaluacion, fecha_cierre, activo, ano_escolar_tabla(ano_escolar), formas_evaluacion_tabla(forma_evaluacion), plantilla_evaluacion_campos_tabla(codigo_campo, nombre_mostrar)')
        .order('id_ano', { ascending: false })
        .order('fecha_evaluacion', { ascending: true });

    if (idAno) query = query.eq('id_ano', idAno);
    if (idForma) query = query.eq('id_forma_evaluacion', idForma);

    const { data, error } = await query;
    if (error) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:16px; color:#dc2626;">Error: ${obtenerMensajeErrorSupabase(error)}</td></tr>`;
        return;
    }

    calEvalLista = data || [];
    contenedor.querySelector('#contadorCalEval').textContent = `${calEvalLista.length} registro(s)`;

    if (!calEvalLista.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:16px; color:#64748b;">No hay fechas registradas.</td></tr>`;
        return;
    }

    tbody.innerHTML = calEvalLista.map(item => `
        <tr style="border-bottom:1px solid #f1f5f9;">
          <td style="padding:6px 10px; font-weight:600;">${item.ano_escolar_tabla?.ano_escolar || '-'}</td>
          <td style="padding:6px 10px;">${item.formas_evaluacion_tabla?.forma_evaluacion || '-'}</td>
          <td style="padding:6px 10px; text-align:center;">${item.semestre ? `${item.semestre}° Sem.` : 'Anual'}</td>
          <td style="padding:6px 10px;"><strong>${item.plantilla_evaluacion_campos_tabla?.nombre_mostrar || ''}</strong> <small style="color:#64748b;">(${item.plantilla_evaluacion_campos_tabla?.codigo_campo || ''})</small></td>
          <td style="padding:6px 10px; text-align:center; font-weight:600;">${formatearFechaCalEval(item.fecha_evaluacion)}</td>
          <td style="padding:6px 10px; text-align:center; color:#64748b;">${item.fecha_cierre ? formatearFechaCalEval(item.fecha_cierre) : '-'}</td>
          <td style="padding:6px 10px; text-align:center;">
            <span style="background:${item.activo ? '#dcfce7' : '#fee2e2'}; color:${item.activo ? '#166534' : '#991b1b'}; padding:2px 7px; border-radius:10px; font-size:0.75rem; font-weight:600;">
              ${item.activo ? 'Abierta' : 'Cerrada'}
            </span>
          </td>
          <td style="padding:6px 10px; text-align:center; white-space:nowrap;">
            <button type="button" class="btn btn-sm btn-outline-primary btn-editar-cal" data-id="${item.id_calendario_eval}" title="Editar fecha">
              <i class="bi bi-pencil-fill"></i>
            </button>
            <button type="button" class="btn btn-sm btn-toggle-cal ${item.activo ? 'btn-danger' : 'btn-success'}" data-id="${item.id_calendario_eval}" data-activo="${item.activo}" title="${item.activo ? 'Cerrar convocatoria' : 'Reabrir convocatoria'}">
              <i class="bi bi-power"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger btn-eliminar-cal" data-id="${item.id_calendario_eval}" title="Eliminar fecha">
              <i class="bi bi-trash-fill"></i>
            </button>
          </td>
        </tr>`).join('');
}

function configurarEventosCalendarioEvaluaciones(contenedor) {
    const db = getDbClientCalEval();
    const formNuevo = contenedor.querySelector('#formCalendarioEval');
    const formEditar = document.getElementById('formEditarCalendarioEval');
    const tbody = contenedor.querySelector('#tbodyCalendarioEval');

    contenedor.querySelector('#calEvalForma').addEventListener('change', e => {
        sincronizarCamposPorForma(e.target.value, contenedor.querySelector('#calEvalCampo'), contenedor.querySelector('#grupoSemestreCalEval'), contenedor.querySelector('#calEvalSemestre'));
    });

    document.getElementById('editCalEvalForma').addEventListener('change', e => {
        sincronizarCamposPorForma(e.target.value, document.getElementById('editCalEvalCampo'), document.getElementById('editGrupoSemestreCalEval'), document.getElementById('editCalEvalSemestre'));
    });

    contenedor.querySelector('#filtroCalEvalAno').addEventListener('change', () => refrescarTablaCalendarioEvaluaciones(contenedor));
    contenedor.querySelector('#filtroCalEvalForma').addEventListener('change', () => refrescarTablaCalendarioEvaluaciones(contenedor));

    contenedor.querySelector('#btnCancelarCalEval').addEventListener('click', () => {
        formNuevo.reset();
        contenedor.querySelector('#grupoSemestreCalEval').style.display = 'none';
        contenedor.querySelector('#calEvalCampo').innerHTML = `<option value="">-- Seleccione forma --</option>`;
    });

    formNuevo.addEventListener('submit', async (e) => {
        e.preventDefault();
        const grupoSemVisible = contenedor.querySelector('#grupoSemestreCalEval').style.display !== 'none';
        const valSemestre = contenedor.querySelector('#calEvalSemestre').value;

        const registro = {
            id_ano: Number(contenedor.querySelector('#calEvalAno').value),
            id_forma_evaluacion: Number(contenedor.querySelector('#calEvalForma').value),
            semestre: (grupoSemVisible && valSemestre) ? Number(valSemestre) : null,
            id_campo: Number(contenedor.querySelector('#calEvalCampo').value),
            fecha_evaluacion: `${contenedor.querySelector('#calEvalAnioNum').value}-${contenedor.querySelector('#calEvalMes').value}-01`
        };
        const { error } = await db.from('calendario_evaluaciones_tabla').insert([registro]);
        if (error) {
            return mensajeError(obtenerMensajeErrorSupabase(error, 'Ya existe una fecha registrada para esta convocatoria en el año escolar y semestre seleccionados.'));
        }
        mensajeExito('Fecha de evaluación registrada correctamente.');
        contenedor.querySelector('#btnCancelarCalEval').click();
        await refrescarTablaCalendarioEvaluaciones(contenedor);
    });

    formEditar.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = Number(document.getElementById('editCalEvalId').value);
        const grupoSemVisible = document.getElementById('editGrupoSemestreCalEval').style.display !== 'none';
        const valSemestre = document.getElementById('editCalEvalSemestre').value;

        const registro = {
            id_ano: Number(document.getElementById('editCalEvalAno').value),
            id_forma_evaluacion: Number(document.getElementById('editCalEvalForma').value),
            semestre: (grupoSemVisible && valSemestre) ? Number(valSemestre) : null,
            id_campo: Number(document.getElementById('editCalEvalCampo').value),
            fecha_evaluacion: `${document.getElementById('editCalEvalAnioNum').value}-${document.getElementById('editCalEvalMes').value}-01`
        };
        const { error } = await db.from('calendario_evaluaciones_tabla').update(registro).eq('id_calendario_eval', id);
        if (error) {
            return mensajeError(obtenerMensajeErrorSupabase(error, 'Ya existe otra fecha registrada con esos mismos datos.'));
        }
        if (modalEditarCalEvalInstancia) modalEditarCalEvalInstancia.hide();
        mensajeExito('Fecha de evaluación actualizada correctamente.');
        await refrescarTablaCalendarioEvaluaciones(contenedor);
    });

    tbody.addEventListener('click', async (e) => {
        const btnEdit = e.target.closest('.btn-editar-cal');
        const btnToggle = e.target.closest('.btn-toggle-cal');
        const btnDel = e.target.closest('.btn-eliminar-cal');

        if (btnEdit) {
            const reg = calEvalLista.find(x => x.id_calendario_eval === Number(btnEdit.dataset.id));
            if (!reg) return;
            document.getElementById('editCalEvalId').value = reg.id_calendario_eval;
            document.getElementById('editCalEvalAno').value = reg.id_ano;
            document.getElementById('editCalEvalForma').value = reg.id_forma_evaluacion;

            const grupoSemEdit = document.getElementById('editGrupoSemestreCalEval');
            const selSemEdit = document.getElementById('editCalEvalSemestre');
            sincronizarCamposPorForma(reg.id_forma_evaluacion, document.getElementById('editCalEvalCampo'), grupoSemEdit, selSemEdit, reg.id_campo);

            if (reg.semestre && grupoSemEdit.style.display !== 'none') {
                selSemEdit.value = reg.semestre;
            } else {
                selSemEdit.value = '';
            }

            if (reg.fecha_evaluacion) {
                const [y, m] = reg.fecha_evaluacion.split('-');
                document.getElementById('editCalEvalAnioNum').value = y;
                document.getElementById('editCalEvalMes').value = m;
            }
            if (modalEditarCalEvalInstancia) modalEditarCalEvalInstancia.show();
        }

        if (btnToggle) {
            const activoActual = btnToggle.dataset.activo === 'true';
            const confirmado = await confirmarAccion(
                activoActual ? 'Cerrar convocatoria' : 'Reabrir convocatoria',
                `¿Deseas ${activoActual ? 'cerrar' : 'reabrir'} esta convocatoria de evaluación?`
            );
            if (!confirmado) return;

            const nuevoEstado = !activoActual;
            const fechaCierre = !nuevoEstado ? new Date().toISOString().split('T')[0] : null;
            const { error } = await db.from('calendario_evaluaciones_tabla').update({ activo: nuevoEstado, fecha_cierre: fechaCierre }).eq('id_calendario_eval', Number(btnToggle.dataset.id));
            if (error) return mensajeError(obtenerMensajeErrorSupabase(error));

            mensajeExito(`Convocatoria ${nuevoEstado ? 'reabierta' : 'cerrada'} correctamente.`);
            await refrescarTablaCalendarioEvaluaciones(contenedor);
        }

        if (btnDel) {
            const confirmado = await confirmarAccion('Eliminar registro', '¿Estás seguro de eliminar esta fecha del calendario?');
            if (!confirmado) return;

            const { error } = await db.from('calendario_evaluaciones_tabla').delete().eq('id_calendario_eval', Number(btnDel.dataset.id));
            if (error) return mensajeError(obtenerMensajeErrorSupabase(error));

            mensajeExito('Fecha eliminada del calendario.');
            await refrescarTablaCalendarioEvaluaciones(contenedor);
        }
    });
}


function formatearFechaCalEval(iso) {
    if (!iso) return '';
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const [y, m] = iso.split('-');
    return `${meses[parseInt(m, 10) - 1] || m} ${y}`;
}
