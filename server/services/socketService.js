/**
 * Socket.io notification service - emit events for real-time notifications
 */
let io = null;

function setIO(socketIO) {
  io = socketIO;
}

function getIO() {
  return io;
}

function emitNotification(event, data) {
  if (io) {
    io.emit('notification', { event, data });
  }
}

module.exports = {
  setIO,
  getIO,
  emitNotification,
  emit: emitNotification
};
