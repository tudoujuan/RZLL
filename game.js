// 游戏核心引擎
class Game {
    constructor() {
        // 画布设置
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
        
        // 游戏状态
        this.gameState = 'start'; // start, playing, gameOver, levelComplete
        this.currentLevel = 1;
        this.maxLevel = 3;
        
        // 游戏对象
        this.player = null;
        this.enemies = [];
        this.coins = [];
        this.obstacles = [];
        this.particles = [];
        this.floatingTexts = [];
        
        // 相机/视口
        this.camera = { x: 0, y: 0 };
        
        // 关卡数据
        this.levelData = null;
        this.levelLength = 0;
        
        // 输入控制
        this.input = {
            left: false,
            right: false,
            up: false,
            down: false,
            jump: false,
            attack: false,
            skill1: false,
            skill2: false,
            skill3: false
        };
        
        // 虚拟摇杆
        this.joystick = {
            active: false,
            startX: 0,
            startY: 0,
            currentX: 0,
            currentY: 0,
            angle: 0,
            distance: 0
        };
        
        // 性能优化
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // 初始化
        this.setupEventListeners();
        this.gameLoop = this.gameLoop.bind(this);
        requestAnimationFrame(this.gameLoop);
    }
    
    setupCanvas() {
        // 设置画布尺寸
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        // 确保像素清晰
        this.ctx.imageSmoothingEnabled = false;
    }
    
    setupEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // 虚拟摇杆事件
        const joystickBase = document.getElementById('joystickBase');
        const joystickHandle = document.getElementById('joystickHandle');
        
        // 触摸事件
        joystickBase.addEventListener('touchstart', (e) => this.handleJoystickStart(e));
        joystickBase.addEventListener('touchmove', (e) => this.handleJoystickMove(e));
        joystickBase.addEventListener('touchend', (e) => this.handleJoystickEnd(e));
        
        // 鼠标事件（用于桌面测试）
        joystickBase.addEventListener('mousedown', (e) => this.handleJoystickStart(e));
        joystickBase.addEventListener('mousemove', (e) => this.handleJoystickMove(e));
        joystickBase.addEventListener('mouseup', (e) => this.handleJoystickEnd(e));
        joystickBase.addEventListener('mouseleave', (e) => this.handleJoystickEnd(e));
        
        // 按钮事件
        document.getElementById('jumpBtn').addEventListener('click', () => this.handleButtonClick('jump'));
        document.getElementById('attackBtn').addEventListener('click', () => this.handleButtonClick('attack'));
        document.getElementById('skill1').addEventListener('click', () => this.handleButtonClick('skill1'));
        document.getElementById('skill2').addEventListener('click', () => this.handleButtonClick('skill2'));
        document.getElementById('skill3').addEventListener('click', () => this.handleButtonClick('skill3'));
        
