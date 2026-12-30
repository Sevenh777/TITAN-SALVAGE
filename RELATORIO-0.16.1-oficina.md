# TITAN Salvage 0.16.1 · Indicadores da oficina

29/12/2026 · `feature/oficina-indicadores-0.16.1` · código `7bc8c1f`

- `src/main.js` e `src/workshop.js` usam o catálogo da loja para destacar as compras disponíveis. A seta acompanha o produto recomendado e indica a direção quando ele sai da tela. A prioridade é a próxima ferramenta de escavação ou, durante a desmontagem, a próxima ferramenta do balcão.
- `index.html` e `src/hud.css` mostram nome e preço no topo da oficina. O saldo continua visível. As placas ganharam números maiores e um cadeado quando há pré-requisitos. O movimento reduzido desativa a pulsação.
- Segurar por pelo menos 330 ms consulta o preço. Um toque curto compra. Preços, progressão e formato do save permanecem iguais.
- Atualizados `README.md`, `docs/O-JOGO.md` e `PROXIMA-TAREFA.md`.

## Verificações

Chromium com toque simulado e rotação interna em 390 × 844. Com a luva nível 2, a seta ficou oculta com 199 CR. Com 206 CR indicou a pá de 200 CR. A consulta manteve o saldo. O toque curto equipou a pá e restaram 6 CR. Com 480 CR apareceu a pá nível 2. A indicação acompanhou a câmera e sumiu ao sair da oficina.

Na sequência de 22 compras, cada débito correspondeu ao preço esperado e o saldo salvo foi de 33.280 CR para um saldo inicial de 100.000 CR. Uma tentativa fora de ordem não gerou débito. Os testes de interação usaram quadros controlados. A inspeção visual usou a versão empacotada em 800 × 290 com WebGL. Falta validar em Android físico.

Aguardando aprovação para mesclar.
