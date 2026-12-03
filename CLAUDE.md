# Balance Mensual — contexto del proyecto

App web personal de Joaco para llevar gastos, ingresos y proyectos personales mes a mes.
Reemplaza un spreadsheet de Google ("Gastos mensuales") que tenía una hoja por mes.

Este archivo es el contexto para retomar el trabajo desde Claude Code en la terminal.
Se diseñó y armó en una sesión de Claude en el navegador; acá está todo lo decidido y lo que falta.

## Qué resuelve

Cada mes tiene: ingresos (sueldo en USD o pesos), gastos fijos, gastos variables,
ahorros e inversiones (pesos o USD), consumos de tarjeta en pesos y en dólares (varias tarjetas,
corte entre dos personas, número de cuota y marca de "fijo"), alquiler compartido, y un balance
que arrastra del mes anterior. Sumado a eso:
- **Freelance**: proyectos (uno por cliente o trabajo), cada uno con sus propios ingresos y gastos,
  cuya ganancia neta se suma al balance del mes. En el código se llaman `proyectos`.
- **Presupuesto**: un reparto ideal de lo que entra (por defecto 60% fijos, 15% variables,
  10% inversiones, 15% ahorros) comparado contra lo real del mes. Vive en `config.presupuesto`,
  vale para todos los meses; cada parte tiene una `fuente` (la lista de la que sale el monto real).

A futuro la idea es venderla: cuentas con login de Google, cada usuario con sus datos.

## Stack y decisiones

- **Vanilla JS, sin build step.** Se sirve como archivos estáticos: anda igual en localhost,
  en GitHub Pages y abierto desde el disco. No hay npm, bundler ni framework a propósito —
  la app es chica y así el deploy es copiar archivos.
- **Scripts clásicos, no módulos ES**, para que también funcione con `file://`.
  Todo cuelga del namespace `window.BM`. El orden de carga importa:
  SDK de Firebase → `data.js` → `cotizaciones.js` → `firebase-config.js` → `nube.js` → `store.js` → `table.js` → `app.js`.
- **Persistencia:** `localStorage` siempre (cache, abre al instante, anda offline) + **Firestore**
  cuando hay sesión. Sin config de Firebase (o con `file://`) la app funciona local, sin login.
- **Firebase** (proyecto `balance-mensual-joaco`, Firestore en `southamerica-east1`):
  - Auth con el SDK compat (`firebase-app-compat` + `firebase-auth-compat` desde gstatic),
    login con Google por popup (redirect si el popup está bloqueado).
  - Firestore **por REST, sin SDK** (`js/nube.js`): el SDK pesa ~550 KB. Documentos:
    `usuarios/{uid}` = `{json: "{version, config}"}` y `usuarios/{uid}/meses/{id}` = `{json: "{mes}"}`.
    Se suben solo los documentos que cambiaron, en un `:commit`. `mesActivo` no se sube (es de cada dispositivo).
  - Reglas en `firestore.rules`: cada uid lee/escribe solo lo suyo. Para cambiarlas, crear un
    ruleset nuevo y actualizar el release `cloud.firestore` (API firebaserules) o desde la consola.
  - Sync (`store.js`): cache local por uid (`balance-mensual:v1:<uid>`). Al abrir y al volver a la
    app: si hay cambios locales sin subir (`...:pendiente`) ganan ellos; si no, manda la nube.
    Cada edición sube con un debounce de 1,2 s. Último en escribir gana, por mes.
- **PWA**: `manifest.webmanifest` + `sw.js`, para instalarla desde Chrome en el celular.
- Idioma de la UI, comentarios y nombres de variables: español. Formato de números es-AR.

## Estructura

