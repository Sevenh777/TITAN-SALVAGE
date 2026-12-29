# TITAN: Salvage — Documento de design

**Revisão:** 0.1 · 28/12/2026 · **Estado:** conceito, não implementado  
**Nome provisório:** TITAN: Salvage  
**Autor do conceito:** Pedro Henrique (Seti), em colaboração com Toff.  
**Interno — contém a surpresa final.**

## 1. Visão

Um jogo 3D casual, relaxante e visualmente satisfatório em que uma pessoa começa com uma ferramenta simples para realizar uma tarefa aparentemente impossível: escavar um robô industrial colossal soterrado, desmontá-lo, recuperar componentes e construir uma operação cada vez mais automatizada. Concluído o trabalho, o jogador pode reconstruir o colosso e assumir seu controle em uma cidade estilizada.

A promessa emocional é a mudança de escala: começar minúsculo, removendo terra aos poucos, e terminar controlando o próprio gigante.

**Público pretendido:** pessoas que apreciam jogos incrementais, simuladores tranquilos, progressão visual, máquinas, robôs e ficção científica. Mobile é prioridade de design; desktop também pode testar. Não se presume demanda comercial comprovada.

## 2. Pilares

1. **Uma tarefa enorme, um gesto simples:** cada ação transforma visivelmente o mundo.
2. **Progressão tangível:** a melhoria comprada aparece no cenário e muda o ritmo do trabalho.
3. **Curiosidade por revelação:** partes diferentes do gigante emergem e mostram a anatomia mecânica.
4. **Automação acessível:** comprar e instalar é suficiente; nada de configurar rotas, lógica, esteiras ou redes industriais complexas.
5. **Sem pressão:** sem fome, manutenção obrigatória, dívidas, contratos, temporadas, punição por inatividade ou cronômetros de missão.
6. **Recompensa inesperada:** a terceira etapa é um segredo de design, não o argumento inicial de marketing.

## 3. Jornada do jogador

### Ato I — Escavar
- Uma área inicial delimitada dentro de um mundo maior. O restante do mapa pode ser visível ao longe, mas não precisa estar disponível ainda.
- Uma pequena parte metálica do gigante dá a pista inicial de onde trabalhar.
- Começar com a mão ou colher; retirar pequenas porções de terra com resposta imediata.
- Ferramentas melhores: pá, equipamento de sucção, escavadeira, sistemas de escavação autônomos. Exemplos provisórios, não catálogo final.
- Cada ação revela efetivamente a geometria soterrada; evitar trocar uma imagem por outra ou pintar um buraco sem alterar seu aspecto.
- A recompensa principal é contemplar o colosso completo, do chão, em sua verdadeira escala. Um enquadramento curto pode celebrar a descoberta, sem tirar o jogador do jogo por muito tempo.

### Ato II — Desmontar
- Começar com ferramentas manuais, removendo fixações ou peças acessíveis.
- Revelar progressivamente chapas, estrutura interna, pistões, engrenagens e módulos de energia.
- Peças retiradas aparecem fisicamente e são recuperadas como materiais/sucata. A retirada deve ser legível e gratificante.
- A venda de materiais financia ferramentas de desmonte maiores, braços robóticos, guindastes e máquinas de recuperação.
- Uma operação automatizada aparece à vista: basta comprar o equipamento e ele trabalha nos pontos liberados, sem telas de programação.
- Preservar o núcleo e componentes essenciais como progresso de reconstrução; vender sucata/excedentes. A regra pode ser ajustada em teste, mas nunca deixar o jogador incapaz de reconstruir por ter vendido um item obrigatório.
- Ganhar uma fábrica decorativa não basta: o principal resultado do desmonte é habilitar a reconstrução do gigante.

