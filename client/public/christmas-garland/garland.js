/* <xmas-garland> : hanging Christmas garland (stars, moon, balls, bells, bulbs).
   Load with a normal <script src=".../garland.js"></script>. Do NOT import/bundle it.
   Attributes:  plain   = thin gold wire instead of the pine branch
                overlay = takes no space, hangs over whatever comes below it
   CSS vars:    --xmas-garland-size (ornament px), --xmas-garland-height, --xmas-garland-bg, --xmas-garland-z */
(function () {
  if (customElements.get('xmas-garland')) return;
  var base = new URL('assets/', document.currentScript.src).href;
  // [image, string length 0..1, glow colour]
  var ITEMS = [
    ['star', .55, '255,196,84'], ['bulb-red', .05, '255,50,50'], ['ball-red', .8], ['moon', .4, '255,196,84'],
    ['bulb-green', .05, '50,220,110'], ['bell', .85], ['bulb-warm', .1, '255,190,80'], ['ball-green', .65],
    ['snowflake', .3, '190,215,255'], ['bulb-red', .1, '255,50,50'], ['star-silver', .9, '200,215,255'],
    ['bulb-warm', .05, '255,190,80'], ['ball-gold', .5], ['bulb-green', .1, '50,220,110'], ['ball-champagne', .8]
  ];
  var css =
    ':host{display:block;position:relative;width:100%;height:var(--h);pointer-events:none;user-select:none;z-index:var(--xmas-garland-z,5);background:var(--xmas-garland-bg,transparent);' +
    '--s:var(--xmas-garland-size,50px);--h:var(--xmas-garland-height,calc(var(--s)*2.35))}' +
    ':host([overlay]){height:0}:host([hidden]){display:none}' +
    '.clip{position:absolute;inset:0 0 auto;height:calc(var(--h) + var(--s)*.3);overflow:hidden}' +
    '.top{position:absolute;inset:0 0 auto;z-index:2;height:calc(var(--s)*.86);margin-top:calc(var(--s)*-.2);background:url("' + base + 'pine.webp") 0 0/auto 100% repeat-x}' +
    ':host([plain]) .top{height:2px;margin:calc(var(--s)*.1) 0 0;background:linear-gradient(#f3d58a,#8a6220)}' +
    '.o{position:absolute;top:calc(var(--s)*.18);width:var(--s);margin-left:calc(var(--s)*-.5);transform-origin:50% 0;animation:sway var(--d) ease-in-out var(--w) infinite alternate}' +
    ':host([plain]) .o{top:calc(var(--s)*.12)}' +
    '.n{transform-origin:50% 0}' +
    '.t{width:1px;margin:0 auto;height:calc(var(--s)*.3 + (var(--h) - var(--s)*1.5)*var(--l));background:linear-gradient(#8a6a2c,#e9c777)}' +
    '.b{position:relative;width:var(--s);height:var(--s);margin-top:calc(var(--s)*-.1)}' +
    '.b img{position:relative;display:block;width:100%;height:100%}' +
    '.b i{position:absolute;inset:-22%;border-radius:50%;background:radial-gradient(closest-side,rgba(var(--g),.55),rgba(var(--g),.16) 55%,transparent);animation:glow var(--k) ease-in-out var(--w) infinite alternate}' +
    '@keyframes sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}' +
    '@keyframes glow{from{opacity:.25}to{opacity:1}}' +
    '.off *{animation-play-state:paused!important}' +
    '@media(max-width:640px){:host{--s:var(--xmas-garland-size,40px)}}' +
    '@media(prefers-reduced-motion:reduce){.o,.b i{animation:none}.b i{opacity:.7}}';

  customElements.define('xmas-garland', class extends HTMLElement {
    connectedCallback() {
      var self = this;
      if (!this.shadowRoot) {
        this.setAttribute('aria-hidden', 'true');
        this.attachShadow({ mode: 'open' }).innerHTML = '<style>' + css + '</style><div class="clip"><div class="row"></div><div class="top"></div></div>';
      }
      this._clip = this.shadowRoot.querySelector('.clip');
      this._row = this.shadowRoot.querySelector('.row');
      this._ro = new ResizeObserver(function () { self._build(); });
      this._ro.observe(this._clip);
      this._io = new IntersectionObserver(function (e) { self._clip.classList.toggle('off', !e[e.length - 1].isIntersecting); });
      this._io.observe(this._clip);
      this._move = function (e) { self._nudge(e); };
      window.addEventListener('pointermove', this._move, { passive: true });
    }
    disconnectedCallback() {
      this._ro.disconnect(); this._io.disconnect();
      window.removeEventListener('pointermove', this._move);
    }
    _build() {
      var w = this._clip.clientWidth, s = parseFloat(getComputedStyle(this.shadowRoot.querySelector('.top')).getPropertyValue('--s')) || 50;
      var n = Math.max(3, Math.round(w / (s * 1.55)));
      if (!w || n === this._n) return;
      this._n = n;
      for (var h = '', i = 0; i < n; i++) {
        var o = ITEMS[i % ITEMS.length];
        h += '<div class="o" style="left:' + ((i + .5) / n * 100).toFixed(3) + '%;--l:' + o[1] + ';--d:' + (2.4 + i * 7 % 5 * .28).toFixed(2) + 's;--w:-' + (i * 1.37 % 5).toFixed(2) + 's;--k:' + (1.1 + i * 3 % 4 * .35).toFixed(2) + 's' + (o[2] ? ';--g:' + o[2] : '') + '">' +
          '<div class="n"><div class="t"></div><div class="b">' + (o[2] ? '<i></i>' : '') + '<img alt="" draggable="false" src="' + base + o[0] + '.webp"></div></div></div>';
      }
      this._row.innerHTML = h;
    }
    // ornaments swing when the mouse brushes past them
    _nudge(e) {
      var x0 = this._x, r = this._clip.getBoundingClientRect();
      this._x = e.clientX;
      if (x0 == null || e.clientY < r.top || e.clientY > r.bottom || !this._n) return;
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      var dx = e.clientX - x0, step = r.width / this._n, i = Math.floor((e.clientX - r.left) / step), el = this._row.children[i];
      if (!el || Math.abs(dx) < 2 || Math.abs(e.clientX - r.left - (i + .5) * step) > step * .4) return;
      var n = el.firstChild;
      if (n.getAnimations().length) return;
      var a = Math.max(-20, Math.min(20, -dx * 1.5));
      n.animate([1, -.7, .45, -.25, .1, 0].reduce(function (f, k) { f.push({ transform: 'rotate(' + a * k + 'deg)', easing: 'ease-in-out' }); return f; }, [{ transform: 'rotate(0)', easing: 'ease-out' }]), 2200);
    }
  });
})();
