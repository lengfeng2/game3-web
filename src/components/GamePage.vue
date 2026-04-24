<template>
  <div class="game-page">
    <div ref="gameContainer" class="game-container"></div>
    
    <div class="game-ui">
      <div class="score-panel">
        <div class="score-item">
          <span class="label">分数</span>
          <span class="value">{{ gameStore.score }}</span>
        </div>
        <div class="score-item" v-if="gameStore.combo > 1">
          <span class="label">连击</span>
          <span class="value combo">{{ gameStore.combo }}x</span>
        </div>
        <div class="score-item" v-if="gameStore.gameMode === 'timed'">
          <span class="label">时间</span>
          <span class="value">{{ gameStore.timeLeft }}s</span>
        </div>
        <div class="score-item" v-else>
          <span class="label">生命</span>
          <div class="lives">
            <span v-for="i in 3" :key="i" class="heart" :class="{ empty: i > gameStore.lives }">❤️</span>
          </div>
        </div>
      </div>
      
      <button class="pause-btn" @click="togglePause">⏸️</button>
    </div>
    
    <div class="combo-popup" v-if="showComboPopup && currentCombo > 2">
      <span class="combo-text">{{ currentCombo }}x</span>
      <span class="combo-label">连击!</span>
    </div>
    
    <div class="pause-overlay" v-if="gameStore.gameState === 'paused'">
      <div class="pause-menu">
        <h2>游戏暂停</h2>
        <div class="pause-buttons">
          <button class="resume-btn" @click="resumeGame">继续游戏</button>
          <button class="quit-btn" @click="quitGame">退出游戏</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Application, Container, Graphics, Text, TextStyle, Sprite, Texture, FillStyle } from 'pixi.js'
import { useGameStore } from '../store'

const gameStore = useGameStore()
const gameContainer = ref<HTMLDivElement | null>(null)

let app: Application | null = null
let gameContainerPixi: Container | null = null
let fruits: Container | null = null
let effects: Container | null = null
let sliceTrail: Graphics | null = null

let isPointerDown = false
let pointerStartX = 0
let pointerStartY = 0
let pointerX = 0
let pointerY = 0
let lastPointerX = 0
let lastPointerY = 0
let trailPoints: { x: number; y: number; time: number }[] = []

let animationFrameId: number | null = null
let spawnTimer: number = 0
let spawnInterval: number = 1500
let comboTimer: number = 0
let comboTimeout: number = 1500
let timerInterval: number | null = null

const showComboPopup = ref(false)
const currentCombo = ref(0)
let comboPopupTimer: number | null = null

let audioContext: AudioContext | null = null

interface GameFruit {
  sprite: Sprite
  velocityX: number
  velocityY: number
  rotationSpeed: number
  isBomb: boolean
  isSliced: boolean
  color: number
  leftHalf: Sprite | null
  rightHalf: Sprite | null
}

let activeFruits: GameFruit[] = []

const fruitColors = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43, 0xff6f91]
const bombColor = 0x2c3e50

function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume()
  }
}

function playSliceSound() {
  if (!audioContext) return
  
  const oscillator = audioContext.createOscillator()
  const gainNode = audioContext.createGain()
  
  oscillator.connect(gainNode)
  gainNode.connect(audioContext.destination)
  
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1)
  
  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)
  
  oscillator.start(audioContext.currentTime)
  oscillator.stop(audioContext.currentTime + 0.15)
}

