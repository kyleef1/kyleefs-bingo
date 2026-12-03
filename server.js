const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");
const { generateBoard } = require("./generator");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;

app.use(express.static(path.join(__dirname, "public")));
const gamesDirectory = path.join(__dirname, "games");

const games = fs.readdirSync(gamesDirectory)
    .filter(file => file.endsWith(".json"))
    .map(file => {
        const filePath = path.join(gamesDirectory, file);
        return JSON.parse(fs.readFileSync(filePath, "utf8"));
    });

console.log("Available games:");

games.forEach(game => {
    console.log(`- ${game.name}`);
});

let boardState = Array.from({ length: 25 }, () => []);
let selectedGame = null;
let boardGoals = Array.from(
    { length: 25 },
    (_, i) => `Goal ${i + 1}`
);

const validColors = ["blue", "red", "green", "yellow"];

io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);
    socket.emit("gameList", games.map(game => ({
        id: game.id,
        name: game.name,
        platform: game.platform
    })));
    socket.emit("boardUpdate", boardState);

    socket.emit("goalsUpdate", {
        gameId: selectedGame,
        goals: boardGoals
    });

    socket.on("generateBoard", (gameId) => {
        const game = games.find(g => g.id === gameId);

        if (!game) {
            return;
        }

        selectedGame = game.id;
        boardGoals = generateBoard(game);
        boardState = Array.from({ length: 25 }, () => []);

        io.emit("goalsUpdate", {
            gameId: selectedGame,
            goals: boardGoals
        });

        io.emit("boardUpdate", boardState);
    });

    socket.on("toggleSquare", (data) => {
    if (!data || typeof data !== "object") {
        return;
    }

    const { index, color } = data;

    if (!Number.isInteger(index) || index < 0 || index >= 25) {
        return;
    }

    if (!validColors.includes(color)) {
        return;
    }

    const claims = boardState[index];

    if (claims.includes(color)) {
        boardState[index] = claims.filter(c => c !== color);
    } else {
        claims.push(color);
    }

    io.emit("boardUpdate", boardState);
});

    socket.on("disconnect", () => {
        console.log("Player disconnected:", socket.id);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Bingo server running on port ${PORT}`);
});