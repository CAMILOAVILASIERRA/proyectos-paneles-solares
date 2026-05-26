/**
 * PDF Processor Module
 * Handles file reading and information extraction using PDF.js
 */

const PDFProcessor = {
    // Initialize PDF.js worker
    init() {
        if (typeof pdfjsLib !== 'undefined') {
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
        }
    },

    /**
     * Extract text from PDF File
     */
    async extractText(file) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = "";

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(" ");
            fullText += pageText + "\n";
        }

        return fullText;
    },

    /**
     * Smart Analysis of Electricity Bill (Colombia focus)
     */
    analyzeBill(text) {
        const analysis = {
            type: "Recibo de Luz",
            consumption: 0, // kWh
            costPerKwh: 0,
            totalPay: 0,
            stratum: "",
            recommendation: ""
        };

        // Extraction Patterns (Basic AI-like regex)
        const consumptionMatch = text.match(/(\d+)\s*(kWh|KVH|KWH)/i);
        const costMatch = text.match(/(CU|C\.U\.|Valor kWh|Costo kWh)\s*(\d+[.,]\d+)/i);
        const totalMatch = text.match(/(Total a pagar|Valor total|Total mes)\s*(\d+([.,]\d+)*)/i);
        const stratumMatch = text.match(/Estrato\s*(\d)/i);

        if (consumptionMatch) analysis.consumption = parseFloat(consumptionMatch[1]);
        if (costMatch) analysis.costPerKwh = parseFloat(costMatch[2].replace(',', '.'));
        if (totalMatch) analysis.totalPay = parseFloat(totalMatch[2].replace(/[.,]/g, (m, offset, str) => (offset === str.lastIndexOf('.') || offset === str.lastIndexOf(',')) ? '.' : ''));
        if (stratumMatch) analysis.stratum = stratumMatch[1];

        // "AI" Reasoning Logic
        if (analysis.consumption > 200) {
            analysis.recommendation = "Consumo alto detectado. Se recomienda sistema híbrido con mínimo 8 paneles.";
        } else {
            analysis.recommendation = "Consumo moderado. Un sistema On-Grid de 4-6 paneles sería eficiente.";
        }

        return analysis;
    },

    /**
     * Smart Analysis of Project Document
     */
    analyzeProject(text) {
        const analysis = {
            type: "Proyecto Técnico",
            powerNeeded: 0, // kW
            phases: "Monofásico",
            location: "No detectada",
            summary: "Extracción automática finalizada."
        };

        // Search for keywords
        if (text.toLowerCase().includes("trifásico") || text.toLowerCase().includes("trifásico")) analysis.phases = "Trifásico";

        const powerMatch = text.match(/(\d+[,.]?\d*)\s*(KW|Kvp|Kilovatios)/i);
        if (powerMatch) analysis.powerNeeded = parseFloat(powerMatch[1].replace(',', '.'));

        const cityMatch = text.match(/(Bogotá|Medellín|Cali|Barranquilla|Cartagena|Pereira)/i);
        if (cityMatch) analysis.location = cityMatch[0];

        return analysis;
    },

    /**
     * Memory / Knowledge Base Integration
     * Keeps track of extracted info to "feed" the agent
     */
    saveToKnowledge(data) {
        const knowledge = JSON.parse(localStorage.getItem('solar_knowledge') || '[]');
        knowledge.push({
            date: new Date().toISOString(),
            content: data
        });
        localStorage.setItem('solar_knowledge', JSON.stringify(knowledge));
    }
};

window.PDFProcessor = PDFProcessor;
