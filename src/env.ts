import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const envFile = resolve(__dirname, '..', '.env');

if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

export function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable ${name}`);
    }
    return value;
}

export function listEnv(name: string): string[] {
    return (process.env[name] ?? '').split(',').map((v) => v.trim()).filter((v) => v.length > 0);
}
