const canvas = document.getElementById('gameCanvas'); const ctx = canvas.getContext('2d');
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas); resizeCanvas();

const game = {
    state: 'playing', health: CONFIG.maxHealth, thirst: CONFIG.maxStat, hunger: CONFIG.maxStat, mood: CONFIG.maxStat, energy: CONFIG.maxStat,
    time: 0, days: 1, event: 'Ясно', isRaining: false, groundY: canvas.height - 60, biomeIdx: 0, evolution: null
};

const coconut = { x: canvas.width / 2, y: canvas.height - 85, radius: 25, vx: 0, vy: 0, onGround: false };
const keys = { left: false, right: false, jump: false };
const particles = []; const collectibles = []; const dangers = [];
const minigame = { type: '', progress: 30, drainRate: 0.5, fillRate: 7 };

let isStealth = false;
let screenShake = 0;
const achievements = new Set();

function unlockAchievement(id, text) {
    if(!achievements.has(id)) {
        achievements.add(id);
        let p = document.getElementById('achievement-popup');
        p.innerText = "🏆 " + text;
        p.classList.add('ach-show');
        setTimeout(()=> p.classList.remove('ach-show'), 3000);
        SaveSystem.save();
    }
}

function updateAchievementsUI() {
    const list = document.getElementById('achievements-list'); if(!list) return;
    list.innerHTML = '';
    for(let key in ACHIEVEMENTS_DATA) {
        let a = ACHIEVEMENTS_DATA[key]; let isUnl = achievements.has(key);
        list.innerHTML += `<div class="ach-item ${isUnl ? 'unlocked' : ''}">
            <strong>${a.icon} ${a.name}</strong>${isUnl ? a.desc : '???'}</div>`;
    }
}

class Particle {
    constructor(x, y, color) { this.x = x; this.y = y; this.color = color; this.vx = (Math.random() - 0.5)*4; this.vy = (Math.random() - 1)*3; this.life = 1.0; }
    update() { this.x += this.vx; this.y += this.vy; this.life -= 0.05; }
    draw() { ctx.globalAlpha = this.life; ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, 3, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1.0; }
}

class DangerZone {
    constructor(x) { this.x = x; this.timer = 120; this.width = 70; }
    update() { this.timer--; }
    draw() {
        ctx.fillStyle = this.timer > 20 ? `rgba(231, 76, 60, ${Math.abs(Math.sin(this.timer/10))})` : 'rgba(231, 76, 60, 0.8)';
        ctx.fillRect(this.x - this.width/2, game.groundY - 5, this.width, 10);
        if(this.timer < 30) { ctx.fillStyle = '#000'; ctx.fillRect(this.x - 20, game.groundY - (30-this.timer)*5, 40, (30-this.timer)*5); } 
    }
}