        // 开始/重启按钮
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('nextLevelBtn').addEventListener('click', () => this.nextLevel());
    }
    
    handleKeyDown(e) {
        if (this.gameState !== 'playing') return;
        
        switch(e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                this.input.left = true;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.input.right = true;
                break;
            case 'ArrowUp':
            case 'KeyW':
                this.input.up = true;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.input.down = true;
                break;
            case 'Space':
                this.input.jump = true;
                e.preventDefault();
                break;
            case 'KeyJ':
                this.input.attack = true;
                break;
            case 'Digit1':
                this.input.skill1 = true;
                break;
            case 'Digit2':
                this.input.skill2 = true;
                break;
            case 'Digit3':
                this.input.skill3 = true;
                break;
        }
    }
    
    handleKeyUp(e) {
        switch(e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                this.input.left = false;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.input.right = false;
                break;
            case 'ArrowUp':
            case 'KeyW':
                this.input.up = false;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.input.down = false;
                break;
            case 'Space':
                this.input.jump = false;
                break;
            case 'KeyJ':
                this.input.attack = false;
                break;
            case 'Digit1':
                this.input.skill1 = false;
                break;
            case 'Digit2':
                this.input.skill2 = false;
                break;
            case 'Digit3':
                this.input.skill3 = false;
                break;
        }
    }
    
    handleJoystickStart(e) {
        e.preventDefault();
        this.joystick.active = true;
        
        const rect = document.getElementById('joystickBase').getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        this.joystick.startX = rect.left + rect.width / 2;
        this.joystick.startY = rect.top + rect.height / 2;
    }
    
    handleJoystickMove(e) {
        if (!this.joystick.active) return;
        e.preventDefault();
        
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        this.joystick.currentX = clientX;
        this.joystick.currentY = clientY;
        
        // 计算角度和距离
        const dx = this.joystick.currentX - this.joystick.startX;
        const dy = this.joystick.currentY - this.joystick.startY;
        
        this.joystick.angle = Math.atan2(dy, dx);
        this.joystick.distance = Math.min(Math.sqrt(dx * dx + dy * dy), 30);
        
        // 更新手柄位置
        const handle = document.getElementById('joystickHandle');
        const maxDistance = 35;
        const distance = Math.min(this.joystick.distance, maxDistance);
        const x = Math.cos(this.joystick.angle) * distance;
        const y = Math.sin(this.joystick.angle) * distance;
        
        handle.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
        
        // 更新输入状态
        this.updateJoystickInput();
    }
    
    handleJoystickEnd(e) {
        e.preventDefault();
        this.joystick.active = false;
        this.joystick.distance = 0;
        
        // 重置手柄位置
        const handle = document.getElementById('joystickHandle');
        handle.style.transform = 'translate(-50%, -50%)';
        
        // 重置输入状态
        this.input.left = false;
        this.input.right = false;
        this.input.up = false;
        this.input.down = false;
    }
    
    updateJoystickInput() {
        if (!this.joystick.active || this.joystick.distance < 10) {
            this.input.left = false;
            this.input.right = false;
            this.input.up = false;
            this.input.down = false;
            return;
        }
        
        const deadzone = 10;
        const angle = this.joystick.angle;
        const distance = this.joystick.distance;
        
        // 检测方向
        if (distance > deadzone) {
            // 左右方向
            if (Math.cos(angle) > 0.3) {
                this.input.right = true;
                this.input.left = false;
            } else if (Math.cos(angle) < -0.3) {
                this.input.left = true;
                this.input.right = false;
            } else {
                this.input.left = false;
                this.input.right = false;
            }
            
            // 上下方向
            if (Math.sin(angle) > 0.3) {
                this.input.down = true;
                this.input.up = false;
            } else if (Math.sin(angle) < -0.3) {
                this.input.up = true;
                this.input.down = false;
            } else {
                this.input.up = false;
                this.input.down = false;
            }
        }
    }
    
    handleButtonClick(button) {
        if (this.gameState !== 'playing') return;
        
        switch(button) {
            case 'jump':
                this.player.jump();
                break;
            case 'attack':
                this.player.attack();
                break;
            case 'skill1':
                this.player.useSkill(1);
                break;
            case 'skill2':
                this.player.useSkill(2);
                break;
            case 'skill3':
                this.player.useSkill(3);
                break;
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.currentLevel = 1;
        
        // 隐藏开始界面
        document.getElementById('startScreen').style.display = 'none';
        
        // 初始化关卡
        this.loadLevel(this.currentLevel);
    }
    
    restartGame() {
        // 隐藏游戏结束界面
        document.getElementById('gameOverScreen').style.display = 'none';
        
        // 重新开始
        this.startGame();
    }
    
    nextLevel() {
        // 隐藏关卡完成界面
        document.getElementById('levelCompleteScreen').style.display = 'none';
        
        // 增加关卡
        this.currentLevel++;
        
        if (this.currentLevel > this.maxLevel) {
            // 游戏胜利，可以显示胜利界面
            this.currentLevel = 1;
            this.startGame();
        } else {
            // 加载下一关
            this.loadLevel(this.currentLevel);
        }
    }
    
    loadLevel(level) {
        // 重置游戏对象
        this.enemies = [];
        this.coins = [];
        this.obstacles = [];
        this.particles = [];
        this.floatingTexts = [];
        
        // 重置相机
        this.camera.x = 0;
        this.camera.y = 0;
        
        // 加载关卡数据
        this.levelData = this.generateLevelData(level);
        this.levelLength = this.levelData.length;
        
        // 创建玩家
        this.player = new Player(100, 400, this);
        
        // 生成关卡元素
        this.generateLevelElements();
        
        // 更新UI
        this.updateUI();
    }
    
    generateLevelData(level) {
        // 根据关卡难度生成不同的数据
        const baseLength = 3000;
        const levelMultiplier = 1 + (level - 1) * 0.5;
        const length = baseLength * levelMultiplier;
        
        return {
            length: length,
            enemies: Math.floor(5 * levelMultiplier),
            coins: Math.floor(20 * levelMultiplier),
            obstacles: Math.floor(10 * levelMultiplier),
            difficulty: level
        };
    }
    
    generateLevelElements() {
        const levelData = this.levelData;
        
        // 生成敌人
        for (let i = 0; i < levelData.enemies; i++) {
            const x = 300 + i * (levelData.length / levelData.enemies) + Math.random() * 200;
            const y = 400;
            const type = Math.random() < 0.7 ? 'normal' : 'strong';
            this.enemies.push(new Enemy(x, y, type, this));
        }
        
        // 生成金币
        for (let i = 0; i < levelData.coins; i++) {
            const x = 200 + Math.random() * (levelData.length - 400);
            const y = 300 + Math.random() * 150;
            this.coins.push(new Coin(x, y));
        }
        
        // 生成障碍物
        for (let i = 0; i < levelData.obstacles; i++) {
            const x = 400 + i * (levelData.length / levelData.obstacles) + Math.random() * 150;
            const type = Math.random() < 0.5 ? 'barrier' : 'bench';
            this.obstacles.push(new Obstacle(x, 400, type));
        }
    }
    
    gameLoop(currentTime) {
        // 计算时间增量
        if (this.lastTime === 0) {
            this.lastTime = currentTime;
        }
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        // 限制时间增量，防止卡顿导致的跳跃
        if (this.deltaTime > 0.1) {
            this.deltaTime = 0.1;
        }
        
        // 更新游戏
        if (this.gameState === 'playing') {
            this.update();
        }
        
        // 渲染
        this.render();
        
        // 继续循环
        requestAnimationFrame(this.gameLoop);
    }
    
    update() {
        // 更新玩家
        this.player.update(this.deltaTime, this.input);
        
        // 更新相机
        this.updateCamera();
        
        // 更新敌人
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(this.deltaTime);
            
            // 检查敌人是否死亡
            if (enemy.health <= 0) {
                // 创建粒子效果
                this.createExplosion(enemy.x, enemy.y, '#ff6b81');
                
                // 增加得分
                this.player.score += enemy.type === 'strong' ? 200 : 100;
                
                // 移除敌人
                this.enemies.splice(i, 1);
            }
        }
        
        // 更新金币
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            coin.update(this.deltaTime);
            
            // 检查金币收集
            if (this.checkCollision(this.player, coin)) {
                // 创建粒子效果
                this.createExplosion(coin.x, coin.y, '#ffd700');
                
                // 增加金币
                this.player.coins++;
                
                // 增加得分
                this.player.score += 50;
                
                // 显示浮动文字
                this.addFloatingText(coin.x, coin.y, '+50', '#ffd700');
                
                // 移除金币
                this.coins.splice(i, 1);
            }
        }
        
        // 更新粒子
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.update(this.deltaTime);
            
            // 移除过期粒子
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // 更新浮动文字
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const text = this.floatingTexts[i];
            text.update(this.deltaTime);
            
            // 移除过期文字
            if (text.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }
        
        // 检查碰撞
        this.checkCollisions();
        
        // 检查关卡进度
        this.checkLevelProgress();
        
        // 更新UI
        this.updateUI();
        
        // 检查游戏结束
        if (this.player.health <= 0) {
            this.gameOver();
        }
    }
    
    updateCamera() {
        // 相机跟随玩家
        const targetX = this.player.x - this.canvas.width / 3;
        const targetY = this.player.y - this.canvas.height / 2;
        
        // 平滑跟随
        this.camera.x += (targetX - this.camera.x) * 0.1;
        this.camera.y += (targetY - this.camera.y) * 0.1;
        
        // 限制相机范围
        this.camera.x = Math.max(0, Math.min(this.camera.x, this.levelData.length - this.canvas.width));
        this.camera.y = Math.max(0, Math.min(this.camera.y, 200));
    }
    
    checkCollisions() {
        // 玩家与敌人碰撞
        for (const enemy of this.enemies) {
            if (this.checkCollision(this.player, enemy)) {
                // 玩家攻击敌人
                if (this.player.isAttacking) {
                    enemy.takeDamage(this.player.attackDamage);
                    this.createHitEffect(enemy.x, enemy.y);
                }
                // 敌人攻击玩家
                else if (enemy.canAttack) {
                    this.player.takeDamage(enemy.attackDamage);
                    this.createHitEffect(this.player.x, this.player.y);
                    enemy.canAttack = false;
                    enemy.attackCooldown = 1.0;
                }
            }
        }
        
        // 玩家与障碍物碰撞
        for (const obstacle of this.obstacles) {
            if (this.checkCollision(this.player, obstacle)) {
                // 简单的碰撞响应 - 将玩家推回
                this.resolveCollision(this.player, obstacle);
            }
        }
        
        // 玩家攻击与敌人碰撞
        if (this.player.isAttacking && this.player.attackHitbox) {
            for (const enemy of this.enemies) {
                if (this.checkCollision(this.player.attackHitbox, enemy)) {
                    enemy.takeDamage(this.player.attackDamage);
                    this.createHitEffect(enemy.x, enemy.y);
                    // 添加击退效果
                    enemy.knockback(this.player.facingRight ? 1 : -1);
                }
            }
        }
        
        // 技能攻击
        if (this.player.skillEffects.length > 0) {
            for (const effect of this.player.skillEffects) {
                if (effect.type === 'projectile') {
                    for (const enemy of this.enemies) {
                        if (this.checkCollision(effect, enemy)) {
                            enemy.takeDamage(effect.damage);
                            this.createHitEffect(enemy.x, enemy.y);
                            effect.active = false;
                        }
                    }
                }
            }
        }
    }
    
    checkCollision(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }
    
    resolveCollision(player, obstacle) {
        // 简单的碰撞解析 - 将玩家推离障碍物
        const overlapX = Math.min(player.x + player.width - obstacle.x, 
                                   obstacle.x + obstacle.width - player.x);
        const overlapY = Math.min(player.y + player.height - obstacle.y, 
                                   obstacle.y + obstacle.height - player.y);
        
        if (overlapX < overlapY) {
            // 水平碰撞
            if (player.x < obstacle.x) {
                player.x = obstacle.x - player.width;
            } else {
                player.x = obstacle.x + obstacle.width;
            }
            player.velocityX = 0;
        } else {
            // 垂直碰撞
            if (player.y < obstacle.y) {
                player.y = obstacle.y - player.height;
                player.isGrounded = true;
                player.velocityY = 0;
            } else {
                player.y = obstacle.y + obstacle.height;
                player.velocityY = 0;
            }
        }
    }
    
    checkLevelProgress() {
        // 检查玩家是否到达关卡终点
        if (this.player.x >= this.levelData.length - 200) {
            // 检查是否还有敌人
            if (this.enemies.length === 0) {
                this.levelComplete();
            }
        }
    }
    
    levelComplete() {
        this.gameState = 'levelComplete';
        
        // 更新界面
        document.getElementById('levelScore').textContent = this.player.score;
        document.getElementById('levelCoins').textContent = this.player.coins;
        
        // 显示关卡完成界面
        document.getElementById('levelCompleteScreen').style.display = 'flex';
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        // 更新界面
        document.getElementById('finalScore').textContent = this.player.score;
        document.getElementById('finalCoins').textContent = this.player.coins;
        
        // 显示游戏结束界面
        document.getElementById('gameOverScreen').style.display = 'flex';
    }
    
    render() {
        // 清除画布
        this.ctx.fillStyle = '#16213e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 如果游戏还没开始，只渲染背景
        if (this.gameState === 'start') {
            this.renderBackground();
            return;
        }
        
        // 保存相机状态
        this.ctx.save();
        
        // 应用相机偏移
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        // 渲染游戏元素
        this.renderBackground();
        this.renderSceneElements();
        this.renderObstacles();
        this.renderCoins();
        this.renderEnemies();
        this.renderPlayer();
        this.renderParticles();
        this.renderFloatingTexts();
        this.renderSkillEffects();
        
        // 恢复相机状态
        this.ctx.restore();
    }
    
    renderBackground() {
        // 天空渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f3460');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.camera.x, this.camera.y, this.canvas.width, this.canvas.height);
        
        // 远景建筑（视差滚动）
        this.ctx.fillStyle = '#2d2d44';
        for (let i = 0; i < 20; i++) {
            const x = (i * 200 - this.camera.x * 0.3) % (this.canvas.width + 400) - 200;
            const height = 100 + Math.sin(i) * 50;
            this.ctx.fillRect(this.camera.x + x, this.camera.y + 250 - height, 80, height);
            
            // 窗户
            this.ctx.fillStyle = '#4ecdc4';
            for (let j = 0; j < 3; j++) {
                for (let k = 0; k < 3; k++) {
                    if (Math.random() > 0.5) {
                        this.ctx.fillRect(
                            this.camera.x + x + 10 + j * 20, 
                            this.camera.y + 250 - height + 10 + k * 25, 
                            10, 15
                        );
                    }
                }
            }
            this.ctx.fillStyle = '#2d2d44';
        }
        
        // 中景建筑（视差滚动）
        this.ctx.fillStyle = '#1a1a2e';
        for (let i = 0; i < 15; i++) {
            const x = (i * 250 - this.camera.x * 0.5) % (this.canvas.width + 500) - 250;
            const height = 150 + Math.cos(i) * 75;
            this.ctx.fillRect(this.camera.x + x, this.camera.y + 300 - height, 100, height);
        }
        
        // 地面
        this.ctx.fillStyle = '#2d2d44';
        this.ctx.fillRect(this.camera.x, this.camera.y + 450, this.canvas.width, 150);
        
        // 地面纹理
        this.ctx.fillStyle = '#3d3d5c';
        for (let i = 0; i < this.canvas.width; i += 40) {
            this.ctx.fillRect(
                this.camera.x + i, 
                this.camera.y + 450, 
                20, 
                5
            );
        }
    }
    
    renderSceneElements() {
        // 渲染道路、护栏等场景元素
        this.ctx.fillStyle = '#4d4d6c';
        this.ctx.fillRect(this.camera.x, this.camera.y + 440, this.canvas.width, 10);
        
        // 护栏
        this.ctx.fillStyle = '#888';
        for (let i = 0; i < this.canvas.width; i += 100) {
            const x = this.camera.x + i;
            // 护栏柱
            this.ctx.fillRect(x + 10, this.camera.y + 420, 5, 25);
            this.ctx.fillRect(x + 30, this.camera.y + 420, 5, 25);
            // 护栏横杆
            this.ctx.fillRect(x + 10, this.camera.y + 425, 25, 3);
        }
    }
    
    renderObstacles() {
        for (const obstacle of this.obstacles) {
            obstacle.render(this.ctx);
        }
    }
    
    renderCoins() {
        for (const coin of this.coins) {
            coin.render(this.ctx);
        }
    }
    
    renderEnemies() {
        for (const enemy of this.enemies) {
            enemy.render(this.ctx);
        }
    }
    
    renderPlayer() {
        if (this.player) {
            this.player.render(this.ctx);
        }
    }
    
    renderParticles() {
        for (const particle of this.particles) {
            particle.render(this.ctx);
        }
    }
    
    renderFloatingTexts() {
        for (const text of this.floatingTexts) {
            text.render(this.ctx);
        }
    }
    
    renderSkillEffects() {
        if (this.player && this.player.skillEffects) {
            for (const effect of this.player.skillEffects) {
                if (effect.active) {
                    effect.render(this.ctx);
                }
            }
        }
    }
    
    // 特效系统
    createExplosion(x, y, color) {
        for (let i = 0; i < 10; i++) {
            const angle = (Math.PI * 2 / 10) * i;
            const speed = 100 + Math.random() * 100;
            this.particles.push(new Particle(x, y, angle, speed, color));
        }
    }
    
    createHitEffect(x, y) {
        // 打击反馈效果
        for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 50 + Math.random() * 50;
            this.particles.push(new Particle(x, y, angle, speed, '#fff'));
        }
        
        // 屏幕震动
        this.shakeScreen();
    }
    
    shakeScreen() {
        // 简单的屏幕震动效果
        const gameContainer = document.getElementById('game-container');
        gameContainer.classList.add('screen-shake');
        
        setTimeout(() => {
            gameContainer.classList.remove('screen-shake');
        }, 300);
    }
    
    addFloatingText(x, y, text, color) {
        this.floatingTexts.push(new FloatingText(x, y, text, color));
    }
    
    // UI更新
    updateUI() {
        if (!this.player) return;
        
        // 更新血条
        const healthFill = document.getElementById('healthFill');
        const healthPercent = (this.player.health / this.player.maxHealth) * 100;
        healthFill.style.width = `${healthPercent}%`;
        
        // 更新血条文字
        document.getElementById('healthText').textContent = 
            `HP: ${Math.max(0, Math.floor(this.player.health))}/${this.player.maxHealth}`;
        
        // 更新金币数量
        document.getElementById('coinCount').textContent = this.player.coins;
        
        // 更新关卡进度
        const progressPercent = (this.player.x / this.levelData.length) * 100;
        document.getElementById('progressFill').style.width = `${Math.min(100, progressPercent)}%`;
        
        // 更新当前关卡
        document.getElementById('currentLevel').textContent = this.currentLevel;
        
        // 更新技能冷却
        this.updateSkillCooldowns();
    }
    
    updateSkillCooldowns() {
        if (!this.player) return;
        
        // 技能1
        const skill1Cooldown = document.getElementById('skill1Cooldown');
        if (this.player.skillCooldowns[0] > 0) {
            skill1Cooldown.textContent = Math.ceil(this.player.skillCooldowns[0]);
            skill1Cooldown.style.display = 'flex';
        } else {
            skill1Cooldown.style.display = 'none';
        }
        
        // 技能2
        const skill2Cooldown = document.getElementById('skill2Cooldown');
        if (this.player.skillCooldowns[1] > 0) {
            skill2Cooldown.textContent = Math.ceil(this.player.skillCooldowns[1]);
            skill2Cooldown.style.display = 'flex';
        } else {
            skill2Cooldown.style.display = 'none';
        }
        
        // 技能3
        const skill3Cooldown = document.getElementById('skill3Cooldown');
        if (this.player.skillCooldowns[2] > 0) {
            skill3Cooldown.textContent = Math.ceil(this.player.skillCooldowns[2]);
            skill3Cooldown.style.display = 'flex';
        } else {
            skill3Cooldown.style.display = 'none';
        }
    }
}

