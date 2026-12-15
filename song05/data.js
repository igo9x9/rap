const SONG_DATA = {
  id: "song02",
  gameTitle: "死活ラップ 2",
  titleNote: "※音ありでプレイしてください",
  bpm: 100,
  music: "music.mp3",
  noteTravelMs: 1800,
  hitWindowMs: 230,
  mouthTalkMs: 750,
  images: {
    board01: "board01.png",
    board02: "board02.png",
    board03: "board03.png",
    board04: "board04.png",
    board09: "board09.png",
    lyric01: "lyric01.png",
    lyric02: "lyric02.png",
    lyric03: "lyric03.png",
    lyric04: "lyric04.png",
    lyric05: "lyric05.png",
    lyric06: "lyric06.png",
    lyric07: "lyric07.png",
    lyric08: "lyric08.png",
    lyric09: "lyric09.png",
  },
  visualEvents: [
    { time: 0.0, action: "set", image: "board01" },
    { time: 0.0, action: "add", image: "board02" },
    { time: 3.0, action: "add", image: "lyric01" },
    { time: 7.6, action: "add", image: "lyric02" },

    { time: 11.1, action: "set", image: "board01" },
    { time: 11.1, action: "add", image: "board02" },
    { time: 11.1, action: "add", image: "lyric03" },

    { time: 13.4, action: "set", image: "board01" },
    { time: 13.4, action: "add", image: "board02" },
    { time: 13.4, action: "add", image: "lyric04" },

    { time: 15.8, action: "set", image: "board01" },
    { time: 15.8, action: "add", image: "board02" },
    { time: 15.8, action: "add", image: "board03" },
    { time: 15.8, action: "add", image: "lyric05" },

    { time: 18.3, action: "set", image: "board01" },
    { time: 18.3, action: "add", image: "board02" },
    { time: 18.3, action: "add", image: "board03" },
    { time: 18.3, action: "add", image: "lyric06" },

    { time: 20.5, action: "set", image: "board01" },
    { time: 20.5, action: "add", image: "board02" },
    { time: 20.5, action: "add", image: "board04" },
    { time: 20.5, action: "add", image: "lyric07" },

    { time: 30.3, action: "set", image: "board01" },
    { time: 30.3, action: "add", image: "board09" },
    { time: 30.3, action: "add", image: "lyric08" },

    { time: 33.9, action: "set", image: "board01" },
    { time: 33.9, action: "add", image: "board02" },
    { time: 33.9, action: "add", image: "lyric09" },
  ],
  noteTimes: [
    2.9,7.7,11.0,13.5,15.8,18.25,
    20.4,21.3,22.8,23.7,
    30.3,32.7,
    34.1, 34.3, 34.5
  ],
};
