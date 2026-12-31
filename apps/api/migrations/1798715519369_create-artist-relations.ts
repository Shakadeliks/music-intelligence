import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.createTable('artist_relations', {
        source_artist_id: { type: 'uuid', notNull: true, references: 'artists'},
        target_artist_id: { type: 'uuid', notNull: true, references: 'artists'},
        type: { type: 'text', notNull: true },
    }, {
        constraints: { primaryKey: ['source_artist_id', 'target_artist_id', 'type'] },
    })
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropTable('artist_relations')
}
