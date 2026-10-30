document.addEventListener('DOMContentLoaded', () => {
    initMetricsSimulation();
    initTableSearch();
    logTerminal('system', 'Initialisation de l\'interface terminée. Prêt pour les tests de résilience.');
});

/* ==========================================================================
   1. CONSOLE TERMINAL & NOTIFICATIONS (TOASTS)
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
   2. ACTIONS & TESTS DE RÉSILIENCE (SIMULATION DE COMMANDES KUBECTL)
   ========================================================================== */

// Test 1: Exécution du Job Ponctuel csv-check
function runJobCSV() {
    logTerminal('cmd', '$ microk8s kubectl create job csv-check --image=busybox:1.36 -- sh -c "echo contrôle terminé; date"');
    showToast('Job Lancé', 'Création du pod csv-check...', 'info');

    setTimeout(() => {
        logTerminal('system', 'pod/csv-check-f2ztc : Container created & started');
    }, 1000);

    setTimeout(() => {
        logTerminal('success', '[JOB OUTPUT] contrôle terminé - Fri Oct 30 14:02:18 UTC 2026');
        logTerminal('success', 'job.batch/csv-check Complete (1/1) in 5s');
        showToast('Job Terminé', 'csv-check exécuté avec succès (1/1 Complete)', 'success');
    }, 2500);
}

// Test 2: Crash et Recréation de Pod (Anti-Affinité)
function simulatePodCrash() {
    logTerminal('cmd', '$ microk8s kubectl delete pod -n ai-jobs -l app=ai-jobs --first');
    showToast('Panne Simulée', 'Suppression du pod ai-jobs-dashboard-556595dd7-5mkk8...', 'warning');

    setTimeout(() => {
        logTerminal('warning', '[K8S EVENT] Pod ai-jobs-dashboard-556595dd7-5mkk8 Terminated (Reason: Evicted/Deleted)');
        logTerminal('system', '[REPLICAS] Trafic 100% basculé sur le pod secondaire (k8s-master)');
    }, 800);

    setTimeout(() => {
        logTerminal('system', '[K8S REPLICASET] Recréation automatique d\'un pod de remplacement...');
        logTerminal('success', '[K8S SCHEDULER] Nouveau pod planifié sur k8s-worker1 (Status: 1/1 Running)');
        showToast('Auto-Healing OK', 'ReplicaSet a réinstancié le pod sans coupure de service.', 'success');
    }, 3000);
}

// Test 3: Écriture/Lecture Redis StatefulSet
function testRedis() {
    logTerminal('cmd', '$ m ctr t exec --exec-id test $CONTAINER_ID redis-cli set mon_test "Hello MicroK8s HA"');
    showToast('Redis Test', 'Écriture dans la clé mon_test...', 'info');

    setTimeout(() => {
        logTerminal('success', 'Redis SET: OK');
        logTerminal('cmd', '$ m ctr t exec --exec-id test $CONTAINER_ID redis-cli get mon_test');
    }, 800);

    setTimeout(() => {
        logTerminal('success', 'Redis GET: "Hello MicroK8s HA" (PVC hostpath-storage lié à redis-demo-0)');
        showToast('Persistance Validée', 'Donnée lue avec succès depuis le PVC Bound (256Mi).', 'success');
    }, 1600);
}

// Test 4: Dynamic Worker Node Down
let isWorkerDown = false;
function toggleNodeFail() {
    isWorkerDown = !isWorkerDown;

    if (isWorkerDown) {
        logTerminal('cmd', '$ ssh k8s-worker1 "sudo microk8s stop"');
        logTerminal('danger', '[CLUSTER ALERT] Node k8s-worker1 passed to NotReady status!');
        showToast('Nœud Hors-Ligne', 'k8s-worker1 arrêté. Redirection du trafic sur k8s-master.', 'danger');

        // Met à jour la jauge dans l'UI
        updateNodeUI('k8s-worker1', false);
    } else {
        logTerminal('cmd', '$ ssh k8s-worker1 "sudo microk8s start"');
        logTerminal('success', '[CLUSTER EVENT] Node k8s-worker1 reconnected and Ready.');
        showToast('Nœud Rétabli', 'k8s-worker1 a rejoint le cluster HA.', 'success');

        updateNodeUI('k8s-worker1', true);
    }
}

function updateNodeUI(nodeName, isReady) {
    const nodeItems = document.querySelectorAll('.node-item');
    nodeItems.forEach(item => {
        if (item.innerText.includes(nodeName)) {
            const pill = item.querySelector('.status-pill');
            if (pill) {
                pill.className = `status-pill ${isReady ? 'high' : 'danger'}`;
                pill.textContent = isReady ? 'App Worker (Ready)' : 'NotReady (DOWN)';
            }
        }
    });
}

/* ==========================================================================
   3. SIMULATION DYNAMIQUE DES MÉTRIQUES (TOP NODES)
   ========================================================================== */

function initMetricsSimulation() {
    setInterval(() => {
        if (isWorkerDown) return;

        // Génère des variations légères de CPU (ex: entre 18% et 26%)
        const masterCPU = Math.floor(Math.random() * 8) + 18;
        const workerCPU = Math.floor(Math.random() * 8) + 19;

        updateProgressBar('k8s-master', masterCPU);
        updateProgressBar('k8s-worker1', workerCPU);
    }, 4000);
}

function updateProgressBar(nodeName, cpuPercent) {
    const nodeItems = document.querySelectorAll('.node-item');
    nodeItems.forEach(item => {
        if (item.innerText.includes(nodeName)) {
            const fill = item.querySelector('.fill');
            const label = item.querySelector('small');
            if (fill) fill.style.width = `${cpuPercent}%`;
            if (label) {
                const ram = nodeName === 'k8s-master' ? '61%' : '45%';
                label.textContent = `CPU: ${cpuPercent}% | RAM: ${ram}`;
            }
        }
    });
}

/* ==========================================================================
   4. RECHERCHE DYNAMIQUE ET FILTRAGE DE TABLE
   ========================================================================== */

function initTableSearch() {
    const tableCard = document.querySelector('.table-card');
    if (!tableCard) return;

    // Injecte une barre de recherche discrète
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Filtrer par compétence ou intitulé...';
    searchInput.className = 'table-search-input';

    tableCard.insertBefore(searchInput, tableCard.querySelector('table'));

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const rows = tableCard.querySelectorAll('tbody tr');

        rows.forEach(row => {
            const text = row.innerText.toLowerCase();
            row.style.display = text.includes(query) ? '' : 'none';
        });
    });
}