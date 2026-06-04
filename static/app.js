document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // Application State Variables
    // -------------------------------------------------------------
    let currentSides = 6;
    let currentCount = 2;
    let currentTheme = 'neon-blue';
    let isRolling = false;

    // -------------------------------------------------------------
    // DOM Element Selectors
    // -------------------------------------------------------------
    const bodyEl = document.body;
    const btnRoll = document.getElementById('btn-roll-dice');
    const btnClearHistory = document.getElementById('btn-clear-history');
    
    const diceCountSlider = document.getElementById('dice-count-slider');
    const diceCountVal = document.getElementById('dice-count-val');
    const btnQtyMinus = document.getElementById('btn-qty-minus');
    const btnQtyPlus = document.getElementById('btn-qty-plus');
    
    const diceTypeSelector = document.getElementById('dice-type-selector');
    const themeSelector = document.querySelector('.theme-grid');
    const arenaStage = document.getElementById('arena-stage');
    const resultBanner = document.getElementById('result-banner');
    
    // Stats elements
    const statTotalRolls = document.getElementById('stat-total-rolls');
    const statSumTotal = document.getElementById('stat-sum-total');
    const statAvgTotal = document.getElementById('stat-avg-total');
    const statMinMax = document.getElementById('stat-min-max');
    const distributionChart = document.getElementById('distribution-chart');
    
    // History elements
    const historyTbody = document.getElementById('history-tbody');

    // -------------------------------------------------------------
    // Initialization
    // -------------------------------------------------------------
    bodyEl.className = `theme-${currentTheme}`;
    updateDiceCount(currentCount);
    loadArenaPlaceholders();
    fetchStats();
    fetchHistory();

    // -------------------------------------------------------------
    // Event Listeners: Configuration
    // -------------------------------------------------------------
    
    // Dice Type Selection
    diceTypeSelector.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.btn-dice-type');
        if (!targetBtn || isRolling) return;
        
        document.querySelectorAll('.btn-dice-type').forEach(btn => btn.classList.remove('active'));
        targetBtn.classList.add('active');
        
        currentSides = parseInt(targetBtn.dataset.sides);
        loadArenaPlaceholders();
    });

    // Slider Quantity Input
    diceCountSlider.addEventListener('input', (e) => {
        if (isRolling) {
            diceCountSlider.value = currentCount; // Prevent slide during rolls
            return;
        }
        updateDiceCount(parseInt(e.target.value));
    });

    // Qty Increment/Decrement Buttons
    btnQtyMinus.addEventListener('click', () => {
        if (isRolling || currentCount <= 1) return;
        updateDiceCount(currentCount - 1);
    });

    btnQtyPlus.addEventListener('click', () => {
        if (isRolling || currentCount >= 10) return;
        updateDiceCount(currentCount + 1);
    });

    function updateDiceCount(newVal) {
        currentCount = newVal;
        diceCountSlider.value = currentCount;
        diceCountVal.textContent = currentCount;
        loadArenaPlaceholders();
    }

    // Aesthetic Theme Selection
    themeSelector.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.btn-theme');
        if (!targetBtn) return;
        
        document.querySelectorAll('.btn-theme').forEach(btn => btn.classList.remove('active'));
        targetBtn.classList.add('active');
        
        currentTheme = targetBtn.dataset.theme;
        bodyEl.className = `theme-${currentTheme}`;
    });

    // -------------------------------------------------------------
    // Event Listeners: Operations (Roll, Clear)
    // -------------------------------------------------------------
    btnRoll.addEventListener('click', rollDice);
    
    // Keyboard support: Space bar triggers Roll
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && document.activeElement.tagName !== 'BUTTON' && document.activeElement.tagName !== 'INPUT') {
            e.preventDefault();
            rollDice();
        }
    });

    btnClearHistory.addEventListener('click', async () => {
        if (confirm('Are you sure you want to clear all roll data? This cannot be undone.')) {
            try {
                const response = await fetch('/api/history', { method: 'DELETE' });
                if (response.ok) {
                    resultBanner.textContent = 'History cleared.';
                    resultBanner.className = 'roll-result-banner';
                    fetchStats();
                    fetchHistory();
                }
            } catch (err) {
                console.error('Error clearing history:', err);
            }
        }
    });

    // -------------------------------------------------------------
    // Render Functions
    // -------------------------------------------------------------

    // Returns SVG nodes with detailed internal lines to simulate 3D facets
    function getDiceSvgHTML(sides) {
        let pathStr = '';
        let linePaths = '';
        
        switch (sides) {
            case 4: // Tetrahedron (Triangle)
                pathStr = "M 50 10 L 90 80 L 10 80 Z";
                linePaths = `
                    <line x1="50" y1="10" x2="50" y2="55" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="90" y1="80" x2="50" y2="55" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="10" y1="80" x2="50" y2="55" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                `;
                break;
            case 8: // Octahedron (Diamond)
                pathStr = "M 50 5 L 90 50 L 50 95 L 10 50 Z";
                linePaths = `
                    <line x1="10" y1="50" x2="90" y2="50" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="50" y1="5" x2="50" y2="95" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="50" y1="5" x2="10" y2="50" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="50" y1="95" x2="90" y2="50" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                `;
                break;
            case 10: // Decahedron (Kite-like)
                pathStr = "M 50 5 L 90 30 L 50 95 L 10 30 Z";
                linePaths = `
                    <line x1="50" y1="5" x2="50" y2="55" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="10" y1="30" x2="50" y2="55" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="90" y1="30" x2="50" y2="55" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="50" y1="55" x2="50" y2="95" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                `;
                break;
            case 12: // Dodecahedron (Pentagon Outline + Pentagonal Core)
                pathStr = "M 50 5 L 90 35 L 75 85 L 25 85 L 10 35 Z";
                linePaths = `
                    <!-- Central Pentagon -->
                    <polygon points="50,32 72,48 64,72 36,72 28,48" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <!-- Radials connecting outer vertices -->
                    <line x1="50" y1="5" x2="50" y2="32" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="90" y1="35" x2="72" y2="48" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="75" y1="85" x2="64" y2="72" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="25" y1="85" x2="36" y2="72" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="10" y1="35" x2="28" y2="48" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                `;
                break;
            case 20: // Icosahedron (Hexagon + Central Triangle)
                pathStr = "M 50 5 L 90 28 L 90 72 L 50 95 L 10 72 L 10 28 Z";
                linePaths = `
                    <!-- Central Triangle -->
                    <polygon points="50,30 74,68 26,68" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
                    <!-- Connection lines -->
                    <line x1="50" y1="5" x2="50" y2="30" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="90" y1="28" x2="50" y2="30" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="10" y1="28" x2="50" y2="30" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    
                    <line x1="90" y1="28" x2="74" y2="68" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="90" y1="72" x2="74" y2="68" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="50" y1="95" x2="74" y2="68" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    
                    <line x1="10" y1="28" x2="26" y2="68" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="10" y1="72" x2="26" y2="68" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                    <line x1="50" y1="95" x2="26" y2="68" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>
                `;
                break;
        }
        
        return `
            <svg viewBox="0 0 100 100" class="poly-svg">
                <path class="poly-shape" d="${pathStr}" />
                ${linePaths}
            </svg>
        `;
    }

    // Renders static placeholders of active dice configs prior to roll animations
    function loadArenaPlaceholders() {
        arenaStage.innerHTML = '';
        
        for (let i = 0; i < currentCount; i++) {
            if (currentSides === 6) {
                // 3D D6 Template insertion
                const template = document.querySelector('.dice-template-d6').cloneNode(true);
                const diceContainer = document.createElement('div');
                diceContainer.className = 'dice-container';
                
                const dice3D = template.querySelector('.dice-3d');
                dice3D.classList.add('show-1'); // Initial face view
                diceContainer.appendChild(dice3D);
                arenaStage.appendChild(diceContainer);
            } else {
                // Polyhedral Flat-3D template insertion
                const template = document.querySelector('.dice-template-poly').cloneNode(true);
                const container = document.createElement('div');
                container.className = 'poly-container';
                
                const dicePoly = template.querySelector('.dice-poly');
                dicePoly.innerHTML = getDiceSvgHTML(currentSides);
                
                const valSpan = document.createElement('span');
                valSpan.className = 'poly-value';
                valSpan.textContent = currentSides; // Initial face shows max value
                
                dicePoly.appendChild(valSpan);
                container.appendChild(dicePoly);
                arenaStage.appendChild(container);
            }
        }
    }

    // -------------------------------------------------------------
    // Controller Logic: Roll Handling
    // -------------------------------------------------------------
    async function rollDice() {
        if (isRolling) return;
        isRolling = true;
        
        // UI Visual Feedback
        btnRoll.disabled = true;
        btnRoll.querySelector('i').classList.add('fa-spin');
        resultBanner.textContent = 'Rolling...';
        resultBanner.className = 'roll-result-banner';

        // 1. Instantly trigger the visual spin animations for satisfying responsiveness
        const diceElements = [];
        if (currentSides === 6) {
            const containers = arenaStage.querySelectorAll('.dice-container');
            containers.forEach(container => {
                const dice3D = container.querySelector('.dice-3d');
                // Strip existing show-X classes
                dice3D.className = 'dice-3d rolling';
                diceElements.push(dice3D);
            });
        } else {
            const containers = arenaStage.querySelectorAll('.poly-container');
            containers.forEach(container => {
                const dicePoly = container.querySelector('.dice-poly');
                dicePoly.classList.add('rolling');
                diceElements.push(dicePoly);
            });
        }

        // 2. Fetch the roll outcomes from Flask backend REST API
        let rollData = null;
        try {
            const response = await fetch('/api/roll', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ count: currentCount, sides: currentSides })
            });
            
            if (response.ok) {
                rollData = await response.json();
            } else {
                throw new Error('API request failed');
            }
        } catch (error) {
            console.error('API roll failed, falling back to local client generation:', error);
            // Fallback values if backend is unreachable
            const fallbackRolls = Array.from({ length: currentCount }, () => Math.floor(Math.random() * currentSides) + 1);
            rollData = {
                rolls: fallbackRolls,
                total: fallbackRolls.reduce((a, b) => a + b, 0),
                count: currentCount,
                sides: currentSides,
                timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19)
            };
        }

        // 3. Synchronize visual animations ending with API responses
        setTimeout(() => {
            // Apply rolled values to elements
            rollData.rolls.forEach((val, index) => {
                const el = diceElements[index];
                if (!el) return;
                
                if (currentSides === 6) {
                    el.classList.remove('rolling');
                    // Add correct 3D rotate angles
                    el.classList.add(`show-${val}`);
                } else {
                    el.classList.remove('rolling');
                    const valSpan = el.querySelector('.poly-value');
                    if (valSpan) {
                        valSpan.textContent = val;
                        valSpan.style.opacity = 1;
                    }
                }
            });

            // Update banner
            resultBanner.textContent = `Rolled: ${rollData.total}  (${rollData.rolls.join(' + ')})`;
            resultBanner.classList.add('success');

            // Refresh UI dashboards
            fetchStats();
            fetchHistory();

            // Enable Roll Button again
            isRolling = false;
            btnRoll.disabled = false;
            btnRoll.querySelector('i').classList.remove('fa-spin');
        }, 1200); // 1.2s matches CSS spin transitions
    }

    // -------------------------------------------------------------
    // Data Sync: Fetch Statistics
    // -------------------------------------------------------------
    async function fetchStats() {
        try {
            const response = await fetch('/api/stats');
            if (!response.ok) return;
            const stats = await response.json();

            // Populate text values
            statTotalRolls.textContent = stats.total_rolls;
            statSumTotal.textContent = stats.sum_total;
            statAvgTotal.textContent = stats.avg_total;
            statMinMax.textContent = stats.total_rolls > 0 ? `${stats.min_total} / ${stats.max_total}` : '0 / 0';

            // Populate Chart
            distributionChart.innerHTML = '';
            
            if (stats.total_rolls === 0) {
                distributionChart.innerHTML = '<p class="no-data-msg">No roll history data available. Start rolling to generate statistics!</p>';
                return;
            }

            // Draw horizontal distribution chart
            // We want to show distributions for all faces based on current dice type
            for (let i = 1; i <= currentSides; i++) {
                const data = stats.face_distribution[i] || { count: 0, percentage: 0 };
                
                const row = document.createElement('div');
                row.className = 'chart-row';
                
                row.innerHTML = `
                    <span class="chart-label">${i}</span>
                    <div class="chart-bar-container">
                        <div class="chart-bar-fill" style="width: ${data.percentage}%"></div>
                    </div>
                    <span class="chart-bar-val">${data.percentage}%</span>
                `;
                distributionChart.appendChild(row);
            }

        } catch (err) {
            console.error('Error fetching statistics:', err);
        }
    }

    // -------------------------------------------------------------
    // Data Sync: Fetch History Logs
    // -------------------------------------------------------------
    async function fetchHistory() {
        try {
            const response = await fetch('/api/history?limit=15');
            if (!response.ok) return;
            const history = await response.json();

            historyTbody.innerHTML = '';

            if (history.length === 0) {
                historyTbody.innerHTML = `
                    <tr>
                        <td colspan="4" class="no-data-msg">No logs found. Place some rolls!</td>
                    </tr>
                `;
                return;
            }

            history.forEach(item => {
                const tr = document.createElement('tr');
                
                // Timestamp
                const tdTime = document.createElement('td');
                tdTime.textContent = item.timestamp;
                tr.appendChild(tdTime);

                // Config tag (e.g. 2 x D6)
                const tdConfig = document.createElement('td');
                const tag = document.createElement('span');
                tag.className = 'history-dice-tag';
                tag.textContent = `${item.count} x D${item.sides}`;
                tdConfig.appendChild(tag);
                tr.appendChild(tdConfig);

                // Individual rolls
                const tdRolls = document.createElement('td');
                const rollsList = document.createElement('div');
                rollsList.className = 'history-rolls-list';
                item.rolls.forEach(val => {
                    const rollBadge = document.createElement('span');
                    rollBadge.className = 'history-roll-val';
                    rollBadge.textContent = val;
                    rollsList.appendChild(rollBadge);
                });
                tdRolls.appendChild(rollsList);
                tr.appendChild(tdRolls);

                // Total
                const tdTotal = document.createElement('td');
                const totalSpan = document.createElement('span');
                totalSpan.className = 'history-total-val';
                totalSpan.textContent = item.total;
                tdTotal.appendChild(totalSpan);
                tr.appendChild(tdTotal);

                historyTbody.appendChild(tr);
            });

        } catch (err) {
            console.error('Error fetching history:', err);
        }
    }
});