class Collectible {
    constructor() {
        let b = CONFIG.biomes[game.biomeIdx];
        let startX = canvas.width * b.oceanWidth + 20;
        this.x = startX + Math.random() * (canvas.width - startX - 40);
        this.y = -20; this.vy = 2 + Math.random() * 2; this.radius = 12;
        let drop = b.drops[Math.floor(Math.random() * b.drops.length)];
        this.type = drop;
        if(drop==='wood'){this.c='#8e44ad'; this.i='🪵';} else if(drop==='leaf'){this.c='#2ecc71'; this.i='🍃';} else if(drop==='shell'){this.c='#ecf0f1'; this.i='🐚';} else {this.c='#f1c40f'; this.i='🪙';}
    }
    update() { this.y += this.vy; if (this.y > game.groundY - this.radius) this.y = game.groundY - this.radius; }
    draw() { ctx.fillStyle = this.c; ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#000'; ctx.font='12px Arial'; ctx.fillText(this.i, this.x-6, this.y+4); }
}

function spawnDust(x, y, color='#d35400') { for(let i=0; i<8; i++) particles.push(new Particle(x, y, color)); }
function flashDamage() { document.getElementById('damage-flash').style.display = 'block'; screenShake = 15; setTimeout(()=> document.getElementById('damage-flash').style.display = 'none', 200); }

function winGame() {
    game.state = 'won';
    unlockAchievement('escape', 'Побег!');
    document.getElementById('game-over').style.display = 'flex';
    document.getElementById('death-title').innerText = "ПОБЕДА!";
    document.getElementById('death-title').style.color = "#f1c40f";
    document.getElementById('final-score').innerText = `Вы уплыли на плоту за ${game.days} дней!`;
    document.getElementById('btn-restart').innerText = "Сыграть снова";
    SaveSystem.clear();
}

// Управление кнопками
const setupBtn = (id, key) => {
    const btn = document.getElementById(id);
    const press = (e) => { e.preventDefault(); if(game.state==='playing') keys[key] = true; };
    const release = (e) => { e.preventDefault(); keys[key] = false; };
    btn.addEventListener('touchstart', press); btn.addEventListener('touchend', release);
    btn.addEventListener('mousedown', press); btn.addEventListener('mouseup', release);
};
setupBtn('btn-left', 'left'); setupBtn('btn-right', 'right'); setupBtn('btn-jump', 'jump');

const setupStealth = (e) => { e.preventDefault(); if(game.state==='playing') isStealth = true; };
const releaseStealth = (e) => { e.preventDefault(); isStealth = false; };
document.getElementById('btn-stealth').addEventListener('touchstart', setupStealth);
document.getElementById('btn-stealth').addEventListener('touchend', releaseStealth);
document.getElementById('btn-stealth').addEventListener('mousedown', setupStealth);
document.getElementById('btn-stealth').addEventListener('mouseup', releaseStealth);

const btnAction = document.getElementById('btn-action');
const btnEat = document.getElementById('btn-eat');

btnAction.addEventListener('touchstart', (e)=>{ e.preventDefault(); startAction(); });
btnAction.addEventListener('mousedown', startAction);
function startAction() {
    if (game.state !== 'playing') return;
    let ow = canvas.width * CONFIG.biomes[game.biomeIdx].oceanWidth;
    if (coconut.x < ow) {
        if (coconut.x < ow * 0.3 && Crafting.recipes.fins.unlocked) startMinigame('dive', '🌊 Корабль', 'Ныряй!');
        else startMinigame('drink', 'Вода!', 'Пей!');
    }
}

btnEat.addEventListener('click', () => {
    if (game.state === 'playing') { 
        game.hunger = Math.min(100, game.hunger + 25); 
        game.energy = Math.min(100, game.energy + 15);
        spawnDust(coconut.x, coconut.y, '#2ecc71'); 
        unlockAchievement('eat', 'Первый перекус!');
    }
});

document.getElementById('btn-inventory').addEventListener('click', () => { if(game.state==='playing'){ document.getElementById('inventory-modal').style.display='block'; Inventory.updateUI(); updateAchievementsUI(); game.state='paused'; } });
document.getElementById('btn-close-inv').addEventListener('click', () => { document.getElementById('inventory-modal').style.display='none'; game.state='playing'; });
document.getElementById('btn-rest').addEventListener('click', () => { 
    if(game.state !== 'playing') return;
    document.getElementById('sleep-warning').innerText = CONFIG.biomes[game.biomeIdx].isSafe ? "В скалах безопасно спать!" : "Во сне на вас могут напасть!";
    document.getElementById('sleep-modal').style.display='block'; game.state='sleeping'; 
});
document.getElementById('btn-cancel-sleep').addEventListener('click', () => { document.getElementById('sleep-modal').style.display='none'; game.state='playing'; });

document.querySelectorAll('.sleep-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const h = parseInt(e.target.getAttribute('data-hours'));
        document.getElementById('sleep-modal').style.display = 'none';
        document.getElementById('sleep-blackout').style.opacity = '1';
        setTimeout(() => {
            game.time += h * 0.1; game.energy = Math.min(100, game.energy + (h * 15)); game.mood = Math.min(100, game.mood + (h * 10));
            
            // РЕГЕН ЗДОРОВЬЯ ЕСЛИ СЫТ
            if (game.thirst > 40 && game.hunger > 40) {
                game.health = Math.min(100, game.health + (h * 4));
            }

            game.thirst -= (h * 7); game.hunger -= (h * 8);
            if(game.thirst <= 0) { game.health -= Math.abs(game.thirst); game.thirst = 0; }
            if(game.hunger <= 0) { game.health -= Math.abs(game.hunger); game.hunger = 0; }
            
            document.getElementById('sleep-blackout').style.opacity = '0';
            game.state = 'playing'; checkDeath(); SaveSystem.save();
        }, 2000);
    });
});

function Evolve(type, fromSave=false) {
    if(!type) return;
    game.evolution = type;
    if(type === 'sprout') { CONFIG.coconutSpeed = 2.5; CONFIG.jumpPower = -13; }
    if(type === 'stone') { CONFIG.coconutSpeed = 1.2; CONFIG.jumpPower = -9; }
    document.getElementById('evolution-modal').style.display = 'none';
    if(!fromSave) { game.state = 'playing'; spawnDust(coconut.x, coconut.y, '#9b59b6'); unlockAchievement('evo', 'Эволюция!'); SaveSystem.save(); }
}

