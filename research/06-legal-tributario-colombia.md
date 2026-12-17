# 06 · Legal y tributario para vender en línea en Colombia

> ⚠️ **Esto no es asesoría legal ni contable.** Es un mapa para hacerle las preguntas correctas a tu contador.
> Última verificación: 2026-12-09 · Confianza general: **media** · SDD fase 1
> Lo que no se pudo confirmar lleva ⚠️.

## TL;DR

- **Para empezar:** persona natural con RUT (actividad 4791) y registro mercantil en la Cámara de Comercio. Una SAS se justifica cuando vendas más o quieras separar tu patrimonio.
- **Decisión con fecha:** si vas a entrar al **Régimen Simple en 2027 y ya tienes RUT, el plazo es el 26 de febrero de 2027** [1]. Si es tu primer RUT, lo eliges al inscribirte.
- **Factura electrónica:** si eres responsable de IVA o estás en el Régimen Simple, **debes** emitirla. Si no, las fuentes no coinciden ⚠️ [2]. La DIAN tiene un **facturador gratuito**.
- **Tus obligaciones con el cliente:** decirle todo antes de comprar, **5 días hábiles de retracto**, revertir pagos con problemas y responder por la garantía [3].
- **Si guardas datos de clientes:** política de datos y autorización. El registro en la SIC (RNBD) solo lo hacen empresas con activos de más de 100.000 UVT ⚠️ [4].
- **Promociones por WhatsApp:** solo de lunes a viernes de 7 a. m. a 7 p. m. y sábados de 8 a. m. a 3 p. m., con autorización [5].
- **No empieces con cosméticos ni suplementos:** necesitan permiso del INVIMA [6].

## 1. Formalizarte

| | Persona natural | SAS |
|---|---|---|
| Qué haces | RUT + matrícula mercantil como comerciante | Documento de constitución + matrícula + RUT |
| Responsabilidad | Respondes con tu patrimonio | Responde la empresa |
| Costo | Menor | Mayor (contador obligado, más trámites) ⚠️ |
| ¿Cuándo? | Empezar y validar | Cuando vendas de forma constante, tengas socios o empleados |

**Régimen Simple** (un solo impuesto en vez de renta e ICA): está abierto si tus ingresos del año anterior son menores a 100.000 UVT. La tarifa para comercio varía según la fuente (de 1,6 % a 5,4 %) [1]: **confírmala con el artículo 908 del Estatuto Tributario**.

**Números útiles:** UVT 2026 = **$52.374**. La DIAN propuso $55.673 para 2027, pero todavía no es definitivo [7]. 3.500 UVT de 2026 son **$183.309.000** (es el tope que usan las fuentes para no ser responsable de IVA, con otras condiciones del artículo 437) ⚠️.

## 2. Factura electrónica

| Tu situación | ¿Obligado? | Qué usar |
|---|---|---|
| Responsable de IVA o Régimen Simple | **Sí** | Facturador gratuito de la DIAN o un proveedor con API |
| No responsable de IVA | Las fuentes discrepan ⚠️ | Igual conviene hacerlo: los clientes con empresa lo piden |
| Devolución | Nota crédito | Mismo sistema |
| Le compras a alguien que no factura | Documento soporte | Mismo sistema |

**Con el hub:** en la etapa 0 se puede hacer a mano con el facturador gratuito. En la etapa 1, el hub emite la factura por API con un proveedor (por ejemplo, Alegra).

## 3. En dropshipping, ¿quién factura?

Tú le vendes al cliente, así que **tú facturas al cliente** (si estás obligado) y **el proveedor te factura a ti**. Con plataformas como Dropi cambia según quién recauda. **Pregúntaselo al contador y a la plataforma antes de la primera venta**: es la duda tributaria más importante de este modelo.

## 4. Derechos del cliente (Estatuto del Consumidor)

| Obligación | Detalle | Fuente |
|---|---|---|
| Informar antes de comprar | Quién eres, precio total con IVA y envío, tiempo de entrega, derecho de retracto y de reversión | Decreto 1499 de 2014 [8] |
| **Retracto** | 5 días hábiles desde que recibe. Devuelves todo el dinero en máximo **15 días calendario**. El envío de vuelta lo paga el cliente. Hay excepciones en la ley | Art. 47, Ley 1480 [3] y Ley 2439 de 2024 [13] ⚠️ |
| **Entrega** | Máximo 30 días calendario, si no acordaste otro plazo. Si algo se agota, avisas de inmediato | Art. 50, Ley 1480 [14] |
| **Quejas** | Un medio para radicarlas que deje fecha, hora y cómo hacerles seguimiento | Art. 50, Ley 1480 [14] |
| **Datos siempre a la vista** | Nombre, NIT, dirección, teléfono y correo de quien vende, y un enlace a la Superintendencia de Industria y Comercio | Art. 50, Ley 1480 [14] |
| **Confirmar el pedido** | Mostrar un resumen antes de comprar, y acusar recibo a más tardar al día siguiente | Art. 50, Ley 1480 [14] |
| **Reversión del pago** | Si pagó con medio electrónico y hubo fraude, no llegó, llegó otra cosa o llegó dañado. 5 días hábiles para avisar | Art. 51 y Decreto 587 de 2016 [3][9] |
| **Garantía** | Mínimo un año en productos nuevos si no anuncias otra ⚠️ | Ley 1480 |
| Publicidad | Nada de descuentos falsos ni resultados que no puedas probar | Ley 1480 |

