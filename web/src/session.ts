import { computed, reactive } from 'vue';
import { hasPrivileges, HAuthClient, HAuthClaims } from 'hauth-lib/browser';

const ORG_STORAGE_KEY = 'ezmailer-organization';

export const hauth = new HAuthClient({
  issuer: import.meta.env.VITE_HAUTH_ISSUER,
  clientId: import.meta.env.VITE_HAUTH_CLIENT_ID,
  redirectUri: `${window.location.origin}/callback`,
  postLogoutRedirectUri: `${window.location.origin}/`,
});

export const session = reactive({
  ready: false,
  claims: null as HAuthClaims | null,
  organizationId: localStorage.getItem(ORG_STORAGE_KEY),
});

export const organization = computed(() =>
  session.claims?.organizations.find((org) => org.id === session.organizationId) ?? null);

export function can(...privileges: string[]) {
  return hasPrivileges(session.claims, ...privileges);
}

export function selectOrganization(id: string | null) {
  session.organizationId = id;
  if (id) {
    localStorage.setItem(ORG_STORAGE_KEY, id);
  } else {
    localStorage.removeItem(ORG_STORAGE_KEY);
  }
}

function apply(claims: HAuthClaims | null) {
  session.claims = claims;
  const orgs = claims?.organizations ?? [];
  if (!orgs.some((org) => org.id === session.organizationId)) {
    selectOrganization(orgs.length === 1 ? orgs[0].id : null);
  }
}

hauth.onChange((s) => apply(s?.claims ?? null));

export async function loadSession() {
  apply((await hauth.getSession())?.claims ?? null);
  session.ready = true;
}
