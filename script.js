/* =============================================
   BIRTHDAY CELEBRATION — SCRIPT.JS
   Professional Interactive Birthday Website
   ============================================= */

'use strict';

// ─── STATE ─────────────────────────────────────
const state = {
  currentPage: 'login',
  audioMuted: false,
  noClickCount: 0,
  candlesBlown: false,
  giftOpened: false,
  currentScene: 0,
  sceneTimer: null,
  letterTyping: false,
};

// ─── AUDIO ENGINE ───────────────────────────────
const AudioEngine = (() => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  let bgMusic = null;
  let bgGain = null;
  let muted = false;

  function resume() { if (ctx.state === 'suspended') ctx.resume(); }

  function beep(freq=440, type='sine', duration=0.3, vol=0.3, delay=0) {
    resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime+delay);
    g.gain.setValueAtTime(0, ctx.currentTime+delay);
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime+delay+0.01);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime+delay+duration);
    osc.start(ctx.currentTime+delay);
    osc.stop(ctx.currentTime+delay+duration+0.01);
  }

  function chord(freqs, type='sine', duration=1, vol=0.2) {
    freqs.forEach(f => beep(f, type, duration, vol/freqs.length));
  }

  function playClick() {
    beep(880, 'sine', 0.12, 0.25);
    beep(1320, 'sine', 0.08, 0.15, 0.05);
  }

  function playSuccess() {
    [523, 659, 784, 1047].forEach((f,i) => beep(f, 'sine', 0.4, 0.25, i*0.1));
  }

  function playError() {
    beep(200, 'sawtooth', 0.3, 0.2);
    beep(180, 'sawtooth', 0.2, 0.2, 0.1);
  }

  function playFirework() {
    resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.connect(filter); filter.connect(g); g.connect(ctx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800+Math.random()*400, now);
    osc.frequency.exponentialRampToValueAtTime(100, now+0.3);
    g.gain.setValueAtTime(0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now+0.5);
    filter.type = 'bandpass'; filter.frequency.value = 2000;
    osc.start(now); osc.stop(now+0.6);
  }

  function playBlowCandle() {
    resume();
    const buf = ctx.createBuffer(1, ctx.sampleRate*0.5, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0; i<data.length; i++) data[i] = (Math.random()*2-1)*Math.exp(-i/data.length*5);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = 0.3;
    const filter = ctx.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = 2000;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    src.start();
  }

  function playClap() {
    for (let i=0; i<6; i++) {
      setTimeout(() => {
        resume();
        const buf = ctx.createBuffer(1, ctx.sampleRate*0.06, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j=0; j<d.length; j++) d[j] = (Math.random()*2-1)*Math.exp(-j/d.length*8);
        const src = ctx.createBufferSource(); src.buffer = buf;
        const g = ctx.createGain(); g.gain.value = 0.4;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200;
        src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
      }, i*100+Math.random()*60);
    }
  }

  function playGiftOpen() {
    [523, 659, 784, 1047, 1319].forEach((f,i) => {
      beep(f, 'triangle', 0.5, 0.2, i*0.12);
    });
  }

  function playBGMusic() {
    if (bgMusic) return;
    resume();
    bgGain = ctx.createGain(); bgGain.gain.value = 0.12;
    bgGain.connect(ctx.destination);
    const notes = [261,294,330,349,392,440,494,523,587,659];
    let t = ctx.currentTime;
    const melody = [523,494,440,494,523,523,523,494,494,494,523,659,659,523,494,440,494,523,523,523,494,494,523,494,440];
    const durs  = [0.5,0.5,0.5,0.5,0.5,0.5,1,0.5,0.5,1,0.5,0.5,1,0.5,0.5,0.5,0.5,0.5,0.5,1,0.5,0.5,0.5,0.5,2];
    function playLoop() {
      melody.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.connect(g); g.connect(bgGain);
        osc.type = 'triangle'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.5, t+0.05);
        g.gain.linearRampToValueAtTime(0, t+durs[i]-0.05);
        osc.start(t); osc.stop(t+durs[i]);
        t += durs[i];
      });
      const loopDur = durs.reduce((a,b)=>a+b,0)*1000;
      bgMusic = setTimeout(playLoop, loopDur);
    }
    playLoop();
  }

  function toggleMute() {
    muted = !muted;
    if (bgGain) bgGain.gain.value = muted ? 0 : 0.12;
    return muted;
  }

  return { playClick, playSuccess, playError, playFirework, playBlowCandle, playClap, playGiftOpen, playBGMusic, toggleMute };
})();

// ─── UTILITIES ─────────────────────────────────
function $(id) { return document.getElementById(id); }
function rand(min, max) { return Math.random()*(max-min)+min; }
function randInt(min, max) { return Math.floor(rand(min, max+1)); }
function randOf(...arr) { return arr[Math.floor(Math.random()*arr.length)]; }

