// ---------------------------------
// p5.js 互動測驗系統
// ---------------------------------
// ----- 全域變數 -----
let questionTable;
let questions = []; // 儲存所有問題物件
let currentQuestionIndex = 0;
let score = 0;
// 遊戲狀態: 'start', 'quiz', 'result'
let gameState = 'start'; 

// UI 互動
let selectedOption = -1; // -1 表示尚未選擇
let showAnswer = false; // 是否顯示答案 (正確/錯誤)

// UI 元素的位置和大小將在 draw() 中動態計算，而不是固定的全域變數
let optionBoxes = []; // 儲存選項按鈕的 [x, y, w, h]
let nextButtonBox; // 儲存下一題/提交按鈕的 [x, y, w, h]
let restartButtonBox; // 儲存重新開始按鈕的 [x, y, w, h]

// ----- 特效 -----
let cursorParticles = []; // 游標粒子陣列
let clickEffects = []; // 點擊特效陣列
let praiseParticles = []; // 稱讚 (高分) 動畫粒子
let encourageBubbles = []; // 鼓勵 (低分) 動畫粒子

// ----- 載入資源 -----
function preload() {
  // 載入 CSV 檔案，'csv' 表示檔案類型，'header' 表示第一行是標頭
  questionTable = loadTable('questions.csv', 'csv', 'header');
}

// ----- 初始化 -----
function setup() {
  // 創建一個佔滿視窗的畫布
  createCanvas(windowWidth, windowHeight);
  parseQuestions(); // 解析 CSV 資料
  randomizeQuestions(); // 隨機排序題目和選項
  
  noCursor(); // 隱藏預設游標，改用自訂特效
}

// ----- 解析 CSV 資料 -----
function parseQuestions() {
  // 遍歷表格的每一行
  for (let row of questionTable.rows) {
    let q = {
      question: row.get('question'),
      options: [
        row.get('optA'),
        row.get('optB'),
        row.get('optC'),
        row.get('optD')
      ],
      correctIndex: parseInt(row.get('correctIndex')) // 將字串轉為數字
    };
    questions.push(q);
  }
}

// 隨機排序題目和每個題目的選項
function randomizeQuestions() {
  questions = shuffle(questions); // 隨機排序所有題目
  for (let q of questions) {
    q.options = shuffle(q.options); // 隨機排序該題的選項
  }
}

// ----- 主繪圖迴圈 -----
function draw() {
  background(20, 30, 40); // 深藍色背景

  // 根據遊戲狀態繪製不同畫面
  if (gameState === 'start') {
    drawStartScreen();
  } else if (gameState === 'quiz') {
    drawQuizScreen();
  } else if (gameState === 'result') {
    drawResultScreen();
  }

  // 繪製所有特效
  drawCursorEffect();
  drawClickEffects();
}

// ---------------------------------
// ----- 遊戲狀態畫面 -----
// ---------------------------------

// 繪製開始畫面
function drawStartScreen() {
  fill(255);
  textAlign(CENTER, CENTER);
  
  // 文字大小根據畫布寬度調整
  let titleSize = width / 15;
  let promptSize = width / 30;
  textSize(titleSize);
  text('互動測驗系統', width / 2, height / 2 - titleSize);
  textSize(promptSize);
  
  // 閃爍提示
  let pulse = sin(frameCount * 0.05) * 50 + 205;
  fill(200, 200, 255, pulse);
  text('點擊任意處開始', width / 2, height / 2 + promptSize * 1.5);
}

