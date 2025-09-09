import { createRouter, createWebHistory } from 'vue-router';
import Home from '../views/Home.vue';
import Login from '../views/Login.vue';
import Register from '../views/Register.vue';
import VideoCall from '../views/VideoCall.vue';
import { supabase } from '../supabase'; // Import Supabase client

const routes = [
  { path: '/', name: 'Home', component: Home, meta: { requiresAuth: true } },
  { path: '/login', name: 'Login', component: Login },
  { path: '/register', name: 'Register', component: Register },
  { path: '/video-call', name: 'VideoCall', component: VideoCall, meta: { requiresAuth: true } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// --- Navigation Guard ---
router.beforeEach(async (to, from, next) => {
  const { data: { session } } = await supabase.auth.getSession();
  
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth);

  if (requiresAuth && !session) {
    // If the route requires authentication and the user is not logged in,
    // redirect to the login page.
    next({ name: 'Login' });
  } else if ((to.name === 'Login' || to.name === 'Register') && session) {
    // If the user is already logged in and tries to visit Login or Register,
    // redirect them to the Home page.
    next({ name: 'Home' });
  } else {
    // Otherwise, allow navigation.
    next();
  }
});

export default router;