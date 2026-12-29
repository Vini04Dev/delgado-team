/* Faixa em 3D. A cada graduação ela cruza a tela e muda de forma (laço, amarrada com nó, enrolada),
   enquanto a cor nova se espalha fio a fio pelo tecido. */
import * as THREE from '../vendor/three.min.js';
const secao = document.querySelector('.faixas'),
  trilho = secao.querySelector('.faixas-trilho'),
  palco = secao.querySelector('.faixas-palco'),
  canvas = secao.querySelector('canvas');
const itens = [...secao.querySelectorAll('.faixas-textos li')],
  botoes = [...secao.querySelectorAll('.faixas-cores button')],
  calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CORES = ['#f1efe9', '#1450a8', '#63308f', '#64391f', '#0c0c0e'],
  PONTAS = ['#141416', '#141416', '#141416', '#141416', '#c8101d'],
  FUNDOS = ['#cfcfd5', '#e9ecf1', '#eeeaf2', '#f0ebe7', '#ededef'].map(c => new THREE.Color(c));

/* ---------- tecido: gomos macios entre as costuras, algodão e franzido ---------- */
function tecido() {
  const n = 1024,
    alt = new Float32Array(n * n),
    gomos = 8,
    rnd = new Float32Array(8192).map(() => Math.random()),
    acaso = (a, b) => rnd[(((a * 73 + b * 2179) % 8192) + 8192) % 8192];
  // ruído suave que se repete na borda da textura
  const nuvem = (x, y, k) => {
    const X = (x / n) * k,
      Y = (y / n) * k,
      i = Math.floor(X),
      j = Math.floor(Y),
      s = v => v * v * (3 - 2 * v),
      a = s(X - i),
      b = s(Y - j),
      r = (p, q) => acaso((p % k) + k * 7, (q % k) + k * 3);
    return (r(i, j) * (1 - a) + r(i + 1, j) * a) * (1 - b) + (r(i, j + 1) * (1 - a) + r(i + 1, j + 1) * a) * b;
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i / n) * gomos,
        f = u % 1,
        d = Math.min(f, 1 - f),
        coluna = Math.floor(u),
        costura = Math.floor(u + 0.5) % gomos;
      const gomo = Math.pow(Math.sin(Math.PI * f), 0.42),
        franzido = (nuvem(j * 1.0, coluna * 97, 48) - 0.5) * 0.2 * Math.exp(-d * 5) + (nuvem(i, j, 10) - 0.5) * 0.1;
      const pontoY = ((j / 1024) * 26 + costura * 0.37) % 1,
        ponto = Math.exp(-((d / 0.035) ** 2)) * (pontoY > 0.18 ? 0.13 : 0);
      const trama = Math.sin(((i + j) / n) * Math.PI * 2 * 88) * 0.022 + (nuvem(i, j, 128) - 0.5) * 0.11 + (nuvem(i, j, 256) - 0.5) * 0.1;
      alt[j * n + i] = gomo * 0.62 + franzido + ponto + trama + 0.1;
    }
  const mapa = pinta => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      im = x.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = (j * n + i) * 4,
          v = pinta(i, j);
        im.data[k] = v[0];
        im.data[k + 1] = v[1];
        im.data[k + 2] = v[2];
        im.data[k + 3] = 255;
      }
    x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 16;
    t.flipY = false;
    return t;
  };
  const a = (i, j) => alt[((j + n) % n) * n + ((i + n) % n)];
  return {
    altura: mapa((i, j) => [a(i, j) * 255, (nuvem(i, j, 200) * 0.6 + nuvem(i, j, 90) * 0.4) * 255, 0]),
    normal: mapa((i, j) => {
      const x = (a(i - 2, j) - a(i + 2, j)) * 5,
        y = (a(i, j - 2) - a(i, j + 2)) * 5,
        l = Math.hypot(x, y, 1);
      return [((x / l) * 0.5 + 0.5) * 255, ((y / l) * 0.5 + 0.5) * 255, ((1 / l) * 0.5 + 0.5) * 255];
    })
  };
}