// 繪製測驗畫面
function drawQuizScreen() {
  if (currentQuestionIndex >= questions.length) {
    // 題目答完了
    gameState = 'result';
    return;
  }

  let q = questions[currentQuestionIndex];

  // --- 使用相對單位定義佈局 ---
  const marginX = width * 0.1;
  const marginY = height * 0.1;
  const questionHeight = height * 0.2;
  const optionsStartY = marginY + questionHeight;
  const optionHeight = height * 0.1;
  const optionGap = height * 0.03;

  // 1. 繪製題目
  fill(255);
  textAlign(LEFT, TOP);
  textSize(width / 30); // 相對文字大小
  textWrap(WORD);
  text(`Q${currentQuestionIndex + 1}: ${q.question}`, marginX, marginY, width - marginX * 2);

  // 2. 繪製選項
  optionBoxes = []; // 重置選項位置
  for (let i = 0; i < q.options.length; i++) {
    let x = marginX;
    let y = optionsStartY + i * (optionHeight + optionGap);
    let w = width - marginX * 2;
    let h = optionHeight;
    optionBoxes.push({ x: x, y: y, w: w, h: h });

    // --- 選項特效 ---
    let bounds = optionBoxes[i];
    
    // 預設樣式
    stroke(150);
    strokeWeight(2);
    fill(50, 70, 90); // 預設背景色
    
    // 檢查滑鼠是否懸停
    if (isMouseOver(bounds) && !showAnswer) {
      fill(80, 100, 130); // 懸停顏色
      stroke(255);
    }

    // 檢查是否被選中
    if (selectedOption === i) {
      fill(100, 150, 200); // 選中顏色
      stroke(255, 200, 0);
      strokeWeight(3);
    }
    
    // 如果點了提交，顯示答案
    if (showAnswer) {
      if (i === q.correctIndex) {
        // 正確答案
        fill(50, 150, 50); // 綠色
        stroke(0, 255, 0);
      } else if (i === selectedOption) {
        // 選錯的答案
        fill(150, 50, 50); // 紅色
        stroke(255, 0, 0);
      }
    }

    rect(bounds.x, bounds.y, bounds.w, bounds.h, 10); // 圓角矩形

    // 繪製選項文字
    noStroke();
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(width / 40); // 相對文字大小
    text(q.options[i], bounds.x + w * 0.05, bounds.y + bounds.h / 2);
  }

  // 3. 繪製 "提交" 或 "下一題" 按鈕
  const buttonW = width * 0.4;
  const buttonH = height * 0.08;
  const buttonX = width / 2 - buttonW / 2;
  const buttonY = height - marginY - buttonH;
  nextButtonBox = { x: buttonX, y: buttonY, w: buttonW, h: buttonH };

  let buttonText = (showAnswer) ? '下一題' : '提交答案';
  if (selectedOption === -1) {
    buttonText = '請選擇答案'; // 尚未選擇
  }

  // 按鈕樣式
  fill(80);
  stroke(150);
  strokeWeight(2);
  
  if (isMouseOver(nextButtonBox) && selectedOption !== -1) {
    fill(120);
    stroke(255);
  }
  if (selectedOption === -1) {
    fill(50); // 禁用時的顏色
    stroke(100);
  }

  rect(nextButtonBox.x, nextButtonBox.y, nextButtonBox.w, nextButtonBox.h, 10);

  // 按鈕文字
  noStroke();
  fill(255);
  if (selectedOption === -1) fill(150); // 禁用時的文字顏色
  textAlign(CENTER, CENTER);
  textSize(width / 35);
  text(buttonText, nextButtonBox.x + nextButtonBox.w / 2, nextButtonBox.y + nextButtonBox.h / 2);
}


// 繪製結果畫面
function drawResultScreen() {
  let percentage = (score / questions.length) * 100;

  // 1. 顯示標題和分數
  const titleSize = width / 15;
  const scoreSize = width / 25;
  const percentSize = width / 12;
  const messageSize = width / 30;

  textAlign(CENTER, CENTER);
  textSize(titleSize);
  fill(255);
  text('測驗完成！', width / 2, height * 0.15);
  
  textSize(scoreSize);
  text(`你的分數: ${score} / ${questions.length}`, width / 2, height * 0.3);
  
  textSize(percentSize);
  fill(255, 200, 0);
  text(`${percentage.toFixed(1)} %`, width / 2, height * 0.45);

  // 2. 根據分數顯示不同動畫和訊息
  if (percentage >= 70) {
    // --- 稱讚動畫 (高分) ---
    textSize(messageSize);
    fill(0, 255, 150);
    text('太棒了！你真是個天才！', width / 2, height * 0.65);
    drawPraiseAnimation();
  } else {
    // --- 鼓勵動畫 (低分) ---
    textSize(messageSize);
    fill(150, 200, 255);
    text('繼續努力，別灰心！', width / 2, height * 0.65);
    drawEncouragementAnimation();
  }

  // 3. 繪製 "重新開始" 按鈕
  const buttonW = width * 0.4;
  const buttonH = height * 0.08;
  const buttonX = width / 2 - buttonW / 2;
  const buttonY = height * 0.8;
  restartButtonBox = { x: buttonX, y: buttonY, w: buttonW, h: buttonH };

  fill(80, 150, 80);
  stroke(150, 255, 150);
  strokeWeight(2);

  if (isMouseOver(restartButtonBox)) {
    fill(120, 200, 120);
    stroke(255);
  }
  rect(restartButtonBox.x, restartButtonBox.y, restartButtonBox.w, restartButtonBox.h, 10);

  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(width / 35);
  text('重新開始', restartButtonBox.x + restartButtonBox.w / 2, restartButtonBox.y + restartButtonBox.h / 2);
}


