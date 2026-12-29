# Delgado Team

Site estático, sem instalação nem build. Para publicar, envie a pasta inteira.

Para ver no computador, abra por um servidor local (os módulos de JavaScript não carregam com dois cliques no `index.html`). Na pasta do site:

```
npx serve
```

## Trocar as imagens

Substitua os arquivos em `imagens/` mantendo o mesmo nome. Assim não é preciso mexer no código.

| Arquivo | Onde aparece | Tamanho atual |
| --- | --- | --- |
| `treino-claro.jpg` | primeira foto do topo e galeria | 1672 × 941 |
| `foto2.jpg` | topo, "Primeira aula", turma adulta, a guarda e galeria | 764 × 508 |
| `foto3.jpg` | topo, "Já treino" e galeria | 764 × 508 |
| `foto1.jpg` | "Infantil", turma kids e galeria | 764 × 508 |
| `treino.jpg` | treino feminino | 1672 × 941 |
| `foto0.jpg` | galeria (nó da faixa) | 764 × 508 |
| `atleta.jpg` | figura em pontos na História; precisa ter fundo preto | 900 × 1125 |

As fotos de 764 px ficam pouco nítidas em telas grandes. O ideal é usar as oficiais com cerca de 1600 px de largura.

Ao trocar uma foto, revise também o texto `alt` dela em `index.html` (e em `js/interacoes.js`, no caso de `foto1` e `foto3`). Na seção "O que é a guarda?", os botões 1 e 2 apontam para os atletas de `foto2.jpg`: se a foto mudar, ajuste a posição em `.position button`, no `estilos.css`.

## Contatos

Ficam em `js/contato.js`. Ao preencher o WhatsApp de uma unidade, o link passa do Instagram para a conversa.

## Arquivos

- `index.html`: textos e estrutura
- `estilos.css`: todo o visual, com índice no topo
- `js/abertura.js`: logo animada e barra
- `js/textos.js`: entrada das letras
- `js/interacoes.js`: menu, público, turmas e galeria
- `js/combate.js` e `js/posicoes.js`: posições em 2D (nomes, textos e desenhos)
- `js/cenas.js` e `js/faixa3d.js`: faixas em 3D
- `js/point-bust.js`: figura em pontos
- `vendor/three.min.js`: three.js só com as partes usadas

## Antes de publicar

A página está com `noindex`, que a esconde do Google. Remova essa linha do `index.html` quando o site for para o ar.
