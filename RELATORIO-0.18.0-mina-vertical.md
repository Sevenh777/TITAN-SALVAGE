# TITAN Salvage 0.18.0 · Titã em pé e mina vertical
31/12/2026 · cursor/titan-vertical-3d3e · código 6457389

- src/robot.js, src/titan-glb.js e assets/models/titan.glb — o Titã fica em pé, em pose de batalha, com o braço direito erguido. O visual vem do GLB v2 (`assets/models/titan.glb`); se o arquivo faltar, entra um modelo procedural de reserva. As peças seguem os nomes dos nós. O canhão esquerdo substitui a lâmina. O modelo é escalado por igual para caber na mina, com a ponta do dedo na superfície.
- src/dismantle.js — no GLB, a desmontagem usa os parafusos, grampos, conectores e `dismantle_point_*` do modelo. A ordem é placas de armadura, depois membros, e o núcleo do peito por último. Saves antigos da desmontagem procedural continuam legíveis; se já estavam no fim, o núcleo permanece obtido.
- src/terrain.js — mina com fundo em −42 m. O save do terreno passa a 32 bits em milímetros. A área jogável foi a 64 m para caber a pose.
- src/main.js, src/elevator.js, src/dismantle.js, src/city.js — elevador entre a superfície e o fundo já cavado; desmontagem e ato final usam as peças em pé. Bloom leve e tone mapping destacam o brilho do núcleo e do canhão.
- Saves do mundo 3 (Titã deitado) não são aplicados no terreno novo. O original fica em `titan-salvage:p01:backup` e `titan-salvage:p01:mundo3`. Créditos, ferramentas, robôs e desmontagem seguem. O jogo só grava o formato novo depois de Continuar.
- README, docs/O-JOGO e PROXIMA-TAREFA atualizados.

## Testes
Chrome com WebGL, servidor local, sem Android físico. Sem GLB, a reserva procedural abriu, com a desmontagem antiga. Com o GLB v2, a ponta do dedo aparece na duna, `blade_L` não existe e `cannon_emitter_L` existe. A primeira etapa da desmontagem é a ombreira esquerda, com 6 alvos; um parafuso foi trabalhado até 53% e a placa sumiu ao terminar a etapa. A última etapa é o núcleo do peito. Save antigo com ids `0.0` e 220 itens concluídos manteve o robô desmontado. Save do mundo 4 e migração do mundo 3 já tinham sido conferidos nesta branch. Falta testar em celular físico e numa sessão longa de escavação.

O dono aprovou a mescla na main.
