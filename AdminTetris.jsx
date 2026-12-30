import { useCallback, useEffect, useState } from "react";

const W = 10, H = 20;
const SHAPES = [
  [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
  [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]],
  [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]]
];
const COLORS = ["steel","sand","graphite","copper","blue","green","darksteel"];
const MATERIALS = {
  steel: "https://www.polair.com/upload/iblock/61c/5g98j37vun9cmp8po48rctio3b1hwdsx/2023_03_06_010004.png",
  sand: "https://www.polair.com/upload/iblock/5bb/jzb9np14ajuxp0if88js4enyqwqklq98/CS107_Bakery-glass-5-front.jpg",
  graphite: "https://www.polair.com/upload/iblock/426/eublsjvlfl9af7ba0zbnnz5t1la54vly.png",
  copper: "https://www.polair.com/upload/iblock/9dd/wsq4316v3ktvxcv03g67ferfozxbdo9j/td103_st_1.png",
  blue: "https://www.polair.com/upload/iblock/624/q8fdwcicavg9o84n677xh7aa5x326rk3/TM3GN_222_GC.front.jpg",
  green: "https://www.polair.com/upload/iblock/3fc/js1nnhfwoocjlu9nh4wsrh7nrwdu20u4/Monoblok_green_1_gabarit_sm.png",
  darksteel: "https://www.polair.com/upload/iblock/4fa/24cogsln46t8kdq1vvlk3zv21slwpluj.jpg"
};
function textureCell(color, x, y, shape) {
  return {
    color,
    u: x,
    v: y,
    w: shape[0].length,
    h: shape.length
  };
}
function cellStyle(cell) {
  if (!cell) return {
    aspectRatio: "1", minWidth: 0, borderRadius: 0,
    background: "linear-gradient(145deg,#1b2936,#111c29)",
    boxShadow: "inset 0 1px 3px rgba(0,0,0,.3)"
  };
  const w = cell.w || 1, h = cell.h || 1;
  const px = w <= 1 ? 50 : (cell.u / (w - 1)) * 100;
  const py = h <= 1 ? 50 : (cell.v / (h - 1)) * 100;
  return {
    aspectRatio: "1", minWidth: 0, borderRadius: 0,
    backgroundColor: "#aeb7bd",
    backgroundImage: `url("${MATERIALS[cell.color] || MATERIALS.steel}")`,
    backgroundSize: `${w * 100}% ${h * 100}%`,
    backgroundPosition: `${px}% ${py}%`,
    backgroundRepeat: "no-repeat",
    boxShadow: "inset 0 0 0 1px rgba(10,20,28,.12)"
  };
}
const empty = () => Array.from({length:H}, () => Array(W).fill(0));
function piece() {
  const i = Math.floor(Math.random() * SHAPES.length);
  const shape = SHAPES[i].map(r => [...r]);
  return {shape, color:COLORS[i], x:Math.floor((W-shape[0].length)/2), y:0};
}
function initial() { return {board:empty(), piece:piece(), score:0, lines:0, over:false, paused:false}; }
function hit(board,p,dx=0,dy=0,shape=p.shape) {
  return shape.some((r,y) => r.some((v,x) => v && (
    p.x+x+dx<0 || p.x+x+dx>=W || p.y+y+dy>=H ||
    (p.y+y+dy>=0 && board[p.y+y+dy][p.x+x+dx])
  )));
}
function lock(g) {
  const board=g.board.map(r=>[...r]);
  g.piece.shape.forEach((r,y)=>r.forEach((v,x)=>{
    const yy=g.piece.y+y, xx=g.piece.x+x;
    if(v && yy>=0 && yy<H) board[yy][xx]=textureCell(g.piece.color,x,y,g.piece.shape);
  }));
  const rows=board.filter(r=>r.some(v=>!v)), n=H-rows.length;
  while(rows.length<H) rows.unshift(Array(W).fill(0));
  const next={...g,board:rows,piece:piece(),score:g.score+[0,100,300,500,800][n],lines:g.lines+n};
  if(hit(rows,next.piece)) next.over=true;
  return next;
}
function act(g,a) {
  if(g.over||g.paused) return g;
  const p=g.piece;
  if(a==="left"&&!hit(g.board,p,-1)) return {...g,piece:{...p,x:p.x-1}};
  if(a==="right"&&!hit(g.board,p,1)) return {...g,piece:{...p,x:p.x+1}};
  if(a==="down") return hit(g.board,p,0,1)?lock(g):{...g,piece:{...p,y:p.y+1},score:g.score+1};
  if(a==="drop") { let y=p.y; while(!hit(g.board,p,0,y-p.y+1)) y++; return lock({...g,piece:{...p,y},score:g.score+(y-p.y)*2}); }
  if(a==="rotate") {
    const shape=p.shape[0].map((_,i)=>p.shape.map(r=>r[i]).reverse());
    if(!hit(g.board,p,0,0,shape)) return {...g,piece:{...p,shape}};
  }
  return g;
}

