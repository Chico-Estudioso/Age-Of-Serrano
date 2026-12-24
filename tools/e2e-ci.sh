#!/bin/bash
# Los e2e en CI. El WebKit para Linux de Playwright se cierra solo de vez en cuando, en
# una prueba cualquiera (docs/TESTING.md). Cuando pasa, el núcleo lo registra: solo si hay
# un cierre registrado por cada prueba que ha fallado se repiten esas pruebas, una vez.
# Si falla alguna más, o no hay cierres, es un fallo de verdad y sale en rojo.
npx playwright test && exit 0

crashes=$(sudo dmesg | grep -c 'traps: .* in libWPEWebKit')
failed=$(node -p "JSON.parse(fs.readFileSync('test-results/.last-run.json', 'utf8')).failedTests.length")
echo "Pruebas que han fallado: ${failed:-?}. Cierres de WebKit registrados: $crashes."
if [ "${failed:-0}" -eq 0 ] || [ "$failed" -gt "$crashes" ]; then exit 1; fi

echo '::warning::WebKit se ha cerrado solo; se repiten las pruebas que cortó.'
npx playwright test --last-failed
