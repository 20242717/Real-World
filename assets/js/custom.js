document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("contact-form");
  const resultsDiv = document.getElementById("form-results");
  const popup = document.getElementById("success-popup");
  const submitBtn = form.querySelector("button[type='submit']");

  // Disable submit button at start
  submitBtn.disabled = true;

  // Real-time validation rules
  const fields = {
    name: /^[A-Za-z ]{2,}$/,
    surname: /^[A-Za-z ]{2,}$/,
    email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
    address: /^.{3,}$/,
    rating1: /^[1-9]$|10/,
    rating2: /^[1-9]$|10/,
    rating3: /^[1-9]$|10/
  };

  const formInputs = form.querySelectorAll("input");

  formInputs.forEach(input => {
    let error = document.createElement("div");
    error.classList.add("error-text");
    error.innerText = "Invalid input";
    input.insertAdjacentElement("afterend", error);

    input.addEventListener("input", () => {
      validateField(input, fields[input.name], error);
      validateForm();
    });
  });

  function validateField(input, rule, errorBox) {
    if (!rule.test(input.value.trim())) {
      input.classList.add("input-error");
      input.classList.remove("input-success");
      errorBox.classList.add("active");
      return false;
    } else {
      input.classList.remove("input-error");
      input.classList.add("input-success");
      errorBox.classList.remove("active");
      return true;
    }
  }

  function validateForm() {
    const allValid = [...formInputs].every(input => {
      if (fields[input.name]) {
        return fields[input.name].test(input.value.trim());
      }
      return true;
    });

    submitBtn.disabled = !allValid;
  }

  // === PHONE NUMBER MASKING ===
  const phoneInput = document.getElementById("phone");

  phoneInput.addEventListener("input", () => {
    let digits = phoneInput.value.replace(/\D/g, "");
    
    if (!digits.startsWith("3706")) {
      digits = "3706" + digits.substring(4);
    }

    let formatted = "+370 6";

    if (digits.length > 4)
      formatted += digits.substring(4, 7);

    if (digits.length > 7)
      formatted += " " + digits.substring(7, 11);

    phoneInput.value = formatted;
    validateForm();
  });

  // === FORM SUBMIT HANDLING ===
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const data = {
      name: form.name.value.trim(),
      surname: form.surname.value.trim(),
      email: form.email.value.trim(),
      phone: phoneInput.value,
      address: form.address.value.trim(),
      rating1: form.rating1.value,
      rating2: form.rating2.value,
      rating3: form.rating3.value
    };

    console.log("Form submitted:", data);

    // Calculate average rating
    const avg =
      (Number(data.rating1) + Number(data.rating2) + Number(data.rating3)) / 3;

    // Display results
    resultsDiv.innerHTML = `
      <p><strong>Name:</strong> ${data.name}</p>
      <p><strong>Surname:</strong> ${data.surname}</p>
      <p><strong>Email:</strong> ${data.email}</p>
      <p><strong>Phone:</strong> ${data.phone}</p>
      <p><strong>Address:</strong> ${data.address}</p>
      <p><strong>Average Rating:</strong> <span id="avg-rating">${avg.toFixed(1)}</span></p>
    `;

    // Color code AVG
    const avgBox = document.getElementById("avg-rating");
    if (avg < 4) avgBox.style.color = "red";
    else if (avg < 7) avgBox.style.color = "orange";
    else avgBox.style.color = "green";

    // Show popup
    popup.classList.add("show");
    setTimeout(() => popup.classList.remove("show"), 3000);

    form.reset();
    submitBtn.disabled = true;
  });
});
// =========================================
// LAB 12 — MEMORY GAME (with timer + best score)
// =========================================

