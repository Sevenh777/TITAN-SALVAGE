# Próxima tarefa — Protótipo 01: escavação satisfatória

**Situação (28/12/2026):** versão 0.5.0 na `main`, aprovada por Pedro Henrique; ver `RELATORIO-0.4.0-escavadeira.md`.

**Fila combinada com ele:**
- Escavadeira com 3 níveis (feito na branch `feature/escavadeira-niveis`, falta aprovar).
- Oficina física no deserto: andar até ela para comprar as melhorias.
- Refinamento visual (a escavadeira está muito quadrada) e das animações, principalmente a areia sendo sugada.

**Robô completo (0.7.0):** aprovado e integrado à principal. Depois: ajustar preços e refinar o modelo.

**Concha da escavadeira (0.7.1):** corrigida, aprovada e integrada à principal.

Base: [GDD](docs/GDD.md). O nome TITAN: Salvage é provisório. Escopo original abaixo.

## Objetivo
Construir uma página jogável 3D que prove a sensação de escavar e revelar um objeto maior que o jogador. Não criar toda a cidade, economia extensa, automação completa ou o robô pilotável.

## Entrega mínima
- Página web responsiva, câmera em primeira pessoa e interação por toque/mouse.
- Cenário de deserto (areia). O ciclo de dia e noite pode ficar para depois.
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
Criar branch `prototype/01-escavacao-animada` a partir de main. Implementar somente o escopo, testar, registrar versão e commit, disponibilizar link de teste quando possível. Não publicar na main sem aprovação de Pedro Henrique. Evitar reauditorias e leituras redundantes. Fazer alterações pequenas e reversíveis.

**0.8.0 (oficina e ritmo):** aprovada e integrada à principal. Meta: 3 a 5 h para zerar o jogo. Próximo: ferramenta nova e mais melhorias; depois, desmontagem.

**0.10.0 (soprador):** aprovado e integrado à principal. O trator de lâmina foi abandonado a pedido (ficou em `feature/trator`, sem integrar). Depois: desmontagem.

- 0.11.0 integrada à main (aprovada pelo dono): desmontagem da cabeça funcionando.
- Próximo: refinamento forte no som e no visual das ferramentas de desmontagem. Depois: resto do robô.

- 0.12.0 integrada à main (aprovada pelo dono): os três atos jogáveis.
- Próximo: refinamento geral (som e visual das ferramentas, cidade, animações) e ajuste de ritmo/preços jogando de verdade.

## Horizonte · 0.13.0
- Refinamento audiovisual na branch `feature/horizonte-0.13.0`, aguardando aprovação. Consulte [o relatório](RELATORIO-0.13.0-horizonte.md).
- Próximo teste em Android físico, com e sem fones, em diferentes horas do ciclo e com bots. Conferir fluidez e se a música e os motores cansam depois de uma sessão longa. A economia continua igual à de 0.12.0.

## Horizonte · 0.13.1
- Na branch `feature/horizonte-0.13.0` do PR #3, testar no celular a pegada da pá em movimento e o fechamento dos dedos ao juntar areia. Aguardar aprovação para mesclar.

## Oficina · 0.14.0
- Branch `feature/horizonte-0.13.0`, PR #3. Conferir a aproximação da duna, a leitura das placas e o toque nos produtos em Android físico, de dia e à noite. Mescla pendente de aprovação.

## Oficina · 0.14.1
- O movimento indicado como invertido era o da mão. Conferir no celular o giro do pulso com o polegar para cima. A pá voltou ao ciclo de 0.13.1.

## Controle e rendimento · 0.14.2
- PR #3, branch `feature/horizonte-0.13.0`. Conferir no Android o toque curto, a soltura com o analógico ativo e a troca de aplicativo. Avaliar a duração da progressão com os novos rendimentos antes de mesclar.

## Areia e sons · 0.15.0
- PR #3, branch `feature/horizonte-0.13.0`. Conferir no Android o movimento da duna ao cavar repetidamente, a suavidade das quedas e a variação do som da mão e da pá com fones. Aguardar aprovação para mesclar.

## Compras na oficina e paisagem · 0.16.0
- Branch `feature/horizonte-0.13.0`, PR #3. Conferir no celular a compra direta na vitrine, com a rotação automática ligada e desligada. Aguardar aprovação para mesclar.

## Salvamento · 0.17.0
- Branch `cursor/safer-save-load-e329`. Conferir no celular o aviso de save inválido, a exportação e a importação, e se o progresso permanece ao trocar de aplicativo. Aguardar aprovação para mesclar.

## Mina vertical · 0.18.0
- Branch `cursor/titan-vertical-3d3e`. Conferir no celular a ponta do dedo, a descida pela mina, o elevador até a oficina e a migração de um save antigo. Aguardar aprovação para mesclar.
