# MVP — Conversor de Coordenadas Topográficas

## 1. O que é

Programa que lê o arquivo **LandXML exportado pelo Leica Captivate** (`.xml`) e mostra, de forma organizada, cada ponto da topografia com suas coordenadas **Norte, Este e Cota**, agrupado por tipo (MS, PI, NW, EN, RN…).

Usuário final: engenheiro. Ele só precisa abrir o programa, soltar o arquivo e copiar/exportar os dados.

## 2. Estado atual (MVP v0.1)

| Item | Situação |
|---|---|
| Ler `<CgPoint>` do LandXML | Feito |
| Agrupar por tipo (prefixo do nome) | Feito |
| Juntar leituras repetidas (`MS-6`, `MS-006`, `MS-0006`) | Feito (coluna "Ponto normalizado") |
| Filtro por texto, papel e tipo | Feito |
| Copiar N E Z de um ponto | Feito, texto original |
| Exportar CSV | Feito, texto original |
| Nomear cada tipo (o que "MS" significa) | Feito, salvo no navegador |
| Atualização automática | **Não feito** (ver seção 5) |

### Regra de ouro dos dados
As coordenadas **nunca são convertidas para número**. O texto do XML é mostrado, copiado e exportado exatamente como está (`7455929.987000` continua `7455929.987000`). Só a ordenação usa o valor numérico, internamente.

Ordem dos valores no `<CgPoint>`: **Norte, Este, Cota** (confirmado no `<Grid n= e= hghthO=>` do mesmo arquivo).

### Removido a pedido do engenheiro
Distância de inclinação, distância horizontal, estação/instrumento e número da leitura.

## 3. Estrutura do projeto

```
index.html      só a estrutura da página
css/style.css   toda a aparência (tema claro/escuro automático)
js/parser.js    lê o XML e classifica os pontos (sem mexer na tela)
js/app.js       tela: carregar, filtrar, agrupar, copiar, exportar CSV
MVP.md          este documento
```

Sem dependências, sem build, sem internet. Abre com duplo clique em `index.html`.

## 4. Pesquisa: como distribuir e atualizar de graça

Requisito: o engenheiro instala **uma vez** e recebe as atualizações sozinho; custo zero para você.

### Opção A — PWA hospedado no GitHub Pages (recomendada para começar)
- O app é o próprio site. O engenheiro abre o link no Chrome/Edge e clica em **"Instalar"**: vira ícone na área de trabalho, abre em janela própria e **funciona offline**.
- **Atualização automática:** você publica (push) e na próxima vez que ele abrir o app, o navegador baixa a versão nova. Detalhe importante: o navegador só detecta mudança se o arquivo `sw.js` (service worker) mudar, então a cada versão se altera um número de versão dentro dele. Também vale chamar `registration.update()` ao abrir e mostrar um aviso "Nova versão, recarregar".
- **Custo:** R$ 0 (GitHub Pages grátis para repositório público; HTTPS incluso).
- **Vantagens:** zero instalação de programa, sem alerta do Windows, sem certificado, funciona sem mudar o código atual (JS puro).
- **Limites:** só roda no navegador (Chrome/Edge); sem associar `.xml` ao app no Windows; em iOS a atualização é menos confiável (não é o caso de PC).
- Repositório público significa código público. Os dados do engenheiro **não** sobem a lugar nenhum: o XML é lido localmente no navegador.

