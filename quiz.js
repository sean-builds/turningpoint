/* TURNING POINT - short post-mission history quiz. */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  const Quiz = {
    app: null,
    missionId: null,
    questions: [],
    index: 0,
    correct: 0,
    answered: false,
    mount: null,
    onDone: null,

    start(app, missionId, mount, onDone) {
      const history = TP.getHistory(missionId);
      this.app = app;
      this.missionId = missionId;
      this.questions = history && history.quiz ? history.quiz.slice(0, 3) : [];
      this.index = 0;
      this.correct = 0;
      this.answered = false;
      this.mount = mount;
      this.onDone = onDone;
      this.render();
    },

    render() {
      if (!this.mount) return;
      const q = this.questions[this.index];
      if (!q) return this.finish();
      const letters = ['A', 'B', 'C', 'D'];
      this.mount.innerHTML =
        '<section class="quiz-card panel-card">' +
          '<div class="eyebrow">FIELD DEBRIEF · QUESTION ' + (this.index + 1) + ' / ' + this.questions.length + '</div>' +
          '<div class="quiz-progress"><i style="width:' + ((this.index / this.questions.length) * 100) + '%"></i></div>' +
          '<h2>' + esc(q.q) + '</h2>' +
          '<div class="quiz-options">' + q.a.map((answer, i) =>
            '<button class="quiz-option" data-answer="' + i + '"><b>' + letters[i] + '</b><span>' + esc(answer) + '</span></button>'
          ).join('') + '</div>' +
          '<div class="quiz-feedback" aria-live="polite"></div>' +
        '</section>';

      this.mount.querySelectorAll('[data-answer]').forEach((button) => {
        button.addEventListener('click', () => this.answer(Number(button.dataset.answer)));
      });
    },

    answer(choice) {
      if (this.answered) return;
      this.answered = true;
      const q = this.questions[this.index];
      const right = choice === q.correct;
      if (right) this.correct++;
      TP.audio.ui(right ? 'correct' : 'wrong');

      const buttons = this.mount.querySelectorAll('[data-answer]');
      buttons.forEach((button, i) => {
        button.disabled = true;
        if (i === q.correct) button.classList.add('correct');
        if (i === choice && !right) button.classList.add('wrong');
      });

      const feedback = this.mount.querySelector('.quiz-feedback');
      feedback.innerHTML =
        '<div class="feedback-result ' + (right ? 'is-correct' : 'is-wrong') + '">' +
          (right ? 'CORRECT · +100 HISTORY XP' : 'NOT QUITE') +
        '</div>' +
        '<p>' + esc(q.why) + '</p>' +
        '<button class="primary-button quiz-next">' +
          (this.index + 1 < this.questions.length ? 'NEXT QUESTION' : 'VIEW RESULTS') +
        '</button>';
      feedback.querySelector('.quiz-next').addEventListener('click', () => {
        this.index++;
        this.answered = false;
        if (this.index >= this.questions.length) this.finish();
        else this.render();
      });
    },

    finish() {
      const perfect = this.questions.length > 0 && this.correct === this.questions.length;
      const earned = this.correct * TP.XP.quizCorrect + (perfect ? TP.XP.quizPerfect : 0);
      const rec = TP.save.mission(this.missionId);
      const previousCorrect = rec.quizScore || 0;
      const previousPerfect = previousCorrect === this.questions.length;
      const previousAward = previousCorrect * TP.XP.quizCorrect + (previousPerfect ? TP.XP.quizPerfect : 0);
      const newXp = Math.max(0, earned - previousAward);
      rec.quizScore = Math.max(previousCorrect, this.correct);
      if (newXp) TP.save.addXp(newXp);
      else TP.save.save();
      if (this.app.pendingResult) this.app.pendingResult.xpEarned += newXp;

      if (this.onDone) {
        this.onDone({ correct: this.correct, total: this.questions.length, perfect: perfect, xp: newXp });
      }
    }
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  TP.quiz = Quiz;
})(window);
