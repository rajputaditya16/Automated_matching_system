const API_URL = "http://localhost:8000";

const state = {
    normalFile: null,
    masterFile: null,
    normalCols: [],
    masterCols: [],
    normalDtypes: {},
    masterDtypes: {},
    step: 1
};

// DOM Elements
const views = {
    upload: document.getElementById('view-upload'),
    preview: document.getElementById('view-preview'),
    mapping: document.getElementById('view-mapping'),
    processing: document.getElementById('view-processing'),
    results: document.getElementById('view-results')
};

const steps = document.querySelectorAll('.step');

// --- Navigation ---
function goToStep(stepNum) {
    state.step = stepNum;

    // Update Header Steps
    steps.forEach(s => {
        const sNum = parseInt(s.dataset.step);
        s.classList.remove('active', 'completed');
        if (sNum === stepNum) s.classList.add('active');
        if (sNum < stepNum) s.classList.add('completed');
    });

    // Toggle Views
    Object.values(views).forEach(el => el.classList.add('hidden'));

    if (stepNum === 1) views.upload.classList.remove('hidden');
    if (stepNum === 2) views.preview.classList.remove('hidden');
    if (stepNum === 3) views.mapping.classList.remove('hidden');
    if (stepNum === 4) views.processing.classList.remove('hidden');
    if (stepNum === 5) views.results.classList.remove('hidden');
}

// --- Upload Logic ---
function setupUpload(type) {
    const dropZone = document.getElementById(`drop-${type}`);
    const fileInput = document.getElementById(`file-${type}`);
    const status = document.getElementById(`status-${type}`);

    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files, type);
    });

    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files, type);
    });

    function handleFiles(files, type) {
        if (files.length > 0) {
            const file = files[0];
            const validExtensions = ['.csv', '.xlsx', '.xls'];
            const fileName = file.name.toLowerCase();
            const isValid = validExtensions.some(ext => fileName.endsWith(ext));

            if (!isValid) {
                status.textContent = "Error: Please upload a valid CSV or Excel file.";
                status.className = "file-status error";
                return;
            }

            // Upload to Backend
            uploadFile(file, type);
        }
    }

    async function uploadFile(file, type) {
        status.textContent = "Uploading...";
        status.className = "file-status";

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch(`${API_URL}/upload-${type}`, {
                method: 'POST',
                body: formData
            });

            if (!res.ok) throw new Error("Upload failed");

            const data = await res.json();

            // Store state
            state[`${type}File`] = file;
            state[`${type}Cols`] = data.columns;
            state[`${type}Dtypes`] = data.dtypes;

            // Render Preview Table
            renderTable(type, data.columns, data.preview, data.dtypes);

            status.textContent = `Loaded: ${file.name} (${data.row_count} rows)`;
            status.className = "file-status success";

            checkUploadsComplete();

        } catch (err) {
            console.error(err);
            status.textContent = "Error communicating with server.";
            status.className = "file-status error";
        }
    }
}

