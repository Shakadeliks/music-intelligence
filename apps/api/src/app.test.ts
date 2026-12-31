import { test, after, beforeEach } from 'node:test'
import { pool } from './db.ts'
import assert from 'node:assert/strict'
import { buildApp } from './app.ts'
import { MusicBrainzError } from './musicbrainz.ts'

const BOC = {
    id: '69158f97-4c07-4c4e-baf8-4e4ab1ed666e',
    name: 'Boards of Canada',
    disambiguation: 'Scottish electronic duo'
}

function fakeLookup(mbid: string) {
    if (mbid !== BOC.id) {
        throw new MusicBrainzError(404)
    }
    return Promise.resolve(BOC)
}

const app = buildApp({ logger: false })
const importApp = buildApp({ logger: false }, { lookupArtist: fakeLookup })
beforeEach(async () => {
    await pool.query('TRUNCATE artists CASCADE')
})

test('POST /artists accepts a valid body', async () => {

    const response =  await app.inject({
        method: 'POST',
        url: '/artists',
        payload: {name: 'Aphex Twin'}
    })

    assert.equal(response.statusCode, 201)
})

test('POST /artists rejects a required that is undefined', async () => {

    const response =  await app.inject({
        method: 'POST',
        url: '/artists',
        payload: {}
    })

    assert.equal(response.statusCode, 400)
})

test('POST /artists does not coerce numbers to strings', async () => {

    const response =  await app.inject({
        method: 'POST',
        url: '/artists',
        payload: { name: 42 }
    })

    assert.equal(response.statusCode, 400)
})

test('POST /artists does not accept malformed JSON', async () => {

    const response =  await app.inject({
        method: 'POST',
        url: '/artists',
        headers: { 'content-type': 'application/json' },
        payload: '{broken'
    })

    assert.equal(response.statusCode, 400)
})

test('GET /artists returns the created artists', async () => {
    await app.inject({
        method: 'POST',
        url: '/artists',
        payload: { name: 'Autechre'}
    })

    const response = await app.inject({
        method: 'GET',
        url: '/artists',
    })

    const artists =  response.json()

    assert.equal(artists.length, 1)
})

test('GET /artists/:id returns the artist', async () => {
    const created = await app.inject({
        method: 'POST',
        url: '/artists',
        payload: { name: 'squarePusher'}
    })

    const id = created.json().id

    const response =  await app.inject({
        method: 'GET',
        url: `/artists/${id}`
    })

    assert.equal(response.json().name, 'squarePusher')
})

test('GET /artists/:id returns 404 for an unknown artist', async () => {
    const response = await app.inject({
        method: 'GET',
        url: '/artists/00000000-0000-7000-8000-000000000000'
    })

    assert.equal(response.statusCode, 404)
})

test('GET /artists/:id rejects and id that is not a UUID', async () => {
    const response = await app.inject({
        method: 'GET',
        url: '/artists/banana'
    })

    assert.equal(response.statusCode, 400)
})

test('POST /artists/import creates an artist', async () => {
    const response = await importApp.inject({
        method: 'POST',
        url: '/artists/import',
        payload: {musicbrainz_id: BOC.id}   
    })

    assert.equal(response.json().name, 'Boards of Canada')
})

test('POST /artists/import rejects a duplicate', async () => {
    await importApp.inject({
        method: 'POST',
        url: '/artists/import',
        payload: {musicbrainz_id: BOC.id}   
    })

    const response = await importApp.inject({
        method: 'POST',
        url: '/artists/import',
        payload: {musicbrainz_id: BOC.id}   
    })

    assert.equal(response.statusCode, 409)
})

test('POST /artists/import returns 404 for an unknown artist', async () => {
    const response =  await importApp.inject({
        method: 'POST',
        url: '/artists/import',
        payload: { musicbrainz_id: '00000000-0000-4000-8000-000000000000'}
    })

    assert.equal(response.statusCode, 404)
})

test('POST /artists/import rejects an id that is not a UUID', async () => {
    const response =  await importApp.inject({
        method: 'POST',
        url: '/artists/import',
        payload: { musicbrainz_id: 'not-a-uuid'}
    })

    assert.equal(response.statusCode, 400)
})



after(async () => {
    await pool.end()
})