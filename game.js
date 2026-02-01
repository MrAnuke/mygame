const config = {
    canvasWidth: 1000,
    canvasHeight: 562,
    playerSpeed: 3,
    movementDelay: 0.15,
    dialogueSpeed: 60,
    distThresholdText: [350, 200, 100],
    maxCorridorLength: 2000
};

const state = {
    currentScene: 'dialogue',
    dialogueIndex: 0,
    isTyping: false,
    player: {
        x: 500,
        y: 500,
        targetX: 500,
        targetY: 500
    },
    door: {
        x: 500,
        y: 40,
        width: 80,
        height: 100
    },
    silhouette: {
        x: 500,
        y: 100,
        visible: true
    },
    keys: {},
    audio: {
        morning: null,
        hum: null,
        mom1: null,
        knock: null,
        tap: null
    },
    audioStarted: false,
    fadeOut: false,
    isKnocking: false,
    isCrying: false,
    lightIntensity: 1.0,
    totalKnockingTime: 0,
    knockTimer: 0,
    cameraOffset: { x: 0, y: 0 },
    doorDetails: {
        scratches: [],
        blood: []
    },
    floatingTexts: [],
    textTriggered: [false, false, false],
    lastTime: 0,
    debris: [],
    // New effects state
    // Simplified effects state
    heartbeatRate: 0,
    isReadingPaper: false,
    paperImage: null,
    heartbeatTimer: 0,
    glitchIntensity: 0,
    stepTimer: 0,
    isFirstDoorLocked: true,
    hasKey: false,
    exhaleTimer: 0,
    mirrorGlitchActive: false,
    interactionFlags: {
        chair: false,
        mirror: false,
        table: false, // Paper nightstand
        keyTable: false, // Key nightstand (Old one)
        paper: false
    },
    secondDoor: {
        x: 500,
        y: 540, // Exit door at the bottom
        width: 80,
        height: 100
    },
    roomObjects: [
        { type: 'bed', x: 760, y: 180, width: 160, height: 260, interactionRange: 120 },
        { type: 'nightstand', x: 910, y: 80, width: 60, height: 60, interactionRange: 80, id: 'paper-table' },
        { type: 'nightstand', x: 100, y: 200, width: 60, height: 80, interactionRange: 80, id: 'key-table' },
        { type: 'paper', x: 910, y: 80, width: 25, height: 30, interactionRange: 50 },
        { type: 'chair', x: 400, y: 250, width: 40, height: 40, interactionRange: 60 },
        { type: 'mirror', x: 500, y: 40, width: 120, height: 80, interactionRange: 80 }
    ],
    dustParticles: []
};

// Initialization
state.paperImage = new Image();
state.paperImage.src = 'audio/zapi.png';

// Generate dust particles for the room
for (let i = 0; i < 50; i++) {
    state.dustParticles.push({
        x: Math.random() * config.canvasWidth,
        y: Math.random() * config.canvasHeight,
        size: Math.random() * 1.5,
        speed: 0.1 + Math.random() * 0.2,
        opacity: Math.random() * 0.5
    });
}



// Generate debris for corridor
for (let i = 0; i < 80; i++) {
    state.debris.push({
        x: 400 + Math.random() * 200,
        y: Math.random() * config.canvasHeight,
        size: 1 + Math.random() * 2,
        color: ['#111', '#1a1a1a', '#0a0a0a', '#222', '#141414'][Math.floor(Math.random() * 5)]
    });
}

// Generate Door Details
for (let i = 0; i < 8; i++) {
    state.doorDetails.scratches.push({
        x: (Math.random() - 0.5) * 60,
        y: Math.random() * 80,
        len: 10 + Math.random() * 15,
        angle: (Math.random() - 0.5) * 0.5
    });
}
for (let i = 0; i < 4; i++) {
    state.doorDetails.blood.push({
        x: (Math.random() - 0.5) * 60,
        y: 40 + Math.random() * 50,
        rX: 3 + Math.random() * 5,
        rY: 5 + Math.random() * 8,
        rot: Math.random() * Math.PI,
        drip: 10 + Math.random() * 25
    });
}

