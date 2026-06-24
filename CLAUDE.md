# Majo — Simulador de Rectificador de Onda Completa

Aplicación web estática (sin build step) que simula un circuito rectificador
de onda completa (puente de diodos) con carga resistiva.

## Estructura

- `index.html` — markup y panel de controles/resultados.
- `style.css` — estilos.
- `script.js` — modelo eléctrico del circuito y renderizado de las formas
  de onda en `<canvas>`.

## Cómo ejecutar

Es HTML/CSS/JS plano, sin dependencias ni build. Basta abrir `index.html`
en un navegador, o servirlo localmente:

```bash
python3 -m http.server 8000
```

## Modelo físico

- Entrada: `Vin(t) = Vm * sin(2π f t)`, con `Vm = Vrms·√2`.
- Rectificador de onda completa tipo puente de Graetz (4 diodos, D1–D4),
  dos diodos en conducción por semiciclo, caída total `2·Vd`.
- Carga puramente resistiva `R` (sin filtro de capacitor).
- Salida: `Vout(t) = max(|Vin(t)| - 2·Vd, 0)`.
- `Vdc`, `Vrms` reales se obtienen por integración numérica trapezoidal
  de `Vout(t)` y `Vout(t)²` sobre un periodo de red (`script.js`,
  `integrateMetrics`), no con la fórmula ideal `2Vm/π`, para que el
  resultado sea correcto también cuando `Vd > 0`.
- Derivadas: `Idc = Vdc/R`, `Irms = Vrms/R`, `P = Irms²·R`,
  rizado `γ = √((Vrms/Vdc)² - 1)`, eficiencia `η = (Idc/Irms)²`,
  `PIV ≈ Vm` por diodo.
- La UI muestra siempre dos columnas: caso ideal (`Vd = 0`, fórmulas de
  libro de texto) vs. caso real (con la caída de diodo configurada), para
  contraste pedagógico.

## Parámetros interactivos (index.html / script.js)

`Vrms` (10–250 V), frecuencia (50/60 Hz), `R` (1–1000 Ω) y `Vd` por diodo
(0–1.2 V). Cualquier cambio dispara `render()` en `script.js`, que
recalcula resultados y redibuja ambos `<canvas>` (tensión y corriente)
sobre 3 periodos de red.

## Verificación

Probado sirviendo el directorio con `python3 -m http.server` y
controlando Chrome headless (`playwright-core` + binario de
Google Chrome local) para confirmar: render del diagrama SVG, ausencia
de errores de consola reales, y que mover los controles actualiza la
tabla de resultados y ambas gráficas. Con `Vd=0` los valores numéricos
coinciden con las fórmulas ideales de libro de texto
(`Vdc=2Vm/π`, `Vrms=Vm/√2`), confirmando la integración numérica.
