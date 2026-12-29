# Areia e sons · 0.15.0
29/12/2026 · feature/horizonte-0.13.0 · PR #3 · código fe17ebd

- src/terrain.js e src/main.js — redistribuição local da areia a 30 passos por segundo, em oito direções. A mobilidade cai até a areia assentar em até 2,6 segundos sem novo corte. O deslocamento natural não rende créditos.
- src/effects.js, src/tools.js e src/excavator.js — grãos seguem a inclinação, com atrito e queda da carga em filete. As partículas são visuais. A areia vendida não retorna à duna.
- src/audio.js e audio/areia.mp3 — 11 amostras de raspagem e sete de queda geradas e editadas para o jogo. Combinações por ferramenta, variações de timbre, duração e posição estéreo. Formato de save e tabela de créditos mantidos.
- README, docs/O-JOGO e PROXIMA-TAREFA revisados.

## Validação
No Chromium, três cortes somaram 19,75 unidades de volume. Após quatro segundos, os mapas serializados foram iguais a 30, 60 e 120 FPS simulados. O erro de volume ficou abaixo de 0,0001 unidade. O teste de rendimento conservou a progressão em 18 níveis. A versão empacotada carregou os dois áudios e alternou as tomadas durante escavações sucessivas. Falta avaliar no Android físico, sobretudo desempenho e conforto em sessões longas. Mescla pendente.
