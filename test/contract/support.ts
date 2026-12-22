/*
Testes de contrato: caixa-preta por HTTP, para rodar contra o NestJS hoje e o
Ktor depois. Só aceitam servidor e banco locais descartáveis.
*/
import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'
import { randomUUID } from 'crypto'
import request from 'supertest'

const LOCAL = /^(postgres(ql)?:\/\/[^@]*@|https?:\/\/)(localhost|127\.0\.0\.1)[:/]/

function localOnly(name: string): string {
  const value = process.env[name]
  if (!value || !LOCAL.test(value)) {
    throw new Error(`${name} precisa apontar para localhost (atual: ${value ? 'outro host' : 'vazio'})`)
  }
  return value
}

export const api = () => request(localOnly('CONTRACT_BASE_URL'))

export const db = () => new PrismaClient({ datasources: { db: { url: localOnly('CONTRACT_DATABASE_URL') } } })

export const PASSWORD = 'Contrato123'

// Usuário sintético já verificado, criado direto no banco (não dispara e-mail).
export async function createUser(prisma: PrismaClient) {
  return prisma.user.create({
    data: {
      name: 'Fulano de Tal',
      email: `contrato-${randomUUID()}@exemplo.com`,
      password: await bcrypt.hash(PASSWORD, 10),
      emailVerified: true,
    },
  })
}

export async function login(email: string) {
  const res = await api().post('/auth/login').send({ email, password: PASSWORD }).expect(201)
  return res.body as { access_token: string; refresh_token: string }
}