// 玩家类
class Player {
    constructor(x, y, game) {
        this.game = game;
        
        // 位置和大小
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 60;
        
        // 物理属性
        this.velocityX = 0;
        this.velocityY = 0;
        this.isGrounded = false;
        this.facingRight = true;
        
        // 移动参数
        this.moveSpeed = 300;
        this.acceleration = 1500;
        this.friction = 2000;
        this.airControl = 0.7;
        
        // 跳跃参数（优化跳跃手感）
        this.jumpForce = 450;
        this.jumpTime = 0.3; // 跳跃按钮可按住时间
        this.jumpTimer = 0;
        this.isJumping = false;
        this.coyoteTime = 0.1; // 土狼时间
        this.coyoteTimer = 0;
        this.jumpBufferTime = 0.1; // 跳跃缓冲
        this.jumpBufferTimer = 0;
        this.gravity = 1500;
        this.fallGravityMultiplier = 1.5;
        this.lowJumpMultiplier = 0.5;
        
        // 战斗属性
        this.health = 100;
        this.maxHealth = 100;
        this.attackDamage = 25;
        this.isAttacking = false;
        this.attackCooldown = 0;
        this.attackDuration = 0.2;
        this.attackTimer = 0;
        this.attackHitbox = null;
        
        // 技能系统
        this.skills = [
            { name: '飞镖', damage: 30, cooldown: 3.0, type: 'projectile' },
            { name: '闪避', damage: 0, cooldown: 5.0, type: 'dodge' },
            { name: '火焰斩', damage: 60, cooldown: 10.0, type: 'aoe' }
        ];
        this.skillCooldowns = [0, 0, 0];
        this.skillEffects = [];
        
        // 游戏状态
        this.score = 0;
        this.coins = 0;
        this.isInvincible = false;
        this.invincibleTimer = 0;
        
        // 动画状态
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 0.1;
        this.state = 'idle'; // idle, run, jump, attack, hurt
    }
    