// ─── FLOATING HEARTS ────────────────────────────
function spawnHearts(containerId, count=18) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = '';
  const emojis = ['❤️','💕','💖','💗','💓','💝','🌹','✨','💫','🌸','🎀','🎊','🎉','🌟','💞','🌺'];
  for (let i=0; i<count; i++) {
    const h = document.createElement('div');
    h.className = 'fheart';
    h.textContent = emojis[i%emojis.length];
    h.style.left = rand(0,100)+'%';
    h.style.animationDuration = rand(6,14)+'s';
    h.style.animationDelay = rand(0,8)+'s';
    h.style.fontSize = rand(0.8,2)+'rem';
    container.appendChild(h);
  }
}

// ─── PAGE TRANSITION ────────────────────────────
function transitionTo(nextPageId, delay=700) {
  const overlay = $('page-transition');
  overlay.classList.add('active');
  setTimeout(() => {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    // Show next page
    const next = $(nextPageId);
    next.classList.add('active');
    state.currentPage = nextPageId;
    setTimeout(() => { overlay.classList.remove('active'); }, 100);
    onPageLoad(nextPageId);
  }, delay);
}

function onPageLoad(pageId) {
  if (pageId === 'page-start') initPageStart();
  if (pageId === 'page-welcome') initPageWelcome();
  if (pageId === 'page-cake') initPageCake();
  if (pageId === 'page-gift') initPageGift();
  if (pageId === 'page-balloon') initPageBalloon();
  if (pageId === 'page-final') initPageFinal();
}

// =========================================
// PAGE 1 — LOGIN
// =========================================
function initLogin() {
  // Starfield canvas
  const canvas = $('login-canvas');
  const ctx2 = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const stars = Array.from({length:200}, () => ({
    x: Math.random()*canvas.width,
    y: Math.random()*canvas.height,
    r: Math.random()*1.8+0.2,
    a: Math.random(),
    da: (Math.random()-0.5)*0.005,
    color: Math.random()>0.9 ? '#fde87a' : Math.random()>0.8 ? '#ffb3d1' : '#ffffff'
  }));

  function drawStars() {
    ctx2.clearRect(0,0,canvas.width,canvas.height);
    stars.forEach(s => {
      s.a += s.da;
      if (s.a>1) s.da=-Math.abs(s.da);
      if (s.a<0) s.da=Math.abs(s.da);
      ctx2.beginPath();
      ctx2.arc(s.x, s.y, s.r, 0, Math.PI*2);
      ctx2.fillStyle = s.color;
      ctx2.globalAlpha = s.a;
      ctx2.fill();
    });
    ctx2.globalAlpha = 1;
    requestAnimationFrame(drawStars);
  }
  drawStars();

  spawnHearts('login-hearts', 12);

  // Spawn animated emojis on the login background
  const bgEmojiContainer = $('login-bg-emojis');
  if (bgEmojiContainer) {
    const bgEmojis = ['🎂','🎀','🎉','🎊','🌹','✨','🎈','💝','🎁','🌟','🌸','💖','🦋','💫','🌺','💕','🌷','🍀','💗','🎶','🥳','💘','🌙','⭐','🎵'];
    for (let i = 0; i < 28; i++) {
      const el = document.createElement('div');
      el.className = 'login-bg-emoji';
      el.textContent = bgEmojis[i % bgEmojis.length];
      el.style.left = rand(0, 100) + '%';
      el.style.animationDuration = rand(3, 6) + 's';
      el.style.animationDelay = rand(0, 5) + 's';
      el.style.fontSize = rand(1.2, 2.8) + 'rem';
      bgEmojiContainer.appendChild(el);
    }
  }

  // Login form
  $('login-form').addEventListener('submit', e => {
    e.preventDefault();
    AudioEngine.playClick();
    const user = $('username').value.trim().toLowerCase();
    const pass = $('password').value.trim();
    if (user === 'jenny' && pass === '38520067') {
      AudioEngine.playSuccess();
      AudioEngine.playBGMusic();
      $('login-error').style.display = 'none';
      transitionTo('page-start');
    } else {
      AudioEngine.playError();
      const err = $('login-error');
      err.style.display = 'block';
      err.style.animation = 'none';
      requestAnimationFrame(() => { err.style.animation = 'shakErr 0.5s ease'; });
    }
  });

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}

