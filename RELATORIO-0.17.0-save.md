# TITAN Salvage 0.17.0 · Salvamento
31/12/2026 · cursor/safer-save-load-e329 · código 962fda9

- src/main.js, src/terrain.js e src/dismantle.js — o save inteiro é conferido antes de qualquer dado entrar no jogo. Terreno de outro tamanho, JSON quebrado ou campos inválidos não são aplicados pela metade. O original fica em `titan-salvage:p01:backup` e o jogo não grava por cima até o jogador escolher Continuar ou Recomeçar. Saves atuais e a migração da escada (`ladder`) e do mundo antigo seguem iguais. Formato `v: 1` mantido.
- index.html e src/hud.css — aviso em português quando o carregamento falha, com Continuar e Baixar save original. Em Áudio e opções: Exportar save e Importar save. O diálogo rola em tela baixa.
- O jogo também salva quando a página fica oculta. Falha ao gravar mostra um aviso curto.
- README, docs/O-JOGO e PROXIMA-TAREFA atualizados.

## Testes
Chrome com WebGL, servidor local. Ida e volta: cavar, salvar e recarregar manteve os créditos (0,75 CR gravados e lidos). Save antigo sem `ladder` com etapa 11 virou escavadeira na etapa 14 e 321 CR. Save de mundo 2 recomeçou e copiou o original para `titan-salvage:p01:mundo2`. JSON `{broken`, desmontagem inválida e terreno de outro tamanho foram recusados, o jogo começou limpo, o aviso apareceu e o `pagehide` não sobrescreveu o original. Continuar voltou a gravar e manteve o backup. Ocultar a página gravou 42 CR. Falha simulada de cota mostrou o aviso e manteve o save anterior. Exportar gerou `titan-salvage-save.json`; importar restaurou 1.234 CR; arquivo inválido foi recusado. Conferidos o diálogo em 1280×720, 844×390 e retrato 390×844. Falta testar em celular físico.

Aguardando aprovação para mesclar.
