# Protótipo 01 — 0.1.0

Primeiro recorte jogável. Branch `prototype/01-excavacao`. Main não modificada.

- Terreno 32 × 32 em uma malha de 80 × 80 quadriláteros editáveis, atualização do relevo e normais.
- Gigante procedural soterrado com partes metálicas, braços, juntas, pernas e capacete; pistas visuais de metal.
- Pressionar/arrastar remove volume do terreno, produz créditos e revela geometria real; progresso calculado na região coberta pelo modelo.
- Colher, pá e pá larga: raios e taxas diferentes. Ritmo e preços provisórios para validação.
- Câmera móvel, zoom, toque, mouse, gestos de dois dedos, interface compacta e salvamento local com reinício confirmado.
- Partículas de terra reutilizadas; biblioteca Three.js incluída no build.

## Validação
- `npm ci`/instalação de dependência fixada e `npm run build`: build estático gerado.
- `npm test`: 6 testes automatizados passaram (geometria lógica, volume, limite de escavação, economia, save e progresso).
- Chrome headless WebGL/SwiftShader, viewport 915 × 412 com touch CDP emulado: início, contato, duas compras, escavação até 42%, câmera, salvar/recarregar, cancelar e confirmar reset; sem erros de console. Inspeção de capturas real da cena WebGL e layout 412 × 915.
- Não testado em Android físico: FPS, temperatura, sensação tátil e desempenho real.
- O personagem simples acompanha a área da ação como referência de escala; ainda não tem locomoção. A parcela não é um mundo completo. Sem desmontagem, reconstrução, cidade explorável, automatização ou física de componentes. O terreno tem piso definido para essa área de teste.
