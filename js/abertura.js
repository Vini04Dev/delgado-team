/* Abertura: a logo se desenha no centro e, com o scroll, encolhe até o meio da barra. */
(() => {
  const barra = document.querySelector('.barra'),
    logo = barra.querySelector('.brand'),
    nome = barra.querySelector('.brand-nome'),
    abertura = document.querySelector('.abertura');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches,
    root = document.documentElement;
  if (calmo) {
    root.classList.add('sem-abertura');
    return;
  }
  let escala = 1,
    desce = 0,
    alvo = 0,
    atual = -1,
    rodando = false,
    antes = 0;
  const suave = t => t * t * (3 - 2 * t),
    limita = t => Math.min(1, Math.max(0, t));
  function medir() {
    logo.style.transform = 'none';
    const r = logo.getBoundingClientRect();
    escala = Math.min(innerWidth * 0.82, innerHeight * 1.15, 860) / r.width;
    desce = innerHeight * 0.5 - (r.top + r.height / 2);
    logo.style.setProperty('--meio', nome.getBoundingClientRect().width / 2 + 'px');
    atual = -1;
    pedir();
  }
  function pintar(agora) {
    const dt = Math.min(Math.max(agora - antes, 8), 250);
    antes = agora;
    alvo = limita(scrollY / (abertura.offsetHeight * 0.86));
    atual = atual < 0 ? alvo : atual + (alvo - atual) * (1 - Math.exp(-dt / 75));
    if (Math.abs(alvo - atual) < 0.0006) atual = alvo;
    const p = suave(atual),
      falta = 1 - p;
    logo.style.transform = falta ? `translateY(${(desce * falta).toFixed(2)}px) scale(${(1 + (escala - 1) * falta).toFixed(4)})` : 'none';
    barra.style.setProperty('--barra', suave(limita((atual - 0.72) / 0.28)).toFixed(3));
    barra.classList.toggle('pronta', atual > 0.9);
    abertura.style.setProperty('--dica', limita(1 - atual * 5).toFixed(3));
    if (atual !== alvo) requestAnimationFrame(pintar);
    else rodando = false;
  }
  function pedir() {
    if (!rodando) {
      rodando = true;
      requestAnimationFrame(pintar);
    }
  }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', medir);
  document.fonts.ready.then(() => {
    medir();
    root.classList.add(scrollY > innerHeight * 0.5 ? 'logo-pronta' : 'logo-anima');
  });
})();
