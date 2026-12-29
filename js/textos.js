/* Entrada dos textos: as letras dos títulos sobem pela inclinação da fonte, atrás de um corte; os parágrafos sobem linha a linha. */
window.textos = (() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches,
    vazio = {
      preparar() {},
      mostrar() {},
      trocar(el, texto) {
        el.textContent = texto;
      }
    };
  if (calmo || !('IntersectionObserver' in window)) return vazio;
  document.documentElement.classList.add('com-textos');
  const span = (classe, texto) => {
    const s = document.createElement('span');
    s.className = classe;
    if (texto) s.textContent = texto;
    return s;
  };
  function dividir(el) {
    if (el.dataset.dividido) return;
    el.dataset.dividido = '1';
    const titulo = /^H[1-3]$/.test(el.tagName),
      nos = [],
      anda = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (anda.nextNode()) nos.push(anda.currentNode);
    if (titulo) {
      el.setAttribute('aria-label', (el.innerText || el.textContent).replace(/\s+/g, ' ').trim());
    }
    for (const no of nos) {
      const pedaco = document.createDocumentFragment();
      for (const parte of no.data.split(/(\s+)/)) {
        if (!parte) continue;
        if (/^\s+$/.test(parte)) {
          pedaco.append(' ');
          continue;
        }
        const palavra = span('palavra');
        if (titulo) {
          palavra.setAttribute('aria-hidden', 'true');
          for (const l of parte) palavra.append(span('letra', l));
        } else palavra.append(span('letra', parte));
        pedaco.append(palavra);
      }
      no.replaceWith(pedaco);
    }
    let i = 0,
      linha = -1,
      topo = -1e9;
    for (const l of el.querySelectorAll('.letra')) {
      if (titulo) {
        l.style.setProperty('--i', i++);
        continue;
      }
      const y = l.parentNode.offsetTop;
      if (Math.abs(y - topo) > 6) {
        linha++;
        topo = y;
      }
      l.style.setProperty('--i', linha * 3);
    }
  }
  const itens = el => (el.matches('h1,h2,h3,p') ? [el] : [...el.querySelectorAll('h1,h2,h3,p')]);
  const preparar = el =>
    itens(el).forEach(x => {
      dividir(x);
      x.classList.add('texto');
    });
  const mostrar = (el, sim = true) => itens(el).forEach(x => x.classList.toggle('entrou', sim));
  const olho = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('entrou');
          olho.unobserve(e.target);
        }
      }),
    { rootMargin: '0px 0px -14% 0px', threshold: 0.15 }
  );
  document.fonts.ready.then(() => {
    document
      .querySelectorAll(
        '.hero-intro :is(h1,p),.numbers :is(h2,h3,p),.road :is(h2,h3,p),.solutions-heading :is(h2,p),.solution-panel h3,.workout :is(h2,p),.faixas-topo :is(h2,p),.gym-grid :is(h2,p),.contact .bio :is(h2,p),.faq-heading :is(h2,p)'
      )
      .forEach(el => {
        if (el.closest('.sheet')) return;
        preparar(el);
        olho.observe(el);
      });
    document.querySelectorAll('.after-click-scene,.film>img,.position>img,.solution-panel>img').forEach(el => {
      el.classList.add('corte');
      olho.observe(el.parentElement);
    });
    document.querySelectorAll('.faixas-textos li').forEach(preparar);
    document.documentElement.classList.add('textos-prontos');
  });
  return {
    preparar,
    mostrar,
    /** troca o conteúdo de um texto e repete a entrada */
    trocar(el, texto) {
      el.classList.remove('entrou');
      delete el.dataset.dividido;
      el.textContent = texto;
      dividir(el);
      void el.offsetWidth;
      el.classList.add('texto');
      requestAnimationFrame(() => el.classList.add('entrou'));
    }
  };
})();
