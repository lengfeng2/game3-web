import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type GameMode = 'classic' | 'timed' | 'challenge' | 'endless'
export type GameState = 'menu' | 'playing' | 'paused' | 'gameover'

export const useGameStore = defineStore('game', () => {
  const gameMode = ref<GameMode>('classic')
  const gameState = ref<GameState>('menu')
  
  const score = ref(0)
  const combo = ref(0)
  const maxCombo = ref(0)
  const lives = ref(3)
  const timeLeft = ref(60)
  const fruitsSliced = ref(0)
  const bombsHit = ref(0)
  
  const isGameOver = computed(() => {
    if (gameMode.value === 'classic' || gameMode.value === 'endless') {
      return lives.value <= 0
    }
    if (gameMode.value === 'timed') {
      return timeLeft.value <= 0
    }
    if (gameMode.value === 'challenge') {
      return lives.value <= 0
    }
    return false
  })

  function setGameMode(mode: GameMode) {
    gameMode.value = mode
  }

  function setGameState(state: GameState) {
    gameState.value = state
  }

  function startGame() {
    score.value = 0
    combo.value = 0
    maxCombo.value = 0
    fruitsSliced.value = 0
    bombsHit.value = 0
    
    if (gameMode.value === 'classic') {
      lives.value = 3
    } else if (gameMode.value === 'timed') {
      timeLeft.value = 60
      lives.value = 999
    } else if (gameMode.value === 'challenge') {
      lives.value = 1
    } else if (gameMode.value === 'endless') {
      lives.value = 3
    }
    
    gameState.value = 'playing'
  }

  function pauseGame() {
    if (gameState.value === 'playing') {
      gameState.value = 'paused'
    }
  }

  function resumeGame() {
    if (gameState.value === 'paused') {
      gameState.value = 'playing'
    }
  }

  function endGame() {
    gameState.value = 'gameover'
  }

  function addScore(points: number) {
    score.value += points * Math.max(1, combo.value)
  }

  function incrementCombo() {
    combo.value++
    if (combo.value > maxCombo.value) {
      maxCombo.value = combo.value
    }
  }

  function resetCombo() {
    combo.value = 0
  }

  function loseLife() {
    if (lives.value > 0) {
      lives.value--
    }
  }

  function incrementFruitsSliced() {
    fruitsSliced.value++
  }

  function incrementBombsHit() {
    bombsHit.value++
  }

  function decreaseTime() {
    if (timeLeft.value > 0) {
      timeLeft.value--
    }
  }

  function reset() {
    score.value = 0
    combo.value = 0
    maxCombo.value = 0
    lives.value = 3
    timeLeft.value = 60
    fruitsSliced.value = 0
    bombsHit.value = 0
    gameState.value = 'menu'
  }

  return {
    gameMode,
    gameState,
    score,
    combo,
    maxCombo,
    lives,
    timeLeft,
    fruitsSliced,
    bombsHit,
    isGameOver,
    setGameMode,
    setGameState,
    startGame,
    pauseGame,
    resumeGame,
    endGame,
    addScore,
    incrementCombo,
    resetCombo,
    loseLife,
    incrementFruitsSliced,
    incrementBombsHit,
    decreaseTime,
    reset
  }
})
