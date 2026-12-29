# Delgado Team

Site estático, sem instalação nem build. Para publicar, envie a pasta inteira.

Para ver no computador, abra por um servidor local (os módulos de JavaScript não carregam com dois cliques no `index.html`). Na pasta do site:

```
npx serve
```

## Trocar as imagens

Substitua os arquivos em `imagens/` mantendo o mesmo nome. Assim não é preciso mexer no código.

| Arquivo | Onde aparece | Tamanho | Origem |
| --- | --- | --- | --- |
| `sensei.jpg` | primeira foto do topo e galeria | 2220 × 1250 | foto do Sensei Renato |
| `solo.jpg` | topo e galeria | 2000 × 1125 | [Unsplash](https://unsplash.com/photos/finxP8-YEDc) |
| `adulto.jpg` | topo e turma adulta | 1600 × 1067 | [Unsplash](https://unsplash.com/photos/F2PTHpyMGGY) |
| `primeira-aula.jpg` | "Primeira aula" | 1600 × 1067 | [Pexels](https://www.pexels.com/photo/38732380/) |
| `infantil.jpg` | "Infantil", turma kids e galeria | 1600 × 1066 | [Pexels](https://www.pexels.com/photo/7988768/) |
| `treino.jpg` | "Já treino" | 1600 × 1067 | [Unsplash](https://unsplash.com/photos/ipLwOIFm_qQ) |
| `feminino.jpg` | treino feminino | 1600 × 1067 | [Pexels](https://www.pexels.com/photo/38732386/) |
| `guarda.jpg` | "O que é a guarda?" | 1600 × 1067 | [Pexels](https://www.pexels.com/photo/38731875/) |
| `dojo.jpg` | galeria | 2000 × 1124 | [Unsplash](https://unsplash.com/photos/MS_RP-Lba0U) |
| `faixa.jpg` | galeria | 1006 × 566 | recorte da foto do sensei |
| `sensei-pontos.jpg` | figura em pontos na História; precisa ter fundo preto | 900 × 1125 | recorte da foto do sensei |

As fotos do Pexels e do Unsplash são de uso livre e mostram outros praticantes. O ideal é trocá-las pelas da equipe, com cerca de 1600 px de largura.

Ao trocar uma foto, revise também o texto `alt` dela em `index.html` (e em `js/interacoes.js`, no caso de `infantil` e `treino`). Na seção "O que é a guarda?", os botões 1 e 2 apontam para os atletas de `guarda.jpg`: se a foto mudar, ajuste a posição em `.position button`, no `estilos.css`.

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
- `js/point-bust.js`: sensei em pontos
- `vendor/three.min.js`: three.js só com as partes usadas

## Antes de publicar

A página está com `noindex`, que a esconde do Google. Remova essa linha do `index.html` quando o site for para o ar.
