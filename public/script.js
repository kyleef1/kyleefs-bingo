const socket = io();

const board = document.getElementById("board");
const progress = document.getElementById("progress");
const colorSelect = document.getElementById("player-color");
const scores = document.getElementById("scores");
const gameSelect = document.getElementById("game-select");

const colors = {
    blue: "#3478c7",
    red: "#c74444",
    green: "#32935c",
    yellow: "#a48024"
};

const squares = [];
let currentState = Array.from({ length: 25 }, () => []);

for (let i = 0; i < 25; i++) {
    const square = document.createElement("button");

    square.classList.add("square");
    square.textContent = `Goal ${i + 1}`;

    square.addEventListener("click", () => {
        socket.emit("toggleSquare", {
            index: i,
            color: colorSelect.value
        });
    });

    squares.push(square);
    board.appendChild(square);
}

function renderBoard() {
    const counts = {
        blue: 0,
        red: 0,
        green: 0,
        yellow: 0
    };

    currentState.forEach((claims, index) => {
        claims.forEach(color => counts[color]++);

        if (claims.length === 0) {
            squares[index].style.background = "";
        } else if (claims.length === 1) {
            squares[index].style.background = colors[claims[0]];
        } else {
            const segments = claims.map((color, i) => {
                const start = i * 100 / claims.length;
                const end = (i + 1) * 100 / claims.length;

                return `${colors[color]} ${start}% ${end}%`;
            });

            squares[index].style.background =
                `linear-gradient(90deg, ${segments.join(", ")})`;
        }
    });

    progress.textContent =
        `${counts[colorSelect.value]} / 25 completed`;

    scores.textContent =
        `Blue: ${counts.blue} | Red: ${counts.red} | ` +
        `Green: ${counts.green} | Yellow: ${counts.yellow}`;
}

socket.on("boardUpdate", (boardState) => {
    currentState = boardState;
    renderBoard();
});

colorSelect.addEventListener("change", renderBoard);

socket.on("gameList", (games) => {
    gameSelect.innerHTML = "";

    games.forEach(game => {
        const option = document.createElement("option");

        option.value = game.id;
        option.textContent = `${game.name} (${game.platform})`;

        gameSelect.appendChild(option);
    });
});

const generateButton = document.getElementById("generate-board");

generateButton.addEventListener("click", () => {
    socket.emit("generateBoard", gameSelect.value);
});

socket.on("goalsUpdate", (data) => {
    if (data.gameId) {
        gameSelect.value = data.gameId;
    }

    data.goals.forEach((goal, index) => {
        squares[index].textContent = goal;
    });
});