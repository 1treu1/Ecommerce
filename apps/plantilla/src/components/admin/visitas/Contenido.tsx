// Las cifras, las gráficas y las listas de las visitas de un rango de fechas.
import { diaCorto, DISPOSITIVOS, pagina, pais, type Resumen } from './datos';
import { Cifra, Columnas, ComoTabla, cuenta, duracion, Lista, numero } from './Graficas';
import { Horas } from './Horas';
import { LoQueNoMedimos } from './LoQueNoMedimos';
import { MapaCalor } from './MapaCalor';
import { MapaVisitas } from './MapaVisitas';
import { UltimasVisitas } from './UltimasVisitas';

export function Contenido({ datos: d, mapa, cargando }: { datos: Resumen; mapa: string; cargando: boolean }) {
  const t = d.totales;
  const e = d.embudo;
  const horas = Array.from({ length: 24 }, (_, h) => d.horas.find((x) => x.hora === h)?.vistas ?? 0);
  const variosDias = d.porDia.length > 1;

  return (
    <main className={cargando ? 'contenido cargando' : 'contenido'} aria-busy={cargando}>
      <section aria-labelledby="t-resumen" className="cifras">
        <h2 id="t-resumen" className="sr-only">
          Resumen
        </h2>
        <Cifra nombre="Páginas vistas" valor={numero(t.vistas)} />
        <Cifra nombre="Visitantes" valor={numero(t.visitantes)} nota="Quien vuelve otro día cuenta de nuevo: no se sigue a nadie entre días." />
        <Cifra nombre="Visitas (pestañas)" valor={numero(t.sesiones)} />
        <Cifra nombre="Tiempo medio en una página" valor={duracion(t.duracion)} nota="Solo el tiempo con la pestaña a la vista." />
        <Cifra nombre="Bajan, en promedio, hasta" valor={`${t.scroll ?? 0} %`} nota="De lo largo de la página." />
        <Cifra nombre="Pedidos abiertos en WhatsApp" valor={numero(e.whatsapp)} nota="Tocaron “Enviar por WhatsApp”. Si lo enviaron, se ve en el chat." />
      </section>

      <section aria-labelledby="t-dias" className="tarjeta ancha">
        <h2 id="t-dias">{variosDias ? 'Páginas vistas por día' : 'Páginas vistas hoy, por hora'}</h2>
        {variosDias ? (
          <>
            <Columnas
              nombre="Páginas vistas por día"
              cadaCuanto={Math.ceil(d.porDia.length / 10)}
              filas={d.porDia.map((f) => ({
                clave: f.dia,
                corto: diaCorto(f.dia),
                valor: f.vistas,
                globo: (
                  <>
                    <strong>{diaCorto(f.dia)}</strong>
                    <span>{cuenta(f.vistas, 'página vista', 'páginas vistas')}</span>
                    <span>{cuenta(f.visitantes, 'visitante', 'visitantes')}</span>
                  </>
                ),
              }))}
            />
            <ComoTabla titulos={['Día', 'Páginas vistas', 'Visitantes']} filas={d.porDia.map((f) => [f.dia, f.vistas, f.visitantes])} />
          </>
        ) : null}
        {!variosDias && <Horas horas={horas} />}
      </section>

      {variosDias && (
        <section aria-labelledby="t-horas" className="tarjeta ancha">
          <h2 id="t-horas">A qué hora llegan</h2>
          <Horas horas={horas} />
        </section>
      )}

      <section aria-labelledby="t-donde" className="tarjeta ancha donde">
        <h2 id="t-donde">De dónde nos visitan</h2>
        <p className="nota">
          Ubicación estimada por Cloudflare a partir de la conexión, a nivel de ciudad. No es exacta: en celular suele marcar la ciudad grande más cercana a la
          antena.
        </p>
        <div className="dos">
          <MapaVisitas mapa={mapa} ciudades={d.ciudades} />
          <div className="columna">
            <h3>Ciudades</h3>
            <Lista
              titulos={['Ciudad', 'Vistas', 'Visitantes']}
              filas={d.ciudades.slice(0, 20).map((c) => ({
                clave: `${c.pais}-${c.region}-${c.ciudad}`,
                nombre: (
                  <>
                    {c.ciudad ?? 'Sin ciudad'}
                    <small>{[c.region, c.pais !== 'CO' ? pais(c.pais) : null].filter(Boolean).join(', ')}</small>
                  </>
                ),
                valor: c.vistas,
                extra: [numero(c.visitantes)],
              }))}
            />
            <h3>Países</h3>
            <Lista titulos={['País', 'Vistas']} filas={d.paises.map((p) => ({ clave: p.pais, nombre: pais(p.pais), valor: p.vistas }))} />
          </div>
        </div>
      </section>

      <section aria-labelledby="t-embudo" className="tarjeta">
        <h2 id="t-embudo">Del interés al pedido</h2>
        <p className="nota">Visitas (pestañas) que llegaron a cada paso.</p>
        <Lista
          titulos={['Paso', 'Visitas']}
          max={e.sesiones || 1}
          porcentaje={e.sesiones}
          filas={[
            { clave: 'entraron', nombre: 'Entraron a la tienda', valor: e.sesiones },
            { clave: 'producto', nombre: 'Vieron un producto', valor: e.producto },
            { clave: 'carrito', nombre: 'Agregaron al carrito', valor: e.carrito },
            { clave: 'pedido', nombre: 'Abrieron el pedido', valor: e.pedido },
            { clave: 'whatsapp', nombre: 'Lo enviaron por WhatsApp', valor: e.whatsapp },
          ]}
        />
      </section>

      <section aria-labelledby="t-fuentes" className="tarjeta">
        <h2 id="t-fuentes">Cómo llegan</h2>
        <p className="nota">El sitio de donde vienen o la etiqueta del anuncio (utm).</p>
        <Lista titulos={['Fuente', 'Visitas']} filas={d.fuentes.map((f) => ({ clave: f.fuente, nombre: f.fuente, valor: f.sesiones }))} />
        {d.campanas.length > 0 && (
          <>
            <h3>Campañas</h3>
            <Lista
              titulos={['Campaña', 'Visitas']}
              filas={d.campanas.map((c) => ({
                clave: `${c.campana}-${c.medio}`,
                nombre: (
                  <>
                    {c.campana}
                    {c.medio && <small>{c.medio}</small>}
                  </>
                ),
                valor: c.sesiones,
              }))}
            />
          </>
        )}
      </section>

      <section aria-labelledby="t-paginas" className="tarjeta ancha">
        <h2 id="t-paginas">Qué miran</h2>
        <Lista
          titulos={['Página', 'Vistas', 'Tiempo medio', 'Bajan hasta']}
          filas={d.paginas.map((p) => ({
            clave: p.ruta,
            nombre: (
              <>
                {pagina(p.ruta)}
                <small>{p.ruta}</small>
              </>
            ),
            valor: p.vistas,
            extra: [duracion(p.duracion), `${p.scroll ?? 0} %`],
          }))}
        />
      </section>

      <section aria-labelledby="t-clics" className="tarjeta">
        <h2 id="t-clics">Qué tocan</h2>
        <p className="nota">Botones y enlaces, por su nombre. Nunca lo que escriben en los campos.</p>
        <Lista titulos={['Botón o enlace', 'Veces']} filas={d.clics.map((c) => ({ clave: c.etiqueta, nombre: c.etiqueta, valor: c.veces }))} />
      </section>

      <section aria-labelledby="t-equipos" className="tarjeta">
        <h2 id="t-equipos">Con qué nos visitan</h2>
        <h3>Pantalla</h3>
        <Lista
          titulos={['Pantalla', 'Visitas']}
          filas={d.dispositivos.map((x) => ({ clave: x.nombre, nombre: DISPOSITIVOS[x.nombre] ?? x.nombre, valor: x.sesiones }))}
        />
        <h3>Navegador</h3>
        <Lista titulos={['Navegador', 'Visitas']} filas={d.navegadores.map((x) => ({ clave: x.nombre, nombre: x.nombre, valor: x.sesiones }))} />
        <h3>Sistema</h3>
        <Lista titulos={['Sistema', 'Visitas']} filas={d.sistemas.map((x) => ({ clave: x.nombre, nombre: x.nombre, valor: x.sesiones }))} />
        <h3>Idioma del navegador</h3>
        <Lista titulos={['Idioma', 'Visitas']} filas={d.idiomas.map((x) => ({ clave: x.nombre, nombre: x.nombre, valor: x.sesiones }))} />
      </section>

      <section aria-labelledby="t-calor" className="tarjeta ancha">
        <h2 id="t-calor">Dónde se mueve el mouse y dónde tocan</h2>
        <MapaCalor paginas={d.paginas.map((p) => p.ruta)} dias={d.dias} inicial={d.dispositivos[0]?.nombre} />
      </section>

      <UltimasVisitas ultimas={d.ultimas} />

      <LoQueNoMedimos />
    </main>
  );
}
