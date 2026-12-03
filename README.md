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
- Um capítulo só; o estado final não passa para o próximo.
- Detecção por nome exato.
- Atk, def e spd são registrados, sem cálculo de combate.
- Não há IA integrada; o app copia um pedido para colar em um chat.
