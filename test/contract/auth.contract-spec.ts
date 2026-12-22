import { api, createUser, db, login, PASSWORD } from './support'

const prisma = db()
let email: string
let userId: string

beforeAll(async () => {
  const user = await createUser(prisma)
  email = user.email
  userId = user.id
})

afterAll(async () => {
  await prisma.user.delete({ where: { id: userId } })
  await prisma.$disconnect()
})

describe('auth', () => {
  // Um único login por arquivo: a rota aceita 5 por minuto.
  let tokens: { access_token: string; refresh_token: string }

  it('login devolve o par de tokens', async () => {
    tokens = await login(email)
    expect(Object.keys(tokens).sort()).toEqual(['access_token', 'refresh_token'])
  })

  it('senha errada é 401', async () => {
    await api().post('/auth/login').send({ email, password: `${PASSWORD}x` }).expect(401)
  })

  it('campo desconhecido é 400', async () => {
    await api().post('/auth/login').send({ email, password: PASSWORD, extra: 1 }).expect(400)
  })

  it('perfil exige token e não expõe segredos', async () => {
    await api().get('/users/me').expect(401)
    const res = await api().get('/users/me').auth(tokens.access_token, { type: 'bearer' }).expect(200)
    expect(res.body).toMatchObject({ email, hasPassword: true, hasGoogle: false })
    for (const secret of ['password', 'passwordResetToken', 'emailVerificationToken', 'pendingEmailToken']) {
      expect(res.body).not.toHaveProperty(secret)
    }
  })

  it('refresh token não vale como access token', async () => {
    await api().get('/users/me').auth(tokens.refresh_token, { type: 'bearer' }).expect(401)
  })

  it('refresh rotaciona e logout revoga a sessão', async () => {
    // exp/iat têm resolução de 1 s: sem a pausa o par novo sai idêntico
    await new Promise((resolve) => setTimeout(resolve, 1100))
    const res = await api().post('/auth/refresh').send({ refresh_token: tokens.refresh_token }).expect(201)
    expect(res.body.refresh_token).not.toBe(tokens.refresh_token)
    await api().post('/auth/refresh').send({ refresh_token: tokens.refresh_token }).expect(401)
    await api().post('/auth/logout').send({ refresh_token: res.body.refresh_token }).expect(201)
    await api().post('/auth/refresh').send({ refresh_token: res.body.refresh_token }).expect(401)
  })
})
