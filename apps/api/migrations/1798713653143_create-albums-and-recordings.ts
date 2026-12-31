import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.createTable('albums', {
        id: { type: 'uuid', primaryKey: true, default: pgm.func('uuidv7()') },
        musicbrainz_id: { type: 'uuid', notNull: true, unique: true },
        title: { type: 'text', notNull: true },
        first_release_date: { type: 'text'},
    })

    pgm.createTable('recordings', {
        id: { type: 'uuid', primaryKey: true, default: pgm.func('uuidv7()') },
        musicbrainz_id: { type: 'uuid', notNull: true, unique: true },
        title: { type: 'text', notNull: true },
        length_ms: { type: 'integer'},
        first_release_date: { type: 'text'},
    })
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropTable('recordings')
    pgm.dropTable('albums')
}
