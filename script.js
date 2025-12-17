// ========== CONFIGURATION ==========
const STORAGE_KEY = 'conges_app_data';
const GITHUB_DATA_URL = 'https://raw.githubusercontent.com/votre-username/votre-repo/main/data/conges.json';
const APP_VERSION = '1.1.0';
const SYNC_INTERVAL = 30000; // 30 secondes

// ========== DONNÉES ==========
let congesData = [];
let currentEditId = null;
let syncTimer = null;
let isOnline = true;

// ========== INITIALISATION ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Application de gestion des congés initialisée v' + APP_VERSION);
    
    // Vérifier la connexion
    checkOnlineStatus();
    
    // Charger les données locales
    loadLocalData();
    
    // Tenter de synchroniser avec GitHub
    trySyncWithGitHub();
    
    // Initialiser les dates
    initDates();
    
    // Générer le calendrier
    generateCalendar();
    
    // Initialiser les graphiques
    initCharts();
    
    // Afficher les statistiques
    updateStats();
    
    // Démarrer la synchro automatique
    startAutoSync();
    
    // Surveiller la connexion
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
});

// ========== GESTION DES DONNÉES ==========

function loadLocalData() {
    const savedData = localStorage.getItem(STORAGE_KEY);
    
    if (savedData) {
        try {
            const parsed = JSON.parse(savedData);
            congesData = Array.isArray(parsed) ? parsed : [];
            console.log(`✅ Données locales chargées: ${congesData.length} congés`);
            showToast('Données locales chargées', 'success');
        } catch (error) {
            console.error('❌ Erreur de chargement des données:', error);
            congesData = [];
            showToast('Erreur de chargement des données locales', 'error');
        }
    } else {
        // Données d'exemple pour le premier démarrage
        congesData = getSampleData();
        saveLocalData();
    }
    
    renderTable();
    updateDataInfo();
}

function saveLocalData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(congesData));
        localStorage.setItem('last_local_save', new Date().toISOString());
        console.log(`💾 Données locales sauvegardées: ${congesData.length} congés`);
        return true;
    } catch (error) {
        console.error('❌ Erreur de sauvegarde locale:', error);
        showToast('Erreur de sauvegarde locale', 'error');
        return false;
    }
}

function getSampleData() {
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    return [
        {
            id: 1,
            employe: 'Jean Dupont',
            service: 'IT',
            type: 'Congés payés',
            dateDebut: formatDateForInput(today),
            dateFin: formatDateForInput(nextWeek),
            status: 'approved',
            manager: 'Marie Martin',
            commentaire: 'Congés approuvés pour vacances',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        },
        {
            id: 2,
            employe: 'Sophie Leroy',
            service: 'Marketing',
            type: 'RTT',
            dateDebut: formatDateForInput(addDays(today, 14)),
            dateFin: formatDateForInput(addDays(today, 15)),
            status: 'pending',
            manager: 'Pierre Bernard',
            commentaire: 'À valider par le manager',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        },
        {
            id: 3,
            employe: 'Thomas Moreau',
            service: 'Finance',
            type: 'Congés maladie',
            dateDebut: formatDateForInput(addDays(today, -5)),
            dateFin: formatDateForInput(addDays(today, -3)),
            status: 'approved',
            manager: 'Marie Martin',
            commentaire: 'Certificat médical fourni',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        }
    ];
}

// ========== SYNCHRONISATION GITHUB ==========

