import { api, createUser, db, login } from './support'

const prisma = db()
let userId: string
let token: string

beforeAll(async () => {
  const user = await createUser(prisma)
  userId = user.id
  token = (await login(user.email)).access_token
})

afterAll(async () => {
  await prisma.user.delete({ where: { id: userId } })
  await prisma.$disconnect()
})

const auth = { type: 'bearer' } as const

describe('marcas da Bíblia', () => {
  const mark = { book: 'João', chapter: 3, verse: 16, reference: 'João 3,16', text: 'Texto sintético' }

  it('exige login', async () => {
    await api().get('/oratio/bible/marks').expect(401)
  })

  it('grava e lista um grifo', async () => {
    await api().put('/oratio/bible/marks').auth(token, auth)
      .send({ ...mark, highlighted: true, highlightColor: 'amber' }).expect(200)
    const res = await api().get('/oratio/bible/marks').query({ book: 'João', chapter: 3 }).auth(token, auth).expect(200)
    expect(res.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ verse: 16, highlighted: true, highlightColor: 'amber' }),
    ]))
  })

  it('cor inválida é 400', async () => {
    await api().put('/oratio/bible/marks').auth(token, auth)
      .send({ ...mark, highlighted: true, highlightColor: 'preto' }).expect(400)
  })
})

describe('progresso de leitura', () => {
  it('grava e lista a posição', async () => {
    await api().put('/oratio/reading-progress').auth(token, auth)
      .send({ kind: 'BIBLE', reference: 'genesis/3', label: 'Gênesis 3' }).expect(200)
    const res = await api().get('/oratio/reading-progress').auth(token, auth).expect(200)
    expect(JSON.stringify(res.body)).toContain('genesis/3')
  })

  it('tipo inválido é 400', async () => {
    await api().put('/oratio/reading-progress').auth(token, auth)
      .send({ kind: 'OUTRO', reference: 'x', label: 'x' }).expect(400)
  })
})

describe('terço', () => {
  it('conteúdo é público', async () => {
    await api().get('/oratio/rosary/gozosos').expect(200)
  })

  it('começa, avança e conclui', async () => {
    await api().post('/oratio/rosary/start').auth(token, auth).send({ type: 'gozosos' }).expect(201)
    await api().post('/oratio/rosary/step').auth(token, auth).send({ type: 'gozosos', step: 3 }).expect(201)
    const res = await api().get('/oratio/rosary/session').query({ type: 'gozosos' }).auth(token, auth).expect(200)
    expect(res.body).toMatchObject({ currentStep: 3 })
    await api().post('/oratio/rosary/finish').auth(token, auth).send({ type: 'gozosos' }).expect(201)
  })
})
