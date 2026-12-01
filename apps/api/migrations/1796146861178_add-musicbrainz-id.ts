import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.addColumn('artists', {
        musicbrainz_id: {
            type: 'uuid',
            unique: true,
            notNull:false
        }
    })
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropColumn('artists', 'musicbrainz_id')
}
