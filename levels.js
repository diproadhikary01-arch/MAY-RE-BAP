
const TOTAL_LEVELS = 50;
const LEVEL_THEMES = ["RUSTY RUINS","SPIKE HALL","FAKE FLOOR","MOVING MAZE","LAST CHANCE"];

const levels = Array.from({length:TOTAL_LEVELS},(_,index)=>{
  const n=index+1;
  const ground=470;
  const pattern=(n-1)%10;
  const difficulty=Math.floor((n-1)/10)+1;
  const platforms=[];
  const traps=[];

  const addSpike=(x,width=42,hidden=false)=>{
    traps.push({
      type:hidden?"hiddenSpike":"spike",
      x,y:ground-28,width,height:28,active:!hidden
    });
  };

  const addPlatform=(x,y,w=105)=>{
    platforms.push({x,y,width:w,height:16});
  };

  switch(pattern){
    case 0:
      addSpike(300+difficulty*18);
      addPlatform(170,390);
      addPlatform(470,350);
      break;
    case 1:
      addSpike(220);
      addSpike(570+difficulty*12,48,true);
      addPlatform(350,390,130);
      break;
    case 2:
      addSpike(390,55);
      addPlatform(180,390);
      addPlatform(330,340);
      addPlatform(560,390);
      break;
    case 3:
      addSpike(260,50,true);
      addSpike(650,55);
      addPlatform(390,370,140);
      break;
    case 4:
      addSpike(180);
      addSpike(420);
      addPlatform(260,380);
      addPlatform(540,350);
      break;
    case 5:
      addSpike(330,55);
      addSpike(720,45,true);
      addPlatform(180,370);
      addPlatform(500,390);
      break;
    case 6:
      addSpike(250,45,true);
      addPlatform(160,390);
      addPlatform(330,350);
      addPlatform(510,310);
      break;
    case 7:
      addSpike(200);
      addSpike(500,60,true);
      addPlatform(330,390,160);
      addPlatform(650,370);
      break;
    case 8:
      addSpike(360);
      addPlatform(180,360);
      addPlatform(430,400);
      addPlatform(650,345);
      break;
    case 9:
      addSpike(230,48,true);
      addSpike(430,48);
      addSpike(680,48,true);
      addPlatform(330,370);
      break;
  }

  if(difficulty>=2&&n%3===0)
    addSpike(760-(n%4)*22,38,n%2===0);

  if(difficulty>=3&&n%2===0)
    addPlatform(700,400-(n%3)*22,75);

  if(difficulty>=4&&n%4===0){
    traps.push({
      type:"fallingBlock",
      x:480,y:90,width:48,height:48,
      active:true,triggerX:390
    });
  }

  if(difficulty>=5&&n%2===1){
    traps.push({
      type:"movingSpike",
      x:480,y:ground-28,width:48,height:28,
      active:true,range:100,speed:1.2+difficulty*.2
    });
  }

  return {
    id:n,
    name:`LEVEL ${n}`,
    theme:LEVEL_THEMES[Math.floor((n-1)/10)],
    playerStart:{x:45,y:ground-42},
    ground,
    exit:{x:890,y:ground-92,width:38,height:92},
    traps,
    platforms,
    difficulty
  };
});
