import { createRouter, createWebHistory } from 'vue-router';
import { hauth, loadSession, session } from './session';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {path: '/', redirect: '/emails'},
    {path: '/callback', component: () => import('./views/CallbackView.vue'), meta: {public: true}},
    {path: '/emails', component: () => import('./views/EmailsView.vue')},
    {path: '/emails/new', component: () => import('./views/SendEmailView.vue')},
    {path: '/emails/:id', component: () => import('./views/EmailView.vue'), props: true},
    {path: '/templates', component: () => import('./views/TemplatesView.vue')},
    {path: '/templates/new', component: () => import('./views/TemplateView.vue')},
    {path: '/templates/:id', component: () => import('./views/TemplateView.vue'), props: true},
    {path: '/senders', component: () => import('./views/SendersView.vue')},
    {path: '/domains', component: () => import('./views/DomainsView.vue')},
    {path: '/smtp', component: () => import('./views/SmtpAccountsView.vue')},
    {path: '/webhooks', component: () => import('./views/WebHooksView.vue')},
    {path: '/api-keys', component: () => import('./views/ApiKeysView.vue')},
    {path: '/:pathMatch(.*)*', redirect: '/emails'},
  ],
});

router.beforeEach(async (to) => {
  if (to.meta.public) {
    return true;
  }
  if (!session.ready) {
    await loadSession();
  }
  if (!session.claims) {
    await hauth.login(to.fullPath);
    return false;
  }
  return true;
});
