/**
 * Q-Learning Interactive Educational Tool
 * Logic for Environment, Algorithm, and Visualization
 */

// Configuration & Constants
const STATES = 4;
const START_STATE = 1;
const GOAL_STATE = 3;
const TRAP_STATE = 0;
const REWARD_GOAL = 10;
const REWARD_TRAP = -5;
const REWARD_STEP = 0;

// Application State
let qTable = [];
let currentState = START_STATE;
let totalEpisodes = 0;
let totalRewards = 0;
let totalStepsInAllEpisodes = 0;
let stepsInCurrentEpisode = 0;
let isAutoRunning = false;
let autoRunInterval = null;

// Charts
let rewardChart, stepsChart;
let episodesData = [];
let rewardsHistory = [];
let stepsHistory = [];

// Parameters from UI
let alpha = 0.5;
let gamma = 0.9;
let epsilon = 0.2;

/**
 * Initialize the application
 */
function init() {
    initQTable();
    setupEventListeners();
    initCharts();
    updateUI();
    renderMath();
}

/**
 * Initialize Q-Table with zeros
 */
function initQTable() {
    qTable = [];
    for (let i = 0; i < STATES; i++) {
        qTable.push({ left: 0, right: 0 });
    }
}

/**
 * Setup UI Event Listeners
 */
function setupEventListeners() {
    // Sliders
    document.getElementById('param-alpha').addEventListener('input', (e) => {
        alpha = parseFloat(e.target.value);
        document.getElementById('alpha-val').innerText = alpha;
    });
    document.getElementById('param-gamma').addEventListener('input', (e) => {
        gamma = parseFloat(e.target.value);
        document.getElementById('gamma-val').innerText = gamma;
    });
    document.getElementById('param-epsilon').addEventListener('input', (e) => {
        epsilon = parseFloat(e.target.value);
        document.getElementById('epsilon-val').innerText = epsilon;
    });

    // Buttons
    document.getElementById('btn-next-step').addEventListener('click', () => step());
    document.getElementById('btn-next-episode').addEventListener('click', () => runEpisode());
    document.getElementById('btn-auto-run').addEventListener('click', toggleAutoRun);
    document.getElementById('btn-reset').addEventListener('click', resetSimulation);
}

/**
 * Initialize Performance Charts
 */