/* ---------- formas ----------
   Cada forma é uma linha com a direção da largura em cada ponto. Entre duas formas, o que se mistura é a
   curvatura, não a posição: a faixa enrola e desenrola como pano, sem esticar. */
const V = THREE.Vector3,
  LARG = 0.38,
  ESP = 0.058,
  NS = 420,
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1);
const passo = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const escada = (lista, x) => {
  let k = 1;
  while (k < lista.length - 1 && lista[k][0] < x) k++;
  const p = lista[k - 1],
    q = lista[k];
  return p[1] + (q[1] - p[1]) * passo(p[0], q[0], x);
};
function forma(pontos, largura, n = NS) {
  const c = new THREE.CatmullRomCurve3(
    pontos.map(p => new V(...p)),
    false,
    'centripetal'
  );
  c.arcLengthDivisions = 1200;
  const P = c.getSpacedPoints(n),
    W = [],
    q = [],
    T = new V(),
    N = new V(),
    m = new THREE.Matrix4();
  for (let i = 0; i <= n; i++) {
    T.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize();
    const w = largura(i / n, T, P[i]);
    w.addScaledVector(T, -w.dot(T)).normalize();
    N.crossVectors(w, T);
    W.push(w);
    q.push(new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(w, T, N)));
  }
  return { P, W, q, total: c.getLength() };
}
// largura no plano da tela (de frente) ou em pé, conforme o ângulo
const inclinada = graus => (u, T) => {
  const n = new V().crossVectors(Z, T).normalize(),
    f = (escada(graus, u) * Math.PI) / 180,
    w = Z.clone().addScaledVector(T, -T.z).normalize();
  return w.multiplyScalar(Math.cos(f)).addScaledVector(n, Math.sin(f));
};
const LACO = forma(
  [
    [-0.98, -1.62, -0.05],
    [-0.62, -1.27, -0.09],
    [-0.2, -0.82, -0.14],
    [0.32, -0.3, -0.17],
    [0.7, 0.3, -0.08],
    [0.82, 0.86, 0],
    [0.62, 1.34, 0.04],
    [0.16, 1.62, 0.06],
    [-0.3, 1.56, 0.07],
    [-0.46, 1.22, 0.08],
    [-0.26, 0.72, 0.1],
    [0.06, 0.16, 0.15],
    [0.36, -0.36, 0.18],
    [0.58, -0.86, 0.13],
    [0.5, -1.26, 0.08],
    [0.14, -1.76, 0.04]
  ],
  inclinada([
    [0, 90],
    [0.22, 84],
    [0.33, 58],
    [0.47, 12],
    [0.56, -20],
    [0.66, -62],
    [0.76, -82],
    [1, -90]
  ])
);
const AMARRADA = forma(
  [
    [1.2, -0.72, 0.74],
    [0.78, -0.43, 0.75],
    [0.34, -0.17, 0.7],
    [0, 0.0, 0.56],
    [-0.36, 0.08, 0.5],
    [-0.8, 0.12, 0.3],
    [-1.06, 0.14, -0.06],
    [-0.84, 0.17, -0.46],
    [-0.36, 0.19, -0.64],
    [0.0, 0.2, -0.67],
    [0.36, 0.19, -0.64],
    [0.84, 0.17, -0.46],
    [1.06, 0.14, -0.06],
    [0.8, 0.11, 0.32],
    [0.38, 0.05, 0.56],
    [0, -0.02, 0.7],
    [-0.34, -0.17, 0.77],
    [-0.78, -0.43, 0.77],
    [-1.2, -0.72, 0.74]
  ],
  () => Y.clone()
);
const ENROLADA = (() => {
  const pts = [
      [1.5, -0.58, 0.0],
      [1.1, -0.62, 0],
      [0.7, -0.62, 0],
      [0.3, -0.6, 0]
    ],
    r0 = 0.6,
    pitch = 0.084;
  for (let a = 0; ; a += Math.PI / 8) {
    const r = r0 - (pitch * a) / (Math.PI * 2);
    if (r < 0.13) break;
    pts.push([-Math.sin(a) * r, -Math.cos(a) * r, 0]);
  }
  return forma(pts, () => Z.clone());
})();
const FORMAS = [LACO, AMARRADA, ENROLADA, LACO, AMARRADA];
const VISTAS = [
  // rotação x, y, z · escala · deslocamento vertical · escala no celular
  { r: [0.04, 0.38, 0], e: 0.66, y: -0.05, m: 0.43 },
  { r: [0.36, -0.12, 0.02], e: 0.9, y: -0.02, m: 0.46 },
  { r: [0.3, 0.62, 0.04], e: 1.2, y: 0.05, m: 0.5 },
  { r: [0.04, 0.38, 0], e: 0.66, y: -0.05, m: 0.43 },
  { r: [0.36, -0.12, 0.02], e: 0.9, y: -0.02, m: 0.46 }
];
// curvatura trecho a trecho, a partir do meio da faixa
const MEIO = NS / 2,
  Q = THREE.Quaternion;
