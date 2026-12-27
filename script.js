// ========================================
// SANKRANTI UTSAVAM - MAIN GAME SYSTEM
// ========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const sections = [
    "home",
    "games",
    "gameScreen",
    "leaderboard",
    "festival"
];

const gameData = {
    kite: {
        title: "🪁 Kite Flying Adventure",
        instructions: "Catch colourful stars and avoid birds!",
        player: "🪁",
        good: ["⭐", "🌟", "✨", "💎"],
        bad: ["🐦", "🦅"],
        sky: "#83dafa",
        ground: "#8ed078"
    },

    sugarcane: {
        title: "🎋 Sugarcane Collection",
        instructions: "Collect sugarcane and avoid rocks!",
        player: "🧺",
        good: ["🎋", "🌾", "🎍"],
        bad: ["🪨", "🪵"],
        sky: "#b7e9ad",
        ground: "#6fbd64"
    },

    pongal: {
        title: "🍚 Pongal Cooking Challenge",
        instructions: "Collect ingredients for a delicious Pongal!",
        player: "🍲",
        good: ["🍚", "🥛", "🥜", "🍯", "🌾"],
        bad: ["🔥", "🌶️"],
        sky: "#ffdfaa",
        ground: "#e7b96f"
    },

    bull: {
        title: "🐂 Gangireddu Village Adventure",
        instructions: "Collect flowers and avoid obstacles!",
        player: "🐂",
        good: ["🌸", "🌼", "🌺", "⭐"],
        bad: ["🪨", "🪵"],
        sky: "#b7e4ff",
        ground: "#9cce75"
    }
};

// ========================================
// SAVED PLAYER INFORMATION
// ========================================

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        return fallback;
    }
}

let completedGames = readStorage("sankrantiCompleted", []);
let totalScore = Number(localStorage.getItem("sankrantiTotal") || 0);

let leaderboard = readStorage("sankrantiLeaderboard", []);

if (!Array.isArray(completedGames)) completedGames = [];
if (!Array.isArray(leaderboard)) leaderboard = [];

const allGameNames = Object.keys(gameData);

completedGames = completedGames.filter(
    name => allGameNames.includes(name)
);

function saveProgress() {
    localStorage.setItem(
        "sankrantiCompleted",
        JSON.stringify(completedGames)
    );

    localStorage.setItem("sankrantiTotal", totalScore);
}

function saveLeaderboard() {
    localStorage.setItem(
        "sankrantiLeaderboard",
        JSON.stringify(leaderboard)
    );
}

// ========================================
// NAVIGATION
// ========================================