const dialogues = [
    //"Мама: Доброе утро, солнышко. Ты сегодня такая тихая...",
    //"Мама: Я приготовила завтрак. Он всё ещё... тёплый. Как и ты.",
    //"Мама: Почему ты не открываешь глаза?",
    //"Мама: Не переживай. Я всегда буду рядом. Даже когда ты перестанешь чувствовать своё тело.",
    //"Мама: Я так сильно люблю тебя... Но ты ведь знаешь, что это не я, правда?",
    //"Дочка: Мама?",
    //"Дочка: Мама?...",
    "Дочка: Где ты была?",
];

let audioCtx = null;
function playTalkSound() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(100 + Math.random() * 50, audioCtx.currentTime);

    gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.05);
}

function playHeartbeat() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Low frequency thud
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(60, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
}

function playStepSound() {
    if (state.currentScene === 'room') return; // Silence footsteps in the room
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    const noise = audioCtx.createBufferSource();
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.1, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    noise.buffer = buffer;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.015, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);

    if (state.currentScene === 'room') {
        const delay = audioCtx.createDelay();
        delay.delayTime.value = 0.15;
        const feedback = audioCtx.createGain();
        feedback.gain.value = 0.3;

        delay.connect(feedback);
        feedback.connect(delay);

        gain.connect(delay);
        delay.connect(audioCtx.destination);
    }

    noise.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
}

function setupRoomAudio() {
    if (!state.audio.roomTick) {
        state.audio.roomTick = new Audio('audio/the.mp3');
        state.audio.roomTick.loop = true;
        state.audio.roomTick.volume = 0.25;
    }
    state.audio.roomTick.play().catch(() => { });
}

function stopRoomAudio() {
    if (state.audio.roomTick) {
        state.audio.roomTick.pause();
        state.audio.roomTick.currentTime = 0;
    }
}

function playKeySound() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

function playPageFlipSound() {
    const sfx = new Audio('audio/page-flip-sound.mp3');
    sfx.volume = 0.5;
    sfx.play().catch(() => { });
}

function playExhaleSound() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, audioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 1.5);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.5);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 2.0);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start();
}



// Scene 1: Dialogue Logic
const dialogueTextEl = document.getElementById('dialogue-text');
const dialogueScene = document.getElementById('dialogue-scene');
const corridorScene = document.getElementById('corridor-scene');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const fadeOverlay = document.getElementById('fade-overlay');
const floatingTextContainer = document.getElementById('floating-text');
const gameContainer = document.getElementById('game-container');

canvas.width = config.canvasWidth;
canvas.height = config.canvasHeight;

function typeWriter(text, index = 0) {
    if (index < text.length) {
        state.isTyping = true;
        const char = text.charAt(index);
        dialogueTextEl.textContent += char;

        if (char !== " " && char !== "." && char !== "," && char !== "?" && char !== "!") {
            playTalkSound();
        }

        let wait = config.dialogueSpeed;
        if (char === "." || char === "?" || char === "!") wait *= 4;
        if (char === ",") wait *= 2;

        setTimeout(() => typeWriter(text, index + 1), wait);
    } else {
        state.isTyping = false;
    }
}

function advanceDialogue() {
    if (state.isTyping) return;

    state.dialogueIndex++;
    if (state.dialogueIndex < dialogues.length) {
        dialogueTextEl.textContent = "";
        typeWriter(dialogues[state.dialogueIndex]);
    } else {
        startTransition();
    }
}

function toggleFullScreen() {
    if (!document.fullscreenElement) {
        gameContainer.requestFullscreen().catch(err => {
            console.warn(`Error attempting to enable full-screen mode: ${err.message}`);
        });
    }
}

function startTransition() {
    state.currentScene = 'transition';
    if (state.audio.morning) {
        state.audio.morning.pause();
    }
    dialogueScene.classList.remove('active');

    setTimeout(() => {
        startCorridorScene();
    }, 1000);
}

