import Fastify, { type FastifyError} from 'fastify'
import { z } from 'zod'
import {
    serializerCompiler,
    validatorCompiler,
    type ZodTypeProvider
} from 'fastify-type-provider-zod'
import { pool } from './db.ts'
import { lookupArtist, MusicBrainzError } from './musicbrainz.ts'


export function buildApp(options = { logger: true }, deps = { lookupArtist }) {

    const fastify = Fastify(options).withTypeProvider<ZodTypeProvider>()
    fastify.setValidatorCompiler(validatorCompiler)
    fastify.setSerializerCompiler(serializerCompiler)

    fastify.setErrorHandler((error: FastifyError, request, reply) => {

        if (error.statusCode && error.statusCode < 500) {
            return reply.send(error)
        }

        request.log.error(error)

        if (error instanceof MusicBrainzError) {
            if (error.status === 404) {
                return reply.code(404).send({ error: 'artist not found at MusicBrainz' })
            }

            return reply.code(503).send({ error: ' music data not available' })
        }

        if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
            return reply.code(503).send({ error: 'database unavailable'})
        }

        if (error.code?.startsWith('23')) {
            return reply.code(409).send({ error:  'conflict' })
        }

        return reply.code(500).send({ error: 'internal server error' })
    })

    const ImportSchema = z.object({
        musicbrainz_id: z.uuid()
    })

    const ArtistSchema = z.object({
        name: z.string()
    })

    const ArtistResponseSchema = z.object({
        id: z.uuid(),
        name: z.string(),
        created_at: z.date(),
        musicbrainz_id: z.uuid().nullable()
    })

    const ArtistParamsSchema = z.object({
        id: z.uuid()
    })

    const ErrorSchema = z.object({
        error: z.string()
    })

    fastify.get('/health', async () => {
        return { status: 'ok' }
    })

    fastify.post('/artists', { 
        schema: { 
            body: ArtistSchema,
            response: {
                201: ArtistResponseSchema
            }
        }
    }, async (request, reply) => {
        const result = await pool.query(
            'INSERT INTO artists (name) VALUES ($1) RETURNING *',
            [request.body.name]
        )
        reply.code(201) 
        return result.rows[0]
    })

    fastify.post('/artists/import', {
        schema: {
            body: ImportSchema,
            response: {
                201: ArtistResponseSchema
            }
        }
    }, async (request, reply) => {
        const artist = await deps.lookupArtist(request.body.musicbrainz_id)

        const result = await pool.query(
            'INSERT INTO artists (name, musicbrainz_id) VALUES ($1, $2) RETURNING *',
            [artist.name, artist.id]
        )

        reply.code(201)
        return result.rows[0]
    })

    fastify.get('/artists', {
        schema: {
            response: {
                200: z.array(ArtistResponseSchema)
            }
        }
    } ,async () => {
        const result = await pool.query('SELECT * FROM artists ORDER BY created_at DESC')
        return result.rows
    })

    fastify.get('/artists/:id', {
        schema: {
            params: ArtistParamsSchema,
            response: {
                200: ArtistResponseSchema,
                404: ErrorSchema,
            }
        }
    }, async (request, reply) => {
        const result = await pool.query(
            'SELECT * FROM artists WHERE id = $1',
            [request.params.id]
        )

        if (result.rows.length === 0) {
            return reply.code(404).send({ error: 'artist not found'})
        }

        return result.rows[0]
    })

    return fastify 
}