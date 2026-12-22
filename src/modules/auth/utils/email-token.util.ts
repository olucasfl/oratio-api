import { createHash } from 'crypto';

/*
Tokens enviados por e-mail (verificação, reset de senha, troca de e-mail) são
guardados como hash: quem ler o banco não consegue usar o link de ninguém.
SHA-256 basta porque o token já são 32 bytes aleatórios.

O prefixo diferencia o hash do token em texto puro gravado antes desta mudança
(os dois têm 64 caracteres hex).
*/
const PREFIX = 'sha256:';

export function hashEmailToken(token: string): string {
  return PREFIX + createHash('sha256').update(token).digest('hex');
}

/*
Valores aceitos ao procurar um token recebido no link. O texto puro continua
valendo para os links emitidos antes da mudança; um valor com o prefixo nunca é
comparado direto, senão o hash vazado do banco funcionaria como token.
*/
export function emailTokenCandidates(token: string): string[] {
  const hashed = hashEmailToken(token);
  return token.startsWith(PREFIX) ? [hashed] : [hashed, token];
}
