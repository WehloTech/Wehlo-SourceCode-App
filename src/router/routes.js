const routes = [
  {
    path: '/auth',
    component: () => import('layouts/AuthLayout.vue'),
    children: [
      { path: '/', component: () => import('pages/auth/Login.vue') }
    ],
    meta: {
      requiresAuth: false
    }
  },

  {
    path: '/dashboard',
    component: () => import('pages/Dashboard.vue'),
    meta: {
      requiresAuth: true
    }
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue')
  }
]

export default routes