// =========================================
// PAGE 2 — START CELEBRATION
// =========================================
function initPageStart() {
  spawnHearts('start-hearts', 20);

  // Canvas particles
  const canvas = $('start-canvas');
  const ctx2 = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = Array.from({length:80}, () => ({
    x: Math.random()*canvas.width, y: Math.random()*canvas.height,
    vx: (Math.random()-0.5)*0.4, vy: (Math.random()-0.5)*0.4,
    r: Math.random()*2+1,
    color: ['#f5c842','#ff6b9d','#9b6ef3','#fff'][Math.floor(Math.random()*4)],
    a: Math.random()*0.6+0.1
  }));

  let animId;
  function draw() {
    ctx2.clearRect(0,0,canvas.width,canvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x<0) p.x=canvas.width; if (p.x>canvas.width) p.x=0;
      if (p.y<0) p.y=canvas.height; if (p.y>canvas.height) p.y=0;
      ctx2.beginPath();
      ctx2.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx2.fillStyle = p.color;
      ctx2.globalAlpha = p.a;
      ctx2.fill();
    });
    ctx2.globalAlpha = 1;
    animId = requestAnimationFrame(draw);
  }
  draw();

  // NO button — starts beside YES, moves away ONLY when clicked/touched
  const noBtn = $('no-btn');
  const yesBtn = $('yes-btn');
  let noEscaped = false;
  let noClickCount = 0;

  const noMessages = [
    '🙈 No Chance! 😂',
    '💕 Pick YES! ❤️',
    '😜 Nope! Not happening!',
    '💫 Your heart says YES!',
    '🎉 Escape is impossible!',
    '😂 Try harder!',
    '🌹 I’ll keep running!',
    '🙈 Still NO? Really?!',
    '✨ You can’t resist!',
    '🥳 ABSOLUTELY NOT!',
    '❤️ Love always wins!',
    '💫 Your fate is YES!',
    '🌟 Never giving up!',
    '😘 Keep trying, cutie!',
    '😂 Give up? Just say YES!',
  ];

  function repositionNoBtn() {
    const vw = window.innerWidth - 180;
    const vh = window.innerHeight - 80;
    const x = rand(20, vw);
    const y = rand(20, vh);
    noBtn.style.position = 'fixed';
    noBtn.style.left = x + 'px';
    noBtn.style.top = y + 'px';
    noBtn.style.transform = `rotate(${rand(-20, 20)}deg) scale(${rand(0.85, 1.15)})`;
    // Show rejection message as the button's own label
    noBtn.textContent = noMessages[noClickCount % noMessages.length];
    noClickCount++;
  }

  // Only escape when user TRIES to click (mousedown / touchstart)
  noBtn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    AudioEngine.playError();
    if (!noEscaped) noEscaped = true;
    repositionNoBtn();
  });
  noBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    AudioEngine.playError();
    if (!noEscaped) noEscaped = true;
    repositionNoBtn();
  }, {passive: false});

  yesBtn.addEventListener('click', () => {
    AudioEngine.playSuccess();
    cancelAnimationFrame(animId);
    noBtn.remove();
    transitionTo('page-welcome');
  });
}

// =========================================
// PAGE 3 — WELCOME CELEBRATION
// =========================================
function initPageWelcome() {
  spawnHearts('welcome-hearts', 25);

  // Canvas — night sky + moon
  const canvas = $('welcome-canvas');
  const ctx2 = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // Draw bg
  const grad = ctx2.createRadialGradient(canvas.width/2, canvas.height*0.3, 50, canvas.width/2, canvas.height/2, canvas.height);
  grad.addColorStop(0, '#0d1b4b');
  grad.addColorStop(0.5, '#050722');
  grad.addColorStop(1, '#020310');
  ctx2.fillStyle = grad;
  ctx2.fillRect(0,0,canvas.width,canvas.height);

  // Moon
  ctx2.beginPath();
  ctx2.arc(canvas.width*0.8, 80, 55, 0, Math.PI*2);
  const moonGrad = ctx2.createRadialGradient(canvas.width*0.8-15, 65, 5, canvas.width*0.8, 80, 55);
  moonGrad.addColorStop(0, '#fff9d0');
  moonGrad.addColorStop(0.7, '#fde87a');
  moonGrad.addColorStop(1, '#e8c840');
  ctx2.fillStyle = moonGrad;
  ctx2.fill();
  ctx2.shadowColor = '#fde87a'; ctx2.shadowBlur = 40; ctx2.fill(); ctx2.shadowBlur = 0;

  // Stars
  const stars2 = Array.from({length:250}, () => ({
    x: Math.random()*canvas.width, y: Math.random()*canvas.height*0.75,
    r: Math.random()*1.6+0.2, a: Math.random(), da: (Math.random()-0.5)*0.008
  }));
  function drawStars() {
    // Clear only star region
    const imgData = ctx2.getImageData(0,0,canvas.width,canvas.height);
    ctx2.putImageData(imgData,0,0);
    stars2.forEach(s => {
      s.a += s.da; if (s.a>1||s.a<0) s.da=-s.da;
      ctx2.beginPath(); ctx2.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx2.fillStyle = '#fff'; ctx2.globalAlpha = Math.max(0,s.a);
      ctx2.fill();
    });
    ctx2.globalAlpha = 1;
  }

  // Fireflies
  const fireflies = Array.from({length:30}, () => ({
    x: Math.random()*canvas.width, y: rand(canvas.height*0.3, canvas.height),
    vx: (Math.random()-0.5)*1, vy: (Math.random()-0.5)*1,
    r: Math.random()*2+1, a: 0, da: Math.random()*0.03+0.01,
    on: true, timer: Math.random()*60
  }));

  let animRunning = true;
  function animate() {
    if (!animRunning) return;
    ctx2.globalAlpha = 0.08;
    ctx2.fillStyle = '#020310';
    ctx2.fillRect(0,0,canvas.width,canvas.height);
    ctx2.globalAlpha = 1;
    drawStars();
    fireflies.forEach(f => {
      f.timer--;
      if (f.timer<=0) { f.on=!f.on; f.timer=Math.random()*80+20; }
      if (f.on) {
        f.x += f.vx + Math.sin(Date.now()*0.001+f.y)*0.3;
        f.y += f.vy + Math.cos(Date.now()*0.001+f.x)*0.3;
        if (f.x<0) f.x=canvas.width; if (f.x>canvas.width) f.x=0;
        if (f.y<canvas.height*0.3) f.y=canvas.height; if (f.y>canvas.height) f.y=canvas.height*0.3;
        ctx2.beginPath(); ctx2.arc(f.x,f.y,f.r,0,Math.PI*2);
        ctx2.fillStyle = '#b8ffb0'; ctx2.globalAlpha = 0.85;
        ctx2.shadowColor = '#80ff80'; ctx2.shadowBlur = 8; ctx2.fill();
        ctx2.shadowBlur = 0; ctx2.globalAlpha = 1;
      }
    });
    requestAnimationFrame(animate);
  }
  animate();

  // Launch fireworks!
  setTimeout(() => launchFireworks(), 500);

  // Spawn confetti
  spawnConfetti('confetti-container', 80);

  // Spawn balloons
  spawnBalloons();

  $('continue-btn').addEventListener('click', () => {
    AudioEngine.playClick();
    animRunning = false;
    transitionTo('page-cake');
  });
}

