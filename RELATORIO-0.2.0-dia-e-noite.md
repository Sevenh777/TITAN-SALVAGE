# Ciclo de dia e noite (versão 0.2.0)

- **Branch:** `feature/dia-e-noite` (aprovada por Pedro Henrique e integrada à `main`)
- **Arquivos:** `src/sky.js` (novo), `src/main.js`, `src/effects.js`
- **O que faz:** um dia completo dura 4 minutos; sol, pôr do sol, noite com lua e estrelas, amanhecer. A hora é salva junto do progresso (campo `time` novo no save `v: 1`; saves antigos continuam carregando).
- **Testado:** Chrome headless (WebGL por software), capturas em várias horas, hora mantida após recarregar, sem erros de console. O brilho noturno foi aumentado um pouco depois das capturas.
- **Pendente:** ver em celular físico, principalmente o brilho da noite. FPS não medido.
