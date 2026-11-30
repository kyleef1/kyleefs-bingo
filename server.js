const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;

app.use(express.static(path.join(__dirname, "public")));

const boardState = Array.from({ length: 25 }, () => []);
const validColors = ["blue", "red", "green", "yellow"];

io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    socket.emit("boardUpdate", boardState);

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