function showSection(sectionName) {
    if (running) {
        stopGame();
    }

    sections.forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });

    document.getElementById(sectionName).classList.remove("hidden");

    if (sectionName === "games") {
        updateProgress();
    }

    if (sectionName === "leaderboard") {
        renderLeaderboard();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function selectGame(name) {
    if (!gameData[name]) return;

    currentGame = name;

    document.getElementById("gameTitle").textContent =
        gameData[name].title;

    document.getElementById("instructions").textContent =
        gameData[name].instructions;

    document.getElementById("playerName").value = "Player";

    showSection("gameScreen");
    resetGame();
}

function leaveGame() {
    stopGame();
    showSection("games");
}

// ========================================
// GAME VARIABLES
// ========================================

let currentGame = "";
let score = 0;
let time = 30;
let lives = 3;

let playerX = 450;
let objects = [];

let running = false;
let animationId = null;
let timerInterval = null;

let lastFrame = 0;
let lastSpawn = 0;
let gameFinished = false;

// ========================================
// GAME RESET
// ========================================

function resetGame() {
    stopGame();

    score = 0;
    time = 30;
    lives = 3;

    playerX = canvas.width / 2;
    objects = [];

    gameFinished = false;

    document.getElementById("startButton").textContent =
        "▶ Start Game";

    document.getElementById("message").textContent =
        "Ready? Press Start Game!";

    document.getElementById("resultPanel").classList.add("hidden");

    updateDisplay();
    drawScene();
}

// ========================================
// START GAME
// ========================================

function startGame() {
    if (!currentGame || running) return;

    stopGame();

    score = 0;
    time = 30;
    lives = 3;

    playerX = canvas.width / 2;
    objects = [];

    running = true;
    gameFinished = false;

    lastFrame = 0;
    lastSpawn = 0;

    document.getElementById("resultPanel").classList.add("hidden");
    document.getElementById("startButton").textContent =
        "Game Running...";

    document.getElementById("message").textContent =
        "Catch the falling objects! Good luck!";

    updateDisplay();

    timerInterval = setInterval(() => {
        if (!running) return;

        time--;
        updateDisplay();

        if (time <= 0) {
            endGame();
        }
    }, 1000);

    animationId = requestAnimationFrame(gameLoop);
}

// ========================================
// STOP GAME
// ========================================

function stopGame() {
    running = false;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// ========================================
// AUTOMATIC GAME ANIMATION
// ========================================

function gameLoop(timestamp) {
    if (!running) return;

    if (!lastFrame) lastFrame = timestamp;

    let delta = (timestamp - lastFrame) / 16.67;
    delta = Math.min(delta, 2);

    lastFrame = timestamp;

    // Generate new falling objects automatically
    if (timestamp - lastSpawn > 650) {
        createObject();
        lastSpawn = timestamp;
    }

    updateObjects(delta);
    drawScene();

    if (running) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// ========================================
// CREATE GAME OBJECTS
// ========================================

function createObject() {
    const config = gameData[currentGame];

    if (!config) return;

    const isBad = Math.random() < 0.23;

    const list = isBad ? config.bad : config.good;

    objects.push({
        x: 35 + Math.random() * (canvas.width - 70),
        y: -40,
        speed: 2.4 + Math.random() * 2.2,
        emoji: list[Math.floor(Math.random() * list.length)],
        bad: isBad,
        size: 31 + Math.random() * 9
    });
}

// ========================================
// OBJECT MOVEMENT AND COLLISIONS
// ========================================

function updateObjects(delta) {
    const playerY = 385;

    objects.forEach(obj => {
        obj.y += obj.speed * delta;

        const horizontalDistance = Math.abs(obj.x - playerX);
        const verticalDistance = Math.abs(obj.y - playerY);

        if (
            verticalDistance < 38 &&
            horizontalDistance < 52 &&
            !obj.hit
        ) {
            obj.hit = true;

            if (obj.bad) {
                lives--;

                document.getElementById("message").textContent =
                    "⚠️ Oops! You hit an obstacle!";
            } else {
                score += 10;

                document.getElementById("message").textContent =
                    "🎉 Wonderful! You earned 10 points!";
            }

            updateDisplay();

            if (lives <= 0) {
                endGame();
            }
        }
    });

    objects = objects.filter(obj =>
        obj.y < canvas.height + 50 && !obj.hit
    );
}

// ========================================
// DRAW GAME BACKGROUND
// ========================================

function drawScene() {
    if (!currentGame) return;

    const config = gameData[currentGame];

    // Sky
    ctx.fillStyle = config.sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sun
    ctx.font = "48px Arial";
    ctx.fillText("☀️", 45, 65);

    // Clouds
    ctx.font = "38px Arial";
    ctx.fillText("☁️", 190, 75);
    ctx.fillText("☁️", 620, 95);
    ctx.fillText("☁️", 810, 55);

    // Decorative festival kites
    ctx.font = "29px Arial";
    ctx.fillText("🪁", 330, 100);
    ctx.fillText("🪁", 720, 145);

    // Village buildings
    ctx.font = "55px Arial";
    ctx.fillText("🏠", 65, 350);
    ctx.fillText("🏡", 760, 350);

    // Trees
    ctx.font = "43px Arial";
    ctx.fillText("🌴", 210, 355);
    ctx.fillText("🌳", 680, 355);

    // Ground
    ctx.fillStyle = config.ground;
    ctx.fillRect(0, 410, canvas.width, 40);

    // Ground decoration
    ctx.fillStyle = "#ffffff55";

    for (let x = 15; x < canvas.width; x += 60) {
        ctx.beginPath();
        ctx.arc(x, 430, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Falling objects
    objects.forEach(obj => {
        ctx.save();
        ctx.font = obj.size + "px Arial";
        ctx.textAlign = "center";
        ctx.fillText(obj.emoji, obj.x, obj.y);
        ctx.restore();
    });

    // Player
    ctx.save();
    ctx.font = "58px Arial";
    ctx.textAlign = "center";
    ctx.fillText(config.player, playerX, 390);
    ctx.restore();
}

// ========================================
// UPDATE SCORE AND TIMER
// ========================================

function updateDisplay() {
    document.getElementById("score").textContent = score;

    document.getElementById("timer").textContent =
        time + " sec";

    document.getElementById("lives").textContent =
        "❤️".repeat(Math.max(0, lives));
}

// ========================================
// GAME FINISH
// ========================================

function endGame() {
    if (!running || gameFinished) return;

    stopGame();
    gameFinished = true;

    const won = score >= 50;

    const playerName =
        document.getElementById("playerName").value.trim() || "Player";

    // Save every completed attempt to leaderboard
    leaderboard.push({
        name: playerName,
        game: gameData[currentGame].title,
        score: score,
        date: new Date().toLocaleDateString()
    });

    leaderboard.sort((a, b) => b.score - a.score);

    // Keep only the top 10 scores
    leaderboard = leaderboard.slice(0, 10);

    saveLeaderboard();

    // Count each successfully completed game once
    if (won && !completedGames.includes(currentGame)) {
        completedGames.push(currentGame);
        totalScore += score;
        saveProgress();
    }

    document.getElementById("startButton").textContent =
        "▶ Play Again";

    const title = won ? "🏆 Challenge Completed!" : "🎮 Game Over!";

    const text = won
        ? "Excellent work! You scored " + score + " points."
        : "Your score is " + score +
          ". Collect at least 50 points to complete this game.";

    document.getElementById("resultTitle").textContent = title;
    document.getElementById("resultText").textContent = text;

    document.getElementById("resultPanel").classList.remove("hidden");

    document.getElementById("message").textContent =
        won ? "🌟 Great job! Keep going!" : "💪 Try again and improve your score!";

    if (completedGames.length === 4) {
        document.getElementById("message").textContent =
            "🎉 You are the Festival Champion! 🎉";
    }
}

// ========================================
// FESTIVAL PROGRESS
// ========================================

function updateProgress() {
    const count = completedGames.length;

    document.getElementById("progress").textContent =
        "Games completed: " + count + " / 4";

    document.getElementById("progressBar").style.width =
        (count / 4 * 100) + "%";

    document.getElementById("totalScore").textContent =
        "Total Score: " + totalScore;

    document.getElementById("champion").textContent =
        count === 4
        ? "🏆 Congratulations! You are the Festival Champion! 🏆"
        : "Complete all four games to unlock your champion title!";
}

// ========================================
// PLAYER MOVEMENT
// ========================================

function movePlayer(direction) {
    if (!running) return;

    playerX += direction * 35;

    playerX = Math.max(
        35,
        Math.min(canvas.width - 35, playerX)
    );
}

// Keyboard controls
document.addEventListener("keydown", event => {
    if (!running) return;

    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        movePlayer(-1);
    }

    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        movePlayer(1);
    }
});

// Mouse and touch controls
canvas.addEventListener("pointermove", event => {
    if (!running) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;

    playerX = (event.clientX - rect.left) * scaleX;

    playerX = Math.max(
        35,
        Math.min(canvas.width - 35, playerX)
    );
});

// Mobile control buttons
document.getElementById("leftButton").addEventListener(
    "click",
    () => movePlayer(-1)
);

document.getElementById("rightButton").addEventListener(
    "click",
    () => movePlayer(1)
);

// ========================================
// LEADERBOARD
// ========================================

function renderLeaderboard() {
    const list = document.getElementById("leaderboardList");
    const empty = document.getElementById("emptyLeaderboard");

    list.innerHTML = "";

    if (leaderboard.length === 0) {
        empty.classList.remove("hidden");
        return;
    }

    empty.classList.add("hidden");

    leaderboard.forEach((item, index) => {
        const row = document.createElement("div");
        row.className = "leader-row";

        const rank = document.createElement("span");
        rank.textContent = ["🥇", "🥈", "🥉"][index] || (index + 1);

        const name = document.createElement("span");
        name.textContent = item.name;

        const game = document.createElement("span");
        game.textContent = item.game;

        const points = document.createElement("strong");
        points.textContent = item.score + " pts";

        row.append(rank, name, game, points);
        list.appendChild(row);
    });
}

// ========================================
// SHARE FESTIVAL GREETING
// ========================================

function shareGreeting() {
    const greeting =
        "🌞 Happy Sankranti! 🌾 May your life be filled with happiness, prosperity and success! 🪁";

    if (navigator.share) {
        navigator.share({
            title: "Happy Sankranti",
            text: greeting
        }).catch(() => {});
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(greeting)
            .then(() => alert("Greeting copied! You can now share it."));
    } else {
        alert(greeting);
    }
}

// ========================================
// INITIALIZE WEBSITE
// ========================================

updateProgress();
renderLeaderboard();

if (currentGame === "") {
    ctx.fillStyle = "#a6e9ff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}