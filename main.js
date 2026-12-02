const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = document.querySelector('.hero');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 3D flip cards: hover on desktop, tap / Enter anywhere ----------
document.querySelectorAll('.flip').forEach(card => {
    card.addEventListener('click', e => { if (!e.target.closest('a')) card.classList.toggle('flipped'); });
    card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('flipped'); }
    });
});

if (!reduce) {
    tunnel();
    document.fonts.ready.then(dust);
    typeBuildLog();
}

// ---------- Hyperspace tunnel: pink star streaks; scrolling punches the throttle ----------
function tunnel() {
    const c = document.getElementById('tunnel'), ctx = c.getContext('2d');
    const N = innerWidth < 700 ? 260 : 520;
    let w, h, boost = 0, lastY = scrollY, mx = 0, my = 0, running = true, t0 = performance.now();
    const spawn = s => Object.assign(s, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 1, pink: Math.random() < 0.7 });
    const stars = Array.from({ length: N }, () => ({ ...spawn({}), z: Math.random() * 0.9 + 0.1 }));

    function resize() {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        w = c.clientWidth; h = c.clientHeight;
        c.width = w * dpr; c.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    addEventListener('resize', resize);
    addEventListener('scroll', () => { boost = Math.min(boost + Math.abs(scrollY - lastY) * 0.004, 2.5); lastY = scrollY; }, { passive: true });
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
    // Stop drawing once the hero is off screen.
    new IntersectionObserver(([e]) => {
        running = e.isIntersecting;
        if (running) { t0 = performance.now(); requestAnimationFrame(frame); }
    }).observe(hero);

    function frame(t) {
        if (!running) return;
        const dt = Math.min((t - t0) / 1000, 0.05); t0 = t;
        boost *= 0.94;
        const speed = 0.12 + boost * 0.5;
        const cx = w / 2 - mx * 60, cy = h / 2 - my * 40, f = Math.max(w, h) * 0.25;
        ctx.fillStyle = 'rgba(7, 6, 10, 0.35)'; // leaves short trails
        ctx.fillRect(0, 0, w, h);
        for (const s of stars) {
            const pz = s.z;
            s.z -= speed * dt;
            if (s.z <= 0.02) { spawn(s); continue; }
            const x2 = cx + (s.x / s.z) * f, y2 = cy + (s.y / s.z) * f;
            if (x2 < -50 || x2 > w + 50 || y2 < -50 || y2 > h + 50) { spawn(s); continue; }
            const a = Math.min(1, (1 - s.z) * 1.4);
            ctx.strokeStyle = s.pink ? `rgba(255, 79, 163, ${a})` : `rgba(255, 240, 248, ${a * 0.8})`;
            ctx.lineWidth = (1 - s.z) * 2.2 + 0.3;
            ctx.beginPath();
            ctx.moveTo(cx + (s.x / pz) * f, cy + (s.y / pz) * f);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

// ---------- Particle disintegration: the name blows away, left to right, as you scroll ----------
function dust() {
    const h1 = hero.querySelector('h1'), c = document.getElementById('dust'), ctx = c.getContext('2d');
    let pts = [], w, h, size, p = -1, queued = false;

    function build() {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        w = c.clientWidth; h = c.clientHeight;
        c.width = w * dpr; c.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Draw the name off screen exactly where the real heading sits, then sample its pixels.
        const r = h1.getBoundingClientRect(), hr = hero.getBoundingClientRect(), cs = getComputedStyle(h1);
        const off = document.createElement('canvas'); off.width = w; off.height = h;
        const o = off.getContext('2d');
        o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff';
        o.fillText(h1.textContent.trim(), r.left - hr.left + r.width / 2, r.top - hr.top + r.height / 2);
        const data = o.getImageData(0, 0, w, h).data, step = w < 700 ? 3 : 4;
        size = step * 0.75;
        pts = [];
        for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
            if (data[(y * w + x) * 4 + 3] < 128) continue;
            pts.push({
                x, y,
                vx: 0.4 + Math.random() * 0.9,
                vy: -(0.15 + Math.random() * 0.7),
                d: (x / w) * 0.45 + Math.random() * 0.1, // left side goes first
                pink: Math.random() < 0.6,
            });
        }
        p = -1; draw();
    }

    function draw() {
        queued = false;
        const np = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * 0.6)));
        if (np === p) return;
        p = np;
        h1.style.opacity = Math.max(0, 1 - p * 12);
        ctx.clearRect(0, 0, w, h);
        if (p === 0) return;
        const dist = Math.max(w, h) * 0.5;
        for (const pink of [true, false]) {
            ctx.fillStyle = pink ? '#ff4fa3' : '#f6eef2';
            for (const q of pts) {
                if (q.pink !== pink) continue;
                const t = Math.max(0, (p - q.d) / (1 - q.d)), k = t * t;
                ctx.globalAlpha = 1 - t;
                ctx.fillRect(q.x + q.vx * k * dist, q.y + q.vy * k * dist, size, size);
            }
        }
        ctx.globalAlpha = 1;
    }

    build();
    addEventListener('resize', build);
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
}

// ---------- "Agentic build" log: types itself out once ----------
async function typeBuildLog() {
    const items = [...document.querySelectorAll('.build li')];
    const texts = items.map(li => li.textContent);
    items.forEach(li => li.textContent = ' ');
    await sleep(600);
    for (let i = 0; i < items.length; i++) {
        items[i].classList.add('typing');
        for (let j = 1; j <= texts[i].length; j++) { items[i].textContent = texts[i].slice(0, j); await sleep(22); }
        items[i].classList.remove('typing');
        await sleep(i ? 180 : 500);
    }
}
