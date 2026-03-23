// 游戏状态
const gameState = {
    difficulty: null,
    board: [],           // 当前游戏板
    solution: [],        // 完整解
    initialBoard: [],    // 初始板（用于重新开始）
    hintsUsed: 0,
    maxHints: 3,
    timerInterval: null,
    seconds: 0,
    selectedCell: null,
    candidates: {}       // 候选数字 {cellIndex: [1,2,3...]}
};

// 难度配置
const difficultyConfig = {
    rookie: { min: 40, max: 45, label: '菜鸟' },
    beginner: { min: 33, max: 39, label: '入门' },
    hard: { min: 27, max: 32, label: '较难' },
    hell: { min: 17, max: 21, label: '炼狱' }
};

// ====== 数独生成算法 ======
function generateSudoku() {
    const board = Array(81).fill(0);
    fillBoard(board);
    return board;
}

function fillBoard(board, pos = 0) {
    if (pos === 81) return true;
    
    const numbers = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    
    for (const num of numbers) {
        if (isValid(board, pos, num)) {
            board[pos] = num;
            if (fillBoard(board, pos + 1)) return true;
            board[pos] = 0;
        }
    }
    return false;
}

function isValid(board, pos, num) {
    const row = Math.floor(pos / 9);
    const col = pos % 9;
    
    // 检查行
    for (let c = 0; c < 9; c++) {
        if (board[row * 9 + c] === num) return false;
    }
    
    // 检查列
    for (let r = 0; r < 9; r++) {
        if (board[r * 9 + col] === num) return false;
    }
    
    // 检查3x3宫格
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) {
            if (board[r * 9 + c] === num) return false;
        }
    }
    
    return true;
}

function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// ====== 挖空函数 ======
function digHoles(solution, difficulty) {
    const config = difficultyConfig[difficulty];
    const holesCount = 81 - (config.min + Math.floor(Math.random() * (config.max - config.min + 1)));
    
    const board = [...solution];
    const positions = shuffleArray([...Array(81).keys()]);
    
    let dug = 0;
    for (const pos of positions) {
        if (dug >= holesCount) break;
        
        const temp = board[pos];
        board[pos] = 0;
        
        // 确保有唯一解
        if (hasUniqueSolution([...board])) {
            dug++;
        } else {
            board[pos] = temp;
        }
    }
    
    return board;
}

function hasUniqueSolution(board) {
    let solutions = 0;
    
    function solve(board, pos = 0) {
        if (solutions > 1) return;
        if (pos === 81) {
            solutions++;
            return;
        }
        
        if (board[pos] !== 0) {
            solve(board, pos + 1);
            return;
        }
        
        for (let num = 1; num <= 9; num++) {
            if (isValid(board, pos, num)) {
                board[pos] = num;
                solve(board, pos + 1);
                board[pos] = 0;
                if (solutions > 1) return;
            }
        }
    }
    
    solve(board);
    return solutions === 1;
}

// ====== UI 初始化 ======
function initGame(difficulty) {
    gameState.difficulty = difficulty;
    gameState.hintsUsed = 0;
    gameState.seconds = 0;
    gameState.candidates = {};
    gameState.selectedCell = null;
    gameState.maxHints = 3;
    
    // 生成数独
    gameState.solution = generateSudoku();
    gameState.initialBoard = digHoles(gameState.solution, difficulty);
    gameState.board = [...gameState.initialBoard];
    
    // 更新UI
    document.getElementById('difficulty-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    
    const badge = document.getElementById('current-difficulty');
    badge.textContent = difficultyConfig[difficulty].label;
    badge.className = 'difficulty-badge ' + difficulty;
    
    updateHintButton();
    
    renderBoard();
    startTimer();
}

function updateHintButton() {
    const remaining = gameState.maxHints - gameState.hintsUsed;
    const hintBtn = document.getElementById('hint-btn');
    hintBtn.innerHTML = `💡 提示(剩余:<span id="hints-count">${remaining}</span>)`;
    hintBtn.disabled = remaining <= 0;
}

function renderBoard() {
    const grid = document.getElementById('sudoku-grid');
    grid.innerHTML = '';
    
    for (let i = 0; i < 81; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = i;
        
        const value = gameState.board[i];
        const isInitial = gameState.initialBoard[i] !== 0;
        
        if (value !== 0) {
            cell.textContent = value;
            if (isInitial) {
                cell.classList.add('given');
            } else {
                cell.classList.add('user-input');
            }
        } else if (gameState.candidates[i] && gameState.candidates[i].length > 0) {
            // 显示候选数字
            const candidatesDiv = document.createElement('div');
            candidatesDiv.className = 'candidates';
            for (let n = 1; n <= 9; n++) {
                const span = document.createElement('span');
                span.textContent = gameState.candidates[i].includes(n) ? n : '';
                candidatesDiv.appendChild(span);
            }
            cell.appendChild(candidatesDiv);
        }
        
        // 右键事件 - 填入数字
        cell.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (isInitial) return;
            showContextMenu(e, i, 'input');
        });
        
        // 左键事件 - 预选功能
        cell.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isInitial) return;
            if (gameState.board[i] !== 0) return; // 已有数字不弹出
            showContextMenu(e, i, 'prefill');
        });
        
        grid.appendChild(cell);
    }
}

