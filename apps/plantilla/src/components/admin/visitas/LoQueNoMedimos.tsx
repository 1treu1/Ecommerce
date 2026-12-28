// Por qué el panel no dice la edad, el género ni quién es cada visitante.
export const LoQueNoMedimos = () => (
  <section aria-labelledby="t-no" className="tarjeta ancha nota-final">
    <h2 id="t-no">Lo que no medimos, y por qué</h2>
    <p>
      <strong>Edad y género.</strong> Una página no los sabe: solo los estiman Google o Meta con sus propias cookies de publicidad, cruzando lo que saben de
      cada persona. Eso exige pedir permiso con un aviso de cookies y, con pocas visitas, ni siquiera muestran el dato. Si algún día se pautan anuncios, la edad
      y el género del público salen en el administrador de anuncios de Meta o de Google.
    </p>
    <p>
      <strong>Quién es cada visitante.</strong> No se guarda la dirección IP ni se usan cookies. Para contar visitantes de un día se usa una huella que cambia
      cada día y no se puede volver atrás. Las visitas se borran a los 400 días.
    </p>
    <p>
      <strong>Las visitas de quien no quiere ser medido.</strong> Si el navegador pide no rastrear (GPC o Do Not Track) o la persona apaga la medición en la
      política de datos, no se cuenta. Tampoco se cuentan los robots ni este panel.
    </p>
  </section>
);
