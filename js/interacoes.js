/* Menu do celular, público-alvo, turmas, posições da guarda, fotos da abertura e galeria. */
(() => {
  const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
  const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- menu do celular ---------- */
  const menu = $('.mobile-menu');
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) menu.open = false;
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    $('summary', menu).focus();
  });

  /* ---------- fotos da abertura: trocam a cada 4s, contados só com elas à vista ---------- */
  const fotos = $$('.portrait img');
  let fotoAtual = 0,
    segundos = 0;
  if (!calmo.matches)
    setInterval(() => {
      const aVista = scrollY > innerHeight * 0.4 && scrollY < innerHeight * 2.2;
      segundos = !document.hidden && aVista ? segundos + 1 : 0;
      if (segundos < 4) return;
      segundos = 0;
      fotoAtual = (fotoAtual + 1) % fotos.length;
      fotos.forEach((foto, i) => foto.classList.toggle('active', i === fotoAtual));
    }, 1000);

  /* ---------- turmas: carrossel ---------- */
  const carrossel = $('.solution-carousel'),
    trilho = $('.solution-track', carrossel),
    slides = $$('.solution-panel', trilho);
  const abas = $$('[data-slide]', carrossel),
    anterior = $('[data-prev]', carrossel),
    proxima = $('[data-next]', carrossel),
    contagem = $('[data-status]', carrossel);
  const PAUSA = 14000; // depois de um toque, espera antes de voltar a passar sozinho
  let atual = -1,
    sentido = 1,
    visivel = false,
    pausadoAte = 0,
    relogio,
    retomada,
    assentar;

  const posicao = i => slides[i].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
  function marcar(i) {
    if (atual === i) return;
    atual = i;
    const aba = abas[i],
      barra = aba.parentElement;
    if (barra.scrollWidth > barra.clientWidth)
      barra.scrollLeft += aba.getBoundingClientRect().left - barra.getBoundingClientRect().left - (barra.clientWidth - aba.clientWidth) / 2;
    contagem.textContent = `${i + 1} / ${slides.length}`;
    anterior.setAttribute('aria-disabled', String(i === 0));
    proxima.setAttribute('aria-disabled', String(i === slides.length - 1));
    abas.forEach((x, n) => x.setAttribute('aria-current', String(n === i)));
  }
  function sincronizar() {
    const distancias = slides.map((_, i) => Math.abs(posicao(i) - trilho.scrollLeft));
    marcar(distancias.indexOf(Math.min(...distancias)));
    slides.forEach((slide, i) => {
      slide.inert = i !== atual;
    });
  }
  function irPara(i, direto = false) {
    if (i < 0 || i >= slides.length) return;
    marcar(i);
    const semAnimar = direto || calmo.matches;
    trilho.scrollTo({ left: posicao(i), behavior: semAnimar ? 'instant' : 'smooth' });
    if (semAnimar) sincronizar();
  }

  // passa sozinho só com a seção na tela e ninguém interagindo
  const podePassar = () =>
    visivel &&
    !document.hidden &&
    !calmo.matches &&
    Date.now() >= pausadoAte &&
    !carrossel.matches(':hover') &&
    !carrossel.contains(document.activeElement);
  const parar = () => clearTimeout(relogio);
  function agendar(espera = 7500) {
    parar();
    if (!podePassar()) return;
    relogio = setTimeout(() => {
      if (!podePassar()) return;
      if (atual === slides.length - 1) sentido = -1;
      else if (atual === 0) sentido = 1;
      irPara(atual + sentido);
      agendar(9000);
    }, espera);
  }

  anterior.addEventListener('click', () => irPara(atual - 1));
  proxima.addEventListener('click', () => irPara(atual + 1));
  abas.forEach((aba, i) => aba.addEventListener('click', () => irPara(i)));
  trilho.addEventListener('keydown', e => {
    const destino = { ArrowLeft: atual - 1, ArrowRight: atual + 1, Home: 0, End: slides.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    irPara(destino);
  });
  if ('onscrollend' in window) trilho.addEventListener('scrollend', sincronizar);
  else
    trilho.addEventListener(
      'scroll',
      () => {
        clearTimeout(assentar);
        assentar = setTimeout(sincronizar, 120);
      },
      { passive: true }
    );
  carrossel.addEventListener(
    'pointerdown',
    () => {
      parar();
      clearTimeout(retomada);
      pausadoAte = Date.now() + PAUSA;
      retomada = setTimeout(agendar, PAUSA);
    },
    { passive: true }
  );
  carrossel.addEventListener('mouseenter', parar);
  carrossel.addEventListener('mouseleave', () => agendar());
  carrossel.addEventListener('focusin', parar);
  carrossel.addEventListener('focusout', e => {
    if (!carrossel.contains(e.relatedTarget)) agendar();
  });
  addEventListener('resize', () => irPara(atual, true));
  addEventListener(
    'scroll',
    () => {
      if (visivel) agendar(10000);
    },
    { passive: true }
  );
  document.addEventListener('visibilitychange', () => (document.hidden ? parar() : agendar()));
  sincronizar();
  new IntersectionObserver(
    ([e]) => {
      visivel = e.isIntersecting;
      if (visivel) agendar();
      else parar();
    },
    { threshold: 0.25 }
  ).observe(carrossel);

  /* ---------- grupos de botões em que só um fica marcado ---------- */
  function escolher(seletor, mostrar) {
    const botoes = $$(seletor);
    botoes.forEach((botao, i) =>
      botao.addEventListener('click', () => {
        botoes.forEach(x => x.setAttribute('aria-pressed', String(x === botao)));
        mostrar(i);
      })
    );
  }

  /* ---------- com quem você vai treinar ---------- */
  const titulo = $('.after-click-copy h3'),
    texto = $('.after-click-copy p'),
    cena = $('.after-click-scene img');
  const publicos = [
    { titulo: titulo.textContent, texto: texto.textContent, foto: cena.getAttribute('src'), alt: cena.alt },
    {
      titulo: 'Para os pequenos',
      texto: 'Seu filho aprende a se movimentar no tatame por meio de brincadeiras. Consulte as idades atendidas em cada turma.',
      foto: 'imagens/infantil.jpg',
      alt: 'Duas crianças se cumprimentam no tatame'
    },
    {
      titulo: 'Para quem já treina',
      texto:
        'Conte ao professor há quanto tempo treina e o que quer aperfeiçoar. A equipe ajuda a encontrar a turma adequada à sua graduação.',
      foto: 'imagens/treino.jpg',
      alt: 'Dois praticantes no treino de solo'
    }
  ];
  escolher('.numbers-grid button', i => {
    const publico = publicos[i];
    window.textos.trocar(titulo, publico.titulo);
    window.textos.trocar(texto, publico.texto);
    cena.src = publico.foto;
    cena.alt = publico.alt;
  });

  /* ---------- o que é a guarda ---------- */
  const explicacao = $('.sheet p');
  const papeis = [
    'De branco, a atleta busca passar pelas pernas da colega para chegar ao lado do tronco. Esse movimento se chama passagem de guarda.',
    explicacao.textContent
  ];
  escolher('.position button', i => {
    explicacao.textContent = papeis[i];
  });

  /* ---------- galeria ---------- */
  const galeria = $('dialog'),
    ampliada = $('img', galeria),
    abrir = $('.film');
  const imagens = [$('img', abrir), fotos[0], fotos[1], $('.belt-detail'), $('.solution-panel:nth-child(2) img')];
  let imagem = 0;
  function mostrarImagem(i) {
    imagem = (i + imagens.length) % imagens.length;
    ampliada.src = imagens[imagem].src;
    ampliada.alt = imagens[imagem].alt;
    $('span', galeria).textContent = `${imagem + 1} / ${imagens.length}`;
  }
  abrir.addEventListener('click', () => {
    mostrarImagem(0);
    galeria.showModal();
  });
  $('.close', galeria).addEventListener('click', () => galeria.close());
  $('[data-back]', galeria).addEventListener('click', () => mostrarImagem(imagem - 1));
  $('[data-forward]', galeria).addEventListener('click', () => mostrarImagem(imagem + 1));
  galeria.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') mostrarImagem(imagem - 1);
    if (e.key === 'ArrowRight') mostrarImagem(imagem + 1);
  });
})();
