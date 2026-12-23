/* STREET LEGENDS — RANKED RACING */
(() => {
  const $ = id => document.getElementById(id);
  const rankPanel = $("rankedPanel");
  if (!rankPanel) return;
  const ranks = [];
  for (const league of ["Bronze","Silver","Gold","Diamond"]) for (let i=1;i<=5;i++) ranks.push({league,division:i});
  ranks.push({league:"Champions",division:0});
  const roman = ["I","II","III","IV","V"];
  const rankLabel = r => r.league==="Champions" ? "CHAMPIONS" : `${r.league.toUpperCase()} ${roman[r.division-1]}`;
  const difficulty = i => ["ROOKIE","ROOKIE+","AMATEUR","AMATEUR+","CLUB RACER","CLUB PRO","SKILLED","SKILLED+","VETERAN","VETERAN+","EXPERT","EXPERT+","ELITE","ELITE+","MASTER","MASTER+","PRO","PRO+","LEGEND","LEGEND+","CHAMPION"][i] || "CHAMPION";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("streetLegendsRanked") || "{}") || {}; } catch {}
  let rankIndex = Number.isInteger(saved.rankIndex) ? Math.max(0,Math.min(20,saved.rankIndex)) : 0;
  let wins = Number.isInteger(saved.wins) ? Math.max(0,Math.min(2,saved.wins)) : 0;
  let totalWins = Math.max(0,Number(saved.totalWins)||0), totalRaces = Math.max(0,Number(saved.totalRaces)||0);
  let active=false, finished=false, playerInput=false, raceProgress=0, raceTime=0, lastFrame=0, raf=0, countdownTimer=0, promotionPending=null, drivers=[];
  const names=["NOVA","VORTEX","ACE","RAVEN","TITAN"], colours=["#e94b42","#43a8ff","#a67bff","#57d99b","#ff8b36"];
  const save=()=>{try{localStorage.setItem("streetLegendsRanked",JSON.stringify({rankIndex,wins,totalWins,totalRaces}));}catch{}};
  function updatePanel(){
    $("rankName").textContent=rankLabel(ranks[rankIndex]); $("rankEmblem").textContent=rankIndex===20?"★":ranks[rankIndex].league[0];
    $("rankWins").textContent=rankIndex===20?"MAX":`${wins} / 3`; $("rankDifficulty").textContent=difficulty(rankIndex);
    $("rankStars").innerHTML=[0,1,2].map(i=>`<span class="${i<wins?"earned":""}">${i<wins?"★":"☆"}</span>`).join("");
    $("rankProgress").style.width=`${wins/3*100}%`;
    $("rankNext").textContent=rankIndex===20?`Final division · ${totalWins} ranked wins`:`Next promotion: ${rankLabel(ranks[rankIndex+1])}`;
  }
  function makeDrivers(){
    const d=rankIndex/20;
    drivers=[{name:"YOU",player:true,colour:"#ffb52e",progress:0,base:.145+d*.018},...names.map((name,i)=>({name,player:false,colour:colours[i],progress:0,base:.105+d*.047+(i-2)*.003,phase:Math.random()*6.28,variance:.012}))];
  }
  function draw(){
    const sorted=[...drivers].sort((a,b)=>b.progress-a.progress);
    $("raceRows").innerHTML=sorted.map((d,i)=>`<div class="race-row ${d.player?"player":""}"><div class="race-place">${i+1}${["ST","ND","RD"][i]||"TH"}</div><div class="race-driver">${d.name}<small>${d.player?"YOUR CAR":"RIVAL DRIVER"}</small></div><div class="race-bar"><span style="width:${Math.min(100,d.progress*100)}%;background:${d.colour}"></span></div><div class="race-percent">${Math.floor(d.progress*100)}%</div></div>`).join("");
    const pos=sorted.findIndex(d=>d.player)+1; $("playerPosition").textContent=`${pos}${["ST","ND","RD"][pos-1]||"TH"}`;
    $("playerProgress").textContent=`${Math.floor(raceProgress*100)}%`;
  }
  function timeText(t){const s=Math.floor(t);return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;}
  function stopRace(){active=false;clearInterval(countdownTimer);cancelAnimationFrame(raf);playerInput=false;}
  function startRace(){
    stopRace(); active=true;finished=false;raceProgress=0;raceTime=0;playerInput=false;makeDrivers();
    $("rankedRaceScreen").classList.remove("hidden");$("raceResult").classList.add("hidden");
    $("raceCountdown").classList.remove("hidden");$("raceCountdown").textContent="3";
    $("raceStatus").textContent="GET READY";$("raceRankTitle").textContent=rankLabel(ranks[rankIndex]);$("raceClock").textContent="00:00";
    draw();
    $("driveButton").click();
    let count=3;
    countdownTimer=setInterval(()=>{
      count--;
      if(count>0){$("raceCountdown").textContent=String(count);}
      else if(count===0){$("raceCountdown").textContent="GO!";$("raceStatus").textContent="RACE IN PROGRESS";}
      else {clearInterval(countdownTimer);$("raceCountdown").classList.add("hidden");lastFrame=performance.now();raf=requestAnimationFrame(loop);}
    },850);
  }
  function loop(now){
    if(!active||finished)return;
    const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;raceTime+=dt;
    if(playerInput) raceProgress=Math.min(1,raceProgress+(.145+rankIndex/20*.018)*dt/5.8);
    drivers[0].progress=raceProgress;
    for(let i=1;i<drivers.length;i++){
      const b=drivers[i],rhythm=1+Math.sin(raceTime*.65+b.phase)*b.variance;
      const wobble=Math.sin(raceTime*.21+b.phase)>.985?.72:1;
      b.progress=Math.min(1,b.progress+b.base*rhythm*wobble*dt/5.8);
    }
    $("raceClock").textContent=timeText(raceTime);draw();
    const winner=drivers.find(d=>d.progress>=1);
    if(winner){finish(winner);return;}
    raf=requestAnimationFrame(loop);
  }
  function finish(winner){
    finished=true;active=false;cancelAnimationFrame(raf);totalRaces++;
    const won=winner.player;let promoted=false,oldRank=ranks[rankIndex];
    if(won){totalWins++;if(rankIndex<20){wins++;if(wins>=3){wins=0;rankIndex++;promoted=true;promotionPending={from:oldRank,to:ranks[rankIndex],major:[5,10,15,20].includes(rankIndex)};}}}
    save();updatePanel();
    $("raceStatus").textContent=won?"FINISH · 1ST PLACE":"FINISH · RACE COMPLETE";
    $("raceCountdown").classList.add("hidden");$("raceResult").classList.remove("hidden");
    $("resultKicker").textContent=won?"RACE VICTORY":"RACE COMPLETE";
    $("resultTitle").textContent=won?"1ST PLACE":"KEEP PUSHING";
    $("resultDescription").textContent=won?(promoted?`Three wins secured. You have advanced to ${rankLabel(ranks[rankIndex])}.`:`Victory earned. ${3-wins} more ${3-wins===1?"win":"wins"} needed for promotion.`):"The rivals finished first this time. No stars are lost. Try again.";
    $("resultStars").textContent=won?(promoted?"★★★":"★".repeat(wins)+"☆".repeat(3-wins)):"";
  }
  function closeRace(){
    stopRace();$("rankedRaceScreen").classList.add("hidden");$("raceResult").classList.add("hidden");
    $("returnGarageButton").click();updatePanel();
  }
  function showPromotion(){
    if(!promotionPending)return;
    const p=promotionPending;promotionPending=null;
    const titles={5:"SILVER UNLOCKED",10:"GOLD UNLOCKED",15:"DIAMOND UNLOCKED",20:"WELCOME TO CHAMPIONS"};
    const scene=document.createElement("div");scene.className="promotion-scene";
    scene.innerHTML=`<div class="promotion-overline">PROMOTION CONFIRMED</div><h2>${titles[rankIndex]||"RANK PROMOTED"}</h2><p>Three victories. One new division. Keep climbing.</p><div class="promotion-rank">${rankLabel(p.from)} → ${rankLabel(p.to)}</div><button type="button">CONTINUE TO GARAGE</button>`;
    $("rankedRaceScreen").appendChild(scene);scene.querySelector("button").addEventListener("click",()=>{scene.remove();closeRace();});
  }
  $("rankedStartButton").addEventListener("click",startRace);
  $("rankedExitButton").addEventListener("click",closeRace);
  $("raceContinueButton").addEventListener("click",()=>promotionPending?.major?showPromotion():closeRace());
  addEventListener("keydown",e=>{if(!active||finished)return;if(e.code==="KeyW"||e.code==="ArrowUp")playerInput=true;});
  addEventListener("keyup",e=>{if(e.code==="KeyW"||e.code==="ArrowUp")playerInput=false;});
  addEventListener("blur",()=>playerInput=false);
  $("returnGarageButton").addEventListener("click",()=>{if(active||!$("rankedRaceScreen").classList.contains("hidden")){stopRace();$("rankedRaceScreen").classList.add("hidden");}});
  updatePanel();
})();
