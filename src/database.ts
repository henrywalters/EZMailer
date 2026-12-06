import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import { requireEnv } from './env';

export function databaseOptions(): DataSourceOptions {
    const ca = process.env.DB_SSL_CA;
    return {
        type: 'mysql',
        host: requireEnv('DB_HOST'),
        port: parseInt(process.env.DB_PORT ?? '3306', 10),
        username: requireEnv('DB_USER'),
        password: requireEnv('DB_PASS'),
        database: requireEnv('DB_NAME'),
        timezone: 'Z',
        ssl: ca ? { ca: readFileSync(resolve(__dirname, '..', ca)) } : undefined,
        entities: [resolve(__dirname, 'entities', '*.entity.js')],
        migrations: [resolve(__dirname, 'migrations', '*.js')],
        migrationsTableName: 'migrations',
        synchronize: false,
        logging: false,
    };
}
