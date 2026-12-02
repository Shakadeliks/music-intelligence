import { z } from 'zod'

const BASE_URL = 'https://musicbrainz.org/ws/2'
const USER_AGENT = 'music-intelligence/0.1.0 ( https://github.com/Shakadeliks/music-intelligence )'

const MusicBrainzArtistSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    disambiguation: z.string().optional()
})

const MusicBrainzSearchResultSchema = MusicBrainzArtistSchema.extend({
    score: z.number(),
})

const MusicBrainzSearchSchema = z.object({
    count: z.number(),
    artists: z.array(MusicBrainzSearchResultSchema)
})

export class MusicBrainzError extends Error {
    readonly status: number

    constructor(status: number) {
        super(`MusicBrainz responded ${status}`)
        this.name = 'MusicBrainzError'
        this.status = status
    }
}

async function fetchWithRetry(url: string, attempts = 3) {

    for (let attempt = 1; attempt <= attempts; attempt++) {

        const response = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT}
        })

        if (response.ok) {
            return response
        }

        if (response.status !== 503 || attempt === attempts) {
            throw new MusicBrainzError(response.status)
        }

        const retryAfter = Number(response.headers.get('retry-after')) ||  1
        await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000))
    }

    throw new Error('Unreachable')
}

export async function searchArtists(query: string, limit = 5) {
    const url = `${BASE_URL}/artist?query=${encodeURIComponent(query)}&limit=${limit}&fmt=json`

    const response = await fetchWithRetry(url)
    const data = await response.json()

    return MusicBrainzSearchSchema.parse(data)
}

export async function lookupArtist(mbid: string) {
    const url = `${BASE_URL}/artist/${encodeURIComponent(mbid)}?fmt=json`

    const response = await fetchWithRetry(url)
    const data = await response.json()

    return MusicBrainzArtistSchema.parse(data)
}