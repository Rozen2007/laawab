// Reads just enough of a sound file to know what it is and how long it plays.
/** Checks for the one kind of recording our own page makes: 16 kHz, mono, 16-bit, plain 44-byte header. */
export function isOurWav(buf) {
  return buf.length > 44 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WAVE'
    && buf.readUInt16LE(22) === 1 && buf.readUInt32LE(24) === 16_000 && buf.readUInt16LE(34) === 16;
}
/** How long one of our recordings plays. */
export const seconds = (wav) => (wav.length - 44) / 32_000; // 16,000 samples a second, two bytes each

const RATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
/** How long an MP3 plays, from its size and the bit rate in its first frame. Nothing, if it is not an MP3. */
export function mp3Seconds(mp3) {
  const tag = mp3.toString('latin1', 0, 3) === 'ID3' ? 10 + ((mp3[6] << 21) | (mp3[7] << 14) | (mp3[8] << 7) | mp3[9]) : 0;
  if (mp3[tag] !== 0xff || (mp3[tag + 1] & 0xe6) !== 0xe2) return 0; // the start of a layer 3 frame
  const rate = RATES[(mp3[tag + 1] >> 3 & 3) === 3 ? 1 : 2][mp3[tag + 2] >> 4];
  return rate ? (mp3.length - tag) / (rate * 125) : 0;
}