document.addEventListener("DOMContentLoaded", function () {
  const board = document.getElementById("memory-grid");
  if (!board) return; // safety – only run on this page

  const difficultySelect = document.getElementById("memory-difficulty");
  const startBtn = document.getElementById("memory-start");
  const restartBtn = document.getElementById("memory-restart");
  const movesSpan = document.getElementById("memory-moves");
  const matchesSpan = document.getElementById("memory-matches");
  const winMessage = document.getElementById("memory-win");
  const timerSpan = document.getElementById("memory-timer");
  const bestEasySpan = document.getElementById("memory-best-easy");
  const bestHardSpan = document.getElementById("memory-best-hard");

  const SYMBOLS = ["🍕","🍔","🍟","🌮","🍩","🍎","🍇","🍓","🍉","🍫","🍪","🍿"];

  const BEST_KEY = "memoryGameBestScores";

  let flippedCards = [];
  let lockBoard = false;
  let moves = 0;
  let matches = 0;
  let totalPairs = 0;
  let currentDifficulty = "easy";

  let timerId = null;
  let seconds = 0;

  let bestScores = { easy: null, hard: null };

  // ---- Best score helpers (optional task 1) ----
  function loadBestScores() {
    try {
      const stored = localStorage.getItem(BEST_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        bestScores.easy = parsed.easy ?? null;
        bestScores.hard = parsed.hard ?? null;
      }
    } catch (e) {
      // ignore localStorage errors
    }
    renderBestScores();
  }

  function saveBestScores() {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(bestScores));
    } catch (e) {
      // ignore
    }
  }

  function renderBestScores() {
    if (bestEasySpan) {
      bestEasySpan.textContent =
        bestScores.easy != null ? bestScores.easy + " moves" : "--";
    }
    if (bestHardSpan) {
      bestHardSpan.textContent =
        bestScores.hard != null ? bestScores.hard + " moves" : "--";
    }
  }

  // ---- Timer helpers (optional task 2) ----
  function updateTimer() {
    if (!timerSpan) return;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    timerSpan.textContent = mins + ":" + String(secs).padStart(2, "0");
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function resetTimer() {
    stopTimer();
    seconds = 0;
    updateTimer();
  }

  function startTimer() {
    resetTimer();
    timerId = setInterval(function () {
      seconds++;
      updateTimer();
    }, 1000);
  }

  // ---- Stats helpers ----
  function updateStats() {
    if (movesSpan) movesSpan.textContent = moves;
    if (matchesSpan) matchesSpan.textContent = matches + " / " + totalPairs;
  }

  function resetStats() {
    moves = 0;
    matches = 0;
    updateStats();
    if (winMessage) winMessage.textContent = "";
  }

  // ---- Board setup ----
  function setupBoard() {
    currentDifficulty = difficultySelect ? difficultySelect.value : "easy";

    const pairsCount = currentDifficulty === "hard" ? 12 : 6;
    totalPairs = pairsCount;

    const chosen = SYMBOLS.slice(0, pairsCount);
    let deck = chosen.concat(chosen); // create pairs

    // shuffle
    deck.sort(function () {
      return Math.random() - 0.5;
    });

    // reset state
    board.innerHTML = "";
    flippedCards = [];
    lockBoard = false;
    resetStats();
    resetTimer();

    // change grid class
    board.classList.remove("memory-grid-easy", "memory-grid-hard");
    board.classList.add(
      currentDifficulty === "hard" ? "memory-grid-hard" : "memory-grid-easy"
    );

    // create cards dynamically
    deck.forEach(function (symbol) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "memory-card";
      card.dataset.symbol = symbol;

      const inner = document.createElement("span");
      inner.className = "memory-card-inner";

      const front = document.createElement("span");
      front.className = "memory-card-front";

      const back = document.createElement("span");
      back.className = "memory-card-back";
      back.textContent = symbol;

      inner.appendChild(front);
      inner.appendChild(back);
      card.appendChild(inner);

      card.addEventListener("click", onCardClick);

      board.appendChild(card);
    });

    updateStats();
  }

  // ---- Card click + matching ----
  function onCardClick(e) {
    const card = e.currentTarget;

    if (lockBoard) return;
    if (card.classList.contains("flipped") || card.classList.contains("matched"))
      return;

    // start timer on very first action
    if (moves === 0 && flippedCards.length === 0 && !timerId) {
      startTimer();
    }

    card.classList.add("flipped");
    flippedCards.push(card);

    if (flippedCards.length === 2) {
      lockBoard = true;
      moves++;
      updateStats();

      const [c1, c2] = flippedCards;

      if (c1.dataset.symbol === c2.dataset.symbol) {
        // match
        c1.classList.add("matched");
        c2.classList.add("matched");
        matches++;
        flippedCards = [];
        lockBoard = false;
        updateStats();

        if (matches === totalPairs) {
          handleWin();
        }
      } else {
        setTimeout(function () {
          c1.classList.remove("flipped");
          c2.classList.remove("flipped");
          flippedCards = [];
          lockBoard = false;
        }, 900);
      }
    }
  }

  function handleWin() {
    stopTimer();
    if (winMessage) {
      winMessage.textContent =
        "You matched all pairs in " +
        moves +
        " moves (" +
        timerSpan.textContent +
        ").";
    }

    const key = currentDifficulty === "hard" ? "hard" : "easy";
    const previousBest = bestScores[key];

    if (previousBest == null || moves < previousBest) {
      bestScores[key] = moves;
      saveBestScores();
      renderBestScores();
    }
  }

  // ---- Event wiring ----
  if (startBtn) {
    startBtn.addEventListener("click", function () {
      setupBoard();
      startTimer();
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener("click", function () {
      setupBoard();
    });
  }

  if (difficultySelect) {
    difficultySelect.addEventListener("change", function () {
      setupBoard();
    });
  }

  // initial load
  loadBestScores();
  setupBoard();
});



/* ===============================
   TIC TAC TOE GAME
================================ */

document.addEventListener("DOMContentLoaded", function () {
  const cells = document.querySelectorAll(".cell");
  const statusText = document.getElementById("game-status");

  // If the section is not on the page, stop safely
  if (!cells.length || !statusText) return;

  let currentPlayer = "X";
  let gameActive = true;
  let tttBoard = ["", "", "", "", "", "", "", "", ""];

  const winConditions = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  // Add click listeners
  cells.forEach((cell, index) => {
    cell.addEventListener("click", () => handleClick(cell, index));
  });

  function handleClick(cell, index) {
    if (tttBoard[index] !== "" || !gameActive) return;

    tttBoard[index] = currentPlayer;
    cell.textContent = currentPlayer;

    checkResult();
  }

  function checkResult() {
    let roundWon = false;

    for (let condition of winConditions) {
      const [a, b, c] = condition;

      if (
        tttBoard[a] &&
        tttBoard[a] === tttBoard[b] &&
        tttBoard[a] === tttBoard[c]
      ) {
        roundWon = true;
        break;
      }
    }

    if (roundWon) {
      statusText.textContent = `Player ${currentPlayer} wins!`;
      gameActive = false;
      return;
    }

    if (!tttBoard.includes("")) {
      statusText.textContent = "It's a draw!";
      gameActive = false;
      return;
    }

    currentPlayer = currentPlayer === "X" ? "O" : "X";
    statusText.textContent = `Player ${currentPlayer}'s turn`;
  }

  // Make resetGame GLOBAL so the button works
  window.resetGame = function () {
    tttBoard = ["", "", "", "", "", "", "", "", ""];
    gameActive = true;
    currentPlayer = "X";
    statusText.textContent = "Player X's turn";
    cells.forEach(cell => (cell.textContent = ""));
  };

  // Initial text
  statusText.textContent = "Player X's turn";
});
