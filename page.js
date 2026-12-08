// The page: living scenes, the pickers, the pen of monsters and the climb with the Ember.
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v * 255)).join(',')},${a})`;
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = s => s[0].toUpperCase() + s.slice(1);
const mouse = { x: innerWidth * .6, y: innerHeight * .6, on: false };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });

/* ---------------------------------------------------------------- scenes
   The painting, with its fires moving, its near parts sliding over its far parts, fog, and your lantern.
   Without WebGL the painting itself stays, as the div's background. */
const SCENES = {
  // fires: x, y in the painting (0 to 1, from the top left) and size
  gate: { img: 'gate', depth: 'depth', focus: .3, wide: .5, fog: [.22, .34, .72, .3], water: 0,
    fires: [[.085, .545, 1], [.205, .35, .42], [.398, .365, .48], [.619, .425, .36], [.405, .655, .42], [.613, .65, .42], [.918, .655, .42]] },
  drowned: { img: 'drowned', focus: .54, wide: .5, fog: [.12, .5, .5, .22], water: .66, fires: [[.58, .6, .22]] },
  ember: { img: 'ember', focus: .505, wide: .505, fog: [.6, .14, .04, .26], water: 0,
    fires: [[.505, .57, .7], [.075, .74, .4], [.2, .83, .5], [.37, .74, .3], [.65, .74, .3], [.82, .79, .4], [.92, .66, .35], [.045, .9, .5]] },
};
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D img,dep;uniform vec2 scale,off,look,lamp;uniform float t,asp,hasDep,water;uniform vec4 fog;uniform vec3 fire[8];
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
void main(){
 vec2 q=vec2(v.x,1.-v.y),u=q*scale+off;
 float d=hasDep>.5?texture2D(dep,u).r:smoothstep(.3,1.,u.y)*.6+abs(u.x-.5)*.5;
 u-=look*(d-.3)*.03;
 if(hasDep>.5){d=texture2D(dep,u).r;}
 if(water>0.&&u.y>water){float k=(u.y-water)/(1.-water);u.x+=sin(u.y*150./(1.+k*2.)-t*1.5+n(u*9.)*5.)*.0022*(.4+k);u.y+=sin(u.x*36.+t)*.0012;}
 float glow=0.;
 for(int i=0;i<8;i++){vec3 f=fire[i];if(f.z<=0.)continue;
  vec2 r=(u-f.xy)*vec2(1.78,1.);float s=f.z;
  float body=smoothstep(.085*s,0.,length(r*vec2(1.6,.8)+vec2(0.,.02*s)));
  u.x+=body*(n(vec2(u.x*50.,u.y*34.+t*5.+f.x*90.))-.5)*.013*s;
  u.y+=body*(n(vec2(u.x*44.+9.,u.y*26.+t*6.))-.5)*.02*s;
  float fl=fbm(vec2(t*3.2+f.x*70.,f.y*31.))-.42;
  glow+=fl*exp(-dot(r,r)/(.045*s*s+.004))*1.5;}
 vec3 c=texture2D(img,u).rgb;
 float warm=smoothstep(-.05,.35,c.r-c.b);
 c*=1.+glow*(.45+warm);
 float m=fbm(vec2(u.x*3.-t*.035,u.y*5.+t*.012))*fbm(vec2(u.x*5.+t*.05,u.y*3.));
 c+=fog.rgb*fog.a*m*(1.-d)*smoothstep(.15,.7,u.y)*1.5;
 vec2 l=(q-lamp)*vec2(asp,1.);float li=exp(-dot(l,l)*13.)*(.92+.08*sin(t*1.6)+.12*(fbm(vec2(t*4.,2.))-.5));
 c+=c*vec3(1.5,1.06,.6)*li*1.5+vec3(.05,.027,.009)*li;
 vec2 e=q-.5;c*=1.-dot(e,e)*.55;
 gl_FragColor=vec4(c,1.);}`;

