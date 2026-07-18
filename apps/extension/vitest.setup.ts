if (!Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function arrayBufferPolyfill() {
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}

class MockAudioContext {
  createMediaStreamDestination() {
    const audioTracks = [{ kind: 'audio' } as MediaStreamTrack];
    return {
      stream: {
        getAudioTracks: () => audioTracks,
      },
    };
  }

  createMediaStreamSource() {
    return { connect: () => undefined };
  }

  close() {
    return Promise.resolve();
  }
}

if (typeof globalThis.MediaStream === 'undefined') {
  globalThis.MediaStream = class MediaStream {
    private readonly tracks: MediaStreamTrack[];

    constructor(tracks: MediaStreamTrack[] = []) {
      this.tracks = tracks;
    }

    getAudioTracks() {
      return this.tracks.filter((track) => track.kind === 'audio');
    }

    getVideoTracks() {
      return this.tracks.filter((track) => track.kind === 'video');
    }

    getTracks() {
      return this.tracks;
    }
  } as unknown as typeof MediaStream;
}

if (typeof globalThis.AudioContext === 'undefined') {
  globalThis.AudioContext = MockAudioContext as unknown as typeof AudioContext;
}
