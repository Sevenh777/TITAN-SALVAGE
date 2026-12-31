# TITAN: Salvage — Diário de decisões de design

Registro interno das decisões conversadas com Pedro Henrique (Seti). A intenção é preservar o contexto do projeto entre sessões e agentes. Quando houver conflito com decisões antigas do GDD, prevalece a decisão mais recente confirmada pelo desenvolvedor. Uma decisão de design registrada não é autorização automática para implementar ou mesclar código.

## 2026-12-30 — Retorno à escavação vertical

**Estado:** direção aprovada em conversa. Implementação proposta na 0.18.0, ainda sem mescla na main. Base oficial consultada: 0.16.0.

### Decisões
- Manter o Titã **em pé, numa pose dinâmica de batalha**, não rigidamente apontando para cima. O modelo definitivo poderá ser elaborado no Blender.
- A primeira pista é a ponta de um dedo exposta na superfície. O jogador escava em volta e para baixo, descobrindo a mão, braço, cabeça, ombros, tronco e pernas progressivamente até revelar o colosso inteiro nos fundos de uma mina profunda.
- A escavação deve ser satisfatória em primeira pessoa. A descoberta constante e a transformação visual do terreno são o centro da experiência; não exigir lógica perfeita de construção ou simulação.
- O protótipo deitado foi experimentado pelo desenvolvedor e rejeitado: cavar muito tempo sem descobrir novas partes enfraqueceu a sensação de avanço e curiosidade.
- Preservar o trabalho já desenvolvido: oficina física e seus expositores interativos, compra direta das ferramentas, economia e progressão, estruturas ao redor da mina, sons de vento e escavação, animações e demais sistemas existentes.

### Solução proposta e aceita para o acesso à oficina
Um elevador de mineração liga a superfície à profundidade alcançada pelo jogador. Deve facilitar a ida à oficina, a compra da melhoria e a volta ao ponto de trabalho. Priorizar acesso rápido e intuitivo, sem exigir que o jogador construa o equipamento ou programe sua operação. Forma, localização e mecanismo exatos ainda serão definidos e testados.

### Critérios para a futura implementação
- Não recomeçar o projeto nem substituir sistemas que já funcionam; concentrar a modificação no modelo/pose do Titã, na mina vertical e no acesso entre os níveis.
- A cada fase da descida, o jogador deve perceber uma nova descoberta e a escala colossal do robô.
- Manter a sensação de tarefa gigantesca, mas relaxante, sem longos trechos de escavação sem recompensa visual.
- Não alterar silenciosamente os saves, o balanceamento ou a progressão dos outros atos; testar a integração e a mobilidade em Android.
- Preservar os demais atos e a surpresa final, sem divulgá-la nas prévias destinadas a novos jogadores.

### Próxima ação
Pedro poderá retomar o modelo vertical com calma. Antes de alterar código, sincronizar a versão atual do repositório e verificar os trabalhos paralelos. Este documento registra apenas o acordo, não muda a versão do jogo.