### Ato III — Reconstruir e despertar (surpresa)
- Após completar o desmonte, a opção de reconstruir o robô é revelada.
- Utilizar o núcleo e componentes recuperados; reconstrução visual progressiva proposta, sem uma nova camada de planilhas ou crafting obrigatório.
- Sequência curta e marcante: núcleo acende, peças se conectam, gigante flexiona suas pernas e se ergue. A câmera muda da escala humana para a escala do colosso.
- O jogador recebe controle do robô e o restante do mundo é aberto.
- Cidade fictícia estilizada, prédios como módulos geométricos com materiais e texturas; destruição visual simplificada, persistente se viável.
- Caminhada pesada e articulada, superpulo e pulso de energia puramente fictício como exemplos de habilidades finais de diversão sandbox. Não são exigidos no primeiro protótipo. Não construir sistemas de combate realistas, modelos de armas reais ou múltiplas ameaças.
- Final livre: brincar e explorar sem objetivos obrigatórios. Pode haver um botão de nova partida, mantendo separação entre partidas e exigindo confirmação de apagar progresso.

## 4. Loop de jogo

Ação manual → feedback visual e recurso recuperado → compra de melhoria → trabalho mais rápido/maior → nova parte revelada → nova oportunidade de melhoria.

O mundo é o indicador principal de progresso. Uma interface discreta pode mostrar dinheiro, ferramenta atual e próximo upgrade. Não exigir leitura de enciclopédias ou tutoriais extensos.

| Etapa | Ação inicial | Evolução visual | Sensação de conclusão |
| --- | --- | --- | --- |
| Escavação | Remover pequenas porções | Terra realmente recua e peças aparecem | Robô inteiro exposto |
| Desmonte | Retirar peças uma por vez | Camadas internas, máquinas trabalhando | Núcleo e componentes recuperados |
| Reconstrução | Instalar núcleo/peças | Montagem progressiva e iluminação | Titã desperta |
| Sandbox final | Pilotar o gigante | Perspectiva e deslocamento de escala colossal | Liberdade para brincar |

## 5. Economia e ritmo (hipóteses para teste)

- Uma moeda simples obtida a partir do trabalho, sem bolsa de valores.
- Melhorias aparecem em uma lista curta com custo, efeito claro e compra direta.
- No ato inicial, a primeira melhoria deve chegar cedo o suficiente para validar a sensação de evolução; tempos e preços serão ajustados após teste, não fixados agora.
- Automatização não exige atribuir tarefas, conectar máquinas, pagar salários ou monitorar combustível.
- A automação não deve apagar a opção de continuar trabalhando manualmente.
- Não assumir monetização, anúncios, compras reais ou progressão offline. São decisões futuras, se houver necessidade.

## 6. Identidade visual

Ficção científica industrial, robótica e toques cyberpunk; low-poly com silhuetas fortes, metal, sujeira e superfícies variadas. Evitar blocos completamente lisos em máquinas principais; detalhes de escala e articulação têm prioridade. Cidade final com volumes simples, materiais e texturas repetíveis, sem exigir interiores completos.

Contraste entre o pequeno trabalhador, o equipamento de escavação e a dimensão do robô. A escala de 50 m é uma referência artística provisória, não especificação física. As animações devem transmitir peso por passos, flexão e amortecimento. Áudio e música não são requisitos do protótipo; efeitos visuais suficientes para avaliar a mecânica.

## 7. Direção técnica (proposta, não contrato)
- Começar em HTML/CSS/JavaScript modular + Three.js, abordagem conhecida do desenvolvedor. Sem amarrar a uma versão não validada de bibliotecas.
- Um repositório novo; não importar o jogo FABRIK inteiro. Reutilizar conhecimentos e, se explicitamente autorizado, pequenos componentes próprios comprovadamente úteis.
- Terreno inicial dividido em regiões/partes editáveis; consultar o mesmo estado para renderização, ferramentas e futuras colisões. Atualizar somente a região modificada em vez de reconstruir o mapa inteiro a cada quadro.
- Colosso dividido em partes independentes com IDs, dependências visuais e estados soterrado/exposto/removido/reconstruído. Evitar milhares de malhas únicas para detalhes repetidos.
- Estado lógico separado das malhas, da interface e da simulação. Salvar progresso, terreno modificado, peças, equipamentos e moeda de modo versionado.
- Posição da câmera e controles precisam ser intuitivos em celular na orientação adequada; primeira etapa pode usar câmera em terceira pessoa ou perspectiva sobre a área de trabalho, a testar. Piloto do robô final pode usar terceira pessoa primeiro.
- Mundo maior/cidade: só renderizar e simular regiões relevantes, colisão simplificada em objetos, limitar partículas simultâneas. Validar suavidade e temperatura num Android real antes de prometer desempenho.
- Nenhuma dependência de controle por teclado para completar tarefas no celular. Sem sistemas de física complexos antes de validar a diversão.
- Não usar material visual ou musical protegido sem autorização/licença adequada.

