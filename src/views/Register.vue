<script setup lang="ts">
import { ref } from 'vue';
import { supabase } from '../supabase';
import { useRouter } from 'vue-router';

const router = useRouter();
const email = ref('');
const password = ref('');
const username = ref('');
const errorMessage = ref<string | null>(null);
const loading = ref(false);

const handleRegister = async () => {
  if (!username.value || !email.value || !password.value) {
    errorMessage.value = 'Please fill in all fields.';
    return;
  }
  
  loading.value = true;
  errorMessage.value = null;

  try {
    // Sign up the user, passing the username in the options.data object.
    // The trigger we created will use this to create the profile.
    const { error } = await supabase.auth.signUp({
      email: email.value,
      password: password.value,
      options: {
        data: {
          username: username.value,
        }
      }
    });

    if (error) throw error;

    // The profile is now created automatically by the trigger.
    // We no longer need to insert it from the client!

    alert('Registration successful! Please check your email to confirm your account.');
    router.push('/login');

  } catch (error: any) {
    errorMessage.value = error.message || 'An unexpected error occurred.';
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="auth-container">
    <h2>Register</h2>
    <p>Create a new account to join the video calls.</p>
    <form @submit.prevent="handleRegister">
      <div class="form-group">
        <label for="username">Username</label>
        <input type="text" id="username" v-model="username" placeholder="Choose a username" />
      </div>
      <div class="form-group">
        <label for="email">Email</label>
        <input type="email" id="email" v-model="email" placeholder="your@email.com" />
      </div>
      <div class="form-group">
        <label for="password">Password</label>
        <input type="password" id="password" v-model="password" placeholder="••••••••" />
      </div>
      <button type="submit" :disabled="loading">{{ loading ? 'Registering...' : 'Register' }}</button>
      <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
    </form>
    <p class="switch-form">
      Already have an account? <router-link to="/login">Log In</router-link>
    </p>
  </div>
</template>

<style scoped>
/* Add some basic styling for the auth forms */
.auth-container { max-width: 400px; margin: 50px auto; padding: 20px; border: 1px solid #ccc; border-radius: 8px; background-color: #fff; text-align: center; }
.form-group { margin-bottom: 15px; text-align: left; }
.form-group label { display: block; margin-bottom: 5px; }
.form-group input { width: 100%; padding: 8px; box-sizing: border-box; }
button { width: 100%; padding: 10px; background-color: #007bff; color: white; border: none; border-radius: 5px; cursor: pointer; }
button:disabled { background-color: #ccc; }
.error-message { color: red; margin-top: 10px; }
.switch-form { margin-top: 20px; }
</style>