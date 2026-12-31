import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.createTable('recording_roles', {
        recording_id: { type: 'uuid', notNull: true, references: 'recordings', onDelete: 'CASCADE'},
        artist_id: { type: 'uuid', notNull: true, references: 'artists' },
        role: { type: 'text', notNull: true },
    }, {
        constraints: { primaryKey: ['recording_id', 'artist_id', 'role'] },
    })
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropTable('recording_roles')
}