function scene(el) {
  const S = SCENES[el.dataset.scene], cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'p');
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = Object.fromEntries(['scale', 'off', 'look', 'lamp', 't', 'asp'].map(n => [n, U(n)]));
  const load = (name, unit) => new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      ok(im);
    };
    im.onerror = no;
    im.src = `img/${name}.webp`;
  });
  Promise.all([load(S.img, 0), S.depth && load(S.depth, 1)]).then(([im]) => {
    gl.uniform1i(U('img'), 0);
    gl.uniform1i(U('dep'), S.depth ? 1 : 0);
    gl.uniform1f(U('hasDep'), S.depth ? 1 : 0);
    gl.uniform1f(U('water'), S.water);
    gl.uniform4fv(U('fog'), S.fog);
    gl.uniform3fv(U('fire'), [...S.fires, ...Array(8 - S.fires.length).fill([0, 0, 0])].flat());
    let seen = true, lx = .6, ly = .6, px = 0, py = 0;
    const draw = now => {
      const r = el.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1600 / r.width, 1.5);
      const w = Math.round(r.width * k), h = Math.round(r.height * k);
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      const box = r.width / r.height, pic = im.width / im.height, Z = .95; // a little room for the parallax
      const sx = Z * Math.min(1, box / pic), sy = Z * Math.min(1, pic / box), fx = box < 1 ? S.focus : S.wide;
      gl.uniform2f(u.scale, sx, sy);
      gl.uniform2f(u.off, Math.max(.02, Math.min(.98 - sx, fx - sx / 2)), (1 - sy) / 2);
      // until a pointer shows up, the lantern wanders
      const T = now / 1000, mx = mouse.on ? (mouse.x - r.left) / r.width : .5 + .22 * Math.sin(T * .3), my = mouse.on ? (mouse.y - r.top) / r.height : .68 + .08 * Math.sin(T * .47);
      lx += (mx - lx) * .12; ly += (my - ly) * .12;
      px += ((mx - .5) * 2 - px) * .05; py += ((Math.max(-.2, Math.min(1.2, my)) - .5) * 1.1 - py) * .05;
      gl.uniform2f(u.lamp, lx, ly);
      gl.uniform2f(u.look, calm ? 0 : px, calm ? 0 : py);
      gl.uniform1f(u.t, calm ? 4 : T % 2000);
      gl.uniform1f(u.asp, box);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const near = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; });
    near.observe(el);
    const loop = now => { if (seen) draw(now); requestAnimationFrame(loop); };
    draw(performance.now());
    el.append(cv);
    requestAnimationFrame(loop);
  }).catch(() => {});
}
document.querySelectorAll('[data-scene]').forEach(scene);

/* ---------------------------------------------------------------- depth, in the top bar */
const floors = [...document.querySelectorAll('[data-depth]')];
function readDepth() {
  const mid = innerHeight * .5;
  let at = floors[0];
  for (const f of floors) if (f.getBoundingClientRect().top <= mid) at = f;
  if ($('depth').textContent !== at.dataset.depth) $('depth').textContent = at.dataset.depth;
  return at.dataset.depth;
}
addEventListener('scroll', readDepth, { passive: true });
readDepth();

/* ---------------------------------------------------------------- kin */
const TRAITS = { // from docs/design/kin.md
  hearth: 'Carries a hand lantern and one extra healing potion. A good first hero, and a good Cinderwright.',
  stone: 'Glows from quartz veins that pulse when hit. One more armor, and eyes that reach a tile farther into the dark.',
  moth: 'Lit by the dust on its wings. Steps faster than anyone, and takes more from every flame it meets.',
  ash: 'Lit by the cracks in its skin, which flare with every spell. Cannot be set on fire. Can do it to others.',
  gloam: 'Two violet points in a hood, and nearly nothing else. Stealth comes with the kin.',
  wick: 'The flame is its head. It lights the room for the monsters too, and every 800 turns it loses a little health for good.',
};
$('kins').innerHTML = GAME.kin.map(k => `<button type="button" data-k="${k.k}" style="--c:${rgb(k.c)}" aria-pressed="false" aria-label="${k.name}"><img src="img/kin_${k.k}.webp" alt=""><span>${k.name}</span></button>`).join('');
function showKin(key) {
  const k = GAME.kin.find(x => x.k === key);
  for (const b of $('kins').children) b.setAttribute('aria-pressed', b.dataset.k === key);
  $('kblurb').textContent = k.blurb;
  $('ktrait').textContent = TRAITS[key];
}
$('kins').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showKin(b.dataset.k); });
showKin('wick');

