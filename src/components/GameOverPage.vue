<template>
  <div class="gameover-page">
    <div class="gameover-container">
      <h1 class="gameover-title">游戏结束</h1>
      
      <div class="score-summary">
        <div class="final-score">
          <span class="label">最终得分</span>
          <span class="value">{{ gameStore.score }}</span>
        </div>
        
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-icon">🍎</span>
            <span class="stat-value">{{ gameStore.fruitsSliced }}</span>
            <span class="stat-label">切开水果</span>
          </div>
          
          <div class="stat-item">
            <span class="stat-icon">💥</span>
            <span class="stat-value">{{ gameStore.bombsHit }}</span>
            <span class="stat-label">切到炸弹</span>
          </div>
          
          <div class="stat-item">
            <span class="stat-icon">🔥</span>
            <span class="stat-value">{{ gameStore.maxCombo }}x</span>
            <span class="stat-label">最高连击</span>
          </div>
        </div>
      </div>
      
      <div class="action-buttons">
        <button class="replay-btn" @click="replayGame">再来一局</button>
        <button class="menu-btn" @click="backToMenu">返回菜单</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useGameStore } from '../store'

const gameStore = useGameStore()

function replayGame() {
  gameStore.startGame()
}

function backToMenu() {
  gameStore.reset()
}
</script>

<style scoped>
.gameover-page {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background: radial-gradient(circle at center, #2d1b69 0%, #1a1a2e 100%);
}

.gameover-container {
  text-align: center;
  padding: 40px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  border: 2px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  min-width: 400px;
}

.gameover-title {
  font-size: 48px;
  font-weight: bold;
  color: #ff6b6b;
  text-shadow: 0 0 20px rgba(255, 107, 107, 0.5);
  margin-bottom: 30px;
}

.score-summary {
  margin-bottom: 40px;
}

.final-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 30px;
  padding: 20px;
  background: rgba(255, 107, 107, 0.1);
  border-radius: 15px;
}

.final-score .label {
  font-size: 16px;
  color: #a8a8a8;
  margin-bottom: 10px;
}

.final-score .value {
  font-size: 64px;
  font-weight: bold;
  color: #fff;
  text-shadow: 0 0 20px rgba(255, 255, 255, 0.3);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 10px;
  transition: all 0.3s;
}

.stat-item:hover {
  background: rgba(255, 255, 255, 0.08);
  transform: translateY(-3px);
}

.stat-icon {
  font-size: 32px;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 12px;
  color: #a8a8a8;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.replay-btn,
.menu-btn {
  padding: 15px 40px;
  font-size: 18px;
  font-weight: bold;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
}

.replay-btn {
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: #fff;
  box-shadow: 0 10px 30px rgba(255, 107, 107, 0.3);
}

.replay-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 40px rgba(255, 107, 107, 0.4);
}

.menu-btn {
  background: rgba(255, 255, 255, 0.1);
  color: #a8a8a8;
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.menu-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  transform: translateY(-2px);
}
</style>
