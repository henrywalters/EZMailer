import { MigrationInterface, QueryRunner } from "typeorm";
import { randomUUID } from "node:crypto";
import { encryptSecret } from "../lib/secrets";

const SCOPED_TABLES = ['domain', 'sender', 'template', 'email_request', 'web_hook'];

export class OrgScoping1796543093639 implements MigrationInterface {
    name = 'OrgScoping1796543093639'

    private async existingOrganization(queryRunner: QueryRunner): Promise<string | null> {
        let rows = 0;
        for (const table of SCOPED_TABLES) {
            rows += Number((await queryRunner.query(`SELECT COUNT(*) AS c FROM \`${table}\``))[0].c);
        }
        if (rows === 0) {
            return null;
        }
        const organizationId = process.env.MIGRATION_ORGANIZATION_ID;
        if (!organizationId || !/^[0-9a-f-]{36}$/i.test(organizationId)) {
            throw new Error(`EZMailer holds ${rows} existing rows. Set MIGRATION_ORGANIZATION_ID to the HAuth organization id that should own them, then run the migration again.`);
        }
        return organizationId;
    }

    private async migrateSmtpFromEnv(queryRunner: QueryRunner, organizationId: string) {
        const host = process.env.EMAIL_HOST;
        if (!host) {
            return;
        }
        const id = randomUUID();
        const password = process.env.EMAIL_PASS;
        await queryRunner.query(
            `INSERT INTO \`smtp_account\` (\`id\`, \`organizationId\`, \`name\`, \`host\`, \`port\`, \`security\`, \`username\`, \`encryptedPassword\`, \`hasPassword\`) VALUES (?, ?, ?, ?, ?, 'tls', ?, ?, ?)`,
            [id, organizationId, 'Default', host, parseInt(process.env.EMAIL_PORT ?? '465', 10), process.env.EMAIL_USER || null, password ? encryptSecret(password) : null, password ? 1 : 0],
        );
        await queryRunner.query(`UPDATE \`sender\` SET \`smtpAccountId\` = ?`, [id]);
    }

