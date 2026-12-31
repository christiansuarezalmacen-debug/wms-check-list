export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Solo POST' });
  }
  const { to, nombre, token, tipo } = req.body || {};
  if (!to || !token) {
    return res.status(400).json({ error: 'Falta to o token' });
  }
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ error: 'Token invalido' });
  }
  const KEY = process.env.RESEND_API_KEY;
  if (!KEY) {
    return res.status(500).json({ error: 'Falta RESEND_API_KEY en Vercel' });
  }
  const esReset = tipo === 'reset';
  const liga = 'https://wms.algorikacontrol.com/?' + (esReset ? 'reset=' : 'verificar=') + token;
  const html = esReset
    ? '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0A1E3C">'
      + '<h2>Restablece tu contraseña</h2>'
      + '<p>Hola ' + (nombre || '') + ', pediste restablecer tu contraseña de <b>WMS Check List</b>.</p>'
      + '<p>Presiona el boton para crear una contraseña nueva.</p>'
      + '<p style="text-align:center;margin:28px 0"><a href="' + liga + '" style="background:#22C55E;color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold">RESTABLECER CONTRASEÑA</a></p>'
      + '<p style="font-size:13px;opacity:.8">Esta liga vence en 30 minutos. Si no fuiste tu, ignora este correo.</p>'
      + '</div>'
    : '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0A1E3C">'
      + '<h2>Confirma tu cuenta</h2>'
      + '<p>Hola ' + (nombre || '') + ', gracias por registrarte en <b>WMS Check List</b>.</p>'
      + '<p>Presiona el boton para confirmar tu correo. Tu prueba de 7 dias gratis empieza en ese momento.</p>'
      + '<p style="text-align:center;margin:28px 0"><a href="' + liga + '" style="background:#22C55E;color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold">CONFIRMAR MI CUENTA</a></p>'
      + '<p style="font-size:13px;opacity:.8">Esta liga vence en 30 minutos. Si no fuiste tu, ignora este correo.</p>'
      + '</div>';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: esReset
          ? 'WMS Check List <recoverypassword@algorikacontrol.com>'
          : 'WMS Check List <verificacion@algorikacontrol.com>',
        reply_to: 'contacto@algorikacontrol.com',
        to: [to],
        subject: esReset ? 'Restablece tu contraseña de WMS Check List' : 'Confirma tu cuenta de WMS Check List',
        html: html
      })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(400).json({ error: 'No se pudo enviar correo', details: data.message || JSON.stringify(data) });
    }
    return res.status(200).json({ ok: true, id: data.id });
  } catch (e) {
    return res.status(500).json({ error: 'Error interno', details: e.message });
  }
}
