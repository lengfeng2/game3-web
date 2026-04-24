<template>
  <div class="menu-page">
    <div class="menu-container">
      <h1 class="game-title">切水果</h1>
      <p class="game-subtitle">Fruit Slicer</p>
      
      <div class="mode-selector">
        <div class="mode-item" :class="{ selected: selectedMode === 'classic' }" @click="selectMode('classic')">
          <span class="mode-icon">🍎</span>
          <span class="mode-name">经典模式</span>
          <span class="mode-desc">3条生命，切水果得积分，切到炸弹扣血</span>
        </div>
        
        <div class="mode-item" :class="{ selected: selectedMode === 'timed' }" @click="selectMode('timed')">
          <span class="mode-icon">⏱️</span>
          <span class="mode-name">限时模式</span>
          <span class="mode-desc">60秒内获得最高分数</span>
        </div>
        
        <div class="mode-item" :class="{ selected: selectedMode === 'challenge' }" @click="selectMode('challenge')">
          <span class="mode-icon">💀</span>
          <span class="mode-name">挑战模式</span>
          <span class="mode-desc">只有1条生命，挑战你的极限</span>
        </div>
        
        <div class="mode-item" :class="{ selected: selectedMode === 'endless' }" @click="selectMode('endless')">
          <span class="mode-icon">♾️</span>
          <span class="mode-name">无尽模式</span>
          <span class="mode-desc">无限挑战，直到生命耗尽</span>
        </div>
      </div>
      
      <button class="start-btn" @click="startGame">开始游戏</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore, type GameMode } from '../store'

const gameStore = useGameStore()
const selectedMode = ref<GameMode>('classic')

function selectMode(mode: GameMode) {
  selectedMode.value = mode
  gameStore.setGameMode(mode)
}

function startGame() {
  gameStore.setGameMode(selectedMode.value)
  gameStore.startGame()
}
</script>

<style scoped>
.menu-page {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background: radial-gradient(circle at center, #2d1b69 0%, #1a1a2e 100%);
}

.menu-container {
  text-align: center;
  padding: 40px;
}

.game-title {
  font-size: 72px;
  font-weight: bold;
  color: #ff6b6b;
  text-shadow: 0 0 20px rgba(255, 107, 107, 0.5), 0 4px 8px rgba(0, 0, 0, 0.3);
  margin-bottom: 10px;
}

.game-subtitle {
  font-size: 24px;
  color: #a8a8a8;
  margin-bottom: 50px;
}

.mode-selector {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 40px;
}

.mode-item {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px 30px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-align: left;
}

.mode-item:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 107, 107, 0.5);
  transform: translateX(10px);
}

.mode-item.selected {
  background: rgba(255, 107, 107, 0.2);
  border-color: #ff6b6b;
}

.mode-icon {
  font-size: 36px;
  width: 50px;
  text-align: center;
}

.mode-name {
  font-size: 20px;
  font-weight: bold;
  color: #fff;
  min-width: 120px;
}

.mode-desc {
  font-size: 14px;
  color: #a8a8a8;
  flex: 1;
}

.start-btn {
  padding: 18px 80px;
  font-size: 24px;
  font-weight: bold;
  color: #fff;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  border: none;
  border-radius: 50px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 10px 30px rgba(255, 107, 107, 0.3);
}

.start-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 15px 40px rgba(255, 107, 107, 0.4);
}

.start-btn:active {
  transform: translateY(0);
}
</style>
