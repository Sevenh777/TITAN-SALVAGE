# TITAN Salvage 0.18.0 · Titã em pé e mina vertical
31/12/2026 · cursor/titan-vertical-3d3e · código 6457389

- src/robot.js, src/titan-glb.js e assets/models/titan.glb — o Titã fica em pé, em pose de batalha, com o braço direito erguido. O visual vem do GLB (`assets/models/titan.glb`); se o arquivo faltar, entra um modelo procedural de reserva. As peças seguem os nomes dos nós (`head`, `hand_R`, `finger_index_R_3`, `thigh_L` etc.). O modelo é escalado por igual para caber na mina, com a ponta do dedo na superfície.
- src/terrain.js — mina com fundo em −42 m. O save do terreno passa a 32 bits em milímetros. A área jogável foi a 64 m para caber a pose.
- src/main.js, src/elevator.js, src/dismantle.js, src/city.js — elevador entre a superfície e o fundo já cavado; desmontagem e ato final usam as peças em pé. Bloom leve e tone mapping destacam o brilho do núcleo e do canhão.
- Saves do mundo 3 (Titã deitado) não são aplicados no terreno novo. O original fica em `titan-salvage:p01:backup` e `titan-salvage:p01:mundo3`. Créditos, ferramentas, robôs e desmontagem seguem. O jogo só grava o formato novo depois de Continuar.
- README, docs/O-JOGO e PROXIMA-TAREFA atualizados.

## Testes
Chrome com WebGL, servidor local, sem Android físico. Sem GLB, a reserva procedural abriu. Com o GLB, a ponta do dedo aparece na duna; cavar revela a mão. Expor a mina mostrou o colosso inteiro e liberou a desmontagem (231 fixações). O jogador desce ao fundo da mina. Save do mundo 4 com 1234 CR voltou após recarregar. Save do mundo 3 com 777 CR, etapa 3 e 1 robô foi migrado, o alerta apareceu e o original permaneceu no backup. Falta testar em celular físico e numa sessão longa de escavação.

Aguardando aprovação para mesclar.