## 8. Roadmap incremental
1. **P0 — Vertical slice da escavação:** uma parcela, trabalhador/representação básica, mão ou ferramenta simples, remover terra, revelação progressiva de um protótipo do robô. Testar sensação, câmera, resposta.
2. **P1 — Economia mínima e ferramentas:** recurso/moeda, melhoria comprável, visualizar diferença de rendimento, salvamento.
3. **P2 — Escavação automatizada:** primeira máquina autônoma e progresso visível; validar o loop sem menus complexos.
4. **P3 — Desmontagem:** poucas partes modulares, retorno visual e venda/recuperação de materiais; reconstrução não pode ficar bloqueada.
5. **P4 — Reconstrução:** sequência simples, gigante completo e primeira animação de caminhada.
6. **P5 — Sandbox desbloqueável:** pequena cidade de teste, liberdade de controle, objetos destrutíveis fictícios e habilidades visuais.
7. **P6 — Polimento:** escala maior se fizer sentido, legibilidade, efeitos, desempenho e testes com jogadores.

Cada etapa deve permitir um teste jogável antes de ampliar escopo. Se a reconstrução e a cidade se provarem inviáveis, preservar uma experiência de escavação/desmontagem completa e satisfatória, em vez de quebrar o restante do jogo.

## 9. Fora do primeiro protótipo
Múltiplos gigantes, mapa colossal completo, multiplayer, batalha, contratos, sistema de fome/energia do jogador, narrativa expositiva, comércio por empresas, simulação industrial detalhada, habilidades finais e monetização. Nenhuma dessas ideias é necessária para provar o núcleo do jogo.

## 10. Validação e perguntas em aberto
- É prazeroso retirar terra e enxergar a forma aparecer? Em quanto tempo a tarefa começa a parecer repetitiva?
- A primeira melhoria produz diferença realmente perceptível?
- A desmontagem dá satisfação mesmo depois da recompensa visual da escavação?
- A reconstrução funciona como prêmio e não como repetição burocrática?
- O jogador sabe o que fazer sem receber muita instrução?
- A experiência preserva sua surpresa final?
- Medir FPS e tempos de quadro em condições comparáveis; declarar simulador vs Android real.
- Definir posteriormente: nome comercial, estilo final e escala do titã, preços, número de melhorias, duração de cada fase, controles e forma de distribuição.

**Decisão atual:** criar a base independente do projeto e testar o menor recorte jogável possível. Ainda não há implementação nem teste executado.

## Decisão de direção — 28/12/2026, após o teste 01

Pedro testou o primeiro protótipo; funcionou, porém a escavação foi rápida demais e não deu a sensação de tarefa colossal. A direção foi refinada:

- O titã estará **em pé**, com um braço levantado. Inicialmente apenas a ponta de um dedo emerge. O jogador desce, revelando mão, antebraço, cabeça, ombro, tronco, pernas e pés. O resultado visual é uma mina profunda, com o titã no centro.
- A experiência principal será **em primeira pessoa**. A escala precisa ser percebida da altura humana, com ferramenta animada e terra reagindo ao contato. A visão geral serve para contemplar a mina.
- Os sons de escavação e de contato são parte da satisfação. Sem música obrigatória. Na fase de protótipo, efeitos procedurais discretos podem servir como referência; buscar gravações autorizadas de terra/metal para refinamento futuro.
- A progressão tem de começar pequena e gradualmente aumentar, sem liberar ferramentas máximas em poucos segundos. O ganho visual, o som e a escala devem compensar o ritmo.
- Protótipo 02: parcela 64 × 64, escavação vertical até cerca de 45 m e cinco ferramentas. Valores provisórios; testar feedback antes de balanceamento final.
