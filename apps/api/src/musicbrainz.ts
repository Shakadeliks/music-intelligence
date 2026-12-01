import { z } from 'zod'

const BASE_URL = 'https://musicbrainz.org/ws/2'
const USER_AGENT = 'music-intelligence/0.1.0 ( https://github.com/Shakadeliks/music-intelligence )'

const MusicBrainzArtistSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    score: z.number(),
    disambiguation: z.string().optional()
})

const MusicBrainzSearchSchema = z.object({
    count: z.number(),
    artists: z.array(MusicBrainzArtistSchema)
})

async function fetchWithRetry(url: string, attempts = 3) {

    for (let attempt = 1; attempt <= attempts; attempt++) {

        const response = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT}
        })

        if (response.ok) {
            return response
        }

        if (response.status !== 503 || attempt === attempts) {
            throw new Error (`MusicBrainz responded ${response.status}`)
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