function playBombSound() {
  if (!audioContext) return
  
  const oscillator = audioContext.createOscillator()
  const gainNode = audioContext.createGain()
  
  oscillator.connect(gainNode)
  gainNode.connect(audioContext.destination)
  
  oscillator.type = 'sawtooth'
  oscillator.frequency.setValueAtTime(150, audioContext.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(30, audioContext.currentTime + 0.3)
  
  gainNode.gain.setValueAtTime(0.4, audioContext.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4)
  
  oscillator.start(audioContext.currentTime)
  oscillator.stop(audioContext.currentTime + 0.4)
}

function playComboSound(combo: number) {
  if (!audioContext) return
  
  const oscillator = audioContext.createOscillator()
  const gainNode = audioContext.createGain()
  
  oscillator.connect(gainNode)
  gainNode.connect(audioContext.destination)
  
  oscillator.type = 'sine'
  const baseFreq = 400 + Math.min(combo * 50, 400)
  oscillator.frequency.setValueAtTime(baseFreq, audioContext.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, audioContext.currentTime + 0.05)
  
  gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
  
  oscillator.start(audioContext.currentTime)
  oscillator.stop(audioContext.currentTime + 0.1)
}

function createFruitTexture(color: number): Texture {
  const graphics = new Graphics()
  graphics.circle(50, 50, 45).fill(color)
  graphics.ellipse(50, 15, 15, 10).fill(0x27ae60)
  return app?.renderer.generateTexture(graphics) || Texture.EMPTY
}

function createBombTexture(): Texture {
  const graphics = new Graphics()
  graphics.circle(50, 50, 45).fill(bombColor)
  graphics.rect(45, 5, 10, 20).fill(0xf39c12)
  graphics.circle(50, 5, 8).fill(0xe74c3c)
  return app?.renderer.generateTexture(graphics) || Texture.EMPTY
}

function createHalfFruitTexture(color: number, isLeft: boolean): Texture {
  const graphics = new Graphics()
  
  if (isLeft) {
    graphics.arc(50, 50, 45, Math.PI / 2, -Math.PI / 2).fill(color)
  } else {
    graphics.arc(50, 50, 45, -Math.PI / 2, Math.PI / 2).fill(color)
  }
  
  graphics.ellipse(50, 15, 15, 10).fill(0x27ae60)
  
  return app?.renderer.generateTexture(graphics) || Texture.EMPTY
}

async function initGame() {
  if (!gameContainer.value) return
  
  app = new Application()
  await app.init({
    width: gameContainer.value.clientWidth,
    height: gameContainer.value.clientHeight,
    background: 0x1a1a2e,
    antialias: true,
    resolution: window.devicePixelRatio || 1
  })
  
  gameContainer.value.appendChild(app.canvas as unknown as HTMLCanvasElement)
  
  gameContainerPixi = new Container()
  app.stage.addChild(gameContainerPixi)
  
  fruits = new Container()
  gameContainerPixi.addChild(fruits)
  
  effects = new Container()
  gameContainerPixi.addChild(effects)
  
  sliceTrail = new Graphics()
  gameContainerPixi.addChild(sliceTrail)
  
  setupEventListeners()
}

function setupEventListeners() {
  if (!app) return
  
  const onPointerDown = (e: Event) => {
    if (gameStore.gameState !== 'playing') return
    
    initAudio()
    
    isPointerDown = true
    
    const pointerEvent = e as PointerEvent | TouchEvent
    if ('touches' in pointerEvent) {
      pointerStartX = pointerEvent.touches[0].clientX
      pointerStartY = pointerEvent.touches[0].clientY
    } else {
      pointerStartX = (pointerEvent as PointerEvent).clientX
      pointerStartY = (pointerEvent as PointerEvent).clientY
    }
    
    lastPointerX = pointerStartX
    lastPointerY = pointerStartY
    pointerX = pointerStartX
    pointerY = pointerStartY
    trailPoints = []
  }
  
  const onPointerMove = (e: Event) => {
    if (gameStore.gameState !== 'playing') return
    
    const pointerEvent = e as PointerEvent | TouchEvent
    if ('touches' in pointerEvent) {
      pointerX = pointerEvent.touches[0].clientX
      pointerY = pointerEvent.touches[0].clientY
    } else {
      pointerX = (pointerEvent as PointerEvent).clientX
      pointerY = (pointerEvent as PointerEvent).clientY
    }
    
    if (isPointerDown) {
      trailPoints.push({ x: pointerX, y: pointerY, time: Date.now() })
      checkCollisions()
    }
    
    lastPointerX = pointerX
    lastPointerY = pointerY
  }
  
  const onPointerUp = () => {
    isPointerDown = false
    trailPoints = []
    if (sliceTrail) {
      sliceTrail.clear()
    }
  }
  
  app.canvas.addEventListener('mousedown', onPointerDown)
  app.canvas.addEventListener('mousemove', onPointerMove)
  app.canvas.addEventListener('mouseup', onPointerUp)
  app.canvas.addEventListener('mouseleave', onPointerUp)
  
  app.canvas.addEventListener('touchstart', onPointerDown, { passive: false })
  app.canvas.addEventListener('touchmove', onPointerMove, { passive: false })
  app.canvas.addEventListener('touchend', onPointerUp)
}

function spawnFruit() {
  if (!app || !fruits) return
  
  const isBomb = Math.random() < 0.15
  const color = isBomb ? bombColor : fruitColors[Math.floor(Math.random() * fruitColors.length)]
  
  let texture: Texture
  if (isBomb) {
    texture = createBombTexture()
  } else {
    texture = createFruitTexture(color)
  }
  
  const sprite = new Sprite(texture)
  sprite.anchor.set(0.5)
  sprite.width = 80
  sprite.height = 80
  
  const startX = Math.random() * (app.screen.width - 100) + 50
  const startY = app.screen.height + 50
  
  sprite.x = startX
  sprite.y = startY
  
  const velocityX = (Math.random() - 0.5) * 4
  const velocityY = -(Math.random() * 8 + 12)
  const rotationSpeed = (Math.random() - 0.5) * 0.05
  
  fruits.addChild(sprite)
  
  const gameFruit: GameFruit = {
    sprite,
    velocityX,
    velocityY,
    rotationSpeed,
    isBomb,
    isSliced: false,
    color,
    leftHalf: null,
    rightHalf: null
  }
  
  activeFruits.push(gameFruit)
}

function checkCollisions() {
  if (!isPointerDown) return
  
  const dx = pointerX - lastPointerX
  const dy = pointerY - lastPointerY
  const distance = Math.sqrt(dx * dx + dy * dy)
  
  if (distance < 5) return
  
  for (const fruit of activeFruits) {
    if (fruit.isSliced) continue
    
    const sprite = fruit.sprite
    const fruitX = sprite.x
    const fruitY = sprite.y
    const fruitRadius = sprite.width / 2
    
    const sliceAngle = Math.atan2(dy, dx)
    
    if (lineCircleIntersect(
      lastPointerX, lastPointerY,
      pointerX, pointerY,
      fruitX, fruitY, fruitRadius
    )) {
      sliceFruit(fruit, sliceAngle)
    }
  }
}

function lineCircleIntersect(
  x1: number, y1: number,
  x2: number, y2: number,
  cx: number, cy: number, r: number
): boolean {
  const dx = x2 - x1
  const dy = y2 - y1
  const fx = x1 - cx
  const fy = y1 - cy
  
  const a = dx * dx + dy * dy
  const b = 2 * (fx * dx + fy * dy)
  const c = fx * fx + fy * fy - r * r
  
  let discriminant = b * b - 4 * a * c
  
  if (discriminant < 0) return false
  
  discriminant = Math.sqrt(discriminant)
  const t1 = (-b - discriminant) / (2 * a)
  const t2 = (-b + discriminant) / (2 * a)
  
  return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1)
}

