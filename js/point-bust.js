/* Sensei em pontos, na seção História. Adaptado de Point Bust Template (MIT, ver point-bust-LICENSE.txt), sem React. */
function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

// quanto u avançou entre a e b, com partida e chegada suaves
function seg(u, a, b) {
  const t = clamp01((u - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function stride(masked, target) {
  return Math.max(1, Math.sqrt(masked / Math.max(1, target)));
}
const VERT =
  'uniform mat4 uA;uniform mat4 uB;uniform float uBurst;uniform float uIntro;uniform float uTime;uniform float uRipple;' +
  'uniform float uSize;uniform float uAspect;uniform vec2 uView;uniform vec2 uPtr;attribute vec3 aRand;attribute float aShade;' +
  'varying float vA;varying float vS;varying float vM;' +
  'void main(){vec3 p=position;vec3 a=(uA*vec4(p,1.)).xyz;vec3 b=(uB*vec4(p,1.)).xyz;' +
  'float t=smoothstep(aRand.x*.42,.58+aRand.x*.42,uBurst);float k=sin(3.14159*t);' +
  'vec3 mid=mix(a,b,.5)+(aRand-.5)*vec3(3.4,2.4,2.2)+vec3(0.,.15,.4);' +
  'vec3 w=mix(mix(a,mid,t),mix(mid,b,t),t);' +
  'w+=vec3(sin(uTime*.8+aRand.y*40.),cos(uTime*.7+aRand.z*40.),0.)*.06*k;' +
  'float intro=smoothstep(aRand.y*.55,.45+aRand.y*.55,uIntro);' +
  'w+=(aRand-.5)*vec3(1.6,1.6,3.)*(1.-intro);' +
  'vec4 mv=viewMatrix*vec4(w,1.);vec4 cp=projectionMatrix*mv;' +
  'vec2 nd=cp.xy/cp.w;vec2 dd=(nd-uPtr)*vec2(uAspect,1.);float d=length(dd);' +
  'float push=uRipple*exp(-d*d/.02)*(1.-k);float wave=1.+.45*sin(d*48.-uTime*6.5);' +
  'if(d>.0001){nd+=dd/d*vec2(1./uAspect,1.)*push*.075*wave;}' +
  'float pitch=uSize/-mv.z/.74;nd+=(aRand.zx-.5)*1.3*pitch*(1.-smoothstep(1.5,2.4,pitch))/uView;' +
  'cp.xy=nd*cp.w;gl_Position=cp;' +
  'gl_PointSize=max(1.,pitch*mix(1.07,.99,smoothstep(1.5,2.4,pitch))*(1.-.5*k));' +
  'vA=smoothstep(-1.,-.62,p.y)*intro*(1.-.45*k)*(1.-push*.55)*mix(.95,1.,smoothstep(1.5,2.4,pitch));vS=aShade;' +
  'vM=.5+.5*sin(uTime*.5+p.y*1.7+p.x*.9);}';

const FRAG =
  'uniform vec3 uC1;uniform vec3 uC2;varying float vA;varying float vS;varying float vM;' +
  'void main(){gl_FragColor=vec4(mix(uC1,uC2,vM)+vec3(vS*.91),vA);}';
function cell(i) {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

const track = document.querySelector('#historia');
const stage = track.querySelector('.bjj-animation');
const surface = stage.querySelector('canvas');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width:740px)');
const mouse = { x: 0, y: 0, tx: 0, ty: 0, force: 0 };
let w,
  h,
  draw,
  frame = 0,
  visible = false;
motion.addEventListener('change', resize);
function resize() {
  w = stage.clientWidth;
  h = stage.clientHeight;
  draw?.resize();
  request();
}
function request() {
  if (!frame && visible) frame = requestAnimationFrame(update);
}

function update(now) {
  frame = 0;
  if (!draw || !w || !h || document.hidden) return;
  const rect = stage.getBoundingClientRect();
  const history = track.getBoundingClientRect();
  const progress = clamp01((innerHeight - history.top) / (innerHeight + history.height));
  const burst = motion.matches ? 0 : seg(progress, 0.5, 0.86);
  const intro = motion.matches ? 1 : seg(innerHeight - rect.top, 0, h * 0.6);
  const height = Math.min(w * 1.12, h * 0.95);
  mouse.x += (mouse.tx - mouse.x) * 0.09;
  mouse.y += (mouse.ty - mouse.y) * 0.09;
  mouse.force *= 0.945;
  const yaw = motion.matches ? 0 : mouse.x * 0.21 + 0.21 - progress * 0.46;
  draw.render({ now, x: w * 0.5, center: h * 0.5, height, yaw, burst, intro });
  if (!motion.matches && (Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.002 || mouse.force > 0.005)) request();
}
stage.addEventListener('pointermove', event => {
  if (motion.matches || event.pointerType === 'touch') return;
  mouse.tx = ((event.clientX - stage.getBoundingClientRect().left) / w) * 2 - 1;
  mouse.ty = 1 - ((event.clientY - stage.getBoundingClientRect().top) / h) * 2;
  mouse.force = 1;
  request();
});
stage.addEventListener('pointerleave', () => {
  mouse.tx = 0;
  mouse.ty = 0;
  request();
});
addEventListener('scroll', request, { passive: true });
addEventListener('resize', resize);
document.addEventListener('visibilitychange', request);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  request();
}).observe(stage);
resize();

// lê o brilho de sensei-pontos.jpg (fundo preto) e cria um ponto para cada trecho claro; trocar a foto troca a figura
async function makeCloud() {
  const image = new Image();
  image.src = 'imagens/sensei-pontos.jpg';
  await image.decode();
  const map = document.createElement('canvas');
  map.width = image.naturalWidth;
  map.height = image.naturalHeight;
  const g = map.getContext('2d');
  g.drawImage(image, 0, 0);
  const data = g.getImageData(0, 0, map.width, map.height).data;
  const positions = [],
    random = [],
    light = [];
  const gap = stride(map.width * map.height, narrow.matches ? 82000 : 159000);
  let j = 0;
  for (let y = 0; y < map.height; y += gap) {
    for (let x = 0; x < map.width; x += gap) {
      const v = data[4 * (Math.floor(y) * map.width + Math.floor(x))] / 255;
      if (v < 0.055) continue;
      const px = (2 * (x - map.width / 2)) / map.height,
        py = 1 - (2 * y) / map.height;
      const depth = 0.29 * Math.max(0, 1 - 6 * px * px) + 0.17 * v;
      positions.push(px, py, depth - 0.23);
      random.push(cell(j + 1), cell(j + 2), cell(j + 3));
      light.push(clamp01(1.42 * v - 0.37));
      j += 3;
    }
  }
  const pitch = gap / map.height;
  const args = { positions, random, light, pitch };
  if (surface.getContext('webgl2', { alpha: true, antialias: false })) {
    try {
      return await webglCloud(args);
    } catch (error) {
      console.warn('Utilizando versão 2D', error);
    }
  }
  return canvasCloud(args);
}

async function webglCloud({ positions, random, light, pitch }) {
  const THREE = await import('../vendor/three.min.js');
  const renderer = new THREE.WebGLRenderer({ canvas: surface, antialias: false, alpha: true });
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aRand', new THREE.Float32BufferAttribute(random, 3));
  geometry.setAttribute('aShade', new THREE.Float32BufferAttribute(light, 1));
  const values = {
    uA: new THREE.Matrix4(),
    uB: new THREE.Matrix4(),
    uBurst: 0,
    uIntro: 1,
    uTime: 0,
    uRipple: 0,
    uSize: 1,
    uAspect: 1,
    uView: new THREE.Vector2(),
    uPtr: new THREE.Vector2(),
    uC1: new THREE.Vector3(0.01, 0.01, 0.012),
    uC2: new THREE.Vector3(0.085, 0.065, 0.065)
  };
  const uniforms = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]));
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  world.add(cloud);

  const origin = new THREE.Matrix4().makeTranslation(0, -0.38, 0);
  const rotation = new THREE.Matrix4(),
    euler = new THREE.Euler();
  function pose(matrix, x, y, yaw) {
    rotation.makeRotationFromEuler(euler.set(mouse.y * 0.13, yaw, 0, 'YXZ'));
    matrix
      .makeTranslation(x, y + 0.38, 0)
      .multiply(rotation)
      .multiply(origin);
  }
  return {
    resize() {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      values.uView.set(surface.width, surface.height);
      uniforms.uAspect.value = w / h;
    },
    render({ now, center, height, yaw, burst, intro }) {
      const z = h / height / Math.tan((camera.fov * Math.PI) / 360);
      camera.position.z = z;
      pose(values.uA, 0, ((h * 0.5 - center) * 2) / height, yaw + 0.53 * burst);
      pose(values.uB, 0, ((h * 0.5 - center) * 2) / height, yaw - 0.53 * (1 - burst));
      uniforms.uBurst.value = burst;
      uniforms.uTime.value = now / 1000;
      uniforms.uIntro.value = intro;
      uniforms.uSize.value = height * pitch * 0.373 * z * renderer.getPixelRatio();
      values.uPtr.set(mouse.tx, mouse.ty);
      uniforms.uRipple.value = mouse.force * 0.72;
      renderer.render(world, camera);
    }
  };
}