    update(deltaTime, input) {
        // 更新冷却
        this.updateCooldowns(deltaTime);
        
        // 处理输入
        this.handleInput(input, deltaTime);
        
        // 更新物理
        this.updatePhysics(deltaTime);
        
        // 更新攻击
        this.updateAttack(deltaTime);
        
        // 更新技能效果
        this.updateSkillEffects(deltaTime);
        
        // 更新动画
        this.updateAnimation(deltaTime);
    }
    
    updateCooldowns(deltaTime) {
        // 攻击冷却
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }
        
        // 技能冷却
        for (let i = 0; i < this.skillCooldowns.length; i++) {
            if (this.skillCooldowns[i] > 0) {
                this.skillCooldowns[i] -= deltaTime;
            }
        }
        
        // 无敌时间
        if (this.isInvincible) {
            this.invincibleTimer -= deltaTime;
            if (this.invincibleTimer <= 0) {
                this.isInvincible = false;
            }
        }
    }
    
    handleInput(input, deltaTime) {
        // 水平移动
        let moveInput = 0;
        if (input.left) moveInput -= 1;
        if (input.right) moveInput += 1;
        
        // 应用水平加速度
        if (moveInput !== 0) {
            this.facingRight = moveInput > 0;
            
            const control = this.isGrounded ? 1 : this.airControl;
            this.velocityX += moveInput * this.acceleration * control * deltaTime;
            
            // 限制最大速度
            if (Math.abs(this.velocityX) > this.moveSpeed) {
                this.velocityX = this.moveSpeed * Math.sign(this.velocityX);
            }
        } else {
            // 应用摩擦力
            if (this.isGrounded) {
                const friction = this.friction * deltaTime;
                if (Math.abs(this.velocityX) < friction) {
                    this.velocityX = 0;
                } else {
                    this.velocityX -= friction * Math.sign(this.velocityX);
                }
            }
        }
        
        // 跳跃逻辑（优化手感）
        // 跳跃缓冲
        if (input.jump) {
            this.jumpBufferTimer = this.jumpBufferTime;
            input.jump = false; // 重置输入，防止连续触发
        }
        if (this.jumpBufferTimer > 0) {
            this.jumpBufferTimer -= deltaTime;
        }
        
        // 土狼时间
        if (this.isGrounded) {
            this.coyoteTimer = this.coyoteTime;
        } else {
            this.coyoteTimer -= deltaTime;
        }
        
        // 跳跃触发
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && !this.isJumping) {
            this.jump();
            this.jumpBufferTimer = 0;
            this.coyoteTimer = 0;
        }
        
        // 可变跳跃高度
        if (this.isJumping) {
            // 检查跳跃输入状态 - 使用游戏的input对象
            const jumpHeld = this.game.input.jump || this.game.input.up;
            
            if (jumpHeld && this.jumpTimer > 0) {
                // 持续按住跳跃键，维持上升速度
                this.velocityY = -this.jumpForce;
                this.jumpTimer -= deltaTime;
            } else {
                // 松开跳跃键，提前结束上升
                this.isJumping = false;
            }
        }
        
        // 攻击
        if (input.attack && this.attackCooldown <= 0 && !this.isAttacking) {
            this.attack();
            input.attack = false;
        }
        
        // 技能
        if (input.skill1) {
            this.useSkill(1);
            input.skill1 = false;
        }
        if (input.skill2) {
            this.useSkill(2);
            input.skill2 = false;
        }
        if (input.skill3) {
            this.useSkill(3);
            input.skill3 = false;
        }
    }
    
    updatePhysics(deltaTime) {
        // 应用重力
        let gravity = this.gravity;
        
        // 下落时应用额外重力，让跳跃更有手感
        if (this.velocityY > 0) {
            gravity *= this.fallGravityMultiplier;
        }
        
        this.velocityY += gravity * deltaTime;
        
        // 更新位置
        this.x += this.velocityX * deltaTime;
        this.y += this.velocityY * deltaTime;
        
        // 地面检测
        const groundY = 400; // 地面Y坐标
        if (this.y + this.height > groundY) {
            this.y = groundY - this.height;
            this.velocityY = 0;
            this.isGrounded = true;
        } else {
            this.isGrounded = false;
        }
        
        // 边界检测
        if (this.x < 0) {
            this.x = 0;
            this.velocityX = 0;
        }
    }
    
    updateAttack(deltaTime) {
        if (this.isAttacking) {
            this.attackTimer -= deltaTime;
            
            if (this.attackTimer <= 0) {
                this.isAttacking = false;
                this.attackHitbox = null;
            }
        }
    }
    
    updateSkillEffects(deltaTime) {
        for (let i = this.skillEffects.length - 1; i >= 0; i--) {
            const effect = this.skillEffects[i];
            effect.update(deltaTime);
            
            if (!effect.active) {
                this.skillEffects.splice(i, 1);
            }
        }
    }
    
    updateAnimation(deltaTime) {
        // 更新动画计时器
        this.animationTimer += deltaTime;
        
        if (this.animationTimer >= this.animationSpeed) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
        
        // 更新状态
        if (this.isAttacking) {
            this.state = 'attack';
        } else if (this.isInvincible) {
            this.state = 'hurt';
        } else if (!this.isGrounded) {
            this.state = 'jump';
        } else if (Math.abs(this.velocityX) > 0.1) {
            this.state = 'run';
        } else {
            this.state = 'idle';
        }
    }
    
    jump() {
        if (this.isGrounded || this.coyoteTimer > 0) {
            this.velocityY = -this.jumpForce;
            this.isJumping = true;
            this.isGrounded = false;
            this.jumpTimer = this.jumpTime;
            this.coyoteTimer = 0;
        }
    }
    
    attack() {
        if (this.attackCooldown <= 0) {
            this.isAttacking = true;
            this.attackCooldown = 0.5;
            this.attackTimer = this.attackDuration;
            
            // 创建攻击判定框
            const attackWidth = 60;
            const attackHeight = 50;
            this.attackHitbox = {
                x: this.facingRight ? this.x + this.width : this.x - attackWidth,
                y: this.y + 10,
                width: attackWidth,
                height: attackHeight
            };
        }
    }
    
    useSkill(skillNumber) {
        const skillIndex = skillNumber - 1;
        const skill = this.skills[skillIndex];
        
        if (this.skillCooldowns[skillIndex] > 0) return;
        
        // 设置冷却
        this.skillCooldowns[skillIndex] = skill.cooldown;
        
        switch(skill.type) {
            case 'projectile':
                // 飞镖技能
                this.skillEffects.push(new Projectile(
                    this.x + this.width / 2,
                    this.y + this.height / 2,
                    this.facingRight ? 1 : -1,
                    skill.damage,
                    '#4ecdc4'
                ));
                break;
                
            case 'dodge':
                // 闪避技能
                this.isInvincible = true;
                this.invincibleTimer = 0.5;
                this.velocityX = (this.facingRight ? 1 : -1) * 500;
                // 添加闪避效果
                this.game.createExplosion(this.x, this.y, '#fff');
                break;
                
            case 'aoe':
                // 火焰斩技能
                this.skillEffects.push(new AoeAttack(
                    this.x + (this.facingRight ? this.width : -100),
                    this.y - 20,
                    150,
                    100,
                    skill.damage,
                    '#ff6b81'
                ));
                // 对范围内敌人造成伤害
                for (const enemy of this.game.enemies) {
                    const distance = Math.abs(enemy.x - this.x);
                    if (distance < 200) {
                        enemy.takeDamage(skill.damage);
                        this.game.createHitEffect(enemy.x, enemy.y);
                    }
                }
                break;
        }
    }
    
    takeDamage(damage) {
        if (this.isInvincible) return;
        
        this.health -= damage;
        this.isInvincible = true;
        this.invincibleTimer = 1.0;
        
        // 伤害反馈
        this.game.addFloatingText(this.x, this.y - 20, `-${damage}`, '#ff4757');
        this.game.shakeScreen();
    }
    
    render(ctx) {
        ctx.save();
        
        // 无敌闪烁效果
        if (this.isInvincible) {
            ctx.globalAlpha = Math.sin(Date.now() * 0.02) * 0.3 + 0.7;
        }
        
        // 翻转处理
        if (!this.facingRight) {
            ctx.translate(this.x + this.width, 0);
            ctx.scale(-1, 1);
            ctx.translate(-this.x, 0);
        }
        
        // 绘制忍者角色
        this.drawNinja(ctx);
        
        // 绘制攻击效果
        if (this.isAttacking && this.attackHitbox) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(
                this.attackHitbox.x,
                this.attackHitbox.y,
                this.attackHitbox.width,
                this.attackHitbox.height
            );
        }
        
        ctx.restore();
    }
    
    drawNinja(ctx) {
        // 身体
        ctx.fillStyle = '#2d2d44';
        ctx.fillRect(this.x + 5, this.y + 15, 30, 35);
        
        // 头
        ctx.fillStyle = '#ffdbac';
        ctx.fillRect(this.x + 8, this.y, 24, 24);
        
        // 头巾
        ctx.fillStyle = '#e94560';
        ctx.fillRect(this.x + 5, this.y + 5, 30, 10);
        ctx.fillRect(this.x + 25, this.y + 5, 10, 15);
        
        // 眼睛
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 15, this.y + 10, 5, 5);
        ctx.fillRect(this.x + 23, this.y + 10, 5, 5);
        
        // 瞳孔
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 17, this.y + 12, 2, 2);
        ctx.fillRect(this.x + 25, this.y + 12, 2, 2);
        
        // 腿
        const legOffset = this.state === 'run' ? Math.sin(this.animationFrame * Math.PI / 2) * 5 : 0;
        ctx.fillStyle = '#2d2d44';
        ctx.fillRect(this.x + 8, this.y + 50 + legOffset, 8, 15);
        ctx.fillRect(this.x + 24, this.y + 50 - legOffset, 8, 15);
        
        // 武器（攻击时显示）
        if (this.isAttacking) {
            ctx.fillStyle = '#c0c0c0';
            ctx.fillRect(this.x + 35, this.y + 20, 30, 5);
            
            // 刀柄
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(this.x + 30, this.y + 18, 8, 9);
        } else {
            // 平时携带的武器
            ctx.fillStyle = '#c0c0c0';
            ctx.fillRect(this.x + 30, this.y + 25, 15, 4);
        }
        
        // 跳跃效果
        if (!this.isGrounded && this.velocityY < 0) {
            // 上升气流效果
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(
                    this.x + 5 + i * 10,
                    this.y + this.height + i * 5,
                    10,
                    3
                );
            }
        }
    }
}

