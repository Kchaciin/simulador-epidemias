// ============================================
// Pantalla de Resultados
// Responsable: Jorge Ordoñez
// ============================================

export class ResultsScreen {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if(!this.container) return;
        
        // Estilos base de la pantalla (Modal Overlay)
        this.container.className = 'results-overlay';
        this.container.style.display = 'none'; // Oculto por defecto
    }

    show(stats) {
        // Prevenir NaN o infinitos si la simulación duró muy poco
        const tasaMortalidad = stats.totalInfected > 0 
            ? ((stats.totalDead / stats.totalInfected) * 100).toFixed(1) 
            : 0;

        this.container.innerHTML = `
            <div class="results-modal animate-in">
                <div class="results-header">
                    <h1 class="results-title">Simulación Finalizada</h1>
                    <p class="results-subtitle">Resumen Epidemiológico de San Felipe</p>
                </div>
                
                <div class="results-grid">
                    <div class="result-card">
                        <span class="result-label">Duración Total</span>
                        <span class="result-value font-mono text-primary">${stats.duration} Días</span>
                    </div>
                    
                    <div class="result-card">
                        <span class="result-label">Total Contagiados</span>
                        <span class="result-value font-mono text-e">${stats.totalInfected}</span>
                    </div>

                    <div class="result-card">
                        <span class="result-label">Total Fallecidos</span>
                        <span class="result-value font-mono text-d">${stats.totalDead}</span>
                    </div>

                    <div class="result-card">
                        <span class="result-label">Pico de Infectados</span>
                        <span class="result-value font-mono text-i">${stats.peakInfected}</span>
                        <span class="result-sublabel">Día ${stats.peakDay}</span>
                    </div>

                    <div class="result-card">
                        <span class="result-label">Tasa Mortalidad</span>
                        <span class="result-value font-mono text-i-grave">${tasaMortalidad}%</span>
                    </div>

                    <div class="result-card">
                        <span class="result-label">R₀ Máximo</span>
                        <span class="result-value font-mono text-primary">${stats.maxR0.toFixed(2)}</span>
                    </div>

                    <div class="result-card">
                        <span class="result-label">Recuperados</span>
                        <span class="result-value font-mono text-r">${stats.totalRecovered}</span>
                    </div>
                    
                    <div class="result-card">
                        <span class="result-label">Vacunados</span>
                        <span class="result-value font-mono text-v">${stats.totalVaccinated}</span>
                    </div>
                </div>

                <div class="results-actions">
                    <button class="btn-primary" id="btn-restart">
                        Nueva Simulación
                    </button>
                    <button class="btn-intervention" id="btn-export">
                        📄 Exportar PDF
                    </button>
                </div>
            </div>
        `;

        this.container.style.display = 'flex';

        // Lógica de botones
        document.getElementById('btn-restart').addEventListener('click', () => {
            window.location.reload(); // Forma más sencilla de reiniciar por ahora
        });
        
        document.getElementById('btn-export').addEventListener('click', () => {
            // Creamos una ventana temporal para imprimir
            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                <head>
                    <title>Reporte Epidemiológico - Simulador</title>
                    <style>
                        body { font-family: 'Inter', sans-serif; padding: 40px; color: #111; }
                        h1 { color: #312e81; border-bottom: 2px solid #e0e7ff; padding-bottom: 10px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { text-align: left; padding: 12px; border-bottom: 1px solid #ddd; }
                        th { background-color: #f3f4f6; color: #374151; }
                        .footer { margin-top: 50px; font-size: 12px; color: #6b7280; text-align: center; }
                    </style>
                </head>
                <body>
                    <h1>Reporte Final de Simulación</h1>
                    <p><strong>Ubicación:</strong> San Felipe, Yaracuy</p>
                    <p><strong>Fecha del reporte:</strong> ${new Date().toLocaleDateString()}</p>
                    
                    <table>
                        <tr><th>Métrica</th><th>Valor</th></tr>
                        <tr><td>Duración Total</td><td>${stats.duration} días</td></tr>
                        <tr><td>Total Contagiados</td><td>${stats.totalInfected}</td></tr>
                        <tr><td>Total Fallecidos</td><td>${stats.totalDead}</td></tr>
                        <tr><td>Pico de Infectados</td><td>${stats.peakInfected} (Día ${stats.peakDay})</td></tr>
                        <tr><td>Tasa de Mortalidad</td><td>${tasaMortalidad}%</td></tr>
                        <tr><td>R₀ Máximo Observado</td><td>${stats.maxR0.toFixed(2)}</td></tr>
                        <tr><td>Recuperados</td><td>${stats.totalRecovered}</td></tr>
                        <tr><td>Vacunados</td><td>${stats.totalVaccinated}</td></tr>
                    </table>

                    <div class="footer">
                        Generado automáticamente por el Simulador de Epidemias
                    </div>
                </body>
                </html>
            `);
            printWindow.document.close();
            // Esperar a que cargue el DOM de la nueva ventana antes de imprimir
            setTimeout(() => {
                printWindow.print();
                // Opcional: printWindow.close();
            }, 500);
        });
    }

    hide() {
        this.container.style.display = 'none';
        this.container.innerHTML = ''; // Limpiar DOM
    }
}
