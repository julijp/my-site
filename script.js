/**
 * 今日のご飯診断 — メインスクリプト（Vanilla JS）
 *
 * やっていることの流れ:
 * 1. 画面の要素（ボタンやテキスト置き場）を取得する
 * 2. 「スタート」→ 質問1 → 質問2 → 結果 の順に画面を切り替える
 * 3. 選んだ答えの組み合わせから、結果テーブルから1件選ぶ
 *
 * あとから書き換えやすい場所:
 * - QUESTIONS … 質問文と選択肢ラベル
 * - RESULT_TABLE … 結果パターン（4通り）
 */

// ---------------------------------------------------------------------------
// ① データ定義（ここを編集すれば質問・結果を差し替えられます）
// ---------------------------------------------------------------------------

/**
 * 質問リスト
 * - text: 画面上に出す質問文
 * - choices: ボタンに表示するラベルと、内部で使う値（value）
 *   value は結果を決めるときのキーに使います（後述）
 */
const QUESTIONS = [
  {
    text: "今日の気分は？（仮）",
    choices: [
      { label: "がっつり", value: "heavy" },
      { label: "あっさり", value: "light" },
    ],
  },
  {
    text: "ジャンルは？（仮）",
    choices: [
      { label: "和食", value: "japanese" },
      { label: "洋食", value: "western" },
    ],
  },
];

/**
 * 結果テーブル
 * 2問とも「value」の組み合わせで1パターンにマッピングします。
 * キーは "第1問のvalue_第2問のvalue" の形にしています。
 *
 * 例: がっつり(heavy) + 和食(japanese) → "heavy_japanese"
 */
const RESULT_TABLE = {
  heavy_japanese: {
    genre: "がっつり和食（仮）",
    description:
      "こってり系の和食がおすすめです。とんかつ・焼肉・ラーメンなど、本文は後から差し替えてください。",
  },
  heavy_western: {
    genre: "がっつり洋食（仮）",
    description:
      "ボリュームのある洋食が向いています。ハンバーグやグラタンなど、例文は後から変更してください。",
  },
  light_japanese: {
    genre: "あっさり和食（仮）",
    description:
      "すっきりした和食が合いそうです。そば・寿司・湯豆腐など、文章は後から調整できます。",
  },
  light_western: {
    genre: "あっさり洋食（仮）",
    description:
      "軽めの洋食がおすすめです。サラダやスープパスタなど、仮の文章です。",
  },
};

// ---------------------------------------------------------------------------
// ② 診断中の状態（ページを読み込むたびにリセットされます）
// ---------------------------------------------------------------------------

/** いま何問目か（0 から始まるインデックス） */
let currentQuestionIndex = 0;

/** 各問で選んだ value を順番に入れる（例: ["heavy", "japanese"]） */
const selectedValues = [];

// ---------------------------------------------------------------------------
// ③ DOM 要素の取得（id で HTML と結びつける）
// ---------------------------------------------------------------------------

const screenTitle = document.getElementById("screen-title");
const screenQuiz = document.getElementById("screen-quiz");
const screenResult = document.getElementById("screen-result");

const btnStart = document.getElementById("btn-start");
const btnRetry = document.getElementById("btn-retry");

const quizProgress = document.getElementById("quiz-progress");
const quizQuestion = document.getElementById("quiz-question");
const quizChoices = document.getElementById("quiz-choices");

const resultGenre = document.getElementById("result-genre");
const resultText = document.getElementById("result-text");

// ---------------------------------------------------------------------------
// ④ 画面表示の切り替え（どれか1つだけ見えるようにする）
// ---------------------------------------------------------------------------

/**
 * 3つの画面のうち、指定した名前だけ表示する
 * @param {"title" | "quiz" | "result"} name - 表示したい画面
 */
function showScreen(name) {
  // いったん全部隠す（CSS クラス is-hidden で display: none）
  screenTitle.classList.add("is-hidden");
  screenQuiz.classList.add("is-hidden");
  screenResult.classList.add("is-hidden");

  // アクセシビリティ: 隠れた画面は aria-hidden を true に
  screenTitle.setAttribute("aria-hidden", "true");
  screenQuiz.setAttribute("aria-hidden", "true");
  screenResult.setAttribute("aria-hidden", "true");

  if (name === "title") {
    screenTitle.classList.remove("is-hidden");
    screenTitle.setAttribute("aria-hidden", "false");
  } else if (name === "quiz") {
    screenQuiz.classList.remove("is-hidden");
    screenQuiz.setAttribute("aria-hidden", "false");
  } else if (name === "result") {
    screenResult.classList.remove("is-hidden");
    screenResult.setAttribute("aria-hidden", "false");
  }
}

// ---------------------------------------------------------------------------
// ⑤ 質問画面の描画
// ---------------------------------------------------------------------------

/**
 * 現在のインデックスに応じて、質問文とボタンを作り直す
 */
function renderQuestion() {
  const q = QUESTIONS[currentQuestionIndex];
  const total = QUESTIONS.length;
  const n = currentQuestionIndex + 1;

  // 「質問 1 / 2」のような進捗表示
  quizProgress.textContent = `質問 ${n} / ${total}`;

  // 質問文
  quizQuestion.textContent = q.text;

  // いったん選択肢エリアを空にしてから、ボタンを追加し直す
  quizChoices.innerHTML = "";

  q.choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-choice";
    button.textContent = choice.label;
    // クリックされたら、その選択肢の value を記録して次へ
    button.addEventListener("click", () => onChoose(choice.value));
    quizChoices.appendChild(button);
  });
}

/**
 * 選択肢が押されたときの処理
 * @param {string} value - QUESTIONS 内で定義した value（例: "heavy"）
 */
function onChoose(value) {
  // 答えを配列に保存
  selectedValues.push(value);

  // まだ次の質問があるか判定
  if (currentQuestionIndex < QUESTIONS.length - 1) {
    currentQuestionIndex += 1;
    renderQuestion();
    return;
  }

  // 最後の質問まで終わったら結果へ
  showResult();
}

// ---------------------------------------------------------------------------
// ⑥ 結果画面の表示
// ---------------------------------------------------------------------------

/**
 * selectedValues から結果キーを組み立て、RESULT_TABLE を参照する
 */
function showResult() {
  // 2問ある前提で、0番目と1番目を "_" でつなぐ
  const key = `${selectedValues[0]}_${selectedValues[1]}`;
  const data = RESULT_TABLE[key];

  // 万が一キーが無いときの安全策（データ編集ミス用）
  if (!data) {
    resultGenre.textContent = "結果を表示できませんでした";
    resultText.textContent =
      "RESULT_TABLE にキー「" + key + "」がありません。script.js を確認してください。";
    showScreen("result");
    return;
  }

  resultGenre.textContent = data.genre;
  resultText.textContent = data.description;
  showScreen("result");
}

// ---------------------------------------------------------------------------
// ⑦ 最初からやり直す
// ---------------------------------------------------------------------------

function resetDiagnosis() {
  currentQuestionIndex = 0;
  selectedValues.length = 0; // 配列を空にする
  showScreen("title");
}

// ---------------------------------------------------------------------------
// ⑧ イベント登録（ページ読み込み完了後に実行）
// ---------------------------------------------------------------------------

btnStart.addEventListener("click", () => {
  // 状態を初期化してから質問1へ
  currentQuestionIndex = 0;
  selectedValues.length = 0;
  renderQuestion();
  showScreen("quiz");
});

btnRetry.addEventListener("click", () => {
  resetDiagnosis();
});

// 最初はタイトル画面だけ表示されている想定（HTML 側で制御）
