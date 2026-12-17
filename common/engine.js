phina.globalize();

const SCREEN_WIDTH = 640;
const SCREEN_HEIGHT = 960;
const NOTE_TRAVEL_MS = SONG_DATA.noteTravelMs || 1800;
const HIT_WINDOW_MS = SONG_DATA.hitWindowMs || 230;
const PERFECT_WINDOW_MS = Math.min(120, HIT_WINDOW_MS);
const NOTE_START_X = 500;
const JUDGE_X = 282;
const MOUTH_TALK_MS = SONG_DATA.mouthTalkMs || 1100;
const MOUTH_OPEN_MIN_MS = 70;
const MOUTH_OPEN_MAX_MS = 140;
const MOUTH_CLOSED_MIN_MS = 90;
const MOUTH_CLOSED_MAX_MS = 220;
const RETRY_LOCK_MS = 1000;
const BPM = SONG_DATA.bpm || 100;
const BEAT_MS = 60000 / BPM;
const FACE_BASE_Y = 700;
const FACE_BOUNCE_Y_HIGHT = 30;
const FACE_BOUNCE_Y_LOW = 8;
const FACE_BOUNCE_UP_MS = 90;
const FACE_BOUNCE_DOWN_MS = 150;

const ASSETS = {
  image: Object.assign({
    face1: "../common/face1.png",
    face2: "../common/face2.png",
    button: "../common/button.png",
    load: "../common/load.png",
    mark: "../common/mark.png",
    backbutton: "../common/backbutton.png",
  }, SONG_DATA.images),
  // 音楽はHTMLAudioElementで読み込むため、phina.jsには登録しない。
  sound: {
    yeah: "../common/yeah.mp3",
    gameover: "../common/gameover.mp3",
  },
};

const VISUAL_EVENTS = SONG_DATA.visualEvents;
const NOTE_TIMES = SONG_DATA.noteTimes;

