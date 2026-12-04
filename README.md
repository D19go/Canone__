# Cânone Vivo

Protótipo de revisor de consistência narrativa. Roda no navegador, sem servidor. Você marca o texto por cores e o código confere energia, vida, inventário, ataques, nível e grupos.

## Usar
Abra `index.html` no navegador. Os dados ficam no `localStorage`.

## Desenvolver
- `src/logic.js`: regras de análise
- `src/app.html`: interface
- `python3 build.py`: gera `index.html` e `dist/canone.html`
- `node tests/logic.test.js`: testes de lógica
- `python3 tests/ui_test.py`: testes de interface (requer Playwright)

## Limitações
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