function showComboEffect(combo: number, x: number, y: number) {
  currentCombo.value = combo
  showComboPopup.value = true
  
  if (comboPopupTimer) {
    clearTimeout(comboPopupTimer)
  }
  
  comboPopupTimer = window.setTimeout(() => {
    showComboPopup.value = false
  }, 800)
}

function sliceFruit(fruit: GameFruit, sliceAngle: number) {
  if (fruit.isSliced) return
  
  fruit.isSliced = true
  
  const fruitX = fruit.sprite.x
  const fruitY = fruit.sprite.y
  
  if (fruit.isBomb) {
    gameStore.incrementBombsHit()
    gameStore.loseLife()
    gameStore.resetCombo()
    createExplosionEffect(fruitX, fruitY)
    playBombSound()
  } else {
    gameStore.incrementFruitsSliced()
    gameStore.incrementCombo()
    
    const currentComboValue = gameStore.combo
    const baseScore = 10
    const comboMultiplier = Math.max(1, currentComboValue)
    gameStore.addScore(baseScore * comboMultiplier)
    
    createSliceEffect(fruitX, fruitY)
    createSlicedHalves(fruit, sliceAngle)
    
    playSliceSound()
    
    if (currentComboValue > 2) {
      showComboEffect(currentComboValue, fruitX, fruitY)
      playComboSound(currentComboValue)
    }
    
    comboTimer = 0
  }
  
  if (fruits) {
    fruits.removeChild(fruit.sprite)
  }
  fruit.sprite.destroy()
}

