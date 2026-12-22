# Testes de contrato

Rodam por HTTP contra um servidor já ligado, com um PostgreSQL local descartável.
Nunca use o `.env` de produção: passe todas as variáveis no comando.

1. Suba o banco: `docker run -d --name oratio-contrato -e POSTGRES_PASSWORD=contrato -p 55432:5432 postgres:16`
2. Crie o esquema com `DATABASE_URL` e `DIRECT_URL` apontando para ele: `npx prisma db push`
3. Ligue a API com essas URLs, segredos JWT quaisquer e `BREVO_API_KEY`, `OPENAI_API_KEY`,
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` vazios.
4. `CONTRACT_BASE_URL=http://localhost:3000 CONTRACT_DATABASE_URL=<mesma URL> npm run test:contract`

Cobertura atual: auth, perfil, reset de senha, marcas da Bíblia, progresso de leitura e terço.

Sem Docker, um PostgreSQL já instalado serve: crie um cluster separado com `initdb` e suba-o
em outra porta com `pg_ctl`; apague a pasta no fim.