// sem WebGL, os mesmos pontos são desenhados em canvas 2D
function canvasCloud({ positions, random, light, pitch }) {
  const output = document.createElement('canvas');
  surface.replaceWith(output);
  const ctx = output.getContext('2d');

  let dpr;
  return {
    resize() {
      dpr = Math.min(2, devicePixelRatio);
      output.width = w * dpr;
      output.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    render({ x, center, height, yaw, burst, intro }) {
      ctx.clearRect(0, 0, w, h);

      const size = Math.max(1, pitch * height);
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw);
      const spread = (1 - intro) * height + Math.sin(Math.PI * burst) * w * 0.94;
      const px = ((mouse.tx + 1) * w) / 2,
        py = ((1 - mouse.ty) * h) / 2;
      ctx.fillStyle = '#f2f2f2';
      for (let j = 0, i = 0; j < positions.length; j += 3, i++) {
        const dx = positions[j],
          dy = positions[j + 1],
          z = positions[j + 2];
        let sx = x + (dx * cos + z * sin) * height * 0.5 + (random[j] - 0.5) * spread;
        let sy = center - dy * height * 0.5 + (random[j + 1] - 0.5) * spread + z * mouse.y * height * 0.065;
        const d = (sx - px) ** 2 + (sy - py) ** 2;
        if (mouse.force > 0.01 && d < 14000) {
          const push = mouse.force * Math.exp(-d / 3500);
          sx += (sx - px) * push;
          sy += (sy - py) * push;
        }
        ctx.globalAlpha = light[i] * seg(dy, -1, -0.62) * intro;
        ctx.fillRect(sx, sy, size * 0.87, size * 0.87);
      }
    }
  };
}

makeCloud()
  .then(engine => {
    draw = engine;
    resize();
  })
  .catch(() => {
    surface.parentElement.classList.add('pb-static');
  });
