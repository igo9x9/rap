const SONG_DATA = {
  id: "song02",
  gameTitle: "死活ラップ 2",
  titleNote: "※音ありでプレイしてください",
  bpm: 90,
  music: "music.mp3",
  noteTravelMs: 1800,
  hitWindowMs: 230,
  mouthTalkMs: 750,
  images: {
    board01: "board01.png",
    board02: "board02.png",
    board03: "board03.png",
    board04: "board04.png",
    lyric01: "lyric01.png",
    lyric02: "lyric02.png",
    lyric03: "lyric03.png",
    lyric04: "lyric04.png",
    lyric05: "lyric05.png",
    lyric06: "lyric06.png",
    lyric07: "lyric07.png",
    lyric08: "lyric08.png",
  },
  visualEvents: [
    { time: 0.0, action: "set", image: "board01" },
    { time: 0.0, action: "add", image: "lyric01" },

    { time: 7.0, action: "set", image: "board01" },
    { time: 7.0, action: "add", image: "lyric02" },

    { time: 9.7, action: "add", image: "lyric03" },

    { time: 12.0, action: "set", image: "board01" },
    { time: 12.0, action: "add", image: "board02" },
    { time: 12.0, action: "add", image: "lyric04" },

    { time: 13.0, action: "add", image: "lyric05" },

    { time: 14.7, action: "set", image: "board01" },
    { time: 14.7, action: "add", image: "board02" },
    { time: 14.7, action: "add", image: "lyric04" },

    { time: 15.6, action: "add", image: "lyric06" },

    { time: 20.0, action: "set", image: "board01" },
    { time: 20.0, action: "add", image: "board03" },
    { time: 20.0, action: "add", image: "lyric07" },

    { time: 26.0, action: "set", image: "board01" },
    { time: 26.0, action: "add", image: "board04" },
    { time: 20.0, action: "add", image: "lyric07" },
  ],
  noteTimes: [
    7.0, 9.6,
    12.0, 12.75,
    14.7, 15.35,
    21.1, 22.7,
    26.4, 28.0,
  ],
};

