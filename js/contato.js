/* Unidades da equipe: monta os contatos da seção "Onde você quer treinar?" e do rodapé. */
(() => {
  // Quando a equipe confirmar os números, preencha "whatsapp" só com dígitos (DDI + DDD + número): o link passa a abrir a conversa.
  const unidades = [
    { cidade: 'São Sebastião do Paraíso', nome: 'CT Tubarão', instagram: 'delgadoteamssp', whatsapp: '' },
    { cidade: 'Igarapé e São Joaquim de Bicas', nome: 'Delgado Team Jiu-Jitsu', instagram: 'delgadoteamjiujitsu', whatsapp: '' }
  ];
  const locais = document.querySelector('#locais'),
    rodape = document.querySelector('#rodape-unidades');

  for (const { cidade, nome, instagram, whatsapp } of unidades) {
    const mensagem = `Olá! Quero marcar uma aula experimental de jiu-jitsu em ${cidade}. Quais são os horários?`;
    const link = document.createElement('a');
    link.href = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem)}` : `https://www.instagram.com/${instagram}/`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const atalho = link.cloneNode(),
      item = document.createElement('li');
    link.innerHTML = `<strong>${cidade}</strong><span>${nome}</span><b>${whatsapp ? 'Falar pelo WhatsApp' : '@' + instagram}</b>`;
    atalho.innerHTML = `<strong>${cidade}</strong><span>${whatsapp ? 'WhatsApp' : '@' + instagram}</span>`;
    item.append(atalho);
    locais.append(link);
    rodape.append(item);
  }

  if (unidades.every(unidade => unidade.whatsapp)) {
    document.querySelector('.bio p:last-child').textContent =
      'Escolha a região e fale pelo WhatsApp com a equipe para combinar a primeira aula.';
  }
})();
