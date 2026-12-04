from pathlib import Path
r=Path(__file__).parent
logic=(r/'src/logic.js').read_text().split("if(typeof module")[0]
(r/'dist/canone.html').write_text((r/'src/app.html').read_text().replace('/*LOGIC*/',logic))
body=(r/'dist/canone.html').read_text()
(r/'index.html').write_text('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'+body)
(r/'android/app/src/main/assets/index.html').write_text((r/'index.html').read_text())