async function trySyncWithGitHub() {
    if (!isOnline) {
        console.log('📵 Mode hors ligne - synchronisation différée');
        showToast('Mode hors ligne - travail local', 'info');
        return;
    }
    
    try {
        const url = document.getElementById('github-url')?.value || GITHUB_DATA_URL;
        console.log('🔄 Tentative de synchronisation avec GitHub...');
        
        const response = await fetch(url + '?t=' + Date.now(), {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Cache-Control': 'no-cache'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const remoteData = await response.json();
        
        if (Array.isArray(remoteData)) {
            // Fusionner les données
            mergeData(remoteData);
            console.log('✅ Synchronisation réussie');
            showToast('Données synchronisées avec GitHub', 'success');
        }
        
    } catch (error) {
        console.log('⚠️ Impossible de synchroniser avec GitHub:', error.message);
        // Pas d'alerte, c'est normal si le fichier n'existe pas encore
    }
}

async function saveToGitHub() {
    if (!confirm('Publier les données sur GitHub ?')) return;
    
    const url = prompt('URL du fichier à mettre à jour (laissez vide pour créer):', 
                      GITHUB_DATA_URL);
    if (!url) return;
    
    try {
        // Dans un environnement réel, ici vous utiliseriez l'API GitHub
        // Pour cette démo, nous allons simuler la sauvegarde
        
        const backup = {
            version: APP_VERSION,
            timestamp: new Date().toISOString(),
            data: congesData,
            stats: {
                total: congesData.length,
                pending: congesData.filter(c => c.status === 'pending').length,
                approved: congesData.filter(c => c.status === 'approved').length,
                rejected: congesData.filter(c => c.status === 'rejected').length
            }
        };
        
        // Pour l'exemple, nous créons juste un fichier téléchargeable
        const dataStr = JSON.stringify(backup, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const downloadUrl = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'conges_backup.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        showToast('Fichier prêt pour upload sur GitHub', 'success');
        showGitHubInstructions();
        
    } catch (error) {
        console.error('❌ Erreur:', error);
        showToast('Erreur lors de la préparation du fichier', 'error');
    }
}

async function loadFromGitHub() {
    const url = prompt('URL du fichier GitHub:', GITHUB_DATA_URL);
    if (!url) return;
    
    try {
        showStatus('Chargement en cours...', 'info');
        
        const response = await fetch(url + '?t=' + Date.now());
        if (!response.ok) throw new Error('Fichier non trouvé');
        
        const remoteData = await response.json();
        
        if (remoteData.data && Array.isArray(remoteData.data)) {
            if (confirm(`Charger ${remoteData.data.length} congés depuis GitHub ?`)) {
                congesData = remoteData.data;
                saveLocalData();
                renderTable();
                updateStats();
                generateCalendar();
                updateCharts();
                showToast(`${remoteData.data.length} congés chargés`, 'success');
            }
        } else if (Array.isArray(remoteData)) {
            if (confirm(`Charger ${remoteData.length} congés depuis GitHub ?`)) {
                congesData = remoteData;
                saveLocalData();
                renderTable();
                updateStats();
                generateCalendar();
                updateCharts();
                showToast(`${remoteData.length} congés chargés`, 'success');
            }
        } else {
            throw new Error('Format de fichier invalide');
        }
        
        showStatus('Chargement terminé', 'success');
        
    } catch (error) {
        console.error('❌ Erreur de chargement:', error);
        showToast('Erreur de chargement depuis GitHub', 'error');
        showStatus('Erreur: ' + error.message, 'error');
    }
}

function mergeData(remoteData) {
    if (!Array.isArray(remoteData)) return;
    
    // Créer une map des données locales par ID
    const localMap = new Map();
    congesData.forEach(item => localMap.set(item.id, item));
    
    // Fusionner avec les données distantes
    let hasChanges = false;
    
    remoteData.forEach(remoteItem => {
        const localItem = localMap.get(remoteItem.id);
        
        if (!localItem) {
            // Nouvel élément distant
            congesData.push(remoteItem);
            hasChanges = true;
        } else if (new Date(remoteItem.updated_at) > new Date(localItem.updated_at)) {
            // Mise à jour plus récente à distance
            const index = congesData.findIndex(item => item.id === remoteItem.id);
            congesData[index] = remoteItem;
            hasChanges = true;
        }
    });
    
    if (hasChanges) {
        saveLocalData();
        renderTable();
        updateStats();
        generateCalendar();
        updateCharts();
    }
}

// ========== GESTION DU TABLEAU ==========

function renderTable() {
    const tbody = document.getElementById('conges-body');
    const noData = document.getElementById('no-data');
    
    if (congesData.length === 0) {
        tbody.innerHTML = '';
        noData.style.display = 'block';
        return;
    }
    
    noData.style.display = 'none';
    
    const filteredData = getFilteredData();
    let html = '';
    
    filteredData.forEach(item => {
        const duration = calculateDuration(item.dateDebut, item.dateFin);
        const statusText = getStatusText(item.status);
        const statusClass = getStatusClass(item.status);
        
        html += `
            <tr>
                <td>${item.id}</td>
                <td><strong>${item.employe}</strong></td>
                <td>${item.service}</td>
                <td>${item.type}</td>
                <td>
                    <div>${formatDate(item.dateDebut)}</div>
                    <small>au ${formatDate(item.dateFin)}</small>
                </td>
                <td>${duration} jour${duration > 1 ? 's' : ''}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${item.manager || '-'}</td>
                <td>${item.commentaire || '-'}</td>
                <td>
                    <div class="actions-cell">
                        <button class="action-btn edit" onclick="editConges(${item.id})" 
                                title="Modifier">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteConges(${item.id})" 
                                title="Supprimer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

// ========== FILTRES ==========

function getFilteredData() {
    const statusFilter = document.getElementById('filter-status').value;
    const serviceFilter = document.getElementById('filter-service').value;
    const searchFilter = document.getElementById('search-input').value.toLowerCase();
    
    return congesData.filter(item => {
        const matchStatus = !statusFilter || item.status === statusFilter;
        const matchService = !serviceFilter || item.service === serviceFilter;
        const matchSearch = !searchFilter || 
            item.employe.toLowerCase().includes(searchFilter) ||
            item.service.toLowerCase().includes(searchFilter) ||
            (item.commentaire && item.commentaire.toLowerCase().includes(searchFilter));
        
        return matchStatus && matchService && matchSearch;
    });
}

function filterTable() {
    renderTable();
    updateStats();
}

function resetFilters() {
    document.getElementById('filter-status').value = '';
    document.getElementById('filter-service').value = '';
    document.getElementById('search-input').value = '';
    filterTable();
}

// ========== GESTION DES CONGÉS ==========

function showAddModal() {
    currentEditId = null;
    document.getElementById('modal-title').textContent = 'Nouvelle demande de congé';
    document.getElementById('conges-form').reset();
    document.getElementById('conges-id').value = '';
    
    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date-debut').value = today;
    document.getElementById('date-fin').value = today;
    document.getElementById('date-fin').min = today;
    
    document.getElementById('conges-modal').style.display = 'flex';
}

function editConges(id) {
    const item = congesData.find(c => c.id === id);
    if (!item) return;
    
    currentEditId = id;
    document.getElementById('modal-title').textContent = 'Modifier le congé';
    document.getElementById('conges-id').value = item.id;
    document.getElementById('employe').value = item.employe;
    document.getElementById('service').value = item.service;
    document.getElementById('type').value = item.type;
    document.getElementById('date-debut').value = item.dateDebut;
    document.getElementById('date-fin').value = item.dateFin;
    document.getElementById('status').value = item.status;
    document.getElementById('manager').value = item.manager || '';
    document.getElementById('commentaire').value = item.commentaire || '';
    
    document.getElementById('date-fin').min = item.dateDebut;
    document.getElementById('conges-modal').style.display = 'flex';
}

function saveConges(event) {
    event.preventDefault();
    
    const now = new Date().toISOString();
    const id = currentEditId || (congesData.length > 0 ? Math.max(...congesData.map(c => c.id)) + 1 : 1);
    
    const conges = {
        id: id,
        employe: document.getElementById('employe').value.trim(),
        service: document.getElementById('service').value,
        type: document.getElementById('type').value,
        dateDebut: document.getElementById('date-debut').value,
        dateFin: document.getElementById('date-fin').value,
        status: document.getElementById('status').value,
        manager: document.getElementById('manager').value.trim(),
        commentaire: document.getElementById('commentaire').value.trim(),
        updated_at: now
    };
    
    // Ajouter la date de création si nouveau
    if (!currentEditId) {
        conges.created_at = now;
    }
    
    // Validation
    if (conges.dateDebut > conges.dateFin) {
        showToast('La date de début doit être avant la date de fin', 'error');
        return;
    }
    
    if (currentEditId) {
        // Modification
        const index = congesData.findIndex(c => c.id === currentEditId);
        if (index !== -1) {
            congesData[index] = conges;
            showToast('Congé modifié avec succès', 'success');
        }
    } else {
        // Ajout
        congesData.push(conges);
        showToast('Congé ajouté avec succès', 'success');
    }
    
    saveLocalData();
    renderTable();
    updateStats();
    generateCalendar();
    updateCharts();
    closeModal();
}

function deleteConges(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce congé ?')) return;
    
    const index = congesData.findIndex(c => c.id === id);
    if (index !== -1) {
        congesData.splice(index, 1);
        saveLocalData();
        renderTable();
        updateStats();
        generateCalendar();
        updateCharts();
        showToast('Congé supprimé avec succès', 'success');
    }
}

function confirmDeleteAll() {
    if (!confirm('⚠️ ATTENTION ! Cette action supprimera TOUTES les données.\n\nCette action est irréversible.')) return;
    
    congesData = [];
    saveLocalData();
    renderTable();
    updateStats();
    generateCalendar();
    updateCharts();
    showToast('Toutes les données ont été supprimées', 'info');
}

// ========== CALENDRIER ==========

function generateCalendar() {
    const calendar = document.getElementById('calendar');
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Get first day of month
    const firstDay = new Date(currentYear, currentMonth, 1);
    // Get last day of month
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    
    // Calculate days in month
    const daysInMonth = lastDay.getDate();
    
    // Get day of week for first day (0 = Sunday, 1 = Monday, etc.)
    let firstDayOfWeek = firstDay.getDay();
    // Convert to Monday = 0
    firstDayOfWeek = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    
    // Clear calendar
    calendar.innerHTML = '';
    
    // Add day headers
    const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    days.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'calendar-day-header';
        dayHeader.textContent = day;
        calendar.appendChild(dayHeader);
    });
    
    // Add empty cells for days before first day of month
    for (let i = 0; i < firstDayOfWeek; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.className = 'calendar-day empty';
        calendar.appendChild(emptyDay);
    }
    
    // Add days of month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dateObj = new Date(currentYear, currentMonth, day);
        const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
        const isToday = day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
        
        // Find leaves for this day
        const leaves = congesData.filter(c => {
            return dateStr >= c.dateDebut && dateStr <= c.dateFin;
        });
        
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        if (isWeekend) dayElement.classList.add('weekend');
        if (isToday) dayElement.classList.add('today');
        if (leaves.length > 0) dayElement.classList.add('has-leave');
        
        dayElement.innerHTML = `
            <div class="calendar-day-number">${day}</div>
            ${leaves.length > 0 ? `<div class="calendar-day-leaves">${leaves.length} congé${leaves.length > 1 ? 's' : ''}</div>` : ''}
        `;
        
        // Add tooltip with leave details
        if (leaves.length > 0) {
            dayElement.title = leaves.map(l => `${l.employe} (${l.type})`).join('\n');
        }
        
        calendar.appendChild(dayElement);
    }
}

// ========== STATISTIQUES ==========

function updateStats() {
    const filteredData = getFilteredData();
    const total = filteredData.length;
    const pending = filteredData.filter(c => c.status === 'pending').length;
    const approved = filteredData.filter(c => c.status === 'approved').length;
    const rejected = filteredData.filter(c => c.status === 'rejected').length;
    
    document.getElementById('count-total').textContent = total;
    document.getElementById('count-pending').textContent = pending;
    document.getElementById('count-approved').textContent = approved;
    document.getElementById('count-rejected').textContent = rejected;
}

// ========== GRAPHIQUES ==========

let serviceChart = null;
let typeChart = null;

function initCharts() {
    const serviceCtx = document.getElementById('serviceChart').getContext('2d');
    const typeCtx = document.getElementById('typeChart').getContext('2d');
    
    serviceChart = new Chart(serviceCtx, {
        type: 'pie',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    '#3498db', '#2ecc71', '#e74c3c', '#f39c12', 
                    '#9b59b6', '#1abc9c', '#34495e', '#95a5a6'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
    
    typeChart = new Chart(typeCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Nombre de congés',
                data: [],
                backgroundColor: '#3498db'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
    
    updateCharts();
}

function updateCharts() {
    // Service chart
    const serviceCounts = {};
    congesData.forEach(c => {
        serviceCounts[c.service] = (serviceCounts[c.service] || 0) + 1;
    });
    
    serviceChart.data.labels = Object.keys(serviceCounts);
    serviceChart.data.datasets[0].data = Object.values(serviceCounts);
    serviceChart.update();
    
    // Type chart
    const typeCounts = {};
    congesData.forEach(c => {
        typeCounts[c.type] = (typeCounts[c.type] || 0) + 1;
    });
    
    typeChart.data.labels = Object.keys(typeCounts);
    typeChart.data.datasets[0].data = Object.values(typeCounts);
    typeChart.update();
}

// ========== EXPORT/IMPORT ==========

function exportToCSV() {
    if (congesData.length === 0) {
        showToast('Aucune donnée à exporter', 'warning');
        return;
    }
    
    const headers = ['ID', 'Employé', 'Service', 'Type', 'Date début', 'Date fin', 'Statut', 'Manager', 'Commentaire', 'Durée', 'Créé le', 'Modifié le'];
    const rows = congesData.map(item => [
        item.id,
        `"${item.employe}"`,
        `"${item.service}"`,
        `"${item.type}"`,
        item.dateDebut,
        item.dateFin,
        getStatusText(item.status),
        `"${item.manager || ''}"`,
        `"${item.commentaire || ''}"`,
        calculateDuration(item.dateDebut, item.dateFin),
        item.created_at ? new Date(item.created_at).toLocaleString('fr-FR') : '',
        item.updated_at ? new Date(item.updated_at).toLocaleString('fr-FR') : ''
    ]);
    
    const csvContent = [headers, ...rows]
        .map(row => row.join(';'))
        .join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `conges_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Export CSV terminé', 'success');
}

function exportToJSON() {
    if (congesData.length === 0) {
        showToast('Aucune donnée à exporter', 'warning');
        return;
    }
    
    const backup = {
        version: APP_VERSION,
        timestamp: new Date().toISOString(),
        data: congesData,
        stats: {
            total: congesData.length,
            pending: congesData.filter(c => c.status === 'pending').length,
            approved: congesData.filter(c => c.status === 'approved').length,
            rejected: congesData.filter(c => c.status === 'rejected').length
        }
    };
    
    const dataStr = JSON.stringify(backup, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const link = document.createElement('a');
    
    link.setAttribute('href', dataUri);
    link.setAttribute('download', `conges_backup_${new Date().toISOString().slice(0,10)}.json`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Export JSON terminé', 'success');
}

function exportBackup() {
    const backup = {
        version: APP_VERSION,
        timestamp: new Date().toISOString(),
        data: congesData,
        stats: {
            total: congesData.length,
            pending: congesData.filter(c => c.status === 'pending').length,
            approved: congesData.filter(c => c.status === 'approved').length,
            rejected: congesData.filter(c => c.status === 'rejected').length
        }
    };
    
    const dataStr = JSON.stringify(backup, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const link = document.createElement('a');
    
    link.setAttribute('href', dataUri);
    link.setAttribute('download', `conges_backup_${new Date().toISOString().slice(0,10)}.json`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Backup exporté', 'success');
}

function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const content = e.target.result;
            let importedData;
            
            // Try to parse as JSON first
            try {
                importedData = JSON.parse(content);
                // Check if it's our backup format
                if (importedData.data && Array.isArray(importedData.data)) {
                    congesData = importedData.data;
                } else if (Array.isArray(importedData)) {
                    congesData = importedData;
                } else {
                    throw new Error('Format de fichier invalide');
                }
            } catch (jsonError) {
                // Try to parse as CSV
                const rows = content.split('\n').map(row => row.split(';'));
                const headers = rows[0].map(h => h.replace(/"/g, ''));
                const dataRows = rows.slice(1).filter(row => row.length === headers.length);
                
                congesData = dataRows.map(row => {
                    const item = {};
                    headers.forEach((header, index) => {
                        let value = row[index] || '';
                        value = value.replace(/^"(.*)"$/, '$1'); // Remove quotes
                        
                        switch(header) {
                            case 'ID': item.id = parseInt(value) || congesData.length + 1; break;
                            case 'Employé': item.employe = value; break;
                            case 'Service': item.service = value; break;
                            case 'Type': item.type = value; break;
                            case 'Date début': item.dateDebut = value; break;
                            case 'Date fin': item.dateFin = value; break;
                            case 'Statut': 
                                item.status = value === '⏳ En attente' ? 'pending' :
                                            value === '✅ Validé' ? 'approved' :
                                            value === '❌ Refusé' ? 'rejected' : 'pending';
                                break;
                            case 'Manager': item.manager = value; break;
                            case 'Commentaire': item.commentaire = value; break;
                            case 'Créé le': item.created_at = value; break;
                            case 'Modifié le': item.updated_at = value; break;
                        }
                    });
                    
                    // Ajouter les timestamps si manquants
                    const now = new Date().toISOString();
                    if (!item.created_at) item.created_at = now;
                    if (!item.updated_at) item.updated_at = now;
                    
                    return item;
                });
            }
            
            // Regenerate IDs if needed
            if (congesData.some(item => !item.id)) {
                congesData.forEach((item, index) => {
                    item.id = index + 1;
                });
            }
            
            saveLocalData();
            renderTable();
            updateStats();
            generateCalendar();
            updateCharts();
            
            showToast('Données importées avec succès', 'success');
            event.target.value = ''; // Reset file input
            
        } catch (error) {
            console.error('Erreur d\'import:', error);
            showToast('Erreur lors de l\'import des données', 'error');
        }
    };
    
    reader.readAsText(file);
}

// ========== SYNCHRO AUTOMATIQUE ==========

function startAutoSync() {
    if (syncTimer) clearInterval(syncTimer);
    
    syncTimer = setInterval(() => {
        if (isOnline) {
            trySyncWithGitHub();
        }
    }, SYNC_INTERVAL);
    
    console.log(`🔄 Synchronisation automatique démarrée (${SYNC_INTERVAL/1000}s)`);
}

function stopAutoSync() {
    if (syncTimer) {
        clearInterval(syncTimer);
        syncTimer = null;
        console.log('⏸️ Synchronisation automatique arrêtée');
    }
}

// ========== GESTION CONNEXION ==========

function checkOnlineStatus() {
    isOnline = navigator.onLine;
    updateConnectionStatus();
}

function handleOnline() {
    isOnline = true;
    showToast('Connexion rétablie - synchronisation...', 'success');
    updateConnectionStatus();
    trySyncWithGitHub();
}

function handleOffline() {
    isOnline = false;
    showToast('Mode hors ligne - travail local', 'warning');
    updateConnectionStatus();
}

function updateConnectionStatus() {
    const statusElement = document.querySelector('.footer-info span');
    if (statusElement) {
        const icon = isOnline ? '🟢' : '🔴';
        statusElement.textContent = `${icon} ${isOnline ? 'En ligne' : 'Hors ligne'} • Données locales`;
    }
}

// ========== UTILITAIRES ==========

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function formatDateForInput(date) {
    return date.toISOString().split('T')[0];
}

function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function calculateDuration(start, end) {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate - startDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

function getStatusText(status) {
    switch(status) {
        case 'pending': return '⏳ En attente';
        case 'approved': return '✅ Validé';
        case 'rejected': return '❌ Refusé';
        default: return '⏳ En attente';
    }
}

function getStatusClass(status) {
    switch(status) {
        case 'pending': return 'status-pending';
        case 'approved': return 'status-approved';
        case 'rejected': return 'status-rejected';
        default: return 'status-pending';
    }
}

function initDates() {
    const today = new Date().toISOString().split('T')[0];
    const dateDebut = document.getElementById('date-debut');
    const dateFin = document.getElementById('date-fin');
    
    if (dateDebut) {
        dateDebut.min = today;
        dateDebut.value = today;
        
        dateDebut.addEventListener('change', function() {
            if (dateFin) {
                dateFin.min = this.value;
                if (dateFin.value < this.value) {
                    dateFin.value = this.value;
                }
            }
        });
    }
    
    if (dateFin) {
        dateFin.min = today;
        dateFin.value = today;
    }
}

function updateDataInfo() {
    const dataSize = JSON.stringify(congesData).length;
    const lastSave = localStorage.getItem('last_local_save');
    const lastSync = localStorage.getItem('last_sync');
    
    document.getElementById('data-size').textContent = `${(dataSize / 1024).toFixed(2)} Ko`;
    document.getElementById('last-backup').textContent = lastSave ? 
        new Date(lastSave).toLocaleDateString('fr-FR') + ' ' + 
        new Date(lastSave).toLocaleTimeString('fr-FR') : 'Jamais';
}

function showStatus(message, type = 'info') {
    const statusElement = document.getElementById('github-status');
    if (statusElement) {
        statusElement.textContent = message;
        statusElement.className = `status-${type}`;
    }
}

function showGitHubInstructions() {
    const instructions = `
    📋 Instructions pour publier sur GitHub :
    
    1. Allez sur GitHub.com et créez un nouveau dépôt
    2. Dans le dépôt, créez un dossier "data"
    3. Téléversez le fichier "conges_backup.json" dans ce dossier
    4. Assurez-vous que le fichier est accessible via "Raw"
    5. Copiez l'URL Raw du fichier
    6. Collez l'URL dans le champ ci-dessus
    7. Cliquez sur "Synchroniser" pour partager les données
    
    URL Raw exemple : https://raw.githubusercontent.com/votre-username/votre-repo/main/data/conges.json
    `;
    
    alert(instructions);
}

// ========== MODALS ==========

function closeModal() {
    document.getElementById('conges-modal').style.display = 'none';
}

function showBackupModal() {
    updateDataInfo();
    document.getElementById('backup-modal').style.display = 'flex';
}

function closeBackupModal() {
    document.getElementById('backup-modal').style.display = 'none';
}

function showHelp() {
    document.getElementById('help-modal').style.display = 'flex';
}

function closeHelpModal() {
    document.getElementById('help-modal').style.display = 'none';
}

function showAbout() {
    document.getElementById('about-modal').style.display = 'flex';
}

function closeAboutModal() {
    document.getElementById('about-modal').style.display = 'none';
}

function openSourceCode() {
    window.open('https://github.com', '_blank');
}

// ========== NOTIFICATIONS ==========

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, 3000);
}

// ========== ÉVÉNEMENTS GLOBAUX ==========

window.addEventListener('click', function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
});

// Empêcher la fermeture du navigateur sans sauvegarde
window.addEventListener('beforeunload', function(e) {
    const hasUnsavedChanges = false; // À implémenter si nécessaire
    if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?';
    }
});

console.log('✅ Application prête ! Version ' + APP_VERSION);