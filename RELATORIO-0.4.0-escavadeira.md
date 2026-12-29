# Escavadeira e melhorias (versões 0.4.0 e 0.5.0)

- **Branch:** `feature/escavadeira` (aprovada por Pedro Henrique e integrada à `main`)
- **Arquivos:** `src/excavator.js` (novo), `src/tools.js`, `src/main.js`
- **O que faz:** vem depois do aspirador, custa 900 créditos (provisório). Fica ao lado do jogador e o acompanha; mira e toque fazem o braço cravar a caçamba no ponto. Não é pilotada. Segurar repete.
- **Testado:** Chrome headless com tela de celular emulada em paisagem: compra, mordida, créditos, recarregar; sem erros de console.
- **Pendente:** celular físico; desempenho e som não avaliados. A máquina não colide com o jogador nem com o robô.

## 0.5.0: níveis de melhoria
- Pá com 5 níveis (substitui pá e pá grande) e aspirador com 3; cada nível muda tamanho, cor e rendimento.
- Preços provisórios: pá 30, 60, 100, 160, 240; aspirador 350, 500, 700; escavadeira 1000 (antes 900).
- Save: campo `step` substitui `level`; saves antigos são convertidos (pá grande vira pá nível 3).
- Testado em tela emulada: todas as compras, recarregar e save antigo; sem erros de console. Celular físico pendente.
- Pedido para depois: refinar as animações, em especial a areia sendo sugada.