// 敌人类
class Enemy {
    constructor(x, y, type, game) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.type = type;
        
        // 大小
        this.width = type === 'strong' ? 50 : 40;
        this.height = type === 'strong' ? 60 : 50;
        
        // 属性
        this.health = type === 'strong' ? 100 : 50;
        this.maxHealth = this.health;
        this.attackDamage = type === 'strong' ? 20 : 10;
        this.moveSpeed = type === 'strong' ? 80 : 100;
        
        // 物理
        this.velocityX = 0;
        this.velocityY = 0;
        this.isGrounded = true;
        
        // AI行为
        this.state = 'patrol'; // patrol, chase, attack
        this.patrolRange = 100;
        this.patrolStart = x;
        this.patrolDirection = 1;
        this.chaseRange = 200;
        this.attackRange = 50;
        
        // 攻击
        this.canAttack = true;
        this.attackCooldown = 0;
        
        // 击退
        this.isKnockedBack = false;
        this.knockbackTimer = 0;
        
        // 动画
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 0.15;
        
        // 朝向
        this.facingRight = false;
    }
    
    update(deltaTime) {
        // 更新攻击冷却
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
            if (this.attackCooldown <= 0) {
                this.canAttack = true;
            }
        }
        
        // 更新击退
        if (this.isKnockedBack) {
            this.knockbackTimer -= deltaTime;
            if (this.knockbackTimer <= 0) {
                this.isKnockedBack = false;
                this.velocityX = 0;
            }
        }
        
        // AI行为
        if (!this.isKnockedBack) {
            this.updateAI(deltaTime);
        }
        
        // 更新物理
        this.updatePhysics(deltaTime);
        
        // 更新动画
        this.updateAnimation(deltaTime);
    }
    
    updateAI(deltaTime) {
        const player = this.game.player;
        if (!player) return;
        
        // 计算距离
        const distanceX = player.x - this.x;
        const distance = Math.abs(distanceX);
        
        // 更新朝向
        this.facingRight = distanceX > 0;
        
        // 状态机
        if (distance < this.attackRange && this.isGrounded) {
            // 攻击状态
            this.state = 'attack';
            this.velocityX = 0;
        } else if (distance < this.chaseRange && this.isGrounded) {
            // 追逐状态
            this.state = 'chase';
            this.velocityX = Math.sign(distanceX) * this.moveSpeed;
        } else {
            // 巡逻状态
            this.state = 'patrol';
            this.patrol(deltaTime);
        }
    }
    
    patrol(deltaTime) {
        // 简单的左右巡逻
        this.x += this.patrolDirection * this.moveSpeed * 0.5 * deltaTime;
        
        // 检查是否需要转向
        if (this.x > this.patrolStart + this.patrolRange) {
            this.patrolDirection = -1;
        } else if (this.x < this.patrolStart - this.patrolRange) {
            this.patrolDirection = 1;
        }
        
        this.velocityX = this.patrolDirection * this.moveSpeed * 0.5;
    }
    
    updatePhysics(deltaTime) {
        // 应用重力
        this.velocityY += 800 * deltaTime;
        
        // 更新位置
        this.x += this.velocityX * deltaTime;
        this.y += this.velocityY * deltaTime;
        
        // 地面检测
        const groundY = 400;
        if (this.y + this.height > groundY) {
            this.y = groundY - this.height;
            this.velocityY = 0;
            this.isGrounded = true;
        } else {
            this.isGrounded = false;
        }
    }
    
    updateAnimation(deltaTime) {
        this.animationTimer += deltaTime;
        
        if (this.animationTimer >= this.animationSpeed) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }
    
    takeDamage(damage) {
        this.health -= damage;
    }
    
    knockback(direction) {
        this.isKnockedBack = true;
        this.knockbackTimer = 0.3;
        this.velocityX = direction * 300;
        this.velocityY = -200;
    }
    
    render(ctx) {
        ctx.save();
        
        // 翻转处理
        if (!this.facingRight) {
            ctx.translate(this.x + this.width, 0);
            ctx.scale(-1, 1);
            ctx.translate(-this.x, 0);
        }
        
        // 绘制敌人
        this.drawEnemy(ctx);
        
        // 绘制血条
        this.drawHealthBar(ctx);
        
        ctx.restore();
    }
    
    drawEnemy(ctx) {
        if (this.type === 'strong') {
            // 强壮敌人（红色）
            ctx.fillStyle = '#ff4757';
            // 身体
            ctx.fillRect(this.x + 5, this.y + 20, 40, 30);
            // 头
            ctx.fillStyle = '#ff6b81';
            ctx.fillRect(this.x + 10, this.y, 30, 25);
            // 眼睛
            ctx.fillStyle = '#fff';
            ctx.fillRect(this.x + 15, this.y + 8, 8, 8);
            ctx.fillRect(this.x + 27, this.y + 8, 8, 8);
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + 18, this.y + 10, 3, 4);
            ctx.fillRect(this.x + 30, this.y + 10, 3, 4);
            // 腿
            const legOffset = Math.sin(this.animationFrame * Math.PI / 2) * 5;
            ctx.fillStyle = '#ff4757';
            ctx.fillRect(this.x + 8, this.y + 50 + legOffset, 12, 15);
            ctx.fillRect(this.x + 30, this.y + 50 - legOffset, 12, 15);
        } else {
            // 普通敌人（灰色）
            ctx.fillStyle = '#6c757d';
            // 身体
            ctx.fillRect(this.x + 5, this.y + 15, 30, 25);
            // 头
            ctx.fillStyle = '#868e96';
            ctx.fillRect(this.x + 8, this.y, 24, 20);
            // 眼睛
            ctx.fillStyle = '#fff';
            ctx.fillRect(this.x + 12, this.y + 6, 6, 6);
            ctx.fillRect(this.x + 22, this.y + 6, 6, 6);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(this.x + 14, this.y + 8, 2, 3);
            ctx.fillRect(this.x + 24, this.y + 8, 2, 3);
            // 腿
            const legOffset = Math.sin(this.animationFrame * Math.PI / 2) * 4;
            ctx.fillStyle = '#6c757d';
            ctx.fillRect(this.x + 8, this.y + 40 + legOffset, 8, 15);
            ctx.fillRect(this.x + 24, this.y + 40 - legOffset, 8, 15);
        }
    }
    
    drawHealthBar(ctx) {
        const barWidth = this.width;
        const barHeight = 6;
        const barY = this.y - 15;
        
        // 背景
        ctx.fillStyle = '#2d2d44';
        ctx.fillRect(this.x, barY, barWidth, barHeight);
        
        // 血条
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? '#4ecdc4' : healthPercent > 0.25 ? '#ffd700' : '#ff4757';
        ctx.fillRect(this.x, barY, barWidth * healthPercent, barHeight);
        
        // 边框
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x, barY, barWidth, barHeight);
    }
}

