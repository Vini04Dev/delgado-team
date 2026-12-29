/* Posições em 2D: silhuetas em vetor. Um corte inclinado troca uma imagem pela outra conforme o scroll. */
import { POSICOES } from './posicoes.js';
const secao = document.querySelector('.combate'),
  arte = secao.querySelector('.combate-arte'),
  lamina = secao.querySelector('.combate-lamina'),
  calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const textos = secao.querySelector('.combate-textos'),
  passos = secao.querySelector('.combate-passos'),
  ultimo = POSICOES.length - 1;
textos.innerHTML = POSICOES.map(p => `<div><h2>${p.nome}</h2><p>${p.texto}</p></div>`).join('');
passos.innerHTML = POSICOES.map(p => `<button type="button">${p.nome}</button>`).join('');
// todas apoiam no mesmo chão; as lutas no solo ganham um pouco mais de tamanho
arte.innerHTML = POSICOES.map(
  ({ caixa: [x, y, w, h], a, b }) =>
    `<svg viewBox="0 0 1100 1000" preserveAspectRatio="xMidYMax meet"><g transform="translate(550 985) scale(${Math.min(1080 / w, 960 / h).toFixed(4)}) translate(${-(x + w / 2)} ${-(y + h)})" fill-rule="evenodd"><path class="lutador-b" d="${b}"/><path class="lutador-a" d="${a}"/></g></svg>`
).join('');
const blocos = [...textos.children],
  botoes = [...passos.children],
  imagens = [...arte.children];
blocos.forEach(b => window.textos.preparar(b));
botoes.forEach((x, i) =>
  x.addEventListener('click', () =>
    scrollTo({ top: secao.getBoundingClientRect().top + scrollY + ((secao.offsetHeight - innerHeight) * i) / ultimo, behavior: 'smooth' })
  )
);

let t = 0,
  atual = -1,
  perto = false,
  pedido = 0,
  antes = 0,
  visiveis = [];
const suave = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
function marcar(i) {
  atual = i;
  blocos.forEach((x, n) => {
    x.setAttribute('aria-hidden', String(n !== i));
    x.classList.toggle('visivel', n === i);
    window.textos.mostrar(x, n === i);
  });
  botoes.forEach((x, n) => x.setAttribute('aria-pressed', String(n === i)));
  if (passos.scrollWidth > passos.clientWidth)
    passos.scrollTo({ left: botoes[i].offsetLeft - (passos.clientWidth - botoes[i].offsetWidth) / 2, behavior: 'smooth' });
}
function pintar() {
  const i = Math.min(ultimo - 1, Math.floor(t)),
    k = calmo ? Math.round(t - i) : suave((t - i - 0.24) / 0.52),
    w = arte.clientWidth,
    h = arte.clientHeight,
    inc = h * 0.2;
  const x = -inc + (w + inc * 2) * k,
    corre = k > 0 && k < 1,
    usar = k === 0 ? [i] : k === 1 ? [i + 1] : [i, i + 1];
  for (const n of visiveis) if (!usar.includes(n)) imagens[n].style.display = 'none';
  visiveis = usar;
  for (const n of usar) {
    const svg = imagens[n],
      nova = n === i + 1,
      chega = nova ? 1 - suave((k - 0.35) / 0.65) : suave(k / 0.6);
    svg.style.display = 'block';
    svg.style.clipPath = !corre
      ? 'none'
      : nova
        ? `polygon(0 0,${x + inc / 2}px 0,${x - inc / 2}px 100%,0 100%)`
        : `polygon(${x + inc / 2}px 0,100% 0,100% 100%,${x - inc / 2}px 100%)`;
    svg.style.transform = corre ? `translateX(${(nova ? -chega : chega) * w * 0.07}px)` : 'none';
  }
  lamina.style.display = corre ? 'block' : 'none';
  if (corre) {
    const g = Math.sin(k * Math.PI) * Math.min(w * 0.05, 44) + 3;
    lamina.style.clipPath = `polygon(${x + inc / 2 - g / 2}px 0,${x + inc / 2 + g / 2}px 0,${x - inc / 2 + g / 2}px 100%,${x - inc / 2 - g / 2}px 100%)`;
  }
}
function quadro(agora) {
  pedido = 0;
  if (!perto) return;
  pedido = requestAnimationFrame(quadro);
  if (document.hidden) return;
  const u = Math.min(1, Math.max(0, -secao.getBoundingClientRect().top / (secao.offsetHeight - innerHeight))) * ultimo;
  t += (u - t) * (calmo ? 1 : 1 - Math.exp(-Math.min(agora - antes, 250) / 90));
  antes = agora;
  if (Math.abs(u - t) < 0.002) t = u;
  if (Math.round(t) !== atual) marcar(Math.round(t));
  pintar();
}
new IntersectionObserver(
  ([e]) => {
    perto = e.isIntersecting;
    if (perto && !pedido) pedido = requestAnimationFrame(quadro);
  },
  { rootMargin: '20%' }
).observe(secao);
