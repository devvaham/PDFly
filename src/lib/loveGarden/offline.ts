// The downloadable game: one HTML file with no network calls, holding the same three levels in a flat garden.
import { flowerSvg } from "./flowerSvg.ts";
import { deck, heartGoal, revealOnMatch, split, unlockedBy } from "./game.ts";
import { PETALS, type Gift } from "./gift.ts";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A file name that is safe on any phone. */
export const offlineName = (to: string) => `love-game${to.trim() ? `-for-${to.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").slice(0, 30)}` : ""}.html`;

export function offlineGame(gift: Gift, sky: string) {
  const n = gift.notes.length;
  const [a, b, c] = split(n);
  const data = {
    to: gift.to.trim(),
    from: gift.from.trim(),
    letter: gift.letter.trim(),
    levels: [gift.notes.slice(0, a), gift.notes.slice(a, a + b), gift.notes.slice(a + b)].map((level) =>
      level.map((note) => ({ t: note.text, open: flowerSvg(PETALS[note.petal].hex, note.kind, true), bud: flowerSvg(PETALS[note.petal].hex, note.kind, false) })),
    ),
    goal: heartGoal(b),
    // What each heart count and each matched pair opens, worked out here so the file needs none of our code.
    hearts: Array.from({ length: heartGoal(b) + 1 }, (_, h) => unlockedBy(h, b)),
    cards: c ? deck(c) : [],
    reveals: c ? Array.from({ length: Math.min(6, Math.max(3, c)) }, (_, m) => revealOnMatch(m, Math.min(6, Math.max(3, c)), c)) : [],
  };
  // "<" is escaped so no message can close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(data.to ? `A love game for ${data.to}` : "A love game for you")}</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:${sky} fixed;font-family:ui-rounded,"Baloo 2",system-ui,sans-serif;color:#47172A;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;overflow-x:hidden}
main{width:100%;max-width:420px;background:#fffffff0;border-radius:28px;padding:22px 18px;box-shadow:0 12px 40px #0002}
h1{font-size:1.6rem;margin:.2em 0}
p{line-height:1.5;margin:.6em 0;white-space:pre-wrap;overflow-wrap:anywhere}
button{font:inherit;font-weight:700;cursor:pointer;border:0;color:inherit}
.big{width:100%;min-height:52px;border-radius:99px;background:#D6336C;color:#fff;font-size:1.1rem;margin-top:12px}
.grid{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}
.tile{width:84px;height:84px;border-radius:22px;background:#FFF1F6;display:flex;align-items:center;justify-content:center;font-size:2rem;transition:transform .15s}
.tile:active{transform:scale(.9)}
.tile svg{width:66px;height:66px}
.dance svg{animation:dance 1.6s ease-in-out infinite}
@keyframes dance{50%{transform:translateY(-4px) rotate(8deg) scale(1.06)}}
.sky{position:relative;height:320px;overflow:hidden;border-radius:22px;background:#FFF1F6;touch-action:manipulation}
.fall{position:absolute;top:-56px;width:56px;height:56px;background:none;font-size:2.2rem;animation:fall 3.4s linear forwards}
@keyframes fall{to{transform:translateY(400px) rotate(30deg)}}
@media (prefers-reduced-motion:reduce){.dance svg{animation:none}}
</style>
</head>
<body>
<main id="app" aria-live="polite"><noscript>This game needs JavaScript. Open the file in Chrome.</noscript><p>If this text stays here, open the file in Chrome on Android or on a computer.</p></main>
<script>
const G=${json};
const app=document.getElementById("app");
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const art=(svg)=>{const s=document.createElement("span");s.innerHTML='<svg viewBox="-20 -20 40 40" aria-hidden="true">'+svg+"</svg>";return s.firstChild};
const show=(...kids)=>{app.replaceChildren(...kids);const b=app.querySelector("button");b&&b.focus({preventScroll:true})};
const big=(text,go)=>el("button",{className:"big",textContent:text,onclick:go});
const note=(n,then,label)=>show(el("div",{className:"dance"},art(n.open)),el("p",{textContent:n.t}),big(label||"Keep it",then));
const notes=(list,then)=>list.length?note(list[0],()=>notes(list.slice(1),then)):then();
const levels=[find,catching,match];
const level=(i)=>{if(i>2)return letter();if(!G.levels[i].length)return level(i+1);levels[i](G.levels[i],()=>level(i+1))};
function intro(title,text,go){show(el("h1",{textContent:title}),el("p",{textContent:text}),big("Go!",go))}
function find(list,next){
  const open=new Set();
  const garden=()=>{
    if(open.size===list.length)return next();
    show(el("h1",{textContent:"Tap a bud"}),el("p",{textContent:open.size+" / "+list.length+" found"}),
      el("div",{className:"grid"},...list.map((n,i)=>el("button",{className:"tile"+(open.has(i)?" dance":""),ariaLabel:"Flower "+(i+1),onclick:()=>{open.add(i);note(n,garden)}},art(open.has(i)?n.open:n.bud)))));
  };
  intro("Level 1: find the flowers","Every bud is hiding a secret.",garden);
}
function catching(list,next){
  let got=0,given=0,timer;
  const play=()=>{
    const sky=el("div",{className:"sky"}),count=el("p",{textContent:got+" / "+G.goal+" hearts"});
    show(el("h1",{textContent:"Catch the hearts"}),count,sky);
    timer=setInterval(()=>{
      const heart=el("button",{className:"fall",ariaLabel:"Catch heart",textContent:"💗"});
      heart.style.left=Math.random()*84+"%";
      heart.onanimationend=()=>heart.remove();
      heart.onpointerdown=heart.onclick=()=>{
        if(heart.disabled)return;heart.disabled=true;heart.remove();
        count.textContent=++got+" / "+G.goal+" hearts";
        const due=G.hearts[Math.min(got,G.goal)];
        if(due>given){clearInterval(timer);const fresh=list.slice(given,due);given=due;notes(fresh,got>=G.goal?next:play)}
        else if(got>=G.goal){clearInterval(timer);next()}
      };
      sky.append(heart);
    },550);
  };
  intro("Level 2: catch hearts","Tap them before they fall. Secrets open as you go.",play);
}
function match(list,next){
  const icons=["🌸","🍓","🧸","🌙","🍫","💌"],done=new Set();
  let first=null,busy=false,pairs=0;
  const board=()=>{
    if(done.size===G.cards.length)return next();
    const tiles=G.cards.map((c,i)=>el("button",{className:"tile",ariaLabel:"Card "+(i+1),textContent:done.has(i)?icons[c]:"❓",onclick:()=>{
      if(busy||done.has(i)||first===i)return;
      tiles[i].textContent=icons[c];
      if(first===null){first=i;return}
      const other=first;first=null;busy=true;
      setTimeout(()=>{
        busy=false;
        if(G.cards[other]!==c){tiles[i].textContent=tiles[other].textContent="❓";return}
        done.add(i).add(other);
        notes(G.reveals[pairs++].map((k)=>list[k]),board);
      },650);
    }}));
    show(el("h1",{textContent:"Match the pairs"}),el("div",{className:"grid"},...tiles));
  };
  intro("Level 3: match the cards","The last secrets are behind the pairs.",board);
}
function letter(){
  show(el("h1",{textContent:G.to?"Dear "+G.to+" 💌":"For you 💌"}),
    el("p",{textContent:G.letter||"You found every secret."}),
    el("p",{textContent:G.from?"With love, "+G.from:""}),
    el("div",{className:"grid dance"},...G.levels.flat().slice(0,8).map((n)=>el("span",{className:"tile"},art(n.open)))),
    big("Play again",start));
}
function start(){show(el("h1",{textContent:(G.to?G.to+", ":"Hey you, ")+"someone made you a game 💌"}),el("p",{textContent:"3 short levels and a letter at the end."}),big("Start playing",()=>level(0)))}
start();
</script>
</body>
</html>
`;
}
