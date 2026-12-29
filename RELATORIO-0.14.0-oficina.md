# TITAN Salvage 0.14.0 · Oficina

29/12/2026 · feature/horizonte-0.13.0 · PR #3 · código 94a1e9d

- `src/workshop.js` e `src/bots.js` — construção de madeira e chapa, anexo, iluminação, vendedor, bancadas, maquete da escavadeira, robô aspirador do jogo e expositores consultáveis.
- `src/main.js` — preços e bloqueios ligados à progressão atual, colisões, consulta por toque e guarda da ferramenta ao olhar a loja. Botões de compra e formato de save preservados.
- `src/tools.js` — a pá entra perto do jogador, avança ao recolher e só então volta com a carga. O arrasto da mão continua para perto do jogador.
- README, docs/O-JOGO.md e PROXIMA-TAREFA.md atualizados.

## Verificações
Chromium com WebGL e toque emulado a 844 × 390. Leitura dos sete grupos por toque e compra da luva por 60 créditos com saldo de 5.000 para 4.940. Inspeção visual da oficina de dia e à noite. Regressão de escavação, áudio, ferramentas, desmontagem e gravação sem erros de console antes da inversão da pá. Após a inversão, teste isolado da direção e profundidade nos cinco níveis de pá e dois de mão, inspeção de poses e validação de sintaxe. Falta avaliação em Android físico.

Aguardando aprovação para mesclar.