// ---------------------------------
// ----- 滑鼠互動 -----
// ---------------------------------

function mousePressed() {
  // 建立一個點擊漣漪特效
  addClickEffect(mouseX, mouseY);
  if (!isMouseOver({x: 0, y: 0, w: width, h: height})) return; // 避免在畫布外點擊觸發

  if (gameState === 'start') {
    gameState = 'quiz';
  } else if (gameState === 'quiz') {
    handleQuizClick();
  } else if (gameState === 'result') {
    handleResultClick();
  }
}

// 處理測驗畫面的點擊
function handleQuizClick() {
  if (showAnswer) {
    // --- 狀態：已顯示答案，等待點擊 "下一題" ---
    if (isMouseOver(nextButtonBox)) {
      nextQuestion();
    }
  } else {
    // --- 狀態：尚未提交，等待選擇和 "提交" ---
    
    // 檢查是否點擊選項
    for (let i = 0; i < optionBoxes.length; i++) {
      if (isMouseOver(optionBoxes[i])) {
        selectedOption = i;
        // (選擇選項時也產生特效)
        addClickEffect(optionBoxes[i].x + optionBoxes[i].w / 2, optionBoxes[i].y + optionBoxes[i].h / 2, 100);
        return; // 點到選項就結束
      }
    }

    // 檢查是否點擊 "提交" 按鈕
    if (isMouseOver(nextButtonBox) && selectedOption !== -1) {
      checkAnswer();
      showAnswer = true;
    }
  }
}

// 處理結果畫面的點擊
function handleResultClick() {
  if (isMouseOver(restartButtonBox)) {
    restartQuiz();
  }
}

// 檢查答案
function checkAnswer() {
  let q = questions[currentQuestionIndex];
  if (selectedOption === q.correctIndex) {
    score++;
  }
}

// 進入下一題
function nextQuestion() {
  currentQuestionIndex++;
  selectedOption = -1;
  showAnswer = false;
}

// 重新開始測驗
function restartQuiz() {
  currentQuestionIndex = 0;
  score = 0;
  selectedOption = -1;
  showAnswer = false;
  gameState = 'start';
  
  // 清空動畫粒子
  praiseParticles = [];
  encourageBubbles = [];
  
  // 重新隨機排序題目和選項
  randomizeQuestions();
}

/**
 * 當瀏覽器視窗大小改變時，p5.js 會自動呼叫此函式
 */
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// 輔助函數：檢查滑鼠是否在矩形區域內
function isMouseOver(bounds) {
  return mouseX > bounds.x && mouseX < bounds.x + bounds.w &&
         mouseY > bounds.y && mouseY < bounds.y + bounds.h;
}

// ---------------------------------
// ----- 特效 & 動畫 -----
// ---------------------------------

// ----- 1. 游標特效 (粒子拖尾) -----
function drawCursorEffect() {
  // 產生新粒子
  cursorParticles.push(new CursorParticle(mouseX, mouseY));

  // 更新和繪製所有粒子
  for (let i = cursorParticles.length - 1; i >= 0; i--) {
    let p = cursorParticles[i];
    p.update();
    p.show();
    if (p.isDead()) {
      cursorParticles.splice(i, 1); // 移除死去的粒子
    }
  }
  
  // 繪製一個主要游標
  fill(255, 180, 0);
  noStroke();
  ellipse(mouseX, mouseY, 15, 15);
  stroke(255, 180, 0, 100);
  strokeWeight(2);
  noFill();
  ellipse(mouseX, mouseY, 25, 25);
}