// Fireworks
function launchFireworks() {
  const container = $('fireworks-container');
  const colors = ['#f5c842','#ff6b9d','#9b6ef3','#7cd3ff','#ff9f43','#ff6348','#2ed573'];
  let count = 0;
  const maxFw = 18;
  function firework() {
    if (count++ > maxFw) return;
    AudioEngine.playFirework();
    const x = rand(10,90); const y = rand(10,70);
    // Burst particles
    for (let i=0; i<28; i++) {
      const p = document.createElement('div');
      p.className = 'firework-particle';
      const angle = (i/28)*Math.PI*2;
      const dist = rand(60,150);
      const dur = rand(0.6,1.2);
      p.style.cssText = `left:${x}%;top:${y}%;background:${colors[randInt(0,colors.length-1)]};
        --tx:${Math.cos(angle)*dist}px;--ty:${Math.sin(angle)*dist}px;
        animation-duration:${dur}s;box-shadow:0 0 6px ${colors[randInt(0,colors.length-1)]};`;
      container.appendChild(p);
      setTimeout(() => p.remove(), dur*1100);
    }
    // Gold sparkles
    for (let i=0; i<12; i++) {
      const sp = document.createElement('div');
      sp.className = 'firework-particle';
      const angle = rand(0, Math.PI*2);
      sp.style.cssText = `left:${x}%;top:${y}%;background:#fde87a;width:4px;height:4px;
        --tx:${Math.cos(angle)*rand(20,60)}px;--ty:${Math.sin(angle)*rand(20,60)}px;
        animation-duration:${rand(0.4,0.8)}s;`;
      container.appendChild(sp);
    }
    if (count<10) setTimeout(firework, rand(200,500));
  }
  for (let i=0; i<3; i++) setTimeout(firework, i*300);
}

// Confetti
function spawnConfetti(containerId, count) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = '';
  const colors = ['#f5c842','#ff6b9d','#9b6ef3','#7cd3ff','#ff9f43','#2ed573','#fff'];
  for (let i=0; i<count; i++) {
    const c = document.createElement('div');
    c.className = 'confetti-piece';
    c.style.cssText = `left:${rand(0,100)}%;
      background:${colors[randInt(0,colors.length-1)]};
      animation-duration:${rand(3,7)}s;
      animation-delay:${rand(0,4)}s;
      transform:rotate(${rand(0,360)}deg);
      width:${rand(6,14)}px;height:${rand(10,20)}px;`;
    container.appendChild(c);
  }
}

// Balloons
function spawnBalloons() {
  const container = $('balloons-container');
  if (!container) return;
  const colors = [
    '#ff6b9d','#f5c842','#9b6ef3','#7cd3ff','#ff9f43','#2ed573',
    '#fd79a8','#ffeaa7','#74b9ff','#a29bfe','#55efc4','#e17055'
  ];
  for (let i=0; i<12; i++) {
    const b = document.createElement('div');
    b.className = 'balloon';
    const color = colors[i%colors.length];
    b.style.cssText = `left:${rand(5,90)}%;animation-duration:${rand(5,10)}s;animation-delay:${rand(0,3)}s;`;
    b.innerHTML = `
      <div class="balloon-body" style="background:radial-gradient(ellipse at 35% 30%,rgba(255,255,255,0.4) 0%,${color} 100%);">
        <div class="balloon-string"></div>
      </div>`;
    container.appendChild(b);
  }
}

// =========================================
// PAGE 4 — CAKE CEREMONY
// =========================================
function initPageCake() {
  // Animate candles in
  const candles = document.querySelectorAll('.candle-flame');
  candles.forEach((f,i) => {
    f.style.opacity='0';
    setTimeout(() => { f.style.opacity='1'; f.style.transition='opacity 0.4s'; }, 300+i*200);
  });

  $('blow-btn').addEventListener('click', blowCandles);
}

