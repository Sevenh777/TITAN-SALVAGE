# Próxima tarefa — Protótipo 01: escavação satisfatória

Base: [GDD](docs/GDD.md). O nome TITAN: Salvage é provisório. Escopo de implementação para a próxima etapa, ainda não iniciado.

## Objetivo
Construir uma página jogável 3D que prove a sensação de escavar e revelar um objeto maior que o jogador. Não criar toda a cidade, economia extensa, automação completa ou o robô pilotável.

## Entrega mínima
- Página web responsiva com câmera legível e interação por toque/mouse.
- Parcela pequena com solo editável e parte de um robô procedural soterrado; proporções claramente colossais.
- Ação de remover terra na posição selecionada com feedback visual, volume removido, relevo realmente alterado e revelação gradual de superfícies metálicas.
- Uma ferramenta inicial simples e uma melhoria de rendimento, se não bloquear o teste essencial.
- Reiniciar o protótipo de forma explícita. Persistência mínima se incluir moeda/melhoria.
- Interface enxuta, sem documentação de história na tela.

## Critérios
1. O jogador entende como escavar sem manual longo.
2. A geometria visível responde de forma coerente ao contato; sem pedaços flutuantes nem falsas superfícies.
3. Após várias ações, há diferença claramente observável entre início e fim.
4. Toque funciona sem depender do teclado.
5. A versão inicia sem erros de console em um navegador com WebGL.
6. Registrar o que foi testado e o que permanece pendente em Android físico.

## Fluxo
Criar branch `prototype/01-excavacao` a partir de main. Implementar somente o escopo, testar, registrar versão e commit, disponibilizar link de teste quando possível. Não publicar na main sem aprovação de Pedro Henrique. Evitar reauditorias e leituras redundantes. Fazer alterações pequenas e reversíveis.

## Estado da entrega
Protótipo inicial implementado na branch `prototype/01-excavacao`, versão 0.1.0. Consulte [relatório](docs/RELATORIO-0.1.0.md). Aguarda teste de Pedro Henrique antes de iniciar automação ou ampliar escopo.

## Protótipo 02 — direção revisada
Após teste de Pedro, trocamos a escavação rasa e horizontal pela mina vertical com titã em pé e câmera principal em primeira pessoa. Validar no Android o ritmo de escavação, animação e sons, acesso aos níveis mais profundos, ergonomia do analógico e efeitos de cada melhoria. Não iniciar desmontagem nem outros sistemas antes do feedback. Consulte [GDD](docs/GDD.md) e [relatório 0.2.0](docs/RELATORIO-0.2.0.md).
