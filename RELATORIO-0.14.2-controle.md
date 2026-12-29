# Controle e rendimento · 0.14.2
29/12/2026 · feature/horizonte-0.13.0 · PR #3 · 97b9f52

Em src/main.js, a repetição por ponteiro exige captura ativa. Perda de foco, saída da página, troca de ferramenta e fim dos toques limpam entradas. Em src/tools.js, ajuste de volume, tamanho da carga e créditos por volume. Preços, robôs autônomos e saves preservados. README, docs/O-JOGO e PROXIMA-TAREFA atualizados.

## Testes
Chromium, tela 844 × 390, simulação de toque com quadros controlados e desenho da cena desativado. Sem entrada, zero golpes. Toque curto, um golpe. Pressão prolongada, dois golpes em 1,25 s e nenhum novo após soltar. Também passaram cancelamento, soltura sobre a interface, perda de foco, arraste de câmera e mudança de visibilidade com espaço pressionado.

No terreno reiniciado em (0, −3), 60 passos/s, uma ação por nível ou três segundos para ferramentas contínuas. Taxa em créditos/s pelo tempo nominal do ciclo, sem contar a espera do primeiro toque.

| Equipamento | Créditos/s por nível |
|---|---|
| Mão | 1,95 / 3,13 |
| Pá | 4,96 / 6,09 / 7,37 / 8,55 / 9,66 |
| Aspirador | 12,36 / 15,19 / 18,59 / 22,58 |
| Soprador | 27,06 / 32,79 / 39,37 |
| Escavadeira | 47,82 / 59,03 / 72,28 / 87,26 |

Valores locais, dependentes da areia disponível. Sem reprodução confirmada do incidente original em Android físico. Duração da campanha completa ainda não medida. Mescla pendente.
