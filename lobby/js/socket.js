export function connectSocket(onMessage) {
  const protocol = location.protocol === 'https:' ? 'wss://' : 'ws://';
  const ws = new WebSocket(protocol + location.host + '/ws');
  ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', game: '' }));
  ws.onmessage = (event) => {
    let message;
    try { message = JSON.parse(event.data); } catch (e) { return; }
    onMessage(message);
  };
  ws.onclose = () => setTimeout(() => connectSocket(onMessage), 1000);
}