function renderTable(type, cols, rows, dtypes) {
    const container = document.getElementById(`preview-${type}`);
    let html = '<table><thead><tr>';
    cols.forEach(c => {
        const dtype = dtypes[c] || '';
        html += `<th>${c} <div style="font-size:0.7em; opacity:0.75; font-weight:400; margin-top:0.2em">${dtype}</div></th>`;
    });
    html += '</tr></thead><tbody>';

    rows.forEach(row => {
        html += '<tr>';
        cols.forEach(c => {
            const val = row[c] === null ? '' : row[c];
            html += `<td>${val}</td>`;
        });
        html += '</tr>';
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

function checkUploadsComplete() {
    if (state.normalFile && state.masterFile) {
        document.getElementById('btn-to-preview').disabled = false;
    }
}

// --- Mapping Logic ---
function addMappingRow() {
    const container = document.getElementById('mapping-container');
    const div = document.createElement('div');
    div.className = 'mapping-row';

    const selectNorm = document.createElement('select');
    selectNorm.className = 'select-norm';
    selectNorm.innerHTML = `<option value="">Select Normal Column...</option>` +
        state.normalCols.map(c => `<option value="${c}">${c} (${state.normalDtypes[c]})</option>`).join('');

    const arrow = document.createElement('span');
    arrow.innerHTML = "➜";
    arrow.style.color = "var(--text-muted)";

    const selectMast = document.createElement('select');
    selectMast.className = 'select-mast';
    selectMast.innerHTML = `<option value="">Select Master Column...</option>` +
        state.masterCols.map(c => `<option value="${c}">${c} (${state.masterDtypes[c]})</option>`).join('');

    const warning = document.createElement('div');
    warning.className = 'mapping-warning hidden';
    warning.style.color = '#dc2626'; // Error Red
    warning.style.backgroundColor = '#fef2f2';
    warning.style.padding = '0.2rem 0.6rem';
    warning.style.borderRadius = '6px';
    warning.style.border = '1px solid #fee2e2';
    warning.style.fontSize = '0.75rem';
    warning.style.fontWeight = '600';
    warning.style.marginLeft = '0.5rem';
    warning.innerText = '⚠️ Type Mismatch';

    // Add change listeners for validation
    const validate = () => {
        const nVal = selectNorm.value;
        const mVal = selectMast.value;
        if (nVal && mVal) {
            const nType = state.normalDtypes[nVal];
            const mType = state.masterDtypes[mVal];
            // Simple string matching of types. 
            // Int64 vs int64 is fine. int64 vs object (string) is mismatch.
            if (nType !== mType) {
                warning.classList.remove('hidden');
            } else {
                warning.classList.add('hidden');
            }
        } else {
            warning.classList.add('hidden');
        }
    };

    selectNorm.onchange = validate;
    selectMast.onchange = validate;

    const removeBtn = document.createElement('button');
    removeBtn.textContent = "✕";
    removeBtn.style.background = "none";
    removeBtn.style.border = "none";
    removeBtn.style.cursor = "pointer";
    removeBtn.style.color = "var(--error)";
    removeBtn.style.fontSize = "1.2rem";
    removeBtn.onclick = () => div.remove();

    div.appendChild(selectNorm);
    div.appendChild(arrow);
    div.appendChild(selectMast);
    div.appendChild(warning);
    div.appendChild(removeBtn);

    container.appendChild(div);
}

// --- Initialization ---
setupUpload('normal');
setupUpload('master');

document.getElementById('btn-to-preview').addEventListener('click', () => goToStep(2));
document.getElementById('btn-to-mapping').addEventListener('click', () => {
    goToStep(3);
    // Add first row if empty
    if (document.getElementById('mapping-container').children.length === 0) {
        addMappingRow();
    }
});
document.getElementById('btn-add-mapping').addEventListener('click', addMappingRow);

// --- Execution ---
document.getElementById('btn-run-automation').addEventListener('click', async () => {
    // Gather Mapping
    const rows = document.querySelectorAll('.mapping-row');
    const mapping = {};
    let valid = true;

    rows.forEach(row => {
        const selects = row.querySelectorAll('select');
        const norm = selects[0].value;
        const mast = selects[1].value;
        if (norm && mast) {
            mapping[norm] = mast;
        }
    });

    if (Object.keys(mapping).length === 0) {
        alert("Please map at least one column.");
        return;
    }

    goToStep(4);

    // Simulate Progress
    const bar = document.getElementById('progress-bar');
    const status = document.getElementById('process-status');

    let progress = 0;
    const interval = setInterval(() => {
        progress += 5;
        if (progress > 90) clearInterval(interval);
        bar.style.width = `${progress}%`;
    }, 100);

    try {
        const res = await fetch(`${API_URL}/run-automation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(mapping)
        });

        if (!res.ok) throw new Error("Automation failed");

        const data = await res.json();

        clearInterval(interval);
        bar.style.width = "100%";
        status.textContent = "Complete!";

        setTimeout(() => {
            showResults(data.stats);
        }, 500);

    } catch (err) {
        console.error(err);
        clearInterval(interval);
        status.textContent = "Error: " + err.message;
        status.style.color = "var(--error)";
    }
});

function showResults(stats) {
    goToStep(5);
    const container = document.getElementById('stats-container');
    container.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${stats.total_records}</div>
            <div class="stat-label">Total Records</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" style="color:var(--success)">${stats.matched_records}</div>
            <div class="stat-label">Matched</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" style="color:var(--error)">${stats.unmatched_records}</div>
            <div class="stat-label">New IDs Generated</div>
        </div>
    `;
}

document.getElementById('btn-download').addEventListener('click', () => {
    window.location.href = `${API_URL}/download-result`;
});