function setupCorridorAudio() {
    if (state.audioStarted) return;

    // Low hum
    if (!state.audio.hum) {
        state.audio.hum = new Audio('audio/hum.mp3');
        state.audio.hum.loop = true;
        state.audio.hum.volume = 0.2;
    }
    state.audio.hum.play().catch(() => { });

    // Primary audio
    if (!state.audio.mom1) {
        state.audio.mom1 = new Audio('audio/mom1.mp3');
    }
    state.audio.mom1.play().catch(() => { });

    state.audio.knock = document.getElementById('audio-knock');
    state.audioStarted = true;
}

function startCorridorScene() {
    state.currentScene = 'corridor';
    corridorScene.classList.add('active');
    setupCorridorAudio();
    requestAnimationFrame(gameLoop);
}

// Controls
window.addEventListener('keydown', e => {
    state.keys[e.code] = true;
    if (state.currentScene === 'dialogue' && e.code === 'Space') {
        // Start background music on first interaction
        if (!state.audio.morning) {
            state.audio.morning = new Audio('audio/morning.mp3');
            state.audio.morning.loop = true;
            state.audio.morning.volume = 0.3;
            state.audio.morning.play().catch(() => { });
        }
        advanceDialogue();
    }

    // Interactive Note Toggle (One-shot)
    if (e.code === 'KeyE' && state.currentScene === 'room') {
        const paper = state.roomObjects.find(o => o.type === 'paper');
        if (paper) {
            const dist = Math.sqrt(Math.pow(state.player.x - paper.x, 2) + Math.pow(state.player.y - paper.y, 2));
            if (dist < paper.interactionRange) {
                state.isReadingPaper = !state.isReadingPaper;
                playPageFlipSound();
            }
        }
    }
});

window.addEventListener('keyup', e => {
    state.keys[e.code] = false;
});

