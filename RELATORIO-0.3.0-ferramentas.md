# Ferramentas, grãos e paisagem (versão 0.3.0)

- **Branch:** `feature/ferramentas` (aprovada por Pedro Henrique e integrada à `main`)
- **Arquivos:** `src/bots.js` (novo), `src/effects.js`, `src/tools.js`, `src/main.js`, `index.html`, `docs/GDD.md`
- **Areia:** grãos pequenos em várias cores no lugar dos triângulos.
- **Ferramentas:** mão, pá (30), pá grande (120), aspirador (350), robô aspirador (500, encarece a cada compra, até 5). Preços provisórios.
- **Celular:** aviso para virar em paisagem; tenta travar a orientação onde o navegador permitir.
- **Save:** mesma chave; campos novos `level` e `bots`. Save com `shovel: true` vira `level: 1`.
- **Correção:** o balão de dica bloqueava o toque na areia.
- **Testado:** Chrome headless (WebGL por software): compra das ferramentas, aspirar segurando, robôs cavando e rendendo créditos, recarregar, save antigo, aviso em retrato; sem erros de console.
- **Pendente:** celular físico, especialmente desempenho com grãos e 5 robôs. FPS não medido. O som do aspirador não foi ouvido.

## 0.3.1
Mira no centro: a ferramenta age onde a mira aponta; tocar ou segurar em qualquer lugar da tela. Testado em tela emulada em paisagem.

## 0.3.2
Corrige o olhar que podia travar no celular (a causa provável era o pedido de tela cheia no primeiro toque, agora removido; cada dedo é acompanhado separadamente). Testado com toque emulado, inclusive andando e olhando juntos. O problema não foi reproduzido no emulador; falta confirmar no celular.