> ⚠️ **El plazo de 15 días:** lo reportan un bufete [13] y los resúmenes de una sentencia de la Corte Constitucional [15]. Otras páginas todavía muestran 30, y no pude leer el texto oficial. La tienda usa 15, que es lo más seguro.

Lo del artículo 50 ya está en la [tienda](../apps/tienda/README.md): datos de quien vende, enlace a la Superintendencia, resumen antes de pedir y reclamos con radicado.

## 5. Datos personales y mensajes

- **Datos personales (Ley 1581):** publica una política de tratamiento de datos y pide autorización al cliente. Guarda la prueba (fecha, texto y canal). Aplica aunque seas persona natural.
- **RNBD:** registro de bases de datos ante la SIC. Solo entidades con activos mayores a 100.000 UVT; las personas naturales están exentas ⚠️ [4].
- **Promociones (Ley 2300):** lunes a viernes de 7 a. m. a 7 p. m. y sábados de 8 a. m. a 3 p. m., nunca domingos ni festivos, con autorización, opción de darse de baja y consultando el Registro de Números Excluidos [5]. Los mensajes sobre un pedido (guía, entrega) no son promociones.

## 6. Productos con permiso especial

| Producto | Permiso | Recomendación |
|---|---|---|
| Cosméticos, maquillaje, cremas, aseo personal | Notificación Sanitaria Obligatoria (NSO) del INVIMA [6] | No al inicio, o solo si el proveedor muestra su NSO |
| Suplementos, vitaminas, "para bajar de peso" | Registro sanitario [6] | **No** |
| Dispositivos médicos, alimentos | Registro o permiso INVIMA | **No** |
| Juguetes, productos eléctricos | Reglamentos técnicos (etiquetado, RETIE) | Pedir el certificado al importador |
| Réplicas de marcas | **Ilegal** | **Nunca** |
| Celulares y baterías | Restricciones de transporte | Revisar con la transportadora |

## 7. Importar

Para 2026, la exclusión del IVA en compras por courier bajó de US$200 a **US$50** [10]. El arancel sigue existiendo (10 % por regla general ⚠️). La reforma tributaria aprobada en primer debate el 4 de diciembre de 2026 quitaría esa exclusión; las plenarias la discutirían la semana del 14 de diciembre [11]. **Conclusión:** no importes producto por producto. Si un día importas, que sea por carga y con agente de aduanas.

## 8. Publicidad en Meta

La publicidad paga **19 % de IVA**. Si eres responsable de IVA, lo autoliquidas y lo descuentas. Para que el gasto te sirva en la declaración, genera el documento soporte. Sobre la retención, las fuentes no coinciden: **contador** [12].

## 9. Checklist antes de la primera venta

| # | Qué | Costo aproximado |
|---|---|---|
| 1 | RUT con actividad 4791 | Gratis |
| 2 | Decidir Régimen Simple (antes del **26 de febrero de 2027** si ya tienes RUT) | Gratis |
| 3 | Matrícula mercantil en la Cámara de Comercio | Depende de tus activos ⚠️ |
| 4 | Habilitar factura electrónica (facturador gratuito DIAN) | Gratis |
| 5 | Dominio propio y tienda con: términos, política de envíos, retracto y datos | ~$50.000 COP al año el dominio ⚠️ |
| 6 | Una hora con un contador (las preguntas de la sección siguiente) | $100.000–$300.000 ⚠️ |

## Qué automatizar y qué no (en lo legal)

| Proceso | Nivel MVP |
|---|---|
| Guardar la autorización de datos de cada cliente | **Automático** |
| Filtro de horario y exclusión para mensajes promocionales | **Automático** |
| Aviso de plazos de retracto y reversión | **Automático** |
| Emitir factura al confirmar pago o entrega | **Automático** (etapa 1) |
| Nota crédito por devolución | **Semiautomático** |
| Declaraciones de impuestos | **Manual** (contador) |
| Respuesta a SIC o DIAN | **Manual** (abogado) |

## Implicaciones para el sistema

