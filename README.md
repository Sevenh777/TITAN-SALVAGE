# TITAN: Salvage

**Nome provisório · Projeto independente · Pré-produção · 28/12/2026**

Uma experiência 3D relaxante de escavação, recuperação de sucata e evolução de ferramentas. Comece com quase nada diante de uma tarefa gigantesca e descubra, aos poucos, o que existe sob a terra.

## Estado
Conceito definido; ainda não existe versão jogável. Todas as metas deste documento são propostas de desenvolvimento, não funcionalidades entregues.

## Documentação interna
- [Documento de design (GDD)](docs/GDD.md) — visão completa, decisões, progressão e final (contém spoilers).
- [Próxima tarefa](PROXIMA-TAREFA.md) — escopo inicial de implementação.
- [Orientações para desenvolvimento](CLAUDE.md) — regras de trabalho.

O projeto é independente de FABRIK e FABRIK Agro. Não alterar os repositórios anteriores.

## Protótipo 0.1.0
Primeira versão em branch de desenvolvimento. Para testar localmente:

```sh
npm ci
npm run build
npm start
```

Abra http://localhost:8080. Segure ou arraste sobre a terra para escavar; créditos compram pá e pá larga. Use o botão Câmera para girar e os controles +/− para zoom; gestos de pinça, rotação e deslocamento também são aceitos. Menu permite reiniciar com confirmação. O progresso é local ao navegador.

`npm test` verifica estado lógico e persistência. O build inclui o Three.js 0.160.1 localmente, sem depender de CDN no carregamento.