function update(dt) {
    if ((state.currentScene !== 'corridor' && state.currentScene !== 'room') || state.fadeOut || state.isCrying) return;

    // Movement: WSAD (Full 2D)
    let dx = 0;
    let dy = 0;
    if (state.keys['ArrowUp'] || state.keys['KeyW']) dy = -1;
    if (state.keys['ArrowDown'] || state.keys['KeyS']) dy = 1;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) dx = -1;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) dx = 1;

    if ((dx !== 0 || dy !== 0) && !state.isReadingPaper) {
        // Normalize
        const length = Math.sqrt(dx * dx + dy * dy);
        dx /= length;
        dy /= length;

        state.player.targetY += dy * config.playerSpeed;
        state.player.targetX += dx * config.playerSpeed;

        // Boundaries based on scene
        if (state.currentScene === 'corridor') {
            state.player.targetX = Math.max(415, Math.min(585, state.player.targetX));
            state.player.targetY = Math.max(145, Math.min(840, state.player.targetY));
        } else if (state.currentScene === 'room') {
            // Open room boundaries
            state.player.targetX = Math.max(50, Math.min(950, state.player.targetX));
            state.player.targetY = Math.max(50, Math.min(512, state.player.targetY));
        }

        // Step sound
        state.stepTimer += dt;
        if (state.stepTimer > 350) {
            playStepSound();
            state.stepTimer = 0;
        }
    }

    if (state.currentScene === 'corridor') {
        const distToFirstDoor = Math.sqrt(Math.pow(state.player.x - state.door.x, 2) + Math.pow(state.player.y - (state.door.y + state.door.height / 2), 2));

        // Glitch intensity
        state.glitchIntensity = Math.max(0, 1 - (distToFirstDoor / 300));

        // Heartbeat
        state.heartbeatTimer += dt;
        const hbInterval = 1000 - (state.glitchIntensity * 600);
        if (state.heartbeatTimer > hbInterval) {
            playHeartbeat();
            state.heartbeatTimer = 0;
        }

        // Door Interaction (Top Door)
        if (distToFirstDoor < 115 && state.keys['KeyW']) {
            if (!state.hasKey) {
                if (!state.textTriggered[0]) {
                    showFloatingText("Дверь заперта.");
                    state.textTriggered[0] = true;
                    setTimeout(() => state.textTriggered[0] = false, 3000);
                }
            } else {
                if (!state.textTriggered[3]) {
                    showFloatingText("«Ты готова?»");
                    state.textTriggered[3] = true;
                    // Potential final transition logic here
                }
            }
        }

        // Second Door Interaction (Bottom Door) leads to Room
        const distToSecondDoor = Math.sqrt(Math.pow(state.player.x - state.secondDoor.x, 2) + Math.pow(state.player.y - (state.secondDoor.y + state.secondDoor.height / 2), 2));
        if (distToSecondDoor < 80 && state.keys['KeyS']) {
            state.currentScene = 'room';
            // Stop corridor audio
            if (state.audio.hum) { state.audio.hum.pause(); state.audio.hum = null; }
            if (state.audio.mom1) { state.audio.mom1.pause(); state.audio.mom1 = null; }
            state.audioStarted = false;

            setupRoomAudio();

            // Spawn at the bottom of the room, but safe from re-trigger
            state.player.x = 500;
            state.player.y = 440;
            state.player.targetX = 500;
            state.player.targetY = 440;
            state.glitchIntensity = 0;
        }

        // Silhouette visibility
        if (distToFirstDoor < 150) {
            state.silhouette.visible = false;
        }

        // Audio Scaling based on distance to door
        if (state.audio.mom1 && state.audioStarted) {
            const volume = Math.min(1, Math.max(0.05, 1 - (distToFirstDoor / 600)));
            state.audio.mom1.volume = volume;
        }
    }

    if (state.currentScene === 'room') {
        // Dust movement
        state.dustParticles.forEach(p => {
            p.x += p.speed;
            if (p.x > config.canvasWidth) p.x = 0;
            p.y += Math.sin(Date.now() * 0.001 + p.x) * 0.1;
        });

        // Atmospheric exhale
        state.exhaleTimer += dt;
        if (state.exhaleTimer > 15000 + Math.random() * 20000) {
            playExhaleSound();
            state.exhaleTimer = 0;
        }

        // Mirror Headless Glitch Timer
        if (Math.random() > 0.999) {
            state.mirrorGlitchActive = true;
            setTimeout(() => state.mirrorGlitchActive = false, 50);
        }

        // Lamp Flicker when looking away (Lamp at 50, 60)
        const isLookingAway = (state.keys['KeyD'] || state.keys['KeyS'] || state.keys['ArrowRight'] || state.keys['ArrowDown']);
        if (isLookingAway && Math.random() > 0.98) {
            state.lightIntensity = 0.2 + Math.random() * 0.3;
        } else {
            state.lightIntensity += (1.0 - state.lightIntensity) * 0.05;
        }

        // Object Interactions & Collision
        state.roomObjects.forEach(obj => {
            const dist = Math.sqrt(Math.pow(state.player.x - obj.x, 2) + Math.pow(state.player.y - obj.y, 2));

            // Improved Sliding Collision with AABB
            if (obj.type === 'bed' || obj.type === 'nightstand') {
                const buffer = 10;
                const halfW = obj.width / 2 + buffer;
                const halfH = obj.height / 2 + buffer;

                const dx = state.player.x - obj.x;
                const dy = state.player.y - obj.y;

                if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
                    const overlapX = halfW - Math.abs(dx);
                    const overlapY = halfH - Math.abs(dy);

                    if (overlapX < overlapY) {
                        state.player.x = dx > 0 ? obj.x + halfW : obj.x - halfW;
                        state.player.targetX = state.player.x;
                    } else {
                        state.player.y = dy > 0 ? obj.y + halfH : obj.y - halfH;
                        state.player.targetY = state.player.y;
                    }
                }
            } else {
                // Circular collision for smaller objects
                const collLimit = (obj.width || 40) / 2 + 10;
                if (dist < collLimit) {
                    const angle = Math.atan2(state.player.y - obj.y, state.player.x - obj.x);
                    state.player.targetX = obj.x + Math.cos(angle) * (collLimit + 5);
                    state.player.targetY = obj.y + Math.sin(angle) * (collLimit + 5);
                }
            }

            if (obj.type === 'chair' && dist < obj.interactionRange && !state.interactionFlags.chair) {
                showFloatingText("«Она долго сидела здесь.»");
                state.interactionFlags.chair = true;
            }
            if (obj.type === 'mirror' && dist < obj.interactionRange && !state.interactionFlags.mirror) {
                showFloatingText("«Она не хотела видеть себя.»");
                state.interactionFlags.mirror = true;
            }
            if (obj.type === 'nightstand' && dist < obj.interactionRange) {
                if (obj.id === 'key-table' && !state.interactionFlags.keyTable) {
                    if (!state.hasKey) {
                        showFloatingText("«Она оставила его здесь.»");
                        state.hasKey = true;
                        playKeySound();
                        setTimeout(() => showFloatingText("«Ты взяла ключ.»"), 1500);
                    }
                    state.interactionFlags.keyTable = true;
                } else if (obj.id === 'paper-table' && !state.interactionFlags.table) {
                    state.interactionFlags.table = true;
                }
            }
        });

        // Exit Door Interaction (Bottom Door leads back to Corridor)
        const distToExit = Math.sqrt(Math.pow(state.player.x - state.secondDoor.x, 2) + Math.pow(state.player.y - state.secondDoor.y, 2));
        if (distToExit < 80 && (state.keys['KeyS'] || state.keys['ArrowDown'])) {
            state.currentScene = 'corridor';
            state.audioStarted = false;
            stopRoomAudio();
            setupCorridorAudio();
            // Spawn inside the corridor, safe from immediate re-entry trigger
            state.player.y = 440;
            state.player.targetY = 440;
            state.player.x = 500;
            state.player.targetX = 500;
        }
    }

    // Smooth movement
    state.player.x += (state.player.targetX - state.player.x) * config.movementDelay;
    state.player.y += (state.player.targetY - state.player.y) * config.movementDelay;
}


