# 0.10.0: soprador

- Branch: `feature/soprador` (commit: ver histórico da branch). Aprovada e integrada à principal.
- Substitui a ideia do trator (abandonada a pedido). Fica entre o aspirador e a escavadeira, com 3 níveis.
- Segurar na tela sopra: riscos de vento, grãos em jato que quicam na duna, nuvem de areia e cratera crescendo na mira (0.10.1 tirou o cone claro, que parecia lanterna; 0.10.2 usa grãos 3D com a cor e a luz do chão e faz a superfície ondular onde o vento bate; 0.10.3 organiza vento, grãos e ondulação num cone que nasce na ponta do bico).
- Preços do aspirador e da escavadeira reajustados para caber a etapa.
- Save: campo novo `ladder: 2`; quem já estava na escavadeira continua nela.
- Link de teste separado: `window.TITAN_TESTE = 'blower'`, chave `titan-salvage:teste-blower`.
- 0.10.4: corrigido o chão piscando ao redor da oficina (duas superfícies na mesma altura; defeito presente desde a 0.8.0). 0.10.5: a pedido, a moldura extra foi removida e há um só chão em volta.
- Arquivos: `index.html`, `src/{main,tools,effects}.js`.
- Testes (navegador emulado): soprar rende créditos (35 em 3,4 s no nível 1), cratera visível nas capturas, recarga, sem erros. Som não ouvido; sem teste em celular físico.