function startMinigame(type, title, desc) {
    game.state = 'minigame'; minigame.type = type; minigame.progress = 30;
    if(type === 'drink' && Crafting.recipes.purifier.unlocked) minigame.fillRate = 12; else minigame.fillRate = 7;
    if(type === 'dive') minigame.fillRate = Crafting.recipes.fins.unlocked ? 9 : 4;
    if(type === 'seagull') minigame.fillRate = Crafting.recipes.machete.unlocked ? 15 : 6; 
    document.getElementById('mg-title').innerText = title; document.getElementById('mg-desc').innerText = desc;
    document.getElementById('minigame-modal').style.display = 'block';
}

const doTap = (e) => { if(e) e.preventDefault(); minigame.progress += minigame.fillRate; spawnDust(coconut.x, coconut.y, '#3498db'); };
document.getElementById('btn-mg-tap').addEventListener('touchstart', doTap);
document.getElementById('btn-mg-tap').addEventListener('mousedown', doTap);

function processMinigame() {
    if (game.state !== 'minigame') return;
    minigame.progress -= minigame.drainRate + (game.days * 0.02);
    document.getElementById('mg-progress').style.width = Math.min(100, minigame.progress) + '%';
    
    if (minigame.progress >= 100) {
        document.getElementById('minigame-modal').style.display = 'none'; game.state = 'playing';
        if (minigame.type === 'drink') { game.thirst = 100; spawnDust(coconut.x, coconut.y, '#3498db'); }
        else if (minigame.type === 'dive') { Inventory.add('coins', 15); game.mood = 100; spawnDust(coconut.x, coconut.y, '#f1c40f'); coconut.x += 100; unlockAchievement('dive', 'Подводный лут!'); }
        else if (minigame.type === 'seagull') { spawnDust(coconut.x, coconut.y, '#ecf0f1'); game.mood = Math.min(100, game.mood+10); unlockAchievement('bird', 'Охотник на птиц!'); } 
    } else if (minigame.progress <= 0) {
        document.getElementById('minigame-modal').style.display = 'none'; flashDamage(); game.state = 'playing';
        if (minigame.type === 'drink' || minigame.type === 'dive') { game.health -= 30; coconut.x += 50;}
        else if (minigame.type === 'seagull') { game.health -= 15; Inventory.consume('coins', 1); } 
        checkDeath();
    }
}

setInterval(() => {
    if(game.state !== 'playing') return;
    let b = CONFIG.biomes[game.biomeIdx];
    if(Math.random() < 0.4) collectibles.push(new Collectible());

    const rand = Math.random();
    if (rand < 0.2 && !b.isSafe) {
        if(isStealth) { game.event = "Стелс спас от туриста!"; } 
        else { dangers.push(new DangerZone(coconut.x + (Math.random()-0.5)*100)); }
    }
    else if (rand < 0.35 && !b.isSafe) {
        if(isStealth) { game.event = "Стелс спас от чайки!"; }
        else { startMinigame('seagull', '🦅 ЧАЙКА!', 'Тапай, чтобы спасти лут!'); }
    }
    else if (rand < 0.5) { game.event = "Муссон"; game.isRaining = true; }
    else if (rand < 0.7) { game.event = "Жара"; game.isRaining = false; }
    else { game.event = "Ясно"; game.isRaining = false; }
    
    document.getElementById('event-log').innerText = `Погода: ${game.event}`; SaveSystem.save();
}, 6000);

function checkDeath() {
    if (game.health <= 0) {
        game.health = 0; game.state = 'dead';
        document.getElementById('death-title').innerText = "ВЫ ПОГИБЛИ";
        document.getElementById('death-title').style.color = "#e74c3c";
        document.getElementById('final-score').innerText = `Дней: ${game.days}`;
        document.getElementById('game-over').style.display = 'flex';
        SaveSystem.clear();
    }
    updateStatsUI();
}

function updateStatsUI() {
    document.getElementById('health-bar').style.width = game.health + '%'; document.getElementById('thirst-bar').style.width = game.thirst + '%';
    document.getElementById('hunger-bar').style.width = game.hunger + '%'; document.getElementById('mood-bar').style.width = game.mood + '%';
    document.getElementById('energy-bar').style.width = game.energy + '%';
    document.getElementById('biome-name').innerText = CONFIG.biomes[game.biomeIdx].name;
}

