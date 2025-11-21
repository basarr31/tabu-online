const socket = io();

// --- DOM ELEMENTS ---
const joinScreen = document.getElementById('joinScreen');
const gameScreen = document.getElementById('gameScreen');
const userInfo = document.getElementById('userInfo');
const userLabel = document.getElementById('userLabel');
const winnerOverlay = document.getElementById('winnerOverlay');
const winnerText = document.getElementById('winnerText');
const resetGameBtn = document.getElementById('resetGameBtn');

const durationInput = document.getElementById('durationInput');
const targetScoreInput = document.getElementById('targetScoreInput');
const saveDurationBtn = document.getElementById('saveDurationBtn');
const saveTargetBtn = document.getElementById('saveTargetBtn');

const scoreRed = document.getElementById('scoreRed');
const scoreBlue = document.getElementById('scoreBlue');
const activeTeamLabel = document.getElementById('activeTeamLabel');
const setRedActive = document.getElementById('setRedActive');
const setBlueActive = document.getElementById('setBlueActive');

const roundTimer = document.getElementById('roundTimer');
const startRoundBtn = document.getElementById('startRoundBtn');
const cardArea = document.getElementById('cardArea');
const cardMain = document.getElementById('cardMain');
const cardTaboos = document.getElementById('cardTaboos');

const btnCorrect = document.getElementById('btnCorrect');
const btnTaboo = document.getElementById('btnTaboo');
const btnPass = document.getElementById('btnPass');
const passCountLabel = document.getElementById('passCountLabel');
const playersList = document.getElementById('playersList');
const categorySelect = document.getElementById('categorySelect');
const saveCategoryBtn = document.getElementById('saveCategoryBtn');

// --- JOIN ---
document.getElementById('joinBtn').addEventListener('click', () => {
  const name = document.getElementById('joinName').value.trim();
  const team = document.getElementById('joinTeam').value;
  if (!name) return alert("Please enter a name");

  socket.emit('join', { name, team });
  joinScreen.style.display = 'none';
  gameScreen.style.display = 'block';
  userInfo.style.display = 'block';
  userLabel.textContent = `${name}`;
});

// --- SOCKET EVENTS ---
socket.on('stateUpdate', (state) => {
  render(state);
});

// --- RENDER ---
function render(state) {
  // Skorlar
  scoreRed.textContent = `${state.redScore}/${state.targetScore}`;
  scoreBlue.textContent = `${state.blueScore}/${state.targetScore}`;
  
  // Aktif Takım
  if (state.activeTeam === 'red') {
    setRedActive.classList.add('active-turn');
    setBlueActive.classList.remove('active-turn');
    activeTeamLabel.textContent = "Turn: RED TEAM";
    activeTeamLabel.style.color = "#ef4444";
  } else {
    setBlueActive.classList.add('active-turn');
    setRedActive.classList.remove('active-turn');
    activeTeamLabel.textContent = "Turn: BLUE TEAM";
    activeTeamLabel.style.color = "#3b82f6";
  }

  // Ayarlar (Input focus değilse güncelle)
  if (document.activeElement !== durationInput) durationInput.value = state.roundDuration;
  if (document.activeElement !== targetScoreInput) targetScoreInput.value = state.targetScore;

  // Kazanan Ekranı
  if (state.winner) {
    winnerOverlay.classList.remove('hidden');
    winnerText.textContent = state.winner === 'red' ? "RED WINS!" : "BLUE WINS!";
    winnerText.style.color = state.winner === 'red' ? "#ef4444" : "#3b82f6";
  } else {
    winnerOverlay.classList.add('hidden');
  }

  // OYUN ALANI (Kart Göster/Gizle)
  // Artık direkt state.isPlaying'e bakıyoruz. Çok daha güvenli.
  if (state.isPlaying && state.currentCard) {
    cardArea.classList.remove('hidden');
    startRoundBtn.style.display = 'none';
    
    cardMain.textContent = state.currentCard.main;
    cardTaboos.innerHTML = state.currentCard.taboos.map(t => `<li>${t}</li>`).join('');
    
    // Pas durumu
    passCountLabel.textContent = state.passCount;
    if (state.passCount >= 3) {
      btnPass.disabled = true;
      btnPass.style.opacity = "0.5";
    } else {
      btnPass.disabled = false;
      btnPass.style.opacity = "1";
    }

  } else {
    // Oyun oynamıyorsa kartı gizle, start butonunu göster
    cardArea.classList.add('hidden');
    if (!state.winner) startRoundBtn.style.display = 'inline-block';
  }

  // SÜRE (Direkt sunucudan gelen timer)
  roundTimer.textContent = state.timer < 10 ? `0${state.timer}` : state.timer;
  if (state.timer <= 10) {
    roundTimer.style.color = "#ef4444";
  } else {
    roundTimer.style.color = "white";
  }

  // OYUNCULAR
  playersList.innerHTML = state.players.map(p => {
    const teamClass = p.team === 'red' ? 'p-red' : 'p-blue';
    return `<li class="${teamClass}">
      <span>${p.name}</span>
      <small style="opacity:0.5">${p.team.toUpperCase()}</small>
    </li>`;
  }).join('');
}

// --- ACTION LISTENERS ---
saveCategoryBtn.addEventListener('click', () => socket.emit('setCategory', categorySelect.value));
saveDurationBtn.addEventListener('click', () => socket.emit('setRoundDuration', durationInput.value));
saveTargetBtn.addEventListener('click', () => socket.emit('setTargetScore', targetScoreInput.value));

setRedActive.addEventListener('click', () => socket.emit('setActiveTeam', 'red'));
setBlueActive.addEventListener('click', () => socket.emit('setActiveTeam', 'blue'));

startRoundBtn.addEventListener('click', () => socket.emit('startRound'));
resetGameBtn.addEventListener('click', () => socket.emit('resetGame'));

btnCorrect.addEventListener('click', () => socket.emit('correct'));
btnTaboo.addEventListener('click', () => socket.emit('taboo'));
btnPass.addEventListener('click', () => socket.emit('pass'));