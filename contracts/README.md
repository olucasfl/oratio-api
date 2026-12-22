# Contratos da API

`openapi.json` é gerado do código: `npm run openapi` (e `npm run openapi:check` falha se estiver
defasado). A geração não liga o servidor nem usa banco.

Limites: corpos declarados inline nos controllers (ex.: terço) e as respostas não saem com
schema completo. Quem cobre o comportamento são os testes em `test/contract/`.