// 金币类
class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        
        // 动画
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 0.1;
        this.floatOffset = Math.random() * Math.PI * 2;
    }
    
    update(deltaTime) {
        this.animationTimer += deltaTime;
        this.floatOffset += deltaTime * 2;
        
        if (this.animationTimer >= this.animationSpeed) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 8;
        }
    }
    
    render(ctx) {
        const floatY = Math.sin(this.floatOffset) * 5;
        
        // 金币主体
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2 + floatY, 10, 0, Math.PI * 2);
        ctx.fill();
        
        // 金币高光
        ctx.fillStyle = '#ffed4a';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 - 3, this.y + this.height / 2 - 3 + floatY, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // 金币符号
        ctx.fillStyle = '#b8860b';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', this.x + this.width / 2, this.y + this.height / 2 + floatY);
    }
}

// 障碍物类
class Obstacle {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        
        // 大小
        if (type === 'barrier') {
            this.width = 60;
            this.height = 50;
        } else {
            this.width = 80;
            this.height = 40;
        }
    }
    
    render(ctx) {
        if (this.type === 'barrier') {
            // 护栏/路障
            ctx.fillStyle = '#dc3545';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            // 红白条纹
            ctx.fillStyle = '#fff';
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(this.x + i * 20, this.y, 10, this.height);
            }
            
            // 边框
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        } else {
            // 长椅
            ctx.fillStyle = '#8b4513';
            // 座位
            ctx.fillRect(this.x, this.y + 25, this.width, 15);
            // 靠背
            ctx.fillRect(this.x + 5, this.y, 5, 25);
            ctx.fillRect(this.x + this.width - 10, this.y, 5, 25);
            ctx.fillRect(this.x + 5, this.y, this.width - 10, 8);
            // 腿
            ctx.fillStyle = '#654321';
            ctx.fillRect(this.x + 10, this.y + 35, 5, 15);
            ctx.fillRect(this.x + this.width - 15, this.y + 35, 5, 15);
        }
    }
}

