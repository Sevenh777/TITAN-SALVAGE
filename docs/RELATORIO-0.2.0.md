# TITAN: Salvage — Protótipo 02 · 0.2.0

**Branch:** `prototype/02-mina-vertical`, baseada na primeira versão em teste. Main preservada.

## Alterações
- Titã procedural em pé com um braço erguido: início pela ponta de um dedo, depois mão, antebraço, cabeça/ombro, tórax, pernas e pés. Pés apoiados no fundo previsto da mina.
- Campo 64 × 64 unidades, malha 128 × 128 quadriláteros; profundidade do fundo em -44 unidades (cerca de 45 m desde a superfície). Solo realmente muda de geometria, com camadas de cor, partículas e textura de grãos.
- Visão principal primeira pessoa, analógico de movimento, olhar ao arrastar, mira com alcance limitado e botão de pressionar para escavar. WASD e espaço no desktop. Visão geral para inspecionar a mina e retorno à borda. Colisão aproximada com o titã, aderência à superfície e descida gravitacional simples.
- Colher e quatro melhorias com ritmo menos agressivo: pá, pá reforçada, coletor portátil e industrial. Preços/rendimento provisórios.
- Animação da ferramenta em ciclos, retirada efetiva no contato, representação visual da terra e partículas reutilizadas; sons procedurais de terra/contato, opção de silenciar. Não são gravações profissionais.
- Indicadores de descobertas, profundidade e percentual, salvamento com posição e melhorias.
- Nova chave versionada v2, separada da v1: o mapa anterior não é migrado nem apagado.

## Testes e limitações
- `npm test`: 9 testes automatizados, incluindo conservação de volume, profundidade, amostragem do relevo, upgrades e persistência versionada.
- Build estático local gerado com Three.js 0.160.1.
- Chrome WebGL/headless com toque emulado, 915 × 412: alvo inicial, escavação (aproximadamente 0,8 m em 7,5 s no ambiente simulado), movimento pelo analógico, salvamento/reload, troca de visão, controle de som, recuperação de posição, reset e layout 412 × 915. Sem erro de console na execução registrada.
- Inspeção visual do titã totalmente exposto em **estado isolado preparado para inspeção**, não uma partida completa; a profundidade e a geometria foram verificadas separadamente. Não há validação de conclusão pelo jogador real.
- Android físico, áudio ouvido em aparelho e desempenho real pendentes; partículas não são simulação granular individual. Sem desmontagem, reconstrução, automação ou sandbox final.