const log = q => {
  const s = q.w < 0 ? -1 : 1,
    l = Math.hypot(q.x, q.y, q.z),
    a = 2 * Math.atan2(l, q.w * s),
    k = l > 1e-9 ? (a / l) * s : 0;
  return new V(q.x * k, q.y * k, q.z * k);
};
const _d = new Q(),
  exp = (v, f) => {
    const a = v.length();
    return a < 1e-9 ? _d.identity() : _d.setFromAxisAngle(_e.copy(v).multiplyScalar(f / a), a);
  },
  _e = new V();
function integrar(curv, ds, raiz, P, q) {
  q[MEIO].copy(raiz);
  P[MEIO].set(0, 0, 0);
  const a = new V(),
    b = new V();
  for (const s of [1, -1])
    for (let i = MEIO; s > 0 ? i < NS : i > 0; i += s) {
      const j = s > 0 ? i : i - 1;
      a.copy(curv[j]);
      const d = exp(a, 1);
      if (s < 0) d.invert();
      q[i + s].copy(q[i]).multiply(d);
      a.set(0, 1, 0).applyQuaternion(q[i]);
      b.set(0, 1, 0).applyQuaternion(q[i + s]);
      a.add(b).normalize();
      P[i + s].copy(P[i]).addScaledVector(a, ds * s);
    }
  const m = new V();
  for (const p of P) m.add(p);
  m.multiplyScalar(1 / (NS + 1));
  for (const p of P) p.sub(m);
}
const lista = n => Array.from({ length: n + 1 }, () => new V());
for (const f of new Set(FORMAS)) {
  f.curv = f.q.slice(0, -1).map((q, i) =>
    log(
      q
        .clone()
        .invert()
        .multiply(f.q[i + 1])
    )
  );
  f.ds = f.total / NS;
  f.centro = new V();
  for (const p of f.P) f.centro.add(p);
  f.centro.multiplyScalar(1 / (NS + 1));
  const R = lista(NS),
    qs = f.q.map(q => q.clone());
  integrar(f.curv, f.ds, f.q[MEIO], R, qs);
  f.erro = R.map((r, i) => f.P[i].clone().sub(f.centro).sub(r));
}
const curvaAtual = lista(NS - 1),
  qAtual = Array.from({ length: NS + 1 }, () => new Q()),
  PM = lista(NS),
  WM = lista(NS),
  raiz = new Q(),
  centroM = new V();
function misturar(A, B, k) {
  if (A === B || k <= 0 || k >= 1) {
    const f = k >= 1 ? B : A;
    for (let i = 0; i <= NS; i++) {
      PM[i].copy(f.P[i]);
      WM[i].copy(f.W[i]);
    }
    return;
  }
  for (let i = 0; i < NS; i++) curvaAtual[i].lerpVectors(A.curv[i], B.curv[i], k);
  integrar(curvaAtual, A.ds + (B.ds - A.ds) * k, raiz.slerpQuaternions(A.q[MEIO], B.q[MEIO], k), PM, qAtual);
  centroM.lerpVectors(A.centro, B.centro, k);
  for (let i = 0; i <= NS; i++) {
    PM[i]
      .addScaledVector(A.erro[i], 1 - k)
      .addScaledVector(B.erro[i], k)
      .add(centroM);
    WM[i].set(1, 0, 0).applyQuaternion(qAtual[i]);
  }
}
/* nó: a tira que dá volta no cruzamento; ela aparece se enrolando */
const NN = 150,
  NO = (() => {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const u = i / 30,
        a = -0.5 + u * Math.PI * 2 * 1.62,
        ex = v => Math.sign(v) * Math.pow(Math.abs(v), 0.72),
        g = 1 + u * 0.16;
      pts.push([-0.1 + u * 0.19 + Math.cos(a) * 0.05, -0.05 + ex(Math.sin(a)) * 0.245 * g, 0.64 - ex(Math.cos(a)) * 0.185 * g]);
    }
    return forma(pts, u => new V(1, -0.5 + u * 0.95, 0), NN);
  })();