/* ---------------------------------------------------------------- monsters in the dark */
{
  const cv = $('pen'), c = cv.getContext('2d'), sheet = new Image(), rock = new Image(), M = GAME.mons.filter(m => m.k !== 'mini' && m.k !== 'mimic');
  const order = ['Shallows', 'Galleries', 'Sunken halls', 'The Deep'];
  M.push(...GAME.mons.filter(m => m.k === 'mimic' || m.k === 'mini'));
  const rank = m => (m.unique ? 4 : Math.max(0, order.indexOf(m.band)));
  M.sort((a, b) => rank(a) - rank(b) || a.hp - b.hp);
  let W = 0, H = 0, S = 64, spots = [], lamp = { x: 0, y: 0 }, goal = null, cur = -1, seen = false, held = false;
  const hash = i => { const v = Math.sin(i * 127.1 + 3) * 43758.5453; return v - Math.floor(v); };
  const art = new Map(); // a monster's sprite, tinted if it is a unique
  function sprite(m) {
    if (art.has(m.k)) return art.get(m.k);
    const s = document.createElement('canvas');
    s.width = s.height = 16;
    const x = s.getContext('2d');
    x.drawImage(sheet, m.at * 16, 0, 16, 16, 0, 0, 16, 16);
    if (m.tint) { x.globalCompositeOperation = 'multiply'; x.fillStyle = rgb(m.tint); x.fillRect(0, 0, 16, 16); x.globalCompositeOperation = 'destination-in'; x.drawImage(sheet, m.at * 16, 0, 16, 16, 0, 0, 16, 16); }
    art.set(m.k, s);
    return s;
  }
  const buf = document.createElement('canvas'), b = buf.getContext('2d');
  function layout() {
    W = cv.clientWidth;
    const cols = W < 520 ? 5 : W < 900 ? 8 : 11, rows = Math.ceil(M.length / cols), cw = W / cols;
    S = Math.max(3, Math.min(6, Math.floor(cw * .78 / 16))) * 16;
    const ch = Math.max(S * 1.45, W < 520 ? 80 : 130);
    H = Math.round(rows * ch + 30);
    cv.style.height = H + 'px';
    const k = Math.min(devicePixelRatio || 1, 2);
    cv.width = buf.width = Math.round(W * k); cv.height = buf.height = Math.round(H * k);
    for (const x of [c, b]) { x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingEnabled = false; }
    spots = M.map((m, i) => {
      const row = Math.floor(i / cols), n = row === rows - 1 ? M.length - row * cols : cols;
      return { m, x: Math.round((i % cols + .5) * cw + (cols - n) * cw / 2 + (hash(i) - .5) * cw * .16), y: Math.round((row + .5) * ch + 15 + (hash(i + 50) - .5) * ch * .2), s: hash(i + 9) * 99 };
    });
    if (cur < 0) { const i = M.findIndex(m => m.k === 'drake'); lamp = { x: spots[i].x - 20, y: spots[i].y }; goal = { ...lamp }; show(i); }
  }
  function show(i) {
    if (i === cur) return;
    cur = i;
    const m = M[i];
    $('mname').textContent = cap(m.name);
    $('mname').style.color = rgb(m.c.map(v => .45 + v * .55));
    $('mblurb').textContent = m.blurb || 'What is left when an ooze dies. There are always two.';
    $('mstat').textContent = `${m.hp} health, hits for ${m.dmg[0] === m.dmg[1] ? m.dmg[0] : m.dmg.join(' to ')}${m.unique ? '. There is only one' : ''}.`;
  }
  const glow = (x, X, Y, R, col, a) => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, rgb(col, a)); g.addColorStop(.45, rgb(col, a * .32)); g.addColorStop(1, rgb(col, 0)); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); };
  function draw(now) {
    const T = calm ? 3 : now / 1000, px = S / 16, R = Math.max(150, S * 2.7);
    lamp.x += (goal.x - lamp.x) * .14; lamp.y += (goal.y - lamp.y) * .14;
    // sprites, then the light laid over them
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, W, H);
    const bob = s => (Math.floor(T * 1.6 + s.s) % 2) * px;
    for (const s of spots) { b.fillStyle = 'rgba(0,0,0,.6)'; b.fillRect(s.x - 5 * px, s.y + 7 * px, 10 * px, 2 * px); b.drawImage(sprite(s.m), s.x - S / 2, s.y - S / 2 - bob(s), S, S); }
    const fl = 1 + .04 * Math.sin(T * 7) + .03 * Math.sin(T * 17.3);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#030308';
    c.fillRect(0, 0, W, H);
    // light: lantern and creature glows as a mask for the sprites
    for (let i = 0; i < 2; i++) glow(c, lamp.x, lamp.y, R * fl * (1.25 - i * .4), [1, .86, .62], 1);
    c.globalCompositeOperation = 'lighter';
    for (const s of spots) glow(c, s.x, s.y, S * 1.15, s.m.c.map(v => .25 + v * .75), (.42 + .12 * Math.sin(T * 1.7 + s.s)) * (s.m.unique ? 1.2 : 1));
    c.globalCompositeOperation = 'multiply';
    b.globalCompositeOperation = 'destination-over';
    if (rock.complete && rock.naturalWidth) { const k = Math.max(W / rock.width, H / rock.height); b.drawImage(rock, (W - rock.width * k) / 2, H - rock.height * k, rock.width * k, rock.height * k); }
    b.fillStyle = '#17130f';
    b.fillRect(0, 0, W, H);
    c.drawImage(buf, 0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    for (const s of spots) {
      const a = .55 + .35 * Math.sin(T * 2.1 + s.s), y = s.y - S / 2 - bob(s);
      for (const [gx, gy, col] of s.m.glints) { c.globalAlpha = Math.max(.35, a); c.fillStyle = col; c.fillRect(s.x - S / 2 + gx * px, y + gy * px, px, px); }
      c.globalAlpha = 1;
      glow(c, s.x - S / 2 + s.m.ox * px, y + s.m.oy * px, S * .55, s.m.c, .2 * a);
    }
    glow(c, lamp.x, lamp.y, 46, [1, .7, .35], .5 * fl);
    c.fillStyle = '#fff0c0';
    c.fillRect(lamp.x - 3, lamp.y - 3, 6, 6);
    c.globalCompositeOperation = 'source-over';
  }
  const aim = e => {
    const r = cv.getBoundingClientRect();
    goal = { x: e.clientX - r.left, y: e.clientY - r.top };
    let best = 0, bd = 1e9;
    spots.forEach((s, i) => { const d = Math.hypot(s.x - goal.x, s.y - goal.y); if (d < bd) { bd = d; best = i; } });
    show(best);
  };
  cv.addEventListener('pointermove', aim);
  cv.addEventListener('pointerdown', aim);
  const step = d => { const i = (cur + d + M.length) % M.length; show(i); goal = { x: spots[i].x - S * .3, y: spots[i].y + S * .1 }; };
  $('mprev').addEventListener('click', () => step(-1));
  $('mnext').addEventListener('click', () => step(1));
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d); } });
  sheet.onload = () => {
    const sizes = new ResizeObserver(() => { if (cv.clientWidth !== W) { const at = cur; layout(); if (at >= 0) { goal = { x: spots[at].x - 20, y: spots[at].y }; lamp = { ...goal }; } draw(performance.now()); } });
    layout(); draw(performance.now()); sizes.observe(cv);
    const near = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }); near.observe(cv);
    const loop = now => { if (seen) draw(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  };
  sheet.src = 'img/monsters.png';
  rock.src = 'img/cavern.webp';
}