function blowCandles() {
  if (state.candlesBlown) return;
  state.candlesBlown = true;
  AudioEngine.playBlowCandle();
  $('blow-btn').disabled = true;
  $('blow-btn').style.opacity = '0.5';

  const flames = document.querySelectorAll('.candle-flame');
  flames.forEach((f, i) => {
    setTimeout(() => {
      // Smoke puff
      const smoke = document.createElement('div');
      smoke.className = 'smoke-puff';
      const candle = f.parentElement;
      candle.appendChild(smoke);
      smoke.style.cssText = `position:absolute;top:-8px;left:50%;transform:translateX(-50%);
        width:8px;height:8px;border-radius:50%;background:rgba(200,200,200,0.6);
        animation:smokeRise 1.5s ease-out forwards;`;
      f.classList.add('extinguished');
      setTimeout(() => smoke.remove(), 1500);
    }, i*150);
  });

  // After all blown
  setTimeout(() => {
    AudioEngine.playClap();
    spawnConfetti('cake-confetti', 60);
    $('cake-prompt').textContent = '🎉 Everyone Claps! 🎉';
    $('blow-btn').style.display = 'none';

    // Show wish text
    setTimeout(() => {
      $('wish-text').style.display = 'block';
    }, 1500);

    // Cake cutting
    setTimeout(() => {
      startCakeCutting();
    }, 2500);
  }, flames.length*150+500);
}

function startCakeCutting() {
  const knife = $('cake-knife');
  knife.style.opacity = '1';
  knife.style.transition = 'all 0.5s ease';

  // Show a "Cut Cake" button
  const cutBtn = document.createElement('button');
  cutBtn.className = 'btn-primary cake-btn';
  cutBtn.id = 'cut-btn';
  cutBtn.innerHTML = '🔪 Cut the Cake! 🎂';
  cutBtn.style.marginTop = '0.5rem';
  $('cake-actions').appendChild(cutBtn);

  cutBtn.addEventListener('click', () => {
    cutBtn.disabled = true;
    cutBtn.style.opacity = '0.5';
    AudioEngine.playClick();
    // Knife cutting animation
    knife.style.transition = 'all 1.2s cubic-bezier(0.4,0,0.2,1)';
    knife.style.transform = 'rotate(-15deg) translateY(-20px)';
    setTimeout(() => {
      knife.style.transform = 'rotate(-15deg) translateY(40px)';
      setTimeout(() => {
        const slice = $('cake-slice');
        slice.style.transition = 'all 0.8s ease';
        slice.style.opacity = '1';
        slice.style.transform = 'translateX(30px) rotate(15deg)';
        knife.style.opacity = '0';
        // Show cut cake display
        setTimeout(() => {
          $('cut-cake-result').style.display = 'flex';
          $('cut-cake-result').style.animation = 'fadeInUp 0.8s ease';
          setTimeout(() => {
            const cont = document.createElement('button');
            cont.className = 'btn-glow';
            cont.innerHTML = '🎁 Continue to Gift ✨';
            cont.style.marginTop = '1rem';
            cont.addEventListener('click', () => {
              AudioEngine.playClick();
              transitionTo('page-gift');
            });
            $('cake-actions').appendChild(cont);
          }, 800);
        }, 600);
      }, 900);
    }, 1000);
  });
}

// =========================================
// PAGE 5 — GIFT SURPRISE
// =========================================
function initPageGift() {
  spawnHearts('gift-hearts', 15);

  // Canvas sparkles background
  const canvas = $('gift-canvas');
  const ctx2 = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const sparkles = Array.from({length:60}, () => ({
    x: Math.random()*canvas.width, y: Math.random()*canvas.height,
    r: Math.random()*2+0.5, a: Math.random(), da: Math.random()*0.02+0.005,
    color: ['#f5c842','#ff6b9d','#9b6ef3'][Math.floor(Math.random()*3)]
  }));
  function drawSparkles() {
    ctx2.clearRect(0,0,canvas.width,canvas.height);
    sparkles.forEach(s => {
      s.a += s.da; if (s.a>1||s.a<0) s.da=-s.da;
      ctx2.beginPath(); ctx2.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx2.fillStyle = s.color; ctx2.globalAlpha = s.a;
      ctx2.fill();
    }); ctx2.globalAlpha = 1;
    requestAnimationFrame(drawSparkles);
  }
  drawSparkles();

  $('open-gift-btn').addEventListener('click', openGift);
}

