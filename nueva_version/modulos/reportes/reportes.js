let tipoReporteActual = '';
let filtrosBaseReportesCargados = false;

async function abrirModalReporte(tipoReporte) {
    tipoReporteActual = tipoReporte;
    const modalEl = document.getElementById('modalReporteMaestro');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    const titulos = {
        listado_estudiantes: 'Listado Oficial de Estudiantes',
        estadistica_sexo: 'Estadística de Matrícula por Sexo (Hembras / Varones)',
        estadistica_nacionalidad: 'Distribución de Estudiantes por Nacionalidad',
        estadistica_edades: 'Edades de Estudiantes por Grado y Sección',
        documentos_pendientes: 'Listado de Estudiantes con Documentos Pendientes',
        registro_grado: 'Datos de los estudiantes para el registro de grado'
    };

    document.getElementById('tituloModalReporte').textContent = titulos[tipoReporte] || 'Reporte';
    document.getElementById('areaImpresionReporte').innerHTML = '<p class="text-muted text-center my-4">Seleccione los filtros y pulse <strong>Generar</strong>.</p>';

    if (!filtrosBaseReportesCargados) {
        const [filtros, todosAnos] = await Promise.all([
            obtenerFiltrosBaseCalificaciones(),
            obtenerTodosAnosEscolaresReporte()
        ]);

        const cmbAno = document.getElementById('cmbRepAno');
        cmbAno.innerHTML = '<option value="">Seleccione año...</option>';
        todosAnos.forEach(a => {
            const etiqueta = a.activo ? a.ano_escolar : `${a.ano_escolar} (Inactivo)`;
            cmbAno.innerHTML += `<option value="${a.id_ano}">${etiqueta}</option>`;
        });

        const cmbSec = document.getElementById('cmbRepSeccion');
        cmbSec.innerHTML = '<option value="">Todas las secciones</option>';
        filtros.secciones.forEach(s => cmbSec.innerHTML += `<option value="${s.id_seccion}">${s.seccion}</option>`);

        cmbAno.addEventListener('change', cargarOfertasReporte);
        document.getElementById('btnGenerarReporte').addEventListener('click', ejecutarGeneracionReporte);
        filtrosBaseReportesCargados = true;
    }

    document.getElementById('cmbRepAno').value = '';
    document.getElementById('cmbRepOferta').innerHTML = '<option value="">Todos los grados / ofertas</option>';
    document.getElementById('cmbRepSeccion').value = '';

    const dialog = modalEl.querySelector('.modal-dialog');

    if (dialog) {
        if (tipoReporte === 'registro_grado') {
            dialog.classList.remove('modal-xl', 'modal-lg');
            dialog.style.maxWidth = '98vw';
            dialog.style.margin = '10px auto';
        } else {
            dialog.style.maxWidth = '';
            dialog.style.margin = '';
            dialog.classList.add('modal-xl');
        }
    }

    modal.show();
}

async function cargarOfertasReporte() {
    const idAno = Number(document.getElementById('cmbRepAno').value);
    const cmb = document.getElementById('cmbRepOferta');
    cmb.innerHTML = '<option value="">Todos los grados / ofertas</option>';
    if (!idAno) return;

    const ofertas = await obtenerOfertasMatriculadasPorAnoReporte(idAno);
    ofertas.forEach(o => {
        const g = o.grados_tabla?.grado || '';
        const m = o.modalidades_tabla?.modalidad || '';
        const t = o.titulo_tabla?.titulo || o.titulo_tabla?.nombre || '';
        cmb.innerHTML += `<option value="${o.id_grado}|${o.id_modalidad}|${o.id_titulo}">${g} - ${m} - ${t}</option>`;
    });
}

async function ejecutarGeneracionReporte() {
    const id_ano = Number(document.getElementById('cmbRepAno').value);
    if (!id_ano) return mensajeAdvertencia('Debe seleccionar un Año Escolar.');

    const ofertaVal = document.getElementById('cmbRepOferta').value;
    const [id_grado, id_modalidad, id_titulo] = ofertaVal ? ofertaVal.split('|').map(Number) : [null, null, null];
    const id_seccion = Number(document.getElementById('cmbRepSeccion').value) || null;
    const area = document.getElementById('areaImpresionReporte');
    area.innerHTML = '<p class="text-center my-3">Cargando datos...</p>';

        try {
        let promesaDatos;
        if (tipoReporteActual === 'documentos_pendientes') {
            promesaDatos = obtenerDatosReporteDocumentosPendientes({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion });
        } else if (tipoReporteActual === 'registro_grado') {
            promesaDatos = obtenerDatosReporteRegistroGrado({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion });
        } else {
            promesaDatos = obtenerDatosReporteMatricula({ id_ano, id_grado, id_modalidad, id_titulo, id_seccion });
        }

        const [datos, centro] = await Promise.all([
            promesaDatos,
            obtenerEncabezadoCentroReporte()
        ]);

        const tituloRep = document.getElementById('tituloModalReporte').textContent;
        const anoTxt = document.getElementById('cmbRepAno').selectedOptions[0]?.text || '';
        const ofertaTxt = ofertaVal ? document.getElementById('cmbRepOferta').selectedOptions[0]?.text : 'Todos los grados y ofertas';
        const secTxt = id_seccion ? document.getElementById('cmbRepSeccion').selectedOptions[0]?.text : 'Todas';

        if (!datos.length) {
            const cabeceraVacia = armarCabeceraReporteHtml(centro, tituloRep, anoTxt, ofertaTxt, secTxt);
            area.innerHTML = `${cabeceraVacia}<p class="text-center text-muted my-3">No se encontraron registros con los filtros seleccionados.</p>`;
            return;
        }

        if (tipoReporteActual === 'listado_estudiantes') {
            area.innerHTML = renderListadoEstudiantesHtml(datos, centro, tituloRep, anoTxt);
        } else if (tipoReporteActual === 'documentos_pendientes') {
            area.innerHTML = renderDocumentosPendientesHtml(datos, centro, tituloRep, anoTxt);
        } else if (tipoReporteActual === 'estadistica_edades') {
            area.innerHTML = renderEstadisticaEdadesHtml(datos, centro, tituloRep, anoTxt, secTxt);
        } else if (tipoReporteActual === 'registro_grado') {
            area.innerHTML = renderRegistroGradoHtml(datos, centro, tituloRep, anoTxt);
        } else {
            const cabeceraHtml = armarCabeceraReporteHtml(centro, tituloRep, anoTxt, ofertaTxt, secTxt);
            if (tipoReporteActual === 'estadistica_sexo') area.innerHTML = cabeceraHtml + renderEstadisticaSexoHtml(datos);
            else if (tipoReporteActual === 'estadistica_nacionalidad') area.innerHTML = cabeceraHtml + renderEstadisticaNacionalidadHtml(datos);
        }


    } catch (e) {
        console.error(e);
        mensajeError('Error al generar el reporte.');
    }
}