/* ---------------------------------------------------------------- relics, rolled as Gen.RollGear does */
let lastW = null;
function roll(first) {
  const w = first ? GAME.weapons.find(x => x.k === 'stormmaul') : pick(GAME.weapons.filter(x => x !== lastW));
  lastW = w;
  const a = first ? 'searing' : pick(w.brands);
  const clash = { whisper: 'thunder', thunder: 'whisper' };
  const b = first ? 'hunger' : pick(w.brands.filter(x => x !== a && x !== clash[a]));
  const hone = 1 + Math.floor(Math.random() * 3), name = first ? 'Cinderwake' : pick(GAME.prefix) + pick(GAME.suffix);
  $('rname').textContent = name;
  $('rbase').textContent = `${cap(w.name)} +${hone}. Damage ${w.dmg[0] + hone} to ${w.dmg[1] + hone}.`;
  $('rp1').textContent = GAME.brands[a].text;
  $('rp2').textContent = GAME.brands[b].text;
  $('rc').textContent = pick(GAME.catches);
  $('loot').style.setProperty('--g', rgb(GAME.brands[a].c));
  const im = $('rimg');
  im.src = `img/w_${w.k}.webp`;
  im.alt = cap(w.name);
  if (!first && !calm) im.animate([{ transform: 'translateY(-40px) rotate(-9deg) scale(1.12)', opacity: 0, filter: 'brightness(5)' }, { transform: 'none', opacity: 1, filter: 'brightness(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)' });
}
$('roll').addEventListener('click', () => roll());
roll(true);

/* ---------------------------------------------------------------- marks: three offers, as at levels 4, 8 and 12 */
let taken = [];
function offer() {
  const left = GAME.marks.filter(m => !taken.includes(m) && !(m.k === 'scar' && taken.length)), three = [];
  while (three.length < 3) three.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  $('cards').innerHTML = three.map(m => `<button type="button" class="stone" data-k="${m.k}"><img src="img/m_${m.k}.webp" alt=""><h3>${m.name}</h3><p class="g">${m.gift}</p><p class="c">${m.price}</p></button>`).join('');
}
$('cards').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (taken.length === 3) taken = [];
  taken.push(GAME.marks.find(m => m.k === b.dataset.k));
  const done = taken.length === 3;
  const names = document.createElement('b');
  names.textContent = taken.map(m => m.name).join(', ');
  $('took').replaceChildren('You carry ', names, done ? '. That is all three. Whatever you have become, it goes down the stairs now.' : `. The next offer comes at level ${taken.length === 1 ? 8 : 12}.`);
  offer();
  $('cards').children[0].focus({ preventScroll: true });
});
offer();
$('patrons').innerHTML = GAME.patrons.map(p => `<div><img src="img/p_${p.k}.webp" alt=""><h3>${cap(p.name)}</h3><p>${p.flavor}</p></div>`).join('');