function initCharts() {
    const ctxReward = document.getElementById('rewardChart').getContext('2d');
    const ctxSteps = document.getElementById('stepsChart').getContext('2d');

    rewardChart = new Chart(ctxReward, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Average Reward',
                data: [],
                borderColor: '#10b981',
                tension: 0.1,
                fill: false
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    stepsChart = new Chart(ctxSteps, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Average Steps',
                data: [],
                borderColor: '#4f46e5',
                tension: 0.1,
                fill: false
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

/**
 * Take one step in the environment
 */
function step() {
    if (currentState === GOAL_STATE || currentState === TRAP_STATE) {
        startNewEpisode();
        return;
    }

    const action = chooseAction(currentState);
    const nextState = getNextState(currentState, action);
    const reward = getReward(nextState);

    // Q-Learning update
    updateQValue(currentState, action, nextState, reward);

    // Update local stats
    stepsInCurrentEpisode++;
    totalRewards += reward;

    const prevState = currentState;
    currentState = nextState;

    updateUI(prevState, action, nextState, reward);

    if (currentState === GOAL_STATE || currentState === TRAP_STATE) {
        endEpisode();
    }
}

/**
 * Epsilon-Greedy approach to choose action
 */
function chooseAction(state) {
    if (Math.random() < epsilon) {
        return Math.random() < 0.5 ? 'left' : 'right';
    } else {
        return qTable[state].left >= qTable[state].right ? 'left' : 'right';
    }
}

/**
 * Determine next state based on action
 */
function getNextState(state, action) {
    if (action === 'left') return Math.max(0, state - 1);
    if (action === 'right') return Math.min(3, state + 1);
    return state;
}

/**
 * Get reward for a state
 */
function getReward(state) {
    if (state === GOAL_STATE) return REWARD_GOAL;
    if (state === TRAP_STATE) return REWARD_TRAP;
    return REWARD_STEP;
}

/**
 * Update Q-Value using the formula
 */
function updateQValue(s, a, s_prime, r) {
    const oldQ = qTable[s][a];
    const maxFutureQ = Math.max(qTable[s_prime].left, qTable[s_prime].right);

    // Formula: Q(s,a) = Q(s,a) + alpha * [r + gamma * max(Q(s',a')) - Q(s,a)]
    const newQ = oldQ + alpha * (r + (gamma * maxFutureQ) - oldQ);

    qTable[s][a] = newQ;

    showMathCalculation(s, a, s_prime, r, oldQ, maxFutureQ, newQ);
}

/**
 * Display the step-by-step math calculation
 */
function showMathCalculation(s, a, s_prime, r, oldQ, maxFutureQ, newQ) {
    const calcEl = document.getElementById('calc-display');
    const descEl = document.getElementById('calc-description');

    const actionLabel = a.charAt(0).toUpperCase() + a.slice(1);

    // Format formula with values
    const formulaStr = `\\[ Q(${s}, \\text{${actionLabel}}) = ${oldQ.toFixed(2)} + ${alpha} [ ${r} + ${gamma}(${maxFutureQ.toFixed(2)}) - ${oldQ.toFixed(2)} ] \\]`;
    const resultStr = `\\[ Q(${s}, \\text{${actionLabel}}) = ${newQ.toFixed(2)} \\]`;

    calcEl.innerHTML = formulaStr + resultStr;

    descEl.innerHTML = `
        <p><strong>Step Explanation:</strong> Agent moved <strong>${a}</strong> from State <strong>${s}</strong> to <strong>${s_prime}</strong>.</p>
        <p>It received a reward of <strong>${r}</strong>. The best move in the next state (S${s_prime}) has a value of <strong>${maxFutureQ.toFixed(2)}</strong>.</p>
    `;

    renderMath();
}

/**
 * Helper to render KaTeX
 */
function renderMath() {
    if (window.renderMathInElement) {
        renderMathInElement(document.body, {
            delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "\\[", right: "\\]", display: true },
                { left: "\\(", right: "\\)", display: false }
            ]
        });
    }
}

/**
 * Start a new episode
 */
function startNewEpisode() {
    currentState = START_STATE;
    stepsInCurrentEpisode = 0;
    updateUI();
    document.getElementById('sim-status').innerText = "New Episode Started!";
}

/**
 * Complete an episode
 */
function endEpisode() {
    totalEpisodes++;
    totalStepsInAllEpisodes += stepsInCurrentEpisode;

    const status = currentState === GOAL_STATE ? "reached Goal! 🙌" : "hit Trap! 💀";
    document.getElementById('sim-status').innerText = `Episode ${totalEpisodes} ${status}`;

    updateStats(totalRewards / totalEpisodes, totalStepsInAllEpisodes / totalEpisodes);
}

/**
 * Update UI Elements
 */
function updateUI(prevS, action, currentS, reward) {
    // 1. Update Agent Position
    const agent = document.getElementById('agent');
    const targetStateEl = document.getElementById(`state-${currentState}`);
    const offsetLeft = targetStateEl.offsetLeft;
    const offsetTop = targetStateEl.offsetTop;
    const offsetHeight = targetStateEl.offsetHeight;

    agent.style.left = `${offsetLeft + (targetStateEl.offsetWidth / 2) - 30}px`;
    agent.style.top = `${offsetTop + offsetHeight + 20}px`;

    // 2. Update Table
    updateTableUI(prevS, action);

    // 3. Update Metrics
    document.getElementById('stat-episode').innerText = totalEpisodes;

    // 4. Update Policy
    updatePolicyUI();
}

/**
 * Update Q-Table UI highlights
 */
function updateTableUI(s, a) {
    const tbody = document.getElementById('q-table-body');
    tbody.innerHTML = '';

    qTable.forEach((row, idx) => {
        const tr = document.createElement('tr');
        const isSelected = idx === s;

        tr.innerHTML = `
            <td>S${idx}</td>
            <td class="${isSelected && a === 'left' ? 'q-cell-updated' : ''}">${row.left.toFixed(3)}</td>
            <td class="${isSelected && a === 'right' ? 'q-cell-updated' : ''}">${row.right.toFixed(3)}</td>
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Update Policy arrows
 */
function updatePolicyUI() {
    const policyContainer = document.getElementById('policy-visual');
    policyContainer.innerHTML = '';

    const policyList = document.createElement('div');
    policyList.style.width = '100%';
    policyList.style.display = 'grid';
    policyList.style.gap = '8px';

    qTable.forEach((row, idx) => {
        // Skip terminal states as they have no actions
        if (idx === GOAL_STATE || idx === TRAP_STATE) return;

        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.justifyContent = 'space-between';
        item.style.padding = '10px 15px';
        item.style.background = '#f8fafc';
        item.style.borderRadius = '8px';
        item.style.border = '1px solid var(--border)';
        item.style.fontSize = '0.95rem';

        const bestAction = row.left > row.right ? 'Move Left (←)' : 'Move Right (→)';
        const isLearned = Math.abs(row.left - row.right) > 0.01;

        item.innerHTML = `
            <span style="font-weight: 600;">State S${idx}</span>
            <span style="color: var(--primary); font-weight: 500;">${isLearned ? bestAction : 'Exploring...'}</span>
        `;
        policyList.appendChild(item);
    });

    policyContainer.appendChild(policyList);
}

/**
 * Update Charts with new data
 */
function updateStats(avgReward, avgSteps) {
    episodesData.push(totalEpisodes);
    rewardsHistory.push(avgReward.toFixed(2));
    stepsHistory.push(avgSteps.toFixed(1));

    // Limit data points to keep chart clean
    if (episodesData.length > 50) {
        episodesData.shift();
        rewardsHistory.shift();
        stepsHistory.shift();
    }

    rewardChart.data.labels = episodesData;
    rewardChart.data.datasets[0].data = rewardsHistory;
    rewardChart.update('none'); // Update without animation for performance

    stepsChart.data.labels = episodesData;
    stepsChart.data.datasets[0].data = stepsHistory;
    stepsChart.update('none');

    document.getElementById('stat-avg-reward').innerText = avgReward.toFixed(2);
    document.getElementById('stat-avg-steps').innerText = avgSteps.toFixed(1);

    // Update Graph Section Stats
    document.getElementById('graph-avg-reward').innerText = avgReward.toFixed(2);
    document.getElementById('graph-avg-steps').innerText = avgSteps.toFixed(1);
    document.getElementById('graph-latest-episode').innerText = totalEpisodes;
}

/**
 * Handle Auto Run
 */
function toggleAutoRun() {
    isAutoRunning = !isAutoRunning;
    const btn = document.getElementById('btn-auto-run');

    if (isAutoRunning) {
        btn.innerText = "Stop Auto Run";
        btn.classList.replace('btn-accent', 'btn-danger');
        autoRunInterval = setInterval(() => {
            step();
        }, 100); // Fast steps
    } else {
        btn.innerText = "Auto Run";
        btn.classList.replace('btn-danger', 'btn-accent');
        clearInterval(autoRunInterval);
    }
}

/**
 * Reset everything
 */
function resetSimulation() {
    if (isAutoRunning) toggleAutoRun();
    initQTable();
    totalEpisodes = 0;
    totalRewards = 0;
    totalStepsInAllEpisodes = 0;
    currentState = START_STATE;
    episodesData = [];
    rewardsHistory = [];
    stepsHistory = [];
    rewardChart.data.labels = [];
    rewardChart.data.datasets[0].data = [];
    rewardChart.update();
    stepsChart.data.labels = [];
    stepsChart.data.datasets[0].data = [];
    stepsChart.update();
    updateUI();
    document.getElementById('calc-display').innerText = 'Simulation Reset.';
}

/**
 * Run a full episode (for "Next Episode" button)
 */
function runEpisode() {
    if (isAutoRunning) return;

    const epInterval = setInterval(() => {
        step();
        if (currentState === GOAL_STATE || currentState === TRAP_STATE) {
            clearInterval(epInterval);
        }
    }, 50);
}

window.onload = init;
