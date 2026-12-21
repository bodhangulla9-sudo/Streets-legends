/* STREET LEGENDS — RANKED RACING ADD-ON
   Independent ranked progression and race presentation.
   Free-drive garage and vehicle upgrades remain untouched. */

(() => {
  const $ = id => document.getElementById(id);
  const rankPanel = $("rankedPanel");
  if (!rankPanel) return;

  const ranks = [];
  for (const league of ["Bronze", "Silver", "Gold", "Diamond"]) {
    for (let i = 1; i <= 5; i++) ranks.push({ league, division: i });
  }
  ranks.push({ league: "Champions", division: 0 });

  const rankLabel = rank => rank.league === "Champions"
    ? "CHAMPIONS" : `${rank.league.toUpperCase()} ${["I","II","III","IV","V"][rank.division - 1]}`;

  const rankDifficulty = index => {
    if (index < 5) return ["ROOKIE","ROOKIE+","AMATEUR","AMATEUR+","CLUB RACER"][index];
    if (index < 10) return ["CLUB PRO","SKILLED","SKILLED+","VETERAN","VETERAN+"][index - 5];
    if (index < 15) return ["EXPERT","EXPERT+","ELITE","ELITE+","MASTER"][index - 10];
    if (index < 20) return ["MASTER+","PRO","PRO+","LEGEND","LEGEND+"][index - 15];
    return "CHAMPION";
  };

  const saved = (() => {
    try { return JSON.parse(localStorage.getItem("streetLegendsRanked") || "{}"); }
    catch { return {}; }
  })();

  let rankIndex = Math.max(0, Math.min(ranks.length - 1, Number(saved.rankIndex) || 0));
  let wins = Math.max(0, Math.min(2, Number(saved.wins) || 0));
  let totalWins = Math.max(0, Number(saved.totalWins) || 0);
  let totalRaces = Math.max(0, Number(saved.totalRaces) || 0);
  let raceActive = false;
  let countdown = 3;
  let raceTime = 0;
  let raceProgress = 0;
  let playerInput = 0;
  let steeringInput = 0;
  let lastFrame = 0;
  let finishTimer = 0;
  let raceFinished = false;
  let promotionPending = null;
  let countdownInterval = null;
  let frameHandle = null;
  let raceDrivers = [];
  let raceStartTime = 0;

  const botNames = ["NOVA","VORTEX","ACE","RAVEN","TITAN","APEX"];
  const botColours = ["#e94b42","#43a8ff","#a67bff","#57d99b","#f1f1f1","#ff8b36"];
  const difficulty = () => rankIndex / 20;
  const save = () => {
    try { localStorage.setItem("streetLegendsRanked", JSON.stringify({rankIndex,wins,totalWins,totalRaces})); }
    catch {}
  };

  function updatePanel() {
    const rank = ranks[rankIndex];
    $("rankName").textContent = rankLabel(rank);
    $("rankEmblem").textContent = rank.league === "Champions" ? "★" : rank.league[0];
    $("rankWins").textContent = rankIndex === ranks.length - 1 ? "MAX" : `${wins} / 3`;
    $("rankDifficulty").textContent = rankDifficulty(rankIndex);
    $("rankStars").innerHTML = [0,1,2].map(i => `<span class="${i < wins ? "earned" : ""}">${i < wins ? "★" : "☆"}</span>`).join("");
    $("rankProgress").style.width = `${wins / 3 * 100}%`;
    $("rankNext").textContent = rankIndex === ranks.length - 1
      ? `Final division · ${totalWins} ranked wins`
      : `Next promotion: ${rankLabel(ranks[rankIndex + 1])}`;
    $("rankedStartButton").textContent = rankIndex === ranks.length - 1
      ? "DEFEND CHAMPIONS RANK →" : "START RANKED RACE →";
  }

  function createDrivers() {
    const diff = difficulty();
    const count = 5;
    raceDrivers = [
      {name:"YOU", player:true, colour:"#ffb52e", progress:0, base:0.115 + diff * 0.025, variance:0},
      ...Array.from({length:count}, (_,i) => ({
        name:botNames[i], player:false, colour:botColours[i],
        progress:0,
        // Bots improve with every rank, with small per-driver personality differences.
        base:0.105 + diff * 0.047 + (i - 2) * 0.003,
        variance:0.006 + diff * 0.003,
        phase:Math.random() * Math.PI * 2,
        skill:0.92 + Math.random() * 0.16
      }))
    ];
  }

  function drawRaceRows() {
    const sorted = [...raceDrivers].sort((a,b) => b.progress - a.progress);
    $("raceRows").innerHTML = sorted.map((driver,i) => `
      <div class="race-row ${driver.player ? "player" : ""}">
        <div class="race-place">${i + 1}${i === 0 ? "ST" : i === 1 ? "ND" : i === 2 ? "RD" : "TH"}</div>
        <div class="race-driver">${driver.name}<small>${driver.player ? "YOUR CAR" : "RIVAL DRIVER"}</small></div>
        <div class="race-bar"><span style="width:${Math.min(100,driver.progress*100)}%;background:${driver.colour}"></span></div>
        <div class="race-percent">${Math.min(100,Math.floor(driver.progress*100))}%</div>
      </div>`).join("");
    const place = sorted.findIndex(d => d.player) + 1;
    $("playerPosition").textContent = `${place}${place===1?"ST":place===2?"ND":place===3?"RD":"TH"}`;
    $("playerProgress").textContent = `${Math.floor(raceProgress*100)}%`;
  }

  function formatTime(t) {
    const s = Math.floor(t);
    return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  }

  function showRace() {
    raceActive = true;
    raceFinished = false;
    raceTime = 0;
    raceProgress = 0;
    finishTimer = 0;
    countdown = 3;
    createDrivers();
    $("rankedRaceScreen").classList.remove("hidden");
    $("raceResult").classList.add("hidden");
    $("raceCountdown").classList.remove("hidden");
    $("raceCountdown").textContent = "3";
    $("raceStatus").textContent = "GET READY";
    $("raceRankTitle").textContent = rankLabel(ranks[rankIndex]);
    $("raceClock").textContent = "00:00";
    drawRaceRows();

    // Enter the existing 3D city through its normal button handler.
    $("driveButton").click();

    let count = 3;
    clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
      count--;
      if (count > 0) $("raceCountdown").textContent = String(count);
      else if (count === 0) {
        $("raceCountdown").textContent = "GO!";
        $("raceStatus").textContent = "RACE IN PROGRESS";
      } else {
        clearInterval(countdownInterval);
        $("raceCountdown").classList.add("hidden");
        raceStartTime = performance.now();
        lastFrame = raceStartTime;
        frameHandle = requestAnimationFrame(raceLoop);
      }
    }, 850);
  }

  function raceLoop(now) {
    if (!raceActive || raceFinished) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    raceTime += dt;

    // Player pace is driven by the player's race controls, not a random finish.
    const targetPace = playerInput > 0
      ? 0.105 + difficulty() * 0.014 + playerInput * 0.045
      : 0.045 + difficulty() * 0.008;
    raceProgress = Math.min(1, raceProgress + targetPace * dt / 5.8);
    raceDrivers[0].progress = raceProgress;

    for (let i=1;i<raceDrivers.length;i++) {
      const bot = raceDrivers[i];
      const rhythm = 1 + Math.sin(raceTime * (0.55 + i*.07) + bot.phase) * bot.variance;
      const mistakeChance = Math.max(0.002, 0.012 - difficulty() * 0.006);
      const mistake = Math.sin(raceTime * 0.21 + bot.phase) > 0.985 ? 0.72 : 1;
      bot.progress = Math.min(1, bot.progress + bot.base * bot.skill * rhythm * mistake * dt / 5.8);
    }

    $("raceClock").textContent = formatTime(raceTime);
    drawRaceRows();

    const winner = raceDrivers.find(d => d.progress >= 1);
    if (winner) {
      finishRace(winner);
      return;
    }
    frameHandle = requestAnimationFrame(raceLoop);
  }

  function finishRace(winner) {
    raceFinished = true;
    raceActive = false;
    cancelAnimationFrame(frameHandle);
    totalRaces++;
    const playerWon = winner.player;
    let promoted = false;
    let majorPromotion = false;
    let oldRank = ranks[rankIndex];

    if (playerWon) {
      totalWins++;
      if (rankIndex < ranks.length - 1) {
        wins++;
        if (wins >= 3) {
          wins = 0;
          rankIndex++;
          promoted = true;
          majorPromotion = [5,10,15,20].includes(rankIndex);
          promotionPending = {from:oldRank,to:ranks[rankIndex],major:majorPromotion};
        }
      }
    }
    save();
    updatePanel();

    $("raceStatus").textContent = playerWon ? "FINISH · 1ST PLACE" : "FINISH · RACE COMPLETE";
    $("raceCountdown").classList.add("hidden");
    $("raceResult").classList.remove("hidden");
    $("resultKicker").textContent = playerWon ? "RACE VICTORY" : "RACE COMPLETE";
    $("resultTitle").textContent = playerWon ? "1ST PLACE" : "KEEP PUSHING";
    $("resultDescription").textContent = playerWon
      ? (rankIndex === ranks.length - 1
        ? "A brilliant win. You have defended the Champions division."
        : promoted
          ? `Three wins secured. You have advanced to ${rankLabel(ranks[rankIndex])}.`
          : `Victory earned. ${3-wins} more ${3-wins===1?"win":"wins"} needed for promotion from ${rankLabel(ranks[rankIndex])}.`)
      : "The rivals got the better of you this time. No stars are lost. Tune your car and try again.";
    $("resultStars").textContent = playerWon && !promoted && rankIndex < ranks.length - 1
      ? "★".repeat(wins) + "☆".repeat(3-wins)
      : promoted ? "★★★" : "";
    $("raceContinueButton").textContent = "CONTINUE";
  }

  function showPromotion() {
    if (!promotionPending) return;
    const promo = promotionPending;
    promotionPending = null;
    const titles = {
      5:["SILVER UNLOCKED","You have broken out of the beginner grid. The Silver field is faster, sharper and far less forgiving."],
      10:["GOLD UNLOCKED","Your pace is now recognised. Gold drivers defend their lines and punish every mistake."],
      15:["DIAMOND UNLOCKED","Only the strongest racers reach Diamond. Every corner is a contest and every rival is a serious threat."],
      20:["WELCOME TO CHAMPIONS","The final division. The best drivers are waiting. Your name now belongs among the Street Legends."],
    };
    const key = rankIndex;
    const [headline,description] = titles[key] || ["RANK PROMOTED","Your next division is waiting."];
    const scene = document.createElement("div");
    scene.className = "promotion-scene";
    scene.innerHTML = `<div class="promotion-overline">PROMOTION CONFIRMED</div>
      <h2>${headline}</h2>
      <p>${description}</p>
      <div class="promotion-rank">${rankLabel(promo.from)} &nbsp; → &nbsp; ${rankLabel(promo.to)}</div>
      <p>Three victories. One new division. Keep climbing.</p>
      <button type="button">CONTINUE TO GARAGE</button>`;
    $("rankedRaceScreen").appendChild(scene);
    scene.querySelector("button").addEventListener("click", () => {
      scene.remove();
      closeRace();
    });
  }

  function closeRace() {
    raceActive = false;
    clearInterval(countdownInterval);
    cancelAnimationFrame(frameHandle);
    $("rankedRaceScreen").classList.add("hidden");
    $("raceResult").classList.add("hidden");
    $("returnGarageButton").click();
    updatePanel();
  }

  $("rankedStartButton").addEventListener("click", showRace);
  $("rankedExitButton").addEventListener("click", closeRace);
  $("raceContinueButton").addEventListener("click", () => {
    if (promotionPending && promotionPending.major) showPromotion();
    else closeRace();
  });

  window.addEventListener("keydown", event => {
    if (!raceActive || raceFinished) return;
    if (["KeyW","ArrowUp"].includes(event.code)) playerInput = 1;
    if (["KeyA","ArrowLeft"].includes(event.code)) steeringInput = -1;
    if (["KeyD","ArrowRight"].includes(event.code)) steeringInput = 1;
  });
  window.addEventListener("keyup", event => {
    if (["KeyW","ArrowUp"].includes(event.code)) playerInput = 0;
    if (["KeyA","ArrowLeft","KeyD","ArrowRight"].includes(event.code)) steeringInput = 0;
  });
  window.addEventListener("blur", () => { playerInput = 0; steeringInput = 0; });

  // Stop the race overlay cleanly if the normal garage return is used.
  $("returnGarageButton").addEventListener("click", () => {
    if (raceActive || !$("rankedRaceScreen").classList.contains("hidden")) {
      raceActive = false;
      clearInterval(countdownInterval);
      cancelAnimationFrame(frameHandle);
      $("rankedRaceScreen").classList.add("hidden");
    }
  });

  updatePanel();
})();
