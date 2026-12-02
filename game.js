
const canvas=document.getElementById("gameCanvas");
const ctx=canvas.getContext("2d");
const $=id=>document.getElementById(id);

const mainMenu=$("mainMenu");
const levelMenu=$("levelMenu");
const gameScreen=$("gameScreen");
const levelGrid=$("levelGrid");
const levelNumber=$("levelNumber");
const deathCount=$("deathCount");
const gameMessage=$("gameMessage");
const messageTitle=$("messageTitle");
const messageText=$("messageText");

const W=960,H=540;

let currentLevel=1;
let deaths=0;
let unlockedLevel=Math.max(1,Number(localStorage.getItem("mrbUnlocked")||1));
let player=null;
let currentData=null;
let traps=[];
let platforms=[];
let state="menu";
let frame=0;

const input={left:false,right:false};

const GRAVITY=.62;
const SPEED=4.5;
const JUMP=-13.2;

function showScreen(screen){
  [mainMenu,levelMenu,gameScreen].forEach(s=>s.classList.add("hidden"));
  screen.classList.remove("hidden");
}

function makeLevels(){
  levelGrid.innerHTML="";

  for(let i=1;i<=TOTAL_LEVELS;i++){
    const b=document.createElement("button");
    b.className="level-button";
    b.textContent=i;
    b.disabled=i>unlockedLevel;

    if(!b.disabled)b.classList.add("unlocked");
    if(i===unlockedLevel)b.classList.add("current");

    b.onclick=()=>startGame(i);
    levelGrid.appendChild(b);
  }

  $("progressText").textContent=
    `${unlockedLevel} / ${TOTAL_LEVELS} UNLOCKED`;
}

$("playBtn").onclick=()=>startGame(unlockedLevel);

$("levelBtn").onclick=()=>{
  state="levels";
  makeLevels();
  showScreen(levelMenu);
};

$("backBtn").onclick=()=>{
  state="menu";
  showScreen(mainMenu);
};

$("homeBtn").onclick=()=>{
  state="menu";
  showScreen(mainMenu);
};

$("retryBtn").onclick=()=>startGame(currentLevel);

$("nextBtn").onclick=()=>{
  if(currentLevel<TOTAL_LEVELS){
    startGame(currentLevel+1);
  }else{
    state="menu";
    showScreen(mainMenu);
  }
};

function startGame(n){
  currentLevel=n;
  currentData=levels[n-1];
  deaths=0;
  frame=0;

  player={
    x:currentData.playerStart.x,
    y:currentData.playerStart.y,
    w:28,
    h:40,
    vx:0,
    vy:0,
    grounded:false
  };

  traps=currentData.traps.map(t=>({
    ...t,
    active:t.active!==false,
    originX:t.x,
    originY:t.y
  }));

  platforms=currentData.platforms.map(p=>({...p}));

  levelNumber.textContent=`LEVEL ${n}`;
  deathCount.textContent="DEATHS: 0";

  gameMessage.classList.add("hidden");
  $("nextBtn").classList.add("hidden");
  $("nextBtn").textContent="NEXT LEVEL";

  state="playing";
  showScreen(gameScreen);
}

function bind(id,key){
  const b=$(id);

  const down=e=>{
    e.preventDefault();
    input[key]=true;
    b.classList.add("pressed");

    if(key==="jump")jump();
  };

  const up=e=>{
    if(e)e.preventDefault();
    input[key]=false;
    b.classList.remove("pressed");
  };

  b.addEventListener("pointerdown",down);

  ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>{
    b.addEventListener(ev,up);
  });
}

bind("leftBtn","left");
bind("rightBtn","right");
bind("jumpBtn","jump");

function jump(){
  if(state==="playing"&&player.grounded){
    player.vy=JUMP;
    player.grounded=false;
  }
}

document.addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight","ArrowUp","Space"].includes(e.code))
    e.preventDefault();

  if(e.code==="ArrowLeft"||e.code==="KeyA")
    input.left=true;

  if(e.code==="ArrowRight"||e.code==="KeyD")
    input.right=true;

  if((e.code==="Space"||e.code==="ArrowUp"||e.code==="KeyW")&&!e.repeat)
    jump();
});

document.addEventListener("keyup",e=>{
  if(e.code==="ArrowLeft"||e.code==="KeyA")
    input.left=false;

  if(e.code==="ArrowRight"||e.code==="KeyD")
    input.right=false;
});

function hit(a,b){
  return a.x<b.x+b.width &&
    a.x+a.w>b.x &&
    a.y<b.y+b.height &&
    a.y+a.h>b.y;
}

function die(){
  if(state!=="playing")return;

  state="dead";
  deaths++;

  deathCount.textContent=`DEATHS: ${deaths}`;
  messageTitle.textContent="OH NO!";
  messageText.textContent="THAT TRAP GOT YOU!";

  $("nextBtn").classList.add("hidden");
  gameMessage.classList.remove("hidden");
}

