# Prompt mejorado: videos con IA para agrocamucamu.com, y lo aprendido a la plantilla

> Escrito el 2026-12-13. Tiene seis partes: tu prompt original, lo que verifiqué antes de reescribirlo, qué cambié y por qué, el prompt final para copiar y pegar, una versión corta y cómo usarlo.
> Actualizado el mismo día con tres cosas: dónde conseguir horas de GPU gratis para modelos abiertos, los dos clips sin caras que ya se publicaron en la página y los otros modelos de video del catálogo de NVIDIA.
> Actualizado el 2026-12-14: ChatGPT y su nuevo modelo GPT-6.3 Astra no cambian el plan, y ElevenLabs queda como opción barata para la voz (sección 2).
> Se ejecuta en `D:\EPM\proyectos\Ecommerce-camucamu` (rama `camucamu`). Al final propone cambios a [04-prompt-plantilla.md](04-prompt-plantilla.md).

---

## 1. Tu prompt original

> Quiero crear videos con IA para esta tienda del camu camu: D:\EPM\proyectos\Ecommerce-camucamu, y después usar lo que aprendamos para mejorar el prompt plantilla (04-prompt-plantilla.md). Escuché que NVIDIA NIM tiene una capa gratuita muy generosa y que allí podemos hacer todo y mucho más. Guíame y dime cómo hacerlo.

## 2. Lo que verifiqué antes de reescribirlo

### NVIDIA NIM sirve para probar, no para publicar

| Lo que se dice | Lo que encontré (13-dic-2026) |
|---|---|
| «Tiene una capa gratuita muy generosa» | **Cierto en parte.** En build.nvidia.com se usa gratis, con un límite de peticiones por minuto que depende del modelo. En su foro, un empleado de NVIDIA habla del «límite de 40 por minuto» y dice que no hay forma oficial de subirlo en la capa gratuita. |
| «Allí podemos hacer todo» | **No para lo que se publica.** Los términos de la prueba la dan «for limited trial purposes only and without use of the API Service or Generated Content in production» (§1.2). Sin una suscripción paga, solo «for internal testing and evaluation purposes, not in production» (§1.4). Un video en los Reels de una tienda que vende es producción. |
| «Y mucho más» | NVIDIA recoge lo que subes y lo que genera «to improve NVIDIA products and services, including AI models» (§3.3). En los videos de `media/` sale gente, y uno de ellos es un niño: esos clips no se suben ahí. |
| Video con IA | El único que crea video desde texto o desde una imagen es **Cosmos3 Nano**, un modelo abierto de NVIDIA para robótica, vehículos y simulación industrial («Physical AI»). No hace audio. A 720p da como mucho unos 8 s (197 cuadros a 24 fps), y todo sale con marca de agua SynthID. No está hecho para publicidad. También está **Wan2.2-Animate**, que anima un personaje copiando los movimientos de otro video, y hay herramientas que retocan video: sincronizar labios, cambiar la luz y subir la resolución. Wan 2.2 para crear desde texto aparece solo como contenedor para correr en GPU propia, y LTX-2 no aparece. |
| Lo que sí tiene | Modelos de texto, de visión, de voz (Magpie TTS, con español es-US) y de imagen (FLUX). Sirven para **prototipar** la cadena. Ojo: FLUX.1-dev pide además un contrato con Black Forest Labs para el uso comercial. |

**Conclusión:** NVIDIA queda como banco de pruebas. Lo que se publique sale del material real, de herramientas locales, de modelos abiertos que corran en una GPU tuya o alquilada, o de servicios cuyos términos permitan el uso comercial.