function createSlicedHalves(fruit: GameFruit, sliceAngle: number) {
  if (!app || !effects) return
  
  const leftTexture = createHalfFruitTexture(fruit.color, true)
  const rightTexture = createHalfFruitTexture(fruit.color, false)
  
  const leftHalf = new Sprite(leftTexture)
  const rightHalf = new Sprite(rightTexture)
  
  leftHalf.anchor.set(0.5)
  rightHalf.anchor.set(0.5)
  leftHalf.width = 40
  leftHalf.height = 80
  rightHalf.width = 40
  rightHalf.height = 80
  
  const x = fruit.sprite.x
  const y = fruit.sprite.y
  
  leftHalf.x = x - 20
  leftHalf.y = y
  rightHalf.x = x + 20
  rightHalf.y = y
  
  leftHalf.rotation = sliceAngle - Math.PI / 6
  rightHalf.rotation = sliceAngle + Math.PI / 6
  
  effects.addChild(leftHalf)
  effects.addChild(rightHalf)
  
  fruit.leftHalf = leftHalf
  fruit.rightHalf = rightHalf
  
  const leftVelocityX = fruit.velocityX - 3 * Math.cos(sliceAngle + Math.PI / 2)
  const leftVelocityY = fruit.velocityY + 2
  const rightVelocityX = fruit.velocityX + 3 * Math.cos(sliceAngle + Math.PI / 2)
  const rightVelocityY = fruit.velocityY + 2
  
  const startTime = Date.now()
  
  const animateHalves = () => {
    const elapsed = Date.now() - startTime
    
    if (elapsed > 1000) {
      if (effects) {
        effects.removeChild(leftHalf)
        effects.removeChild(rightHalf)
      }
      leftHalf.destroy()
      rightHalf.destroy()
      return
    }
    
    leftHalf.x += leftVelocityX
    leftHalf.y += leftVelocityY
    leftHalf.rotation += 0.05
    leftHalf.alpha = 1 - elapsed / 1000
    
    rightHalf.x += rightVelocityX
    rightHalf.y += rightVelocityY
    rightHalf.rotation -= 0.05
    rightHalf.alpha = 1 - elapsed / 1000
    
    requestAnimationFrame(animateHalves)
  }
  
  animateHalves()
}

function createSliceEffect(x: number, y: number) {
  if (!app || !effects) return
  
  const particleCount = 12
  
  for (let i = 0; i < particleCount; i++) {
    const graphics = new Graphics()
    const colors = [0xff6b6b, 0xffd93d, 0xffffff]
    const color = colors[Math.floor(Math.random() * colors.length)]
    const radius = Math.random() * 4 + 2
    graphics.circle(0, 0, radius).fill(color).alpha = 0.9
    
    const particle = new Sprite(app.renderer.generateTexture(graphics))
    particle.anchor.set(0.5)
    particle.x = x
    particle.y = y
    
    const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.3
    const speed = Math.random() * 5 + 3
    const velocityX = Math.cos(angle) * speed
    const velocityY = Math.sin(angle) * speed
    
    effects.addChild(particle)
    
    const startTime = Date.now()
    
    const animateParticle = () => {
      const elapsed = Date.now() - startTime
      
      if (elapsed > 600) {
        if (effects) {
          effects.removeChild(particle)
        }
        particle.destroy()
        return
      }
      
      particle.x += velocityX
      particle.y += velocityY + 0.3
      particle.alpha = 1 - elapsed / 600
      particle.scale.set(1 + elapsed / 800)
      
      requestAnimationFrame(animateParticle)
    }
    
    animateParticle()
  }
}