function armarCabeceraReporteHtml(centro, titulo, ano, oferta, seccion) {
    const logoCentro = centro?.logo_centro_url || '';
    const logoMinerd = centro?.logo_minerd_url || '';

    const nombreCentro = centro?.nombre_centro || 'POLITÉCNICO';
    const eslogan = centro?.eslogan ? `<div style="font-size: 0.72rem; font-style: italic; color: #64748b;">"${centro.eslogan}"</div>` : '';
    const lineaGeo = [
        centro?.regional ? `Regional ${centro.regional}` : '',
        centro?.distrito ? `Distrito ${centro.distrito}` : '',
        centro?.codigo_centro ? `Código: ${centro.codigo_centro}` : ''
    ].filter(Boolean).join(' • ');

    const lugar = [centro?.municipio, centro?.provincia].filter(Boolean).join(', ');
    const lineaContacto = [
        centro?.direccion || '',
        lugar,
        centro?.telefono ? `Tel.: ${centro.telefono}` : ''
    ].filter(Boolean).join(' | ');

    return `
        <div class="encabezado-institucional" style="border-bottom: 2px solid #0d3b66; padding-bottom: 10px; margin-bottom: 14px;">
            <table style="width: 100%; border: none !important; border-collapse: collapse; margin-bottom: 8px;">
                <tr style="border: none !important;">
                    <td style="width: 95px; text-align: left; vertical-align: middle; border: none !important; padding: 0 !important;">
                       ${logoCentro ? `<img src="${logoCentro}" alt="Logo Centro" width="75" height="70" style="width: 75px; height: 70px; object-fit: contain;">` : ''}
                    </td>
                    <td style="text-align: center; vertical-align: middle; border: none !important; padding: 0 8px !important;">
                        <div style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.8px; color: #475569; text-transform: uppercase;">
                            Ministerio de Educación de la República Dominicana
                        </div>
                        <div style="font-size: 1.08rem; font-weight: 800; color: #0d3b66; text-transform: uppercase; line-height: 1.2; margin: 2px 0;">
                            ${nombreCentro}
                        </div>
                        ${eslogan}
                        ${lineaGeo ? `<div style="font-size: 0.78rem; font-weight: 600; color: #334155; margin-top: 2px;">${lineaGeo}</div>` : ''}
                        ${lineaContacto ? `<div style="font-size: 0.74rem; color: #64748b;">${lineaContacto}</div>` : ''}
                    </td>
                    <td style="width: 95px; text-align: right; vertical-align: middle; border: none !important; padding: 0 !important;">
                        ${logoMinerd ? `<img src="${logoMinerd}" alt="Logo MINERD" width="105" height="70" style="width: 105px; height: 70px; object-fit: contain;">` : ''}
                    </td>
                </tr>
            </table>

             <div style="background: #f1f5f9; border-left: 4px solid #0d3b66; border-radius: 4px; padding: 8px 12px; margin-top: 8px;">
                <div style="font-size: 0.92rem; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 4px;">
                    ${titulo}
                </div>
                <div style="font-size: 0.78rem; color: #334155; border-top: 1px solid #cbd5e1; padding-top: 4px;">
                    <strong>Año Escolar:</strong> ${ano} &nbsp;&nbsp;|&nbsp;&nbsp;
                    <strong>Oferta:</strong> ${oferta} &nbsp;&nbsp;|&nbsp;&nbsp;
                    <strong>Sección:</strong> ${seccion}
                </div>
            </div>

        </div>`;
}

function ordenarPorNumeroOAlfa(lista, obtenerOrden, obtenerNombre) {
    return [...lista].sort((a, b) => {
        const valA = obtenerOrden(a);
        const valB = obtenerOrden(b);
        const ordA = valA !== null && valA !== undefined && valA !== '' ? Number(valA) : null;
        const ordB = valB !== null && valB !== undefined && valB !== '' ? Number(valB) : null;

        // 1. Ambos tienen número de lista asignado -> ordenar numéricamente
        if (ordA !== null && ordB !== null && ordA !== ordB) {
            return ordA - ordB;
        }
        // 2. El que sí tiene número va primero que el que no tiene
        if (ordA !== null && ordB === null) return -1;
        if (ordA === null && ordB !== null) return 1;

        // 3. Si ninguno tiene número (o empatan), ordenar alfabéticamente
        return obtenerNombre(a).localeCompare(obtenerNombre(b), 'es', { sensitivity: 'base' });
    });
}

