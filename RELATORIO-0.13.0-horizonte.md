# Horizonte · TITAN Salvage 0.13.0

29/12/2026 · branch `feature/horizonte-0.13.0` · base `9c798d5` · implementação `2d36cb8` · aguardando aprovação

## O que mudou

- `index.html`, `src/hud.css`, `src/main.js` — HUD compacto, orientação até a oficina, ganho por ação, pausa e ajustes. O enquadramento de início mudou para que a mão alcance a duna. O carregamento respeita posição, hora e progresso salvos.
- `src/sky.js`, `src/horizon.js`, `src/terrain.js`, `src/robot.js`, `src/workshop.js` — chapadas, céu, bandeirolas, turbinas, dunas com marcas de vento, antena iluminada e oficina sinalizada.
- `src/detail.js`, `src/tools.js`, `src/bots.js`, `src/effects.js`, `src/excavator.js`, `src/dismantle.js`, `src/city.js` — reflexos, materiais e detalhes mecânicos, partículas, transições de ferramentas, saída das peças e refinamento do ato final. Geometrias rígidas agrupadas e fachadas instanciadas.
- `src/audio.js` e `audio/horizonte.mp3` — composição instrumental original gerada com Sound, com transição de cinco segundos entre o fim e o começo e estéreo equilibrado. Loop de 73 s. Efeitos em Web Audio com variações, vento, passos, motores, encaixes e limitação de picos. Se a trilha falhar, ambiente e efeitos continuam.
- Preferências separadas em `titan-salvage:audio-v1`. Save `titan-salvage:p01`, mundo 3, escada 2, preços e requisitos preservados. Um HTML local tem armazenamento próprio, separado da versão servida por HTTP.

## Verificação

Testes em Chromium com WebGL por software e Three.js 0.170.0 local. Sem erros JavaScript nos fluxos abaixo.

- Desktop 1152 × 648 e emulação por toque 844 × 390. Primeira escavação efetiva, créditos, compra na oficina, volumes, silêncio e redução de movimento. A trilha decodificou em dois canais com 73 s. No HTML local recarregado, saldo e preferência persistiram.
- Simulação das ações de pá, aspirador, soprador e escavadeira pelo controlador do jogo. Todas removeram areia e creditaram saldo.
- Terreno exposto em teste, remoção de um parafuso e registro no save. Comparação automática com 0.12.0 confirmou 232 identificadores e posições idênticos. Acesso direto ao ato final, ação de raio, alteração do percentual e retorno ao deserto.
- Verificação visual de dia, noite, oficina, desmontagem e ato final. Sintaxe dos módulos e `git diff --check` conferidos.

Pendentes Android físico, tempos de carregamento e FPS em aparelho, sessão completa sem atalhos e conforto auditivo em uso prolongado.
