export async function playPCM(base64Audio: string, sampleRate: number = 24000) {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });
  const binaryString = window.atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const audioBuffer = audioContext.createBuffer(1, bytes.length / 2, sampleRate);
  const channelData = audioBuffer.getChannelData(0);

  let offset = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    let int16 = bytes[i] | (bytes[i + 1] << 8);
    // sign conversion
    if (int16 >= 0x8000) {
      int16 -= 0x10000;
    }
    channelData[offset++] = int16 / 0x8000;
  }

  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);
  source.start();
  
  return new Promise<void>((resolve) => {
    source.onended = () => resolve();
  });
}