/* ---------------------------------------------------------------- screenshots */
const shots = $('shots'), turn = d => shots.scrollTo({ left: (Math.round(shots.scrollLeft / shots.clientWidth) + d + shots.children.length) % shots.children.length * (shots.clientWidth + 20), behavior: calm ? 'auto' : 'smooth' });
$('sprev').addEventListener('click', () => turn(-1));
$('snext').addEventListener('click', () => turn(1));
shots.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); turn(d); } });

/* ---------------------------------------------------------------- the climb: take the Ember, outrun the dark to the gate */
let carry = null;
const night = $('night');
night.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 61.8) % 96 + 1}%;top:${70 + (i * 37) % 240}px;--e:${['#ff5030', '#c8d4ff', '#f0d040', '#e0b0ff', '#ff7a40', '#a0ffff'][i % 6]}"></i>`).join('');
const say = (text, acts) => {
  $('rmsg').textContent = text;
  $('racts').replaceChildren(...acts.map(([label, go]) => {
    const b = document.createElement(typeof go === 'string' ? 'a' : 'button');
    b.className = 'btn';
    b.textContent = label;
    if (typeof go === 'string') b.href = go; else b.addEventListener('click', go);
    return b;
  }));
  $('run').classList.add('on');
};
function stop() { carry = null; document.body.classList.remove('carry'); $('run').classList.remove('on'); }
function take() {
  document.body.classList.add('carry');
  // y: the top of the dark, in page pixels. It starts under you and climbs the page in about 16 seconds.
  carry = { y: scrollY + innerHeight * 1.25, last: performance.now(), wait: 2.2, speed: document.documentElement.scrollHeight / 16 };
  say('You have the Last Ember. Everything is awake. Scroll up to the gate!', [['Drop it', stop]]);
  if (!calm) document.querySelector('main').animate([0, -9, 8, -6, 5, -3, 0].map(x => ({ transform: `translate(${x}px,${-x / 2}px)` })), { duration: 500 });
  requestAnimationFrame(chase);
}
function chase(now) {
  if (!carry) return;
  const dt = Math.min(.1, (now - carry.last) / 1000);
  carry.last = now;
  if (carry.wait > 0) carry.wait -= dt;
  else if (!calm) carry.y = Math.min(carry.y - carry.speed * dt, scrollY + innerHeight * 1.5); // never hopelessly far behind
  const top = carry.y - scrollY;
  night.style.transform = `translateY(${Math.max(0, Math.min(innerHeight, top))}px)`;
  if (scrollY < innerHeight * .15) {
    stop();
    say('You carried it out. In the real dungeon they hit back.', [['Download', '#get'], ['Close', stop]]);
    return;
  }
  if (top < innerHeight * .12) {
    const where = readDepth().toLowerCase();
    stop();
    say(`The dark caught you at ${where}. One life per run.`, [['Try again', () => { stop(); $('ember').scrollIntoView(); }], ['Close', stop]]);
    return;
  }
  requestAnimationFrame(chase);
}
$('take').addEventListener('click', take);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('run').classList.contains('on')) stop(); });

