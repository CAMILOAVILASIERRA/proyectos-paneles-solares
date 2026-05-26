/**
 * Solar Agent UI Controller - Enhanced with PDF Analysis
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide icons with fallback
    const initIcons = () => {
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    };
    initIcons();
    if (typeof PDFProcessor !== 'undefined') {
        PDFProcessor.init();
    }

    // Elements
    const elements = {
        wizard: document.getElementById('proposal-wizard'),
        createBtn: document.getElementById('create-btn'),
        closeBtn: document.querySelector('.close-modal'),
        wizardBody: document.getElementById('wizard-body'),
        nextBtn: document.getElementById('next-step'),
        prevBtn: document.getElementById('prev-step'),
        navItems: document.querySelectorAll('.nav-item'),
        viewTitle: document.getElementById('view-title'),
        aiInput: document.getElementById('ai-input'),
        useExampleBtn: document.getElementById('use-example-btn'),
        analyzeBtn: document.getElementById('analyze-btn'),
        billInput: document.getElementById('bill-input'),
        projectInput: document.getElementById('project-input'),
        uploadBillBtn: document.getElementById('upload-bill'),
        uploadProjectBtn: document.getElementById('upload-project'),
        extractionStatus: document.getElementById('extraction-status'),
        statusText: document.getElementById('status-text'),
        knowledgeList: document.getElementById('knowledge-list'),
        downloadBtn: document.getElementById('download-btn') || { style: {} } // Fallback
    };

    let currentStep = 1;
    const totalSteps = 4;
    let currentAIProposal = null;

    // --- Knowledge Base Management ---
    const updateKnowledgeUI = () => {
        const knowledge = JSON.parse(localStorage.getItem('solar_knowledge') || '[]');
        if (knowledge.length === 0) return;

        elements.knowledgeList.innerHTML = knowledge.map(item => `
            <div class="knowledge-item">
                <div class="knowledge-item-info">
                    <span class="knowledge-title">${item.content.type}</span>
                    <span class="knowledge-desc">${item.content.recommendation || item.content.summary}</span>
                </div>
                <span class="knowledge-tag">Dato Extraído</span>
            </div>
        `).join('');
        initIcons();
    };
    updateKnowledgeUI();

    // --- PDF Processing Logic ---
    const handleFileUpload = async (input, type) => {
        const file = input.files[0];
        if (!file) return;

        elements.extractionStatus.classList.remove('hidden');
        elements.statusText.textContent = `Analizando ${file.name}...`;

        try {
            const text = await PDFProcessor.extractText(file);
            let result;

            if (type === 'bill') {
                result = PDFProcessor.analyzeBill(text);
                elements.aiInput.value = `ANÁLISIS DE RECIBO:\n- Consumo: ${result.consumption} kWh\n- Sugerencia: ${result.recommendation}\n\n${elements.aiInput.value}`;
            } else {
                result = PDFProcessor.analyzeProject(text);
                elements.aiInput.value = `ANÁLISIS DE PROYECTO:\n- Potencia: ${result.powerNeeded} kW\n- Tipo: ${result.phases}\n\n${elements.aiInput.value}`;
            }

            PDFProcessor.saveToKnowledge(result);
            updateKnowledgeUI();

            elements.statusText.innerHTML = "<strong>Análisis completado.</strong> Ahora haz clic en el botón naranja de abajo.";
            elements.analyzeBtn.classList.add('pulse-glow');
            setTimeout(() => elements.extractionStatus.classList.add('hidden'), 3000);

        } catch (error) {
            console.error(error);
            elements.statusText.textContent = "Error al procesar PDF.";
        }
    };

    if (elements.uploadBillBtn) elements.uploadBillBtn.addEventListener('click', () => elements.billInput.click());
    if (elements.uploadProjectBtn) elements.uploadProjectBtn.addEventListener('click', () => elements.projectInput.click());

    if (elements.billInput) elements.billInput.addEventListener('change', () => handleFileUpload(elements.billInput, 'bill'));
    if (elements.projectInput) elements.projectInput.addEventListener('change', () => handleFileUpload(elements.projectInput, 'project'));

    // --- Wizard Navigation ---
    const openWizard = () => {
        elements.wizard.classList.remove('hidden');
        currentStep = 1;
        updateWizard();
    };

    const closeWizard = () => elements.wizard.classList.add('hidden');

    if (elements.createBtn) elements.createBtn.addEventListener('click', openWizard);
    if (elements.closeBtn) elements.closeBtn.addEventListener('click', closeWizard);

    if (elements.useExampleBtn) {
        elements.useExampleBtn.addEventListener('click', () => {
            elements.aiInput.value = `COTIZACIÓN CO022-26-1\nSISTEMA HÍBRIDO CONJUNTO COMPAR...`;
            elements.aiInput.focus();
        });
    }

    if (elements.analyzeBtn) {
        elements.analyzeBtn.addEventListener('click', () => {
            const inputText = elements.aiInput.value.trim();
            if (!inputText) return alert("Ingresa datos para analizar.");

            elements.analyzeBtn.innerHTML = '<span class="loading-spinner"></span> IA Analizando...';
            elements.analyzeBtn.disabled = true;

            setTimeout(() => {
                // CORE IA LOGIC: Generate proposal from text
                currentAIProposal = ProposalLogic.generateAIProposal(inputText);

                // Add to dashboard table for visibility
                addProposalToTable(currentAIProposal);

                elements.analyzeBtn.innerHTML = '<i data-lucide="cpu"></i> Analizar Requerimientos';
                elements.analyzeBtn.disabled = false;
                initIcons();
                openWizard();
            }, 1500);
        });
    }

    const addProposalToTable = (prop) => {
        const tbody = document.querySelector('.proposal-table tbody');
        const total = prop.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${prop.id}</td>
            <td>${prop.client.name}</td>
            <td><span class="badge active">${prop.type}</span></td>
            <td>${ProposalLogic.formatCurrency(total)}</td>
            <td><span class="badge active">IA Generada</span></td>
            <td><button class="btn btn-icon"><i data-lucide="eye"></i></button></td>
        `;
        tbody.prepend(row); // Put latest on top
        initIcons();
    };

    const updateWizard = () => {
        document.querySelectorAll('.step').forEach(s => {
            s.classList.toggle('active', parseInt(s.dataset.step) === currentStep);
        });
        renderStepContent();
        elements.prevBtn.style.visibility = (currentStep === 1) ? 'hidden' : 'visible';
        elements.nextBtn.textContent = (currentStep === totalSteps) ? 'Generar Propuesta' : 'Siguiente';
    };

    const renderStepContent = () => {
        let html = '';
        const prop = currentAIProposal || {
            client: { name: "Nuevo Cliente", project: "Sistema Solar" },
            type: "Híbrido",
            items: []
        };

        switch (currentStep) {
            case 1:
                html = `
                    <div class="form-group">
                        <label>Cliente / Proyecto</label>
                        <input type="text" value="${prop.client.name}" class="form-input">
                    </div>
                    <div class="form-group">
                        <label>Tipo de Proyecto</label>
                        <input type="text" value="${prop.client.project}" class="form-input">
                    </div>
                `;
                break;
            case 2:
                html = `
                    <div class="type-selector">
                        <div class="type-card ${prop.type === 'Híbrido' ? 'active' : ''}">
                            <h3>Híbrido</h3>
                            <p>Baterías + Red</p>
                        </div>
                        <div class="type-card ${prop.type === 'On Grid' ? 'active' : ''}">
                            <h3>On Grid</h3>
                            <p>Sincronizado</p>
                        </div>
                        <div class="type-card ${prop.type === 'Off Grid' ? 'active' : ''}">
                            <h3>Off Grid</h3>
                            <p>Aislado</p>
                        </div>
                    </div>
                `;
                break;
            case 3:
                const totalInversion = prop.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
                html = `
                    <div class="equipment-selection">
                        <div class="selection-header">
                            <h4>Equipos Seleccionados por IA</h4>
                            <span class="badge active">Optimizado</span>
                        </div>
                        <div class="suggested-items">
                            ${prop.items.map(item => `
                                <div class="item-row">
                                    <span>${item.name} (x${item.quantity})</span>
                                    <span>${ProposalLogic.formatCurrency(item.quantity * item.price)}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="total-row" style="margin-top: 15px; text-align: right; font-weight: 700; color: var(--primary);">
                            Inversión Estimada: ${ProposalLogic.formatCurrency(totalInversion)}
                        </div>
                    </div>`;
                break;
            case 4:
                html = `
                    <div class="preview-report">
                        <div class="report-header">
                            <div class="report-logo">K</div>
                            <div class="report-title">
                                <h3>PROPUESTA TÉCNICA AGENTE - ${prop.id}</h3>
                                <p>KANANCE INGENIERÍA</p>
                            </div>
                        </div>
                        <div class="report-data">
                            <p><strong>Configuración:</strong> ${prop.type}</p>
                            <p><strong>Proyecto:</strong> ${prop.client.project}</p>
                            <p><strong>Estado:</strong> Análisis inteligente completado.</p>
                        </div>
                        <div class="alert active" style="background: rgba(16, 185, 129, 0.1); color: var(--success); border: 1px solid var(--success);">
                            Propuesta lista para exportar a PDF.
                        </div>
                        <button class="btn btn-primary" id="download-trigger" style="margin-top:20px; width:100%">
                            <i data-lucide="download"></i> Descargar Propuesta PDF
                        </button>
                    </div>
                `;
                break;
        }
        elements.wizardBody.innerHTML = html;

        const trigger = document.getElementById('download-trigger');
        if (trigger) {
            trigger.addEventListener('click', () => {
                trigger.innerHTML = '<span class="loading-spinner"></span> Generando PDF...';
                setTimeout(() => {
                    alert("PDF Generado y descargado con éxito (Simulación).");
                    trigger.innerHTML = '<i data-lucide="check"></i> Descargado';
                }, 2000);
            });
        }
        initIcons();
    };

    if (elements.nextBtn) elements.nextBtn.addEventListener('click', () => {
        if (currentStep < totalSteps) { currentStep++; updateWizard(); }
        else { alert("Propuesta generada."); closeWizard(); }
    });

    if (elements.prevBtn) elements.prevBtn.addEventListener('click', () => {
        if (currentStep > 1) { currentStep--; updateWizard(); }
    });

    // Sidebar navigation
    elements.navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            elements.navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            elements.viewTitle.textContent = item.querySelector('span').textContent;

            if (item.dataset.view === 'new-proposal') openWizard();
            else if (item.dataset.view === 'ai-chat') renderAIChat();
            else if (item.dataset.view === 'dashboard') {
                location.reload(); // Quick way to reset dashboard view
            }
        });
    });

    const renderAIChat = () => {
        elements.wizard.classList.add('hidden'); // Ensure wizard is hidden
        const contentArea = document.getElementById('content-area');
        contentArea.innerHTML = `
            <div class="chat-container">
                <div class="chat-messages" id="chat-messages">
                    <div class="message ai">
                        <p>Hola, soy tu Agente Solar. He analizado los documentos en tu Base de Conocimiento. ¿En qué puedo ayudarte hoy?</p>
                    </div>
                </div>
                <div class="chat-input-area">
                    <input type="text" id="user-msg" placeholder="Pregunta sobre los recibos o el proyecto...">
                    <button class="btn btn-primary" id="send-msg">Enviar</button>
                </div>
            </div>
        `;

        const sendBtn = document.getElementById('send-msg');
        const userMsg = document.getElementById('user-msg');
        const messages = document.getElementById('chat-messages');

        const processMessage = () => {
            const query = userMsg.value.toLowerCase();
            if (!query) return;

            // Add user message
            messages.innerHTML += `<div class="message user"><p>${userMsg.value}</p></div>`;
            userMsg.value = '';

            // AI "Reasoning" over Knowledge
            setTimeout(() => {
                const knowledge = JSON.parse(localStorage.getItem('solar_knowledge') || '[]');
                let response = "Hmm, no encuentro información específica sobre eso en los documentos subidos. ¿Podrías subir un recibo o proyecto para darte una respuesta técnica?";

                if (query.includes("recibo") || query.includes("consumo")) {
                    const bill = knowledge.find(k => k.content.type === "Recibo de Luz");
                    if (bill) response = `Según el recibo procesado, el consumo es de ${bill.content.consumption} kWh. ${bill.content.recommendation}`;
                } else if (query.includes("proyecto") || query.includes("potencia")) {
                    const proj = knowledge.find(k => k.content.type === "Proyecto Técnico");
                    if (proj) response = `El proyecto analizado requiere una potencia de ${proj.content.powerNeeded} kW y es de tipo ${proj.content.phases}.`;
                } else if (query.includes("propuesta") || query.includes("cotización") || query.includes("cuánto")) {
                    if (currentAIProposal) {
                        const total = currentAIProposal.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
                        response = `La propuesta actual es un sistema **${currentAIProposal.type}** para el proyecto "${currentAIProposal.client.project}". La inversión estimada es de **${ProposalLogic.formatCurrency(total)}**.`;
                    }
                }

                messages.innerHTML += `<div class="message ai"><p>${response}</p></div>`;
                messages.scrollTop = messages.scrollHeight;
            }, 600);
        };

        sendBtn.addEventListener('click', processMessage);
        userMsg.addEventListener('keypress', (e) => { if (e.key === 'Enter') processMessage(); });
        initIcons();
    };
});
