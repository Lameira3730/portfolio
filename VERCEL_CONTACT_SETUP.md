# Ativar o formulário no Vercel

O formulário continua a usar o FormSubmit enquanto `VITE_TURNSTILE_SITE_KEY` não estiver definida. Depois de configurar as chaves abaixo, passa automaticamente para a função `/api/contact`, que verifica o Turnstile e envia o email pela API do Resend.

## 1. Criar as chaves

- No Cloudflare Turnstile, cria um widget para o domínio publicado e copia a **site key** e a **secret key**.
- No Resend, cria uma API key. O endereço de destino está fixo no endpoint como `goncalo.lameira@gmail.com`.

## 2. Adicionar variáveis no Vercel

Em **Project → Settings → Environment Variables**, adiciona:

| Nome | Valor | Disponibilidade |
| --- | --- | --- |
| `VITE_TURNSTILE_SITE_KEY` | Site key do Turnstile | Build e Runtime |
| `TURNSTILE_SECRET_KEY` | Secret key do Turnstile | Runtime apenas |
| `RESEND_API_KEY` | API key do Resend | Runtime apenas |

Não coloques as chaves secretas no código nem em variáveis com prefixo `VITE_`. Depois de guardar as variáveis, volta a publicar o projeto para aplicar a site key no build.

No Resend, `onboarding@resend.dev` é usado como remetente inicial. Para enviar com um endereço próprio como remetente, verifica um domínio no Resend e altera o `from` em `api/contact.js`.