```
index.html        shell para localhost / GitHub Pages (registra el service worker, carga Firebase Auth)
artifact.html     mismo shell sin <html>/<head>, solo para publicar como Artifact de Claude
css/styles.css    tokens de color (tema claro y oscuro) + componentes
js/data.js        utilidades de formato/parseo, datos de ejemplo (BM.seed) y cuenta nueva (BM.estadoVacio)
js/cotizaciones.js     dólar blue y UVA desde APIs públicas, con cache local (BM.cotizaciones)
js/firebase-config.js  config web de Firebase (pública por diseño; null = modo local)
js/nube.js        login con Google y lectura/escritura en Firestore por REST (BM.nube)
js/store.js       estado, cache local + sync, CRUD de filas, cálculos derivados (BM.store)
js/table.js       componente de tabla editable reutilizable (BM.table.render)
js/app.js         shell, navegación y render de las 10 vistas
dev.sh            levanta un servidor local y abre el navegador
sw.js             service worker (red primero, cache de respaldo; nunca cachea la API de Firestore)
firestore.rules   reglas de seguridad de Firestore
icons/            iconos PWA (192, 512, maskable)
```

## Ideas clave del código

- **Todas las tablas son el mismo componente** (`BM.table.render(mount, cfg)`): columnas
  declarativas con `type` (`text`, `money`, `usd`, `pct`, `cuota`, `moneda`, `opciones`, `check`, `calc`),
  edición in-place, agregar fila con Enter en la última, borrar con undo.
- **Cuentas tipo Excel en las celdas numéricas** (`money`/`usd`/`pct`): escribir `=20+23`
  y confirmar (Enter o salir del campo) guarda el resultado (43) en el campo real y la
  cuenta en `row[col.key + "Formula"]` (ej. `montoFormula`), que es lo único nuevo — el
  resto de la app sigue leyendo `row[col.key]`, un número plano, sin saber que hay una
  fórmula atrás. Al reabrir la celda se ve la cuenta de nuevo (cursor al final, para poder
  seguir sumando), no el resultado. `BM.table`'s `evaluarFormula()` es un parser propio de
  4 operaciones y paréntesis (sin `eval`/`Function`); una cuenta inválida no rompe el valor
  anterior y avisa por toast. Mientras se escribe una cuenta (empieza con "="), no se
  actualiza el store en cada tecla — recién al confirmar, como en una planilla real.
- **Los cálculos viven en un solo lugar**: `store.calc()` devuelve todos los totales del mes.
  Nada de totales calculados a mano en las vistas.
- **Re-render selectivo**: al tipear en un input NO se vuelve a dibujar la tabla (se perdería
  el foco). Se actualizan solo los nodos con `data-calc` vía `BM.refreshDerived()`.
  El re-render completo pasa al cambiar de vista, de mes, o al agregar/borrar filas.
- **Tarjetas en gastos (modelo v2)**: `calc().totalGastos` = gastos fijos + variables +
  `totalTarjetas` (tu parte en pesos + tu parte en USD × dólar del mes + tarjetas de otros).
  Ya no existen las filas "auto" en las listas de gastos: `normalizar()` las saca al migrar
  datos v1 (`migrarTarjetasAGastos`) y, si el total de un mes cambia (consumos que no se
  sumaban o filas auto repetidas), deja `mes.avisoTarjetas` (aviso en Gastos, se descarta
  con "Ya lo revisé"). `state.version` es 4; todo cambio de modelo sube la versión.
- **Balance encadenado**: `calc().balanceAnterior` se calcula solo = balance final del mes
  anterior (orden por id). `mes.balanceAnterior` se usa solo en un mes "de arranque": el
  primero, o uno con `balanceArranque: true` (checkbox en la vista Balance, o crear un mes
  sin "seguir la cuenta"). `crearMes`/`borrarMes` marcan arranque cuando cambia el primer mes.
- **Balance del mes** = ingresos + freelance − gastos − (ahorros + inversiones del mes).
- **Números a la argentina** (`U.numeroAR`/`parseNum`, también dentro de las fórmulas):
  coma = decimal; punto que agrupa de a 3 = miles ("1.500" = 1500); si no, decimal ("4.99").
- **Tarjetas**: `config.tarjetas` = `[{id, nombre}]`; cada consumo tiene `tarjeta` (id) y `fijo`.
  La vista Tarjetas muestra una sección por tarjeta, con dos tablas (pesos y dólares) filtradas
  por esa tarjeta vía `cfg.filtro` en `BM.table.render` — la lista real (`mes.tarjetaPesos`)
  sigue siendo una sola, el filtro es solo de qué se ve en cada tabla.
