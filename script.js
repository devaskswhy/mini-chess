document.addEventListener('DOMContentLoaded', function() {
    // --- DOM Selections ---
    const boardElement = document.getElementById('chessboard');
    const boardContainer = document.querySelector('.board-container');
    const whiteTimerEl = document.getElementById('white-timer');
    const blackTimerEl = document.getElementById('black-timer');
    const turnIndicatorEl = document.getElementById('turn-indicator');
    const whitePlayerDisplay = document.querySelector('.player-display.white');
    const blackPlayerDisplay = document.querySelector('.player-display.black');
    const whiteNameDisplay = document.getElementById('white-player-name');
    const blackNameDisplay = document.getElementById('black-player-name');
    const generateWhiteBtn = document.getElementById('generate-white-btn');
    const generateBlackBtn = document.getElementById('generate-black-btn');

    // --- GAME STATE VARIABLES ---
    let boardState = [];
    let isWhiteTurn = true;
    let selectedCell = null;
    let validMoves = [];
    let whiteTime = 600;
    let blackTime = 600;
    let timerInterval = null;
    let isDragging = false, previousX, previousY, rotationX = 55, rotationZ = 0;
    const pieces = { 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙' };
    const initialPosition = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
    const famousPlayers = [
        { firstName: 'Magnus', lastName: 'Carlsen' }, { firstName: 'Hikaru', lastName: 'Nakamura' },
        { firstName: 'Fabiano', lastName: 'Caruana' }, { firstName: 'Gukesh', lastName: 'Dommaraju' },
        { firstName: 'Vidit', lastName: 'Gujrathi' }, { firstName: 'Anish', lastName: 'Giri' },
        { firstName: 'Alireza', lastName: 'Firouzja' }, { firstName: 'Garry', lastName: 'Kasparov' },
        { firstName: 'Viswanathan', lastName: 'Anand' }, { firstName: 'Bobby', lastName: 'Fischer' },
        { firstName: 'Mikhail', lastName: 'Tal' }, { firstName: 'Ju', lastName: 'Wenjun' }
    ];

    // --- TIMER LOGIC ---
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function updateTimers() {
        whiteTimerEl.textContent = formatTime(whiteTime);
        blackTimerEl.textContent = formatTime(blackTime);
    }

    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            if (isWhiteTurn) {
                whiteTime--;
                if (whiteTime <= 0) {
                    clearInterval(timerInterval);
                    alert("Black wins on time!");
                }
            } else {
                blackTime--;
                if (blackTime <= 0) {
                    clearInterval(timerInterval);
                    alert("White wins on time!");
                }
            }
            updateTimers();
        }, 1000);
    }

    // --- TURN MANAGEMENT & AUTO-ROTATION ---
    function switchTurn() {
        isWhiteTurn = !isWhiteTurn;
        turnIndicatorEl.textContent = isWhiteTurn ? "It's White's Turn!" : "It's Black's Turn!";
        
        if (isWhiteTurn) {
            whitePlayerDisplay.classList.add('active');
            blackPlayerDisplay.classList.remove('active');
        } else {
            blackPlayerDisplay.classList.add('active');
            whitePlayerDisplay.classList.remove('active');
        }

        rotationZ = isWhiteTurn ? 0 : 180;
        boardElement.style.transform = `rotateX(${rotationX}deg) rotateZ(${rotationZ}deg)`;
        startTimer();
    }
    
    // --- MOVE VALIDATION LOGIC ---
    function getLineMoves(row, col, color, directions) {
        const moves = [];
        for (const [dr, dc] of directions) {
            let r = row + dr;
            let c = col + dc;
            while (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const target = boardState[r][c];
                if (target === null) {
                    moves.push([r, c]);
                } else if (target.color !== color) {
                    moves.push([r, c]);
                    break;
                } else {
                    break;
                }
                r += dr;
                c += dc;
            }
        }
        return moves;
    }

    function getRookMoves(row, col, color) {
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        return getLineMoves(row, col, color, directions);
    }

    function getBishopMoves(row, col, color) {
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        return getLineMoves(row, col, color, directions);
    }
    
    function getQueenMoves(row, col, color) {
        return [...getRookMoves(row, col, color), ...getBishopMoves(row, col, color)];
    }

    function getKnightMoves(row, col, color) {
        const moves = [];
        const knightOffsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        for (const [dr, dc] of knightOffsets) {
            const r = row + dr;
            const c = col + dc;
            if (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const target = boardState[r][c];
                if (target === null || target.color !== color) {
                    moves.push([r, c]);
                }
            }
        }
        return moves;
    }
    
    function getKingMoves(row, col, color) {
        const moves = [];
        const kingOffsets = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        for (const [dr, dc] of kingOffsets) {
            const r = row + dr;
            const c = col + dc;
            if (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const target = boardState[r][c];
                if (target === null || target.color !== color) {
                    moves.push([r, c]);
                }
            }
        }
        return moves;
    }

    function getPawnMoves(row, col, color) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;
        if (boardState[row + direction] && boardState[row + direction][col] === null) {
            moves.push([row + direction, col]);
            if (row === startRow && boardState[row + 2 * direction][col] === null) {
                moves.push([row + 2 * direction, col]);
            }
        }
        [-1, 1].forEach(side => {
            if (boardState[row + direction] && boardState[row + direction][col + side] !== undefined) {
                const target = boardState[row + direction][col + side];
                if (target && target.color !== color) {
                    moves.push([row + direction, col + side]);
                }
            }
        });
        return moves;
    }

    function getValidMoves(cell) {
        const pieceInfo = getPieceInfo(cell);
        if (!pieceInfo) return [];
        const { piece, color, row, col } = pieceInfo;
        switch (piece.toLowerCase()) {
            case 'p': return getPawnMoves(row, col, color);
            case 'r': return getRookMoves(row, col, color);
            case 'n': return getKnightMoves(row, col, color);
            case 'b': return getBishopMoves(row, col, color);
            case 'q': return getQueenMoves(row, col, color);
            case 'k': return getKingMoves(row, col, color);
            default: return [];
        }
    }

    // --- HELPER & PIECE MOVEMENT FUNCTIONS ---
    function getCoordsFromCell(cell) {
        const id = cell.dataset.id;
        const col = id.charCodeAt(0) - 97;
        const row = 8 - parseInt(id[1]);
        return [row, col];
    }
    
    function getCellFromCoords(row, col) {
        const id = `${String.fromCharCode(97 + col)}${8 - row}`;
        return document.querySelector(`[data-id="${id}"]`);
    }

    function getPieceInfo(cell) {
        const [row, col] = getCoordsFromCell(cell);
        const pieceData = boardState[row][col];
        return pieceData ? { ...pieceData, row, col } : null;
    }

    function movePiece(fromCell, toCell) {
        const [fromRow, fromCol] = getCoordsFromCell(fromCell);
        const [toRow, toCol] = getCoordsFromCell(toCell);
        boardState[toRow][toCol] = boardState[fromRow][fromCol];
        boardState[fromRow][fromCol] = null;
        toCell.textContent = fromCell.textContent;
        fromCell.textContent = '';
        const pieceClass = fromCell.classList.contains('white-piece') ? 'white-piece' : 'black-piece';
        toCell.classList.add(pieceClass);
        fromCell.classList.remove('white-piece', 'black-piece');
    }
    
    // --- MAIN CLICK HANDLER ---
    boardElement.addEventListener('click', (e) => {
        const cell = e.target.closest('.cell');
        if (!cell) return;

        if (cell.classList.contains('valid-move')) {
            movePiece(selectedCell, cell);
            clearHighlights();
            selectedCell = null;
            switchTurn();
            return;
        }
        
        clearHighlights();
        
        const pieceInfo = getPieceInfo(cell);
        if (pieceInfo && (isWhiteTurn === (pieceInfo.color === 'white'))) {
            selectedCell = cell;
            selectedCell.classList.add('selected');
            validMoves = getValidMoves(cell);
            highlightValidMoves();
        } else {
            selectedCell = null;
        }
    });

    function highlightValidMoves() {
        validMoves.forEach(([row, col]) => {
            getCellFromCoords(row, col).classList.add('valid-move');
        });
    }

    function clearHighlights() {
        document.querySelectorAll('.selected, .valid-move').forEach(el => {
            el.classList.remove('selected', 'valid-move');
        });
    }

    // --- BOARD & VISUAL SETUP ---
    function createBoardAndSetup() {
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                if ((i + j) % 2 === 0) { cell.classList.add('light'); } else { cell.classList.add('dark'); }
                cell.dataset.id = `${String.fromCharCode(97 + j)}${8 - i}`;
                boardElement.appendChild(cell);
            }
        }

        const fenRows = initialPosition.split(' ')[0].split('/');
        boardState = Array(8).fill(null).map(() => Array(8).fill(null));
        fenRows.forEach((row, rowIndex) => {
            let colIndex = 0;
            for (const char of row) {
                if (isNaN(char)) {
                    const color = char === char.toUpperCase() ? 'white' : 'black';
                    const piece = char.toLowerCase();
                    boardState[rowIndex][colIndex] = { piece, color };
                    const cell = getCellFromCoords(rowIndex, colIndex);
                    cell.textContent = pieces[char];
                    cell.classList.add(color === 'white' ? 'white-piece' : 'black-piece');
                    const delay = (rowIndex * 8 + colIndex) * 40;
                    setTimeout(() => { cell.classList.add('falling-piece'); }, delay);
                    colIndex++;
                } else {
                     for(let i = 0; i < parseInt(char); i++) {
                        const cell = getCellFromCoords(rowIndex, colIndex + i);
                        const delay = (rowIndex * 8 + (colIndex+i)) * 40;
                        setTimeout(() => { cell.classList.add('falling-piece'); }, delay);
                    }
                    colIndex += parseInt(char);
                }
            }
        });
    }

    // --- DRAG-TO-ROTATE LOGIC ---
    boardContainer.addEventListener('mousedown', (e) => { isDragging = true; previousX = e.clientX; previousY = e.clientY; boardContainer.style.cursor = 'grabbing'; });
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - previousX;
        const deltaY = e.clientY - previousY;
        const rotationDirection = isWhiteTurn ? 1 : -1;
        rotationZ += deltaX * 0.5 * rotationDirection;
        rotationX -= deltaY * 0.5;
        if (rotationX > 89) rotationX = 89;
        if (rotationX < 10) rotationX = 10;
        boardElement.style.transform = `rotateX(${rotationX}deg) rotateZ(${rotationZ}deg)`;
        previousX = e.clientX;
        previousY = e.clientY;
    });
    document.addEventListener('mouseup', () => { isDragging = false; boardContainer.style.cursor = 'grab'; });
    
    // --- NAME GENERATOR ---
    function generateJumbledName() {
        const player1Index = Math.floor(Math.random() * famousPlayers.length);
        let player2Index = Math.floor(Math.random() * famousPlayers.length);
        while (player1Index === player2Index) {
            player2Index = Math.floor(Math.random() * famousPlayers.length);
        }
        const firstName = famousPlayers[player1Index].firstName;
        const lastName = famousPlayers[player2Index].lastName;
        return `${firstName} ${lastName}`;
    }
    generateWhiteBtn.addEventListener('click', () => { whiteNameDisplay.textContent = generateJumbledName(); });
    generateBlackBtn.addEventListener('click', () => { blackNameDisplay.textContent = generateJumbledName(); });

    // --- INITIALIZE GAME ---
    function initializeGame() {
        createBoardAndSetup();
        updateTimers();
        whitePlayerDisplay.classList.add('active');
        boardContainer.style.cursor = 'grab';
    }
    
    initializeGame();
});