const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// --- KELİME HAVUZUNU YÜKLE ---
let cardPools = {};
try {
  cardPools = require('./cards'); // Artık { genel: [...], kvp: [...] } dönüyor
} catch (e) {
  console.error("UYARI: cards.js bulunamadı.");
  cardPools = { genel: [{ main: "HATA", taboos: ["Dosya", "Yok"] }] };
}

// --- GLOBAL STATE ---
let gameState = {
  players: [],
  redScore: 0,
  blueScore: 0,
  targetScore: 20,
  winner: null,
  activeTeam: "red",
  roundDuration: 60,
  currentCard: null,
  isPlaying: false,
  timer: 60,
  passCount: 0,
  category: "genel" // Varsayılan kategori
};

let gameInterval = null;

function getRandomCard() {
  // Seçili kategorideki listeyi al
  const currentList = cardPools[gameState.category] || cardPools['genel'];
  
  if (!currentList || currentList.length === 0) {
    return { main: "BİTTİ", taboos: ["Kelime", "Kalmadı", "-", "-", "-"] };
  }
  return currentList[Math.floor(Math.random() * currentList.length)];
}

function broadcastState() {
  io.emit('stateUpdate', gameState);
}

function checkWinner() {
  if (gameState.redScore >= gameState.targetScore) {
    gameState.winner = 'red';
    stopRound();
  } else if (gameState.blueScore >= gameState.targetScore) {
    gameState.winner = 'blue';
    stopRound();
  }
}

function stopRound() {
  gameState.isPlaying = false;
  gameState.currentCard = null;
  clearInterval(gameInterval);
  broadcastState();
}

io.on('connection', (socket) => {
  console.log('Bağlandı:', socket.id);

  socket.on('join', ({ name, team }) => {
    const existing = gameState.players.find(p => p.id === socket.id);
    if (existing) {
      existing.name = name;
      existing.team = team;
    } else {
      gameState.players.push({ id: socket.id, name, team });
    }
    broadcastState();
  });

  // --- YENİ: KATEGORİ SEÇİMİ ---
  socket.on('setCategory', (cat) => {
    if (cardPools[cat]) {
      gameState.category = cat;
      // Kategori değişince oyunu sıfırlayalım ki yeni kelimeler gelsin
      gameState.currentCard = null;
      gameState.isPlaying = false;
      clearInterval(gameInterval);
      broadcastState();
    }
  });

  socket.on('setRoundDuration', (val) => {
    gameState.roundDuration = parseInt(val);
    broadcastState();
  });
  socket.on('setTargetScore', (val) => {
    gameState.targetScore = parseInt(val);
    checkWinner();
    broadcastState();
  });
  socket.on('setActiveTeam', (team) => {
    gameState.activeTeam = team;
    broadcastState();
  });

  socket.on('startRound', () => {
    if (gameState.isPlaying || gameState.winner) return;

    gameState.isPlaying = true;
    gameState.timer = gameState.roundDuration;
    gameState.currentCard = getRandomCard();
    gameState.passCount = 0;
    
    broadcastState();

    clearInterval(gameInterval);
    gameInterval = setInterval(() => {
      if (gameState.timer > 0) {
        gameState.timer--;
      } else {
        stopRound();
      }
      broadcastState();
    }, 1000);
  });

  socket.on('pass', () => {
    if (!gameState.isPlaying || gameState.passCount >= 3) return;
    gameState.passCount++;
    gameState.currentCard = getRandomCard();
    broadcastState();
  });

  socket.on('correct', () => {
    if (!gameState.isPlaying) return;
    if (gameState.activeTeam === 'red') gameState.redScore++;
    else gameState.blueScore++;
    checkWinner();
    if (gameState.isPlaying) gameState.currentCard = getRandomCard();
    broadcastState();
  });

  socket.on('taboo', () => {
    if (!gameState.isPlaying) return;
    if (gameState.activeTeam === 'red') gameState.blueScore++;
    else gameState.redScore++;
    checkWinner();
    if (gameState.isPlaying) gameState.currentCard = getRandomCard();
    broadcastState();
  });

  socket.on('resetGame', () => {
    gameState.redScore = 0;
    gameState.blueScore = 0;
    gameState.winner = null;
    gameState.passCount = 0;
    stopRound();
    broadcastState();
  });

  socket.on('disconnect', () => {
    gameState.players = gameState.players.filter(p => p.id !== socket.id);
    broadcastState();
  });
});

const PORT = process.env.PORT || 3005;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));