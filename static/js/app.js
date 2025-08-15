// Este script maneja toda la lógica del frontend para la aplicación.
// Se encarga de cargar datos, manejar eventos de los botones y gestionar los modales.

document.addEventListener('DOMContentLoaded', () => {
    // Determina la página actual para cargar el contenido y los eventos correctos.
    const currentPage = window.location.pathname;

    if (currentPage === '/' || currentPage === '/dashboard') {
        cargarResumenDashboard();
        cargarActivos('dashboard');
        
        const searchInput = document.getElementById('search-input');
        const searchButton = document.getElementById('search-button');
        const showAllButton = document.getElementById('show-all-button');
        
        if (searchButton && searchInput) {
            searchButton.addEventListener('click', () => {
                cargarActivos('dashboard', searchInput.value);
            });
        }
        if (showAllButton) {
            showAllButton.addEventListener('click', () => {
                cargarActivos('dashboard', '');
                searchInput.value = '';
            });
        }
    } else if (currentPage === '/activos') {
        cargarActivos('activos');
        handleActivosActions();
        handleActivoModal();
    } else if (currentPage === '/responsables') {
        cargarResponsables();
        handleResponsablesActions();
        handleResponsableModal();
    } else if (currentPage === '/ubicaciones') {
        cargarUbicaciones();
        handleUbicacionesActions();
        handleUbicacionModal();
    }
});

