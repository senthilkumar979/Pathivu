export interface AudioMixerResult {
  stream: MediaStream;
  dispose: () => void;
}

export function mixAudioStreams(
  displayStream: MediaStream,
  micStream: MediaStream | null,
): AudioMixerResult {
  const audioContext = new AudioContext();
  const destination = audioContext.createMediaStreamDestination();

  const displayAudioTracks = displayStream.getAudioTracks();
  if (displayAudioTracks.length > 0) {
    const displaySource = audioContext.createMediaStreamSource(
      new MediaStream(displayAudioTracks),
    );
    displaySource.connect(destination);
  }

  if (micStream) {
    const micTracks = micStream.getAudioTracks();
    if (micTracks.length > 0) {
      const micSource = audioContext.createMediaStreamSource(new MediaStream(micTracks));
      micSource.connect(destination);
    }
  }

  const videoTracks = displayStream.getVideoTracks();
  const mixedStream = new MediaStream([
    ...videoTracks,
    ...destination.stream.getAudioTracks(),
  ]);

  return {
    stream: mixedStream,
    dispose: () => {
      void audioContext.close();
    },
  };
}

export function hasAudioTrack(stream: MediaStream): boolean {
  return stream.getAudioTracks().length > 0;
}
