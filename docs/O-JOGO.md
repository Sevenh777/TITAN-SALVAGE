# TITAN: Salvage — o que é o jogo

Versão descrita: 0.18.0. O nome é provisório. **O final está no último item (spoiler).**

## Em uma frase
Jogo 3D relaxante, em primeira pessoa, em que você desenterra um robô gigante no deserto e o desmonta peça por peça, evoluindo as ferramentas no caminho.

## Foco: ser um jogo satisfatório
Este é o critério principal. Cada ação tem que dar gosto de repetir. Na dúvida entre adicionar algo novo e deixar o que existe mais gostoso, vem primeiro o mais gostoso.

| Momento | O que o jogador tem que sentir |
| --- | --- |
| Cavar | a areia escorre pelas encostas, assenta e revela o metal aos poucos. A raspagem e a queda variam a cada gesto |
| Melhorar a ferramenta | a diferença aparece na hora, no tamanho e no ritmo |
| Desparafusar, furar, serrar | encaixe, resistência e o "soltou!", com som próprio de cada ferramenta |
| Retirar uma peça | alívio e progresso visível no depósito |
| Destruir a cidade | peso, impacto e exagero |

Antes de dar algo por pronto, pergunte: o movimento é fluido, tem resposta na imagem e no som, e dá vontade de fazer de novo?

Essa é a meta. Som e visual ainda precisam de refinamento para chegar lá.

## A ideia
Começar quase sem nada diante de uma tarefa enorme e ver ela ir cedendo. Sem inimigos, cronômetro ou punição. Meta de duração: 3 a 5 horas (ainda não medida com jogadores).

Abre em paisagem no celular e no computador. Se o navegador mantiver a tela em pé, o jogo gira a imagem e os controles juntos.

## Como se joga
1. **Cave** a duna. A ponta de um dedo marca o lugar. A escavação desce e revela a mão, o braço, a cabeça e o resto. A areia removida vira créditos. Cada nível manual aumenta o rendimento por volume em 0,5 crédito, de 10 até 18,5. Os robôs autônomos continuam em 10.
2. **Vá até a oficina** no deserto para comprar ferramentas melhores. Toque uma vez no produto exposto ou na etiqueta “Comprar” para adquirir o nível indicado. A compra é imediata e o jogo equipa a ferramenta. Se faltar saldo ou algum requisito, o toque mostra o motivo. A escavadeira fica em exposição como maquete no anexo. No fundo da mina, o elevador sobe até a superfície.
3. **Descubra o robô.** Com 98% revelado, a desmontagem é liberada.
4. **Desmonte:** mire no parafuso, no grampo ou no ponto azul e segure. Primeiro saem as placas, depois os membros, e o núcleo do peito por último.

## Controles
| Ação | Celular | Computador |
| --- | --- | --- |
| Andar | alavanca na tela | W A S D ou setas |
| Olhar | arrastar | arrastar com o mouse |
| Cavar ou desmontar | tocar ou segurar (age na mira) | clicar, segurar ou espaço |

## Escavação
| Ferramenta | Níveis | Como funciona |
| --- | --- | --- |
| Mão | 2 | um punhado por toque |
| Pá | 5 | toque para uma cavada ou mantenha pressionado para repetir. Ao soltar, conclui a cavada atual |
| Aspirador | 4 | suga a areia |
| Soprador | 3 | joga a areia para longe |
| Escavadeira | 4 | mire e a concha cava |

A partir do aspirador dá para comprar até 5 **robôs aspiradores**, que cavam sozinhos.

## Desmontagem
| Ferramenta | Preço | Solta |
| --- | --- | --- |
| Chave Phillips | grátis | parafusos |
| Parafusadeira | 500 | porcas |
| Furadeira | 900 | rebites |
| Serra | 1400 | cabos |
| Maçarico de plasma | 9000 | soldas |

São 232 fixações: cabeça, pescoço, mãos, braços, ombros, pés, pernas, coxas, quadril, abdômen e peito. Muitas peças têm mais de uma camada. As peças retiradas ficam expostas ao lado da oficina.

## Mundo
Deserto com ciclo de dia e noite (um dia dura 4 minutos). O Titã está soterrado em pé. O progresso é salvo no próprio navegador e também quando a página fica oculta. Em Áudio e opções dá para exportar ou importar o save. Se o save não puder ser lido, o original é preservado e o jogo avisa. Saves antigos com o Titã deitado mantêm créditos e ferramentas; o arquivo original fica guardado. "Recomeçar" apaga.

## Estado atual
Jogável do começo ao fim. A edição Horizonte está em teste. Faltam sessões longas e validação em celular físico.

## Rodar o projeto
HTML e JavaScript com Three.js, sem etapa de montagem. Na pasta do projeto: `python3 -m http.server` e abra `http://localhost:8000`. Precisa de internet para carregar o Three.js.

| Arquivo | Parte do jogo |
| --- | --- |
| `src/main.js` | regras, compras, controles e salvamento |
| `src/terrain.js`, `src/effects.js` | areia e partículas |
| `src/audio.js`, `audio/horizonte.mp3` | efeitos, ambiente e música |
| `src/hud.css`, `src/horizon.js`, `src/detail.js` | interface, paisagem e materiais |
| `src/robot.js`, `src/titan-glb.js`, `assets/models/titan.glb` | o Titã em pé; o GLB pode ser trocado |
| `src/elevator.js` | elevador da mina |
| `src/tools.js`, `src/excavator.js`, `src/bots.js` | escavação |
| `src/dismantle.js` | desmontagem |
| `src/city.js` | ato final |
| `src/workshop.js`, `src/sky.js` | oficina, céu e luz |

## Final (spoiler: não usar em divulgação)
Desmontado o robô, você obtém o projeto do TITAN, assiste à montagem do seu próprio gigante e o pilota numa cidade, com soco, salto e raio, destruindo os prédios.