function openGift() {
  if (state.giftOpened) return;
  state.giftOpened = true;
  AudioEngine.playGiftOpen();
  $('open-gift-btn').disabled = true;

  // Step 1: Untie bow
  $('gift-bow').classList.add('untying');
  setTimeout(() => {
    $('ribbon-v').classList.add('hidden');
    $('ribbon-h').classList.add('hidden');
  }, 600);

  // Step 2: Lift lid
  setTimeout(() => {
    $('gift-lid').classList.add('opened');
    // Spawn particles
    const particleContainer = $('gift-particles');
    const colors = ['#f5c842','#ff6b9d','#9b6ef3','#7cd3ff','#fff','#fde87a'];
    for (let i=0; i < 30; i++) {
      const p = document.createElement('div');
      p.className = 'gift-spark';
      const angle = rand(0, Math.PI*2);
      const dist = rand(60,200);
      p.style.cssText = `background:${colors[randInt(0,colors.length-1)]};
        width:${rand(5,12)}px;height:${rand(5,12)}px;
        --sx:${Math.cos(angle)*dist}px;--sy:${Math.sin(angle)*dist-100}px;
        animation-duration:${rand(0.8,1.8)}s;animation-delay:${rand(0,0.4)}s;
        box-shadow:0 0 8px ${colors[randInt(0,colors.length-1)]};`;
      particleContainer.appendChild(p);
      setTimeout(() => p.remove(), 2200);
    }
  }, 900);

  // Step 3: Show letter
  setTimeout(() => {
    $('open-gift-btn').style.display = 'none';
    $('gift-box').style.transition = 'all 0.5s ease';
    $('gift-box').style.opacity = '0';
    $('gift-box').style.transform = 'scale(0.8)';
    setTimeout(() => {
      $('gift-box').style.display = 'none';
      const letterWrapper = $('letter-wrapper');
      letterWrapper.style.display = 'block';
      typewriterLetter();
    }, 500);
  }, 2000);
}

const letterText = `Dear jenny,

Happy Birthday to someone who makes the world brighter just by being in it.

Every smile you share brings warmth, every laugh creates unforgettable memories, and every moment with you feels truly special.

May this new year of your life be filled with endless happiness, good health, exciting adventures, success, and countless beautiful moments.

Keep shining, keep dreaming, and keep being the amazing person you are.

Wishing you a birthday filled with love, laughter, joy, and magical memories that last forever.

Happy Birthday, Magie! ❤️`;

function typewriterLetter() {
  const el = $('letter-body');
  let i = 0;
  const chars = letterText.split('');
  function type() {
    if (i < chars.length) {
      const ch = chars[i];
      if (ch === '\n') el.innerHTML += '<br/>';
      else el.innerHTML += ch;
      i++;
      setTimeout(type, ch === '\n' ? 80 : 22);
    } else {
      // Show heart
      setTimeout(() => {
        const heart = $('letter-heart');
        heart.style.opacity = '1';
        // Show next button
        setTimeout(() => {
          $('next-gift-btn').style.display = 'inline-block';
          $('next-gift-btn').style.animation = 'fadeInUp 0.8s ease';
        }, 600);
      }, 400);
    }
  }
  type();
}

$('next-gift-btn').addEventListener('click', () => {
  AudioEngine.playClick();
  transitionTo('page-balloon');
});

