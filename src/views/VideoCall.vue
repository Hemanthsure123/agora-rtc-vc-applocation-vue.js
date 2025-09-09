<script setup lang="ts">
import { onMounted, onUnmounted, ref, nextTick } from 'vue';
import AgoraRTC, {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  IMicrophoneAudioTrack,
  ICameraVideoTrack,
} from 'agora-rtc-sdk-ng';

// --- 1. Configuration ---
// Replace with the credentials you got from the Agora console
const APP_ID = 'f2245f10cb0a4a05b1dde3937cb1f76f'; // Your App ID
const TOKEN = '007eJxTYPAsC9Nomfkh4fghJieZPRy390vnfDcxu9AffyLoYInOZh0FhjQjIxPTNEOD5CSDRJNEA9Mkw5SUVGNLY/PkJMM0c7O0eyv2ZzQEMjK88nnCxMgAgSA+D0NJanGJbnJGYl5eag4DAwBZMiOE';     // Your temporary token
const CHANNEL = 'test-channel'; // The channel name you used for the token

// --- 2. State Management ---
const client = ref<IAgoraRTCClient | null>(null);
const localAudioTrack = ref<IMicrophoneAudioTrack | null>(null);
const localVideoTrack = ref<ICameraVideoTrack | null>(null);
const remoteUsers = ref<IAgoraRTCRemoteUser[]>([]);
const isJoined = ref(false);
const localPlayerUid = ref<string | number>('');

// New state for mute/unmute controls
const isAudioMuted = ref(false);
const isVideoMuted = ref(false);

// --- 3. Agora Event Handlers ---
const handleUserPublished = async (user: IAgoraRTCRemoteUser, mediaType: 'audio' | 'video') => {
  await client.value?.subscribe(user, mediaType);
  console.log(`Subscribed to ${mediaType} from user ${user.uid}`);

  if (mediaType === 'video') {
    if (!remoteUsers.value.some(remoteUser => remoteUser.uid === user.uid)) {
        remoteUsers.value.push(user);
    }
    await nextTick();
    const playerContainer = document.getElementById(`remote-player-${user.uid}`);
    if (playerContainer) {
      user.videoTrack?.play(playerContainer);
    }
  }

  if (mediaType === 'audio') {
    user.audioTrack?.play();
  }
};

const handleUserLeft = (user: IAgoraRTCRemoteUser) => {
  console.log(`User ${user.uid} has left the channel`);
  remoteUsers.value = remoteUsers.value.filter(remoteUser => remoteUser.uid !== user.uid);
};

// --- 4. Core Logic ---
const join = async () => {
  if (!client.value) return;
  try {
    client.value.on('user-published', handleUserPublished);
    client.value.on('user-left', handleUserLeft);

    const uid = await client.value.join(APP_ID, CHANNEL, TOKEN, null);
    localPlayerUid.value = uid;
    console.log(`Successfully joined channel ${CHANNEL} with UID ${uid}`);

    [localAudioTrack.value, localVideoTrack.value] = await AgoraRTC.createMicrophoneAndCameraTracks();
    
    await client.value.publish([localAudioTrack.value, localVideoTrack.value]);
    console.log('Successfully published local tracks');

    await nextTick();
    const localPlayerContainer = document.getElementById(`local-player-${uid}`);
    if (localPlayerContainer) {
        localVideoTrack.value.play(localPlayerContainer);
    }

    isJoined.value = true;
  } catch (error) {
    console.error('Failed to join channel or publish tracks:', error);
  }
};

const leave = async () => {
  if (!client.value) return;
  localAudioTrack.value?.close();
  localVideoTrack.value?.close();
  await client.value.leave();
  console.log('Successfully left the channel');
  isJoined.value = false;
  remoteUsers.value = [];
  localPlayerUid.value = '';
  isAudioMuted.value = false;
  isVideoMuted.value = false;
  client.value.off('user-published', handleUserPublished);
  client.value.off('user-left', handleUserLeft);
};

