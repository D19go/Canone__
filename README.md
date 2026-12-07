# Cânone Vivo

Protótipo de revisor de consistência narrativa. Roda no navegador, sem servidor. Você marca o texto por cores e o código confere energia, vida, inventário, ataques, nível e grupos.

## Usar
Abra `index.html` no navegador. No navegador os dados ficam no `localStorage`; no app Android, em arquivos na pasta interna do app (um índice, um arquivo por história e um por imagem).

Na aba **Backup**, salve o arquivo fora do app: desinstalar apaga a pasta interna.

## Histórias e imagens
- O botão **▦ Histórias**, no canto superior, abre a grade de histórias. Cada história tem capítulos, personagens, regras e itens próprios.
- Em **Fichas › Personagens**, a grade mostra imagem e nome; toque para abrir a ficha e adicionar ou trocar a imagem.
- As imagens são recortadas em quadrado (320 px) e guardadas no próprio app.

## Escrever
- O cabeçalho tem **▦ Histórias** (esquerda) e **☰ Menu** (direita). O menu abre Escrever, Fichas, Relatório e Backup, a troca e o título do capítulo, a descrição e a **ordem dos capítulos** (▲ e ▼).
- O campo de texto ocupa a tela, com rolagem própria, números por linha da tela (recalculados pela largura) e a linha atual centralizada enquanto você digita.
- O rodapé tem **Salvar** (que revisa), o contador de caracteres e **＋ Capítulo**.
- Mudar a ordem dos capítulos refaz a revisão, porque o estado de um capítulo passa para o seguinte.
- **Começar do zero** e **Restaurar exemplo** ficam na aba Backup.

## Estilos de história
Em **▦ Histórias › ✎ Editar**, escolha o estilo. A conferência é a mesma; mudam os nomes, os graus e os campos exibidos.
- Asiáticos: shounen, seinen, shoujo, josei, isekai, cultivo (xianxia), murim, caçadores e sistema, mecha. Shounen, seinen, shoujo e josei são públicos-alvo, não gêneros: o preset é só um ponto de partida.
- Outros: aventura/RPG, fantasia, ficção científica, terror, mistério, romance.
- Os nomes e a lista de graus podem ser ajustados por história.
- Atk, def e spd aparecem só no estilo RPG, como referência de ficha. Não há cálculo de dano.
- As marcações **Muda nível** e **Aprende** registram evolução no meio do texto.

## Fichas
- Seção **Monstros** (ou o nome do estilo, como Antagonistas) para inimigos, com a mesma ficha dos personagens.
- Atributos livres (nome e valor) em cada personagem ou monstro, só para consulta.
- Descrição opcional na história, no capítulo, no personagem, no item, no ataque e nas proibições entre grupos.
- Um item pode conceder ataques: quem o tem pode usá-los, e perder o item volta a gerar alerta.

## Desenvolver
- `src/logic.js`: regras de análise
- `src/app.html`: interface
- `python3 build.py`: gera `index.html` e `dist/canone.html`
- `node tests/logic.test.js`: testes de lógica
- `python3 tests/ui_test.py`: testes de interface (requer Playwright)

## Limitações
- No navegador o armazenamento é limitado; no app, o limite é o espaço livre do aparelho.
- O backup inclui todas as histórias e imagens, então pode ficar grande para copiar.
- A revisão roda ao tocar em Salvar e revisar.
- Capítulos seguem a ordem; flashbacks não alteram o estado.
- Sem assinatura fixa no APK: use a aba Backup antes de atualizar.
- Detecção por nome exato ou sinônimo cadastrado. O app sugere conjugações (regulares e poucos irregulares) e sinônimos de uma lista pequena, para aprovação.
- Atk, def e spd são registrados, sem cálculo de combate.
- Não há IA integrada; o app copia um pedido para colar em um chat.

## APK
O app Android (pasta `android/`) é uma WebView com a mesma página, sem permissão de internet.
O GitHub Actions gera o APK a cada envio e publica em **Releases** como `CanoneVivo.apk`.
É um APK de depuração: a assinatura pode mudar entre execuções, e atualizar pode exigir desinstalar (apaga os dados).
