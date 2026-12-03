const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');
const { generateBoard } = require('./generator');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = 3000;
app.use(express.static(path.join(__dirname, 'public')));
const gamesDirectory = path.join(__dirname, 'games');
const games = fs.readdirSync(gamesDirectory).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(gamesDirectory,f),'utf8')));
const colors = {blue:'#3478c7',red:'#c74444',green:'#32935c',yellow:'#a48024',purple:'#8054bd',pink:'#b64c83',orange:'#b96928',cyan:'#23858e',white:'#777d87',grey:'#4c5361'};
const players = new Map();
let boardState = Array.from({length:25},()=>[]);
let selectedGame = null;
let boardGoals = Array.from({length:25},(_,i)=>`Goal ${i+1}`);
let revision = 0;
function publish() {
    io.emit('state', {players:[...players.values()].map(({token,...p})=>p), claims:boardState, gameId:selectedGame, goals:boardGoals, revision});
}
function active(id) { return [...io.sockets.sockets.values()].some(s=>s.data.playerId===id); }
io.on('connection', socket => {
    socket.emit('gameList',games.map(({id,name,platform})=>({id,name,platform})));
    socket.emit('palette',colors);
    socket.on('join', token => {
        if(socket.data.playerId) return;
        const validToken=typeof token==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
        let p = validToken && [...players.values()].find(p=>p.token===token);
        if(!p) {
            const color=Object.keys(colors).find(c=>![...players.values()].some(p=>p.color===c));
            if(!color) { socket.emit('notice','All ten player slots are occupied.'); return; }
            const id=randomUUID();
            p={id,token:validToken?token:randomUUID(),name:`Player ${players.size+1}`,color,online:true};
            players.set(id,p);
        }
        socket.data.playerId=p.id; p.online=true;
        socket.emit('identity',{id:p.id,token:p.token}); publish();
    });
    socket.on('rename', name=>{
        const p=players.get(socket.data.playerId);
        if(!p || typeof name!=='string' || !name.trim()) return;
        p.name=name.trim().slice(0,24); publish();
    });
    socket.on('color', color=>{
        const p=players.get(socket.data.playerId);
        if(!p || typeof color!=='string' || !Object.hasOwn(colors,color)) return;
        if([...players.values()].some(other=>other.id!==p.id && other.color===color)) {socket.emit('notice','That colour is already taken.'); return;}
        p.color=color; publish();
    });
    socket.on('toggleSquare', data=>{
        const id=socket.data.playerId;
        if(!players.has(id) || !selectedGame || !data || data.revision!==revision || !Number.isInteger(data.index) || data.index<0 || data.index>=25) return;
        const claims=boardState[data.index];
        boardState[data.index]=claims.includes(id)?claims.filter(x=>x!==id):[...claims,id]; publish();
    });
    socket.on('generateBoard', data=>{
        if(!players.has(socket.data.playerId) || !data || data.revision!==revision) return;
        const game=games.find(g=>g.id===data.gameId); if(!game)return;
        if(boardState.some(c=>c.length) && data.confirmed!==true) {socket.emit('notice','Confirm the reset before generating.');return;}
        const goals=generateBoard(game);
        selectedGame=game.id; boardGoals=goals; boardState=Array.from({length:25},()=>[]); revision++;
        for(const [id,p] of players) if(!p.online) players.delete(id);
        publish();
    });
    socket.on('disconnect',()=>{
        const p=players.get(socket.data.playerId);
        if(p) {p.online=active(p.id); publish();}
    });
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Bingo server running on port ${PORT}`));