const perfil = (() => {
  const r = [],
    e = ESP / 2,
    l = LARG / 2 - e,
    arco = 6,
    face = 10;
  for (const s of [1, -1]) {
    for (let i = 0; i <= arco; i++) {
      const a = (s * -Math.PI) / 2 + (Math.PI * i) / arco,
        c = Math.cos(a),
        d = Math.sin(a);
      r.push([
        s * l + (s > 0 ? c : -Math.abs(c)) * e,
        s > 0 ? d * e : -Math.sin(-Math.PI / 2 + (Math.PI * i) / arco) * e,
        s > 0 ? c : -Math.abs(c),
        s > 0 ? d : -Math.sin(-Math.PI / 2 + (Math.PI * i) / arco)
      ]);
    }
    for (let i = 1; i < face; i++) r.push([s * l * (1 - (2 * i) / face), s * e, 0, s]);
  }
  r.push([...r[0]]);
  return r;
})();
const NP = perfil.length;
const alturas = LACO.P.map(p => p.y);
function malha(ns, comprimento, alturaDe) {
  const geo = new THREE.InstancedBufferGeometry(),
    total = (ns + 1) * NP,
    pos = new Float32Array(total * 3),
    nor = new Float32Array(total * 3),
    tan = new Float32Array(total * 4),
    uv = new Float32Array(total * 2),
    info = new Float32Array(total * 2),
    idx = [];
  for (let s = 0; s <= ns; s++)
    for (let i = 0; i < NP; i++) {
      const k = s * NP + i,
        v = (s / ns) * comprimento;
      uv[k * 2] = perfil[i][0] / LARG + 0.5;
      uv[k * 2 + 1] = v / LARG;
      info[k * 2] = v;
      info[k * 2 + 1] = alturaDe(s / ns);
      if (s < ns && i < NP - 1) idx.push(k, k + NP, k + 1, k + NP, k + NP + 1, k + 1);
    }
  const lados = idx.length;
  for (const ini of [0, ns * NP])
    for (let i = 1; i < NP - 2; i++) ini ? idx.push(ini, ini + i + 1, ini + i) : idx.push(ini, ini + i, ini + i + 1);
  const din = (nome, a, n) => geo.setAttribute(nome, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  din('position', pos, 3);
  din('normal', nor, 3);
  din('tangent', tan, 4);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('info', new THREE.BufferAttribute(info, 2));
  geo.setIndex(idx);
  geo.setAttribute('camada', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: PELO + 1 }, (_, i) => i / PELO)), 1));
  geo.instanceCount = PELO + 1;
  return { geo, pos, nor, tan, ns, porTrecho: lados / ns };
}
const PELO = innerWidth < 820 ? 5 : 8,
  corda = malha(NS, LACO.total, u => alturas[Math.round(u * NS)]),
  no = malha(NN, NO.total, u => -0.35 + u * 0.3);