function showFloatingText(txt) {
    const el = document.createElement('div');
    el.textContent = txt;
    el.style.position = 'absolute';

    // Position relative to the player's current location on screen
    const screenX = (state.player.x / config.canvasWidth) * 100;
    const screenY = (state.player.y / config.canvasHeight) * 100;

    el.style.left = screenX + '%';
    el.style.top = screenY + '%';
    el.style.fontSize = '16px';
    el.style.fontFamily = "'Press Start 2P', cursive";
    el.style.fontStyle = 'italic'; // Internal monologue look
    el.style.color = '#fff';
    el.style.textShadow = '0 0 4px rgba(0,0,0,0.8)';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    el.style.textAlign = 'center';
    el.style.width = '300px';
    el.style.transition = 'opacity 0.8s, transform 3s ease-out';
    el.style.zIndex = '1000';

    // Start slightly above the player's head
    el.style.transform = `translate(-50%, -60px)`;

    floatingTextContainer.appendChild(el);

    // Play sound when text appears
    playTalkSound();

    // Trigger animation
    setTimeout(() => {
        el.style.opacity = '0.8';
        // Float upwards
        el.style.transform = `translate(-50%, -100px)`;
    }, 50);

    // Fade out and remove
    setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 1000);
    }, 3000);
}

function drawRoomObjects() {
    state.roomObjects.forEach(obj => {
        ctx.save();
        ctx.translate(obj.x, obj.y);

        if (obj.type === 'bed') {
            // Snug bed
            ctx.fillStyle = '#111';
            ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
            ctx.fillStyle = '#151515';
            ctx.fillRect(-obj.width / 2 + 5, -obj.height / 2 + 40, obj.width - 10, obj.height - 45);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(-obj.width / 2 + 10, -obj.height / 2 + 10, obj.width - 20, 25);
        } else if (obj.type === 'chair') {
            ctx.fillStyle = '#1a0d00';
            ctx.fillRect(-12, -12, 4, 4); ctx.fillRect(8, -12, 4, 4);
            ctx.fillRect(-12, 8, 4, 4); ctx.fillRect(8, 8, 4, 4);
            ctx.fillRect(-15, -15, 30, 30);
            ctx.fillRect(-12, -40, 4, 25); ctx.fillRect(8, -40, 4, 25);
            ctx.fillRect(-12, -40, 24, 4);
            ctx.fillRect(-12, -30, 24, 2); ctx.fillRect(-12, -20, 24, 2);
        } else if (obj.type === 'mirror') {
            ctx.fillStyle = '#222';
            ctx.fillRect(-obj.width / 2 - 4, -obj.height / 2 - 4, obj.width + 8, obj.height + 8);
            ctx.fillStyle = '#050505';
            ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);

            // Player Reflection
            ctx.save();
            ctx.beginPath();
            ctx.rect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
            ctx.clip();
            ctx.translate((state.player.x - obj.x) * 0.8, 40);
            ctx.globalAlpha = 0.2;
            if (state.mirrorGlitchActive) {
                ctx.fillStyle = '#111';
                ctx.beginPath();
                ctx.moveTo(-14, 0); ctx.lineTo(14, 0);
                ctx.lineTo(9, -28); ctx.lineTo(-9, -28);
                ctx.closePath(); ctx.fill();
            } else {
                drawPlayer(0, 0);
            }
            ctx.restore();
        } else if (obj.type === 'nightstand') {
            ctx.fillStyle = '#1a0d00';
            ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
            ctx.fillStyle = '#120800';
            ctx.fillRect(-obj.width / 2 + 2, -obj.height / 2 + 2, obj.width - 4, obj.height - 4);

            if (obj.id === 'key-table') {
                // Photo on old table
                ctx.fillStyle = '#222'; ctx.fillRect(-15, -15, 20, 25);
                ctx.fillStyle = '#151515'; ctx.fillRect(-13, -13, 16, 21);
                // Key
                if (!state.hasKey) {
                    ctx.fillStyle = '#d4af37';
                    ctx.beginPath(); ctx.arc(10, 10, 3, 0, Math.PI * 2); ctx.fill();
                    ctx.fillRect(10, 13, 2, 8);
                }
            }
        } else if (obj.type === 'paper') {
            // Small white-ish sheet
            ctx.fillStyle = '#ddd';
            ctx.rotate(0.2);
            ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
            // Faint lines
            ctx.strokeStyle = '#bbb';
            ctx.lineWidth = 1;
            for (let i = -8; i < 8; i += 4) {
                ctx.beginPath();
                ctx.moveTo(-6, i); ctx.lineTo(6, i);
                ctx.stroke();
            }

            // "Press E" hint
            const dist = Math.sqrt(Math.pow(state.player.x - obj.x, 2) + Math.pow(state.player.y - obj.y, 2));
            if (dist < obj.interactionRange && !state.isReadingPaper) {
                ctx.fillStyle = '#fff';
                ctx.font = "10px 'Press Start 2P'";
                ctx.textAlign = 'center';
                ctx.fillText("[E]", 0, -obj.height / 2 - 10);
            }
        }
        ctx.restore();
    });
}

