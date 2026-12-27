(() => {
    window.createBugleGame = function(dialog, onWin, onBack) {
        const game = document.createElement('section');
        game.className = 'bugle-game';
        game.hidden = true;
        game.tabIndex = -1;
        const silhouettes = Array.from({length: 6}, (_, i) =>
            '<img src="./images/bugle-soldier.webp" class="bugle-person" style="--i:'+i+'" alt="" draggable="false">'
        ).join('');
        game.innerHTML = `
            <div class="bugle-scenery" aria-hidden="true"></div>
            <div class="bugle-figures" aria-hidden="true">${silhouettes}</div>
            <div class="bugle-flag" aria-hidden="true">⚑</div>
            <button type="button" class="bugle-back">← 返回长卷</button>
            <header class="bugle-heading"><p class="bugle-prompt" aria-live="polite"></p></header>
            <button class="bugle-horn" type="button" aria-label="长按号嘴蓄气">
                <img alt="红军冲锋号" draggable="false"><i class="bugle-mouth" aria-hidden="true"></i>
            </button>
            <div class="bugle-controls">
                <div class="bugle-charge" role="progressbar" aria-label="蓄气进度" aria-valuemin="0" aria-valuemax="100"><i></i></div>
                <div class="bugle-rhythm" hidden>
                    <div class="bugle-track"><i class="bugle-zone"></i><i class="bugle-beat"></i></div>
                    <p class="bugle-count"></p>
                </div>
                <p class="bugle-feedback" role="status"></p>
            </div>
            <div class="bugle-finish" hidden role="status"><h2>号声即是命令，声声传递信仰。</h2><div class="bugle-stamp">红军冲锋号<br>已打卡</div></div>`;
        dialog.appendChild(game);
        const horn = game.querySelector('.bugle-horn');
        const prompt = game.querySelector('.bugle-prompt');
        const feedback = game.querySelector('.bugle-feedback');
        const charge = game.querySelector('.bugle-charge');
        const rhythm = game.querySelector('.bugle-rhythm');
        const beat = game.querySelector('.bugle-beat');
        const finish = game.querySelector('.bugle-finish');
        const count = game.querySelector('.bugle-count');
        const back = game.querySelector('.bugle-back');
        const labels = ['冲锋', '集合', '转移'];
        const prompts = ['冲锋令起，奋勇向前', '号声集结，队伍归列', '有序转移，保存力量'];
        const calls = ['charge', 'assemble', 'move'].map(x => new Audio('./media/bugle-' + x + '-call.wav'));
        const wind = new Audio('./media/lantern-wind.mp3');
        wind.loop = true; wind.volume = .2;
        calls.forEach(a => a.volume = .65);
        calls.forEach(a => {
            a.addEventListener('play', () => game.classList.add('is-sounding'));
            for (const event of ['pause', 'ended', 'error']) {
                a.addEventListener(event, () => {
                    if (calls.every(sound => sound.paused || sound.ended)) game.classList.remove('is-sounding');
                });
            }
        });
        let state = 'charge', amount = 0, holding = false, stage = 0, hits = 0;
        let timer = 0, last = 0, rhythmStart = 0, phase = 0, pointer = null, transition = 0, audioCtx;
        function play(a) { a.currentTime = 0; a.play().catch(() => {}); }
        function quiet() { [wind, ...calls].forEach(a => { a.pause(); a.currentTime = 0; }); game.classList.remove('is-sounding'); }
        function tone(good) {
            try {
                audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
                if (audioCtx.state === 'suspended') audioCtx.resume();
                const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
                o.frequency.value = good ? 880 : 135;
                g.gain.setValueAtTime(.07, t);
                g.gain.exponentialRampToValueAtTime(.001, t + .14);
                o.connect(g); g.connect((window.journeyMusic?.audioDestination(audioCtx) || audioCtx.destination)); o.start(t); o.stop(t + .15);
            } catch {}
        }
        function setState(s) { state = s; game.dataset.state = s; }
        function updateCharge() {
            charge.firstElementChild.style.width = amount * 100 + '%';
            charge.setAttribute('aria-valuenow', String(Math.round(amount * 100)));
            game.style.setProperty('--charge', amount);
        }
        function startRhythm() {
            setState('rhythm'); game.dataset.round = String(stage); charge.hidden = true; rhythm.hidden = false;
            horn.setAttribute('aria-label', '节拍进入判定圈时点击号嘴');
            prompt.textContent = prompts[stage]; feedback.textContent = '光点进入金色区域时点击号嘴';
            rhythmStart = performance.now(); hits = 0; phase = 0;
            count.textContent = labels[stage] + ' · 0 / 3';
        }
        function release() {
            if (!holding && state !== 'ready') return;
            holding = false; pointer = null; wind.pause();
            game.classList.remove('is-holding');
            if (state === 'ready') startRhythm();
            else if (state === 'charge') feedback.textContent = '气力不足，再试一试';
        }
        function hold() {
            if (state !== 'charge' || holding) return;
            holding = true; game.classList.add('is-holding'); play(wind);
            feedback.textContent = '正在蓄气…';
        }
        function hit() {
            if (state !== 'rhythm') return;
            // The dot travels from 100% to -12%, with the target at 24%.
            const x = 100 - phase * 112;
            if (Math.abs(x - 24) <= 13) {
                hits++; tone(true); feedback.textContent = '节拍命中';
                count.textContent = labels[stage] + ' · ' + hits + ' / 3';
                rhythmStart = performance.now(); phase = 0;
                if (hits === 3) {
                    setState('feedback'); prompt.textContent = '【' + labels[stage] + '】';
                    feedback.textContent = prompts[stage]; play(calls[stage]);
                    transition = setTimeout(() => {
                        stage++;
                        if (stage < 3) startRhythm();
                        else {
                            setState('won'); rhythm.hidden = true; finish.hidden = false;
                            prompt.textContent = '通关完成'; feedback.textContent = '';
                            play(calls[0]);
                            try { localStorage.setItem('museum-bugle-stamp', '1'); } catch {}
                            transition = setTimeout(onWin, 3600);
                        }
                    }, 2300);
                }
            } else {
                tone(false); feedback.textContent = '把握节奏，再试一次';
                game.classList.remove('miss'); void horn.offsetWidth; game.classList.add('miss');
            }
        }
        function update(now) {
            if (game.hidden) return;
            const dt = last ? Math.min(.1, (now-last)/1000) : 0; last = now;
            if (state === 'charge') {
                amount = Math.max(0, Math.min(1, amount + (holding ? dt/2 : -dt/2.5)));
                updateCharge();
                if (amount >= 1) {
                    setState('ready'); prompt.textContent = '松开手指，吹响军号';
                    feedback.textContent = '气力已蓄满'; wind.pause();
                }
            } else if (state === 'rhythm') {
                phase = ((now-rhythmStart) % 2800) / 2800;
                beat.style.left = (100 - phase*112) + '%';
            }
            timer = setTimeout(() => update(performance.now()), 16);
        }
        let pointerHit = false;
        function atMouth(e) {
            const r = horn.getBoundingClientRect();
            return Math.hypot(e.clientX - (r.left + r.width * .96), e.clientY - (r.top + r.height * .71)) <= Math.max(32, r.width * .10);
        }
        horn.addEventListener('pointerdown', e => {
            pointerHit = state === 'rhythm' && atMouth(e);
            if (state === 'charge' && atMouth(e)) {
                e.preventDefault(); pointer = e.pointerId; horn.setPointerCapture(e.pointerId); hold();
            }
        });
        horn.addEventListener('pointerup', e => { if (e.pointerId === pointer) release(); });
        for (const t of ['pointercancel','lostpointercapture']) horn.addEventListener(t, e => { if (e.pointerId === pointer) release(); });
        horn.addEventListener('click', e => { if (state === 'rhythm' && (e.detail === 0 || pointerHit)) hit(); pointerHit = false; });
        horn.addEventListener('keydown', e => {
            if ((e.code === 'Space' || e.key === 'Enter') && state === 'charge') {
                e.preventDefault(); if (!e.repeat) hold();
            } else if ((e.code === 'Space' || e.key === 'Enter') && state === 'rhythm') {
                e.preventDefault(); if (!e.repeat) hit();
            }
        });
        horn.addEventListener('keyup', e => { if ((e.code === 'Space' || e.key === 'Enter') && holding) { e.preventDefault(); release(); } });
        back.addEventListener('click', onBack);
        return {
            start(src) {
                clearTimeout(timer); clearTimeout(transition); quiet();
                horn.querySelector('img').src = src;
                game.hidden = false; finish.hidden = rhythm.hidden = true; charge.hidden = false;
                stage = hits = amount = last = 0; holding = false; pointer = null;
                setState('charge'); game.classList.remove('is-holding','miss');
                prompt.textContent = '长按号嘴，蓄足气力'; feedback.textContent = '';
                horn.setAttribute('aria-label','长按号嘴蓄气'); updateCharge();
                timer = setTimeout(() => update(performance.now()), 16);
                horn.focus({preventScroll:true});
            },
            stop() {
                clearTimeout(timer); clearTimeout(transition); quiet();
                holding = false; pointer = null; game.hidden = true;
            }
        };
    };
})();
