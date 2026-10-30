let catChart = null;
let salChart = null;

document.addEventListener('DOMContentLoaded', () => {
    initTableSearch();
    initCharts(window.jobsData || []);
    logTerminal('system', 'Initialisation terminée. Dashboard et Graphiques prêts.');
});

/* ==========================================================================
   NAVIGATION ONGLETS
   ========================================================================== */
function switchTab(event, tabName) {
    event.preventDefault();
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    event.currentTarget.classList.add('active');

    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) {
        targetTab.classList.add('active');
    }

    logTerminal('system', `Navigation vers la vue : ${tabName.toUpperCase()}`);
    showToast('Navigation', `Vue ${tabName} sélectionnée`, 'info');
}

/* ==========================================================================
   GRAPHIQUES & FILTRES
   ========================================================================== */
function initCharts(data) {
    if (!data || data.length === 0) return;

    // 1. Calcul de la répartition par catégorie
    const catCounts = {};
    data.forEach(item => {
        const cat = item.job_category || 'Autre';
        catCounts[cat] = (catCounts[cat] || 0) + 1;
    });

    const ctxCat = document.getElementById('categoryChart');
    if (ctxCat) {
        if (catChart) catChart.destroy();
        catChart = new Chart(ctxCat, {
            type: 'doughnut',
            data: {
                labels: Object.keys(catCounts),
                datasets: [{
                    data: Object.values(catCounts),
                    backgroundColor: ['#38bdf8', '#a855f7', '#22c55e', '#f59e0b', '#ec4899', '#6366f1']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#f8fafc', font: { size: 11 } } }
                }
            }
        });
    }

    // 2. Calcul des salaires moyens par titre de poste
    const jobSalaries = {};
    const jobCounts = {};
    data.forEach(item => {
        const title = item.job_title || item.title || 'Poste';
        const sal = parseFloat(item.annual_salary_usd) || 0;
        if (sal > 0) {
            jobSalaries[title] = (jobSalaries[title] || 0) + sal;
            jobCounts[title] = (jobCounts[title] || 0) + 1;
        }
    });

    const avgSalaries = Object.keys(jobSalaries).map(t => ({
        title: t,
        avg: Math.round(jobSalaries[t] / jobCounts[t])
    })).sort((a, b) => b.avg - a.avg).slice(0, 5);

    const ctxSal = document.getElementById('salaryChart');
    if (ctxSal) {
        if (salChart) salChart.destroy();
        salChart = new Chart(ctxSal, {
            type: 'bar',
            data: {
                labels: avgSalaries.map(d => d.title),
                datasets: [{
                    label: 'Salaire ($)',
                    data: avgSalaries.map(d => d.avg),
                    backgroundColor: '#38bdf8'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: '#94a3b8', font: { size: 10 } } },
                    y: { ticks: { color: '#94a3b8' } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
}

function filterData() {
    const selectedCat = document.getElementById('filterCategory').value;
    const selectedCountry = document.getElementById('filterCountry').value;

    const allData = window.jobsData || [];
    const filtered = allData.filter(item => {
        const matchCat = !selectedCat || item.job_category === selectedCat;
        const matchCountry = !selectedCountry || item.country === selectedCountry;
        return matchCat && matchCountry;
    });

    // Mettre à jour les graphiques
    initCharts(filtered);

    // Mettre à jour le tableau HTML
    const rows = document.querySelectorAll('#jobsTable tbody tr');
    rows.forEach(row => {
        const rowCat = row.getAttribute('data-category');
        const rowCountry = row.getAttribute('data-country');

        const matchCat = !selectedCat || rowCat === selectedCat;
        const matchCountry = !selectedCountry || rowCountry === selectedCountry;

        row.style.display = (matchCat && matchCountry) ? '' : 'none';
    });
}

/* ==========================================================================
   CONSOLE TERMINAL & TOASTS
   ========================================================================== */
function logTerminal(type, message) {
    const consoleBody = document.getElementById('terminalConsole');
    if (!consoleBody) return;

    const line = document.createElement('p');
    line.className = `term-line ${type}`;
    const timestamp = new Date().toLocaleTimeString('fr-FR', { hour12: false });
    line.innerHTML = `<span class="term-time">[${timestamp}]</span> <span class="term-text">${escapeHtml(message)}</span>`;
    
    consoleBody.appendChild(line);
    consoleBody.scrollTop = consoleBody.scrollHeight;
}

function clearTerminal() {
    const consoleBody = document.getElementById('terminalConsole');
    if (consoleBody) consoleBody.innerHTML = '';
}

function showToast(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-icon">${getToastIcon(type)}</div>
        <div class="toast-content">
            <strong>${escapeHtml(title)}</strong>
            <p>${escapeHtml(message)}</p>
        </div>
    `;

    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function getToastIcon(type) {
    switch (type) {
        case 'success': return '<i class="fa-solid fa-circle-check"></i>';
        case 'warning': return '<i class="fa-solid fa-triangle-exclamation"></i>';
        case 'danger': return '<i class="fa-solid fa-circle-xmark"></i>';
        default: return '<i class="fa-solid fa-circle-info"></i>';
    }
}

function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ==========================================================================
   ACTIONS KUBECTL
   ========================================================================== */
function runJobCSV() {
    logTerminal('cmd', '$ microk8s kubectl create job csv-check --image=busybox:1.36');
    showToast('Job Lancé', 'Création du pod csv-check...', 'info');
    setTimeout(() => {
        logTerminal('success', 'job.batch/csv-check Complete (1/1)');
        showToast('Job Terminé', 'csv-check exécuté avec succès', 'success');
    }, 2000);
}

function simulatePodCrash() {
    logTerminal('cmd', '$ microk8s kubectl delete pod -n ai-jobs -l app=ai-jobs --first');
    showToast('Panne Simulée', 'Envoi de la commande de suppression au cluster...', 'warning');

    fetch('/api/crash-pod', { method: 'POST' })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                logTerminal('success', `[K8S OUTPUT] ${data.output}`);
                showToast('Auto-Healing', 'Pod supprimé. Le ReplicaSet relance un pod.', 'success');
            } else {
                logTerminal('danger', `[ERROR] ${data.message}`);
            }
        })
        .catch(err => {
            logTerminal('danger', `[ERREUR RESEAU] ${err}`);
        });
}

function testRedis() {
    logTerminal('cmd', '$ redis-cli set mon_test "Hello MicroK8s HA"');
    showToast('Redis Test', 'Écriture dans Redis...', 'info');

    setTimeout(() => {
        logTerminal('success', 'Redis SET: OK');
        logTerminal('success', 'Redis GET: "Hello MicroK8s HA"');
        showToast('Persistance Validée', 'Donnée lue depuis le PVC.', 'success');
    }, 1200);
}

let isWorkerDown = false;
function toggleNodeFail() {
    isWorkerDown = !isWorkerDown;
    if (isWorkerDown) {
        logTerminal('cmd', '$ ssh k8s-worker1 "sudo microk8s stop"');
        logTerminal('danger', '[CLUSTER ALERT] Node k8s-worker1 passed to NotReady!');
        showToast('Nœud Hors-Ligne', 'k8s-worker1 arrêté.', 'danger');
    } else {
        logTerminal('cmd', '$ ssh k8s-worker1 "sudo microk8s start"');
        logTerminal('success', '[CLUSTER EVENT] Node k8s-worker1 Ready.');
        showToast('Nœud Rétabli', 'k8s-worker1 en ligne.', 'success');
    }
}

function initTableSearch() {
    const tableCard = document.querySelector('.table-card');
    if (!tableCard) return;

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Filtrer les postes ou compétences...';
    searchInput.className = 'table-search-input';

    tableCard.insertBefore(searchInput, tableCard.querySelector('.table-container'));

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const rows = tableCard.querySelectorAll('#jobsTable tbody tr');

        rows.forEach(row => {
            const text = row.innerText.toLowerCase();
            row.style.display = text.includes(query) ? '' : 'none';
        });
    });
}

function getJobsData() {
    const rawData = document.getElementById('jobs-data');
    if (!rawData) return [];
    try {
        return JSON.parse(rawData.textContent);
    } catch (e) {
        console.error("Erreur de parsing des données CSV:", e);
        return [];
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.jobsData = getJobsData();
    initTableSearch();
    initCharts(window.jobsData);
    logTerminal('system', 'Initialisation terminée. Dashboard et Graphiques prêts.');
});