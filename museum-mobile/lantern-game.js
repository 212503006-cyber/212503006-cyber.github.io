(() => {
    window.createLanternGame = function (dialog, onWin, onBack) {
        const game = document.createElement('section');
        game.className = 'lantern-game';
        game.tabIndex = -1;
        game.hidden = true;
        game.innerHTML = `
            <div class="lantern-landscape" aria-hidden="true"></div>
            <div class="lantern-warmth" aria-hidden="true"></div>
            <button class="lantern-back" type="button">← 返回长卷</button>
            <div class="lantern-heading"><p class="lantern-instruction"></p></div>
            <button class="lantern-lamp" type="button" aria-label="点击灯芯点亮马灯">
                <img src="./images/lantern-game-lamp.webp" alt="">
                <img class="lantern-lit-photo" src="./images/lantern-game-lit.webp" alt="">
                <span class="lantern-flame" aria-hidden="true"></span>
            </button>
            <canvas class="lantern-wind" aria-hidden="true"></canvas>
            <div class="lantern-status">
                <div class="lantern-progress" role="progressbar" aria-label="护住火苗往前走" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
                <p class="lantern-meter">护住火苗往前走 0%</p>
            </div>
            <div class="lantern-message" hidden role="status"><p></p><button type="button"></button></div>
            <p class="lantern-ending" hidden role="status">一盏马灯，照亮征途，在黑夜里守住前行的希望。</p>
        `;
        dialog.appendChild(game);
        const lamp = game.querySelector('.lantern-lamp');
        const flame = game.querySelector('.lantern-flame');
        const canvas = game.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        const palm = new Image();
        palm.src = './images/lantern-guard-hand.webp';
        const instruction = game.querySelector('.lantern-instruction');
        const progressBar = game.querySelector('.lantern-progress');
        const meter = game.querySelector('.lantern-meter');
        const message = game.querySelector('.lantern-message');
        const ending = game.querySelector('.lantern-ending');
        const windAudio = new Audio('./media/lantern-wind.mp3');
        const scoreAudio = new Audio('./media/lantern-score.mp3');
        windAudio.loop = scoreAudio.loop = true;
        windAudio.volume = .28;
        scoreAudio.volume = .38;
        let state = 'off', frame = 0, last = 0, elapsed = 0, progress = 0;
        let strength = 1, pause = 0, nextWave = 0, wave = 0, gusts = [], shields = new Map();
        let sway = 0, wind = 0;
        let width = 1, height = 1, dpr = 1, finishTimer = 0;
        function play(audio) { if (audio === scoreAudio) window.journeyMusic?.playMusic(audio); else audio.play().catch(() => {}); }
        function silence() {
            for (const audio of [windAudio, scoreAudio]) {
                if (audio === scoreAudio) window.journeyMusic?.stopMusic(audio);
                audio.pause();
                audio.currentTime = 0;
            }
        }
        function resize() {
            width = game.clientWidth || window.innerWidth;
            height = game.clientHeight || window.innerHeight;
            dpr = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function target() {
            const r = flame.getBoundingClientRect(), g = game.getBoundingClientRect();
            return { x: r.left + r.width / 2 - g.left, y: r.top + r.height / 2 - g.top };
        }
        function setProgress() {
            const value = Math.min(100, Math.floor(progress * 100));
            progressBar.setAttribute('aria-valuenow', String(value));
            progressBar.firstElementChild.style.width = value + '%';
            meter.textContent = '护住火苗往前走 ' + value + '%';
        }
        function reset() {
            clearTimeout(frame);
            clearTimeout(finishTimer);
            silence();
            state = 'off';
            elapsed = progress = pause = wave = 0;
            strength = 1;
            sway = wind = 0;
            game.style.setProperty('--sway', '0deg');
            game.style.setProperty('--wind', '0');
            game.style.setProperty('--flame-lean', '0deg');
            nextWave = 2;
            gusts = [];
            shields.clear();
            last = 0;
            game.dataset.state = state;
            message.hidden = ending.hidden = true;
            lamp.disabled = false;
            instruction.textContent = '点亮马灯，照亮漫漫长征夜';
            game.style.setProperty('--strength', '0');
            game.style.setProperty('--travel', '0');
            game.style.setProperty('--walk-x', '0px');
            game.style.setProperty('--walk-y', '0px');
            setProgress();
            resize();
            ctx.clearRect(0, 0, width, height);
        }
        function spawn() {
            const big = wave % 3 === 2;
            const angle = wave * 2.39996;
            const count = big ? 3 : 1;
            for (let i = 0; i < count; i++) {
                const a = angle + i * Math.PI * 2 / count;
                const radius = Math.hypot(width, height) * .56;
                gusts.push({
                    x: width / 2 + Math.cos(a) * radius,
                    y: height / 2 + Math.sin(a) * radius,
                    t: 0, speed: big ? .29 : .23, blocked: false, big
                });
            }
            wave++;
            nextWave = elapsed + (big ? 3.5 : 2.7);
        }
        function position(g, center, t) {
            const x = g.x + (center.x - g.x) * t;
            const y = g.y + (center.y - g.y) * t;
            const dx = center.x - g.x, dy = center.y - g.y;
            const length = Math.hypot(dx, dy) || 1;
            const bend = Math.sin(t * Math.PI) * Math.sin(t * 8 + elapsed * 2) * 13;
            return { x: x - dy / length * bend, y: y + dx / length * bend, dx: dx / length, dy: dy / length };
        }
        function drawGust(g, center) {
            const head = position(g, center, g.t);
            ctx.save();
            ctx.lineCap = 'round';
            for (let k = -2; k <= 2; k++) {
                ctx.beginPath();
                for (let j = 0; j <= 20; j++) {
                    const t = Math.max(0, g.t - .25 + j / 20 * .25);
                    const p = position(g, center, t);
                    const offset = k * (g.big ? 9 : 6) * Math.sin(j / 20 * Math.PI * .8);
                    const x = p.x - p.dy * offset, y = p.y + p.dx * offset;
                    if (!j) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.strokeStyle = 'rgba(199,214,222,' + (g.big ? .48 : .32) + ')';
                ctx.lineWidth = k === 0 ? 3 : 1.5;
                ctx.stroke();
            }
            ctx.restore();
            return head;
        }
        function drawShields() {
            for (const p of shields.values()) {
                ctx.save();
                const radius = Math.max(32, Math.min(65, width * .065));
                if (palm.complete && palm.naturalWidth) {
                    const h = radius * 1.9;
                    const w = h * palm.naturalWidth / palm.naturalHeight;
                    ctx.drawImage(palm, p.x - w / 2, p.y - h * .55, w, h);
                }
                ctx.restore();
            }
        }
        function fail() {
            state = 'failed';
            game.dataset.state = state;
            shields.clear();
            silence();
            message.querySelector('p').textContent = '狂风卷走了光亮，再试一次，守住这束希望';
            message.querySelector('button').textContent = '再试一次';
            message.hidden = false;
            message.querySelector('button').focus();
        }
        function win() {
            state = 'won';
            game.dataset.state = state;
            shields.clear();
            windAudio.pause();
            play(scoreAudio);
            ending.hidden = false;
            finishTimer = setTimeout(onWin, 3600);
        }
        function update(now) {
            if (state !== 'playing' && state !== 'won') return;
            const dt = last ? Math.min(.15, (now - last) / 1000) : 0;
            last = now;
            ctx.clearRect(0, 0, width, height);
            if (state === 'won') return;
            elapsed += dt;
            pause = Math.max(0, pause - dt);
            strength = Math.min(1, strength + dt * .055);
            if (elapsed >= nextWave) spawn();
            const center = target();
            const shieldRadius = Math.max(48, Math.min(92, width * .09));
            const hands = Array.from(shields.values());
            let windX = 0, windForce = 0;
            for (const g of gusts) {
                g.t += dt * g.speed;
                if (g.t >= .25 && g.t < .96) {
                    const p = position(g, center, g.t);
                    for (const hand of hands) {

                        if (Math.hypot(hand.x - p.x, hand.y - p.y) < shieldRadius) {
                            g.blocked = true;
                            break;
                        }
                    }
                }
                if (!g.blocked && g.t > .55) {
                    const force = Math.min(1, (g.t - .55) / .35) * (g.big ? 1 : .65);
                    const direction = position(g, center, Math.min(1, g.t));
                    windX += direction.dx * force;
                    windForce = Math.max(windForce, force);
                }
                if (!g.blocked && g.t >= 1) {
                    strength -= g.big ? .16 : .12;
                    pause = 1.1;
                } else if (!g.blocked) drawGust(g, center);
            }
            gusts = gusts.filter(g => !g.blocked && g.t < 1);
            const smoothing = 1 - Math.exp(-dt * 7);
            sway += (Math.max(-11, Math.min(11, windX * 9)) - sway) * smoothing;
            wind += (windForce - wind) * smoothing;
            game.style.setProperty('--sway', (sway + Math.sin(elapsed * 17) * wind * 1.4) + 'deg');
            game.style.setProperty('--flame-lean', (sway * 2.5 + Math.sin(elapsed * 21) * wind * 5) + 'deg');
            game.style.setProperty('--wind', String(wind));
            drawShields();
            if (strength <= .08) { fail(); return; }
            if (pause <= 0 && strength > .55) progress = Math.min(1, progress + dt / 24);
            else progress = Math.max(0, progress - dt * .008);
            game.style.setProperty('--strength', String(strength));
            game.style.setProperty('--travel', String(progress));
            game.style.setProperty('--walk-x', (Math.sin(elapsed * 2.8) * 2.5) + 'px');
            game.style.setProperty('--walk-y', (Math.sin(elapsed * 5.6) * 2) + 'px');
            setProgress();
            if (progress >= 1) { win(); return; }
            frame = setTimeout(() => update(performance.now()), 16);
        }
        function light() {
            if (state !== 'off') return;
            state = 'playing';
            game.dataset.state = state;
            lamp.disabled = true;
            instruction.textContent = '长按滑动，挡住吹来的风';
            play(windAudio);
            game.focus({ preventScroll: true });
            last = 0;
            frame = setTimeout(() => update(performance.now()), 16);
        }
        function point(event) {
            const r = game.getBoundingClientRect();
            return { x: event.clientX - r.left, y: event.clientY - r.top };
        }
        game.addEventListener('pointerdown', event => {
            if (state !== 'playing' || event.target.closest('button')) return;
            event.preventDefault();
            game.setPointerCapture(event.pointerId);
            shields.set(event.pointerId, point(event));
        });
        game.addEventListener('pointermove', event => {
            if (shields.has(event.pointerId)) shields.set(event.pointerId, point(event));
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            game.addEventListener(type, event => shields.delete(event.pointerId));
        }
        game.addEventListener('keydown', event => {
            if (state !== 'playing') return;
            const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
                a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
            if (event.code === 'Space') {
                event.preventDefault(); event.stopPropagation();
                if (!shields.has('keyboard')) shields.set('keyboard', target());
            } else if (moves[event.key]) {
                event.preventDefault(); event.stopPropagation();
                const key = event.key.startsWith('Arrow') ? 'keyboard' : 'keyboard2';
                const p = shields.get(key) || target(), [dx, dy] = moves[event.key];
                shields.set(key, { x: Math.max(0, Math.min(width, p.x + dx * 28)), y: Math.max(0, Math.min(height, p.y + dy * 28)) });
            }
        });
        game.addEventListener('keyup', event => { if (event.code === 'Space') shields.delete('keyboard'); });
        lamp.addEventListener('click', light);
        game.querySelector('.lantern-back').addEventListener('click', onBack);
        message.querySelector('button').addEventListener('click', () => { reset(); lamp.focus(); });
        window.addEventListener('resize', () => { if (!game.hidden) resize(); });
        return {
            start() { game.hidden = false; reset(); lamp.focus({ preventScroll: true }); },
            stop(keepScore = false) {
                clearTimeout(frame); clearTimeout(finishTimer);
                if (keepScore) windAudio.pause(); else silence();
                shields.clear(); game.hidden = true;
            }
        };
    };
})();