- **Presupuesto por fila, no por lista** (`row.disfrute`, booleano): cada gasto de
  `gastosFijos`/`gastosVariables` y cada consumo de `tarjetaPesos`/`tarjetaDolares`/
  `tarjetasTerceros` se marca Fijo o Disfrute con una casilla propia, sin depender de en
  qué lista vive la fila. `calc()` arma `realFijo`/`realDisfrute` sumando por esa marca
  (usando "tu parte" en las tarjetas compartidas) y son los que alimentan las fuentes
  `gastosFijos`/`gastosVariables` de `config.presupuesto` — reemplazan a `totalFijos`/
  `totalVariables`, que siguen existiendo pero ahora son solo para "en qué lista está
  cada cosa" (Resumen, la vista Gastos), no para Presupuesto. De las tarjetas cuenta solo tu parte.
- **Ahorro e inversión acumulados**: `mesActual().ahorroAnterior`/`inversionAnterior`
  siguen siendo editables a mano por mes (a diferencia de `balanceAnterior`, ahora
  `crearMes()` los arrastra siempre, sin depender del checkbox de arrastrar balance).
  Cada uno tiene su propia moneda (`ahorroAnteriorMoneda`/`inversionAnteriorMoneda`,
  ARS por defecto): si se pone en USD, `calc()` lo pesifica con el dólar de ESE mes
  (misma lógica que `enPesos()` para las filas de movimientos) — así alguien que
  piensa su ahorro en dólares edita ese número directamente mes a mes, sin convertir
  nada a mano. Cuando `crearMes()`/`recalcularAcumulados()` arrastran el valor del mes
  anterior, siempre queda en ARS (ya salió de un cálculo, no de una carga manual).
  `store.recalcularAcumulados()` (botón en Ajustes → Meses) recorre los meses en orden
  y deja el "antes de este mes" de cada uno igual al final del anterior — para arreglar
  cadenas cortadas, como los meses importados de un Excel que no tenía este campo.
- **Vivienda**: `config.viviendaTipo` ("alquiler" | "hipotecario") solo cambia las etiquetas de la
  vista Balance ("Alquiler compartido"/"Hipoteca compartida", etc.); la lista `alquiler` (persona,
  monto, %) es la misma para los dos casos. Se cambia con dos botones en Ajustes → Vivienda.
- **Freelance: reparto por proyecto** (`proyecto.pct`, 100 por defecto): para un proyecto con
  un socio, el gasto se resta primero del ingreso (`netoTotal`) y recién sobre eso se aplica el
  %. `calc().proyectos[].neto` ya es tu parte — es lo que se suma a `gananciaProyectos` y al
  balance del mes; `netoTotal` queda disponible para mostrar el neto completo del proyecto.
- **Tarjetas de otros** (`mes.tarjetasTerceros`): algo que se compró con la tarjeta de otra
  persona y se le paga en cuotas; no se reparte (es todo tuyo). Misma forma que un gasto simple
  (`desc, monto, cuota, fijo`); su total entra solo en `totalTarjetas`.
- **Ahorros e inversiones acumulados**: `mes.ahorroAnterior`/`mes.inversionAnterior` son el total
  de antes de este mes (como `balanceAnterior`); las listas `ahorros`/`inversiones` son el
  *movimiento* del mes (puede ser negativo). `calc().ahorroFinal`/`inversionFinal` = anterior +
  movimiento. Al crear un mes siempre arrastran estos dos (se reencadenan con el botón de Ajustes). Ojo:
  **Presupuesto sigue comparando el movimiento del mes** (`totalAhorros`/`totalInversiones`)
  contra el % de meta, no el acumulado — son cálculos distintos aunque compartan la lista.
