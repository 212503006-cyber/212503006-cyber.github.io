(() => {
    const page = document.getElementById('panoramaPage');
    if (!page) return;
    const objects = Array.from(page.querySelectorAll('button.scroll-object'));
    const dialogueOrder = { '铁索': 0, '鱼钩': 1, '半条被子': 2, '草鞋': 3, '军号': 4, '马灯': 5, '皮带': 6 };
    const quoteLayer = page.querySelector('.scroll-objects');
    const quotes = [];
    if (quoteLayer && typeof ARTIFACTS !== 'undefined') {
        objects.forEach(object => {
            const line = ARTIFACTS[dialogueOrder[object.querySelector('img').alt]];
            if (!line) return;
            const quote = document.createElement('div');
            quote.className = 'scroll-quote';
            if (object.querySelector('img').alt === '皮带') quote.classList.add('belt-quote');
            quote.setAttribute('aria-hidden', 'true');
            quote.textContent = line;
            quoteLayer.appendChild(quote);
            quotes.push({ object, quote });
        });
    }
    let quoteFrame = 0, lastTrackX = null, beltReturning = true;
    function updateScrollQuotes() {
        quoteFrame = 0;
        const viewport = page.getBoundingClientRect();
        const layer = quoteLayer?.getBoundingClientRect();
        if (!viewport.width || !viewport.height || !layer) return;
        for (const item of quotes) {
            const { object, quote } = item;
            const rect = object.getBoundingClientRect();
            const center = rect.left + rect.width / 2;
            const isBelt = object.querySelector('img').alt === '皮带';
            if (isBelt) {
                const track = page.querySelector('.panorama-track');
                const transform = track && getComputedStyle(track).transform;
                const x = transform && transform !== 'none' ? new DOMMatrixReadOnly(transform).m41 : 0;
                if (lastTrackX !== null && Math.abs(x - lastTrackX) > .01)
                    beltReturning = x > lastTrackX;
                lastTrackX = x;
            }
            const distance = Math.abs(center - (viewport.left + viewport.width / 2)) / viewport.width;
            const entering = object.style.visibility === 'visible';
            const shift = Math.abs(parseFloat(object.style.getPropertyValue('--object-shift')) || 0);
            const entered = Math.max(0, Math.min(1, 1 - shift / (viewport.height * .20)));
            const opacity = entering
                ? entered * Math.max(0, Math.min(1, (.40 - distance) / .12)) : 0;
            const visibleOpacity = isBelt && beltReturning ? 0 : opacity;
            if (isBelt) quote.style.setProperty('display', beltReturning ? 'none' : 'block', 'important');
            quote.style.opacity = String(visibleOpacity);
            quote.classList.toggle('is-visible', visibleOpacity > .05);
            if (!opacity) continue;
            const width = Math.min(420, Math.max(160, viewport.width * .34), viewport.width * .46);
            const quoteWidth = isBelt ? width * .82 : width;
            quote.style.width = quoteWidth + 'px';
            const img = object.querySelector('img');
            const imageScale = img.naturalWidth && img.naturalHeight
                ? Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight) : 0;
            const imageWidth = imageScale ? img.naturalWidth * imageScale : rect.width;
            const right = center + imageWidth / 2 + 12;
            const left = center - imageWidth / 2 - width - 12;
            const preferRight = object.dataset.edge === 'top';
            const useRight = isBelt || preferRight ? right + width <= viewport.right - 8 || left < viewport.left + 8
                : left < viewport.left + 8 && right + width <= viewport.right - 8;
            const x = Math.max(viewport.left + 8, Math.min(viewport.right - quoteWidth - 8, useRight ? right : left));
            const y = rect.top + rect.height / 2 - quote.offsetHeight / 2;
            quote.style.left = (x - layer.left) + 'px';
            quote.style.top = (Math.max(viewport.top + 8, Math.min(viewport.bottom - quote.offsetHeight - 8, y)) - layer.top) + 'px';
            quote.style.setProperty('--tail-x', Math.max(12, Math.min(width - 12, center - x)) + 'px');
        }
    }
    function scheduleScrollQuotes() {
        if (!quoteFrame) quoteFrame = requestAnimationFrame(updateScrollQuotes);
    }
    const quoteTrack = page.querySelector('.panorama-track');
    if (quotes.length && quoteTrack) {
        new MutationObserver(scheduleScrollQuotes).observe(quoteTrack, { attributes: true, attributeFilter: ['style'] });
        window.addEventListener('resize', scheduleScrollQuotes);
        new MutationObserver(scheduleScrollQuotes).observe(page, { attributes: true, attributeFilter: ['class'] });
        objects.forEach(object => {
            const img = object.querySelector('img');
            if (img && !img.complete) img.addEventListener('load', scheduleScrollQuotes, { once: true });
        });
        scheduleScrollQuotes();
    }
    const artifacts = {
        '草鞋': {
            title: '绣球草鞋',
            story: '1934年于都出发前，春秀连夜为恋人谢志坚编草鞋。长征途中，他珍惜这双鞋，据记载只穿过两次，一次是思念家乡，一次是在危险关头担心再也无法回乡。1951年，他回到家乡，得知春秀已遇害。后来，他在鞋尖缀上红心绣球，将草鞋捐给中央红军长征出发纪念馆。',
            sources: [
                ['中国军网《一双绣球草鞋，见证他们在战争年代对爱情与信仰的坚定抉择》', 'https://www.81.mil.cn/js_208592/16440648.html'],
                ['人民网·周恩来纪念网', 'https://zhouenlai.people.com.cn/n1/2019/0929/c409117-31379963-3.html'],
                ['中央红军长征出发纪念馆、中国共产党新闻网']
            ]
        },
        '皮带': {
            title: '半截皮带（红军皮带）',
            story: '1936年，红四方面军战士周广才第三次穿越松潘草地时遭遇断粮。战友们将皮带切成小段煮食。皮带只剩半截时，周广才恳求大家把它留下作为纪念，带着它去见党中央。后来，他在皮带背面烫下“长征记”三字，珍藏这段共同走过的岁月。',
            note: '新闻延伸｜饥饿绝境中的“铁心跟党走”。',
            sources: [
                ['人民日报《把半截皮带带出去》，2026年10月21日', 'https://paper.people.com.cn/rmrb/pc/content/202610/21/content_30186811.html'],
                ['人民日报评论，2026年10月22日', 'https://gs.people.com.cn/BIG5/n2/2026/1022/c358184-41729148.html'],
                ['中国共产党新闻网《长征路上的两条半截皮带》', 'https://cpc.people.com.cn/n1/2023/0910/c443712-40074226.html'],
                ['中国共产党历史展览馆']
            ]
        },
        '半条被子': {
            title: '半条被子',
            story: '1934年11月，三名女红军途经湖南汝城沙洲村，借宿在徐解秀家中。见徐家生活清贫、冬日缺少御寒的被褥，临别时，她们把自己仅有的一床被子剪下一半留给乡亲。故事中的半条被子未留存，沙洲村的专题陈列通过展品和资料讲述这段往事。',
            sources: [
                ['共产党员网《典故后面有故事》', 'https://www.12371.cn/2021/02/19/VIDE1613695681785514.shtml'],
                ['沙洲村“半条被子的温暖”专题陈列馆、新华网']
            ]
        },
        '军号': {
            title: '红军冲锋号',
            story: '冲锋号是红军重要的通信工具。不同号谱承载不同指令，在战场上传递军令、鼓舞士气。铜制军号与红绸承载着长征途中的号令记忆。',
            note: '馆藏原物信息待核。',
            sources: [
                ['人民网·将台堡红军长征会师纪念园报道', 'https://politics.people.com.cn/n1/2019/0813/c1001-31291684.html'],
                ['将台堡三军会师纪念馆、新华社长征专题'],
                ['中新网展陈照片']
            ]
        },
        '马灯': {
            title: '红军煤油灯（马灯）',
            story: '红军煤油马灯在长征行军途中可用于夜间引路、应急照明，也可用来传递信号和看护伤员。回望遵义会议，夜色中的灯光让人想起参会人员研判局势、讨论方向的情景。遵义会议成为历史上的重要转折。',
            note: '展陈照片中的马灯与遵义会议现场的对应关系待核。',
            sources: [
                ['遵义会议陈列馆、央视《星火印记》'],
                ['新华网展陈照片']
            ]
        },
        '铁索': {
            title: '泸定桥铁索残段',
            story: '这段铁索见证了1935年5月红军飞夺泸定桥的历史。桥面木板被拆去，22名勇士冒着敌人炮火，沿桥上的铁索向对岸冲去。泸定桥由十三根铁索连接两岸，厚重的铁环与斑驳的锈迹记录着那段艰险的岁月。相关铁索链曾在中国国家博物馆的长征文物展中展出。',
            sources: [
                ['中国国家博物馆·长征馆藏文物展', 'https://m.chnmuseum.cn/Portals/0/web/zt/20160922longmarch/index.html'],
                ['人民网']
            ]
        },
        '鱼钩': {
            title: '金色鱼钩',
            story: '长征过草地时粮食断绝，老班长用缝衣针自制鱼钩钓鱼，把鱼汤省给伤病战士，自己啃草根，最终牺牲。这枚鱼钩是舍己为人精神的见证。',
            sources: [
                ['国防部《重温语文课本：倾听远去的军号声》', 'https://www.mod.gov.cn/gfbw/gfjy_index/4820239_2.html'],
                ['中国军网·王玉清与“金色鱼钩”故事', 'https://www.81.cn/rw_208598/10160710.html?big=fan'],
                ['中国人民革命军事博物馆']
            ]
        }
    };
    const experienceMedia = {
        '铁索': {
            video: './media/luding-chain.mp4',
            illustration: './images/iron-illustration.webp',
            photo: './images/iron-photo-2.webp'
        },
        '草鞋': {
            video: './media/straw-shoes.mp4',
            photo: './images/straw-shoes-photo.webp'
        },
        '半条被子': {
            video: './media/half-quilt.mp4',
            photo: './images/half-quilt-photo.jpg',
            photoLabel: '红军用棉絮展陈照片，非剪下的半条被子原件'
        },
        '皮带': {
            video: './media/leather-belt.mp4',
            photo: './images/leather-belt-photo.webp'
        }
    };
    const dialog = document.createElement('dialog');
    dialog.className = 'scroll-detail';
    dialog.setAttribute('aria-labelledby', 'scrollDetailTitle');
    dialog.innerHTML = '<header class="detail-header">' +
        '<button type="button" class="detail-back">← 返回长卷</button>' +
        '</header>' +
        '<section class="detail-video-stage" hidden aria-label="泸定桥铁索视频">' +
        '<div class="detail-video-visual"><video controls playsinline preload="auto"></video><img class="detail-video-poster" alt="" aria-hidden="true"></div>' +
        '<div class="detail-video-actions"><span class="detail-video-status" aria-live="polite"></span>' +
        '<button type="button" class="detail-skip">继续擦除 →</button></div></section>' +
        '<div class="detail-content"><div class="detail-image"><img class="detail-main-image" alt=""><span class="detail-image-label">展陈示意图</span>' +
        '<div class="iron-reveal" hidden><div class="iron-reveal-board" tabindex="0" role="group" aria-label="拖动橡皮擦，或使用方向键擦除示意图">' +
        '<img class="iron-reveal-photo" src="./images/iron-photo-2.webp" alt="铁索链整体照片">' +
        '<canvas class="iron-reveal-canvas" width="890" height="662" aria-hidden="true"></canvas>' +
        '<span class="iron-eraser" aria-hidden="true"></span></div>' +
        '<p class="iron-reveal-hint" aria-live="polite">擦除显示文物原照</p>' +
        '<div class="iron-reveal-progress" role="progressbar" aria-label="擦除进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div>' +
        '</div>' +
        '<article class="detail-copy">' +
        '<h1 id="scrollDetailTitle"></h1><div class="detail-label">文物故事</div><p class="detail-story"></p>' +
        '<p class="detail-note"></p>' +
        '<section class="detail-sources"><h2>资料来源</h2><ul></ul></section>' +
        '</article></div>';
    document.body.appendChild(dialog);
    const title = dialog.querySelector('h1');
    const text = dialog.querySelector('.detail-story');
    const image = dialog.querySelector('.detail-main-image');
    const imageLabel = dialog.querySelector('.detail-image-label');
    const videoStage = dialog.querySelector('.detail-video-stage');
    let video = videoStage.querySelector('video');
    const poster = videoStage.querySelector('.detail-video-poster');
    const videoStatus = videoStage.querySelector('.detail-video-status');
    const videoPool = new Map();
    const parking = document.createElement('div');
    parking.className = 'detail-video-cache';
    parking.setAttribute('aria-hidden', 'true');
    parking.inert = true;
    document.body.appendChild(parking);
    let videoPresentationCleanup = () => {};
    function prepareVideo(url) {
        if (!url) return null;
        if (videoPool.has(url)) return videoPool.get(url);
        const item = document.createElement('video');
        item.preload = 'auto';
        item.playsInline = true;
        item.controls = true;
        item.addEventListener('ended', () => { if (item === video) finishVideo(); });
        item.addEventListener('error', () => {
            if (item !== video || currentStage !== 'video') return;
            dialog.classList.add('is-video-ready');
            dialog.classList.remove('is-video-loading');
            videoStatus.textContent = '视频无法播放，可继续擦除查看原照';
            videoStage.querySelector('.detail-video-actions').hidden = false;
        });
        parking.appendChild(item);
        item.src = url;
        videoPool.set(url, item);
        return item;
    }
    function presentVideo(url) {
        videoPresentationCleanup();
        const next = prepareVideo(url);
        if (!next) return;
        if (next !== video) {
            const old = video;
            old.pause();
            old.replaceWith(next);
            parking.appendChild(old);
            video = next;
        }
        const playingVideo = video;
        dialog.classList.add('is-video-loading');
        dialog.classList.remove('is-video-ready');
        poster.classList.remove('is-playing');
        videoStatus.textContent = '';
        videoStage.querySelector('.detail-video-actions').hidden = true;
        let active = true, timer = 0, fallback = 0, frame = 0, started = false;
        const stillHere = () => active && dialog.open && currentStage === 'video' && video === playingVideo;
        const showStage = () => {
            if (!stillHere()) return;
            void dialog.offsetWidth;
            dialog.classList.remove('is-video-loading');
            dialog.classList.add('is-video-ready');
        };
        const showControls = () => {
            if (!stillHere()) return;
            showStage();
            poster.classList.add('is-playing');
            videoStatus.textContent = '请点击播放按钮观看视频';
            videoStage.querySelector('.detail-video-actions').hidden = false;
        };
        const onPlaying = () => {
            if (!stillHere() || started) return;
            started = true;
            clearTimeout(fallback);
            // Hold the first frame while the scroll-to-video dissolve completes.
            playingVideo.pause();
            try { playingVideo.currentTime = 0; } catch {}
            showStage();
            timer = setTimeout(() => {
                if (!stillHere()) return;
                const uncover = () => {
                    if (stillHere() && !playingVideo.paused) poster.classList.add('is-playing');
                };
                playingVideo.play().then(() => {
                    if (playingVideo.requestVideoFrameCallback) frame = playingVideo.requestVideoFrameCallback(uncover);
                    else setTimeout(uncover, 100);
                }).catch(showControls);
            }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850);
        };
        const onPoster = () => { if (!started) showStage(); };
        playingVideo.addEventListener('playing', onPlaying);
        poster.addEventListener('load', onPoster);
        videoPresentationCleanup = () => {
            active = false;
            clearTimeout(timer);
            clearTimeout(fallback);
            if (frame && playingVideo.cancelVideoFrameCallback) playingVideo.cancelVideoFrameCallback(frame);
            playingVideo.removeEventListener('playing', onPlaying);
            poster.removeEventListener('load', onPoster);
            dialog.classList.remove('is-video-loading', 'is-video-ready');
            videoPresentationCleanup = () => {};
        };
        const stem = url.split('/').pop().replace(/\.mp4$/i, '');
        poster.src = './images/video-posters/' + stem + '.jpg';
        if (poster.complete && poster.naturalWidth) showStage();
        fallback = setTimeout(showControls, 8000);
        try { playingVideo.currentTime = 0; } catch {}
        playingVideo.play().catch(showControls);
    }
    // Warm the relevant clip before the click, including on touch devices.
    for (const eventName of ['pointerover', 'pointerdown', 'focusin']) {
        page.addEventListener(eventName, event => {
            if (dialog.open) return;
            const object = event.target.closest('button.scroll-object.is-ready');
            const url = object && experienceMedia[object.querySelector('img').alt]?.video;
            if (url) prepareVideo(url);
        });
    }
    // Cache first-frame images ahead of time without starting any video.
    for (const media of Object.values(experienceMedia)) {
        const stem = media.video.split('/').pop().replace(/\.mp4$/i, '');
        const firstFrame = new Image();
        firstFrame.src = './images/video-posters/' + stem + '.jpg';
    }

    // Begin loading when the panorama opens, including on touch-only devices.
    let warming = false;
    function warmClips() {
        if (warming || !page.classList.contains('show')) return;
        warming = true;
        const clips = Object.values(experienceMedia).map(item => item.video);
        function warmNext() {
            if (!page.classList.contains('show') || !clips.length) return;
            prepareVideo(clips.shift());
            setTimeout(warmNext, 1400);
        }
        setTimeout(warmNext, 350);
    }
    new MutationObserver(warmClips).observe(page, { attributes: true, attributeFilter: ['class'] });
    warmClips();

    const content = dialog.querySelector('.detail-content');
    const lanternGame = window.createLanternGame(dialog, () => {
        if (!dialog.open || currentStage !== 'game') return;
        if (historyEntry && history.state && history.state[historyKey] === objects.indexOf(selected)) {
            try { history.replaceState({ ...history.state, [stageKey]: 'detail' }, '', location.href); } catch {}
        }
        showStage('detail', artifacts['马灯']);
    }, () => returnToScroll());
    const bugleGame = window.createBugleGame(dialog, () => {
        if (!dialog.open || currentStage !== 'bugle') return;
        if (historyEntry && history.state && history.state[historyKey] === objects.indexOf(selected)) {
            try { history.replaceState({ ...history.state, [stageKey]: 'detail' }, '', location.href); } catch {}
        }
        showStage('detail', artifacts['军号']);
    }, () => returnToScroll());
    const fishGame = window.createFishGame(dialog, () => {
        if (!dialog.open || currentStage !== 'fish') return;
        if (historyEntry && history.state && history.state[historyKey] === objects.indexOf(selected)) {
            try { history.replaceState({ ...history.state, [stageKey]: 'detail' }, '', location.href); } catch {}
        }
        showStage('detail', artifacts['鱼钩']);
    }, () => returnToScroll());
    // Reveal gameplay instructions in reading order without changing their text.
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const gameMessages = dialog.querySelectorAll(
        '.lantern-instruction, .bugle-prompt, .bugle-feedback, .bugle-count, .fish-prompt, .fish-feedback'
    );
    function revealGameMessage(element) {
        if (motionPreference.matches || !element.textContent.trim()) return;
        if (element.children.length && Array.from(element.children).every(child => child.classList.contains('game-text-char'))) return;
        const letters = Array.from(element.textContent);
        const fragment = document.createDocumentFragment();
        const step = Math.min(90, 1300 / letters.length);
        letters.forEach((letter, index) => {
            const span = document.createElement('span');
            span.className = 'game-text-char';
            span.style.animationDelay = (index * step) + 'ms';
            span.textContent = letter;
            fragment.appendChild(span);
        });
        element.replaceChildren(fragment);
    }
    const gameTextObserver = new MutationObserver(records => {
        for (const element of new Set(records.map(record => record.target))) revealGameMessage(element);
    });
    gameMessages.forEach(element => {
        gameTextObserver.observe(element, { childList: true, characterData: false });
    });
    const copy = dialog.querySelector('.detail-copy');
    const reveal = dialog.querySelector('.iron-reveal');
    const board = reveal.querySelector('.iron-reveal-board');
    const canvas = reveal.querySelector('canvas');
    const paint = canvas.getContext('2d');
    const eraser = reveal.querySelector('.iron-eraser');
    const hint = reveal.querySelector('.iron-reveal-hint');
    const progress = reveal.querySelector('.iron-reveal-progress');
    const coverage = document.createElement('canvas');
    coverage.width = 90;
    coverage.height = 67;
    const mask = coverage.getContext('2d', { willReadFrequently: true });
    const illustration = new Image();
    illustration.src = './images/iron-illustration.webp';
    const panoramaBackground = new Image();
    panoramaBackground.src = './images/journey-scroll.webp';
    let revealReady = false, revealPointer = null, lastPoint = null, keyboardPoint = null;
    let revealTimer = null, revealRun = 0;
    let selected = null;
    let press = null;
    let historyEntry = false;
    let pendingBack = false;
    let currentStage = 'detail';
    const historyKey = 'museumScrollDetail';
    const stageKey = 'museumScrollStage';
    if (history.state && Object.prototype.hasOwnProperty.call(history.state, historyKey)) {
        const state = { ...history.state };
        delete state[historyKey];
        delete state[stageKey];
        try { history.replaceState(state, '', location.href); } catch {}
    }

    function openDetail(object, pushHistory = true, stage = null) {
        const index = objects.indexOf(object);
        if (index < 0 || (pushHistory && object.disabled) || dialog.open) return;
        selected = object;
        const source = object.querySelector('img');
        const artifact = artifacts[source.alt];
        if (!artifact) return;
        title.textContent = artifact.title;
        image.src = source.alt === '马灯' ? './images/lantern-exhibit.webp' : source.alt === '军号' ? './images/bugle-exhibit.webp' : source.alt === '鱼钩' ? './images/fish-exhibit.webp' : (source.currentSrc || source.src);
        image.alt = source.alt === '马灯' ? '马灯展陈照片' : source.alt === '军号' ? '红军军号展陈照片' : source.alt === '鱼钩' ? '金色鱼钩文物照片' : artifact.title;
        imageLabel.textContent = source.alt === '鱼钩' ? '文物照片' : ['马灯', '军号'].includes(source.alt) ? '展陈照片' : '展陈示意图';
        const hasExperience = Boolean(experienceMedia[source.alt]);
        dialog.classList.toggle('is-iron', hasExperience);
        dialog.querySelector('.detail-back').textContent = hasExperience ? '← 返回' : '← 返回长卷';
        image.hidden = hasExperience;
        imageLabel.hidden = hasExperience;
        dialog.querySelector('.detail-image').classList.toggle('has-iron-photo', hasExperience);
        if (hasExperience) {
            const media = experienceMedia[source.alt];
            illustration.src = media.illustration || source.src;
            reveal.querySelector('.iron-reveal-photo').src = media.photo;
            reveal.querySelector('.iron-reveal-photo').alt = media.photoLabel || artifact.title + '照片';
            videoStage.setAttribute('aria-label', artifact.title + '视频');
        }
        text.textContent = '';
        text.removeAttribute('aria-label');
        const note = dialog.querySelector('.detail-note');
        note.textContent = artifact.note || '';
        note.hidden = !artifact.note;
        const sources = dialog.querySelector('.detail-sources ul');
        sources.replaceChildren(...artifact.sources.map(([label, url]) => {
            const item = document.createElement('li');
            if (url) {
                const link = document.createElement('a');
                link.href = url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = label;
                item.appendChild(link);
            } else item.textContent = label;
            return item;
        }));
        dialog.scrollTop = 0;
        const isLantern = source.alt === '马灯';
        const isBugle = source.alt === '军号';
        const isFish = source.alt === '鱼钩';
        const requestedStage = stage || (pushHistory ? (isLantern ? 'game' : isBugle ? 'bugle' : isFish ? 'fish' : 'video') : 'detail');
        const initialStage = isFish && requestedStage === 'fish' ? 'fish' : isBugle && requestedStage === 'bugle' ? 'bugle' : isLantern && requestedStage === 'game' ? 'game'
            : hasExperience && ['video', 'reveal', 'detail'].includes(requestedStage) ? requestedStage : 'detail';
        historyEntry = !pushHistory;
        if (pushHistory) {
            try {
                history.pushState({ ...history.state, [historyKey]: index, [stageKey]: initialStage }, '', location.href);
                historyEntry = true;
            } catch {}
        }
        dialog.showModal();
        showStage(initialStage, artifact);
    }
    let storyTimer = 0;
    function stopStoryAnimation() {
        clearTimeout(storyTimer);
        storyTimer = 0;
        copy.classList.remove('is-story-entering', 'is-story-complete');
    }
    function typeArtifactStory(story) {
        stopStoryAnimation();
        const sourcesSection = dialog.querySelector('.detail-sources');
        sourcesSection.hidden = true;
        text.setAttribute('aria-label', story);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            text.textContent = story;
            sourcesSection.hidden = false;
            copy.classList.add('is-story-complete');
            return;
        }
        const characters = Array.from(story);
        let count = 0;
        text.textContent = '';
        // Restart the same entrance animation for every artifact.
        void copy.offsetWidth;
        copy.classList.add('is-story-entering');
        function tick() {
            if (!dialog.open || currentStage !== 'detail') return;
            count = Math.min(characters.length, count + 1);
            text.textContent = characters.slice(0, count).join('');
            if (count < characters.length) storyTimer = setTimeout(tick, 32);
            else {
                storyTimer = 0;
                sourcesSection.hidden = false;
                copy.classList.add('is-story-complete');
            }
        }
        storyTimer = setTimeout(tick, 350);
    }
    function showStage(stage, artifact) {
        window.journeyMusic?.setVideoActive(stage === 'video');
        if (stage === 'fish') fishGame.start();
        else fishGame.stop();
        if (stage === 'bugle' && selected) bugleGame.start(selected.querySelector('img').src);
        else bugleGame.stop();
        if (stage === 'game') lanternGame.start();
        else lanternGame.stop(currentStage === 'game' && stage === 'detail');
        stopStoryAnimation();
        dialog.querySelector('.detail-sources').hidden = false;
        currentStage = stage;
        if (stage !== 'video') videoPresentationCleanup();
        videoStage.hidden = stage !== 'video';
        content.hidden = stage === 'video' || stage === 'game' || stage === 'bugle' || stage === 'fish';
        const media = selected && experienceMedia[selected.querySelector('img').alt];
        const hasExperience = Boolean(media);
        const revealing = stage === 'reveal';
        dialog.classList.toggle('is-video', stage === 'video');
        dialog.classList.toggle('is-iron-reveal', revealing);
        content.classList.toggle('is-revealing', revealing);
        reveal.hidden = !hasExperience || stage === 'video';
        copy.hidden = revealing;
        canvas.hidden = stage === 'detail';
        eraser.hidden = stage === 'detail';
        progress.hidden = stage === 'detail';
        hint.textContent = stage === 'detail' ? (media?.photoLabel || '文物整体照片')
            : media?.photoLabel ? '擦除显示展陈照片' : '擦除显示文物原照';
        dialog.scrollTop = 0;
        if (stage === 'game' || stage === 'bugle' || stage === 'fish') {
            video.pause();
        } else if (stage === 'video') {
            presentVideo(media.video);
        } else if (revealing) {
            video.pause();
            startReveal();
        } else {
            video.pause();
            if (stage === 'detail') typeArtifactStory(artifact.story);
        }
    }
    function finishVideo() {
        if (!dialog.open || currentStage !== 'video' || !selected) return;
        const artifact = artifacts[selected.querySelector('img').alt];
        if (!artifact) return;
        if (historyEntry && history.state && history.state[historyKey] === objects.indexOf(selected)) {
            try { history.replaceState({ ...history.state, [stageKey]: 'reveal' }, '', location.href); } catch {}
        }
        showStage('reveal', artifact);
    }
    const CW = canvas.width, CH = canvas.height;
    function startReveal() {
        const run = ++revealRun;
        clearTimeout(revealTimer);
        revealReady = false;
        revealPointer = null;
        lastPoint = null;
        keyboardPoint = { x: CW / 2, y: CH / 2 };
        board.classList.remove('is-complete', 'is-dragging');
        eraser.style.left = '72%';
        eraser.style.top = '82%';
        progress.style.setProperty('--progress', '0%');
        progress.setAttribute('aria-valuenow', '0');
        mask.clearRect(0, 0, coverage.width, coverage.height);
        paint.globalCompositeOperation = 'source-over';
        paint.fillStyle = '#e9be82';
        paint.fillRect(0, 0, CW, CH);
        Promise.all([illustration.decode(), panoramaBackground.decode().catch(() => null)]).then(() => {
            if (run !== revealRun || currentStage !== 'reveal') return;
            if (panoramaBackground.naturalWidth) {
                const margin = 32;
                const scale = Math.max((CW + margin * 2) / panoramaBackground.naturalWidth,
                                       (CH + margin * 2) / panoramaBackground.naturalHeight);
                const w = panoramaBackground.naturalWidth * scale;
                const h = panoramaBackground.naturalHeight * scale;
                paint.save();
                paint.filter = 'blur(14px)';
                paint.drawImage(panoramaBackground, (CW - w) / 2, (CH - h) / 2, w, h);
                paint.restore();
            }
            const size = Math.min(CH * .95, CW * .95);
            paint.drawImage(illustration, (CW - size) / 2, (CH - size) / 2, size, size);
            revealReady = true;
        }).catch(() => {
            if (run === revealRun && currentStage === 'reveal') finishReveal();
        });
    }
    function finishReveal() {
        if (!dialog.open || currentStage !== 'reveal' || !selected) return;
        revealReady = false;
        revealPointer = null;
        board.classList.remove('is-dragging');
        board.classList.add('is-complete');
        progress.setAttribute('aria-valuenow', '100');
        progress.style.setProperty('--progress', '100%');
        const run = revealRun;
        revealTimer = setTimeout(() => {
            if (run !== revealRun || !dialog.open || currentStage !== 'reveal' || !selected) return;
            const artifact = artifacts[selected.querySelector('img').alt];
            if (historyEntry && history.state && history.state[historyKey] === objects.indexOf(selected)) {
                try { history.replaceState({ ...history.state, [stageKey]: 'detail' }, '', location.href); } catch {}
            }
            showStage('detail', artifact);
        }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380);
    }
    function eraseBetween(a, b) {
        if (!revealReady || currentStage !== 'reveal') return;
        const radius = CW * .115;
        function stroke(ctx, erase) {
            ctx.save();
            if (erase) ctx.globalCompositeOperation = 'destination-out';
            else ctx.setTransform(coverage.width / CW, 0, 0, coverage.height / CH, 0, 0);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = radius * 2;
            ctx.strokeStyle = '#000';
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.restore();
        }
        stroke(paint, true);
        stroke(mask, false);
        eraser.style.left = (b.x / CW * 100) + '%';
        eraser.style.top = (b.y / CH * 100) + '%';
        const pixels = mask.getImageData(0, 0, coverage.width, coverage.height).data;
        let count = 0;
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 128) count++;
        const percent = Math.min(100, Math.round(count / (coverage.width * coverage.height) / .72 * 100));
        progress.style.setProperty('--progress', percent + '%');
        progress.setAttribute('aria-valuenow', String(percent));
        if (percent >= 100) finishReveal();
    }
    function boardPoint(event) {
        const rect = board.getBoundingClientRect();
        return {
            x: Math.max(0, Math.min(CW, (event.clientX - rect.left) / rect.width * CW)),
            y: Math.max(0, Math.min(CH, (event.clientY - rect.top) / rect.height * CH))
        };
    }
    board.addEventListener('pointerdown', event => {
        if (!revealReady || event.button !== 0 || revealPointer !== null) return;
        event.preventDefault();
        revealPointer = event.pointerId;
        board.setPointerCapture(event.pointerId);
        board.classList.add('is-dragging');
        lastPoint = boardPoint(event);
        eraseBetween(lastPoint, lastPoint);
    });
    board.addEventListener('pointermove', event => {
        if (event.pointerId !== revealPointer || !lastPoint) return;
        const point = boardPoint(event);
        eraseBetween(lastPoint, point);
        lastPoint = point;
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        board.addEventListener(type, event => {
            if (event.pointerId !== revealPointer) return;
            revealPointer = null;
            lastPoint = null;
            board.classList.remove('is-dragging');
        });
    }
    board.addEventListener('keydown', event => {
        const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (!moves[event.key] || !revealReady) return;
        event.preventDefault();
        const [dx, dy] = moves[event.key];
        const from = keyboardPoint || { x: CW / 2, y: CH / 2 };
        const to = { x: Math.max(0, Math.min(CW, from.x + dx * CW * .09)),
                     y: Math.max(0, Math.min(CH, from.y + dy * CH * .09)) };
        eraseBetween(from, to);
        keyboardPoint = to;
    });
    videoStage.querySelector('.detail-skip').addEventListener('click', finishVideo);
    function returnToScroll() {
        if (pendingBack) return;
        if (historyEntry && history.state && history.state[historyKey] === objects.indexOf(selected)) {
            pendingBack = true;
            history.back();
            setTimeout(() => {
                if (!pendingBack) return;
                pendingBack = false;
                historyEntry = false;
                if (dialog.open) dialog.close();
            }, 700);
        } else if (dialog.open) {
            dialog.close();
        }
    }
    dialog.querySelector('.detail-back').addEventListener('click', returnToScroll);
    dialog.addEventListener('cancel', event => { event.preventDefault(); returnToScroll(); });
    window.addEventListener('popstate', event => {
        pendingBack = false;
        const index = event.state && event.state[historyKey];
        if (Number.isInteger(index) && objects[index] && page.classList.contains('show')) {
            if (!dialog.open) openDetail(objects[index], false, event.state[stageKey] || 'detail');
        } else {
            historyEntry = false;
            if (dialog.open) dialog.close();
        }
    });
    dialog.addEventListener('close', () => {
        if (dialog.open) return;
        lanternGame.stop();
        bugleGame.stop();
        fishGame.stop();
        revealRun++;
        revealReady = false;
        revealPointer = null;
        clearTimeout(revealTimer);
        currentStage = 'detail';
        videoPresentationCleanup();
        window.journeyMusic?.setVideoActive(false);
        video.pause();
        stopStoryAnimation();
        historyEntry = false;
        pendingBack = false;
        if (selected && !selected.disabled) selected.focus({ preventScroll: true });
        selected = null;
    });
    objects.forEach(object => object.addEventListener('click', event => {
        if (event.detail === 0) openDetail(object);
    }));
    page.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        const object = event.target.closest('button.scroll-object.is-ready');
        press = object ? { object, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false } : null;
    });
    page.addEventListener('pointermove', event => {
        if (press && press.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 7) press.moved = true;
    });
    page.addEventListener('pointerup', event => {
        if (!press || press.id !== event.pointerId) return;
        const current = press;
        press = null;
        if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) <= 7) openDetail(current.object);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
        page.addEventListener(type, event => { if (press && press.id === event.pointerId) press = null; });
    }
})();