/* ---------------------------------------------------------------- embers in the air, more of them the deeper you are */
if (!calm) {
  const cv = $('sparks'), c = cv.getContext('2d'), P = [];
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  addEventListener('resize', size);
  size();
  const loop = now => {
    const deep = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const want = document.hidden ? 0 : carry ? 110 : 16 + 44 * deep * deep;
    if (P.length < want) P.push({ x: Math.random() * innerWidth, y: innerHeight + 6, v: .35 + Math.random() * (carry ? 3 : 1), s: Math.random() < .25 ? 3 : 2, p: Math.random() * 9 });
    c.clearRect(0, 0, cv.width, cv.height);
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i];
      q.y -= q.v;
      q.x += Math.sin(now / 900 + q.p) * .4;
      const life = q.y / innerHeight;
      if (life < .12) { P.splice(i, 1); continue; }
      c.globalAlpha = Math.min(1, (life - .12) * 1.5) * (.45 + .45 * Math.sin(now / 160 + q.p * 7));
      c.fillStyle = life > .7 ? '#ffd27a' : life > .4 ? '#ff8a2a' : '#c23a18';
      c.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------------------------------------------------------------- downloads: point at the newest build's own files.
   If GitHub does not answer, the buttons open the releases page. */
fetch('https://api.github.com/repos/brandonfredericksen/wow-crawl-releases/releases?per_page=10').then(r => (r.ok ? r.json() : [])).then(list => {
  for (const [name, sel] of [['wow-crawl-setup.exe', '.dl'], ['wow-crawl.love', '.dl-love']]) {
    for (const rel of list) {
      const a = !rel.draft && rel.assets.find(x => x.name === name);
      if (a && a.browser_download_url.startsWith('https://github.com/brandonfredericksen/wow-crawl-releases/')) { document.querySelectorAll(sel).forEach(el => { el.href = a.browser_download_url; }); break; }
    }
  }
}).catch(() => {});
}
