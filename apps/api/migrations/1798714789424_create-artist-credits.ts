import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.createTable('artist_credits', {
        recording_id: { type: 'uuid', notNull: true, references: 'recordings', onDelete: 'CASCADE' },
        position: { type: 'integer', notNull: true },
        artist_id: { type: 'uuid', notNull: true, references: 'artists' },
        credited_name: { type: 'text', notNull: true },
        join_phrase: { type: 'text', notNull: true, default: '' },
    }, {
        constraints: { primaryKey: ['recording_id', 'position'] },
    })
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropTable('artist_credits')
}
