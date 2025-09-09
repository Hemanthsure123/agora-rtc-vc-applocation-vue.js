<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'; // Import watch
import { useRouter } from 'vue-router';
import { supabase } from '../supabase';
import { useAuth, userSession } from '../store';
import type { RealtimeChannel } from '@supabase/supabase-js';

// This initializes the auth listener when the component is created
useAuth(); 

const router = useRouter();

const onlineUsers = ref<any[]>([]);
let channel: RealtimeChannel | null = null;

const handleLogout = async () => {
  // Untrack the user before signing out
  if (channel) {
    await channel.untrack();
    await supabase.removeChannel(channel);
    channel = null;
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('Error logging out:', error.message);
  } else {
    router.push('/login');
  }
};

// --- This is the new, corrected logic ---
watch(() => userSession.value.profile, (profile) => {
  // This function will run whenever userSession.value.profile changes.
  
  // If we get a valid profile and the channel isn't already set up...
  if (profile && !channel) {
    console.log('Profile loaded, setting up presence channel...');
    
    // 1. Create a channel for 'online-users'
    channel = supabase.channel('online-users', {
      config: {
        presence: {
          key: userSession.value.user!.id, // We know user exists if profile exists
        },
      },
    });

    // 2. Listen for presence events
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel!.presenceState();
        const presences = Object.keys(state)
          .map(key => state[key][0])
          .map(item => item.user);
        onlineUsers.value = presences;
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        newPresences.forEach(presence => {
          if (!onlineUsers.value.some(u => u.id === presence.user.id)) {
            onlineUsers.value.push(presence.user);
          }
        });
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        const leftIds = leftPresences.map(p => p.user.id);
        onlineUsers.value = onlineUsers.value.filter(u => !leftIds.includes(u.id));
      });

    // 3. Subscribe to the channel
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        // When subscribed, track the current user's status.
        await channel!.track({ 
          online_at: new Date().toISOString(),
          user: profile // Use the profile from the watcher
        });
        console.log('Successfully subscribed and tracked user.');
      }
    });
  }
}, { immediate: true }); // `immediate: true` tries to run the watcher once on load

onUnmounted(async () => {
  // When the component is destroyed, clean up the channel.
  if (channel) {
    await channel.untrack();
    await supabase.removeChannel(channel);
    channel = null;
    console.log('Unsubscribed from presence channel.');
  }
});
</script>

<template>
  <div class="home-container">
    <div v-if="userSession.user">
      <div class="header">
        <h1>Welcome, {{ userSession.profile?.username || userSession.user.email }}!</h1>
        <button @click="handleLogout">Logout</button>
      </div>
      
      <div class="main-content">
        <div class="user-list-container">
          <h2>Online Users</h2>
          <ul v-if="onlineUsers.length > 0">
            <li v-for="user in onlineUsers" :key="user.id">
              <span class="online-indicator"></span> {{ user.username }}
              <span v-if="user.id === userSession.profile?.id" class="you-label">(You)</span>
            </li>
          </ul>
          <p v-else>No other users are currently online.</p>
        </div>
        
        <div class="video-call-prompt">
          <h2>Ready to connect?</h2>
          <p>Join a video call with other online users.</p>
          <router-link to="/video-call" class="join-button">Start a Call</router-link>
        </div>
      </div>
    </div>
    <div v-else class="logged-out-message">
      <h2>Please log in</h2>
      <p>
        <router-link to="/login">Login</router-link> or 
        <router-link to="/register">Register</router-link> to continue.
      </p>
    </div>
  </div>
</template>

<style scoped>
.home-container { padding: 20px; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; }
.header h1 { margin: 0; }
.header button { padding: 8px 16px; background-color: #dc3545; color: white; border: none; border-radius: 5px; cursor: pointer; }
.main-content { display: grid; grid-template-columns: 1fr 2fr; gap: 40px; }
.user-list-container, .video-call-prompt { padding: 20px; border: 1px solid #ccc; border-radius: 8px; background-color: #fff; }
.user-list-container ul { list-style: none; padding: 0; }
.user-list-container li { padding: 8px 0; display: flex; align-items: center; }
.online-indicator { height: 10px; width: 10px; background-color: #28a745; border-radius: 50%; display: inline-block; margin-right: 10px; }
.you-label { font-size: 0.8em; color: #6c757d; margin-left: 5px; }
.join-button { display: inline-block; margin-top: 10px; padding: 10px 20px; background-color: #28a745; color: white; text-decoration: none; border-radius: 5px; }
.logged-out-message { text-align: center; margin-top: 50px; }
</style>