function renderListadoEstudiantesHtml(datos, centro, titulo, anoTxt) {
    // Agrupar por Oferta (Modalidad + Título) + Grado + Sección
    const grupos = new Map();
    datos.forEach(item => {
        const g = item.grados_tabla?.grado || 'Sin Grado';
        const m = item.modalidades_tabla?.modalidad || '';
        const t = item.titulo_tabla?.titulo || '';
        const s = item.secciones_tabla?.seccion || 'Sin Sección';
        const clave = `${g}|${m}|${t}|${s}`;

        if (!grupos.has(clave)) {
            grupos.set(clave, {
                oferta: [g, m, t].filter(Boolean).join(' - '),
                seccion: s,
                lista: []
            });
        }
        grupos.get(clave).lista.push(item);
    });

    const bloques = Array.from(grupos.values());

    return bloques.map((grupo, idxGrupo) => {
        const esUltimo = idxGrupo === bloques.length - 1;
        const estiloSalto = esUltimo ? '' : 'page-break-after: always; break-after: page; margin-bottom: 24px;';
        const cabecera = armarCabeceraReporteHtml(centro, titulo, anoTxt, grupo.oferta, grupo.seccion);

                const listaOrdenada = ordenarPorNumeroOAlfa(
            grupo.lista,
            item => item.numero_orden,
            item => {
                const e = item.estudiantes_tabla || {};
                return [e.primer_apellido, e.segundo_apellido, e.primer_nombre, e.segundo_nombre]
                    .filter(Boolean).join(' ');
            }
        );

        const filas = listaOrdenada.map((item, idx) => {
            const e = item.estudiantes_tabla || {};
            const apellidos = [e.primer_apellido, e.segundo_apellido].filter(Boolean).join(' ');
            const nombres = [e.primer_nombre, e.segundo_nombre].filter(Boolean).join(' ');
            const nombre = [apellidos, nombres].filter(Boolean).join(', ');
            const cond = item.condicion_academica_tabla?.condicion_academica || 'Activo';
            const obs = [item.fecha_novedad, item.motivo].filter(Boolean).join(' - ');
            return `<tr>
                <td class="text-center">${item.numero_orden ?? '-'}</td>
                <td class="text-center">${e.codigo_sigerd || ''}</td>
                <td>${nombre}</td>
                <td class="text-center">${(e.sexo || '').toUpperCase()}</td>
                <td class="text-center">${cond}</td>
                <td>${obs}</td>
            </tr>`;
        }).join('');

        return `
            <div class="bloque-reporte-curso" style="${estiloSalto}">
                ${cabecera}
                <table class="table table-sm table-bordered" style="font-size: 0.92rem;">
                    <thead class="table-light text-center">
                        <tr>
                            <th style="width: 45px;">No.</th>
                            <th style="width: 130px;">Código SIGERD</th>
                            <th>Nombre Completo</th>
                            <th style="width: 55px;">Sexo</th>
                            <th style="width: 115px;">Condición</th>
                            <th>Novedad / Motivo</th>
                        </tr>
                    </thead>
                    <tbody>${filas}</tbody>
                </table>
                <div class="text-end text-muted mt-1" style="font-size: 0.85rem;">Total estudiantes en esta sección: <strong>${grupo.lista.length}</strong></div>
            </div>`;
    }).join('');
}

function renderEstadisticaSexoHtml(datos) {
    const grupos = new Map();
    datos.forEach(item => {
        const clave = `${item.grados_tabla?.grado || ''} | ${item.titulo_tabla?.titulo || ''} | Sec. ${item.secciones_tabla?.seccion || ''}`;
        if (!grupos.has(clave)) grupos.set(clave, { f: 0, m: 0 });
        const sexo = (item.estudiantes_tabla?.sexo || '').trim().toUpperCase();
        if (sexo === 'F') grupos.get(clave).f++;
        else if (sexo === 'M') grupos.get(clave).m++;
    });

    let totF = 0, totM = 0;
    const filas = Array.from(grupos.entries()).map(([desc, c]) => {
        totF += c.f; totM += c.m;
        return `<tr><td>${desc}</td><td class="text-center">${c.f}</td><td class="text-center">${c.m}</td><td class="text-center fw-bold">${c.f + c.m}</td></tr>`;
    }).join('');

    return `<table class="table table-sm table-bordered" style="font-size: 0.85rem;">
        <thead class="table-light text-center"><tr><th class="text-start">Grado / Título / Sección</th><th>Hembras (F)</th><th>Varones (M)</th><th>Total</th></tr></thead>
        <tbody>${filas}</tbody>
        <tfoot class="table-light fw-bold text-center"><tr><td class="text-end">TOTAL GENERAL</td><td>${totF}</td><td>${totM}</td><td>${totF + totM}</td></tr></tfoot>
    </table>`;
}

