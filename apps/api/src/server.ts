import { buildApp } from './app.ts'

const app = buildApp()

try {
    await app.listen({ port: Number(process.env.PORT) || 9870 })
} catch (e) {
    app.log.error(e)
    process.exit(1)
}