// Carga el resumen de los activos para el dashboard.
async function cargarResumenDashboard() {
    try {
        const response = await fetch('/api/dashboard/summary');
        const summary = await response.json();
        
        if (response.ok) {
            document.getElementById('total-activos').innerText = summary.total_activos;
            document.getElementById('activos-operativos').innerText = summary.activos_operativos;
            document.getElementById('activos-mantenimiento').innerText = summary.activos_mantenimiento;
            document.getElementById('valor-total-activos').innerText = `$${summary.valor_total.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        } else {
            console.error('Error al cargar el resumen:', summary.error);
            document.getElementById('total-activos').innerText = '0';
            document.getElementById('activos-operativos').innerText = '0';
            document.getElementById('activos-mantenimiento').innerText = '0';
            document.getElementById('valor-total-activos').innerText = '$0.00';
        }
    } catch (error) {
        console.error('Error de red al cargar el resumen del dashboard:', error);
        document.getElementById('total-activos').innerText = '0';
        document.getElementById('activos-operativos').innerText = '0';
        document.getElementById('activos-mantenimiento').innerText = '0';
        document.getElementById('valor-total-activos').innerText = '$0.00';
    }
}

// Carga la lista de activos en la tabla, adaptando el contenido según la página.
async function cargarActivos(pageType, searchTerm = '') {
    try {
        const response = await fetch(`/api/activos?search=${searchTerm}`);
        const activos = await response.json();
        
        const tbody = document.querySelector('#lista-activos tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        if (response.ok && Array.isArray(activos)) {
            if (activos.length > 0) {
                activos.forEach(activo => {
                    const tr = document.createElement('tr');
                    let content = `
                        <td>${activo.id_activo}</td>
                        <td>${activo.nombre_activo}</td>
                        <td>${activo.numero_placa}</td>
                        <td>${activo.numero_serie}</td>
                        <td>${activo.marca || 'N/A'}</td>
                        <td>${activo.modelo || 'N/A'}</td>
                        <td>${activo.estado}</td>
                        <td>${activo.responsable || 'N/A'}</td>
                        <td>${activo.ubicacion || 'N/A'}</td>
                    `;
                    
                    if (pageType === 'activos') {
                        content += `
                            <td>
                                <button class="btn btn-sm btn-warning edit-btn" data-id="${activo.id_activo}" data-bs-toggle="modal" data-bs-target="#activoModal">Editar</button>
                                <button class="btn btn-sm btn-danger delete-btn" data-id="${activo.id_activo}">Eliminar</button>
                            </td>
                        `;
                    }
                    
                    tr.innerHTML = content;
                    tbody.appendChild(tr);
                });
            } else {
                const colspan = pageType === 'activos' ? 10 : 10;
                const tr = document.createElement('tr');
                tr.innerHTML = `<td colspan="${colspan}" class="text-center">No hay activos registrados.</td>`;
                tbody.appendChild(tr);
            }
        } else {
            const colspan = pageType === 'activos' ? 10 : 10;
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="${colspan}" class="text-center text-danger">Error: No se pudieron cargar los activos.</td>`;
            tbody.appendChild(tr);
        }
    } catch (error) {
        console.error('Error al cargar la lista de activos:', error);
        const tbody = document.querySelector('#lista-activos tbody');
        if (tbody) {
            const colspan = pageType === 'activos' ? 10 : 10;
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="${colspan}" class="text-center text-danger">Error de red: ${error.message}. Por favor, revisa la conexión con el servidor.</td>`;
            tbody.appendChild(tr);
        }
    }
}

// Carga la lista de responsables en su respectiva tabla.
async function cargarResponsables() {
    try {
        const response = await fetch('/api/responsables');
        const responsables = await response.json();
        const tbody = document.querySelector('#lista-responsables tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        if (response.ok && Array.isArray(responsables) && responsables.length > 0) {
            responsables.forEach(r => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${r.id_responsable}</td>
                    <td>${r.nombre_completo}</td>
                    <td>${r.documento || 'N/A'}</td>
                    <td>${r.telefono || 'N/A'}</td>
                    <td>${r.contacto_email || 'N/A'}</td>
                    <td>
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${r.id_responsable}" data-bs-toggle="modal" data-bs-target="#responsableModal">Editar</button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${r.id_responsable}">Eliminar</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } else {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="6" class="text-center">No hay responsables registrados.</td>';
            tbody.appendChild(tr);
        }
    } catch (error) {
        console.error('Error al cargar los responsables:', error);
        const tbody = document.querySelector('#lista-responsables tbody');
        if (tbody) {
            tbody.innerHTML = '<td colspan="6" class="text-center text-danger">Error al cargar datos.</td>';
        }
    }
}

// Carga la lista de ubicaciones en su respectiva tabla.
async function cargarUbicaciones() {
    try {
        const response = await fetch('/api/ubicaciones');
        const ubicaciones = await response.json();
        const tbody = document.querySelector('#lista-ubicaciones tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        if (response.ok && Array.isArray(ubicaciones) && ubicaciones.length > 0) {
            ubicaciones.forEach(u => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${u.id_ubicacion}</td>
                    <td>${u.nombre_ubicacion}</td>
                    <td>${u.descripcion || 'N/A'}</td>
                    <td>
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${u.id_ubicacion}" data-bs-toggle="modal" data-bs-target="#ubicacionModal">Editar</button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${u.id_ubicacion}">Eliminar</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } else {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="4" class="text-center">No hay ubicaciones registradas.</td>';
            tbody.appendChild(tr);
        }
    } catch (error) {
        console.error('Error al cargar las ubicaciones:', error);
        const tbody = document.querySelector('#lista-ubicaciones tbody');
        if (tbody) {
            tbody.innerHTML = '<td colspan="4" class="text-center text-danger">Error al cargar datos.</td>';
        }
    }
}

// Asigna los eventos de click para los botones de eliminar en la tabla de activos.
function handleActivosActions() {
    document.getElementById('lista-activos').addEventListener('click', async (event) => {
        if (event.target.classList.contains('delete-btn')) {
            const activoId = event.target.getAttribute('data-id');
            if (confirm(`¿Estás seguro de que quieres eliminar el activo con ID ${activoId}?`)) {
                await deleteActivo(activoId);
            }
        }
    });
}

// Asigna los eventos de click para los botones de eliminar en la tabla de responsables.
function handleResponsablesActions() {
    document.getElementById('lista-responsables').addEventListener('click', async (event) => {
        if (event.target.classList.contains('delete-btn')) {
            const responsableId = event.target.getAttribute('data-id');
            if (confirm(`¿Estás seguro de que quieres eliminar al responsable con ID ${responsableId}?`)) {
                await deleteResponsable(responsableId);
            }
        }
    });
}

// Asigna los eventos de click para los botones de eliminar en la tabla de ubicaciones.
function handleUbicacionesActions() {
    document.getElementById('lista-ubicaciones').addEventListener('click', async (event) => {
        if (event.target.classList.contains('delete-btn')) {
            const ubicacionId = event.target.getAttribute('data-id');
            if (confirm(`¿Estás seguro de que quieres eliminar la ubicación con ID ${ubicacionId}?`)) {
                await deleteUbicacion(ubicacionId);
            }
        }
    });
}

// Maneja la lógica del modal de "Agregar/Editar Activo".
function handleActivoModal() {
    const activoModal = document.getElementById('activoModal');
    activoModal.addEventListener('show.bs.modal', async event => {
        const button = event.relatedTarget;
        const form = document.getElementById('activoForm');
        
        await loadDropdowns();

        if (button.id === 'add-activo-btn') {
            document.getElementById('activoModalLabel').innerText = 'Agregar Nuevo Activo';
            form.reset();
            document.getElementById('activo-id').value = '';
        } else if (button.classList.contains('edit-btn')) {
            document.getElementById('activoModalLabel').innerText = 'Editar Activo';
            const activoId = button.getAttribute('data-id');
            document.getElementById('activo-id').value = activoId;

            try {
                const response = await fetch('/api/activos');
                const activos = await response.json();
                const activo = activos.find(a => a.id_activo == activoId);

                if (activo) {
                    document.getElementById('activo-nombre').value = activo.nombre_activo || '';
                    document.getElementById('activo-placa').value = activo.numero_placa || '';
                    document.getElementById('activo-serie').value = activo.numero_serie || '';
                    document.getElementById('activo-marca').value = activo.marca || '';
                    document.getElementById('activo-modelo').value = activo.modelo || '';
                    document.getElementById('activo-estado').value = activo.estado || '';
                    document.getElementById('activo-valor').value = activo.valor_adquisicion || '';
                    
                    const responsableSelect = document.getElementById('select-responsable');
                    const ubicacionSelect = document.getElementById('select-ubicacion');

                    const responsableOption = Array.from(responsableSelect.options).find(opt => opt.text === activo.responsable);
                    if (responsableOption) responsableOption.selected = true;

                    const ubicacionOption = Array.from(ubicacionSelect.options).find(opt => opt.text === activo.ubicacion);
                    if (ubicacionOption) ubicacionOption.selected = true;
                }
            } catch (error) {
                console.error('Error al cargar datos del activo:', error);
            }
        }
    });

    document.getElementById('activoForm').addEventListener('submit', async event => {
        event.preventDefault();
        const id = document.getElementById('activo-id').value;
        
        const formData = new FormData(event.target);

        if (id) {
            formData.append('id_activo', id);
            await updateActivo(formData);
        } else {
            await addActivo(formData);
        }

        const modal = bootstrap.Modal.getInstance(activoModal);
        modal.hide();
    });
}

// Maneja la lógica del modal de "Agregar/Editar Responsable".
function handleResponsableModal() {
    const responsableModal = document.getElementById('responsableModal');
    if (!responsableModal) return;

    responsableModal.addEventListener('show.bs.modal', async event => {
        const button = event.relatedTarget;
        const form = document.getElementById('responsableForm');
        form.reset();
        
        if (button.id === 'add-responsable-btn') {
            document.getElementById('responsableModalLabel').innerText = 'Agregar Nuevo Responsable';
            document.getElementById('responsable-id').value = '';
        } else if (button.classList.contains('edit-btn')) {
            document.getElementById('responsableModalLabel').innerText = 'Editar Responsable';
            const responsableId = button.getAttribute('data-id');
            document.getElementById('responsable-id').value = responsableId;

            try {
                const response = await fetch('/api/responsables');
                const responsables = await response.json();
                const responsable = responsables.find(r => r.id_responsable == responsableId);
                if (responsable) {
                    document.getElementById('responsable-nombre').value = responsable.nombre_completo || '';
                    document.getElementById('responsable-documento').value = responsable.documento || '';
                    document.getElementById('responsable-telefono').value = responsable.telefono || '';
                    document.getElementById('responsable-contacto_email').value = responsable.contacto_email || '';
                }
            } catch (error) {
                console.error('Error al cargar datos del responsable:', error);
            }
        }
    });

    document.getElementById('responsableForm').addEventListener('submit', async event => {
        event.preventDefault();
        const id = document.getElementById('responsable-id').value;
        const data = {
            nombre_completo: document.getElementById('responsable-nombre').value,
            documento: document.getElementById('responsable-documento').value,
            telefono: document.getElementById('responsable-telefono').value,
            contacto_email: document.getElementById('responsable-contacto_email').value,
            id_responsable: id
        };

        if (id) {
            await updateResponsable(data);
        } else {
            await addResponsable(data);
        }
        const modal = bootstrap.Modal.getInstance(responsableModal);
        modal.hide();
    });
}

// Maneja la lógica del modal de "Agregar/Editar Ubicación".
function handleUbicacionModal() {
    const ubicacionModal = document.getElementById('ubicacionModal');
    if (!ubicacionModal) return;

    ubicacionModal.addEventListener('show.bs.modal', async event => {
        const button = event.relatedTarget;
        const form = document.getElementById('ubicacionForm');
        form.reset();
        
        if (button.id === 'add-ubicacion-btn') {
            document.getElementById('ubicacionModalLabel').innerText = 'Agregar Nueva Ubicación';
            document.getElementById('ubicacion-id').value = '';
        } else if (button.classList.contains('edit-btn')) {
            document.getElementById('ubicacionModalLabel').innerText = 'Editar Ubicación';
            const ubicacionId = button.getAttribute('data-id');
            document.getElementById('ubicacion-id').value = ubicacionId;
            try {
                const response = await fetch('/api/ubicaciones');
                const ubicaciones = await response.json();
                const ubicacion = ubicaciones.find(u => u.id_ubicacion == ubicacionId);
                if (ubicacion) {
                    document.getElementById('ubicacion-nombre').value = ubicacion.nombre_ubicacion || '';
                    document.getElementById('ubicacion-descripcion').value = ubicacion.descripcion || '';
                }
            } catch (error) {
                console.error('Error al cargar datos de la ubicación:', error);
            }
        }
    });

    document.getElementById('ubicacionForm').addEventListener('submit', async event => {
        event.preventDefault();
        const id = document.getElementById('ubicacion-id').value;
        const data = {
            nombre_ubicacion: document.getElementById('ubicacion-nombre').value,
            descripcion: document.getElementById('ubicacion-descripcion').value,
            id_ubicacion: id
        };

        if (id) {
            await updateUbicacion(data);
        } else {
            await addUbicacion(data);
        }
        const modal = bootstrap.Modal.getInstance(ubicacionModal);
        modal.hide();
    });
}


// Carga las opciones para los menús desplegables de responsable y ubicación.
async function loadDropdowns() {
    const responsableSelect = document.getElementById('select-responsable');
    const ubicacionSelect = document.getElementById('select-ubicacion');
    
    responsableSelect.innerHTML = '<option value="">Seleccione un responsable</option>';
    ubicacionSelect.innerHTML = '<option value="">Seleccione una ubicación</option>';
    
    try {
        const [responsablesRes, ubicacionesRes] = await Promise.all([
            fetch('/api/responsables'),
            fetch('/api/ubicaciones')
        ]);
        
        const responsables = await responsablesRes.json();
        const ubicaciones = await ubicacionesRes.json();
        
        if (Array.isArray(responsables)) {
            responsables.forEach(r => {
                const option = document.createElement('option');
                option.value = r.id_responsable;
                option.text = r.nombre_completo;
                responsableSelect.appendChild(option);
            });
        }

        if (Array.isArray(ubicaciones)) {
            ubicaciones.forEach(u => {
                const option = document.createElement('option');
                option.value = u.id_ubicacion;
                option.text = u.nombre_ubicacion;
                ubicacionSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error al cargar datos para los dropdowns:', error);
    }
}


// Funciones para interactuar con la API de activos
async function addActivo(data) {
    try {
        const response = await fetch('/api/activos', {
            method: 'POST',
            body: data
        });
        const result = await response.json();
        if (response.ok) {
            alert('Activo agregado con éxito.');
            cargarActivos('activos');
        } else {
            alert(`Error al agregar activo: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al agregar activo.');
        console.error('Error de red:', error);
    }
}

async function updateActivo(data) {
    try {
        const response = await fetch('/api/activos', {
            method: 'PUT',
            body: data
        });
        const result = await response.json();
        if (response.ok) {
            alert('Activo actualizado con éxito.');
            cargarActivos('activos');
        } else {
            alert(`Error al actualizar activo: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al actualizar activo.');
        console.error('Error de red:', error);
    }
}

async function deleteActivo(id) {
    try {
        const data = { id_activo: id };
        const response = await fetch('/api/activos', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Activo eliminado con éxito.');
            cargarActivos('activos');
        } else {
            alert(`Error al eliminar activo: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al eliminar activo.');
        console.error('Error de red:', error);
    }
}


// Funciones para interactuar con la API de responsables
async function addResponsable(data) {
    try {
        const response = await fetch('/api/responsables', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Responsable agregado con éxito.');
            cargarResponsables();
        } else {
            alert(`Error al agregar responsable: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al agregar responsable.');
        console.error('Error de red:', error);
    }
}

async function updateResponsable(data) {
    try {
        const response = await fetch('/api/responsables', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Responsable actualizado con éxito.');
            cargarResponsables();
        } else {
            alert(`Error al actualizar responsable: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al actualizar responsable.');
        console.error('Error de red:', error);
    }
}

async function deleteResponsable(id) {
    try {
        const data = { id_responsable: id };
        const response = await fetch('/api/responsables', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Responsable eliminado con éxito.');
            cargarResponsables();
        } else {
            alert(`Error al eliminar responsable: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al eliminar responsable.');
        console.error('Error de red:', error);
    }
}

// Funciones para interactuar con la API de ubicaciones
async function addUbicacion(data) {
    try {
        const response = await fetch('/api/ubicaciones', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Ubicación agregada con éxito.');
            cargarUbicaciones();
        } else {
            alert(`Error al agregar ubicación: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al agregar ubicación.');
        console.error('Error de red:', error);
    }
}

async function updateUbicacion(data) {
    try {
        const response = await fetch('/api/ubicaciones', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Ubicación actualizada con éxito.');
            cargarUbicaciones();
        } else {
            alert(`Error al actualizar ubicación: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al actualizar ubicación.');
        console.error('Error de red:', error);
    }
}

async function deleteUbicacion(id) {
    try {
        const data = { id_ubicacion: id };
        const response = await fetch('/api/ubicaciones', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (response.ok) {
            alert('Ubicación eliminada con éxito.');
            cargarUbicaciones();
        } else {
            alert(`Error al eliminar ubicación: ${result.error || response.statusText}`);
            console.error('Error del servidor:', result.error);
        }
    } catch (error) {
        alert('Error de red al eliminar ubicación.');
        console.error('Error de red:', error);
    }
}
