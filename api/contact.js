const recipient = 'goncalo.lameira@gmail.com';

const sendJson = (res, status, body) => res.status(status).json(body);
const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]));

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  const { name, email, message, _honey, turnstileToken } = req.body ?? {};
  if (_honey) return sendJson(res, 200, { success: true });

  if (!process.env.RESEND_API_KEY || !process.env.TURNSTILE_SECRET_KEY) {
    return sendJson(res, 503, { error: 'O envio de email ainda não está configurado no Vercel.' });
  }

  const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
  const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 254) : '';
  const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 5000) : '';
  if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanMessage) {
    return sendJson(res, 400, { error: 'Preenche o nome, um email válido e a mensagem.' });
  }
  if (typeof turnstileToken !== 'string' || !turnstileToken) {
    return sendJson(res, 400, { error: 'Confirma o CAPTCHA antes de enviar.' });
  }

  try {
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim();
    const verificationBody = new URLSearchParams({
      secret: process.env.TURNSTILE_SECRET_KEY,
      response: turnstileToken,
      ...(clientIp ? { remoteip: clientIp } : {}),
    });
    const verificationResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: verificationBody,
      signal: AbortSignal.timeout(3000),
    });
    const verification = await verificationResponse.json();
    if (!verificationResponse.ok || !verification.success) {
      return sendJson(res, 400, { error: 'A verificação anti-spam expirou. Confirma o CAPTCHA novamente.' });
    }

    const mailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Portefólio Gonçalo Lameira <onboarding@resend.dev>',
        to: [recipient],
        reply_to: cleanEmail,
        subject: `[Portefólio] ${cleanName}`,
        text: `NOVA MENSAGEM · PORTEFÓLIO\n\nDe: ${cleanName}\nEmail: ${cleanEmail}\n\nMENSAGEM\n${cleanMessage}\n\nPodes responder diretamente a este email para contactar ${cleanName}.`,
        html: `
          <!doctype html>
          <html lang="pt-PT">
            <body style="margin:0;padding:24px;background:#f4f1f2;color:#241a1e;font-family:Arial,Helvetica,sans-serif;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e8e0e3;border-radius:14px;overflow:hidden;">
                <tr>
                  <td style="padding:24px 28px;background:#f7759e;color:#24131a;">
                    <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Portefólio · Contacto</p>
                    <h1 style="margin:0;font-size:25px;line-height:1.2;font-weight:700;">Nova mensagem recebida</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:24px 28px 8px;">
                    <p style="margin:0 0 5px;color:#78636b;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">De</p>
                    <p style="margin:0;color:#241a1e;font-size:18px;font-weight:700;">${escapeHtml(cleanName)}</p>
                    <p style="margin:5px 0 0;color:#78636b;font-size:14px;">${escapeHtml(cleanEmail)}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 28px 28px;">
                    <div style="padding:18px 20px;background:#fbf7f8;border-left:3px solid #f7759e;border-radius:4px;color:#30252a;font-size:15px;line-height:1.65;overflow-wrap:anywhere;">${cleanMessage.split(/\r?\n/).map(escapeHtml).join('<br>')}</div>
                    <p style="margin:16px 0 0;color:#78636b;font-size:12px;line-height:1.5;">Responde diretamente a este email para contactar ${escapeHtml(cleanName)}.</p>
                  </td>
                </tr>
              </table>
            </body>
          </html>`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    const mailResult = await mailResponse.json().catch(() => ({}));
    if (!mailResponse.ok) {
      console.error('Resend rejected contact email:', mailResult);
      return sendJson(res, 502, { error: 'O serviço de email não aceitou a mensagem. Tenta novamente.' });
    }
    return sendJson(res, 200, { success: true });
  } catch (error) {
    console.error('Contact email function failed:', error);
    return sendJson(res, 502, { error: 'O serviço de email demorou demasiado a responder. Tenta novamente.' });
  }
}