phina.define("MainScene", {
  superClass: "DisplayScene",

  init: function() {
    this.superInit({
      width: SCREEN_WIDTH,
      height: SCREEN_HEIGHT,
      backgroundColor: "#ecf0f1",
    });

    this.playing = false;
    this.gameOver = false;
    this.cleared = false;
    this.paused = false;
    this.pauseStartTime = 0;
    this.pausedAtMs = 0;
    // 完成音源はWeb AudioではなくHTML Audioで再生する。
    this.music = new Audio(SONG_DATA.music);
    this.music.preload = "auto";
    this.music.loop = false;
    this.music.onended = function() {
      if (this.playing && !this.gameOver) this.clearGame();
    }.bind(this);
    this.nextVisualIndex = 0;
    this.nextNoteIndex = 0;
    this.noteSprites = [];
    this.perfectCount = 0;
    this.goodCount = 0;
    this.judgementLabels = [];
    this.mouthTalking = false;
    this.mouthOpen = false;
    this.mouthTalkEndMs = 0;
    this.nextMouthChangeMs = 0;
    this.retryUnlockTime = 0;
    this.lastFaceBeat = -1;
    
    this.face_bounce_y = FACE_BOUNCE_Y_LOW;


    // 上部の学習表示領域。
    // 背景を先に作り、その後にvisualLayerを作る。
    // phina.jsは後から追加したDisplayElementほど手前に描画されるため、
    // 学習画像が背景ボックスの裏へ回らない。
    this.visualBackground = RectangleShape({
      width: 620,
      height: 580,
      fill: "transparent",
      // stroke: "#555555",
      strokeWidth: 0,
    }).addChildTo(this).setPosition(320, 300);

    // visualLayerは画面原点(0,0)のまま使用。
    // 620x580の画像をすべて(320,300)へ重ねる。
    this.visualLayer = DisplayElement().addChildTo(this);

    Sprite("board01")
      .addChildTo(this.visualLayer)
      .setPosition(320, 300);

    // 下部左: 口閉じ/口開きの2枚を同じ位置・同じサイズで重ねる。
    // setImage()は画像切替時に元画像サイズへ戻る場合があるため使わない。
    this.faceClosed = Sprite("face1")
      .addChildTo(this)
      .setPosition(105, 700)
      .setSize(170, 170);

    this.faceOpen = Sprite("face2")
      .addChildTo(this)
      .setPosition(105, 700)
      .setSize(170, 170);
    this.faceOpen.visible = false;

    // 下部中央: 判定ラインとノーツ通路。
    // RectangleShape({
    //   width: 300,
    //   height: 120,
    //   // fill: "#262a30",
    //   // stroke: "#60656d",
    //   fill: "#2c3e50",
    //   stroke: "#000",
    //   strokeWidth: 3,
    //   cornerRadius: 18,
    // }).addChildTo(this).setPosition(335, 700);

    Sprite("load").setSize(300, 120).addChildTo(this).setPosition(335, 700);

    // this.judgeCircle = CircleShape({
    //   radius: 34,
    //   // fill: "#353a42",
    //   // stroke: "#f4d35e",
    //   fill: "transparent",
    //   stroke: "#fff",
    //   strokeWidth: 3,
    // }).addChildTo(this).setPosition(JUDGE_X, 700);

    Sprite("mark").addChildTo(this).setPosition(JUDGE_X, 700);

    // Label({
    //   text: "HIT",
    //   fontSize: 18,
    //   fontWeight: "bold",
    //   // fill: "#f4d35e",
    //   fill: "#fff",
    // }).addChildTo(this).setPosition(JUDGE_X, 700);

    // 下部右: 唯一の入力ボタン。
    // this.hitButton = Button({
    //   text: "START",
    //   width: 140,
    //   height: 140,
    //   fontSize: 31,
    //   // fill: "#c74636",
    //   // stroke: "#7e291f",
    //   fill: "#e67e22",
    //   stroke: "#000",
    //   strokeWidth: 10,
    //   fontColor: "white",
    //   cornerRadius: 70,
    // }).addChildTo(this).setPosition(545, 700);
    this.hitButton = Sprite("button")
    .setSize(120, 120)
    .addChildTo(this).setPosition(545, 700).setInteractive(true);
    this.hitButtonLabel = Label({
      text: "START",
      fontSize: 28,
      fontWeight: "bold",
      fill: "#000"
    }).addChildTo(this).setPosition(545, 700);
    // 押し始めた瞬間の役割を記録する。
    // PUSH中にGAME OVERへ遷移しても、その同じクリックをRETRYとして扱わない。
    this.mainButtonPressMode = "start";
    this.hitButton.onpointstart = function() {
      if (this.playing && !this.gameOver) {
        this.mainButtonPressMode = "push";
      } else if (this.gameOver) {
        this.mainButtonPressMode = "retry";
      } else {
        this.mainButtonPressMode = "start";
      }
    }.bind(this);
    this.hitButton.onpointstart = function() {
      this.handleMainButton();
    }.bind(this);

    this.messageLabel = Label({
      text: "STARTボタンで始まります",
      fontSize: 25,
      fontWeight: "bold",
      fill: "#000",
    }).addChildTo(this).setPosition(320, 785);

    // 開発用PAUSE。停止時刻を画面とConsoleに表示する。
    // this.pauseButton = Button({
    //   text: "PAUSE",
    //   width: 125,
    //   height: 48,
    //   fontSize: 19,
    //   fill: "#555b63",
    //   fontColor: "white",
    //   cornerRadius: 10,
    // }).addChildTo(this).setPosition(565, 30);
    // this.pauseButton.onpush = function() {
    //   this.togglePause();
    // }.bind(this);

    this.pauseTimeLabel = Label({
      text: "",
      fontSize: 19,
      fontWeight: "bold",
      fill: "#f4d35e",
      align: "right",
    }).addChildTo(this).setPosition(450, 30);

    // 曲選択へ戻る。ゲーム操作部やXの下部UIと干渉しないよう右上寄りの隙間に配置。
    // this.backButton = Button({
    //   text: "曲選択",
    //   width: 105,
    //   height: 42,
    //   fontSize: 18,
    //   fill: "#fff",
    //   stroke: "#000",
    //   strokeWidth: 3,
    //   fontColor: "black",
    //   cornerRadius: 10,
    // }).addChildTo(this).setPosition(320, 835);

    this.backButton = Sprite("backbutton")
    .addChildTo(this).setPosition(320, 835).setInteractive(true);

    Label({
      text: "曲選択",
      fontSize: 18,
    }).addChildTo(this).setPosition(320, 835);

    this.backButton.onpointstart = function() {
      this.stopMusicAudio();
      window.location.href = "../";
    }.bind(this);

  },

  handleMainButton: function() {
    this.animatePushButton();

    // プレイ中はPUSH
    if (this.playing && !this.gameOver) {
      this.tryHit();
      return;
    }

    // GAME OVER直後はRETRY禁止
    if (this.gameOver) {
      if (performance.now() < this.retryUnlockTime) {
        return;
      }
    }

    // START / RETRY / REPLAY
    this.startGame();
  },

  // 音楽の実再生位置を唯一のゲーム時計にする。
  getMusicTimeMs: function() {
    const sec = this.music.currentTime;
    return Number.isFinite(sec) ? Math.max(0, sec * 1000) : 0;
  },

  stopMusicAudio: function() {
    this.music.pause();
    // 再生終了後も含め、次のSTARTは必ず曲頭から始める。
    try { this.music.currentTime = 0; } catch (error) {}
  },

  startGame: function() {
    if (this.playing) return;

    this.stopMusicAudio();
    this.clearVisuals();
    this.clearNotes();
    this.clearJudgementLabels();
    this.perfectCount = 0;
    this.goodCount = 0;
    this.playing = true;
    this.gameOver = false;
    this.cleared = false;
    this.paused = false;
    this.pauseStartTime = 0;
    this.pausedAtMs = 0;
    // this.pauseButton.text = "PAUSE";
    this.pauseTimeLabel.text = "";
    this.nextVisualIndex = 0;
    this.nextNoteIndex = 0;
    this.lastFaceBeat = -1;
    this.messageLabel.text = "タイミングよくボタンを押そう";
    this.hitButtonLabel.text = "PUSH";
    this.hitButton.alpha = 1;
    this.mainButtonPressMode = "push";
    this.stopMouthTalk();
    this.faceClosed.y = FACE_BASE_Y;
    this.faceOpen.y = FACE_BASE_Y;

    this.face_bounce_y = FACE_BOUNCE_Y_LOW;

    // ユーザーのSTART操作から直接play()を呼び出す（iOSの再生制限対策）。
    // 第2段階: ノーツ・画像・判定はmusic.currentTimeを参照する。
    const playRequest = this.music.play();
    if (playRequest && typeof playRequest.catch === "function") {
      playRequest.catch(function(error) {
        // 非同期の拒否がRETRY後に到着しても、新しい再生を壊さない。
        if (!this.playing || this.music.paused === false) return;
        console.error("HTML Audio playback failed:", error);
        this.playing = false;
        this.stopMouthTalk();
        this.hitButtonLabel.text = "START";
        this.messageLabel.text = "音声を再生できません。再度STARTしてください";
      }.bind(this));
    }
  },

  update: function(app) {
    // PAUSE中は入力、画像進行、ノーツ移動、MISS判定をすべて停止。
    if (this.paused) return;

    // Spaceキーも唯一のボタンと同じ。
    if (app.keyboard.getKeyDown("space")) {
      this.handleMainButton();
    }

    if (!this.playing) return;

    const elapsedMs = this.getMusicTimeMs();
    const elapsedSec = elapsedMs / 1000;

    this.updateFaceBeat(elapsedMs);
    this.updateMouth(elapsedMs);
    this.processVisualEvents(elapsedSec);
    this.createUpcomingNotes(elapsedMs);
    this.updateNotes(elapsedMs);
    this.checkMiss(elapsedMs);
  },

  togglePause: function() {
    if (!this.playing || this.gameOver) return;

    if (!this.paused) {
      this.paused = true;
      this.pauseStartTime = performance.now();
      this.pausedAtMs = this.getMusicTimeMs();
      this.stopMouthTalk();

      this.music.pause();

      const sec = this.pausedAtMs / 1000;
      // this.pauseButton.text = "RESUME";
      this.pauseTimeLabel.text = sec.toFixed(3) + " sec";
      console.log("PAUSE time: " + sec.toFixed(3) + " sec");
    } else {
      // HTML AudioのcurrentTimeは一時停止中も保持される。
      // performance.now()の開始時刻を補正する必要はない。
      this.paused = false;

      const resumeRequest = this.music.play();
      if (resumeRequest && typeof resumeRequest.catch === "function") {
        resumeRequest.catch(function(error) {
          console.error("HTML Audio resume failed:", error);
          // 再開に失敗した場合はゲーム時計も止める。
          this.paused = true;
          this.pauseStartTime = performance.now();
        }.bind(this));
      }

      // this.pauseButton.text = "PAUSE";
      this.pauseTimeLabel.text = "";
      console.log("RESUME from: " + (this.pausedAtMs / 1000).toFixed(3) + " sec");
    }
  },

  processVisualEvents: function(elapsedSec) {
    while (
      this.nextVisualIndex < VISUAL_EVENTS.length &&
      elapsedSec >= VISUAL_EVENTS[this.nextVisualIndex].time
    ) {
      const event = VISUAL_EVENTS[this.nextVisualIndex];

      if (event.action === "set") {
        this.clearVisuals();
      }

      if (event.action === "set" || event.action === "add") {
        Sprite(event.image)
          .addChildTo(this.visualLayer)
          .setPosition(320, 300);

        // 歌詞画像を追加したタイミングで口パク開始
        if (
          event.action === "add" &&
          event.image.startsWith("lyric")
        ) {
          this.startMouthTalk(elapsedSec * 1000);
        }
      }

      this.nextVisualIndex++;
    }
  },

  clearVisuals: function() {
    this.visualLayer.children.slice().forEach(function(child) {
      child.remove();
    });
  },

  createUpcomingNotes: function(elapsedMs) {
    while (this.nextNoteIndex < NOTE_TIMES.length) {
      const targetMs = NOTE_TIMES[this.nextNoteIndex] * 1000;
      if (targetMs - elapsedMs > NOTE_TRAVEL_MS) break;

      const note = CircleShape({
        radius: 25,
        fill: "#ffff00",
        stroke: "#000",
        strokeWidth: 4,
      }).addChildTo(this).setPosition(NOTE_START_X, 700);

      note.targetMs = targetMs;
      note.noteIndex = this.nextNoteIndex;
      this.noteSprites.push(note);
      this.nextNoteIndex++;
    }
  },

  updateNotes: function(elapsedMs) {
    this.noteSprites.forEach(function(note) {
      const remain = note.targetMs - elapsedMs;
      const progress = 1 - remain / NOTE_TRAVEL_MS;
      note.x = NOTE_START_X + (JUDGE_X - NOTE_START_X) * progress;
    });
  },

  // 入力直後の押し込み感。ボタンの役割にかかわらず短く反応する。
  animatePushButton: function() {
    this.hitButton.tweener.clear();
    this.hitButton.scaleX = 0.90;
    this.hitButton.scaleY = 0.90;
    this.hitButton.tweener
      .to({ scaleX: 1, scaleY: 1 }, 100, "easeOutQuad");
  },

  // GOOD時、判定位置から黄色い輪が広がって消える。
  showHitRipple: function() {
    const ring = CircleShape({
      radius: 34,
      fill: "rgba(255,255,255,0)",
      stroke: "#f4d35e",
      strokeWidth: 7,
    }).addChildTo(this).setPosition(JUDGE_X, 700);
    ring.alpha = 0.95;
    ring.scaleX = 0.65;
    ring.scaleY = 0.65;
    ring.tweener
      .to({ scaleX: 1.9, scaleY: 1.9, alpha: 0 }, 220, "easeOutQuad")
      .call(function() { ring.remove(); });
  },

  showJudgement: function(text, color) {
    const label = Label({
      text: text,
      fontSize: 31,
      fontWeight: "bold",
      fill: color,
      stroke: "#222222",
      strokeWidth: 4,
    }).addChildTo(this).setPosition(JUDGE_X, 620);
    label.alpha = 0;
    label.scaleX = 0.9;
    label.scaleY = 0.9;
    this.judgementLabels.push(label);
    label.tweener
      .to({ alpha: 1, scaleX: 1, scaleY: 1, y: 608 }, 150, "easeOutQuad")
      .to({ alpha: 0, y: 600 }, 450, "easeOutQuad")
      .call(function() {
        label.remove();
        this.judgementLabels = this.judgementLabels.filter(function(item) {
          return item !== label;
        });
      }.bind(this));
  },
  clearJudgementLabels: function() {
    this.judgementLabels.forEach(function(label) {
      label.tweener.clear();
      label.remove();
    });
    this.judgementLabels = [];
  },
  tryHit: function() {
    if (!this.playing || this.gameOver) return;

    const elapsedMs = this.getMusicTimeMs();
    if (this.noteSprites.length === 0) {
      this.endGame("早すぎ！", null);
      return;
    }

    let nearest = null;
    let nearestDiff = Infinity;

    this.noteSprites.forEach(function(note) {
      const diff = Math.abs(note.targetMs - elapsedMs);
      if (diff < nearestDiff) {
        nearest = note;
        nearestDiff = diff;
      }
    });

    if (nearest && nearestDiff <= HIT_WINDOW_MS) {
      nearest.remove();
      this.noteSprites = this.noteSprites.filter(function(note) {
        return note !== nearest;
      });
      this.showHitRipple();
      if (nearestDiff <= PERFECT_WINDOW_MS) {
        this.perfectCount++;
        this.face_bounce_y = FACE_BOUNCE_Y_HIGHT;
        this.showJudgement("PERFECT!", "#e4ae17");
      } else {
        this.goodCount++;
        this.face_bounce_y = FACE_BOUNCE_Y_LOW;
        this.showJudgement("GOOD!", "#ffffff");
      }
      // this.judgeCircle.tweener.clear()
      //   .to({ scaleX: 1.24, scaleY: 1.24 }, 70)00
      //   .to({ scaleX: 1, scaleY: 1 }, 90);
      this.visualLayer.setPosition(0, 0)
        .tweener.clear()
        .by({ y: -10 }, 10)
        .by({ y: 10 }, 300);
    } else {
      this.endGame("タイミングミス！", nearest);
    }
  },

  updateFaceBeat: function(elapsedMs) {
    const beat = Math.floor(elapsedMs / BEAT_MS);
    if (beat === this.lastFaceBeat) return;
    this.lastFaceBeat = beat;

    const self = this;

    // 口閉じ・口開きの2枚を同時に8pxだけ上下させる。
    [this.faceClosed, this.faceOpen].forEach(function(face) {
      face.y = FACE_BASE_Y;
      face.tweener.clear()
        .to({ y: FACE_BASE_Y - self.face_bounce_y }, FACE_BOUNCE_UP_MS, "easeOutQuad")
        .to({ y: FACE_BASE_Y }, self.face_bounce_y, "easeInQuad");
    });
  },

  startMouthTalk: function(elapsedMs) {
    this.mouthTalking = true;
    this.mouthTalkEndMs = elapsedMs + MOUTH_TALK_MS;
    if (this.nextMouthChangeMs <= elapsedMs) {
      this.nextMouthChangeMs = elapsedMs;
    }
  },

  updateMouth: function(elapsedMs) {
    if (!this.mouthTalking) return;
    if (elapsedMs >= this.mouthTalkEndMs) {
      this.stopMouthTalk();
      return;
    }
    if (elapsedMs < this.nextMouthChangeMs) return;

    this.mouthOpen = !this.mouthOpen;
    this.faceClosed.visible = !this.mouthOpen;
    this.faceOpen.visible = this.mouthOpen;

    let waitMs;
    if (this.mouthOpen) {
      waitMs = MOUTH_OPEN_MIN_MS + Math.random() * (MOUTH_OPEN_MAX_MS - MOUTH_OPEN_MIN_MS);
    } else {
      waitMs = MOUTH_CLOSED_MIN_MS + Math.random() * (MOUTH_CLOSED_MAX_MS - MOUTH_CLOSED_MIN_MS);
    }
    this.nextMouthChangeMs = elapsedMs + waitMs;
  },

  stopMouthTalk: function() {
    this.mouthTalking = false;
    this.mouthOpen = false;
    this.mouthTalkEndMs = 0;
    this.nextMouthChangeMs = 0;
    if (this.faceClosed) this.faceClosed.visible = true;
    if (this.faceOpen) this.faceOpen.visible = false;
  },

  checkMiss: function(elapsedMs) {
    if (this.noteSprites.length === 0) return;

    const missedNote = this.noteSprites.find(function(note) {
      return elapsedMs - note.targetMs > HIT_WINDOW_MS;
    });

    if (missedNote) {
      this.endGame("遅かった！", missedNote);
    }
  },

  clearGame: function() {
    this.playing = false;
    this.gameOver = false;
    this.cleared = true;
    this.paused = false;
    // this.pauseButton.text = "PAUSE";
    this.pauseTimeLabel.text = "";
    this.stopMouthTalk();

    // HTML Audioのendedイベントから呼ばれるため、ここで停止し直さない。
    this.clearNotes();
    this.clearJudgementLabels();
    this.messageLabel.text = "クリア！ PERFECT: " + this.perfectCount + "  GOOD: " + this.goodCount;
    this.hitButtonLabel.text = "RETRY";
    this.hitButton.alpha = 1;
    this.mainButtonPressMode = "start";

    SoundManager.play("yeah");
  },

  endGame: function(reason, missedNote) {
    this.playing = false;
    this.gameOver = true;
    this.paused = false;

    // 1秒間RETRY禁止
    this.retryUnlockTime = performance.now() + RETRY_LOCK_MS;

    // this.pauseButton.text = "PAUSE";
    this.pauseTimeLabel.text = "";
    this.stopMouthTalk();
    this.clearJudgementLabels();
    this.stopMusicAudio();

    // GAME OVER時はノーツを消さない。
    // 原因になったノーツだけ赤色にして、どこで失敗したか残す。
    if (missedNote) {
      missedNote.fill = "#d93636";
      missedNote.stroke = "#ffb0b0";
      missedNote.scaleX = 1.15;
      missedNote.scaleY = 1.15;
    }

    this.messageLabel.text = "GAME OVER  " + reason;
    this.hitButtonLabel.text = "RETRY";
    this.hitButton.alpha = 1;

    SoundManager.play("gameover");
  },

  clearNotes: function() {
    this.noteSprites.forEach(function(note) {
      note.remove();
    });
    this.noteSprites = [];
  },
});

phina.main(function() {
  const app = GameApp({
    startLabel: "main",
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    assets: ASSETS,
    scenes: [
      { className: "MainScene", label: "main" },
    ],
  });
  app.run();
});