function drawPlayer(x, y) {
    if (state.isCrying) {
        // Collapsed pose
        ctx.fillStyle = '#111';
        // Skirt/Lower body spread out
        ctx.beginPath();
        ctx.ellipse(x, y - 5, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Upper body hunched
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.ellipse(x + 5, y - 15, 12, 8, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        // Head tilted down
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.arc(x + 12, y - 18, 8, 0, Math.PI * 2);
        ctx.fill();
        // Shoulders shaking slightly
        if (Math.sin(Date.now() * 0.01) > 0.5) {
            ctx.fillStyle = '#111';
            ctx.fillRect(x + 3, y - 22, 10, 2);
        }
        return;
    }

    // Body
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + 14, y);
    ctx.lineTo(x + 9, y - 28);
    ctx.lineTo(x - 9, y - 28);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(x, y - 38, 10, 0, Math.PI * 2);
    ctx.fill();

    // Knocking animation
    if (state.isKnocking) {
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 5, y - 30);
        ctx.lineTo(x + 15, y - 40 + Math.sin(Date.now() * 0.02) * 5);
        ctx.stroke();
    }

    // Hair
    ctx.fillStyle = '#0a0a0a';
    ctx.beginPath();
    ctx.arc(x, y - 46, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 8, y - 40, 6, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 40, 6, 0, Math.PI * 2);
    ctx.fill();
}