/* ---------- movimentos: cada troca usa um ---------- */
const MOVES = [
  {
    gira: k => Math.PI * 2 * k,
    dobra: (q, k, m) => {
      q.x *= 1 + 0.12 * m;
    }
  }, // pião, enquanto dá o nó
  {
    gira: (k, m) => -0.5 * m,
    dobra: (q, k, m) => {
      const f = q.x * 2.4 - k * 11;
      q.y += 0.15 * m * Math.sin(f);
      q.z += 0.16 * m * Math.cos(f * 0.8);
    }
  }, // onda, enquanto enrola
  {
    gira: k => -Math.PI * 2 * k,
    dobra: (q, k, m) => {
      q.applyAxisAngle(Y, q.y * 0.8 * m);
    }
  }, // desenrola em espiral
  {
    gira: (k, m) => 0.85 * m,
    dobra: (q, k, m) => {
      q.x += Math.sin(q.y * 1.6 + k * 5) * 0.16 * m;
      q.z += Math.cos(q.y * 1.3 + k * 4) * 0.2 * m;
    }
  } // balança de lado e se amarra
];
const PA = lista(NS),
  PB = lista(NS),
  T = new V(),
  Wd = new V(),
  Nn = new V();
let arrasto = 0;
function vestir(alvo, P, W, mov, k, m, tempo, solta) {
  const { ns, pos, nor, tan, geo } = alvo;
  const mexe = (q, i) => {
    const s = solta ? passo(0.76, 1, Math.abs((i / ns) * 2 - 1)) : 0,
      g = Math.sign(i - ns / 2);
    mov.dobra(q, k, m);
    q.x += Math.sin(tempo * 1.1 + q.y * 1.5) * 0.012;
    q.z += Math.cos(tempo * 0.9 + q.y * 1.2) * 0.014;
    q.x += s * s * (arrasto * 0.32 + Math.sin(tempo * 1.6 + g) * 0.022);
    q.z += s * Math.sin(tempo * 1.3 + g * 1.2) * 0.03;
    return q;
  };
  for (let i = 0; i <= ns; i++) {
    mexe(PA[i].copy(P[i]), i);
    mexe(PB[i].copy(P[i]).addScaledVector(W[i], 0.04), i);
  }
  for (let i = 0; i <= ns; i++) {
    T.subVectors(PA[Math.min(ns, i + 1)], PA[Math.max(0, i - 1)]).normalize();
    Wd.subVectors(PB[i], PA[i]);
    Wd.addScaledVector(T, -Wd.dot(T)).normalize();
    Nn.crossVectors(Wd, T);
    const fim = Math.min(1, 0.5 + Math.min(i, ns - i) * 0.2),
      canto = 1 - 0.1 * Math.pow(Math.max(0, 1 - Math.min(i, ns - i) / 4), 2),
      c = PA[i];
    for (let j = 0; j < NP; j++) {
      const [x0, y, nx, ny] = perfil[j],
        x = x0 * canto,
        o = (i * NP + j) * 3,
        h = (i * NP + j) * 4,
        yy = y * fim;
      pos[o] = c.x + Wd.x * x + Nn.x * yy;
      pos[o + 1] = c.y + Wd.y * x + Nn.y * yy;
      pos[o + 2] = c.z + Wd.z * x + Nn.z * yy;
      nor[o] = Wd.x * nx + Nn.x * ny;
      nor[o + 1] = Wd.y * nx + Nn.y * ny;
      nor[o + 2] = Wd.z * nx + Nn.z * ny;
      tan[h] = Wd.x;
      tan[h + 1] = Wd.y;
      tan[h + 2] = Wd.z;
      tan[h + 3] = ny < 0 ? -1 : 1;
    }
  }
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.tangent.needsUpdate = true;
}

