# Orientações do projeto TITAN: Salvage

- Leia README.md, docs/GDD.md e PROXIMA-TAREFA.md para contexto. O GDD contém spoilers internos.
- Este é um jogo independente. Não modifique FABRIK, FABRIK 3D ou FABRIK Agro.
- O foco principal é o jogo ser satisfatório (ver "Foco" em docs/O-JOGO.md).
- Priorize um loop simples, fluido, visualmente satisfatório e acessível por toque.
- Não acrescente sistemas complexos ou dependências desnecessárias; implemente uma etapa por vez.
- Use Three.js procedural/low-poly como proposta inicial, separando simulação, representação e interface.
- Novas funcionalidades em branch dedicada; versionar, testar e descrever limitações. Merge somente com aprovação explícita.
- Não afirmar validação em Android físico quando foi usado navegador emulado. Não inventar métricas.
- Preservar saves quando existirem; alterações nas chaves/formato devem ser documentadas e testadas.
- O final deve permanecer uma surpresa para o público. Não revelar o terceiro ato em divulgação inicial.
- Entregas: relatório curto em .md com versão, branch, commit, arquivos e testes. Atualize PROXIMA-TAREFA.md ao concluir uma etapa.
