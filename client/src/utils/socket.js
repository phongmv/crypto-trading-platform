import { io } from 'socket.io-client';

// Singleton Socket.IO client to avoid multiple connections (React StrictMode mounts/unmounts effects).
let socket;

export function getSocket() {
  if (!socket) {
    socket = io('/', {
      transports: ['websocket', 'polling'],
      upgrade: true,
      autoConnect: true,
    });

    const request = () => {
      try {
        socket.emit('request:prices');
      } catch (_) {
        // ignore
      }
    };

    socket.on('connect', request);
    socket.io?.on?.('reconnect', request);
  }
  return socket;
}
