/*
Os dois backends dividem o banco: o token do link vai em texto puro e é gravado
como "sha256:<hex>". Valores antigos em texto puro continuam valendo.
*/
import { createHash, randomBytes } from 'crypto'
import { api, createUser, db } from './support'

const prisma = db()
let userId: string

beforeAll(async () => {
  userId = (await createUser(prisma)).id
})

afterAll(async () => {
  await prisma.user.delete({ where: { id: userId } })
  await prisma.$disconnect()
})

const hashed = (token: string) => 'sha256:' + createHash('sha256').update(token).digest('hex')

const store = (value: string) =>
  prisma.user.update({
    where: { id: userId },
    data: { passwordResetToken: value, passwordResetExpires: new Date(Date.now() + 60_000) },
  })

const reset = (token: string) => api().post('/auth/reset-password').send({ token, password: 'NovaSenha123' })

describe('reset de senha', () => {
  it('aceita o token do link quando o banco guarda o hash', async () => {
    const token = randomBytes(32).toString('hex')
    await store(hashed(token))
    await reset(token).expect(201)
  })

  it('não aceita o próprio hash como token', async () => {
    const stored = hashed(randomBytes(32).toString('hex'))
    await store(stored)
    await reset(stored).expect(401)
  })

  it('aceita um link emitido antes da mudança', async () => {
    const token = randomBytes(32).toString('hex')
    await store(token)
    await reset(token).expect(201)
  })
})
