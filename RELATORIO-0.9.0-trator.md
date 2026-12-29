# 0.9.0: trator de lâmina

- Branch: `feature/trator` (commit: ver histórico da branch). Não integrada.
- Nova ferramenta entre o aspirador e a escavadeira, com 3 níveis. O jogador dirige pelo analógico (para os lados vira) e a lâmina rebaixa a areia à frente.
- Preços do aspirador e da escavadeira reajustados para caber a nova etapa.
- Save: campo novo `ladder: 2`; quem já estava na escavadeira continua nela.
- Link de teste separado: `window.TITAN_TESTE = 'dozer'` usa a chave `titan-salvage:teste-dozer`.
- Arquivos: `index.html`, `src/{main,terrain,tools,dozer}.js`.
- 0.9.1: a pedido, mais sensação de retirada: corte mais fundo, velocidade menor, 40% da areia vai para leiras laterais, monte irregular na lâmina, mais grãos e areia cortada mais escura (vale para todas as ferramentas). Balanço líquido do trator igual.
- Testes (navegador emulado): compra, avanço rendendo créditos, migração do save, sem erros. Não testado em celular físico; ritmo não medido com jogador.