function selectCell(index) {
    document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
    const cell = document.querySelector(`.cell[data-index="${index}"]`);
    if (cell && !cell.classList.contains('given')) {
        cell.classList.add('selected');
        gameState.selectedCell = index;
    }
}

// ====== 右键菜单 ======
function showContextMenu(e, cellIndex, mode) {
    const menu = document.getElementById('context-menu');
    
    // 先移除旧的监听器
    document.removeEventListener('click', hideContextMenu);
    
    menu.classList.add('show');
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';
    menu.dataset.cellIndex = cellIndex;
    menu.dataset.mode = mode;
    gameState.selectedCell = cellIndex;
    
    // 如果是预选模式，隐藏已存在的数字
    const items = menu.querySelectorAll('.menu-item:not(.clear)');
    if (mode === 'prefill') {
        items.forEach(item => {
            const num = parseInt(item.dataset.value);
            item.style.display = canPrefill(cellIndex, num) ? '' : 'none';
        });
    } else {
        items.forEach(item => item.style.display = '');
    }
    
    // 点击其他地方关闭菜单
    setTimeout(() => {
        document.addEventListener('click', hideContextMenu);
    }, 10);
}

function hideContextMenu() {
    const menu = document.getElementById('context-menu');
    menu.classList.remove('show');
    document.removeEventListener('click', hideContextMenu);
}

// 检查是否可以预选某个数字
function canPrefill(cellIndex, num) {
    const row = Math.floor(cellIndex / 9);
    const col = cellIndex % 9;
    
    // 检查行
    for (let c = 0; c < 9; c++) {
        if (gameState.board[row * 9 + c] === num) return false;
    }
    
    // 检查列
    for (let r = 0; r < 9; r++) {
        if (gameState.board[r * 9 + col] === num) return false;
    }
    
    // 检查3x3宫格
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) {
            if (gameState.board[r * 9 + c] === num) return false;
        }
    }
    
    return true;
}

// 菜单项点击事件
document.getElementById('context-menu').addEventListener('click', (e) => {
    const item = e.target.closest('.menu-item');
    if (!item) return;
    
    const value = parseInt(item.dataset.value);
    const menu = document.getElementById('context-menu');
    const cellIndex = parseInt(menu.dataset.cellIndex);
    const mode = menu.dataset.mode;
    
    if (value === 0) {
        // 清除
        gameState.board[cellIndex] = 0;
        delete gameState.candidates[cellIndex];
    } else if (mode === 'prefill') {
        // 预选模式 - 添加到候选数字
        if (!gameState.candidates[cellIndex]) {
            gameState.candidates[cellIndex] = [];
        }
        // 切换选中状态
        const idx = gameState.candidates[cellIndex].indexOf(value);
        if (idx > -1) {
            gameState.candidates[cellIndex].splice(idx, 1);
        } else {
            gameState.candidates[cellIndex].push(value);
            gameState.candidates[cellIndex].sort();
        }
    } else {
        // 填入模式
        if (value === gameState.solution[cellIndex]) {
            gameState.board[cellIndex] = value;
            delete gameState.candidates[cellIndex];
        } else {
            // 错误处理
            showError(cellIndex, value);
            return;
        }
    }
    
    hideContextMenu();
    renderBoard();
    checkWin();
});

function showError(cellIndex, value) {
    const cell = document.querySelector(`.cell[data-index="${cellIndex}"]`);
    cell.textContent = value;
    cell.classList.add('error');
    
    setTimeout(() => {
        cell.classList.remove('error');
        cell.textContent = '';
        if (gameState.candidates[cellIndex]) {
            renderBoard();
        }
    }, 3000);
    
    hideContextMenu();
}

// ====== 候选数字功能 ======
// 按住Shift+右键添加候选数字
document.getElementById('sudoku-grid').addEventListener('contextmenu', (e) => {
    if (e.shiftKey) {
        e.preventDefault();
        const cell = e.target.closest('.cell');
        if (!cell) return;
        
        const cellIndex = parseInt(cell.dataset.index);
        if (gameState.initialBoard[cellIndex] !== 0) return;
        
        // 显示候选数字选择菜单
        showCandidateMenu(e, cellIndex);
    }
});

function showCandidateMenu(e, cellIndex) {
    const menu = document.getElementById('context-menu');
    menu.classList.add('show');
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';
    menu.dataset.cellIndex = cellIndex;
    menu.dataset.candidateMode = 'true';
    
    setTimeout(() => {
        document.addEventListener('click', hideContextMenu);
    }, 0);
}

