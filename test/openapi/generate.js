/*
Gera contracts/openapi.json (`--check` só compara e falha se estiver defasado).
Uso: npm run openapi  |  npm run openapi:check

Não liga o servidor: sem app.init() não há conexão com banco nem scheduler.
As variáveis abaixo são falsas de propósito e têm prioridade sobre o .env,
que aponta para produção.
*/
Object.assign(process.env, {
  DATABASE_URL: 'postgresql://openapi:openapi@127.0.0.1:1/openapi',
  DIRECT_URL: 'postgresql://openapi:openapi@127.0.0.1:1/openapi',
  JWT_SECRET_KEY: 'openapi',
  JWT_REFRESH_SECRET: 'openapi',
  BREVO_API_KEY: '',
  OPENAI_API_KEY: '',
  VAPID_PUBLIC_KEY: '',
  VAPID_PRIVATE_KEY: '',
  TS_NODE_BASEURL: './dist-openapi',
})
require('tsconfig-paths/register')

const fs = require('fs')
const path = require('path')
const { Test } = require('@nestjs/testing')
const { DocumentBuilder, SwaggerModule } = require('@nestjs/swagger')
const { AppModule } = require('../../dist-openapi/src/app.module')
const { PrismaService } = require('../../dist-openapi/src/prisma/prisma.service')

const FILE = path.join(__dirname, '../../contracts/openapi.json')

async function main() {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile()
  const app = module.createNestApplication({ logger: ['error'] })
  const config = new DocumentBuilder().setTitle('Oratio API').setVersion('1').addBearerAuth().build()
  const generated = JSON.stringify(SwaggerModule.createDocument(app, config), null, 2) + '\n'

  if (!process.argv.includes('--check')) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, generated)
  } else if (fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') !== generated) {
    console.error('contracts/openapi.json está defasado: rode "npm run openapi".')
    process.exit(1)
  }
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
