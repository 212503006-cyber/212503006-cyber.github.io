(() => {
    window.createFishGame = function(dialog, onWin, onBack) {
        const game = document.createElement('section');
        game.className = 'fish-game';
        game.hidden = true;
        game.innerHTML = `
            <div class="fish-scene" aria-hidden="true"></div>
            <button type="button" class="fish-back">← 返回长卷</button>
            <p class="fish-prompt" aria-live="polite"></p>
            <div class="fish-bend">
                <svg class="fish-guide" viewBox="0 0 600 350" aria-label="沿虚线弯折钢针">
                    <defs><linearGradient id="fish-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e4dac4"/><stop offset=".45" stop-color="#a49a87"/><stop offset="1" stop-color="#615b50"/></linearGradient></defs>
                    <path class="fish-guide-path" d="M505 50 L505 175 C505 335 110 335 110 175"/>
                    <path class="fish-bent-needle" d="" fill="none" stroke="url(#fish-metal)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
                    <ellipse class="fish-needle-eye" cx="505" cy="50" rx="5" ry="9" fill="none" stroke="#c4b59a" stroke-width="3"/>
                    <circle class="fish-guide-cursor" cx="505" cy="50" r="12"/>
                </svg>
                <img class="fish-needle-photo" src="./images/fish-needle.webp" alt="平直缝衣针示意">
                <input class="fish-key-range" type="range" min="0" max="100" value="0" aria-label="用键盘弯折钢针">
            </div>
            <div class="fish-pond" hidden>
                <button class="fish-target" type="button" aria-label="小鱼"><img src="./images/fish-silver.webp" alt=""></button>
                <button class="fish-decoy fish-weed" type="button" aria-label="水草">♧</button>
                <button class="fish-decoy fish-stone" type="button" aria-label="石块">●</button>
                <button class="fish-hook-tool" type="button" aria-label="拖动鱼钩，或选择后点击小鱼"><img src="./images/fish-hook.webp" alt="鱼钩"></button>
            </div>
            <div class="fish-share" hidden>
                <button class="fish-recipient" type="button" aria-label="伤病战友，送汤目标">
                    <img src="./images/fish-comrade.webp" alt="" draggable="false">
                    <span>伤病战友</span>
                </button>
                <button class="fish-bowl" type="button" aria-label="拖动鱼汤，或选择后点击战友">
                    <img src="./images/fish-soup.webp" alt="" draggable="false">
                    <span>鱼汤</span>
                </button>
                <div class="fish-elder" hidden><img src="./images/fish-elder.webp" alt="老班长" draggable="false"></div>
            </div>
            <div class="fish-finish" hidden role="status">
                <img src="./images/fish-hook.webp" alt="金色鱼钩示意">
                <p>一枚小小鱼钩，承载滚烫初心。</p>
                <div class="fish-stamp">金色鱼钩 · 已打卡</div>
            </div>
            <p class="fish-feedback" role="status"></p>`;
        dialog.appendChild(game);
        const find = s => game.querySelector(s);
        const bend = find('.fish-bend'), pond = find('.fish-pond'), share = find('.fish-share');
        const finish = find('.fish-finish'), prompt = find('.fish-prompt'), feedback = find('.fish-feedback');
        const guide = find('.fish-guide'), path = find('.fish-guide-path'), needle = find('.fish-bent-needle');
        const eye = find('.fish-needle-eye'), cursor = find('.fish-guide-cursor'), range = find('.fish-key-range');
        const hook = find('.fish-hook-tool'), fish = find('.fish-target'), bowl = find('.fish-bowl'), recipient = find('.fish-recipient');
        const score = new Audio('./media/lantern-score.mp3');
        score.loop = true; score.volume = .3;
        let state = 'bend', progress = 0, dragging = null, selected = false, timer = 0, audio;
        function sound(kind) {
            try {
                audio ||= new (window.AudioContext || window.webkitAudioContext)();
                if (audio.state === 'suspended') audio.resume();
                const t = audio.currentTime;
                if (kind === 'metal') {
                    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * .22), audio.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/data.length);
                    const noise=audio.createBufferSource(), filter=audio.createBiquadFilter(), level=audio.createGain();
                    noise.buffer=buffer; filter.type='bandpass'; filter.frequency.value=2400; filter.Q.value=1.8;
                    level.gain.value=.065; noise.connect(filter); filter.connect(level); level.connect((window.journeyMusic?.audioDestination(audio) || audio.destination));
                    noise.start(); return;
                }
                const osc = audio.createOscillator(), gain = audio.createGain();
                const freq = { metal: 1300, water: 600, miss: 170, catch: 850, serve: 740 }[kind];
                osc.type = kind === 'metal' ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(freq, t);
                osc.frequency.exponentialRampToValueAtTime(freq * (kind === 'water' ? .48 : .8), t + .16);
                gain.gain.setValueAtTime(.045, t);
                gain.gain.exponentialRampToValueAtTime(.001, t + .2);
                osc.connect(gain); gain.connect((window.journeyMusic?.audioDestination(audio) || audio.destination)); osc.start(t); osc.stop(t + .21);
            } catch {}
        }
        function later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); }
        function setState(s) { state = s; game.dataset.state = s; selected = false; dragging = null; }
        function drawBend(value) {
            progress = Math.max(0, Math.min(1, value));
            range.value = Math.round(progress * 100);
            const length = path.getTotalLength(), points = [];
            for (let i = 0; i <= 70; i++) {
                const u = i / 70, p = path.getPointAtLength(length * u);
                const x = (505 + (90-505)*u) * (1-progress) + p.x * progress;
                const y = (50 + (235-50)*u) * (1-progress) + p.y * progress;
                points.push((i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1));
            }
            needle.setAttribute('d', points.join(' '));
            const p = path.getPointAtLength(length * progress);
            cursor.setAttribute('cx', p.x); cursor.setAttribute('cy', p.y);
            find('.fish-needle-photo').style.opacity = progress === 0 ? '1' : '0';
            needle.style.opacity = eye.style.opacity = progress === 0 ? '0' : '1';
        }
        function startPond() {
            setState('pond'); bend.hidden = true; pond.hidden = false;
            prompt.textContent = '抛下鱼钩，寻找食物';
            feedback.textContent = '拖动鱼钩到小鱼的位置，松手下钩';
            sound('water');
        }
        function bent() {
            drawBend(1); setState('bent');
            game.classList.add('is-bent'); feedback.textContent = '鱼钩做好了，下水试试吧';
            later(startPond, 1300);
        }
        function guidePoint(e) {
            const m = guide.getScreenCTM();
            return new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        }
        guide.addEventListener('pointerdown', e => {
            if (state !== 'bend') return;
            const p = guidePoint(e);
            if (Math.hypot(p.x-505,p.y-50) > 52) return;
            e.preventDefault(); guide.setPointerCapture(e.pointerId); dragging = e.pointerId; sound('metal');
        });
        guide.addEventListener('pointermove', e => {
            if (state !== 'bend' || dragging !== e.pointerId) return;
            const p = guidePoint(e), length = path.getTotalLength();
            let distance = Infinity, nearest = 0;
            for (let i=0;i<=100;i++) {
                const q = path.getPointAtLength(length*i/100), d = Math.hypot(p.x-q.x,p.y-q.y);
                if (d < distance) { distance=d; nearest=i/100; }
            }
            if (distance > 48 || nearest > progress + .22) {
                drawBend(0); dragging = null; feedback.textContent = '顺着弧度，慢慢弯折'; return;
            }
            if (nearest > progress) drawBend(nearest);
            if (progress >= .96) bent();
        });
        function releaseGuide(e) {
            if (dragging !== e.pointerId) return;
            dragging = null;
            if (state === 'bend') { drawBend(0); feedback.textContent = '顺着弧度，慢慢弯折'; }
        }
        guide.addEventListener('pointerup', releaseGuide);
        guide.addEventListener('pointercancel', releaseGuide);
        range.addEventListener('input', () => {
            if (state !== 'bend') return;
            drawBend(Number(range.value)/100);
            if (progress >= 1) bent();
        });
        function beginShare() {
            setState('share'); pond.hidden = true; share.hidden = false;
            prompt.textContent = '把鱼汤送给伤病战友';
            feedback.textContent = '拖动鱼汤，送到战友身边';
        }
        function caught() {
            if (state !== 'pond') return;
            setState('caught'); sound('catch'); pond.classList.add('is-caught');
            feedback.textContent = '钓到鱼了，熬一碗鱼汤';
            later(beginShare, 1600);
        }
        function empty() {
            if (state !== 'pond') return;
            sound('miss'); feedback.textContent = '这里没有鱼，再找找';
        }
        function served() {
            if (state !== 'share') return;
            setState('served'); sound('serve'); share.classList.add('is-served');
            find('.fish-elder').hidden = false;
            prompt.textContent = '鱼汤留给战友，饥饿留给自己';
            feedback.textContent = '';
            later(() => {
                setState('won'); share.hidden = true; finish.hidden = false;
                prompt.textContent = ''; game.classList.add('is-won');
                score.currentTime = 0; score.play().catch(() => {});
                try { localStorage.setItem('museum-fish-stamp','1'); } catch {}
                later(onWin, 4200);
            }, 2200);
        }
        function dragTool(tool, target, activeState, success, miss) {
            let id = null, moved = false, origin = null;
            tool.addEventListener('pointerdown', e => {
                if (state !== activeState) return;
                e.preventDefault(); id=e.pointerId; moved=false; origin={x:e.clientX,y:e.clientY};
                tool.setPointerCapture(id);
            });
            document.addEventListener('pointermove', e => {
                if (id !== e.pointerId || !origin) return;
                const dx=e.clientX-origin.x, dy=e.clientY-origin.y;
                if (Math.hypot(dx,dy)>5) moved=true;
                if (moved) { tool.classList.add('is-dragging'); tool.style.translate=dx+'px '+dy+'px'; }
            });
            function end(e, cancelled) {
                if (id !== e.pointerId) return;
                const wasMoved=moved; id=null; origin=null;
                tool.classList.remove('is-dragging'); tool.style.translate='';
                if (cancelled || state !== activeState) return;
                if (!wasMoved) { selected=true; feedback.textContent='现在点击目标'; return; }
                const r=target.getBoundingClientRect();
                if (e.clientX>=r.left-20 && e.clientX<=r.right+20 && e.clientY>=r.top-20 && e.clientY<=r.bottom+20) success();
                else miss();
            }
            document.addEventListener('pointerup', e => end(e,false));
            document.addEventListener('pointercancel', e => end(e,true));
            tool.addEventListener('click', e => {
                if (e.detail === 0 && state === activeState) { selected=true; feedback.textContent='现在点击目标'; }
            });
            target.addEventListener('click', () => { if (state === activeState && selected) success(); });
        }
        dragTool(hook, fish, 'pond', caught, empty);
        dragTool(bowl, recipient, 'share', served, () => { feedback.textContent='把鱼汤送到战友身边'; });
        pond.querySelectorAll('.fish-decoy').forEach(el => el.addEventListener('click', () => { if (selected) { empty(); selected=false; } }));
        find('.fish-back').addEventListener('click', onBack);
        function stop() {
            clearTimeout(timer); score.pause(); score.currentTime=0;
            game.hidden=true; dragging=null; game.classList.remove('is-bent','is-won');
            pond.classList.remove('is-caught'); share.classList.remove('is-served');
            find('.fish-elder').hidden=true;
            bend.hidden=pond.hidden=share.hidden=finish.hidden=true;
            hook.style.translate=bowl.style.translate='';
        }
        return {
            start() {
                stop(); game.hidden=false; bend.hidden=false; setState('bend'); drawBend(0);
                prompt.textContent='弯折钢针，做成鱼钩';
                feedback.textContent='按住针尾，沿虚线拖动';
                range.value=0;
            },
            stop
        };
    };
})();