// ====== 提示功能 ======
document.getElementById('hint-btn').addEventListener('click', () => {
    if (gameState.hintsUsed >= gameState.maxHints) return;
    
    // 找一个空格子
    const emptyCells = [];
    for (let i = 0; i < 81; i++) {
        if (gameState.board[i] === 0) {
            emptyCells.push(i);
        }
    }
    
    if (emptyCells.length === 0) return;
    
    const randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const correctNum = gameState.solution[randomIndex];
    gameState.hintsUsed++;
    
    updateHintButton();
    
    // 临时显示正确数字
    const cell = document.querySelector(`.cell[data-index="${randomIndex}"]`);
    cell.textContent = correctNum;
    cell.classList.add('hint');
    
    // 4秒后数字和闪烁都消失
    setTimeout(() => {
        cell.textContent = '';
        cell.classList.remove('hint');
        // 如果有候选数字，恢复显示
        if (gameState.candidates[randomIndex] && gameState.candidates[randomIndex].length > 0) {
            renderBoard();
        }
    }, 4000);
});

// ====== 计时器 ======
function startTimer() {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }
    
    gameState.seconds = 0;
    updateTimerDisplay();
    
    gameState.timerInterval = setInterval(() => {
        gameState.seconds++;
        updateTimerDisplay();
    }, 1000);
}

function stopTimer() {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
        gameState.timerInterval = null;
    }
}

function updateTimerDisplay() {
    const minutes = Math.floor(gameState.seconds / 60);
    const seconds = gameState.seconds % 60;
    document.getElementById('timer').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// ====== 完成判定 ======
function checkWin() {
    for (let i = 0; i < 81; i++) {
        if (gameState.board[i] !== gameState.solution[i]) {
            return;
        }
    }
    
    // 胜利！
    stopTimer();
    showVictory();
}

function showVictory() {
    const modal = document.getElementById('victory-modal');
    document.getElementById('final-time').textContent = document.getElementById('timer').textContent;
    modal.classList.add('show');
    launchConfetti();
}

// ====== 礼炮动画 ======
function launchConfetti() {
    const container = document.getElementById('confetti-container');
    container.classList.add('show');
    container.innerHTML = '';
    
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#6c5ce7', '#a8e6cf', '#fd79a8'];
    const shapes = ['square', 'circle'];
    
    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        
        const color = colors[Math.floor(Math.random() * colors.length)];
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        const left = Math.random() * 100;
        const delay = Math.random() * 0.5;
        const duration = 2 + Math.random() * 2;
        const size = 8 + Math.random() * 8;
        
        confetti.style.cssText = `
            left: ${left}%;
            top: -10px;
            width: ${size}px;
            height: ${size}px;
            background: ${color};
            border-radius: ${shape === 'circle' ? '50%' : '2px'};
            animation: confettiFall ${duration}s ease-out ${delay}s forwards;
        `;
        
        container.appendChild(confetti);
    }
    
    setTimeout(() => {
        container.classList.remove('show');
        container.innerHTML = '';
    }, 4000);
}

// ====== 按钮事件 ======
// 重新开始同一局
document.getElementById('restart-btn').addEventListener('click', () => {
    gameState.board = [...gameState.initialBoard];
    gameState.hintsUsed = 0;
    gameState.candidates = {};
    updateHintButton();
    renderBoard();
    startTimer();
});

// 新游戏
document.getElementById('new-game-btn').addEventListener('click', () => {
    stopTimer();
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('difficulty-screen').classList.remove('hidden');
});

// 再来一局
document.getElementById('play-again-btn').addEventListener('click', () => {
    document.getElementById('victory-modal').classList.remove('show');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('difficulty-screen').classList.remove('hidden');
});

// ====== 难度选择 ======
document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const level = btn.dataset.level;
        initGame(level);
    });
});

// ====== 键盘支持 ======
document.addEventListener('keydown', (e) => {
    if (gameState.selectedCell === null) return;
    if (gameState.initialBoard[gameState.selectedCell] !== 0) return;
    
    const num = parseInt(e.key);
    if (num >= 1 && num <= 9) {
        if (num === gameState.solution[gameState.selectedCell]) {
            gameState.board[gameState.selectedCell] = num;
            delete gameState.candidates[gameState.selectedCell];
            renderBoard();
            selectCell(gameState.selectedCell);
            checkWin();
        } else {
            showError(gameState.selectedCell, num);
        }
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        gameState.board[gameState.selectedCell] = 0;
        delete gameState.candidates[gameState.selectedCell];
        renderBoard();
        selectCell(gameState.selectedCell);
    }
});

// 关闭胜利弹窗点击外部
document.getElementById('victory-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
        document.getElementById('victory-modal').classList.remove('show');
    }
});
