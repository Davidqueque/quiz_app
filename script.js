class QuizMasterApp {
  constructor() {
    /** @type {QuizState} */
    this.state = {
      questions: [],
      currentQuestion: 0,
      score: 0,
      correctAnswers: 0,
      timeRemaining: 30,
      isActive: false,
      selectedCategory: "",
      selectedDifficulty: "",
      totalTimeUsed: 0,
    };

    this.timerInterval = null;
    this.init();
  }

  init() {
    this.bindEvents();
    this.showWelcomeScreen();
  }

  bindEvents() {
    // Category selection
    document.getElementById("categoryGrid")?.addEventListener("click", (e) => {
      if (e.target.classList.contains("category-btn")) {
        this.selectCategory(e.target);
      }
    });

    // Difficulty selection
    document
      .getElementById("difficultyGrid")
      ?.addEventListener("click", (e) => {
        if (e.target.classList.contains("difficulty-btn")) {
          this.selectDifficulty(e.target);
        }
      });

    // Start quiz
    document.getElementById("startQuiz")?.addEventListener("click", () => {
      this.startQuiz();
    });

    // Play again
    document.getElementById("playAgain")?.addEventListener("click", () => {
      this.resetQuiz();
      this.startQuiz();
    });

    // New category
    document.getElementById("newCategory")?.addEventListener("click", () => {
      this.resetQuiz();
      this.showWelcomeScreen();
    });
  }

  selectCategory(button) {
    // Remove previous selection
    document.querySelectorAll(".category-btn").forEach((btn) => {
      btn.classList.remove("selected");
    });

    // Select current
    button.classList.add("selected");
    this.state.selectedCategory = button.dataset.category;
    this.updateStartButton();
  }

  selectDifficulty(button) {
    // Remove previous selection
    document.querySelectorAll(".difficulty-btn").forEach((btn) => {
      btn.classList.remove("selected");
    });

    // Select current
    button.classList.add("selected");
    this.state.selectedDifficulty = button.dataset.difficulty;
    this.updateStartButton();
  }

  updateStartButton() {
    const startBtn = document.getElementById("startQuiz");
    if (this.state.selectedCategory && this.state.selectedDifficulty) {
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Start Quiz";
    } else {
      startBtn.disabled = true;
      startBtn.textContent = "Select Category & Difficulty";
    }
  }

  async startQuiz() {
    const loadingEl = document.getElementById("startLoading");
    const errorEl = document.getElementById("startError");

    try {
      if (loadingEl) loadingEl.style.display = "block";
      if (errorEl) errorEl.style.display = "none";

      await this.loadQuestions();
      this.showQuizScreen();
      this.startTimer();
      this.displayCurrentQuestion();
    } catch (error) {
      console.error("Error starting quiz:", error);
      if (errorEl) {
        errorEl.textContent = "Failed to load questions. Please try again.";
        errorEl.style.display = "block";
      }
    } finally {
      if (loadingEl) loadingEl.style.display = "none";
    }
  }

  async loadQuestions() {
    const url = `https://opentdb.com/api.php?amount=10&category=${this.state.selectedCategory}&difficulty=${this.state.selectedDifficulty}&type=multiple`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error("No questions available for selected parameters");
    }

    this.state.questions = data.results.map((q) => ({
      ...q,
      question: this.decodeHtml(q.question),
      correct_answer: this.decodeHtml(q.correct_answer),
      incorrect_answers: q.incorrect_answers.map((a) => this.decodeHtml(a)),
    }));
  }

  decodeHtml(html) {
    const txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
  }

  displayCurrentQuestion() {
    const question = this.state.questions[this.state.currentQuestion];
    if (!question) return;

    document.getElementById("questionCounter").textContent = `${
      this.state.currentQuestion + 1
    }/10`;
    document.getElementById("questionNumber").textContent = `Question ${
      this.state.currentQuestion + 1
    } of 10`;
    document.getElementById("questionText").textContent = question.question;

    const progress = ((this.state.currentQuestion + 1) / 10) * 100;
    document.getElementById("progressFill").style.width = `${progress}%`;

    const answers = [
      ...question.incorrect_answers,
      question.correct_answer,
    ].sort(() => Math.random() - 0.5);

    // Display answers
    const answersGrid = document.getElementById("answersGrid");
    answersGrid.innerHTML = answers
      .map(
        (answer, index) => `
                    <button class="answer-btn" data-answer="${answer}">
                        ${String.fromCharCode(65 + index)}. ${answer}
                    </button>
                `
      )
      .join("");

    answersGrid.addEventListener("click", (e) => {
      if (e.target.classList.contains("answer-btn")) {
        this.selectAnswer(e.target);
      }
    });

    this.state.timeRemaining = 30;
    this.state.isActive = true;
  }

  selectAnswer(button) {
    if (!this.state.isActive) return;

    this.state.isActive = false;
    clearInterval(this.timerInterval);

    const selectedAnswer = button.dataset.answer;
    const currentQuestion = this.state.questions[this.state.currentQuestion];
    const isCorrect = selectedAnswer === currentQuestion.correct_answer;

    if (isCorrect) {
      this.state.correctAnswers++;
      const timeBonus = Math.floor(this.state.timeRemaining * 2);
      const difficultyMultiplier = this.getDifficultyMultiplier();
      this.state.score += (100 + timeBonus) * difficultyMultiplier;
      button.classList.add("correct");
    } else {
      button.classList.add("incorrect");
      document.querySelectorAll(".answer-btn").forEach((btn) => {
        if (btn.dataset.answer === currentQuestion.correct_answer) {
          btn.classList.add("correct");
        }
      });
    }

    document.querySelectorAll(".answer-btn").forEach((btn) => {
      btn.classList.add("disabled");
    });

    document.getElementById(
      "currentScore"
    ).textContent = `Score: ${this.state.score}`;

    setTimeout(() => {
      this.nextQuestion();
    }, 2000);
  }

  nextQuestion() {
    this.state.currentQuestion++;

    if (this.state.currentQuestion >= this.state.questions.length) {
      this.showResults();
    } else {
      this.displayCurrentQuestion();
      this.startTimer();
    }
  }

  startTimer() {
    this.timerInterval = setInterval(() => {
      this.state.timeRemaining--;
      document.getElementById("timer").textContent = this.state.timeRemaining;

      if (this.state.timeRemaining <= 0) {
        this.selectAnswer({ dataset: { answer: null } }); // Time out
      }
    }, 1000);
  }

  getDifficultyMultiplier() {
    switch (this.state.selectedDifficulty) {
      case "easy":
        return 1;
      case "medium":
        return 1.5;
      case "hard":
        return 2;
      default:
        return 1;
    }
  }

  showResults() {
    this.hideAllScreens();
    document.getElementById("resultsScreen").style.display = "block";

    const accuracy = Math.round((this.state.correctAnswers / 10) * 100);
    const timeBonus = Math.floor(this.state.score * 0.1);

    document.getElementById("finalScore").textContent = this.state.score;
    document.getElementById("correctCount").textContent =
      this.state.correctAnswers;
    document.getElementById("accuracy").textContent = `${accuracy}%`;
    document.getElementById("timeBonus").textContent = timeBonus;

    const messageEl = document.getElementById("performanceMessage");
    if (accuracy >= 90) {
      messageEl.textContent = "🌟 Outstanding! You're a quiz master!";
    } else if (accuracy >= 70) {
      messageEl.textContent = "👏 Great job! You know your stuff!";
    } else if (accuracy >= 50) {
      messageEl.textContent = "👍 Not bad! Keep practicing!";
    } else {
      messageEl.textContent = "💪 Don't give up! Try again and improve!";
    }
  }

  resetQuiz() {
    this.state = {
      questions: [],
      currentQuestion: 0,
      score: 0,
      correctAnswers: 0,
      timeRemaining: 30,
      isActive: false,
      selectedCategory: this.state.selectedCategory,
      selectedDifficulty: this.state.selectedDifficulty,
      totalTimeUsed: 0,
    };

    clearInterval(this.timerInterval);
  }

  showWelcomeScreen() {
    this.hideAllScreens();
    document.getElementById("welcomeScreen").style.display = "block";

    document
      .querySelectorAll(".category-btn, .difficulty-btn")
      .forEach((btn) => {
        btn.classList.remove("selected");
      });

    this.state.selectedCategory = "";
    this.state.selectedDifficulty = "";
    this.updateStartButton();
  }

  showQuizScreen() {
    this.hideAllScreens();
    document.getElementById("quizScreen").style.display = "block";
  }

  hideAllScreens() {
    document.getElementById("welcomeScreen").style.display = "none";
    document.getElementById("quizScreen").style.display = "none";
    document.getElementById("resultsScreen").style.display = "none";
  }
}

// Initialize the app
document.addEventListener("DOMContentLoaded", () => {
  new QuizMasterApp();
});
