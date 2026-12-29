# Protótipo 01: escavação (versão 0.1.1)

- **Branch:** `prototype/01-escavacao-animada`, integrada à `main`
- **Arquivos:** `index.html`, `src/main.js`, `src/terrain.js`, `src/robot.js`, `src/tools.js`, `src/effects.js`
- **Three.js:** 0.170.0 via jsDelivr
- **Save:** `localStorage`, chave `titan-salvage:p01`, formato `v: 1`

## O que existe
Primeira pessoa no deserto; mão e pá (30 créditos, permite segurar); animação em fases (cravar, arrastar, erguer, jogar); areia que escorrega; parte de cima de um robô soterrado; sons sintetizados; salvamento; recomeçar.

## Testado (Chrome headless com WebGL por software)
- Início sem erros, em tela de computador e tela de celular emulada.
- Toque e clique iniciam a escavada; segurar com a pá repete; controle na tela move.
- Areia e ferramenta persistem após recarregar.
- Cavando toda a área por script, o indicador de revelado chega a 100%.

## Pendente
- Pedro Henrique testou e aprovou a animação da areia; aparelho não registrado. Aquecimento e FPS não foram medidos.
- Ciclo de dia e noite.
- Ajuste de preços e ritmo depois de jogar.

## Rodar localmente
`python3 -m http.server` na pasta do projeto e abrir `http://localhost:8000`.

## Outras versões no repositório
Já existiam as branches `prototype/01-excavacao` e `prototype/02-mina-vertical`, com outra implementação. Esta branch é independente e não altera nenhuma delas.

## 0.1.1
Olhar invertido corrigido: arrastar para a direita vira para a direita, e arrastar para cima olha para cima.