// =========================================
// PAGE 6.5 — BALLOON POP GAME
// =========================================
function initPageBalloon() {
  const gameArea = $('balloon-game-area');
  const counter = $('balloon-popped-count');
  const reward = $('chocolate-reward');
  let poppedCount = 0;
  const totalNeeded = 3;

  // Background canvas sparkles
  const canvas = $('balloon-canvas');
  const ctx2 = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const sparks = Array.from({length: 50}, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    r: Math.random() * 2 + 0.5, a: Math.random(),
    da: Math.random() * 0.02 + 0.005,
    color: ['#ff6b9d','#f5c842','#9b6ef3','#7cd3ff','#ff9f43'][Math.floor(Math.random()*5)]
  }));
  function drawBg() {
    ctx2.clearRect(0,0,canvas.width,canvas.height);
    sparks.forEach(s => {
      s.a += s.da; if (s.a > 1 || s.a < 0) s.da = -s.da;
      ctx2.beginPath(); ctx2.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx2.fillStyle = s.color; ctx2.globalAlpha = s.a; ctx2.fill();
    });
    ctx2.globalAlpha = 1;
    requestAnimationFrame(drawBg);
  }
  drawBg();

  const balloonColors = [
    '#ff6b9d','#f5c842','#9b6ef3','#7cd3ff','#ff9f43','#2ed573',
    '#fd79a8','#ffeaa7','#74b9ff','#a29bfe','#ff4757','#eccc68'
  ];
  const balloonEmojis = ['🎈','🎀','💖','⭐','🎊','🌟','💕','✨'];

  // Spawn several clickable balloons
  function spawnGameBalloons() {
    gameArea.innerHTML = '';
    // Spawn 7 balloons, user needs to pop 3
    for (let i = 0; i < 7; i++) {
      createBalloon(i);
    }
  }

  function createBalloon(idx) {
    const color = balloonColors[idx % balloonColors.length];
    const size = randInt(70, 110);
    const balloon = document.createElement('div');
    balloon.className = 'game-balloon';
    balloon.dataset.idx = idx;
    balloon.style.cssText = `
      left: ${rand(5, 80)}%;
      animation-duration: ${rand(3, 6)}s;
      animation-delay: ${rand(0, 2)}s;
      width: ${size}px;
      height: ${Math.floor(size * 1.25)}px;
    `;
    balloon.innerHTML = `
      <div class="game-balloon-body" style="background: radial-gradient(ellipse at 35% 30%, rgba(255,255,255,0.45) 0%, ${color} 100%); width:${size}px; height:${Math.floor(size*1.25)}px;">
        <span class="balloon-face">${balloonEmojis[idx % balloonEmojis.length]}</span>
      </div>
      <div class="game-balloon-string"></div>
    `;

    balloon.addEventListener('click', () => {
      if (balloon.classList.contains('popped')) return;
      popBalloon(balloon, color);
    });
    balloon.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (balloon.classList.contains('popped')) return;
      popBalloon(balloon, color);
    }, {passive: false});

    gameArea.appendChild(balloon);
  }

  function popBalloon(balloon, color) {
    balloon.classList.add('popped');
    AudioEngine.playFirework();

    // Pop burst animation
    const burst = document.createElement('div');
    burst.className = 'pop-burst';
    burst.style.cssText = `left:${balloon.style.left}; top: ${balloon.getBoundingClientRect().top}px;`;
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('div');
      p.className = 'pop-particle';
      const angle = (i / 10) * Math.PI * 2;
      const dist = rand(30, 90);
      p.style.cssText = `background: ${color};
        --px: ${Math.cos(angle)*dist}px; --py: ${Math.sin(angle)*dist}px;`;
      burst.appendChild(p);
    }
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 800);

    // Show pop emoji
    balloon.innerHTML = '<div class="pop-emoji">💥</div>';
    balloon.style.animation = 'none';

    poppedCount++;
    counter.textContent = poppedCount;

    // Add shake to counter
    counter.parentElement.classList.add('counter-bump');
    setTimeout(() => counter.parentElement.classList.remove('counter-bump'), 400);

    if (poppedCount >= totalNeeded) {
      setTimeout(() => showChocolateReward(), 700);
    }
  }

  function showChocolateReward() {
    gameArea.style.opacity = '0';
    gameArea.style.transition = 'opacity 0.5s ease';
    setTimeout(() => {
      gameArea.style.display = 'none';
      reward.style.display = 'flex';
      reward.style.flexDirection = 'column';
      reward.style.alignItems = 'center';
      // Drop chocolates
      const wrapper = $('choco-fall-wrapper');
      const chocoTypes = ['🍫','🍬','🍭','🍩','🍪','🧁','🍰'];
      for (let i = 0; i < 12; i++) {
        const ch = document.createElement('div');
        ch.className = 'choco-drop';
        ch.textContent = chocoTypes[i % chocoTypes.length];
        ch.style.cssText = `
          left: ${rand(5, 90)}%;
          animation-delay: ${rand(0, 1)}s;
          font-size: ${rand(1.5, 3)}rem;
        `;
        wrapper.appendChild(ch);
      }
      AudioEngine.playSuccess();
    }, 500);
  }

  spawnGameBalloons();

  $('balloon-continue-btn').addEventListener('click', () => {
    AudioEngine.playClick();
    transitionTo('page-final');
  });
}

// =========================================
// PAGE 6 — FINAL MEMORIES
// =========================================
const sceneIds = ['scene-beach','scene-blossom','scene-lavender','scene-mountain','scene-aurora','scene-lake','scene-lantern','scene-bridge'];
const petalEmojis = {
  'scene-beach': ['🌊','⭐','🌙','✨'],
  'scene-blossom': ['🌸','🌺','🌷','🌸'],
  'scene-lavender': ['💜','🔮','✨','💜'],
  'scene-mountain': ['🦅','☁️','✨','🌄'],
  'scene-aurora': ['✨','💚','⭐','🌌'],
  'scene-lake': ['⭐','🌟','💫','✨'],
  'scene-lantern': ['🏮','✨','🔆','💛'],
  'scene-bridge': ['🌸','✨','🦋','💕'],
};

function spawnScenePetals(sceneId) {
  const emojis = petalEmojis[sceneId] || ['✨'];
  const container = document.querySelector(`#${sceneId} .scene-petals`);
  if (!container) return;
  container.innerHTML = '';
  for (let i=0; i<15; i++) {
    const p = document.createElement('div');
    p.className = 'petal';
    p.textContent = emojis[i%emojis.length];
    p.style.cssText = `left:${rand(0,100)}%;
      animation-duration:${rand(5,12)}s;
      animation-delay:${rand(0,6)}s;
      --dx:${rand(-80,80)}px;
      font-size:${rand(0.8,1.8)}rem;`;
    container.appendChild(p);
  }
}

