const socket=io();
const $=id=>document.getElementById(id);
let token; try {token=localStorage.getItem('bingo-player-token');} catch {}
let myId=null, colors={}, state=null;
const squares=Array.from({length:25},(_,index)=>{
    const b=document.createElement('button'); b.className='square'; b.textContent=`Goal ${index+1}`; b.disabled=true;
    b.onclick=()=>socket.emit('toggleSquare',{index,revision:state?.revision}); $('board').append(b); return b;
});
function render(){
    if(!state)return;
    const me=state.players.find(p=>p.id===myId), ready=!!me && socket.connected;
    const counts=Object.fromEntries(state.players.map(p=>[p.id,0]));
    const byId=new Map(state.players.map(p=>[p.id,p]));
    state.claims.forEach((claims,i)=>{
        const cs=claims.filter(id=>byId.has(id)); cs.forEach(id=>counts[id]++);
        const b=squares[i]; b.textContent=state.goals[i]; b.disabled=!ready || !state.gameId;
        const shades=cs.map(id=>colors[byId.get(id).color] || '#555');
        b.style.background=shades.length===0?'':shades.length===1?shades[0]:`linear-gradient(90deg, ${shades.map((c,j)=>`${c} ${j*100/shades.length}% ${(j+1)*100/shades.length}%`).join(', ')})`;
        b.setAttribute('aria-pressed',String(cs.includes(myId))); b.title=cs.map(id=>byId.get(id).name).join(', ');
    });
    $('progress').textContent=`${counts[myId]||0} / 25 completed`;
    $('scores').replaceChildren();
    [...state.players].sort((a,b)=>counts[b.id]-counts[a.id]).forEach(p=>{
        const row=document.createElement('div'); row.className='score-row'+(p.online?'':' score-offline');
        const dot=document.createElement('span'); dot.className='score-dot'; dot.style.background=colors[p.color];
        const name=document.createElement('span'); name.className='score-name'; name.textContent=p.name+(p.id===myId?' (you)':'')+(p.online?'':' · offline');
        const score=document.createElement('strong'); score.textContent=counts[p.id]; row.append(dot,name,score); $('scores').append(row);
    });
    if(me && document.activeElement!==$('player-name')) $('player-name').value=me.name;
    $('palette').replaceChildren();
    Object.entries(colors).forEach(([color,hex])=>{
        const b=document.createElement('button'); b.type='button'; b.className='swatch'; b.style.background=hex; b.title=color; b.setAttribute('aria-label',color); b.setAttribute('aria-pressed',String(me?.color===color));
        b.textContent=me?.color===color?'✓':''; b.disabled=!ready||state.players.some(p=>p.id!==myId&&p.color===color); b.onclick=()=>socket.emit('color',color); $('palette').append(b);
    });
    $('generate-board').disabled=!ready; $('player-name').disabled=!ready; $('name-form').querySelector('button').disabled=!ready;
}
socket.on('connect',()=>{ $('connection').textContent='● Connected'; $('connection').classList.add('online'); socket.emit('join',token); });
socket.on('disconnect',()=>{ $('connection').textContent='● Disconnected'; $('connection').classList.remove('online'); render(); });
socket.on('identity',data=>{myId=data.id; token=data.token; try{localStorage.setItem('bingo-player-token',token);}catch{} render();});
socket.on('palette',data=>{colors=data;render();});
socket.on('notice',message=>{$('notice').textContent=message;});
socket.on('gameList',games=>{ $('game-select').replaceChildren(); games.forEach(g=>{const o=document.createElement('option');o.value=g.id;o.textContent=`${g.name} (${g.platform})`;$('game-select').append(o);}); });
socket.on('state',data=>{if(data.revision!==state?.revision && data.gameId) $('game-select').value=data.gameId; state=data;render();});
$('name-form').onsubmit=e=>{e.preventDefault();socket.emit('rename',$('player-name').value);$('player-name').blur();};
$('generate-board').onclick=()=>{if(!state)return;const confirmed=state.claims.some(c=>c.length);if(confirmed&&!confirm('Generate a new board and reset everyone’s progress?'))return;socket.emit('generateBoard',{gameId:$('game-select').value,revision:state.revision,confirmed});};