    public async up(queryRunner: QueryRunner): Promise<void> {
        const organizationId = await this.existingOrganization(queryRunner);

        await queryRunner.query(`ALTER TABLE \`sender\` DROP FOREIGN KEY \`FK_e9ddbeef87e658cf57106ba9272\``);
        await queryRunner.query(`ALTER TABLE \`email_request\` DROP FOREIGN KEY \`FK_0db9c172837d7520bd907b2370d\``);
        await queryRunner.query(`ALTER TABLE \`web_hook\` DROP FOREIGN KEY \`FK_0a0ba539ecab6d429c4af6040f9\``);
        await queryRunner.query(`ALTER TABLE \`web_hook\` DROP FOREIGN KEY \`FK_3fd3ef17b71ebb23712b64df0cd\``);

        await queryRunner.query(`CREATE TABLE \`smtp_account\` (\`id\` varchar(36) NOT NULL, \`organizationId\` varchar(36) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`name\` varchar(255) NOT NULL, \`host\` varchar(255) NOT NULL, \`port\` int NOT NULL, \`security\` enum ('tls', 'starttls', 'none') NOT NULL DEFAULT 'tls', \`username\` varchar(255) NULL, \`encryptedPassword\` text NULL, \`hasPassword\` tinyint NOT NULL DEFAULT 0, INDEX \`IDX_smtp_account_organizationId\` (\`organizationId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);

        await queryRunner.query(`DELETE FROM \`api_key\``);
        await queryRunner.query(`ALTER TABLE \`api_key\` DROP COLUMN \`lastUpdate\`, DROP COLUMN \`key\`, DROP COLUMN \`active\``);
        await queryRunner.query(`ALTER TABLE \`api_key\` ADD \`organizationId\` varchar(36) NOT NULL, ADD \`secretHash\` char(64) NOT NULL, ADD \`createdBy\` varchar(255) NOT NULL, ADD \`lastUsedAt\` datetime NULL, ADD \`revokedAt\` datetime NULL`);

        for (const table of SCOPED_TABLES) {
            await queryRunner.query(`ALTER TABLE \`${table}\` ADD \`organizationId\` varchar(36) NULL`);
            if (organizationId) {
                await queryRunner.query(`UPDATE \`${table}\` SET \`organizationId\` = ?`, [organizationId]);
            }
            await queryRunner.query(`ALTER TABLE \`${table}\` MODIFY \`organizationId\` varchar(36) NOT NULL`);
        }

        await queryRunner.query(`ALTER TABLE \`sender\` ADD \`smtpAccountId\` varchar(36) NULL`);
        await queryRunner.query(`ALTER TABLE \`email_request\` ADD \`lastError\` text NULL, ADD \`sentAt\` datetime NULL`);
        await queryRunner.query(`ALTER TABLE \`email_request\` MODIFY \`to\` text NOT NULL, MODIFY \`cc\` text NULL, MODIFY \`bcc\` text NULL`);
        await queryRunner.query(`UPDATE \`email_request\` SET \`sentAt\` = \`lastUpdate\` WHERE \`status\` = 'sent'`);

        await queryRunner.query(`CREATE INDEX \`IDX_api_key_organizationId\` ON \`api_key\` (\`organizationId\`)`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_domain_organization_domain\` ON \`domain\` (\`organizationId\`, \`domain\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_sender_organizationId\` ON \`sender\` (\`organizationId\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_email_request_organizationId\` ON \`email_request\` (\`organizationId\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_email_request_status\` ON \`email_request\` (\`status\`)`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_template_organization_name_version\` ON \`template\` (\`organizationId\`, \`name\`, \`version\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_web_hook_organizationId\` ON \`web_hook\` (\`organizationId\`)`);

        await queryRunner.query(`ALTER TABLE \`sender\` ADD CONSTRAINT \`FK_e9ddbeef87e658cf57106ba9272\` FOREIGN KEY (\`domainId\`) REFERENCES \`domain\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`sender\` ADD CONSTRAINT \`FK_e41ae6050addd307e34ff9fd156\` FOREIGN KEY (\`smtpAccountId\`) REFERENCES \`smtp_account\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`email_request\` ADD CONSTRAINT \`FK_0db9c172837d7520bd907b2370d\` FOREIGN KEY (\`senderId\`) REFERENCES \`sender\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`web_hook\` ADD CONSTRAINT \`FK_3fd3ef17b71ebb23712b64df0cd\` FOREIGN KEY (\`domainId\`) REFERENCES \`domain\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`web_hook\` ADD CONSTRAINT \`FK_0a0ba539ecab6d429c4af6040f9\` FOREIGN KEY (\`senderId\`) REFERENCES \`sender\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);

        if (organizationId) {
            await this.migrateSmtpFromEnv(queryRunner, organizationId);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`web_hook\` DROP FOREIGN KEY \`FK_0a0ba539ecab6d429c4af6040f9\``);
        await queryRunner.query(`ALTER TABLE \`web_hook\` DROP FOREIGN KEY \`FK_3fd3ef17b71ebb23712b64df0cd\``);
        await queryRunner.query(`ALTER TABLE \`email_request\` DROP FOREIGN KEY \`FK_0db9c172837d7520bd907b2370d\``);
        await queryRunner.query(`ALTER TABLE \`sender\` DROP FOREIGN KEY \`FK_e41ae6050addd307e34ff9fd156\``);
        await queryRunner.query(`ALTER TABLE \`sender\` DROP FOREIGN KEY \`FK_e9ddbeef87e658cf57106ba9272\``);
        await queryRunner.query(`DROP INDEX \`IDX_web_hook_organizationId\` ON \`web_hook\``);
        await queryRunner.query(`DROP INDEX \`IDX_template_organization_name_version\` ON \`template\``);
        await queryRunner.query(`DROP INDEX \`IDX_email_request_status\` ON \`email_request\``);
        await queryRunner.query(`DROP INDEX \`IDX_email_request_organizationId\` ON \`email_request\``);
        await queryRunner.query(`DROP INDEX \`IDX_sender_organizationId\` ON \`sender\``);
        await queryRunner.query(`DROP INDEX \`IDX_domain_organization_domain\` ON \`domain\``);
        await queryRunner.query(`DROP INDEX \`IDX_api_key_organizationId\` ON \`api_key\``);
        await queryRunner.query(`ALTER TABLE \`email_request\` MODIFY \`to\` varchar(255) NOT NULL, MODIFY \`cc\` varchar(255) NULL, MODIFY \`bcc\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`email_request\` DROP COLUMN \`sentAt\`, DROP COLUMN \`lastError\``);
        await queryRunner.query(`ALTER TABLE \`sender\` DROP COLUMN \`smtpAccountId\``);
        for (const table of SCOPED_TABLES) {
            await queryRunner.query(`ALTER TABLE \`${table}\` DROP COLUMN \`organizationId\``);
        }
        await queryRunner.query(`DELETE FROM \`api_key\``);
        await queryRunner.query(`ALTER TABLE \`api_key\` DROP COLUMN \`revokedAt\`, DROP COLUMN \`lastUsedAt\`, DROP COLUMN \`createdBy\`, DROP COLUMN \`secretHash\`, DROP COLUMN \`organizationId\``);
        await queryRunner.query(`ALTER TABLE \`api_key\` ADD \`lastUpdate\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), ADD \`key\` varchar(255) NOT NULL, ADD \`active\` tinyint NOT NULL DEFAULT 1`);
        await queryRunner.query(`DROP TABLE \`smtp_account\``);
        await queryRunner.query(`ALTER TABLE \`sender\` ADD CONSTRAINT \`FK_e9ddbeef87e658cf57106ba9272\` FOREIGN KEY (\`domainId\`) REFERENCES \`domain\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`email_request\` ADD CONSTRAINT \`FK_0db9c172837d7520bd907b2370d\` FOREIGN KEY (\`senderId\`) REFERENCES \`sender\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`web_hook\` ADD CONSTRAINT \`FK_3fd3ef17b71ebb23712b64df0cd\` FOREIGN KEY (\`domainId\`) REFERENCES \`domain\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`web_hook\` ADD CONSTRAINT \`FK_0a0ba539ecab6d429c4af6040f9\` FOREIGN KEY (\`senderId\`) REFERENCES \`sender\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
}