Fuentes: [términos de la prueba (PDF)](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf) · [foro: límite de 40 por minuto](https://forums.developer.nvidia.com/t/api-rate-limit-increase-is-not-granted-by-requesting-it-here/368420) · [Cosmos3 Nano](https://build.nvidia.com/nvidia/cosmos3-nano) · [Magpie TTS](https://build.nvidia.com/nvidia/magpie-tts-multilingual) y [sus idiomas](https://docs.nvidia.com/nim/speech/latest/tts/) · [FLUX.1-dev](https://build.nvidia.com/black-forest-labs/flux_1-dev/modelcard).

### ¿Y horas de GPU gratis para modelos abiertos?

NVIDIA no las regala de forma general. Su nube de GPU, Brev, se paga con créditos comprados por adelantado; en su foro solo se ven regalos sueltos a estudiantes. Su programa para startups, Inception, sí da créditos de nube, pero solo a empresas constituidas, con sitio web y con menos de 10 años. Lo gratis de NVIDIA es su API: ahí corren modelos abiertos en sus GPU, pero con los términos de prueba de arriba.

Fuera de NVIDIA sí hay GPU gratis, y eso cambia las cosas. Si un modelo abierto corre en una GPU que tú manejas, los términos de prueba de NVIDIA no aplican. Mandan la licencia del modelo y los términos de la plataforma.

| Dónde | Qué da gratis (13-dic-2026) | Ojo |
|---|---|---|
| Modal | USD 30 al mes en cómputo (plan Starter). Una H100 cuesta unos USD 3,95 la hora: alcanzan para unas 7 horas al mes | Se usa con código (Python). Algunas fuentes dicen que pide tarjeta |
| Kaggle | Unas 30 horas de GPU por semana (una P100 o dos T4, de 16 GB cada una) | No hay cifra oficial: la cuota se ve en tu cuenta. Para video, 16 GB se quedan cortos y todo va lento |
| Google Colab | Una GPU que cambia según la demanda, hasta 12 h por sesión (14-dic-2026) | Gratis, solo se puede trabajar desde el notebook: su FAQ prohíbe «bypassing the notebook UI to interact primarily via a web UI», así que ComfyUI con túnel no va. Correr el modelo con código Python en las celdas sí |
| Hugging Face (ZeroGPU) | 5 minutos de GPU al día con cuenta gratis, y 40 con PRO (de pago), en Spaces públicos | No pide código, pero lo que subes llega al Space de otra persona: nada con caras |
| Lightning AI | Horas gratis, que recortó en noviembre de 2026 | Verifica la cifra antes de contar con ella |
| Google Cloud | USD 300 de prueba | La cuenta de prueba no deja usar GPU. Hay que activar la facturación y pedir cupo |

| Modelo abierto | Licencia | A tener en cuenta |
|---|---|---|
| Wan 2.2 (TI2V-5B) | Apache 2.0: permite el uso comercial | Clips de unos 5 s a 720p. Pide una GPU de 24 GB; con 16 GB hay que comprimirlo y va lento. De la 2.5 en adelante, Wan ya no es abierto |
| LTX-2 (Lightricks) | Uso comercial gratis si la empresa factura menos de USD 10 millones al año | Genera video con audio |

**Para este proyecto:** a ojo, los USD 30 de Modal alcanzan para decenas de clips cortos de apoyo con Wan 2.2 o LTX-2. Kaggle es 100 % gratis, pero más lento. Así, las pruebas de IA de la fase 3 cuestan $0. Lo principal no cambia: una toma generada no reemplaza la cosecha real.

Otras vías, revisadas el 2026-12-14:

- **Apps con créditos diarios gratis** (Google Flow con Veo, Dreamina, PixVerse, Kling): blogs hablan de 50 créditos al día en Flow, unos 5 clips cortos. Lo gratis suele llevar marca de agua y a veces no permite uso comercial; revisa los términos de cada una.
- **Freepik, ahora Magnific:** no tiene plan gratis de IA. Premium cuesta COP 65.000 al mes, o COP 46.000 al mes pagando el año, con 240.000 créditos al año y licencia comercial de IA. Un clip de Kling 2.5 a 720p gasta 140 créditos cada 5 s, unos COP 300 a 450. Veo 3.1 en 4K con audio gasta 2.080 cada 4 s. No pude leer sus términos de IA, y la empresa no responde por lo generado con IA (§6.2 de sus términos).
- **Pago por segundo:** en la API de Gemini, Gemini Omni Flash genera hasta 15 s con audio por unos USD 0,07 el segundo a 720p (unos USD 0,70 por clip de 10 s). No tiene capa gratis. La API de Veo 3.1 se cerró el 22 de octubre de 2026.

Fuentes: [términos de Brev](https://www.nvidia.com/en-us/agreements/cloud-services/service-specific-terms-for-brev) · [Inception](https://www.nvidia.com/en-us/startups/) · [precios de Modal](https://modal.com/pricing) · [Kaggle y otras GPU gratis en 2026](https://gpuperhour.com/blog/free-cloud-gpus-and-credits) · [ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu) · [recorte de Lightning AI](https://www.usagepricing.com/blueprint/activity/lightning-ai-2026-11-16-free-plan-gpu-hours-storage-cut) · [prueba de Google Cloud](https://docs.cloud.google.com/free) · [Wan 2.2 TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B) · [licencia de LTX](https://ltx.io/model/license).

### ¿Y ChatGPT con GPT-6.3 Astra?

Revisado el 2026-12-14. No reemplaza nada de lo anterior:

| Lo que se dice | Lo que encontré |
|---|---|
| «Astra genera videos con audio» | **A medias.** Astra (11 de diciembre de 2026) no genera video ni audio por sí mismo, como lo hacía Sora: según OpenAI, el audio y el video son para entender lo que le subes. Pero en el modo Work de ChatGPT o en Codex puede entregar un .mp4 con voz y música, armado con código. En la prueba de Simon Willison: imágenes de ChatGPT Images, animación escrita en C++, voz sintética con Flite (suena robótica) y música MIDI con FluidSynth. Sale una animación o un video explicativo, no tomas reales. Es la misma idea del pipeline con ffmpeg de este prompt. Está en Plus (USD 20) y en los planes superiores; la prueba se hizo con el plan de USD 200. |
| «ChatGPT hace videos» | **No.** OpenAI cerró Sora (la app el 26 de abril de 2026 y la API el 24 de septiembre) y no anunció un reemplazo. Ningún plan trae generación de video. |
| «ChatGPT hace imágenes» | **Sí,** con otro modelo: ChatGPT Images 2.6, en todos los planes (pocas en el gratis). Las imágenes son tuyas según los términos, pero no se pueden presentar como hechas por una persona. Sirven para portadas, fondos e ilustraciones con etiqueta, no como foto del producto. |

Para revisar los videos de `media/` con Astra habría que subirlos a OpenAI, y en ellos sale el niño: no.

Fuentes: [anuncio de OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/) · [prueba de Simon Willison](https://simonwillison.net/2026/Dec/13/astra-is-a-beast/) · [CNBC](https://www.cnbc.com/2026/12/11/openai-announces-gpt-6point3-astra-its-latest-ai-model.html) · [notas de versión de ChatGPT](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) · [cierre de Sora](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation) · [planes de ChatGPT](https://chatgpt.com/pricing/) · [términos de OpenAI](https://openai.com/policies/row-terms-of-use/).

### ¿Y ElevenLabs para la voz?

Revisado el 2026-12-14 en su página de precios. Es la pieza que le falta a Astra: una voz natural en lugar de la voz robótica de Flite.

| Plan | Precio al mes | Créditos | Para estos videos |
|---|---|---|---|
| Gratis | USD 0 | 10.000 | Sirve para escuchar voces, pero no trae licencia comercial |
| Starter | USD 6 (el primer mes, USD 1 hasta el 29 de diciembre) | 30.000 | Alcanza: con licencia comercial, música con uso comercial, clonación rápida de voz y video con IA |
| Creator | USD 22 | 121.000 | Solo si se generan muchos clips de video ahí mismo |

- **Voz:** 1 crédito por carácter, unos 1.000 caracteres por minuto. Un Reel de 30 s gasta unos 500 créditos; la primera tanda de 4 videos, con repeticiones, unos 6.000 a 9.000.
- **Video:** ofrece modelos de terceros (Veo 3.1, Kling 4.0, Seedance, Wan y otros) con los mismos créditos. El costo de cada clip se ve antes de generarlo; blogs hablan de 2.000 a 8.000 créditos por clip de 5 a 8 s, así que con Starter salen pocos.
- **Acento:** el modelo Eleven v4 habla español. En la biblioteca hay voces mexicanas y castellanas; no confirmé voces colombianas.
- **Clonar la voz de alguien de la asociación:** se puede desde Starter con 1 a 5 minutos de audio, pero solo con su autorización escrita. La voz usada así es un dato biométrico, o sea sensible (Ley 1581).
- **Astra no hace falta:** la voz se genera en ElevenLabs y el montaje se hace con ffmpeg (fase 2). Plus más Starter suman unos USD 26 al mes; Starter solo, USD 6.

Fuentes: [precios de ElevenLabs](https://elevenlabs.io/pricing) · [precios de su API](https://elevenlabs.io/pricing/api) · [imagen y video en ElevenLabs](https://elevenlabs.io/image-video) · [clonación de voz](https://elevenlabs.io/voice-cloning) · [biblioteca de voces](https://elevenlabs.io/voice-library).

### Lo que ya hay para los videos

- **4 videos reales en `Ecommerce-camucamu/media/`**, llegados por WhatsApp el 12-dic-2026. Son verticales, de 478 × 850, duran 10, 10, 18 y 19 segundos y tienen sonido. Muestran la cosecha: una canasta llena de frutos sobre terreno inundado, ramas con frutos verdes, rojos y morados, una mujer cosechando y **un niño**. WhatsApp los comprimió: hacen falta los originales del celular.
- **Ya hay video en la página.** El mismo 13-dic-2026 se publicaron dos clips sin sonido y sin caras, sacados del video 4 (`src/assets/videos/`, componente `Video.astro`), en el inicio, en Nosotros y en las fichas. `media/` ya está en `.gitignore`. Las tomas con caras esperan la autorización firmada de la mujer y la de los padres del niño.
- **Una lección para la plantilla:** Cloudflare entrega los archivos estáticos sin rangos, así que el Worker corta los .mp4 (`worker/rangos.js`). Sin eso, Safari no los reproduce.
- **Fotos de la asociación**, con su estado de permiso en `specs/003-tienda-robusta/imagenes.md`. Todas siguen en ⚠️: falta la autorización firmada.
- **Dibujos propios de la tienda**, marcados ✅ en ese mismo inventario (`src/assets/dibujos/`), más la escena de la orilla (`herramientas/escena.mjs`: orilla, congelador, bodega, mesa y muelle). Se pueden animar, con las letras Rokkitt y Literata (licencia libre).
- **Medición con UTM:** el panel de visitas ya cuenta las sesiones por campaña (`utm_campana`). Cada video puede llevar su enlace y medirse.
- **El recorrido de compra ya se automatiza:** `herramientas/cookies.mjs` abre Edge sin ventana (por CDP) y recorre la ficha, el carrito y el pedido. Con lo mismo se puede grabar un video de «cómo pedir» sin IA.
- **La máquina:** Windows 10, 16 GB de RAM, gráfica Intel UHD y **sin GPU NVIDIA**, así que no corre modelos de video. Tiene ffmpeg 8.0, Python 3.11, Node 24 y OBS.

---

## 3. Qué cambié y por qué

| Problema del prompt original | Cambio que hice |
|---|---|
| Da por hecho que NVIDIA NIM gratis sirve «para todo». | Lo verifiqué (sección 2): sirve para probar, no para publicar. El prompt trae esos datos, pide comprobarlos otra vez y separa lo que se prueba de lo que se publica. |
| Supone que la vía gratis es NVIDIA. | Busqué horas de GPU gratis (sección 2). NVIDIA no las regala, pero Modal, Kaggle y Hugging Face sí. Con un modelo de licencia comercial (Wan 2.2, LTX-2), lo que se genera ahí se puede publicar. |
| «Crear videos con IA» no dice cuáles, para qué red, de cuánto ni de qué producto. | Propone una primera tanda de 4 videos verticales, con su material, su duración y su cierre con cómo pedir. |
| No cuenta con el material real que ya existe: los videos de la cosecha, las fotos y los dibujos. | Principio «lo real primero»: la IA escribe, corta, subtitula y adapta, y las tomas generadas solo apoyan, con etiqueta. Pide también una lista de tomas para que la asociación grabe más. |
| No dice nada de derechos ni de leyes, y aquí pesan: en los clips sale un niño, el vino es alcohol y el camu camu se presta para prometer salud. | Reglas de contenido: autorización de imagen (la del niño, firmada por sus padres), leyendas del alcohol, nada de salud, etiqueta de IA y cuidado al subir archivos. |
| «Guíame y dime cómo hacerlo» deja una conversación, no algo que se pueda repetir. | Pide una cadena que arma los videos con un comando (`npm run videos`), los guiones, una guía de publicación y un informe. |
| «Usar lo que aprendamos para mejorar la plantilla» no dice cómo ni dónde. | Un entregable para eso: qué es genérico y el cambio propuesto a 04, en las secciones donde encaja. Se aplica cuando lo apruebes. |
| No dice cómo saber si los videos venden. | Cada video lleva su `utm_campana`, que el panel ya cuenta. |
| No dice nada de la máquina ni del presupuesto. | Contexto: sin GPU NVIDIA y con ffmpeg instalado. El presupuesto queda como decisión, con $0 por defecto. |
| No tiene límites ni criterios para saber si quedó bien. | Límites de las rondas anteriores (pedidos reales, sin commit, nada publicado sin preguntar, secretos) y criterios que se pueden comprobar. |

---

## 4. El prompt final (para copiar y pegar)

````markdown
# Videos para agrocamucamu.com, y lo aprendido a la plantilla

## Contexto
- Trabajas en `D:\EPM\proyectos\Ecommerce-camucamu`, rama `camucamu`, que no tiene commit. La tienda está en
  `apps/camucamu` y se publica en agrocamucamu.com, que ya recibe pedidos reales por WhatsApp.
- Vende tres productos de una asociación de productores de camu camu de Puerto Leguízamo (Putumayo): pulpa
  congelada (con pedido mínimo según la distancia), vino artesanal (alcohol) y mermelada. Los datos están en
  `src/content/productos/*.md` y `src/lib/negocio.ts`.
- Material que ya hay:
  - `media/` (ya en `.gitignore`): 4 videos de WhatsApp de la cosecha (verticales, 478 × 850, de 10 a 19 s, con
    sonido). Salen una mujer y un niño. Están comprimidos: los originales los tiene la asociación.
  - Ya publicados: dos clips sin caras del video 4 (`src/assets/videos/`, `Video.astro`), en el inicio, Nosotros y
    las fichas. El Worker corta los .mp4 en rangos (`worker/rangos.js`) para que Safari los reproduzca.
  - Fotos de la asociación, con su origen y su permiso en `specs/003-tienda-robusta/imagenes.md`. Todas están en ⚠️
    porque falta la autorización firmada.
  - Dibujos propios (`src/assets/dibujos/`, `herramientas/escena.mjs`), con la paleta y las letras de la marca.
  - Textos con fuente: las fichas, «Nosotros» y `specs/003-tienda-robusta/fuentes-nosotros.md`.
  - Medición propia con UTM: el panel ya cuenta las sesiones por campaña.
  - `herramientas/cookies.mjs`, que recorre la compra con Edge sin ventana (por CDP).
- La máquina: Windows 10, 16 GB de RAM, sin GPU NVIDIA. Tiene ffmpeg 8.0, Python 3.11, Node 24 y OBS. Aquí no
  corren modelos de video.
- NVIDIA NIM (build.nvidia.com), revisado el 2026-12-13. Vuelve a verificarlo antes de usarlo:
  - es gratis con un límite de peticiones por minuto, pero sus términos de prueba no permiten usar lo generado en
    producción (§1.2 y §1.4) y le dejan usar lo que subes para mejorar sus modelos (§3.3);
  - para crear video desde texto o imagen solo tiene Cosmos3 Nano, pensado para robótica: sin audio, de unos 8 s a
    720p y con marca de agua. Wan2.2-Animate solo anima personajes con un video de referencia;
  - sus modelos de texto, visión, voz e imagen sirven para prototipar;
  - no regala horas de GPU: Brev se paga por adelantado, e Inception es solo para empresas constituidas.
- GPU gratis para correr modelos abiertos, revisado el 2026-12-13. Vuelve a verificarlo:
  - Modal da USD 30 al mes en cómputo; Kaggle, unas 30 h de GPU por semana (16 GB); Hugging Face ZeroGPU, 5 min al
    día. La prueba de Google Cloud no deja usar GPU;
  - con licencia comercial: Wan 2.2 (Apache 2.0) y LTX-2 (gratis si se factura menos de USD 10 millones al año);
  - lo que genera un modelo abierto en una GPU que tú manejas no cae en los términos de prueba de NVIDIA: mandan la
    licencia del modelo y los términos de la plataforma.
- ChatGPT, revisado el 2026-12-14. Vuelve a verificarlo: no genera video (OpenAI cerró Sora en 2026). GPT-6.3 Astra
  entiende videos y puede entregar un .mp4 con voz y música, pero armado con código (animación y voz sintética),
  no con tomas reales. Las imágenes salen de ChatGPT Images 2.6; úsalas solo
  como apoyo y con etiqueta, nunca como foto del producto.
- ElevenLabs, revisado el 2026-12-14. Vuelve a verificarlo: Starter (USD 6 al mes) trae licencia comercial y
  alcanza para la voz de la primera tanda; el plan gratis no permite uso comercial. Clonar una voz real solo con
  autorización escrita de esa persona (dato sensible, Ley 1581).

## Objetivo
1. Una primera tanda de videos verticales cortos que ayuden a vender, hechos sobre todo con material real.
2. Una cadena que se pueda repetir: con clips o textos nuevos, un comando vuelve a armar los videos sin gastar IA.
3. Saber, con pruebas, qué aporta de verdad la IA generativa en estos videos.
4. Llevar a la plantilla lo que sea genérico, para que cada tienda nueva salga con sus videos.

## Principios
- **Lo real primero.** La cosecha real vende y no engaña. La IA escribe los guiones, corta, ordena, subtitula,
  adapta formatos y propone. Las tomas generadas solo apoyan.
- **La IA no cambia el producto.** Nada generado ni retocado se hace pasar por la pulpa, el vino, la mermelada,
  la cosecha o la gente de la asociación.
- **Se entiende sin sonido:** texto en pantalla y subtítulos, dentro de la zona segura de cada red.
- **Cada video termina con cómo pedir:** el WhatsApp o la página, con un enlace que lleva su `utm_campana`.
- **Gratis no es lo mismo que permitido.** Para lo que se publica, una herramienta se usa solo si sus términos
  permiten el uso comercial.

## Primera tanda (propuesta; se ajusta en los guiones)
| # | Video | Material | Duración |
|---|---|---|---|
| 1 | De la orilla a tu mesa: la cosecha, la pulpa y cómo pedir | Clips de `media/` y fotos de la pulpa | 15–30 s |
| 2 | La pulpa: presentación, frío y pedido mínimo, sin letra menuda | Fotos y dibujos animados | 15–20 s |
| 3 | Cómo pedir en la página, paso a paso | Recorrido grabado por CDP, sin pedido real | 20–40 s |
| 4 | El vino o la mermelada | Fotos del catálogo y dibujos; el vino, con sus leyendas y sin menores | 10–20 s |

## Herramientas: verificar antes de elegir
Haz una tabla con fuente y fecha. Para cada herramienta: qué hace, cuánto da gratis, si deja marca de agua, si
permite el uso comercial, si funciona en Colombia y qué hace con lo que le subes.
- **Armado:** ffmpeg (ya instalado), frameworks de video como código (Remotion, Motion Canvas u otros; revisa sus
  licencias) y editores gratuitos (DaVinci Resolve, CapCut; revisa sus términos para empresas).
- **Video generado:** servicios con capa gratuita (Google Veo, Kling, Runway, Hailuo, Luma, Sora u otros
  vigentes) y modelos abiertos con licencia comercial (Wan 2.2, LTX-2) en GPU gratuita (Modal, Kaggle, Hugging Face).
- **Voz:** la de alguien de la asociación, grabada, o una voz sintética con licencia comercial.
- **Subtítulos:** transcripción local en la CPU (Whisper o similar) de los clips que tengan voz.
- **Música:** solo con licencia comercial. En las cuentas de empresa las redes limitan la música: verifica qué
  deja cada una.
- **NVIDIA NIM:** qué modelos sirven para prototipar y cuáles no, dentro de sus términos.

## Reglas de contenido
- **Nada inventado:** ni testimonios, ni certificaciones, ni INVIMA, ni beneficios de salud. Cifras y
  afirmaciones salen de las fichas o de `fuentes-nosotros.md`. Nada de escasez inventada (Ley 1480).
- **Vino:** las leyendas y restricciones de alcohol que ya usa la tienda (`specs/003-tienda-robusta/matriz-legal.md`),
  más lo que pida cada red para el alcohol. Ningún menor en ese video.
- **Personas:** quien se reconozca necesita autorización escrita de uso de imagen, y de voz si habla. Amplía la
  autorización pendiente de `imagenes.md` para que cubra videos y voz.
- **Niños:** el niño de los clips no sale sin la autorización escrita de sus padres o representantes. Revisa
  también si conviene que salga en publicidad (Ley 1098 de 2006; datos de menores en la Ley 1581 de 2012).
- **Borradores sí, publicar no:** se pueden armar borradores ya. Para publicar, cada toma necesita su permiso en el
  inventario.
- **IA a la vista:** las tomas generadas que parezcan reales llevan la etiqueta de contenido con IA que pida cada
  red. Verifica las reglas vigentes de Meta, TikTok y YouTube.
- **Privacidad:** ningún clip con personas va a un servicio que use lo que recibe para entrenar. Antes de subir
  cualquier archivo a un servicio externo, pregúntame.
- **Precios:** no van fijos en el video, porque cambian desde el panel. Si van, se arman con los del día y con la fecha.

## Entregables
En `specs/005-videos/`:
1. **`investigacion.md`:** la tabla de herramientas, con lo que sirve de NVIDIA y lo que no.
2. **`inventario-videos.md`:** cada clip, con su origen, las personas que salen, su permiso y para qué se puede usar
   ya. Se enlaza desde `imagenes.md`. Ojo con la foto de Leguízamo (CC BY-SA): pide crédito, y si se adapta, la
   licencia puede pasar al video.
3. **`lista-de-tomas.md`:** lo que la asociación puede grabar con el celular. Por toma: qué mostrar, en vertical,
   la resolución, la duración, la luz y el sonido. Por ejemplo: despulpado, empaque, congelador, canoa, río,
   manos con la fruta, la mermelada servida.
4. **`guiones.md`:** escena por escena, con la toma, el texto en pantalla, la voz, la duración y la fuente de cada
   afirmación.
5. **La cadena**, en `apps/camucamu/herramientas/videos/`: `npm run videos` arma los MP4 desde los clips, las fotos,
   los dibujos y las fichas.
   - Salida: 1080 × 1920, 30 fps, H.264 y AAC, más otros formatos si alguna red los pide.
   - Lleva subtítulos, logo, cierre con cómo pedir, leyendas legales y, si corresponde, la etiqueta de IA.
   - El video de «cómo pedir» se graba con el método de `cookies.mjs`, de preferencia en local
     (`localhost:8799`), y nunca abre el WhatsApp real.
6. **Pruebas de IA generativa:** 1 o 2 tomas de apoyo, de preferencia con un modelo abierto en GPU gratuita,
   comparadas con su versión real o dibujada, con el costo, el tiempo y si aportan algo. Lo generado se guarda
   como archivo, para que `npm run videos` no vuelva a llamar a la IA.
7. **`guia-publicacion.md`:** cómo subir cada video a Reels (Instagram y Facebook), a los Estados de WhatsApp y a
   TikTok. Incluye los formatos vigentes, la etiqueta de IA, la música permitida, los enlaces con UTM y cómo leer
   los resultados en el panel. Como `specs/004-seo/guia.md`: lo que hace la asociación con sus cuentas.
8. **`informe.md`:** qué funcionó y qué no, el costo, los tokens y lo pendiente.
9. **`aprendizajes-plantilla.md`:** qué es genérico y qué es solo de camucamu, con el cambio propuesto a
   `D:\EPM\proyectos\Ecommerce\04-prompt-plantilla.md`.
   - Por ejemplo: una fila «Contenido» en la tabla de módulos, un punto nuevo en «Lo que camucamu ya resolvió»
     (con `Video.astro` y los rangos del Worker), los datos que debe traer la ficha de tienda (redes, voz, música,
     autorizaciones) y una verificación automática de los videos.
   - Se aplica en 04 solo cuando yo lo apruebe.

## Criterios de aceptación
- Cada video se entiende sin sonido, con los textos dentro de la zona segura y legibles en un celular.
- Cada afirmación tiene fuente, y ninguna promete salud.
- Cada toma está en el inventario con su permiso. Lo generado lleva etiqueta y nunca se hace pasar por el producto
  ni por la asociación.
- El video del vino lleva sus leyendas y ningún menor.
- `npm run videos` vuelve a armar la tanda completa sin llamar a ninguna IA.
- La primera tanda cuesta $0, o lo que yo decida. Se anotan el tiempo de máquina y los tokens.
- Cada video tiene su enlace con `utm_campana`, y se comprueba que el panel lo cuenta.

## Límites
- **Pedidos reales:** agrocamucamu.com sigue funcionando. No se escribe al WhatsApp real ni se cambian precios. Los
  pedidos de prueba van con `prueba: true` y se borran.
- **Publicar:** nada sin preguntar, ni en la página ni en redes.
- **Git:** la rama `camucamu` sigue sin commit, y no se hace ninguno sin pedirlo. Los videos fuente no van al
  repositorio: `media/` ya está en `.gitignore`, y la salida de la cadena también va ahí. No correr Prettier.
- **`D:\EPM\proyectos\camucamu`:** solo lectura. No se leen sus claves ni se cierra su servidor.
- **`D:\EPM\proyectos\Ecommerce`:** solo se toca `04-prompt-plantilla.md`, y cuando yo lo apruebe.
- **Secretos:** las claves de API van en variables de entorno o en un archivo ignorado por git. Nunca se imprimen.
- **Cuentas:** no crees cuentas a nombre de la asociación ni publiques en sus redes.
- **Agentes:** trabaja tú, o con 2–3 subagentes como máximo.

## Decisiones antes de empezar
Con la recomendación de cada una:
1. **Presupuesto.** *Recomendado: $0 en la primera tanda*: material real y, para las pruebas de IA, los créditos de
   Modal o la cuota de Kaggle. Pagar solo si una prueba muestra que la IA generativa aporta.
2. **Dónde se publica primero.** *Recomendado: Reels de Instagram y Facebook, y Estados de WhatsApp*, donde ya
   está la asociación (@asoagrocamucamu). TikTok, después.
3. **La voz.** *Recomendado: la de alguien de la asociación*, grabada con el celular. Si no la hay, texto en
   pantalla y música. Voz sintética solo con licencia comercial.
4. **El niño.** *Recomendado: fuera de la primera tanda.* Después, solo con la autorización de sus padres y
   nunca junto al vino.
5. **Videos en la página.** Ya hay dos clips sin caras. *Recomendado: sumar los nuevos con el mismo `Video.astro`,
   en una ronda aparte*, con su `VideoObject` en `src/lib/buscadores.ts` y sin bajar el Lighthouse de hoy.
6. **Tomas generadas con IA.** *Recomendado: solo de apoyo y etiquetadas*, empezando por 1 o 2 pruebas.
7. **Con qué se arma.** *Recomendado: ffmpeg primero*, porque ya está instalado. Un framework de video como código
   solo si los guiones piden animaciones que ffmpeg no resuelve y su licencia sirve para la plantilla.

## Fases
0. Investigación, inventario, lista de tomas y guiones.
1. El video 1, solo con material real y ffmpeg.
2. El resto de la tanda, con el de «cómo pedir».
3. Las 1 o 2 pruebas de IA generativa.
4. Guía de publicación, informe y aprendizajes para 04.

## Primer paso
Solo la fase 0. Muéstramela antes de armar o subir nada.
````

---

## 5. Versión corta (para una conversación rápida)

```markdown
Quiero videos verticales cortos para vender la pulpa, el vino y la mermelada de agrocamucamu.com
(D:\EPM\proyectos\Ecommerce-camucamu, rama camucamu). Hazlos sobre todo con el material real que hay:
los clips de media/, las fotos y los dibujos de la tienda. Usa la IA para guiones, cortes, subtítulos y
formatos; las tomas generadas, solo de apoyo y con etiqueta. NVIDIA NIM gratis es solo para pruebas:
sus términos no permiten usar lo generado en producción. Para generar, usa modelos abiertos con licencia
comercial (Wan 2.2, LTX-2) en GPU gratuita (Modal o Kaggle). Verifica las herramientas con fuente y fecha.
Nada de salud, el vino con sus leyendas, autorización de quien salga y el niño solo con permiso de sus
padres. Deja una cadena que se repita con un comando (npm run videos) y, al final, propón qué llevar a
04-prompt-plantilla.md. No publiques ni hagas commits sin preguntar. Todo en .md y en español.
```

---

## 6. Cómo usarlo

| Paso | Qué hacer |
|---|---|
| 1. Pídele a la asociación | Los videos originales del celular (no los reenviados por WhatsApp) y la autorización firmada que ya está pendiente, ampliada a videos y voz. Para las tomas con caras, también la de la mujer y la de los padres del niño. |
| 2. Decide | Responde las 7 decisiones del prompt, o acepta las recomendaciones. |
| 3. Empieza | Abre Claude Code en `D:\EPM\proyectos\Ecommerce-camucamu`, pega la sección 4 y pide solo la fase 0. Revisa los cuatro archivos antes de seguir. También sirve Codex con GPT-6.3 Astra, pero el `AGENTS.md` de `apps/camucamu` solo trae lo de Astro: las reglas del proyecto (nada de `media/`, sin commits, sin publicar, sin Prettier) van en el prompt. No pongas a trabajar a dos agentes a la vez en la rama, que no tiene commit. |
| 4. Si quieres probar IA | Para NVIDIA, crea la cuenta en build.nvidia.com y úsala solo para experimentos. Para modelos abiertos, abre cuenta en Modal (USD 30 al mes en créditos) o en Kaggle (tu cuota semanal sale en la configuración). En ninguno subas clips con caras. Guarda las claves en variables de entorno o en un `.env` ignorado por git, y no las pegues en el chat. |
| 5. Graba más | Cuando salga `lista-de-tomas.md`, pásasela a la asociación: con buenas tomas reales, la IA tiene menos que inventar. |
| 6. Cierra el ciclo | Revisa `aprendizajes-plantilla.md` y aprueba el cambio a [04-prompt-plantilla.md](04-prompt-plantilla.md). |