export default function AdminTetris({onClose}) {
  const [g,setG]=useState(initial);
  const move=useCallback(a=>setG(v=>act(v,a)),[]);
  useEffect(()=>{
    const fn=e=>{
      const map={ArrowLeft:"left",ArrowRight:"right",ArrowDown:"down",ArrowUp:"rotate"," ":"drop"};
      if(map[e.key]) { e.preventDefault(); move(map[e.key]); }
      if(e.key.toLowerCase()==="p") setG(v=>({...v,paused:!v.paused}));
      if(e.key==="Escape") onClose();
    };
    window.addEventListener("keydown",fn);
    return ()=>window.removeEventListener("keydown",fn);
  },[move,onClose]);
  useEffect(()=>{
    if(g.over||g.paused) return;
    const id=setInterval(()=>setG(v=>act(v,"down")),650);
    return ()=>clearInterval(id);
  },[g.over,g.paused]);
  const cells=g.board.map(r=>[...r]);
  g.piece.shape.forEach((r,y)=>r.forEach((v,x)=>{
    const yy=g.piece.y+y, xx=g.piece.x+x;
    if(v&&yy>=0&&yy<H&&xx>=0&&xx<W) cells[yy][xx]=textureCell(g.piece.color,x,y,g.piece.shape);
  }));
  const btn={border:0,borderRadius:9,padding:"10px 15px",color:"#fff",fontWeight:700,cursor:"pointer"};
  return (
    <div onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}} style={{position:"fixed",inset:0,zIndex:99999,background:"rgba(5,15,30,.84)",backdropFilter:"blur(7px)",display:"flex",alignItems:"center",justifyContent:"center",padding:16,boxSizing:"border-box"}}>
      <section style={{width:"min(100%,560px)",maxHeight:"calc(100vh - 32px)",overflowY:"auto",background:"#101d31",color:"#f8fafc",border:"1px solid rgba(255,255,255,.14)",borderRadius:20,boxShadow:"0 24px 80px rgba(0,0,0,.55)",padding:20,fontFamily:"Arial,sans-serif",boxSizing:"border-box"}}>
        <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <div><div style={{fontSize:11,letterSpacing:3,textTransform:"uppercase",color:"#67e8f9",marginBottom:5}}>Секретный режим</div><h2 style={{fontSize:25,fontWeight:800,margin:0,color:"#fff"}}>POLAIR TETRIS</h2></div>
          <button type="button" onClick={onClose} aria-label="Закрыть" style={{...btn,background:"#26364c",fontSize:22,width:42,height:42,padding:0}}>×</button>
        </header>
        <div style={{display:"flex",gap:16,justifyContent:"center",alignItems:"flex-start",flexWrap:"wrap"}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(10,minmax(0,1fr))",gap:0,background:"#334155",padding:5,borderRadius:10,width:"min(62vw,300px)",minWidth:220,boxSizing:"border-box"}}>
            {cells.flatMap((r,y)=>r.map((c,x)=><div key={y+"-"+x} style={cellStyle(c)} />))}
          </div>
          <aside style={{width:125,maxWidth:"100%",fontSize:13,display:"grid",gap:10}}>
            <div style={{borderRadius:12,background:"#1e3048",padding:12}}><div style={{color:"#9fb0c5",fontSize:12}}>Счёт</div><div style={{fontSize:26,fontWeight:800}}>{g.score}</div></div>
            <div style={{borderRadius:12,background:"#1e3048",padding:12}}><div style={{color:"#9fb0c5",fontSize:12}}>Линии</div><div style={{fontSize:22,fontWeight:700}}>{g.lines}</div></div>
            <div style={{color:"#c1ccda",fontSize:12,lineHeight:1.8}}>← → движение<br/>↓ ускорить<br/>↑ повернуть<br/>Пробел — сбросить<br/>P — пауза</div>
          </aside>
        </div>
        {(g.over||g.paused)&&<div style={{textAlign:"center",marginTop:14,fontWeight:700,color:"#fbbf24"}}>{g.over?"Игра окончена":"Пауза"}</div>}
        <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap",marginTop:16}}>
          <button type="button" onClick={()=>setG(v=>({...v,paused:!v.paused}))} style={{...btn,background:"#334155"}}>{g.paused?"Продолжить":"Пауза"}</button>
          <button type="button" onClick={()=>setG(initial())} style={{...btn,background:"#1769b8"}}>Новая игра</button>
          <button type="button" onClick={onClose} style={{...btn,background:"#26364c"}}>Закрыть</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginTop:14}}>
          {[["←","left"],["↻","rotate"],["→","right"],["↓","down"]].map(([label,a])=><button type="button" key={a} onClick={()=>move(a)} style={{...btn,background:"#334155",padding:"12px 4px",fontSize:20}}>{label}</button>)}
          <button type="button" onClick={()=>move("drop")} style={{...btn,gridColumn:"1 / -1",background:"#1769b8"}}>Сбросить фигуру</button>
        </div>
      </section>
    </div>
  );
}