function drawSilhouette(x, y) {
    if (!state.silhouette.visible) return;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.98)';
    ctx.fillRect(x - 7, y - 35, 14, 35);
    ctx.beginPath();
    ctx.ellipse(x, y - 44, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawDoor(doorObj, color = '#111') {
    const { x, y, width, height } = doorObj;
    // Door frame
    ctx.fillStyle = '#080808';
    ctx.fillRect(x - width / 2 - 4, y - 4, width + 8, height + 4);

    // Door surface
    ctx.fillStyle = color;
    ctx.fillRect(x - width / 2, y, width, height);

    // Door handle
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + width / 2 - 10, y + height / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Door panels
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - width / 2 + 5, y + 5, width - 10, height / 2 - 10);
    ctx.strokeRect(x - width / 2 + 5, y + height / 2 + 5, width - 10, height / 2 - 10);

    // Scratch marks
    if (doorObj === state.door) {
        ctx.strokeStyle = 'rgba(20, 20, 20, 0.9)';
        ctx.lineWidth = 1;
        state.doorDetails.scratches.forEach(s => {
            ctx.beginPath();
            const sx = x + s.x;
            const sy = y + s.y;
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + Math.sin(s.angle) * s.len, sy + Math.cos(s.angle) * s.len);
            ctx.stroke();
        });

        // Blood stains
        ctx.fillStyle = 'rgba(50, 0, 0, 0.7)';
        state.doorDetails.blood.forEach(b => {
            ctx.beginPath();
            ctx.ellipse(x + b.x, y + b.y, b.rX, b.rY, b.rot, 0, Math.PI * 2);
            ctx.fill();
            // Drip
            ctx.fillRect(x + b.x - 1, y + b.y, 2, b.drip);
        });
    }
}

function drawShadows() {
    if (state.glitchIntensity < 0.3) return;

    ctx.fillStyle = `rgba(0, 0, 0, ${state.glitchIntensity * 0.5})`;
    // Fleeing shadow at edge of vision
    const sx = 400 + (Math.random() > 0.5 ? 0 : 200);
    const sy = state.player.y - 150 - Math.random() * 100;

    ctx.beginPath();
    ctx.ellipse(sx, sy, 10, 30, 0, 0, Math.PI * 2);
    ctx.fill();
}


