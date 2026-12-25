// Checks for the one kind of recording our own page makes: 16 kHz, mono, 16-bit, plain 44-byte header.
export function isOurWav(buf) {
  return buf.length > 44 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WAVE'
    && buf.readUInt16LE(22) === 1 && buf.readUInt32LE(24) === 16_000 && buf.readUInt16LE(34) === 16;
}