function renderEstadisticaNacionalidadHtml(datos) {
    // 1. Agrupar por Grado / Título / Sección
    const cursos = new Map();

    datos.forEach(item => {
        const grado = item.grados_tabla?.grado || '';
        const titulo = item.titulo_tabla?.titulo || item.modalidades_tabla?.modalidad || '';
        const seccion = item.secciones_tabla?.seccion || '';
        const claveCurso = `${grado} - ${titulo} - Sección ${seccion}`;

        if (!cursos.has(claveCurso)) {
            cursos.set(claveCurso, {
                nacionalidades: new Map(),
                subTotalF: 0,
                subTotalM: 0
            });
        }

        const cursoObj = cursos.get(claveCurso);
        const nac = item.estudiantes_tabla?.nacionalidad_tabla?.nacionalidad || 'Sin especificar';
        const sexo = (item.estudiantes_tabla?.sexo || '').trim().toUpperCase();

        if (!cursoObj.nacionalidades.has(nac)) {
            cursoObj.nacionalidades.set(nac, { f: 0, m: 0 });
        }

        const conteoNac = cursoObj.nacionalidades.get(nac);
        if (sexo === 'F') {
            conteoNac.f++;
            cursoObj.subTotalF++;
        } else if (sexo === 'M') {
            conteoNac.m++;
            cursoObj.subTotalM++;
        }
    });

    let granTotalF = 0;
    let granTotalM = 0;
    let cuerpoHtml = '';

    // 2. Construir filas: Fila resumen del Grado/Sección (con sus totales) -> Filas de Nacionalidad
    cursos.forEach((cursoObj, nombreCurso) => {
        granTotalF += cursoObj.subTotalF;
        granTotalM += cursoObj.subTotalM;

        cuerpoHtml += `
            <tr class="fila-total-curso fw-bold" style="background-color: #e2e8f0;">
                <td style="background-color: #e2e8f0;">${nombreCurso}</td>
                <td class="text-center" style="background-color: #e2e8f0;">${cursoObj.subTotalF}</td>
                <td class="text-center" style="background-color: #e2e8f0;">${cursoObj.subTotalM}</td>
                <td class="text-center" style="background-color: #e2e8f0;">${cursoObj.subTotalF + cursoObj.subTotalM}</td>
            </tr>`;

        const nacsOrdenadas = Array.from(cursoObj.nacionalidades.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        nacsOrdenadas.forEach(([nac, conteo]) => {
            cuerpoHtml += `
                <tr>
                    <td style="padding-left: 24px;">${nac}</td>
                    <td class="text-center">${conteo.f}</td>
                    <td class="text-center">${conteo.m}</td>
                    <td class="text-center">${conteo.f + conteo.m}</td>
                </tr>`;
        });
    });

    return `
        <table class="table table-sm table-bordered" style="font-size: 0.85rem;">
            <thead class="table-light text-center">
                <tr>
                    <th class="text-start" style="background-color: #f1f5f9;">Grado / Sección / Nacionalidad</th>
                    <th style="width: 120px; background-color: #f1f5f9;">Femenino</th>
                    <th style="width: 120px; background-color: #f1f5f9;">Masculino</th>
                    <th style="width: 120px; background-color: #f1f5f9;">Total</th>
                </tr>
            </thead>
            <tbody>${cuerpoHtml}</tbody>
            <tfoot class="table-light fw-bold text-center">
                <tr>
                    <td class="text-end" style="background-color: #f1f5f9;">TOTAL GENERAL</td>
                    <td style="background-color: #f1f5f9;">${granTotalF}</td>
                    <td style="background-color: #f1f5f9;">${granTotalM}</td>
                    <td style="background-color: #f1f5f9;">${granTotalF + granTotalM}</td>
                </tr>
            </tfoot>
        </table>`;
}

function validarContenidoReporteListo() {
    const area = document.getElementById('areaImpresionReporte');
    if (!area.querySelector('table')) {
        mensajeAdvertencia('Primero seleccione los filtros y pulse "Generar" para cargar el reporte.');
        return false;
    }
    return true;
}

function imprimirReporteModal() {
    if (!validarContenidoReporteListo()) return;

    const contenido = document.getElementById('areaImpresionReporte').innerHTML;
    const tamanoHoja = (tipoReporteActual === 'registro_grado') ? 'legal landscape' : 'letter portrait';
    const ventana = window.open('', '_blank', 'width=980,height=720');

    ventana.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Vista de Impresión - Politécnico</title>
            <link rel="stylesheet" href="css/bootstrap.min.css">
            <link rel="stylesheet" href="css/bootstrap-icons.css">
           
            <style>
                body { background: #f4f6f9; color: #000000; font-family: 'Inter', Arial, sans-serif; margin: 0; padding: 20px; }
                .barra-impresion {
                    background: #ffffff; border-radius: 10px; padding: 10px 18px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); border: 1px solid #e2e8f0;
                    display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px;
                }
                .btn-elegante {
                    border: none; border-radius: 7px; padding: 7px 16px; font-size: 0.85rem;
                    font-weight: 600; display: inline-flex; align-items: center; gap: 6px;
                    transition: all 0.2s ease; cursor: pointer;
                }
                .btn-imp { background: linear-gradient(135deg, #0d6efd, #0a58ca); color: #fff; box-shadow: 0 2px 6px rgba(13, 110, 253, 0.3); }
                .btn-imp:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(13, 110, 253, 0.4); }
                .btn-cer { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
                .btn-cer:hover { background: #e2e8f0; color: #1e293b; }
                .hoja-papel { background: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
                table { width: 100% !important; border-collapse: collapse !important; }
                th, td { border: 1px solid #333333 !important; padding: 4px 6px !important; color: #000000 !important; }
                tr { page-break-inside: avoid; }
               
                @media print {

                    .tabla-registro-grado {
                        min-width: 0 !important;
                        font-size: 0.56rem !important;
                        line-height: 1.08 !important;
                    }


                    .tabla-registro-grado th,
                    .tabla-registro-grado td {
                        padding: 1.5px 2.5px !important;
                    }

                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    body { background: #ffffff !important; padding: 0 !important; }
                    .no-print { display: none !important; }
                    .hoja-papel { box-shadow: none !important; padding: 0 !important; border-radius: 0 !important; }

                   @page {
                        size: ${tamanoHoja};
                        margin: 6mm 8mm;
                    }


                    /* Compactación calibrada para 41+ filas en hoja Carta (11 pulgadas) */
                    .encabezado-institucional {
                        padding-bottom: 4px !important;
                        margin-bottom: 5px !important;
                    }
                    .encabezado-institucional img {
                        height: 46px !important;
                        width: auto !important;
                    }
                    table {
                        font-size: 0.78rem !important;
                        line-height: 1.15 !important;
                    }
                    th, td {
                        padding: 2px 5px !important;
                    }
                }


            </style>
        </head>
        <body>
            <div class="no-print barra-impresion">
                <span class="fw-semibold text-secondary small"><i class="bi bi-file-earmark-text me-1"></i> Vista previa de impresión</span>
                <div class="d-flex gap-2">
                    <button onclick="window.print()" class="btn-elegante btn-imp"><i class="bi bi-printer-fill"></i> Imprimir</button>
                    <button onclick="window.close()" class="btn-elegante btn-cer"><i class="bi bi-x-lg"></i> Cerrar</button>
                </div>
            </div>
            <div class="hoja-papel">${contenido}</div>
            <script>setTimeout(function() { window.focus(); window.print(); }, 450);<\/script>
        </body>
        </html>
    `);
    ventana.document.close();
}


function exportarReporteExcel() {
    if (!validarContenidoReporteListo()) return;

    const clon = document.getElementById('areaImpresionReporte').cloneNode(true);
    clon.querySelectorAll('img').forEach(img => img.remove());

    const contenido = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://w3.org">
        <head>
            <meta charset="utf-8">
            <style>
                table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 10pt; }
                th, td { border: 1px solid #333333; padding: 4px 6px; mso-number-format: "\\@"; }
                .encabezado-institucional table, .encabezado-institucional td { border: none !important; text-align: center; font-weight: bold; }
            </style>
        </head>
        <body>${clon.innerHTML}</body>
        </html>`;

    const blob = new Blob(['\uFEFF', contenido], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    descargarArchivoBlob(blob, `${tipoReporteActual || 'reporte'}.xls`);
}


function exportarReporteWord() {
    if (!validarContenidoReporteListo()) return;

    let orientacion = '8.5in 11.0in;';
    let margenWord = '0.45in 0.45in 0.45in 0.45in;';
    let fuenteTablaWord = '9pt';
    let paddingCeldaWord = '3px 5px';

    if (tipoReporteActual === 'registro_grado') {
        orientacion = '14.0in 8.5in; mso-page-orientation: landscape;';
        margenWord = '0.25in 0.25in 0.25in 0.25in;';
        fuenteTablaWord = '7pt';
        paddingCeldaWord = '2px 3px';
    } else if (tipoReporteActual === 'estadistica_nacionalidad') {
        orientacion = '11.0in 8.5in; mso-page-orientation: landscape;';
    }

    const contenido = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://w3.org">
        <head>
            <meta charset="utf-8">
            <style>
                @page WordSection1 {
                    size: ${orientacion}
                    margin: ${margenWord}
                    mso-header-margin: 0.20in;
                    mso-footer-margin: 0.20in;
                }
                div.WordSection1 { page: WordSection1; }
                body { font-family: Arial, sans-serif; font-size: 10pt; margin: 0; }
                table { border-collapse: collapse; width: 100%; table-layout: fixed; }
                th, td { border: 1px solid #333333; padding: ${paddingCeldaWord}; font-size: ${fuenteTablaWord}; word-wrap: break-word; }
                .encabezado-institucional table, .encabezado-institucional td { border: none !important; }
            </style>
        </head>
        <body>
            <div class="WordSection1">
                ${document.getElementById('areaImpresionReporte').innerHTML}
            </div>
        </body>
        </html>`;

    const blob = new Blob(['\uFEFF', contenido], { type: 'application/msword;charset=utf-8' });
    descargarArchivoBlob(blob, `${tipoReporteActual || 'reporte'}.doc`);
}

function descargarArchivoBlob(blob, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(a.href);
}

//Reporte de edades

function obtenerAnoReferenciaEscolar(anoTxt) {
    // Busca todos los años de 4 dígitos en "2016-2017" y toma el último (2017)
    const coincidencias = String(anoTxt || '').match(/\d{4}/g);
    if (coincidencias && coincidencias.length > 0) {
        return Number(coincidencias[coincidencias.length - 1]);
    }
    return new Date().getFullYear();
}

function calcularEdadAnios(fechaNacStr, anoReferencia = null) {
    if (!fechaNacStr) return null;
    const nac = new Date(fechaNacStr + 'T00:00:00');
    if (isNaN(nac.getTime())) return null;

    if (anoReferencia) {
        // Edad cumplida durante el año final del período escolar (ej. 2017 - 2003 = 14)
        return anoReferencia - nac.getFullYear();
    }

    const hoy = new Date();
    let edad = hoy.getFullYear() - nac.getFullYear();
    const mes = hoy.getMonth() - nac.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nac.getDate())) edad--;
    return edad;
}


function agruparDatosEdades(datos, anoReferencia) {
    const grupos = new Map();

    datos.forEach(reg => {
        const est = reg.estudiantes_tabla;
        const edad = calcularEdadAnios(est?.fecha_nacimiento, anoReferencia);
        if (edad === null || edad < 0) return;

        const sexo = (est?.sexo || '').toUpperCase().startsWith('F') ? 'F' : 'M';
        const idMod = reg.modalidades_tabla?.id_modalidad || 0;
        const idTit = reg.titulo_tabla?.id_titulo || 0;
        const idGrado = reg.grados_tabla?.id_grado || 0;

        const mod = reg.modalidades_tabla?.modalidad || '';
        const tit = reg.titulo_tabla?.titulo || '';
        const grado = reg.grados_tabla?.grado || '';
        const sec = reg.secciones_tabla?.seccion || 'S/S';

        const claveGrupo = `${idMod}_${idTit}_${idGrado}`;
        if (!grupos.has(claveGrupo)) {
            grupos.set(claveGrupo, {
                modalidad: mod, titulo: tit, grado: grado,
                edadesSet: new Set(), secciones: new Map(),
                totalesGrado: { M: {}, F: {}, totalM: 0, totalF: 0 }
            });
        }

        const g = grupos.get(claveGrupo);
        g.edadesSet.add(edad);

        if (!g.secciones.has(sec)) {
            g.secciones.set(sec, { M: {}, F: {}, totalM: 0, totalF: 0 });
        }
        const s = g.secciones.get(sec);

        s[sexo][edad] = (s[sexo][edad] || 0) + 1;
        g.totalesGrado[sexo][edad] = (g.totalesGrado[sexo][edad] || 0) + 1;
        if (sexo === 'M') { s.totalM++; g.totalesGrado.totalM++; }
        else { s.totalF++; g.totalesGrado.totalF++; }
    });

    return Array.from(grupos.values());
}

function renderEstadisticaEdadesHtml(datos, centro, tituloRep, anoTxt, secTxt = 'Todas') {
    const anoReferencia = obtenerAnoReferenciaEscolar(anoTxt);
    const grupos = agruparDatosEdades(datos, anoReferencia);
    if (!grupos.length) return '<p class="text-center text-muted my-3">Sin fechas de nacimiento válidas.</p>';

    return grupos.map((g, idx) => {
        const edades = Array.from(g.edadesSet).sort((a, b) => a - b);
        const areaTxt = g.titulo && g.titulo !== g.modalidad ? `${g.modalidad} - ${g.titulo}` : g.modalidad;
        const cabecera = armarCabeceraReporteHtml(centro, tituloRep, anoTxt, `${g.grado} | ${areaTxt}`, secTxt);
        const salto = idx > 0 ? 'style="page-break-before: always; margin-top: 24px;"' : '';

        const filasSecciones = Array.from(g.secciones.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([sec, s]) => {
                const celM = edades.map(e => `<td>${s.M[e] || ''}</td>`).join('');
                const celF = edades.map(e => `<td>${s.F[e] || ''}</td>`).join('');
                const celTot = edades.map(e => `<td class="fw-bold">${(s.M[e] || 0) + (s.F[e] || 0) || ''}</td>`).join('');
                return `
                    <tr><td rowspan="2" class="align-middle fw-bold">${sec}</td><td>M</td>${celM}<td class="fw-bold">${s.totalM}</td></tr>
                    <tr><td>F</td>${celF}<td class="fw-bold">${s.totalF}</td></tr>
                    <tr class="table-secondary fw-bold"><td colspan="2">Total Sección ${sec}</td>${celTot}<td>${s.totalM + s.totalF}</td></tr>`;
            }).join('');

        const celGrado = edades.map(e => `<td>${(g.totalesGrado.M[e] || 0) + (g.totalesGrado.F[e] || 0)}</td>`).join('');
        const totalGeneral = g.totalesGrado.totalM + g.totalesGrado.totalF;

        return `
            <div class="bloque-reporte-edades" ${salto}>
                ${cabecera}
                <table class="table table-bordered table-sm text-center align-middle" style="font-size: 0.78rem;">
                    <thead class="table-dark">
                        <tr><th>Sección</th><th>Sexo</th>${edades.map(e => `<th>${e}</th>`).join('')}<th>Total</th></tr>
                    </thead>
                    <tbody>${filasSecciones}</tbody>
                    <tfoot>
                        <tr class="table-primary fw-bold">
                            <td colspan="2">Total Grado (${g.grado})</td>${celGrado}<td>${totalGeneral}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>`;
    }).join('');
}

function renderDocumentosPendientesHtml(datos, centro, titulo, anoTxt, catalogoDocsObligatorios = []) {
    const grupos = new Map();

    // Asegurar solo documentos obligatorios activos del catálogo
    const obligatoriosCatalogo = catalogoDocsObligatorios.filter(d => d.obligatorio === true && d.activo !== false);

    datos.forEach(item => {
        const g = item.grados_tabla?.grado || 'Sin Grado';
        const m = item.modalidades_tabla?.modalidad || '';
        const t = item.titulo_tabla?.titulo || '';
        const s = item.secciones_tabla?.seccion || 'Sin Sección';
        const claveCurso = `${g}|${m}|${t}|${s}`;

        const e = item.estudiantes_tabla || {};
        const docsEstudiante = e.documentos_depositados_tabla || [];

        const docsObligPendientes = [];

        // 1. Revisar documentos obligatorios según el catálogo completo
        if (obligatoriosCatalogo.length > 0) {
            obligatoriosCatalogo.forEach(catDoc => {
                const reg = docsEstudiante.find(d => d.id_documento === catDoc.id_documento);
                
                // Es pendiente si no existe registro o si existe con pendiente === true
                if (!reg || reg.pendiente === true) {
                    docsObligPendientes.push({
                        nombre_documento: catDoc.nombre_documento,
                        observacion: reg?.observacion || ''
                    });
                }
            });
        } else {
            // Respaldo por si no se pasa el catálogo en la llamada
            docsEstudiante.forEach(doc => {
                if (doc.pendiente && doc.catalogo_documentos_tabla?.obligatorio === true) {
                    docsObligPendientes.push({
                        nombre_documento: doc.catalogo_documentos_tabla?.nombre_documento || 'Documento',
                        observacion: doc.observacion || ''
                    });
                }
            });
        }

        if (!docsObligPendientes.length) return;

        if (!grupos.has(claveCurso)) {
            grupos.set(claveCurso, {
                oferta: [g, m, t].filter(Boolean).join(' - '),
                seccion: s,
                columnasDocs: new Map(),
                estudiantes: []
            });
        }

        const grupo = grupos.get(claveCurso);
        const apellidos = [e.primer_apellido, e.segundo_apellido].filter(Boolean).join(' ');
        const nombres = [e.primer_nombre, e.segundo_nombre].filter(Boolean).join(' ');
        const nombreCompleto = [apellidos, nombres].filter(Boolean).join(', ');

        const pendientesIds = new Set();
        const observaciones = [];

        docsObligPendientes.forEach(doc => {
            const nomDoc = (doc.nombre_documento || 'Documento').trim();
            const claveDoc = nomDoc.toLowerCase();
            grupo.columnasDocs.set(claveDoc, nomDoc);
            pendientesIds.add(claveDoc);
            if (doc.observacion) observaciones.push(`${nomDoc}: ${doc.observacion}`);
        });

        grupo.estudiantes.push({
            noOrden: item.numero_orden,
            sigerd: e.codigo_sigerd || '',
            nombre: nombreCompleto,
            pendientesIds,
            observacion: observaciones.join(' | ')
        });
    });

    const bloques = Array.from(grupos.values()).filter(b => b.estudiantes.length > 0);
    if (!bloques.length) {
        return `${armarCabeceraReporteHtml(centro, titulo, anoTxt, 'Filtros seleccionados', '')}
                <p class="text-center text-success fw-semibold my-4">No hay estudiantes con documentos obligatorios pendientes.</p>`;
    }

    return bloques.map((grupo, idxGrupo) => {
        const esUltimo = idxGrupo === bloques.length - 1;
        const estiloSalto = esUltimo ? '' : 'page-break-after: always; break-after: page; margin-bottom: 24px;';
        const cabecera = armarCabeceraReporteHtml(centro, titulo, anoTxt, grupo.oferta, grupo.seccion);

        const listaCols = Array.from(grupo.columnasDocs.entries())
        .sort((a, b) => a[1].localeCompare(b[1], 'es'));

        const estudiantesOrdenados = ordenarPorNumeroOAlfa(
            grupo.estudiantes,
            est => est.noOrden,
            est => est.nombre
        );

        const thDocumentos = listaCols.map(([, nomDoc]) =>
            `<th style="width: 110px; font-size: 0.76rem; line-height: 1.1;">${nomDoc}</th>`
        ).join('');

        const filasHtml = estudiantesOrdenados.map((est, idx) => {
            const celdasDocs = listaCols.map(([idDoc]) => {
                const falta = est.pendientesIds.has(idDoc);
                return `<td class="text-center fw-bold ${falta ? 'text-danger' : ''}">${falta ? '✗' : ''}</td>`;
            }).join('');

            return `
                <tr>
                    <td class="text-center">${est.noOrden || idx + 1}</td>
                    <td class="text-center">${est.sigerd}</td>
                    <td>${est.nombre}</td>
                    ${celdasDocs}
                    <td class="text-center fw-bold">${est.pendientesIds.size}</td>
                    <td class="small">${est.observacion}</td>
                </tr>`;
        }).join('');

        return `
            <div class="bloque-reporte-curso" style="${estiloSalto}">
                ${cabecera}
                <table class="table table-sm table-bordered align-middle" style="font-size: 0.82rem;">
                    <thead class="table-light text-center">
                        <tr>
                            <th style="width: 42px;">No.</th>
                            <th style="width: 115px;">Código SIGERD</th>
                            <th>Estudiante</th>
                            ${thDocumentos}
                            <th style="width: 55px;">Faltan</th>
                            <th>Observación</th>
                        </tr>
                    </thead>
                    <tbody>${filasHtml}</tbody>
                </table>
                <div class="small text-end text-muted mt-1">
                    Estudiantes con documentos obligatorios pendientes: <strong>${estudiantesOrdenados.length}</strong>
                </div>
            </div>`;
    }).join('');
}


function renderRegistroGradoHtml(datos, centro, titulo, anoTxt) {
    const anoRef = obtenerAnoReferenciaEscolar(anoTxt);
    const grupos = new Map();

    datos.forEach(item => {
        const g = item.grados_tabla?.grado || 'Sin Grado';
        const m = item.modalidades_tabla?.modalidad || '';
        const t = item.titulo_tabla?.titulo || '';
        const s = item.secciones_tabla?.seccion || 'Sin Sección';
        const clave = `${g}|${m}|${t}|${s}`;

        if (!grupos.has(clave)) {
            grupos.set(clave, { oferta: [g, m, t].filter(Boolean).join(' - '), seccion: s, lista: [] });
        }
        grupos.get(clave).lista.push(item);
    });

    const fmtTel = tel => {
        const d = String(tel || '').replace(/\D/g, '');
        return d.length === 10 ? d.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3') : (tel || '');
    };
    const fmtNombreTutor = t => t ? [t.primer_nombre, t.segundo_nombre, t.primer_apellido, t.segundo_apellido].filter(Boolean).join(' ') : '';

    return Array.from(grupos.values()).map((grupo, idxGrupo, arr) => {
        const estiloSalto = idxGrupo === arr.length - 1 ? '' : 'page-break-after: always; break-after: page; margin-bottom: 24px;';
        const cabecera = armarCabeceraReporteHtml(centro, titulo, anoTxt, grupo.oferta, grupo.seccion);
        const listaOrdenada = ordenarPorNumeroOAlfa(
            grupo.lista,
            item => item.numero_orden,
            item => {
                const e = item.estudiantes_tabla || {};
                return [e.primer_apellido, e.segundo_apellido, e.primer_nombre, e.segundo_nombre].filter(Boolean).join(' ');
            }
        );

            const filas = listaOrdenada.map((item, idx) => {
            const e = item.estudiantes_tabla || {};
            const apellidos = [e.primer_apellido, e.segundo_apellido].filter(Boolean).join(' ');
            const nombres = [e.primer_nombre, e.segundo_nombre].filter(Boolean).join(' ');
            const nombreEst = [apellidos, nombres].filter(Boolean).join(', ');
            const fNac = e.fecha_nacimiento ? e.fecha_nacimiento.split('-').reverse().join('/') : '';
            const edad = calcularEdadAnios(e.fecha_nacimiento, anoRef) ?? '';
            const cedula = e.cedula ? e.cedula.replace(/(\d{3})(\d{7})(\d{1})/, '$1-$2-$3') : (e.pasaporte || '');

            // Tutores y Dirección
            const tuts = item.tutores_lista || [];
            const relPadre = tuts.find(x => (x.parentesco_tabla?.parentesco || '').toLowerCase().includes('padre'));
            const relMadre = tuts.find(x => (x.parentesco_tabla?.parentesco || '').toLowerCase().includes('madre'));
            const relTutor = tuts.find(x => x.es_tutor_legal && x !== relPadre && x !== relMadre)
                || tuts.find(x => x !== relPadre && x !== relMadre);
            const relDir = tuts.find(x => x.es_contacto_principal) || relMadre || relPadre || tuts[0];
            const td = relDir?.tutores_tabla;
            const direccion = td ? [
                td.calle ? `Calle ${td.calle}` : '',
                td.no_casa ? `No. ${td.no_casa}` : '',
                td.sectores_tabla?.sector || td.barrio || '',
                td.municipios_tabla?.municipio || ''
            ].filter(Boolean).join('. ') : '';

            // Salud (SI / NO + Otro)
            const enfs = item.enfermedades_lista || [];
            const tieneEnf = clave => enfs.some(x => (x.enfermedades_tabla?.enfermedad || '').toLowerCase().includes(clave));
            const otrasMarcadas = enfs
                .filter(x => !['alerg', 'asma', 'hepatitis', 'falcemia'].some(k => (x.enfermedades_tabla?.enfermedad || '').toLowerCase().includes(k)))
                .map(x => [x.enfermedades_tabla?.enfermedad, x.observacion].filter(Boolean).join(': '));
            const otroSalud = [e.otras_enfermedades, ...otrasMarcadas].filter(Boolean).join('; ');

            return `<tr>
                <td class="text-center">${item.numero_orden || idx + 1}</td>
                <td>${nombreEst}</td>
                <td class="text-center">${(e.sexo || '').toUpperCase()}</td>
                <td class="text-center">${fNac}</td>
                <td class="text-center">${e.libro || ''}</td>
                <td class="text-center">${e.folio || ''}</td>
                <td class="text-center">${edad}</td>
                <td class="text-center" style="white-space:nowrap;">${cedula}</td>
                <td>${direccion}</td>
                <td class="text-center">${tieneEnf('alerg') ? 'SI' : 'NO'}</td>
                <td class="text-center">${tieneEnf('asma') ? 'SI' : 'NO'}</td>
                <td class="text-center">${tieneEnf('hepatitis') ? 'SI' : 'NO'}</td>
                <td class="text-center">${tieneEnf('falcemia') ? 'SI' : 'NO'}</td>
                <td>${otroSalud}</td>
                <td>${fmtNombreTutor(relPadre?.tutores_tabla)}</td>
                <td style="white-space:nowrap;">${fmtTel(relPadre?.tutores_tabla?.telefono_celular)}</td>
                <td>${fmtNombreTutor(relMadre?.tutores_tabla)}</td>
                <td style="white-space:nowrap;">${fmtTel(relMadre?.tutores_tabla?.telefono_celular)}</td>
                <td>${fmtNombreTutor(relTutor?.tutores_tabla)}</td>
                <td style="white-space:nowrap;">${fmtTel(relTutor?.tutores_tabla?.telefono_celular)}</td>
                <td class="fw-semibold">${item.condicion_anterior_resuelta}</td>
            </tr>`;
        }).join('');

        return `
            <div class="bloque-reporte-curso" style="${estiloSalto}">
                ${cabecera}
                <div class="table-responsive">
                    <table class="table table-sm table-bordered align-middle tabla-registro-grado" style="width: 100%; min-width: 1880px; table-layout: fixed; font-size: 0.72rem; line-height: 1.15; word-wrap: break-word;">
                        <thead class="table-light text-center">
                            <tr>
                                <th style="width: 2.2%;">No</th>
                                <th style="width: 10.5%;">Nombre</th>
                                <th style="width: 2.3%;">Sexo</th>
                                <th style="width: 5.0%;">Fecha Nac.</th>
                                <th style="width: 3.4%;">Libro</th>
                                <th style="width: 3.0%;">Folio</th>
                                <th style="width: 2.4%;">Edad</th>
                                <th style="width: 6.4%;">Cédula</th>
                                <th style="width: 11.5%;">Dirección</th>
                                <th style="width: 2.8%;">Alér.</th>
                                <th style="width: 2.6%;">Asma</th>
                                <th style="width: 3.0%;">Hep.</th>
                                <th style="width: 2.8%;">Falc.</th>
                                <th style="width: 5.2%;">Otro</th>
                                <th style="width: 8.8%;">Nombre Padre</th>
                                <th style="width: 5.8%;">Cel. Padre</th>
                                <th style="width: 8.8%;">Nombre Madre</th>
                                <th style="width: 5.8%;">Cel. Madre</th>
                                <th style="width: 8.5%;">Nombre Tutor</th>
                                <th style="width: 5.8%;">Cel. Tutor</th>
                                <th style="width: 5.4%;">Cond. Final Ant.</th>
                            </tr>
                        </thead>
                        <tbody>${filas}</tbody>
                    </table>
                </div>
            </div>`;
    }).join('');
}




window.abrirModalReporte = abrirModalReporte;
window.imprimirReporteModal = imprimirReporteModal;
window.exportarReporteExcel = exportarReporteExcel;
window.exportarReporteWord = exportarReporteWord;
