import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.createTable('album_recordings', {
        album_id: { type: 'uuid', notNull: true, references: 'albums', onDelete: 'CASCADE'},
        recording_id: { type: 'uuid', notNull: true, references: 'recordings', onDelete: 'CASCADE'}
    }, {
            constraints: { primaryKey: ['album_id', 'recording_id'] },
        }
    )
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropTable('album_recordings')
}