- **Cuentas del mes y Día a día** (modelo v4): en la UI, `gastosFijos` se llama **"Cuentas del mes"**
  y `gastosVariables` **"Día a día"** (los nombres internos no cambiaron). Cada cuenta tiene
  `pagado` y `fechaPago`. `calc().totalFijos` (y `realFijo`/`realDisfrute` de Presupuesto) suman
  **solo lo pagado**; lo pendiente va en `pendienteFijos`/`cantPendientes`, y `balanceSiPagasTodo` =
  balance del mes − pendiente. La pestaña Cuentas es un checklist ("Por pagar" con botón Pagar, que
  pide el monto, acepta `=20+23` y guarda la fecha con `store.pagarCuenta`; "Pagado" con ↶ =
  `store.despagarCuenta`). "Editar cuentas" muestra la tabla de siempre para agregar/borrar/renombrar.
  `crearMes` copia las cuentas como por pagar (monto de referencia, sin fecha); los datos previos
  migran como pagados. Al crear un mes desde el diálogo, la fila de la hipoteca pasa sola a la cuota
  de ese mes (`actualizarCuotaHipotecaDelMes` en app.js). Los meses se siguen creando a mano.
- **Necesario / Gusto** (`row.disfrute`, false = Necesario): en la UI es una etiqueta que se toca para
  alternar (columna tipo `etiqueta` de `BM.table`, `COL_TIPO` en app.js), en cuentas, día a día y
  tarjetas. Presupuesto llama a sus partes "Necesidades"/"Gustos" (`normalizar` renombra los nombres
  de fábrica viejos). El "fijo" de las tarjetas se muestra como "Se repite": "fijo" ya no se usa en la UI.
- **Mes nuevo** (`store.crearMes`): copia gastos fijos (pendientes de pago) y alquiler con monto; de tarjeta copia los
  consumos `fijo` y las cuotas que siguen, avanzando la cuota ("5/9" → "6/9"; la última no pasa).
  Se muestran como solo lectura con un badge.
- **Personas dinámicas**: `config.personas` es una lista `[{id, nombre}, ...]`, no hay tope de
  dos. La primera de la lista es "vos": su parte de la tarjeta es la que cuenta como gasto tuyo
  (`c.tuTarjetaPesos`/`tuTarjetaUsd` en `calc()`). Cada fila de tarjeta guarda el monto de cada
  persona en un campo con su `id` como nombre (`row[persona.id]`); por eso las dos primeras
  personas mantienen los ids fijos `"p1"`/`"p2"` en la migración, así los datos guardados antes
  de esta lista siguen sirviendo sin tocar cada fila. `BM.table.render` arma esas columnas al
  vuelo recorriendo `config.personas`. En Ajustes, "Personas" y "Tarjetas" son listas editables
  con `minRows: 1` (nunca se puede borrar la última).
- **`normalizar()` en store.js** completa lo que les falta a datos guardados con versiones
  anteriores (ej. `inversiones`, `config.presupuesto`). Todo campo nuevo del modelo pasa por ahí.
- **Cotizaciones** (`js/cotizaciones.js`): blue de hoy de dolarapi.com, históricos de blue y UVA
  de api.argentinadatos.com, y el UVA de los próximos días de la API v4 del BCRA (variable 31;
  el BCRA publica el UVA hasta el 15 del mes siguiente). Todas con CORS abierto. Cache en
  `localStorage` (`balance-mensual:cotizaciones`, no se sube a la nube), se refresca si tiene más
  de 1 h. `uvaEn(fecha)` da el publicado o, a futuro, lo proyecta con el ritmo de los últimos 30 días
  (`estimado: true`). La vista Cotizaciones tiene los dos gráficos (SVG a mano, sin librería) y un
  botón para usar el blue como dólar del mes.
- **Hipoteca UVA** (`config.hipoteca`, vale para todos los meses): capital en UVAs (o un monto en pesos
  + su fecha, en `montoPesos`/`fechaOtorgamiento`: el otorgado o el saldo del home banking), TNA, plazo, primera cuota, sistema francés/alemán, cuota del banco
  opcional (pisa la calculada), monto en pesos de la primera cuota (`primeraCuotaPesos`, trae días de
  interés extra), seguros en pesos y `pct` (tu parte). `store.cronogramaHipoteca(uvaEn)`
  arma todas las cuotas; la vista Hipoteca muestra la del mes activo y la lleva a Gastos fijos con
  `store.cargarCuotaHipoteca()` (fila marcada `hipoteca: true`; se copia al mes siguiente y se
  actualiza con el botón). No se suma sola a los gastos.
