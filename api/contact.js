const recipient = 'goncalo.lameira@gmail.com';

const sendJson = (res, status, body) => res.status(status).json(body);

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
        subject: `Mensagem do portefólio — ${cleanName}`,
        text: `Nome: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanMessage}`,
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
