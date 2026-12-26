import { io } from 'socket.io-client';

// Singleton Socket.IO client to avoid multiple connections (React StrictMode mounts/unmounts effects).
let socket;

/** Send the JWT so the server adds this socket to the user's private room. */
function sendAuth() {
  const token = localStorage.getItem('token');
  if (token) socket.emit('auth', token);
}

/** Return the shared socket, creating it on first use. */
export function getSocket() {
  if (!socket) {
    socket = io('/', {
      transports: ['websocket', 'polling'],
      upgrade: true,
      autoConnect: true,
    });

    // Re-join the user's private room after every (re)connect.
    socket.on('connect', () => {
      socket.emit('request:prices');
      sendAuth();
    });
  }
  return socket;
}

/** Authenticate right after login (a later connect does it automatically). */
export function authenticateSocket() {
  const s = getSocket();
  if (s.connected) sendAuth();
}

/** Stop receiving private events; public prices keep flowing. */
export function logoutSocket() {
  getSocket().emit('auth:logout');
}
