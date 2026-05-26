/**
 * Solar Proposal Logic
 * Handles data structures, calculations, and templates for photovoltaic systems.
 */

const ProposalLogic = {
    // Current state
    currentProposal: {
        id: "NEW-" + Date.now(),
        client: {
            name: "",
            location: "",
            project: ""
        },
        type: "Híbrido", // Híbrido, On Grid, Off Grid
        sections: []
    },

    // Standard types
    systemTypes: ["Híbrido", "On Grid", "Off Grid"],

    // Default items for quick insertion (inspired by the example)
    catalog: [
        { name: "Panel solar bifacial monocristalino 710 W", price: 734850, unit: "ud" },
        { name: "Inversor cargador 3000 W 48V", price: 1987005, unit: "ud" },
        { name: "Pack 3 ud baterías litio 48 V 2.4 kWh", price: 11782785, unit: "ud" },
        { name: "Pack 4 ud baterías gel 12V 300 Ah", price: 8287334.70, unit: "ud" },
        { name: "Controlador MPPT 100A 48V", price: 3277500, unit: "ud" },
        { name: "Diseño e Ingeniería", price: 6900000, unit: "ud" },
        { name: "Tablero de control", price: 4600000, unit: "ud" },
        { name: "Puesta a tierra", price: 4600000, unit: "ud" }
    ],

    /**
     * Calculate section total
     */
    calculateSectionTotal(items) {
        return items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    },

    /**
     * Format currency (COP)
     */
    formatCurrency(amount) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount);
    },

    /**
     * Generate Summary Text for the "Agent" output
     */
    generateSummary(proposal) {
        let text = `Resumen de Propuesta para ${proposal.client.name}\n`;
        text += `Tipo de Sistema: ${proposal.type}\n`;
        text += `----------------------------------\n`;

        proposal.sections.forEach(section => {
            text += `${section.title}: ${this.formatCurrency(this.calculateSectionTotal(section.items))}\n`;
        });

        return text;
    },

    /**
     * Generate AI Proposal from raw text requirements
     */
    generateAIProposal(text) {
        const lowerText = text.toLowerCase();
        const proposal = {
            id: "PRO-" + Math.floor(Math.random() * 10000),
            client: { name: "Cliente Analizado", location: "Determinando..." },
            type: "Híbrido",
            items: []
        };

        // Extraction logic
        if (lowerText.includes("on grid") || lowerText.includes("conectado")) proposal.type = "On Grid";
        if (lowerText.includes("off grid") || lowerText.includes("aislado")) proposal.type = "Off Grid";

        // Auto-dimensioning logic (Simplified AI)
        if (lowerText.includes("bomba") || lowerText.includes("7.5kw")) {
            // Large system (Pumping)
            proposal.client.project = "Sistema de Bombeo Solar";
            proposal.items.push({ ...this.catalog[0], quantity: 64 }); // Panels
            proposal.items.push({ ...this.catalog[1], quantity: 3, name: "Inversor Industrial 10kW" }); // Inverters
            proposal.items.push({ ...this.catalog[2], quantity: 6 }); // Lithium packs
        } else {
            // Residential system
            proposal.client.project = "Residencial Autonómo";
            proposal.items.push({ ...this.catalog[0], quantity: 4 }); // Panels
            proposal.items.push({ ...this.catalog[1], quantity: 3 }); // Inverters
            proposal.items.push({ ...this.catalog[2], quantity: 1 }); // Lithium pack
        }

        // Add standard items
        proposal.items.push({ ...this.catalog[5], quantity: 1 }); // Engineering
        proposal.items.push({ ...this.catalog[6], quantity: 1 }); // Control Panel
        proposal.items.push({ ...this.catalog[7], quantity: 1 }); // Grounding

        return proposal;
    },

    /**
     * Get Sample Data from User Example
     */
    getSampleData() {
        return {
            id: "CO022-26-1",
            client: {
                name: "CONJUNTO RESIDENCIAL COMPAR",
                location: "BOGOTÁ",
                project: "SISTEMA FOTOVOLTAICO HÍBRIDO PARA GENERACIÓN AUTÓNOMA"
            },
            type: "Híbrido",
            sections: [
                {
                    id: "s1",
                    title: "Áreas Comunes y Ascensores",
                    alternatives: [
                        {
                            name: "Litio",
                            items: [
                                { description: "Panel solar bifacial monocristalino 710 W", quantity: 4, price: 734850 },
                                { description: "Inversor cargador 3000 W 48V", quantity: 3, price: 1987005 },
                                { description: "Pack 3 ud baterías litio 48 V 2.4 kWh", quantity: 1, price: 11782785 },
                                { description: "Controlador MPPT 100A 48V", quantity: 1, price: 3277500 }
                            ]
                        }
                    ]
                }
            ]
        };
    }
};

if (typeof window !== 'undefined') {
    window.ProposalLogic = ProposalLogic;
}
