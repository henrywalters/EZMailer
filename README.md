# EZMailer
EZMailer is a self-hosted microservice for programmatic sending of email templates. Templating is powered by [Handlebars.js](https://github.com/handlebars-lang/handlebars.js/). Additionally included is email tracking and mailing lists. EZMailer can easily be consumed by TypeScript (or js...) clients using the [EZMailer Client](https://github.com/henrywalters/ezmailer-client)

If the following applies to you, EZMailer might be a good option

1) You have access to an SMTP server
2) You have the need to programmatically trigger emails to be sent
3) You have the need to use templated emails with dynamic context
4) Control is important to you
5) You don't want to spend money on a paid service, e.g., SendGrid (which works wonderfully)

The inspiration for EZMailer came after writing the same code in multiple websites to handle the exact same thing: triggering email templates with some dynamic context to be sent from some web service.

## How it fits with HAuth

EZMailer has no login of its own. Everything belongs to an HAuth **organization**: SMTP accounts, domains, senders, templates, emails, webhooks and API keys. An organization can hold any number of SMTP accounts, and each sender sends through one of them.

Two kinds of caller are accepted:

| Caller | Authorization header | Organization comes from | Can do |
| --- | --- | --- | --- |
| A person, through the web app | `Bearer <HAuth access token>` | the `X-Organization-Id` header, which must be one of the token's `organizations` | whatever their EZMailer privileges allow |
| A service such as haccounting | the API key as-is (or `ApiKey <key>`) | the key | `VIEW` and `SEND` |

People need EZMailer application privileges, granted in the HAuth dashboard:

- `VIEW` lets them read everything and preview templates.
- `SEND` lets them queue emails.
- `MANAGE` lets them change SMTP accounts, domains, senders, templates and webhooks, and manage API keys.

Privileges are per application, not per organization: someone with `MANAGE` has it in every organization they belong to.

SMTP passwords are encrypted with AES-256-GCM using `SMTP_ENCRYPTION_KEY` and are never returned by the API. API keys are stored as SHA-256 hashes and shown once, when created.

## Running locally

1. In the HAuth dashboard, create an application called EZMailer in your organization:
   - Redirect URI: `http://localhost:4301/callback`
   - Post-logout redirect URI: `http://localhost:4301/`
   - Add the privileges `VIEW`, `SEND` and `MANAGE`, and grant them to yourself.
2. Copy `.env.sample` to `.env`, fill in the database password, set `HAUTH_APPLICATION_ID` to the application ID, and run `npm run keys` to generate `SMTP_ENCRYPTION_KEY`.
3. Install, build and migrate:
   ```
   npm install
   npm run build
   npm run migration:run
   npm run start:dev
   ```
4. For the web app, set `VITE_HAUTH_CLIENT_ID` in `web/.env` (or `web/.env.local`) to the same application ID, then run:
   ```
   cd web && npm install && npm run dev
   ```
   The app runs on http://localhost:4301.
5. Sign in, choose your organization, add an SMTP account, then add a domain and a sender. Create an API key on the API keys page for each service that sends mail.

API documentation is served at `/documentation`.

## Upgrading an existing installation

The `OrgScoping` migration moves existing data into one HAuth organization. Run it with that organization's ID:

```
MIGRATION_ORGANIZATION_ID=<hauth organization id> npm run migration:run
```

It also does the following:

- If the old `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER` and `EMAIL_PASS` variables are still set, it turns them into an SMTP account called "Default" and attaches every sender to it. You can remove those variables afterwards.
- It deletes the old API keys, because their format changed. Create new keys in the web app and update `EZMAILER_KEY` in haccounting.

`SMTP_ENCRYPTION_KEY` must be set before you run the migration.