- **R-LEG-01** El sistema DEBE guardar la autorización de datos con fecha, texto aceptado y canal, y permitir borrarla.
- **R-LEG-02** El sistema DEBE bloquear mensajes promocionales fuera de horario, en festivos o sin autorización.
- **R-LEG-03** El sistema DEBE mostrar al cliente, antes de pagar, precio total, envío, tiempo de entrega y derechos.
- **R-LEG-04** El sistema DEBE emitir factura electrónica y nota crédito por un proveedor autorizado.
- **R-LEG-05** El sistema DEBE marcar productos que necesitan permiso y no dejarlos publicar sin el documento.
- **R-LEG-06** El sistema DEBE contar los plazos de retracto y reversión y avisar.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| LE-1 | ¿Ya tienes RUT? | Define el plazo del Régimen Simple | Decidir antes del 26 de febrero de 2027 |
| LE-2 | ¿Tienes contador? | Las dudas de IVA, factura y dropshipping | Buscar uno |
| LE-3 | ¿Tienes otro empleo? | Tus otros ingresos cuentan para los topes | Dile al contador |
| LE-4 | ¿Quieres vender cosméticos o suplementos? | Requieren INVIMA | No al inicio |

## Preguntas para llevarle al contador

1. ¿Me conviene Régimen Simple o responsable de IVA en mi primer año? ¿Por qué?
2. Con dropshipping contraentrega, ¿quién factura al cliente: yo, la plataforma o el proveedor?
3. ¿Qué retenciones me van a hacer Mercado Libre, Mercado Pago y la pasarela, y cómo las descuento?
4. ¿Cómo soporto el gasto de publicidad en Meta?
5. ¿Debo llevar contabilidad desde el primer día? ¿Con qué programa?
6. ¿Qué hago si cruzo los 3.500 UVT a mitad de año?

## Fuentes

1. Flipp Contable, *Régimen Simple 2026*: https://flippcontable.com/blog/regimen-simple-2026/ · Kippilex: https://www.kippilex.co/guias/como-inscribirse-en-el-regimen-simple-de-tributacion
2. Alegra, *Obligados a facturar 2026*: https://blog.alegra.com/colombia/quienes-estan-obligados-a-facturar-electronicamente/ · Siempre al Día: https://siemprealdia.co/colombia/impuestos/personas-naturales-obligadas-a-facturar/
3. Ley 1480 de 2011: https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=44306
4. Asuntos Legales, *Claves del RNBD*: https://www.asuntoslegales.com.co/consultorio/claves-del-registro-nacional-de-bases-de-datos-de-la-sic-2364381
5. El País, *Ley "Dejen de fregar"*: https://www.elpais.com.co/colombia/ley-dejen-de-fregar-asi-puede-dejar-de-recibir-llamadas-o-mensajes-comerciales-0953.html · Inalambria, *Ley 2300*: https://blog.inalambria.com/p/ley-2300-en-colombia-dejen-de-fregar
6. INVIMA, *Notificación sanitaria de cosméticos*: https://www.invima.gov.co/blog/sala-de-prensa-13/por-primera-vez-el-sector-cosmetico-tendra-notificacion-sanitaria-obligatoria-nso-con-resultados-automaticos-hasta-en-un-solo-dia-535 · *Alertas de suplementos*: https://www.invima.gov.co/alertas-sanitarias/productos-fraudulentos-promocionados-como-suplementos-dietarios-en-comercio-electronico
7. La República, *UVT 2027*: https://www.larepublica.co/economia/la-dian-plantea-subir-la-uvt-a-55-673-en-2027-un-aumento-de-6-3-frente-a-este-ano-4535269
8. Decreto 1499 de 2014: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=58936
9. SIC, concepto sobre el artículo 51: https://www.sic.gov.co/sites/default/files/concepto-boletin-juridico/20257928.pdf
10. DIAN, *Concepto 407 de 2026*: https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_0407_2026.htm
11. 90 Minutos, *Reforma tributaria en primer debate*: https://90minutos.co/colombia/reforma-tributaria-aprobada-4-12-2026/
12. Alegra, *Impuestos por pautar en Google y Meta*: https://blog.alegra.com/colombia/impuestos-por-pautar-en-google-ads-y-meta-ads-colombia/
13. Holland & Knight, *Ley 2439 de 2024: modificaciones al Estatuto del Consumidor*: https://www.hklaw.com/es/insights/publications/2025/01/ley-2439-de-2024-modificaciones-al-estatuto-del-consumidor-en-colombia
14. Ley 1480, artículo 50: https://leyes.co/el_estatuto_del_consumidor/50.htm · Asuntos Legales, *ABC de obligaciones de comercios que venden en línea*: https://www.asuntoslegales.com.co/consumidor/abc-de-obligaciones-de-comercios-que-venden-online-4489804
15. Corte Constitucional, *Sentencia C-192 de 2026*: https://www.corteconstitucional.gov.co/relatoria/2026/c-192-26.htm
