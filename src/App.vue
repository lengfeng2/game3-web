<template>
  <div class="app-container">
    <MenuPage v-if="gameState === 'menu'" />
    <GamePage v-else-if="gameState === 'playing' || gameState === 'paused'" />
    <GameOverPage v-else-if="gameState === 'gameover'" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from './store'
import MenuPage from './components/MenuPage.vue'
import GamePage from './components/GamePage.vue'
import GameOverPage from './components/GameOverPage.vue'

const gameStore = useGameStore()
const gameState = computed(() => gameStore.gameState)
</script>

<style>
.app-container {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
}
</style>