class CursorParticle {
  constructor(x, y) {
    this.pos = createVector(x, y);
    // 隨機速度，使粒子向外擴散
    this.vel = createVector(random(-1, 1), random(-1, 1));
    this.lifespan = 50; // 生命週期
    this.color = color(255, 150, 0, this.lifespan * 5);
    this.size = random(3, 8);
  }

  update() {
    this.pos.add(this.vel);
    this.lifespan -= 1;
    // 更新透明度
    this.color.setAlpha(this.lifespan * 5);
  }

  show() {
    noStroke();
    fill(this.color);
    ellipse(this.pos.x, this.pos.y, this.size);
  }

  isDead() {
    return this.lifespan <= 0;
  }
}

// ----- 2. 點擊特效 (漣漪) -----
function addClickEffect(x, y, size = 200) {
  clickEffects.push(new ClickEffect(x, y, size));
}

function drawClickEffects() {
  for (let i = clickEffects.length - 1; i >= 0; i--) {
    let e = clickEffects[i];
    e.update();
    e.show();
    if (e.isDead()) {
      clickEffects.splice(i, 1);
    }
  }
}

class ClickEffect {
  constructor(x, y, maxSize) {
    this.pos = createVector(x, y);
    this.radius = 0;
    this.maxRadius = maxSize || 200; // 漣漪最大半徑
    this.lifespan = 100; // 總生命週期
    this.alpha = 255;
    this.color = color(255, 255, 0); // 黃色
  }

  update() {
    this.radius = map(this.lifespan, 100, 0, 0, this.maxRadius);
    this.alpha = map(this.lifespan, 100, 0, 255, 0);
    this.lifespan -= 4;
  }

  show() {
    noFill();
    stroke(this.color.levels[0], this.color.levels[1], this.color.levels[2], this.alpha);
    strokeWeight(3);
    ellipse(this.pos.x, this.pos.y, this.radius * 2);
  }

  isDead() {
    return this.lifespan <= 0;
  }
}

// ----- 3. 稱讚動畫 (五彩紙屑) -----
function drawPraiseAnimation() {
  // 每隔幾幀產生新的紙屑
  if (frameCount % 3 === 0) {
    praiseParticles.push(new Confetti(random(width), -10));
  }

  for (let i = praiseParticles.length - 1; i >= 0; i--) {
    let p = praiseParticles[i];
    p.update();
    p.show();
    if (p.isOffScreen()) {
      praiseParticles.splice(i, 1);
    }
  }
}

class Confetti {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(random(-2, 2), random(2, 5)); // 帶點水平速度
    this.gravity = createVector(0, 0.1); // 重力
    this.color = color(random(255), random(255), random(255));
    this.size = random(8, 15);
    this.angle = random(TWO_PI);
    this.angleVel = random(-0.1, 0.1); // 旋轉速度
  }

  update() {
    this.vel.add(this.gravity);
    this.pos.add(this.vel);
    this.angle += this.angleVel;
  }

  show() {
    push(); // 保存繪圖狀態
    translate(this.pos.x, this.pos.y);
    rotate(this.angle);
    fill(this.color);
    noStroke();
    rectMode(CENTER);
    rect(0, 0, this.size, this.size);
    pop(); // 恢復繪圖狀態
  }

  isOffScreen() {
    return this.pos.y > height + 20;
  }
}

// ----- 4. 鼓勵動畫 (上升氣泡) -----
function drawEncouragementAnimation() {
  // 每隔幾幀產生新的氣泡
  if (frameCount % 10 === 0) {
    encourageBubbles.push(new Bubble(random(width), height + 10));
  }
  
  for (let i = encourageBubbles.length - 1; i >= 0; i--) {
    let b = encourageBubbles[i];
    b.update();
    b.show();
    if (b.isOffScreen()) {
      encourageBubbles.splice(i, 1);
    }
  }
}

class Bubble {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, random(-1, -3)); // 向上速度
    this.size = random(10, 40);
    this.alpha = random(100, 200);
  }

  update() {
    this.pos.add(this.vel);
    // 增加一點水平飄移
    this.pos.x += sin(this.pos.y * 0.05) * 0.5;
    this.alpha -= 0.5; // 逐漸消失
  }

  show() {
    noFill();
    stroke(200, 220, 255, this.alpha);
    strokeWeight(2);
    ellipse(this.pos.x, this.pos.y, this.size);
  }

  isOffScreen() {
    return this.pos.y < -this.size || this.alpha <= 0;
  }
}