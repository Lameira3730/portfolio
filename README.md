# Portefólio — Gonçalo Lameira

Portefólio pessoal feito com React e Vite.

## Estrutura

- `src/app/` — composição da aplicação.
- `src/components/` — componentes reutilizáveis.
- `src/data/` — conteúdo dos projetos, percurso e mapas.
- `src/assets/images/` — fotografias e imagens dos projetos.
- `src/assets/documents/` — currículo em PDF.
- `src/styles/` — estilos globais e estilos do portefólio.
- `api/` — funções serverless do Vercel; `api/contact.js` trata do formulário.
- `docs/` — instruções de configuração e publicação.
- `public/` — ficheiros estáticos servidos diretamente.

## Comandos

- `npm run dev` — iniciar o servidor local.
- `npm run build` — gerar a versão de produção em `dist/`.
- `npm run preview` — pré-visualizar a versão de produção.

Para configurar o envio do formulário, segue [as instruções do Vercel e Resend](docs/vercel-contact-setup.md).