function win(){
  if(state!=="playing")return;

  state="won";

  if(currentLevel<TOTAL_LEVELS){
    unlockedLevel=Math.max(unlockedLevel,currentLevel+1);
    localStorage.setItem("mrbUnlocked",String(unlockedLevel));
  }

  messageTitle.textContent=
    currentLevel===TOTAL_LEVELS?"YOU BEAT THE GAME!":"LEVEL COMPLETE!";

  messageText.textContent=
    currentLevel===TOTAL_LEVELS
    ?"ALL 50 LEVELS CLEARED!"
    :"YOU SURVIVED THIS ONE.";

  $("nextBtn").classList.remove("hidden");

  if(currentLevel===TOTAL_LEVELS)
    $("nextBtn").textContent="MAIN MENU";

  gameMessage.classList.remove("hidden");
}

function update(){
  if(state!=="playing")return;

  frame++;

  player.vx=
    (input.right?SPEED:0)-
    (input.left?SPEED:0);

  player.x=Math.max(
    0,
    Math.min(W-player.w,player.x+player.vx)
  );

  const oldBottom=player.y+player.h;

  player.vy=Math.min(16,player.vy+GRAVITY);
  player.y+=player.vy;
  player.grounded=false;

  if(
    player.vy>=0 &&
    oldBottom<=currentData.ground &&
    player.y+player.h>=currentData.ground
  ){
    player.y=currentData.ground-player.h;
    player.vy=0;
    player.grounded=true;
  }

  platforms.forEach(p=>{
    if(
      player.vy>=0 &&
      oldBottom<=p.y+8 &&
      player.x+player.w>p.x &&
      player.x<p.x+p.width &&
      player.y+player.h>=p.y
    ){
      player.y=p.y-player.h;
      player.vy=0;
      player.grounded=true;
    }
  });

  traps.forEach(t=>{
    if(t.type==="hiddenSpike"&&player.x>t.x-85)
      t.active=true;

    if(t.type==="movingSpike"){
      t.x=t.originX+
        Math.sin(frame*t.speed/35)*(t.range||70);
    }

    if(t.type==="fallingBlock"&&player.x>t.triggerX){
      t.y=Math.min(
        currentData.ground-t.height,
        t.y+4
      );
    }

    if(
      t.active &&
      hit(player,{
        x:t.x,
        y:t.y,
        width:t.width,
        height:t.height
      })
    ){
      die();
    }
  });

  if(player.y>H+30)die();

  if(hit(player,currentData.exit))win();
}

function draw(){
  ctx.clearRect(0,0,W,H);

  const grad=ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,"#202a38");
  grad.addColorStop(1,"#45404a");

  ctx.fillStyle=grad;
  ctx.fillRect(0,0,W,H);

  ctx.fillStyle="#ffffff12";

  for(let i=0;i<28;i++){
    let x=(i*137)%W;
    let y=45+(i*71)%300;
    ctx.fillRect(x,y,3,3);
  }

  ctx.fillStyle="#28252a";
  ctx.fillRect(0,currentData.ground,W,H-currentData.ground);

  ctx.fillStyle="#d4a34e";
  ctx.fillRect(0,currentData.ground,W,6);

  platforms.forEach(p=>{
    ctx.fillStyle="#766b61";
    ctx.fillRect(p.x,p.y,p.width,p.height);

    ctx.fillStyle="#d2b27a";
    ctx.fillRect(p.x,p.y,p.width,4);
  });

  traps.forEach(t=>{
    if(!t.active)return;

    ctx.fillStyle=
      t.type==="fallingBlock"?"#b58c46":"#e33b42";

    if(t.type==="fallingBlock"){
      ctx.fillRect(t.x,t.y,t.width,t.height);
    }else{
      ctx.beginPath();
      ctx.moveTo(t.x,t.y+t.height);
      ctx.lineTo(t.x+t.width/2,t.y);
      ctx.lineTo(t.x+t.width,t.y+t.height);
      ctx.closePath();
      ctx.fill();
    }
  });

  const d=currentData.exit;

  ctx.fillStyle="#258b55";
  ctx.fillRect(d.x,d.y,d.width,d.height);

  ctx.fillStyle="#a7e6bd";
  ctx.fillRect(d.x+6,d.y+8,d.width-12,18);

  ctx.fillStyle="#171717";
  ctx.beginPath();
  ctx.arc(d.x+d.width-9,d.y+53,3,0,Math.PI*2);
  ctx.fill();

  if(player){
    ctx.fillStyle="#20c9e8";
    ctx.fillRect(player.x,player.y,player.w,player.h);

    ctx.fillStyle="#10232a";
    ctx.fillRect(player.x+17,player.y+8,5,5);
    ctx.fillRect(player.x+7,player.y+8,5,5);
  }

  ctx.fillStyle="#fff";
  ctx.font="bold 18px Arial";
  ctx.fillText(
    `MAY RE BAP  ·  ${currentData.theme}`,
    18,30
  );
}

function loop(){
  if(currentData&&player){
    update();
    draw();
  }

  requestAnimationFrame(loop);
}

showScreen(mainMenu);
loop();
