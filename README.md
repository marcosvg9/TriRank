# TriRank · Temporadas 2027 y 2026

[Web pública](https://marcosvg9.github.io/TriRank/) · [Actualizaciones](https://github.com/marcosvg9/TriRank/actions)

## Buscador de carreras · 27/12/2026

En [España → Media y larga](https://marcosvg9.github.io/TriRank/#2027/espana/distancia) pulsa una cita para abrir su ficha. Los filtros indican qué información se ha comprobado: 29 fichas, 12 con distancias, 10 con tramos de precio, 3 con desnivel de bici y 3 con aforo. Las pruebas nacionales y profesionales que comparten sede siguen teniendo su propia entrada.

- Las fuentes de cada ficha se enlazan dentro de ella. Entre ellas: [100x100 Half](https://100x100half.com/es/empuriabrava), [Half Madrid](https://halfmadrid.com/index.php/inicio/informacion/), [ICAN](https://www.icantriathlon.com/informacion/), [FCTRI](https://www.triatlo.org/competicions/informacio/?idcompeticio=270610), [IRONMAN](https://www.ironman.com/races/im-vitoria) y [T100](https://t100triathlon.com/marbella/participate/).
- En `source_data/race_guides.json` la clave es `AAAA-MM-DD:identificador` (primer día y clave del calendario español o ID del circuito). Cada ficha tiene fecha de revisión `checked`, fuente `source` y, si procede, enlaces de tarifas e inscripción. `courses` separa las modalidades: `km` en orden natación, bici y carrera, `bikeUp` en metros y `fees` como pares [última fecha incluida, euros]. Un final nulo significa «hasta cierre», no una garantía de plaza.
- La revisión de fuentes es editorial. `race-guide.mjs` selecciona automáticamente el tramo por fecha de Madrid, sin consultar inventario. `capacity` es el cupo total; `soldOut` requiere anuncio explícito de agotamiento general. No se restan inscritos al aforo. Para actualizar una ficha, contrasta la edición y la modalidad, edita los campos y la fecha de revisión, y ejecuta `node pages.mjs`. Las pruebas verifican las claves, fuentes, segmentos y cambios de tarifa. La guía queda integrada en el HTML, también sin conexión.

## Fichas y agenda española · 27/12/2026

Cada nombre en las ligas abre una [ficha de club](https://marcosvg9.github.io/TriRank/#2026/espana/club/EUS045). Se cruzan las tablas por código FETRI y se conservan los cortes de cada equipo, sin sumar disciplinas ni categorías. La única equivalencia manual es Cornellà (CAT047 en la lista provisional masculina y CAT027 en resultados). El gráfico representa el puesto general. Si aún no hay resultados para 2027, se muestra el dorsal provisional y, cuando existe, el histórico de 2026 etiquetado por separado.

La [agenda de media y larga distancia](https://marcosvg9.github.io/TriRank/#2027/espana/distancia) combina las sedes de los circuitos internacionales con una selección editorial de calendarios autonómicos y organizadores. Entre las fuentes están [Cataluña](https://www.triatlo.org/COMPETICIONS/default.aspx?idany=2027&mod=tot&oficial=-1), [Comunidad Valenciana](https://www.triatlocv.org/calendario/) y [Madrid](https://triatlonmadrid.org/competiciones/calendario/). No se rastrean automáticamente los calendarios autonómicos. En `source_data/spain.json`, registrar cada sede en `regions` y añadir la distancia como sexto campo de las citas D: MD, LD o MD+LD. Las pruebas T100 del circuito se distinguen con 100 km. Se mantiene una cita por prueba con ambas distancias si comparten ficha de evento.

## Ligas nacionales de clubes · 27/12/2026

[España → Ligas de clubes](https://marcosvg9.github.io/TriRank/#2027/espana/triatlon/men/1) incluye triatlón y duatlón, ambas categorías y las tres divisiones. El último segmento del enlace es la división. El selector anual mantiene la liga, el sexo y la división.

- Primera y Segunda: `clubs.mjs` lee los resultados de [FETRI Live](https://live.triatlon.org/leagues), une cada jornada por código de club y conserva la posición, los puntos netos y el valor descartado de cada corte. La clasificación final cuenta seis de siete jornadas. Si el descarte está repetido se señala con asterisco, sin asignarlo arbitrariamente a una fecha.
- Tercera: si no hay tabla conjunta en la fuente de ligas, se cruzan los puestos oficiales por clubes y relevos por parejas de Albacete y Roquetas. TriRank aplica las tablas de 90 y 60 hasta el puesto 15 y desempata por clubes, después parejas. Los puestos posteriores no aportan puntos. Sin puesto se conserva el estado publicado, sin inventar una salida. Se muestran solo los clubes con presencia en los resultados, no las preinscripciones. [Ascensos de duatlón](https://triatlon.org/noticias/diablillos-de-rivas-femenino-y-penota-dental-masculino-confirman-sus-titulos-en-la-liga-nacional-de-duatlon-en-albacete/) y [triatlón](https://triatlon.org/noticias/las-jornadas-de-roquetas-de-mar-deciden-cambio-de-lideres-en-la-liga-iberdrola-y-la-liga-suzuki-de-triatlon-2026/). En Segunda femenina de duatlón, el ascenso de Squali sigue la confirmación federativa y no el orden del empate en el fichero.
- [Bases 2026](https://triatlon.org/wp-content/uploads/2025/12/Circular.8.25-Competiciones-Bases-Reguladoras-competiciones-federadas-oficiales-de-ambito-estatal-2026.pdf#page=151) y [bases 2027](https://triatlon.org/wp-content/uploads/2026/12/Circular.7.26-Competiciones-Bases-Reguladoras-competiciones-federadas-oficiales-de-ambito-estatal-2027.pdf#page=158). La composición provisional de 2027 se conserva en `source_data/club_rosters_2027.json` hasta disponer de resultados. Las zonas de ascenso y descenso son orientativas antes de la resolución oficial. Las renuncias, exclusiones o cambios de sede requieren revisión.
- `node clubs.mjs` revisa 2027 en la tarea diaria. `node clubs.mjs --archive` refresca 2026 de forma explícita. Los archivos `source_data/leagues_AAAA.json` se indexan por deporte, sexo y división. Cada fila incluye código, nombre, dorsal y puntos; `cuts` guarda [posición, neto, descarte] y `ranks` los puestos de las dos pruebas cuando la tabla es calculada. Si cambia un identificador de campeonato, revisar `events` en `clubs.mjs`. Si cambia el calendario o la normativa, revisar `club-model.mjs`. No se reemplaza una tabla válida por otra anterior o incompleta. `node pages.mjs` incluye la auditoría de `qa_clubs.mjs`.

## Centro de competición · 26/12/2026

- [Inicio](https://marcosvg9.github.io/TriRank/#2027/inicio), [calendario](https://marcosvg9.github.io/TriRank/#2027/calendario), [comparador](https://marcosvg9.github.io/TriRank/#2027/comparar) y [camino a LA28](https://marcosvg9.github.io/TriRank/#2027/la28). Enlaces permanentes por categoría, atleta, carrera y duelo. Las citas descargables son archivos ICS de día completo, no horas de salida.
- `hub.js`, `hub.css` y `landscape.svg` se incluyen en el HTML local y en el sitio instalable. Las fichas de carrera muestran resultados de atletas presentes en el ranking y no necesariamente todos los participantes. Se enlaza al organizador si no hay lista de salida verificada. Las diferencias de tiempo se calculan respecto al ganador de la categoría, cuando consta el tiempo. Los parciales de T100 proceden de las [tablas PTO](https://stats.protriathletes.org/t100/results).
- `history.mjs` guarda cortes por temporada, circuito y categoría en `source_data/history.json` al construir con `node pages.mjs`. La primera ejecución fija el punto de partida sin reconstruir el pasado. Si varían puestos, totales o desgloses se añade un corte. Las flechas muestran el cambio entre los dos últimos cortes. Una publicación puede incluir varias pruebas. `qa_history.mjs` comprueba idempotencia, independencia y fechas. El archivo se guarda en Git junto con los datos.
- [España](https://marcosvg9.github.io/TriRank/#2027/espana): selección nacional de [FETRI](https://triatlon.org/noticias/fetri-lanza-el-calendario-de-competiciones-nacionales-e-internacionales-en-el-ano-2027/) y [100x100 Half](https://100x100half.com/es/competiciones), combinada con las sedes internacionales de TriRank. Para actualizar la selección manual, editar `source_data/spain.json`: fecha, etiquetas N (nacional), L (liga), D (media/larga), P (popular), I (internacional), sede, prueba y clave de fuente.
- `starts.mjs`: sincronización diaria de programas Elite de World Triathlon (T50 y T100 con ficha compatible, próximos 100 días). `node starts.mjs --all` amplía el horizonte y `--test` valida Hamburgo 2026 sin guardar. Las listas de espera no se consultan. Se conserva la última consulta si falla la lectura. Los cambios se notifican al volver a abrir la web. En IRONMAN solo se enlazan documentos PRO identificables por sede, año y distancia; no se extraen nombres de PDF. Sin datos verificados se remite al organizador. En Marbella T100 el programa y el anuncio de categoría difieren: no intercambiar programas.
- `extras.mjs` actualiza relevos, Top 160 mundial por sexo y horarios de emisión de tres sedes IRONMAN; `--all` incluye todas las próximas y refresca Aichi. `allocation.mjs` simula el [sistema LA28](https://stillmed.olympics.com/media/Documents/Olympic-Games/LA28/TRI-LA28-Qualification-System.pdf): 2 del anfitrión, 4 de los Mundiales de relevos, 16 del ranking de relevos, 21 individuales, 2 invitaciones y 5 + 5 New Flag por sexo, con reasignación de vacantes. Francia representa el [resultado de Hamburgo](https://www.triathlon.org/events/2026-world-triathlon-mixed-relay-championships-hamburg/results?program=678089). Los demás Juegos continentales y el Mundial de relevos 2027 necesitan resultados confirmados antes de sustituir los controles hipotéticos. No se predicen renuncias, continuidad de federación ni elegibilidad final. `qa_hub.mjs` controla las 55 plazas, límites, vías, agenda e inscritos.

## Temporada 2027 · revisión del 25/12/2026

- `season27.mjs`: calendario y reglas por circuito. [World Triathlon, 23 de diciembre](https://triathlon.org/news/triathlon-world-tour-announces-single-day-t50-world-championship-record-t50-prize-fund--new-triathlon-world-tour-finals) prevalece sobre anuncios previos: T50 sustituye a WTCS, Hamburgo decide el Mundial y Doha el Tour. No se asigna al Tour la escala olímpica. Las fechas son ventanas de evento, no necesariamente el día de salida.
- [LA28](https://triathlon.org/news/the-olympic-qualification-pathways-to-the-la28-start-line) sigue acumulando resultados. Las Copas y los Championship son el calendario del Tour, no un listado exhaustivo de clasificatorios continentales. Las citas de 2026 siguen en la tabla para justificar el total.
- [IRONMAN](https://www.ironman.com/proseries/pro-series-schedule): 16 sedes; Chattanooga separada por género. [Reglas](https://www.ironman.com/proseries/about-ironman-pro-series). Para Mont-Tremblant se utiliza el [20 de junio de la ficha](https://www.ironman.com/proseries/races/im703-mont-tremblant).
- [PTO, vías y puntos para Qatar](https://t100triathlon.com/media-releases/triathlon-world-tour-unveils-t100-world-championship/). [Marbella](https://t100triathlon.com/media-releases/registrations-open-for-2027-marbella-t100-triathlon/) está en la relación masculina, pero falta en la tabla general; el fin de semana procede del anuncio de la sede.
- Desde enero, `sync.mjs` llama a `live.mjs` y escribe los resultados de la temporada en `source_data/live_2027.json`. Se validan identidad, temporada, calendario, resultados y suma. No se importan tablas 2026 como nuevas. Hasta disponer de rankings oficiales 2027, los formatos de publicación futuros no se pueden probar de extremo a extremo. Si cambia un identificador o el formato, revisar Actions. Las nuevas carreras y modificaciones de calendario requieren revisar las fuentes y actualizar season27.mjs.
- `features.js`: selector persistente, calendario, fichas por nombre normalizado y país, favoritos, avisos locales y simulador de resultados. Los datos locales no se sincronizan entre dispositivos. No hay avisos push. Simulación local sin alterar totales: tiempo de IRONMAN, tres resultados T100 2027 o variación neta en los demás casos. Los títulos de clasificación directa no se infieren.

## Archivo 2026

Web instalable e independiente. Con Node 24, `node pages.mjs` genera los HTML locales y la carpeta pública `dist/`. Para previsualizar: `python -m http.server 8772 --bind 127.0.0.1 --directory dist`. En el móvil abre la web HTTPS en Safari o Chrome y elige «Añadir a pantalla de inicio» o «Instalar». Tras la primera carga se guarda una copia sin conexión.

## Publicación y actualización

En GitHub: Settings → Pages → Source → GitHub Actions. En Actions → TriRank → Run workflow se puede iniciar una revisión manual. Cada envío a main valida y publica dist. La tarea diaria (06:23 UTC) ejecuta `node sync.mjs`, guarda en main solo datos modificados y vuelve a publicar si hay novedades. Requiere permiso de escritura en main para el bot. Consulta Actions para detectar errores o reactivar la programación si GitHub la suspende por inactividad.

Si falla una fuente, se recupera su última copia, se procesan las demás y se marca un aviso de fallo en Actions. No se garantiza la actualización inmediata. Las fechas de la interfaz corresponden al ranking, no a cada comprobación.

Alcance del importador histórico: WTCS, IRONMAN y T100 de 2026, y LA28. World Triathlon se lee desde /api/rankings y sus desgloses; LA28 incorpora columnas nuevas según esos resultados. Se conservan estados históricos sin puntos, pero los nuevos que no figuren en el desglose requieren contrastar la tabla de salida. T100 usa el calendario 2026 y sus tablas de puntos y resultados. IRONMAN revisa la clasificación completa de 2026 y los resultados de Kona y Zell; las otras carreras se conservan del histórico. Antes de cambiar de temporada hay que configurar calendarios, reglas, importadores y controles de referencia. No se mezclan automáticamente temporadas.

Aplicación HTML autocontenida que reúne cuatro clasificaciones profesionales oficiales, con listas masculina y femenina completas, detalle por carrera, resultados computables/descartados, pruebas futuras y filtros de búsqueda, país, Top 40 y España.

Datos comprobados el **25 de diciembre de 2026**.

## Archivos

- `triathlon_rankings_2026.html`: archivo principal. Funciona directamente con `file:///...`, sin servidor, paquetes, backend ni conexión a Internet.
- `wtcs_2026_top40.html`: alias compatible con la entrega anterior; contiene exactamente la misma aplicación ampliada.
- `triathlon_2026_data.json`: copia legible de todos los datos incorporados al HTML.
- `wtcs_2026_data.json`: extracción WTCS original y auditable.
- `source_data/*.json`: extracciones oficiales normalizadas de ranking olímpico, IRONMAN y T100.
- `build_rankings.mjs`: constructor reproducible que separa datos y presentación y vuelve a generar los dos HTML y el JSON unificado.
- `world.mjs`: actualiza WTCS y LA28; `download.mjs` descarga IRONMAN y T100.
- `update_ironman_after_nice.mjs`: importador histórico de la actualización de Niza.
- `import_series_results.mjs`: importa páginas oficiales guardadas de IRONMAN y T100 de 2026.
- `qa_rankings.mjs`: auditoría automática de integridad, Top 40, sumas, carreras y funcionamiento autocontenido.

Aunque se conserva el nombre histórico `top40`, el selector predeterminado muestra la **clasificación completa**. El control «Top 40» permite reducirla cuando se desee.

## Cobertura oficial

| Clasificación | Hombres | Mujeres | Corte de los datos |
|---|---:|---:|---|
| WTCS | 191 | 155 | Final de Pontevedra, 27 de septiembre de 2026 |
| Olympic Qualification Ranking LA28 | 315 | 243 | 7 de diciembre de 2026, tras Dubái |
| IRONMAN Pro Series | 328 | 157 | Final de Kona, 10 de octubre de 2026 |
| T100 Race To Qatar | 49 | 52 | Final de Qatar, 12 de diciembre de 2026 |

World Triathlon publica sus totales y sus marcas de cómputo en los desgloses del ranking. Las tablas oficiales de carrera aportan además los abandonos y las llegadas sin puntos de los atletas clasificados. IRONMAN incorpora los resultados de Kona y los puntos publicados de Zell am See. T100 combina la tabla completa de puntos con las posiciones y los estados de las tablas de carrera.

En T100, los totales que PTO deja vacíos se muestran como **0** con la marca `officialTotalPublished: false`.

## Fuentes oficiales

### World Triathlon

- WTCS masculina: https://triathlon.org/world-rankings/world-triathlon-championship-series/men
- WTCS femenina: https://triathlon.org/world-rankings/world-triathlon-championship-series/women
- Ranking olímpico masculino: https://triathlon.org/world-rankings/olympic-qualification/men
- Ranking olímpico femenino: https://triathlon.org/world-rankings/olympic-qualification/women
- Camino de clasificación LA28: https://triathlon.org/news/the-olympic-qualification-pathways-to-the-la28-start-line
- Calendario WTCS: https://triathlon.org/events/wtcs
- Resultados WTCS Karlovy Vary: https://triathlon.org/events/2026-wtcs-karlovy-vary/results
- Resultados de Pontevedra: https://triathlon.org/events/2026-wtcf-pontevedra/results
- Resultados de Tauranga: https://triathlon.org/events/2026-world-triathlon-cup-tauranga/results

### IRONMAN

- Clasificación 2026: https://www.ironman.com/proseries/standings/2026
- Reglas y puntuación: https://www.ironman.com/proseries/about-ironman-pro-series
- Calendario: https://www.ironman.com/proseries/pro-series-schedule
- Resultados Mundial 70.3 masculino de Niza: https://www.ironman.com/proseries/races/im703-world-championship-men/results
- Resultados del Mundial de Kona: https://www.ironman.com/proseries/races/im-world-championship-kona/results
- Resultados de Zell am See-Kaprun: https://www.ironman.com/proseries/races/im703-zell-am-see/results

### T100 / PTO

- Puntos masculinos: https://stats.protriathletes.org/t100/points/men
- Puntos femeninos: https://stats.protriathletes.org/t100/points/women
- Formato profesional y tabla de puntos: https://t100triathlon.com/pro-racing/
- Calendario: https://t100triathlon.com/triathlon-world-tour/
- Resultados de todas las pruebas: https://stats.protriathletes.org/t100/results
- Fechas de la Final de Qatar: https://t100triathlon.com/qatar/participate/event-info/

## Criterios de puntuación

### WTCS

La clasificación final de 2026 combina hasta cuatro resultados previos elegibles y la Final de Pontevedra. Una WTCS concede hasta 1.000 puntos y la Final hasta 1.250. La aplicación conserva las marcas de cómputo de World Triathlon, incluidos los continentales puntuables. Abu Dabi, disputada después de Pontevedra, aporta puntos al ranking olímpico. [World Triathlon](https://triathlon.org/news/lisa-tertsch-leads-the-line-as-wtcs-abu-dhabi-closes-out-the-championship-series-era)

### Olympic Qualification Ranking LA28

La ventana va del **18 de mayo de 2026 al 18 de mayo de 2028**. El ranking final suma los **12 mejores resultados**, con un máximo de **ocho pruebas de distancia inferior a la olímpica**. La Final concede hasta 1.250 puntos, WTCS/Test Event hasta 1.000, World Cups hasta 500 y campeonatos continentales/Games hasta 400, con los factores oficiales aplicables. Samarkand y Yokohama 2026 no aparecen aquí porque fueron anteriores al inicio de la ventana.

### IRONMAN Pro Series

Suman los **cinco mejores resultados**, con un máximo de **tres IRONMAN completos**. Cada segundo de diferencia respecto al ganador resta un punto. Los máximos son 5.000 en un IRONMAN, 2.500 en un IRONMAN 70.3, 6.000 en el IRONMAN World Championship y 3.000 en el 70.3 World Championship.

Los puntos de Kona y Zell am See-Kaprun proceden de las tablas oficiales de carrera. La selección computable se actualiza con el reglamento de IRONMAN. La columna **TOTAL** conserva el valor publicado en la clasificación.

Cuatro totales oficiales difieren de la suma de los resultados disponibles y llevan el indicador `▲`.

- Jack Sosinski tiene 7.873 puntos oficiales y 7.874 en el desglose.
- Sam Osborne tiene 6.638 puntos oficiales y 6.639 en el desglose.
- Kristen Marchant tiene 1.091 puntos oficiales y 1.092 en el desglose.
- Leonardo Allegri figura con 104 puntos oficiales y una descalificación sin puntos en el desglose. Se conserva el puesto 303 en el orden de la fuente.

### T100 Race To Qatar

El título utiliza los **tres mejores resultados** de las cuatro pruebas ordinarias más la **Final de Qatar**. Las pruebas ordinarias reparten 35–1 puntos entre las posiciones 1–20. Qatar reparte 55, 46, 41, 37, 33, 30, 27, 24, 21, 18, 16, 14, 12, 10, 9, 8, 7, 6, 5 y 4; a partir de la posición 21 se conceden 2 puntos.

## Estructura de los datos

El JSON embebido sigue esta forma:

```js
{
  generated,
  series: {
    wtcs:    { meta, races, men, women },
    olympic: { meta, races, men, women },
    ironman: { meta, races, men, women },
    t100:    { meta, races, men, women }
  }
}
```

Cada atleta incluye `position`, `name`, `country`, `country2`, `total`, `profile` y `results`. Cada resultado incluye `raceId`, prueba, posición o estado, puntos y `counted`; IRONMAN añade parciales cuando la fuente los publica. La interfaz se genera exclusivamente desde estas estructuras y expone `window.TRI_RANKINGS` para comprobaciones desde la consola.

## Mantenimiento manual de los importadores

1. Volver a extraer **todas** las páginas y desplegables oficiales, no solo el Top 30/40.
2. Sustituir la extracción correspondiente dentro de `source_data/` —o `wtcs_2026_data.json` para WTCS— sin modificar los totales oficiales.
3. Actualizar en `build_rankings.mjs` el calendario, los estados `completed`/`upcoming`, las fechas y la fecha oficial de actualización.
4. Conservar `counted` tal como lo marque la fuente; solo aplicar una regla cuando el organismo no publique esa marca y documentarlo.
5. Ejecutar `node build_rankings.mjs`.
6. Ejecutar `node qa_rankings.mjs` y abrir el HTML para probar las cuatro competiciones y ambos géneros.

El proceso ordinario se ejecuta con `node sync.mjs`.

## Controles de calidad

La aplicación audita al arrancar los ocho conjuntos de atletas. Comprueba recuentos, nombres, países, totales, orden de posiciones y sumas computables. La auditoría de Node verifica también las discrepancias documentadas de IRONMAN y que las carreras de esta actualización tengan resultados visibles. El resultado del navegador queda en `window.TRI_RANKINGS.lastAudit` y se muestra en el pie de la tabla.

El HTML no usa `fetch`, módulos, CDN ni recursos externos para presentar los datos. Los enlaces oficiales son informativos y solo se abren si el usuario los pulsa.
