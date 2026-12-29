# TITAN: Salvage 0.11.0 · Desmontagem da cabeça

Branch: `feature/desmontagem-cabeca` (a partir de main d72e266). Integrada à main com aprovação do dono, que testou e confirmou que funciona.

## O que entrou
- Com o robô 98% revelado aparece o botão "Desmontar a cabeça" (e "Voltar a escavar").
- Quatro etapas, mirando no ponto azul e segurando: viseira (4 parafusos, Chave Phillips), laterais (6 porcas, Parafusadeira), crista (4 rebites, Furadeira), núcleo (3 cabos, Serra).
- Ferramentas compradas na oficina: Parafusadeira 500, Furadeira 900, Serra 1400. Recompensas: 600, 1000, 1500, 3000.
- Peças removidas ficam expostas ao lado da oficina.
- Perto da cabeça, durante a desmontagem, a visão sobe (andaime imaginário).

## Arquivos
`src/dismantle.js` (novo), `src/main.js`, `src/robot.js`, `src/tools.js`, `src/effects.js`, `src/terrain.js`, `index.html`.

## Save
Mesma chave; campo novo `desm {kit, done}`. Save sem o campo carrega normalmente.

## Testes (Chrome emulado, 844x390 com toque)
- As 17 fixações saem na ordem, três compras na oficina, recarga mantém o estado, sem erros.
- Jogo novo não mostra os botões de desmontagem; save antigo mantém os créditos.

## Limites
- Não testado em celular físico; som não ouvido; FPS e preços não validados em jogo real.
- Só a cabeça. A exigência de 98% revelado não foi jogada do começo até lá.

Link de teste: `window.TITAN_TESTE="desmonte"` (save separado, robô já descoberto).