// --- 5. Control Logic ---
const toggleAudio = async () => {
  if (!localAudioTrack.value) return;
  isAudioMuted.value = !isAudioMuted.value;
  await localAudioTrack.value.setMuted(isAudioMuted.value);
  console.log(`Audio muted: ${isAudioMuted.value}`);
};

const toggleVideo = async () => {
  if (!localVideoTrack.value) return;
  isVideoMuted.value = !isVideoMuted.value;
  // setEnabled is used to stop sending video data, saving bandwidth
  await localVideoTrack.value.setEnabled(!isVideoMuted.value);
  console.log(`Video enabled: ${!isVideoMuted.value}`);
};

// --- 6. Lifecycle Hooks ---
onMounted(() => {
  client.value = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
  console.log('Agora client initialized');
});

onUnmounted(() => {
  if (isJoined.value) {
    leave();
  }
});
</script>

<template>
  <div class="video-call-wrapper">
    <div class="header">
      <h1>Vue Video Call</h1>
      <p>Powered by Agora.io</p>
    </div>

    <div class="controls">
      <button @click="join" :disabled="isJoined">Join</button>
      <button @click="leave" :disabled="!isJoined">Leave</button>
      <button @click="toggleAudio" :disabled="!isJoined">{{ isAudioMuted ? 'Unmute Audio' : 'Mute Audio' }}</button>
      <button @click="toggleVideo" :disabled="!isJoined">{{ isVideoMuted ? 'Enable Video' : 'Disable Video' }}</button>
    </div>

    <div class="video-container">
      <!-- Local Video Player -->
      <div class="video-player-wrapper">
        <h2>My Video (UID: {{ localPlayerUid }})</h2>
        <div :id="`local-player-${localPlayerUid}`" class="video-player">
            <div v-if="isVideoMuted" class="video-muted-overlay">Video Disabled</div>
        </div>
      </div>

      <!-- Remote Video Players -->
      <div class="remote-users-container">
        <h2>Remote Users</h2>
        <div v-if="remoteUsers.length > 0" class="remote-players-grid">
            <div v-for="user in remoteUsers" :key="user.uid" class="video-player-wrapper">
              <div :id="`remote-player-${user.uid}`" class="video-player"></div>
              <p class="user-uid-label">Remote User ID: {{ user.uid }}</p>
            </div>
        </div>
        <div v-else class="no-remote-placeholder">
          <p>No other users in the channel</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Keeping styles the same, but adding a few for the new controls */
.video-call-wrapper { padding: 20px; font-family: sans-serif; text-align: center; max-width: 1200px; margin: auto; }
.header { margin-bottom: 20px; }
.controls { margin-bottom: 20px; display: flex; justify-content: center; gap: 10px; }
.controls button { padding: 10px 20px; font-size: 16px; cursor: pointer; border-radius: 5px; border: 1px solid #007bff; background-color: #007bff; color: white; transition: background-color 0.3s, border-color 0.3s; }
.controls button:hover:not(:disabled) { background-color: #0056b3; border-color: #0056b3; }
.controls button:disabled { background-color: #ccc; border-color: #ccc; cursor: not-allowed; }
.video-container { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; }
.video-player-wrapper { border: 1px solid #ccc; padding: 10px; border-radius: 8px; background-color: #f9f9f9; }
.remote-users-container { min-width: 500px; }
.remote-players-grid { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
.video-player { width: 480px; height: 360px; background-color: #000; border-radius: 4px; position: relative; } /* Added position relative */
.user-uid-label { position: absolute; bottom: 10px; left: 10px; background-color: rgba(0, 0, 0, 0.5); color: white; padding: 2px 5px; border-radius: 3px; font-size: 12px; }
.no-remote-placeholder { width: 480px; height: 360px; display: flex; align-items: center; justify-content: center; background-color: #f0f0f0; color: #888; border-radius: 4px; }
.video-muted-overlay { /* New style for disabled video */
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: #000;
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
}
</style>