function drawStatic() {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.01 + Math.random() * 0.01})`;
    for (let i = 0; i < 60; i++) {
        const sx = Math.random() * config.canvasWidth;
        const sy = Math.random() * config.canvasHeight;
        ctx.fillRect(sx, sy, 1, 1);
    }
}

function drawLighting() {
    // Flickering logic
    if (Math.random() > 0.95) {
        state.lightIntensity = 0.4 + Math.random() * 0.4; // Dip
    } else {
        state.lightIntensity += (1.0 - state.lightIntensity) * 0.1; // Recovery
    }

    const gradient = ctx.createRadialGradient(
        state.player.x, state.player.y, 50,
        state.player.x, state.player.y, 400
    );

    gradient.addColorStop(0, `rgba(0, 0, 0, 0)`);
    gradient.addColorStop(1, `rgba(0, 0, 0, ${0.98 - (state.lightIntensity * 0.1)})`);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, config.canvasWidth, config.canvasHeight);

    // Sudden flicker effect (overlay)
    if (Math.random() > 0.99) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, config.canvasWidth, config.canvasHeight);
    }
}

function draw() {
    // Update camera shake / Glitch shake
    if (state.isKnocking || state.glitchIntensity > 0.5) {
        const intensity = state.isKnocking ? 4 : state.glitchIntensity * 8;
        state.cameraOffset.x = (Math.random() - 0.5) * intensity;
        state.cameraOffset.y = (Math.random() - 0.5) * intensity;
    } else {
        state.cameraOffset.x *= 0.8;
        state.cameraOffset.y *= 0.8;
    }

    ctx.save();

    if (state.currentScene === 'corridor') {
        // Glitch tearing
        if (state.glitchIntensity > 0.7 && Math.random() > 0.8) {
            ctx.translate((Math.random() - 0.5) * 20, 0);
        }

        ctx.translate(state.cameraOffset.x, state.cameraOffset.y);

        ctx.fillStyle = '#020202';
        ctx.fillRect(-10, -10, canvas.width + 20, canvas.height + 20);

        // Floor texture
        ctx.fillStyle = '#050505';
        ctx.fillRect(400, 0, 200, canvas.height);

        // Debris
        state.debris.forEach(d => {
            ctx.fillStyle = d.color;
            ctx.fillRect(d.x, d.y, d.size, d.size);
        });

        // Corridor Walls (Detailed)
        ctx.strokeStyle = '#0c0c0c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(400, 0); ctx.lineTo(400, canvas.height);
        ctx.moveTo(600, 0); ctx.lineTo(600, canvas.height);
        ctx.stroke();

        // Wall imperfections
        ctx.strokeStyle = '#080808';
        ctx.lineWidth = 1;
        for (let i = 0; i < canvas.height; i += 10) {
            if (Math.random() > 0.4) {
                ctx.beginPath();
                const side = Math.random() > 0.5 ? 400 : 600;
                const offset = side < 500 ? -Math.random() * 20 : Math.random() * 20;
                ctx.moveTo(side, i);
                ctx.lineTo(side + offset, i + Math.random() * 10);
                ctx.stroke();
            }
        }

        drawDoor(state.door);
        drawDoor(state.secondDoor, '#0a0a0a');
        drawShadows();
        drawSilhouette(state.silhouette.x, state.silhouette.y);
        drawPlayer(state.player.x, state.player.y);
        drawLighting();
        drawStatic();
    } else if (state.currentScene === 'room') {
        // Room background
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Floor panels
        ctx.strokeStyle = '#080808';
        ctx.lineWidth = 1;
        for (let i = 0; i < canvas.width; i += 60) {
            ctx.beginPath();
            ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height);
            ctx.stroke();
        }

        // Debris Scraps on floor (Background details)
        ctx.fillStyle = '#0a0a0a';
        for (let i = 0; i < 30; i++) {
            const x = (i * 137) % canvas.width;
            const y = (i * 223) % canvas.height;
            ctx.fillRect(x, y, 2, 2);
        }

        // Walls
        ctx.fillStyle = '#030303';
        ctx.fillRect(0, 0, canvas.width, 40); // Top wall
        ctx.fillRect(0, canvas.height - 40, canvas.width, 40); // Bottom wall
        ctx.fillRect(0, 0, 40, canvas.height); // Left wall
        ctx.fillRect(canvas.width - 40, 0, 40, canvas.height); // Right wall

        // Room Objects
        drawRoomObjects();

        // Dust
        state.dustParticles.forEach(p => {
            ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Player
        drawPlayer(state.player.x, state.player.y);

        // Lighting (Ambient Darkness with soft player light)
        const lightGradient = ctx.createRadialGradient(
            state.player.x, state.player.y, 20,
            state.player.x, state.player.y, 250
        );
        lightGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
        lightGradient.addColorStop(1, 'rgba(0, 0, 0, 0.95)');

        ctx.fillStyle = lightGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (state.exhaleTimer < 100) {
            ctx.fillStyle = 'rgba(100,0,0,0.05)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // Paper Overlay
        if (state.isReadingPaper && state.paperImage && state.paperImage.complete) {
            // Darken background
            ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform to absolute coordinates
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(0, 0, config.canvasWidth, config.canvasHeight);

            // Draw paper image (Centered)
            const img = state.paperImage;
            const maxWidth = config.canvasWidth * 0.7;
            const maxHeight = config.canvasHeight * 0.8;
            const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            const x = (config.canvasWidth - w) / 2;
            const y = (config.canvasHeight - h) / 2;

            ctx.drawImage(img, x, y, w, h);

            // Hint to close
            ctx.fillStyle = '#fff';
            ctx.font = "14px 'Press Start 2P'";
            ctx.textAlign = 'center';
            ctx.fillText("Нажми 'E', чтобы закрыть", config.canvasWidth / 2, config.canvasHeight - 40);
        }
    }

    ctx.restore();
}

function gameLoop(time) {
    const dt = time - state.lastTime;
    state.lastTime = time;

    update(dt);
    draw();

    if (state.currentScene === 'corridor' || state.currentScene === 'room') {
        requestAnimationFrame(gameLoop);
    }
}

// Initial state
typeWriter(dialogues[0]);