function updateStats() {
    if (game.state !== 'playing') return;
    game.time += 0.002;
    if (game.time > Math.PI * 2) { 
        game.time = 0; game.days++; document.getElementById('day-counter').innerText = `День: ${game.days}`; 
        if(game.days >= 5) unlockAchievement('survivor', `Выжил 5 дней!`);
        if(game.days === 5 && !game.evolution) { game.state = 'paused'; document.getElementById('evolution-modal').style.display = 'block'; }
    }

    let diffMult = 1 + (game.days - 1) * CONFIG.difficultyScalePerDay;
    let thirstDrain = CONFIG.drainRates.thirst * diffMult;
    if (game.event === "Жара") thirstDrain += Crafting.recipes.umbrella.unlocked ? 0.01 : 0.06;
    if (game.biomeIdx === 1) thirstDrain *= 0.5; 
    if (isStealth) thirstDrain *= 1.5; 

    game.thirst -= thirstDrain; game.hunger -= CONFIG.drainRates.hunger * diffMult; game.mood -= CONFIG.drainRates.mood * diffMult;
    if (game.isRaining) { game.thirst += 0.03; game.mood -= 0.02; }

    if(keys.left || keys.right || keys.jump) { game.energy -= 0.06; } 
    else if (game.energy < 100) { game.energy += 0.05; }

    if (game.thirst <= 0) { game.thirst = 0; game.health -= 0.1; flashDamage(); }
    if (game.hunger <= 0) { game.hunger = 0; game.health -= 0.1; flashDamage(); }
    if (game.energy <= 0) { game.energy = 0; game.health -= 0.03; }
    if (game.mood <= 0) game.mood = 0;

    checkDeath();
}

function updatePhysics() {
    if (game.state !== 'playing') return;
    game.groundY = canvas.height - 60;
    let b = CONFIG.biomes[game.biomeIdx]; let ow = canvas.width * b.oceanWidth;

    if (coconut.x < ow) { btnAction.classList.remove('disabled'); btnAction.innerText = (coconut.x < ow*0.3) ? "🤿 НЫРЯТЬ" : "🌊 ПИТЬ"; } 
    else { btnAction.classList.add('disabled'); btnAction.innerText = "Нужна вода..."; }

    let curSpeed = game.energy > 0 ? CONFIG.coconutSpeed : CONFIG.coconutSpeed * 0.4;
    let curJump = game.energy > 0 ? CONFIG.jumpPower : CONFIG.jumpPower * 0.6;

    if(!isStealth) {
        if (keys.left) coconut.vx -= curSpeed;
        if (keys.right) coconut.vx += curSpeed;
        if (keys.jump && coconut.onGround && game.energy > 5) { coconut.vy = curJump; coconut.onGround = false; game.energy -= 2; spawnDust(coconut.x, coconut.y + coconut.radius); }
    }

    if(game.event === "Муссон") coconut.vx -= 0.3;

    coconut.vx *= CONFIG.friction;
    if (Math.abs(coconut.vx) > CONFIG.coconutMaxSpeed) coconut.vx = Math.sign(coconut.vx) * CONFIG.coconutMaxSpeed;
    coconut.vy += CONFIG.gravity; coconut.x += coconut.vx; coconut.y += coconut.vy;

    // ИСПРАВЛЕНО ЗАСТРЕВАНИЕ В СТЕНАХ (проверка по радиусу)
    if (coconut.x - coconut.radius < 0) {
        if(game.biomeIdx > 0) { game.biomeIdx--; coconut.x = canvas.width - coconut.radius - 5; collectibles.length = 0; unlockAchievement('travel', 'Новые земли');}
        else { coconut.x = coconut.radius; coconut.vx *= -0.5; }
    }
    if (coconut.x + coconut.radius > canvas.width) {
        if(game.biomeIdx < CONFIG.biomes.length - 1) { game.biomeIdx++; coconut.x = coconut.radius + 5; collectibles.length = 0; unlockAchievement('travel', 'Новые земли');}
        else { coconut.x = canvas.width - coconut.radius; coconut.vx *= -0.5; }
    }

    if (coconut.y + coconut.radius > game.groundY) {
        if (!coconut.onGround && coconut.vy > 3) spawnDust(coconut.x, game.groundY);
        coconut.y = game.groundY - coconut.radius; coconut.vy = 0; coconut.onGround = true;
    }

    for(let i=dangers.length-1; i>=0; i--) {
        let d = dangers[i]; d.update();
        if(d.timer <= 0) {
            if(!isStealth && Math.abs(coconut.x - d.x) < d.width/2 + coconut.radius) { 
                let dmg = 40;
                if(Crafting.recipes.armor.unlocked) dmg *= 0.5;
                if(game.evolution === 'stone') dmg *= 0.5;
                game.health -= dmg; flashDamage(); spawnDust(coconut.x, coconut.y, '#e74c3c'); checkDeath();
            }
            dangers.splice(i, 1);
        }
    }

    for(let i=collectibles.length-1; i>=0; i--) {
        let c = collectibles[i]; c.update();
        if (Math.hypot(coconut.x - c.x, coconut.y - c.y) < coconut.radius + c.radius) {
            Inventory.add(c.type, 1); spawnDust(c.x, c.y, c.c); collectibles.splice(i, 1); updateStatsUI();
        }
    }
}