// 粒子类
class Particle {
    constructor(x, y, angle, speed, color) {
        this.x = x;
        this.y = y;
        this.velocityX = Math.cos(angle) * speed;
        this.velocityY = Math.sin(angle) * speed;
        this.color = color;
        this.life = 0.5;
        this.maxLife = 0.5;
        this.size = 4 + Math.random() * 4;
    }
    
    update(deltaTime) {
        this.x += this.velocityX * deltaTime;
        this.y += this.velocityY * deltaTime;
        this.velocityY += 500 * deltaTime;
        this.life -= deltaTime;
    }
    
    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.globalAlpha = 1;
    }
}

// 浮动文字类
class FloatingText {
    constructor(x, y, text, color) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 1.0;
        this.maxLife = 1.0;
        this.velocityY = -50;
    }
    
    update(deltaTime) {
        this.y += this.velocityY * deltaTime;
        this.life -= deltaTime;
    }
    
    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.text, this.x, this.y);
        ctx.globalAlpha = 1;
    }
}

// 飞行道具类（技能1）
class Projectile {
    constructor(x, y, direction, damage, color) {
        this.x = x;
        this.y = y;
        this.width = 15;
        this.height = 15;
        this.direction = direction;
        this.speed = 600;
        this.damage = damage;
        this.color = color;
        this.active = true;
        this.life = 2.0;
        this.rotation = 0;
    }
    