function createExplosionEffect(x: number, y: number) {
  if (!app || !effects) return
  
  const particleCount = 30
  
  for (let i = 0; i < particleCount; i++) {
    const graphics = new Graphics()
    const colors = [0xff4444, 0xffaa00, 0xffffff, 0x666666, 0xff0000]
    const radius = Math.random() * 12 + 5
    graphics.circle(0, 0, radius).fill(colors[Math.floor(Math.random() * colors.length)]).alpha = 0.95
    
    const particle = new Sprite(app.renderer.generateTexture(graphics))
    particle.anchor.set(0.5)
    particle.x = x
    particle.y = y
    
    const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.5
    const speed = Math.random() * 10 + 5
    const velocityX = Math.cos(angle) * speed
    const velocityY = Math.sin(angle) * speed
    
    effects.addChild(particle)
    
    const startTime = Date.now()
    
    const animateParticle = () => {
      const elapsed = Date.now() - startTime
      
      if (elapsed > 1000) {
        if (effects) {
          effects.removeChild(particle)
        }
        particle.destroy()
        return
      }
      
      particle.x += velocityX
      particle.y += velocityY + 0.8
      particle.alpha = 1 - elapsed / 1000
      particle.scale.set(1 + elapsed / 500)
      
      requestAnimationFrame(animateParticle)
    }
    
    animateParticle()
  }
}

function updateTrail() {
  if (!sliceTrail || !isPointerDown) return
  
  sliceTrail.clear()
  
  const now = Date.now()
  trailPoints = trailPoints.filter(p => now - p.time < 100)
  
  if (trailPoints.length < 2) return
  
  const points = trailPoints.map(p => ({ x: p.x, y: p.y }))
  sliceTrail.poly(points).stroke({ width: 4, color: 0xffffff, alpha: 0.8 })
}

function gameLoop() {
  if (gameStore.gameState !== 'playing') {
    animationFrameId = requestAnimationFrame(gameLoop)
    return
  }
  
  if (!app) {
    animationFrameId = requestAnimationFrame(gameLoop)
    return
  }
  
  spawnTimer += 16
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0
    const fruitCount = Math.random() < 0.3 ? 2 : 1
    for (let i = 0; i < fruitCount; i++) {
      spawnFruit()
    }
  }
  
  comboTimer += 16
  if (comboTimer >= comboTimeout) {
    gameStore.resetCombo()
    comboTimer = 0
  }
  
  for (let i = activeFruits.length - 1; i >= 0; i--) {
    const fruit = activeFruits[i]
    
    if (fruit.isSliced) continue
    
    fruit.sprite.x += fruit.velocityX
    fruit.sprite.y += fruit.velocityY
    fruit.sprite.rotation += fruit.rotationSpeed
    
    fruit.velocityY += 0.3
    
    if (fruit.sprite.y > app.screen.height + 100) {
      if (!fruit.isBomb) {
        gameStore.resetCombo()
      }
      
      if (fruits) {
        fruits.removeChild(fruit.sprite)
      }
      fruit.sprite.destroy()
      activeFruits.splice(i, 1)
    }
  }
  
  updateTrail()
  
  animationFrameId = requestAnimationFrame(gameLoop)
}

function togglePause() {
  if (gameStore.gameState === 'playing') {
    gameStore.pauseGame()
  } else if (gameStore.gameState === 'paused') {
    gameStore.resumeGame()
  }
}