### Opção B — App de desktop com Tauri v2 + GitHub Releases (evolução)
- Gera um instalador `.exe`/`.msi` pequeno (usa o WebView do Windows, sem embutir Chromium). O mesmo HTML/CSS/JS atual roda dentro dele.
- **Atualização automática:** plugin oficial `tauri-plugin-updater`. O app consulta um `latest.json` em `github.com/<usuario>/<repo>/releases/latest/download/latest.json`; a ação oficial `tauri-apps/tauri-action` compila, assina e publica tudo a cada tag de versão. As atualizações precisam de assinatura própria do Tauri (gerada com a CLI, grátis).
- **Custo:** R$ 0 (Tauri e GitHub Actions/Releases são gratuitos em repositório público).
- **Atenção:** sem certificado de assinatura de código da Microsoft, o Windows SmartScreen mostra "Windows protegeu o computador" na instalação. O engenheiro precisa clicar em *Mais informações → Executar assim mesmo*. Certificado pago não faz parte do plano gratuito.
- **Exige:** Rust e Node no seu PC para compilar (o engenheiro não precisa de nada).

### Opção C — Electron + electron-updater
Funciona e também usa GitHub Releases, mas o instalador é bem maior (embute Chromium) e tem o mesmo aviso do SmartScreen sem assinatura. Só vale se algum dia precisar de recursos que o Tauri não cobre. **Descartada.**

### Comparativo

| | A) PWA + GitHub Pages | B) Tauri + GitHub Releases | C) Electron |
|---|---|---|---|
| Custo | R$ 0 | R$ 0 | R$ 0 |
| Instala | 1 clique no navegador | instalador .exe | instalador .exe (grande) |
| Atualiza sozinho | Sim | Sim (assinatura Tauri) | Sim |
| Aviso do Windows | Não | Sim (sem certificado) | Sim (sem certificado) |
| Offline | Sim | Sim | Sim |
| Esforço agora | Baixo | Médio | Médio |

### Linguagem e ferramentas
- **Agora:** JavaScript puro, como está. Zero ferramentas, zero risco.
- **Quando o projeto crescer** (mapa, conversão UTM/lat-long, vários formatos): migrar para **TypeScript + Vite** (ambos gratuitos). TypeScript evita erros de tipo em coordenadas; Vite gera o pacote final e tem plugin PWA (`vite-plugin-pwa`) que automatiza o service worker e a atualização.
- Conversão de coordenadas futura: biblioteca gratuita **proj4js**.

## 5. Plano

1. **Fase 1 (agora):** validar com o engenheiro o que ele vê e copia. Ajustar colunas.
2. **Fase 2 — distribuição:** criar repositório no GitHub, ativar Pages, adicionar `manifest.webmanifest` + `sw.js` com versão e aviso de atualização. Entregar o link ao engenheiro.
3. **Fase 3 — melhorias:** nomes reais dos tipos de fábrica (MS, PI…), conversão UTM ↔ lat/long, visualização 2D dos pontos, outros formatos de exportação (TXT/DXF).
4. **Fase 4 (se pedirem .exe):** empacotar com Tauri v2 e ativar o updater via GitHub Releases.

## 6. Perguntas em aberto para o engenheiro

- O que significam os prefixos MS, PI, NW, EN, RN? (para nomear os grupos)
- Ele quer o CSV com ponto ou vírgula decimal (Excel em português costuma pedir vírgula)? Hoje sai com o ponto original do arquivo.
- Precisa dos pontos de controle separados dos medidos?
- Qual sistema de coordenadas/fuso (para futura conversão a lat/long)? O arquivo diz `CoordinateSystem name="None"`.

## 7. Fontes da pesquisa

- [Tauri v2 — Updater plugin](https://v2.tauri.app/plugin/updater/)
- [Tauri v2 — atualizações com GitHub Releases (DEV)](https://dev.to/eddie_mate/tauri-v2-auto-updates-without-maintaining-latestjson-14de)
- [web.dev — atualização de PWA](https://web.dev/learn/pwa/update)
- [PWA em GitHub Pages (exemplo)](https://github.com/you-win/github-page-pwa)
- [Electron — assinatura de código](https://electronjs.org/docs/latest/tutorial/code-signing)
- [Electron auto-update em 25 releases (DEV)](https://dev.to/ryuji_saas/lessons-from-building-electron-auto-update-across-25-releases-1ah7)