- **La vista va en la URL** (`#presupuesto`), así recargar o compartir el link abre la misma vista.

## Diseño

- Idea: contabilidad. A favor en tinta (`--positive` = `--ink`), en contra en rojo (`--negative`).
  El naranja (`--brand`) es marca e interacción, nunca un signo de plata.
- Barra lateral bordó (`--rail`), fondo casi neutro. Tipografía única: **Archivo** (Google Fonts)
  usando su eje de ancho: expandida y pesada en títulos y montos grandes, normal en el cuerpo,
  cifras tabulares (`.num`) en tablas.
- Lo único ruidoso es el hero del Resumen: naranja si el mes cierra a favor, rojo si cierra en
  contra, con la cuenta Ingresos + Freelance − Gastos = Balance debajo. El resto, sobrio.

## Correrlo local

```bash
./dev.sh          # sirve en http://localhost:5173 y abre el navegador (./dev.sh 8080 para otro puerto)
```
Hace falta un servidor (no abrir el archivo directo) para que funcionen el service worker
y la instalación como PWA.

## Estado actual

Publicada en GitHub Pages: https://joacogalli.github.io/balance-mensual/
(repo público `JoacoGalli/balance-mensual`, deploy automático desde `main`).

Con login de Google y datos en Firestore. Diez vistas (Resumen, Ingresos, Freelance, Gastos,
Presupuesto, Tarjetas, Alquiler y balance, Hipoteca, Cotizaciones, Ajustes), edición de todas las tablas, alta/baja de filas,
creación de meses nuevos copiando los gastos fijos y arrastrando el balance, export/import
de un JSON con todos los datos, tema claro y oscuro, y layout mobile con nav inferior.

Los datos que trae de fábrica son **ficticios** (Ana y Martín, Agosto 2026), con la estructura
del spreadsheet. **El repo es público: nunca poner datos reales en `js/data.js`.** Los datos reales
de Joaco van a Firebase; el Excel ("Gastos mensuales.xlsx") está en `.gitignore`.

**Import del Excel (hecho, 2026-09-12):** 29 meses, de mayo 2024 a septiembre 2026. Cada hoja se
llama por el mes en que se paga el resumen: la hoja "Octubre 2026" es septiembre 2026. El resultado
es `balance-mensual-historial.json` (ignorado por git), que se carga desde Ajustes → Importar archivo.
Validado: los gastos totales de cada mes coinciden con los del Excel. Detalles:
- De sep 2024 a oct 2025 el Excel no tiene ingresos cargados.
- Donde la fórmula "Tarjeta" del Excel no coincidía con la suma de consumos, hay una fila de gasto
  "Ajuste para cuadrar con el Excel".
- Los ingresos "Free-lance" quedaron en un proyecto "Freelance"; Joaco los reparte entre sus
  proyectos reales.
- Se generó **antes** de que existieran personas dinámicas, tarjetas de terceros y ahorro/inversión
  acumulados: al importarlo, `ahorroAnterior`/`inversionAnterior` arrancan en 0 en todos los meses
  (la migración no tiene de dónde sacar ese dato). Conviene poner el total real en el mes más
  reciente después de importar.

## Próximos pasos

1. Venderla: ya es multiusuario (cada cuenta de Google tiene sus datos y arranca vacía). Falta
   onboarding, planes/pagos, y una landing.
2. Ideas para después: gráfico de evolución por categoría, presupuesto por categoría con alerta,
   duplicar un consumo en cuotas hacia los meses siguientes automáticamente.

## Convenciones

- Nada de dependencias nuevas sin una razón concreta; la gracia es que no haya build.
- Cualquier lógica de plata va a `store.calc()`, no a las vistas.
- Los colores salen siempre de los tokens de `css/styles.css`, nunca hardcodeados,
  así el tema oscuro sigue funcionando.
- Al tocar archivos cacheados, subir la versión de `CACHE` en `sw.js`.
