/* Carrega a faixa em 3D depois da animação da logo, ou antes disso se a pessoa já estiver chegando na seção.
   Gerar o tecido ocupa o processador por um instante e travaria a abertura em celulares mais simples. */
const palco = document.querySelector('.faixas-palco');
let pedido;
const carregar = () => (pedido ??= import('./faixa3d.js'));

setTimeout(carregar, 3500);
new IntersectionObserver(
  ([entrada], olho) => {
    if (!entrada.isIntersecting) return;
    olho.disconnect();
    carregar();
  },
  { rootMargin: '200% 0px' }
).observe(palco);