function initPageFinal() {
  state.currentScene = 0;
  sceneIds.forEach(id => {
    const el = $(id); if (el) el.classList.remove('active');
    spawnScenePetals(id);
  });

  // Activate first scene
  $(sceneIds[0]).classList.add('active');

  // Cycle through scenes
  let sceneIdx = 0;
  function nextScene() {
    const prev = sceneIds[sceneIdx];
    sceneIdx = (sceneIdx+1) % sceneIds.length;
    const curr = sceneIds[sceneIdx];
    $(prev).classList.remove('active');
    $(curr).classList.add('active');
    if (sceneIdx === sceneIds.length-1) {
      // Last scene — show final overlay after
      setTimeout(() => {
        clearInterval(state.sceneTimer);
        showFinalOverlay();
      }, 4000);
    }
  }
  state.sceneTimer = setInterval(nextScene, 4000);
}

function showFinalOverlay() {
  const overlay = $('final-overlay');
  overlay.style.display = 'flex';
  overlay.style.opacity = '0';
  overlay.style.transition = 'opacity 2s ease';
  requestAnimationFrame(() => {
    overlay.style.opacity = '1';
  });

  // Final canvas fireworks/confetti
  const canvas = $('final-canvas');
  const ctx2 = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // Floating hearts in final
  spawnFinalHearts();

  // Launch celebration fireworks
  setTimeout(() => {
    for (let i=0; i<8; i++) {
      setTimeout(() => launchFinalFirework(ctx2, canvas.width, canvas.height), i*400);
    }
  }, 800);

  // Ongoing sparkle canvas
  const fParticles = Array.from({length:100}, () => ({
    x: Math.random()*canvas.width, y: Math.random()*canvas.height,
    vx:(Math.random()-0.5)*0.6, vy:(Math.random()-0.5)*0.6,
    r: Math.random()*2+0.5, a: Math.random(),
    da:(Math.random()-0.5)*0.015,
    color:['#f5c842','#ff6b9d','#9b6ef3','#fde87a','#ffb3d1'][Math.floor(Math.random()*5)]
  }));
  function drawFinal() {
    ctx2.clearRect(0,0,canvas.width,canvas.height);
    fParticles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x<0)p.x=canvas.width; if(p.x>canvas.width)p.x=0;
      if (p.y<0)p.y=canvas.height; if(p.y>canvas.height)p.y=0;
      p.a += p.da; if(p.a>1||p.a<0)p.da=-p.da;
      ctx2.beginPath(); ctx2.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx2.fillStyle=p.color; ctx2.globalAlpha=Math.max(0,p.a); ctx2.fill();
      ctx2.globalAlpha=1;
    });
    requestAnimationFrame(drawFinal);
  }
  drawFinal();
}

function launchFinalFirework(ctx2, W, H) {
  const x = rand(W*0.1, W*0.9);
  const y = rand(H*0.1, H*0.7);
  const colors = ['#f5c842','#ff6b9d','#9b6ef3','#7cd3ff','#fde87a','#fff'];
  for (let i=0; i<36; i++) {
    const angle = (i/36)*Math.PI*2;
    const speed = rand(2,6);
    const col = colors[randInt(0,colors.length-1)];
    const p = {x, y, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed, a:1, r:rand(2,5), color:col};
    const start = performance.now();
    function drawP() {
      const t = (performance.now()-start);
      p.vx *= 0.96; p.vy *= 0.96; p.vy += 0.05;
      p.x += p.vx; p.y += p.vy;
      p.a -= 0.018;
      if (p.a <= 0) return;
      ctx2.beginPath(); ctx2.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx2.fillStyle = p.color; ctx2.globalAlpha = p.a;
      ctx2.shadowColor = p.color; ctx2.shadowBlur = 6;
      ctx2.fill(); ctx2.globalAlpha = 1; ctx2.shadowBlur = 0;
      requestAnimationFrame(drawP);
    }
    requestAnimationFrame(drawP);
  }
}

function spawnFinalHearts() {
  const container = $('final-hearts');
  if (!container) return;
  const emojis = ['❤️','💕','💖','💗','💓','💝','✨','🌹','💫'];
  for (let i=0; i<30; i++) {
    const h = document.createElement('div');
    h.className = 'final-fheart';
    h.textContent = emojis[i%emojis.length];
    h.style.cssText = `left:${rand(0,100)}%;
      animation-duration:${rand(6,14)}s;
      animation-delay:${rand(0,10)}s;
      font-size:${rand(1,3)}rem;`;
    container.appendChild(h);
  }
}

// ─── AUDIO CONTROL BUTTON ───────────────────────
$('audio-control').addEventListener('click', () => {
  const muted = AudioEngine.toggleMute();
  $('audio-icon-on').style.display = muted ? 'none' : 'block';
  $('audio-icon-off').style.display = muted ? 'block' : 'none';
});

// ─── WINDOW RESIZE ──────────────────────────────
window.addEventListener('resize', () => {
  document.querySelectorAll('canvas').forEach(c => {
    if (c.parentElement && c.parentElement.classList.contains('page') || c.closest('.page')) {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    }
  });
});

// ─── INIT ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initLogin();
});

// Also handle input clicks for audio
['username','password'].forEach(id => {
  const el = $(id);
  if (el) el.addEventListener('click', () => {
    // Resume audio ctx on interaction
    try { AudioEngine.playBGMusic(); } catch(e){}
  });
});