function draw() {
    ctx.save();
    if(screenShake > 0) { ctx.translate((Math.random()-0.5)*screenShake, (Math.random()-0.5)*screenShake); screenShake--; }

    let b = CONFIG.biomes[game.biomeIdx];
    // Чуть осветлили ночь, чтобы не было черного экрана
    let brightness = Math.sin(game.time) * 35 + 65; if (game.isRaining) brightness *= 0.6;
    
    ctx.fillStyle = `hsl(${b.bgH}, ${b.bgS}%, ${brightness}%)`; ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = `rgba(255,255,255,${game.isRaining ? 0.2 : 0.5})`;
    for(let i=0; i<4; i++) {
        let cx = (game.time * 80 + i * 300) % (canvas.width + 100) - 50;
        ctx.beginPath(); ctx.arc(cx, 60 + Math.sin(i)*20, 40, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx+30, 50 + Math.sin(i)*20, 50, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx+60, 60 + Math.sin(i)*20, 40, 0, Math.PI*2); ctx.fill();
    }

    if (game.isRaining) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'; ctx.lineWidth = 2;
        for (let i = 0; i < 30; i++) {
            let rx = Math.random() * canvas.width; let ry = Math.random() * canvas.height;
            ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - (game.event==="Муссон"?30:10), ry + 20); ctx.stroke();
        }
    }

    if(b.oceanWidth > 0) {
        ctx.fillStyle = `hsla(210, 80%, ${brightness * 0.7}%, 0.8)`;
        ctx.fillRect(0, game.groundY - 10 + Math.sin(Date.now()/300)*5, canvas.width * b.oceanWidth, canvas.height - game.groundY + 10);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(30, game.groundY, 40, Math.PI, 0); ctx.fill();
    }

    ctx.fillStyle = `hsl(${b.groundH}, 80%, ${brightness * 0.8}%)`;
    ctx.fillRect(canvas.width * b.oceanWidth, game.groundY, canvas.width, canvas.height - game.groundY);

    dangers.forEach(d => d.draw());
    collectibles.forEach(c => c.draw());

    for (let i = particles.length - 1; i >= 0; i--) { particles[i].update(); particles[i].draw(); if (particles[i].life <= 0) particles.splice(i, 1); }

    ctx.save(); ctx.translate(coconut.x, coconut.y); ctx.rotate(coconut.x * 0.05);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, coconut.radius + 2, coconut.radius*0.8, 5, 0, 0, Math.PI*2); ctx.fill();

    if(Crafting.recipes.armor.unlocked) { ctx.fillStyle = '#7f8c8d'; ctx.beginPath(); ctx.arc(0, 0, coconut.radius + 4, Math.PI, 0); ctx.fill(); }

    ctx.fillStyle = game.evolution === 'stone' ? '#7f8c8d' : (game.evolution === 'sprout' ? '#27ae60' : '#5d4037');
    if(isStealth) ctx.globalAlpha = 0.4;
    
    ctx.beginPath(); ctx.arc(0, 0, coconut.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 3; ctx.stroke();
    if(game.evolution === 'sprout') { ctx.fillStyle = '#2ecc71'; ctx.beginPath(); ctx.arc(0, -coconut.radius, 8, 0, Math.PI*2); ctx.fill(); } 
    ctx.fillStyle = '#3e2723'; ctx.beginPath(); ctx.arc(-8, -6, 4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(8, -6, 4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.restore();
    
    updateStatsUI();
    ctx.restore(); 
}

document.getElementById('btn-restart').addEventListener('click', () => { SaveSystem.clear(); location.reload(); });
SaveSystem.load();
function gameLoop() { if (game.state === 'playing') { updateStats(); updatePhysics(); } else if (game.state === 'minigame') { processMinigame(); } draw(); requestAnimationFrame(gameLoop); }
gameLoop();
