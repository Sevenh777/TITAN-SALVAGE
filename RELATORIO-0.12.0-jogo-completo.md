# TITAN: Salvage 0.12.0 · Jogo completo (primeira versão)

Branch: `feature/jogo-completo` (a partir da main 574f6c8). Integrada à main com aprovação do dono. Contém o final (spoiler).

## O que entrou
- Desmontagem do robô inteiro: 232 fixações; cabeça, pescoço, mãos, antebraços, braços, ombros, pés, pernas, coxas, quadril, abdômen e peito, em camadas.
- Quinta ferramenta: maçarico de plasma (9000).
- Depósito das peças dos dois lados da oficina; seta até a peça da vez.
- "Projeto do TITAN obtido" e botão "Montar o seu TITAN".
- Final: montagem animada, gigante de pé em uma cidade, andar, soco, salto e raio, prédios destrutíveis, percentual destruído.

## Arquivos
`src/city.js` (novo), `src/dismantle.js`, `src/main.js`, `src/robot.js`, `src/effects.js`, `index.html`.

## Save
Mesma chave e formato; ids das fixações da cabeça preservados. A cidade destruída não é salva.

## Testes (Chrome emulado, 844x390 com toque)
- As 232 fixações saem em sequência no link de teste (com créditos dados pelo teste).
- Montagem, caminhada, raio, soco, salto, voltar ao deserto, recarregar e recomeçar sem erros.

## Limites e pendências
- Não testado em celular físico; som não ouvido; FPS não medido.
- Duração e preços não validados jogando do começo ao fim.
- Refinamento de som e visual das ferramentas, da cidade e das animações ainda por fazer.

Links de teste: `window.TITAN_TESTE="desmonte"` e `"final"` (saves separados).
