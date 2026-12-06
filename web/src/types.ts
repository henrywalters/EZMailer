export type SmtpSecurity = 'tls' | 'starttls' | 'none';

export interface SmtpAccount {
  id: string;
  name: string;
  host: string;
  port: number;
  security: SmtpSecurity;
  username: string | null;
  hasPassword: boolean;
  updatedAt: string;
}

export interface Domain {
  id: string;
  domain: string;
}

export interface Sender {
  id: string;
  name: string;
  email: string;
  domain: Domain;
  smtpAccount: SmtpAccount | null;
}

export interface Template {
  id: string;
  name: string;
  version: number;
  body: string;
}

export type EmailStatus = 'pending' | 'sent' | 'rejected';

export interface Email {
  id: string;
  createdAt: string;
  lastUpdate: string;
  sender: Sender | null;
  subject: string;
  body: string;
  to: string;
  cc: string | null;
  bcc: string | null;
  status: EmailStatus;
  priority: 'low' | 'normal' | 'high';
  attempts: number;
  lastError: string | null;
  sentAt: string | null;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
}

export type WebHookType = 'email_sent' | 'email_opened';

export interface WebHook {
  id: string;
  type: WebHookType;
  endpoint: string;
  domain: Domain | null;
  sender: Sender | null;
  createdAt: string;
}

export interface ApiKey {
  id: string;
  name: string;
  createdAt: string;
  createdBy: string;
  lastUsedAt: string | null;
}

export function senderAddress(sender: Sender | null) {
  return sender ? `${sender.email}@${sender.domain.domain}` : 'deleted sender';
}

export function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : '—';
}