/* ---------- cena ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
const cena = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30),
  eixo = new THREE.Group();
cena.add(eixo);
cena.add(new THREE.HemisphereLight('#fff', '#b9b9c0', 2.15));
const luz = new THREE.DirectionalLight('#fff', 2.5);
luz.position.set(-3.2, 3.4, 3);
luz.castShadow = true;
luz.shadow.mapSize.set(2048, 2048);
luz.shadow.normalBias = 0.03;
luz.shadow.bias = -0.0008;
luz.shadow.radius = 6;
Object.assign(luz.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 11 });
cena.add(luz);
const contra = new THREE.DirectionalLight('#ffe9e6', 0.8);
contra.position.set(3, 0.8, -2);
cena.add(contra);
const tex = tecido(),
  u = {
    uDe: { value: new THREE.Color() },
    uPara: { value: new THREE.Color() },
    uPDe: { value: new THREE.Color() },
    uPPara: { value: new THREE.Color() },
    uSobe: { value: 0 },
    uFriso: { value: 0 }
  };
function material(barra) {
  const mat = new THREE.MeshPhysicalMaterial({
    roughness: 1,
    map: tex.altura,
    normalMap: tex.normal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    sheen: 0.1,
    sheenRoughness: 0.6,
    sheenColor: '#ffffff'
  });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 info;attribute float camada;varying vec2 vInfo;varying float vPelo;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvInfo=info;vPelo=camada;transformed+=normalize(objectNormal)*camada*.0115+vec3(0.,-.0035,0.)*camada*camada;'
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec2 vInfo;varying float vPelo;uniform vec3 uDe;uniform vec3 uPara;uniform vec3 uPDe;uniform vec3 uPPara;uniform float uSobe;uniform float uFriso;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec4 pano=texture2D(map,vMapUv); float alto=pano.r, fio=pano.g;
        // pelo: fibras curtas, tortas e desiguais, em camadas que vão rareando
        if(vPelo>0.){ vec2 q=vMapUv*vec2(120.,120.); vec2 torto=vec2(n2(q*.23+3.),n2(q*.23+19.))-.5; q+=torto*vPelo*3.4; vec2 c=floor(q), d=fract(q)-.5; float alt=h2(c)*(.35+.65*n2(vMapUv*5.)); if(alt<vPelo||length(d)>.62*(1.-vPelo*.72)) discard; }
        float mancha=n2(vMapUv*vec2(2.2,1.6))*.6+n2(vMapUv*vec2(6.,3.4)+7.)*.28+n2(vMapUv*vec2(17.,8.)+3.)*.12;
        float chega=(uSobe-vInfo.y+(mancha-.5)*.9)/.62, limiar=clamp((fio-.25)*1.5,0.,1.)*.7+(1.-alto)*.3;
        float novo=smoothstep(limiar-.16,limiar+.16,chega);
        float barra=${barra ? 'step(.24,vInfo.x)*step(vInfo.x,.76)' : '0.'}; vec3 cor=mix(mix(uDe,uPara,novo),mix(uPDe,uPPara,novo),barra);
        ${barra ? 'float friso=max(step(abs(vInfo.x-.245),.012),step(abs(vInfo.x-.755),.012))*uFriso*novo; cor=mix(cor,vec3(.93),friso); float ponta=1.-.22*smoothstep(.012,.002,abs(vInfo.x-.07)); cor*=ponta;' : ''}
        float molhado=novo*(1.-novo)*4.;
        diffuseColor.rgb=(cor*(.7+alto*.5)*(.93+fio*.14)*(.86+vPelo*.3)+vec3(vPelo*.012))*(1.-.2*molhado);`
      );
  };
  mat.customProgramCacheKey = () => 'faixa' + barra;
  return mat;
}
const corpo = new THREE.Mesh(corda.geo, material(true)),
  volta = new THREE.Mesh(no.geo, material(false));
for (const x of [corpo, volta]) {
  x.castShadow = x.receiveShadow = true;
  x.frustumCulled = false;
  x.onBeforeShadow = () => {
    x.geometry.instanceCount = 1;
  };
  x.onAfterShadow = () => {
    x.geometry.instanceCount = PELO + 1;
  };
  eixo.add(x);
}

let w,
  h,
  retrato,
  t = 0,
  perto = false,
  pedido = 0,
  atual = -1,
  antes = 0,
  ladoAntes = 1;
const fundo = new THREE.Color(),
  ultimo = CORES.length - 1;
function medir() {
  w = palco.clientWidth;
  h = palco.clientHeight;
  retrato = w < 820;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.set(0, 0, 6.6);
  camera.updateProjectionMatrix();
}
const suave = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * x * (x * (6 * x - 15) + 10);
};
botoes.forEach((b, i) =>
  b.addEventListener('click', () =>
    scrollTo({ top: trilho.getBoundingClientRect().top + scrollY + ((trilho.offsetHeight - innerHeight) * i) / ultimo, behavior: 'smooth' })
  )
);
function desenhar(agora, dt) {
  const i = Math.min(ultimo - 1, Math.floor(t)),
    f = t - i,
    k = suave((f - 0.08) / 0.84),
    DA = FORMAS[i],
    DB = FORMAS[i + 1],
    m = Math.sin(k * Math.PI),
    lado = i % 2 ? -1 + 2 * k : 1 - 2 * k,
    mov = MOVES[i],
    fala = Math.abs(t - Math.round(t)) < 0.2 ? Math.round(t) : -1,
    faixa = Math.round(t),
    tempo = calmo ? 0 : agora / 1000;
  const vel = Math.max(-1, Math.min(1, ((lado - ladoAntes) / Math.max(dt, 8)) * -260));
  ladoAntes = lado;
  arrasto += (vel - arrasto) * (1 - Math.exp(-dt / 160));
  u.uDe.value.set(CORES[i]);
  u.uPara.value.set(CORES[i + 1]);
  u.uPDe.value.set(PONTAS[i]);
  u.uPPara.value.set(PONTAS[i + 1]);
  u.uFriso.value = i + 1 === ultimo ? 1 : 0;
  u.uSobe.value = -2.5 + 5.3 * Math.min(1, Math.max(0, (f - 0.03) / 0.94));
  // primeiro solta o nó, depois muda de forma, e só então amarra
  const soltaNo = DA === AMARRADA ? 1 - passo(0.06, 0.24, f) : 0,
    daNo = DB === AMARRADA ? passo(0.74, 0.93, f) : 0,
    forma = suave((f - (DA === AMARRADA ? 0.2 : 0.08)) / (DB === AMARRADA ? 0.64 : 0.72)),
    nos = Math.max(soltaNo, daNo);
  misturar(DA, DB, forma);
  vestir(corda, PM, WM, mov, k, m, tempo, true);
  volta.visible = nos > 0.01;
  if (volta.visible) {
    vestir(no, NO.P, NO.W, mov, k, m, tempo, false);
    no.geo.setDrawRange(0, Math.floor(NN * nos) * no.porTrecho);
  }
  const a = VISTAS[i],
    b = VISTAS[i + 1],
    mix = (x, y) => x + (y - x) * k,
    esc = retrato ? mix(a.m, b.m) : mix(a.e, b.e);
  eixo.rotation.set(mix(a.r[0], b.r[0]), mix(a.r[1], b.r[1]) + mov.gira(k, m), mix(a.r[2], b.r[2]) - 0.12 * m * Math.sign(lado || 1));
  eixo.position.set(
    retrato ? lado * 0.06 : lado * Math.min(camera.aspect * 0.72, 1.5),
    (retrato ? 0.56 : 0.04) + mix(a.y, b.y) + 0.06 * m,
    m * (retrato ? 0.15 : 0.45)
  );
  eixo.scale.setScalar(esc * (1 - 0.26 * m));
  palco.style.backgroundColor = '#' + fundo.lerpColors(FUNDOS[i], FUNDOS[i + 1], k).getHexString();
  if (fala !== atual) {
    atual = fala;
    itens.forEach((x, n) => {
      x.classList.toggle('visivel', n === fala);
      x.setAttribute('aria-hidden', String(n !== fala));
      window.textos.mostrar(x, n === fala);
    });
  }
  botoes.forEach((x, n) => {
    const v = String(n === faixa);
    if (x.getAttribute('aria-pressed') !== v) x.setAttribute('aria-pressed', v);
  });
  renderer.render(cena, camera);
}
function quadro(agora) {
  pedido = 0;
  if (!perto) return;
  pedido = requestAnimationFrame(quadro);
  if (document.hidden) return;
  const alvo = Math.min(1, Math.max(0, -trilho.getBoundingClientRect().top / (trilho.offsetHeight - innerHeight))) * ultimo,
    dt = Math.min(agora - antes, 250);
  antes = agora;
  t += (alvo - t) * (calmo ? 1 : 1 - Math.exp(-dt / 150));
  desenhar(agora, dt);
}
addEventListener('resize', medir);
medir();
new IntersectionObserver(
  ([e]) => {
    perto = e.isIntersecting;
    if (perto && !pedido) pedido = requestAnimationFrame(quadro);
  },
  { rootMargin: '20%' }
).observe(palco);