    update(deltaTime) {
        this.x += this.direction * this.speed * deltaTime;
        this.rotation += deltaTime * 10;
        this.life -= deltaTime;
        
        if (this.life <= 0) {
            this.active = false;
        }
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        
        // 绘制飞镖
        ctx.fillStyle = this.color;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI / 2) * i;
            ctx.lineTo(
                Math.cos(angle) * 10,
                Math.sin(angle) * 10
            );
            ctx.lineTo(
                Math.cos(angle + Math.PI / 4) * 5,
                Math.sin(angle + Math.PI / 4) * 5
            );
        }
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }
}

// 范围攻击类（技能3）
class AoeAttack {
    constructor(x, y, width, height, damage, color) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.damage = damage;
        this.color = color;
        this.active = true;
        this.life = 0.3;
        this.maxLife = 0.3;
    }
    
    update(deltaTime) {
        this.life -= deltaTime;
        
        if (this.life <= 0) {
            this.active = false;
        }
    }
    
    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha * 0.5;
        
        // 火焰效果
        const gradient = ctx.createRadialGradient(
            this.x + this.width / 2,
            this.y + this.height / 2,
            0,
            this.x + this.width / 2,
            this.y + this.height / 2,
            this.width / 2
        );
        gradient.addColorStop(0, '#ffff00');
        gradient.addColorStop(0.5, '#ff8c00');
        gradient.addColorStop(1, 'transparent');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        ctx.globalAlpha = 1;
    }
}

// 启动游戏
window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
});