function resumeGame() {
  gameStore.resumeGame()
}

function quitGame() {
  gameStore.endGame()
}

function startTimer() {
  if (gameStore.gameMode === 'timed') {
    timerInterval = window.setInterval(() => {
      if (gameStore.gameState === 'playing') {
        gameStore.decreaseTime()
        if (gameStore.timeLeft <= 0) {
          gameStore.endGame()
        }
      }
    }, 1000)
  }
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
}

watch(
  () => gameStore.gameState,
  (newState) => {
    if (newState === 'gameover') {
      cleanup()
    }
  }
)

watch(
  () => gameStore.isGameOver,
  (isOver) => {
    if (isOver && gameStore.gameState === 'playing') {
      gameStore.endGame()
    }
  }
)

function cleanup() {
  stopTimer()
  
  if (comboPopupTimer) {
    clearTimeout(comboPopupTimer)
    comboPopupTimer = null
  }
  
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  
  for (const fruit of activeFruits) {
    if (fruit.sprite && fruit.sprite.parent) {
      fruit.sprite.parent.removeChild(fruit.sprite)
    }
    if (fruit.sprite) {
      fruit.sprite.destroy()
    }
  }
  activeFruits = []
}

onMounted(async () => {
  await initGame()
  gameLoop()
  startTimer()
})

onUnmounted(() => {
  cleanup()
  
  if (app) {
    app.destroy(true)
    app = null
  }
  
  if (audioContext) {
    audioContext.close()
    audioContext = null
  }
})
</script>

<style scoped>
.game-page {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.game-container {
  width: 100%;
  height: 100%;
}

.game-ui {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
}

.score-panel {
  display: flex;
  gap: 30px;
  background: rgba(0, 0, 0, 0.5);
  padding: 15px 25px;
  border-radius: 15px;
  backdrop-filter: blur(10px);
}

.score-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.label {
  font-size: 12px;
  color: #a8a8a8;
  margin-bottom: 5px;
}

.value {
  font-size: 28px;
  font-weight: bold;
  color: #fff;
}

.value.combo {
  color: #ff6b6b;
  text-shadow: 0 0 10px rgba(255, 107, 107, 0.5);
}

.lives {
  display: flex;
  gap: 5px;
}

.heart {
  font-size: 24px;
  opacity: 1;
  transition: opacity 0.3s;
}

.heart.empty {
  opacity: 0.3;
}

.pause-btn {
  pointer-events: all;
  width: 50px;
  height: 50px;
  font-size: 24px;
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  justify-content: center;
  align-items: center;
}

.pause-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

.combo-popup {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 50;
  animation: comboPopup 0.8s ease-out forwards;
}

.combo-text {
  font-size: 72px;
  font-weight: bold;
  color: #ff6b6b;
  text-shadow: 0 0 20px rgba(255, 107, 107, 0.8), 0 4px 8px rgba(0, 0, 0, 0.5);
  display: block;
}

.combo-label {
  font-size: 28px;
  color: #ffd93d;
  text-shadow: 0 0 10px rgba(255, 217, 61, 0.6);
  display: block;
}

@keyframes comboPopup {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
  20% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.2);
  }
  40% {
    transform: translate(-50%, -50%) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -70%) scale(1.3);
  }
}

.pause-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.pause-menu {
  text-align: center;
  padding: 40px;
  background: rgba(26, 26, 46, 0.95);
  border-radius: 20px;
  border: 2px solid rgba(255, 255, 255, 0.1);
}

.pause-menu h2 {
  font-size: 36px;
  color: #fff;
  margin-bottom: 30px;
}

.pause-buttons {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.resume-btn,
.quit-btn {
  padding: 15px 40px;
  font-size: 18px;
  font-weight: bold;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
}

.resume-btn {
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e8e 100%);
  color: #fff;
}

.resume-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 20px rgba(255, 107, 107, 0.4);
}

.quit-btn {
  background: rgba(255, 255, 255, 0.1);
  color: #a8a8a8;
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.quit-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}
</style>
