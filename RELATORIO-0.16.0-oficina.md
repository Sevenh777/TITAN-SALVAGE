# TITAN Salvage 0.16.0 · Oficina e paisagem
29/12/2026 · feature/horizonte-0.13.0 · PR #3 · código 0d5d85f

- src/workshop.js, src/main.js e src/dismantle.js — compra imediata no modelo ou na placa, com verificação de saldo e progressão. O balcão distingue as quatro ferramentas. Proteção de 480 ms após a compra para evitar débito duplo. Preços e formato do save mantidos.
- index.html, src/hud.css, src/city.js e src/main.js — remoção do painel de compras e do aviso de rotação. Abertura em paisagem, inclusive quando o navegador nega a trava de orientação. Nessa situação a página gira internamente e converte as coordenadas dos controles.
- README, docs/O-JOGO e PROXIMA-TAREFA atualizados.

## Testes
Chromium com toque simulado em 390 × 844 e 844 × 390. Bloqueio nativo recusado de propósito. Compra em modelos e etiquetas, saldo insuficiente, tentativa fora de ordem, toque duplo, arraste, pressão longa, analógico, mouse, opções e rotação com a partida aberta. A sequência de 22 compras consumiu 66.720 CR dos 100.000 de teste e o save registrou 33.280 CR. A versão empacotada também foi testada em retrato com a cena em paisagem. Falta testar em celular físico. A barra do navegador continua sob controle do sistema.

Aguardando aprovação para mesclar.
