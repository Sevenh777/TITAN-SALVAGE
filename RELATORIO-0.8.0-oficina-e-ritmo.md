# 0.8.0: oficina no deserto e novo ritmo

- Branch: `feature/oficina-e-ritmo` (commit 5a1c426). Aprovada e integrada à principal.
- Meta do usuário: 3 a 5 horas para zerar o jogo inteiro (a escavação é só a primeira parte).
- Duna de 9 m sobre o robô; a ponta de uma antena aparece como pista.
- Oficina física fora da duna; melhorias e robôs só podem ser comprados lá. Seta e distância no HUD.
- Cavadas menores, preços maiores; novos níveis: mão 2, aspirador 4, escavadeira 4.
- Robôs aspiradores mais fracos e mais caros.
- Save: versão de terreno 3. O progresso recomeça; o save anterior é copiado para `titan-salvage:p01:mundo2`.
- Arquivos: `index.html`, `src/{main,terrain,tools,bots,robot,workshop}.js`.
- Testes (navegador emulado): compra na oficina, todas as 15 etapas cavam, recarga, migração do save antigo, sem erros. Simulação de escavação: cerca de 6.700 m³ para revelar o robô (antes, o robô saía em cerca de 4 minutos com a escavadeira máxima; agora são cerca de 53 minutos nesse nível).
- Limitações: duração total não medida com jogador real; sem teste em celular físico; a oficina não tem colisão.
