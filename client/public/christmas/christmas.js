/**
 * Christmas components. Plain JavaScript, no libraries.
 *
 *   <xmas-tree></xmas-tree>                 tree with presents and twinkling lights
 *   <xmas-tree corner></xmas-tree>          the same, pinned to the bottom right of the screen
 *   <xmas-santa every="14"></xmas-santa>    Santa flies across the screen every 14 seconds
 *   <xmas-magic type="snow"></xmas-magic>   clickable; type is snow, stars, gift or bell
 *
 * Keep the assets folder next to this file. Sizes are CSS variables; see README.md.
 */
(() => {
  const ASSETS = new URL("assets/", document.currentScript.src).href;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  /* ------------------------------------------------------------ particles */

  // One full-screen canvas shared by every effect. It exists only while something is moving.
  const sky = {
    canvas: null,
    ctx: null,
    items: [],
    emitters: [],
    last: 0,
    MAX: 700,

    start() {
      if (this.canvas) return;
      this.canvas = document.createElement("canvas");
      this.canvas.setAttribute("aria-hidden", "true");
      this.canvas.style.cssText =
        "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:var(--xmas-effects-z,9999)";
      document.body.append(this.canvas);
      this.ctx = this.canvas.getContext("2d");
      this.resize();
      addEventListener("resize", this.resize);
      this.last = performance.now();
      requestAnimationFrame(this.frame);
    },
    stop() {
      removeEventListener("resize", this.resize);
      this.canvas.remove();
      this.canvas = null;
    },
    resize: () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      sky.canvas.width = innerWidth * ratio;
      sky.canvas.height = innerHeight * ratio;
      sky.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    add(item) {
      if (this.items.length < this.MAX) this.items.push({ age: 0, spin: 0, angle: 0, vx: 0, vy: 0, gravity: 0, drag: 0, ...item });
      this.start();
    },
    /** Calls `make` about `rate` times a second for `seconds`. */
    emit(seconds, rate, make) {
      this.emitters.push({ left: seconds, rate, owed: 0, make });
      this.start();
    },
    frame: (now) => {
      const dt = Math.min((now - sky.last) / 1000, 0.05);
      sky.last = now;
      sky.emitters = sky.emitters.filter((e) => {
        e.left -= dt;
        e.owed += e.rate * dt;
        while (e.owed >= 1) {
          e.owed -= 1;
          sky.add(e.make());
        }
        return e.left > 0;
      });

      const { ctx } = sky;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      sky.items = sky.items.filter((p) => {
        p.age += dt;
        p.vy += p.gravity * dt;
        const slow = Math.exp(-p.drag * dt);
        p.vx *= slow;
        p.vy *= slow;
        p.x += (p.vx + (p.sway ? Math.sin(p.age * p.swaySpeed + p.phase) * p.sway : 0)) * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        if (p.age >= p.life || p.y > innerHeight + 40) return false;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalAlpha = Math.min(1, p.age / 0.12, (p.life - p.age) / (p.fade || 0.6)) * (p.alpha ?? 1);
        DRAW[p.kind](ctx, p);
        ctx.restore();
        return true;
      });

      if (sky.items.length || sky.emitters.length) requestAnimationFrame(sky.frame);
      else sky.stop();
    },
  };

  const sprite = (size, paint) => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    paint(c.getContext("2d"), size / 2);
    return c;
  };
  const glow = (rgb) =>
    sprite(64, (g, r) => {
      const fill = g.createRadialGradient(r, r, 0, r, r, r);
      fill.addColorStop(0, "rgba(255,255,255,1)");
      fill.addColorStop(0.18, `rgba(${rgb},.9)`);
      fill.addColorStop(0.5, `rgba(${rgb},.22)`);
      fill.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = fill;
      g.fillRect(0, 0, 64, 64);
    });
  const SPRITES = {
    flake: sprite(64, (g, r) => {
      const fill = g.createRadialGradient(r, r, 0, r, r, r);
      fill.addColorStop(0, "#fff");
      fill.addColorStop(0.45, "rgba(255,255,255,.9)");
      fill.addColorStop(1, "rgba(225,238,255,0)");
      g.fillStyle = fill;
      g.fillRect(0, 0, 64, 64);
    }),
    crystal: sprite(96, (g, r) => {
      g.translate(r, r);
      g.strokeStyle = "#f4f9ff";
      g.lineCap = "round";
      g.lineWidth = 3.5;
      for (let arm = 0; arm < 6; arm++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -42);
        for (const [y, w] of [[-16, 8], [-27, 11], [-36, 6]]) {
          g.moveTo(-w, y - w * 0.7);
          g.lineTo(0, y);
          g.lineTo(w, y - w * 0.7);
        }
        g.stroke();
      }
    }),
    gold: glow("255,196,92"),
  };

  const starPath = (() => {
    const path = new Path2D();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.45 : 1;
      path[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    path.closePath();
    return path;
  })();

  const DRAW = {
    image(g, p) {
      g.rotate(p.angle);
      g.drawImage(SPRITES[p.sprite], -p.size, -p.size, p.size * 2, p.size * 2);
    },
    star(g, p) {
      g.rotate(p.angle);
      g.scale(p.size * Math.max(0.25, Math.abs(Math.cos(p.age * p.flip))), p.size);
      const metal = g.createLinearGradient(-1, -1, 1, 1);
      metal.addColorStop(0, "#fff0c2");
      metal.addColorStop(0.45, "#f0b445");
      metal.addColorStop(1, "#a8690f");
      g.fillStyle = metal;
      g.fill(starPath);
    },
    comet(g, p) {
      g.rotate(Math.atan2(p.vy, p.vx));
      const tail = g.createLinearGradient(-p.size, 0, 0, 0);
      tail.addColorStop(0, "rgba(255,200,110,0)");
      tail.addColorStop(1, "rgba(255,246,220,.95)");
      g.fillStyle = tail;
      g.beginPath();
      g.moveTo(-p.size, 0);
      g.lineTo(0, -1.6);
      g.lineTo(0, 1.6);
      g.fill();
      g.drawImage(SPRITES.gold, -11, -11, 22, 22);
    },
    confetti(g, p) {
      g.rotate(p.angle);
      const turn = Math.cos(p.age * p.flip);
      g.scale(1, turn);
      g.fillStyle = p.color;
      g.fillRect(-p.size / 2, -p.size, p.size, p.size * 2);
      g.globalAlpha *= 0.35 * Math.abs(turn);
      g.fillStyle = "#fff";
      g.fillRect(-p.size / 2, -p.size, p.size, p.size * 2);
    },
    ring(g, p) {
      const t = p.age / p.life;
      g.strokeStyle = "#f3c569";
      g.lineWidth = 3 * (1 - t) + 0.5;
      g.beginPath();
      g.arc(0, 0, 30 + p.size * (1 - (1 - t) ** 3), 0, Math.PI * 2);
      g.stroke();
    },
  };

  /* -------------------------------------------------------------- effects */

  const goldDust = (x, y, spread = 30) => ({
    kind: "image", sprite: "gold", x: x + rand(-spread, spread), y: y + rand(-spread, spread),
    vx: rand(-25, 25), vy: rand(-10, 30), gravity: 25, drag: 0.6, size: rand(1.5, 5), life: rand(0.7, 1.7),
  });
  const burst = (n, speed, up) => {
    const a = rand(0, Math.PI * 2);
    const v = speed * Math.sqrt(Math.random()) + speed * 0.25;
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - up };
  };

  const EFFECTS = {
    snow(x, y) {
      for (let i = 0; i < 46; i++) {
        sky.add({
          kind: "image", sprite: i % 4 ? "flake" : "crystal", x, y, ...burst(i, 330, 130), gravity: 120, drag: 1.5,
          size: i % 4 ? rand(2, 5) : rand(7, 12), spin: rand(-2, 2), life: rand(1.6, 3), fade: 1,
        });
      }
      const rate = Math.min(60, 18 + innerWidth / 24);
      sky.emit(7, rate, () => {
        const near = Math.random();
        const crystal = near > 0.8;
        return {
          kind: "image", sprite: crystal ? "crystal" : "flake", x: rand(-60, innerWidth + 20), y: -20,
          vx: rand(4, 22), vy: 45 + near * 95, sway: rand(8, 28), swaySpeed: rand(0.6, 1.6), phase: rand(0, 6),
          size: crystal ? rand(6, 11) : 1.5 + near * 4, spin: rand(-1, 1), alpha: 0.45 + near * 0.5,
          life: innerHeight / (45 + near * 95) + 1, fade: 1.4,
        };
      });
    },

    stars(x, y) {
      for (let i = 0; i < 34; i++) {
        sky.add({
          kind: "star", x, y, ...burst(i, 430, 200), gravity: 420, drag: 0.9, size: rand(4, 12),
          spin: rand(-4, 4), flip: rand(1.5, 5), life: rand(1.6, 2.8),
        });
      }
      for (let i = 0; i < 40; i++) sky.add({ ...goldDust(x, y), ...burst(i, 300, 60) });
      sky.emit(3.2, 3.4, () => ({
        kind: "comet", x: rand(-0.1, 0.75) * innerWidth, y: rand(-0.05, 0.3) * innerHeight,
        vx: rand(520, 820), vy: rand(190, 330), size: rand(90, 190), life: rand(0.7, 1.15), fade: 0.5,
      }));
    },

    gift(x, y) {
      const colors = ["#c8102e", "#e8b04a", "#f6ead6", "#12583f", "#8d0b18", "#f5d48a"];
      for (let i = 0; i < 120; i++) {
        sky.add({
          kind: "confetti", x: x + rand(-18, 18), y: y - 20, vx: rand(-330, 330), vy: rand(-880, -320), gravity: 720,
          drag: 1.1, sway: rand(0, 40), swaySpeed: rand(2, 5), phase: rand(0, 6), size: rand(4, 8),
          color: pick(colors), angle: rand(0, 6), spin: rand(-5, 5), flip: rand(4, 10), life: rand(2.4, 4.2),
        });
      }
      for (let i = 0; i < 14; i++) {
        sky.add({
          kind: "star", x, y: y - 20, vx: rand(-260, 260), vy: rand(-820, -420), gravity: 700, drag: 0.9,
          size: rand(6, 11), spin: rand(-4, 4), flip: rand(2, 5), life: rand(2, 3.2),
        });
      }
    },

    bell(x, y) {
      for (let i = 0; i < 3; i++) setTimeout(() => sky.add({ kind: "ring", x, y, size: 210, life: 1.5, fade: 1.2 }), i * 260);
      sky.emit(4.5, 70, () => ({
        ...goldDust(rand(0, innerWidth), -10, 0), vx: rand(-8, 8), vy: rand(60, 170), gravity: 0, drag: 0,
        sway: rand(6, 20), swaySpeed: rand(1, 2), phase: rand(0, 6), size: rand(2, 6.5), life: rand(2.5, 5), fade: 1.5,
      }));
      chime();
    },
  };

  let audio;
  function chime() {
    try {
      audio ||= new AudioContext();
      audio.resume();
      const start = audio.currentTime;
      [[1318, 0], [1568, 0.16], [2093, 0.32]].forEach(([pitch, delay]) => {
        for (const [ratio, level, length] of [[1, 0.06, 1.6], [2.76, 0.02, 0.7], [5.4, 0.008, 0.35]]) {
          const tone = audio.createOscillator();
          const volume = audio.createGain();
          tone.frequency.value = pitch * ratio;
          volume.gain.setValueAtTime(level, start + delay);
          volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + length);
          tone.connect(volume).connect(audio.destination);
          tone.start(start + delay);
          tone.stop(start + delay + length);
        }
      });
    } catch {
      // Sound is optional; the visual effect still plays.
    }
  }

  /* ---------------------------------------------------------- <xmas-tree> */

  // Bulb positions on the picture, in percent.
  const LIGHTS = [
    [20.9, 88.22], [75.56, 85.79], [45.57, 86.37], [82.6, 80.89], [14.49, 82.23], [68.46, 83.2], [29.84, 81.24], [82.55, 79.37],
    [42.15, 79.61], [82.84, 75.58], [19.68, 77.19], [72.7, 77.89], [36.92, 77.15], [76.35, 74.56], [17.57, 72.73], [49.35, 74.69],
    [30.1, 73.37], [70.07, 72.15], [84.56, 68.59], [24.63, 69.26], [63.76, 69.94], [38.14, 69.3], [78.22, 67.04], [52.39, 67.78],
    [77.63, 64.72], [29.87, 65.93], [46.35, 64.95], [21.62, 62.6], [58.6, 63.25], [69.83, 61.19], [49.87, 60.84], [25.18, 58.81],
    [65.91, 59], [41.12, 58.33], [69.59, 57.25], [31.22, 55.63], [63.05, 55.34], [47.2, 54.51], [75.76, 52.92], [26.94, 53.04],
    [53.55, 53.29], [71.81, 51.2], [27.43, 50.8], [58.99, 49.45], [39.74, 48.95], [67.44, 48.18], [34.43, 46.78], [62.67, 46.39],
    [49.5, 45.73], [70.73, 44.52], [30.06, 44.39], [38.33, 43.33], [65.26, 43.18], [59.75, 41.14], [44.14, 40.68], [33.42, 39.49],
    [54.51, 39.53], [39.46, 38.94], [48.93, 37.86], [64.05, 37.52], [42.45, 35.65], [35.13, 35.17], [39.56, 34.29], [61.07, 33.59],
    [52.59, 32.21], [42.07, 30.08], [56.76, 29.47], [60.98, 28.51], [49.6, 26.41], [56.42, 25.15], [52.1, 21.9], [47.07, 21.5],
    [53.82, 19.18],
  ];

  class XmasTree extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const tint = ["255,196,96", "255,214,140", "255,178,74"];
      const lights = LIGHTS.map(([x, y], i) => {
        const size = 8 + ((i * 37) % 10) * 0.6;
        return `<i style="left:${x}%;top:${y}%;width:${size}%;--c:${tint[i % 3]};animation-duration:${(2.4 + ((i * 53) % 24) / 10).toFixed(1)}s;animation-delay:-${((i * 71) % 50) / 10}s"></i>`;
      }).join("");
      this.attachShadow({ mode: "open" }).innerHTML = `
        <style>
          :host { display: block; position: relative; width: var(--xmas-tree-size, 340px); aspect-ratio: 3 / 4; pointer-events: none; }
          :host([hidden]) { display: none; }
          :host([corner]) {
            position: fixed; z-index: var(--xmas-tree-z, 20);
            right: var(--xmas-tree-right, 12px); bottom: var(--xmas-tree-bottom, 0px);
          }
          .halo, .floor { position: absolute; border-radius: 50%; }
          .halo { inset: 8% -12% 4%; background: radial-gradient(closest-side, rgb(255 176 84 / .17), rgb(255 150 60 / .06) 55%, transparent); }
          .floor { left: 1%; right: 0; bottom: -1.5%; height: 7%; background: radial-gradient(closest-side, rgb(0 0 0 / .6), transparent); }
          img { position: absolute; inset: 0; width: 100%; height: 100%; }
          i { position: absolute; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; mix-blend-mode: screen;
              background: radial-gradient(closest-side, rgb(255 250 232 / .95) 8%, rgb(var(--c) / .6) 22%, rgb(var(--c) / .16) 52%, transparent);
              animation: twinkle 3s ease-in-out infinite; }
          .star { width: 46%; left: 50%; top: 10%; mix-blend-mode: screen; border-radius: 0;
              background:
                radial-gradient(closest-side, rgb(255 214 130 / .5), rgb(255 180 80 / .14) 45%, transparent 75%),
                radial-gradient(50% 1.1% at center, rgb(255 240 205 / .75), transparent),
                radial-gradient(1.1% 50% at center, rgb(255 240 205 / .75), transparent);
              animation: shine 4.5s ease-in-out infinite; }
          @keyframes twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .22; } }
          @keyframes shine { 0%, 100% { opacity: .95; scale: 1; } 50% { opacity: .55; scale: .86; } }
          @media (prefers-reduced-motion: reduce) { i { animation: none; opacity: .8; } }
        </style>
        <div class="halo"></div><div class="floor"></div>
        <img src="${ASSETS}tree.webp" alt="Christmas tree with presents" width="900" height="1200" />
        ${lights}<i class="star"></i>`;
    }
  }

  /* --------------------------------------------------------- <xmas-santa> */

  const FLIGHT_FRAMES = 12;

  class XmasSanta extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML = `
          <style>
            :host { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: var(--xmas-santa-z, 30); }
            :host([hidden]) { display: none; }
            div { position: absolute; left: 0; top: 0; width: var(--xmas-santa-size, 240px); aspect-ratio: 600 / 280; visibility: hidden;
                  background: url("${ASSETS}santa-flight.webp") 0 0 / 100% auto no-repeat; will-change: transform;
                  filter: drop-shadow(0 8px 10px rgb(0 0 0 / .35)); }
          </style>
          <div role="img" aria-label="Santa in his sleigh"></div>`;
      }
      this.sleigh = this.shadowRoot.querySelector("div");
      const preload = new Image();
      preload.onload = () => this.isConnected && this.schedule(Number(this.getAttribute("delay") ?? 1));
      preload.src = `${ASSETS}santa-flight.webp`;
    }

    disconnectedCallback() {
      clearTimeout(this.timer);
      cancelAnimationFrame(this.raf);
      this.sleigh.style.visibility = "hidden";
      this.flying = false;
    }

    schedule(seconds) {
      clearTimeout(this.timer);
      if (calm.matches) return;
      this.timer = setTimeout(() => this.fly(), seconds * 1000);
    }

    /** Starts a flight now. Does nothing if Santa is already in the air. */
    fly() {
      if (this.flying || calm.matches || !this.isConnected) return;
      clearTimeout(this.timer);
      this.flying = true;
      const { sleigh } = this;
      const width = sleigh.offsetWidth;
      const height = sleigh.offsetHeight;
      const distance = innerWidth + width * 2;
      const seconds = Number(this.getAttribute("duration")) || Math.max(6, Math.min(12, distance / 170));
      const base = innerHeight * ((Number(this.getAttribute("top")) || rand(12, 26)) / 100);
      let elapsed = 0;
      let last = performance.now();
      let dust = 0;
      sleigh.style.visibility = "visible";

      const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        elapsed += dt;
        const t = elapsed / seconds;
        if (t >= 1) {
          sleigh.style.visibility = "hidden";
          this.flying = false;
          this.schedule(Number(this.getAttribute("every")) || 14);
          return;
        }
        const x = -width + distance * t;
        const lift = height * 0.55;
        const y = base - Math.sin(t * Math.PI) * lift + Math.sin(t * 15) * 5;
        const tilt = -Math.cos(t * Math.PI) * 7 + Math.cos(t * 15) * 1.2;
        sleigh.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
        sleigh.style.backgroundPositionY = `${-Math.floor(elapsed * 16) % FLIGHT_FRAMES * height}px`;

        dust += dt * 55;
        while (dust >= 1) {
          dust -= 1;
          const speck = goldDust(x + width * 0.12, y + height * 0.78, height * 0.1);
          sky.add({ ...speck, vx: rand(-50, -5), size: rand(1.5, 5.5), life: rand(0.9, 2.2) });
        }
        this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    }
  }

  /* --------------------------------------------------------- <xmas-magic> */

  const MAGIC = {
    snow: ["snow-globe", "Make it snow"],
    stars: ["gold-star", "Shooting stars"],
    gift: ["gift-box", "Open the gift"],
    bell: ["bell", "Ring the bell"],
  };

  class XmasMagic extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const type = MAGIC[this.getAttribute("type")] ? this.getAttribute("type") : "snow";
      const [file, name] = MAGIC[type];
      this.attachShadow({ mode: "open" }).innerHTML = `
        <style>
          :host { display: inline-block; width: var(--xmas-magic-size, 120px); }
          :host([hidden]) { display: none; }
          button { all: unset; box-sizing: border-box; display: block; position: relative; width: 100%; aspect-ratio: 1; cursor: pointer;
                   border-radius: 24%; -webkit-tap-highlight-color: transparent; }
          button:focus-visible { outline: 2px solid #f0c060; outline-offset: 4px; }
          button::before { content: ""; position: absolute; inset: -6%; border-radius: 50%; opacity: .5; transition: opacity .3s;
                   background: radial-gradient(closest-side, rgb(255 184 92 / .3), transparent); }
          button:hover::before { opacity: 1; }
          img { position: relative; display: block; width: 100%; height: 100%; filter: drop-shadow(0 10px 10px rgb(0 0 0 / .35));
                transition: transform .35s cubic-bezier(.2, 1.6, .4, 1); transform-origin: 50% ${type === "bell" ? "8%" : "85%"}; }
          button:hover img { transform: translateY(-4%) rotate(-3deg); }
          button:active img { transform: scale(.94); }
          .play img { animation: ${type === "bell" ? "ring 1.3s" : type === "gift" ? "pop .6s" : "shake .7s"} ease-out; }
          @keyframes ring { 0% { rotate: 0deg; } 12% { rotate: 22deg; } 30% { rotate: -18deg; } 48% { rotate: 12deg; } 66% { rotate: -7deg; } 84% { rotate: 3deg; } 100% { rotate: 0deg; } }
          @keyframes pop { 0% { scale: 1; } 20% { scale: 1.12 .8; } 48% { scale: .92 1.14; } 72% { scale: 1.04 .97; } 100% { scale: 1; } }
          @keyframes shake { 0%, 100% { rotate: 0deg; } 20% { rotate: -9deg; } 40% { rotate: 8deg; } 60% { rotate: -5deg; } 80% { rotate: 3deg; } }
          @media (prefers-reduced-motion: reduce) { img, .play img { animation: none; transition: none; } }
        </style>
        <button type="button" aria-label="${name}"><img src="${ASSETS}${file}.webp" alt="" width="440" height="440" draggable="false" /></button>`;
      this.type = type;
      this.button = this.shadowRoot.querySelector("button");
      this.button.addEventListener("click", () => this.play());
    }

    /** Runs the effect; can also be called from your own code. */
    play() {
      this.button.classList.remove("play");
      void this.button.offsetWidth; // restart the animation
      this.button.classList.add("play");
      if (calm.matches) {
        if (this.type === "bell") chime();
        return;
      }
      const box = this.getBoundingClientRect();
      EFFECTS[this.type](box.left + box.width / 2, box.top + box.height * 0.45);
    }
  }

  customElements.define("xmas-tree", XmasTree);
  customElements.define("xmas-santa", XmasSanta);
  customElements.define("xmas-magic", XmasMagic);
})();
