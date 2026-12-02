(() => {
  const $ = (id) => document.getElementById(id);
  let socket;
  let pc;
  let clientId;

  function setStatus(text) { $('status').textContent = text; }

  function createPeer(peerId) {
    pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) socket.send(JSON.stringify({ type: 'signal', target: peerId, data: { candidate } }));
    };
    pc.ontrack = ({ streams }) => {
      $('remote').srcObject = streams[0];
      setStatus('Screen connected');
    };
    pc.onconnectionstatechange = () => setStatus(`Connection: ${pc.connectionState}`);
    return pc;
  }

  async function handleSignal(sender, data) {
    if (!pc) createPeer(sender);
    if (data.description) {
      await pc.setRemoteDescription(data.description);
      if (data.description.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.send(JSON.stringify({ type: 'signal', target: sender, data: { description: pc.localDescription } }));
      }
    }
    if (data.candidate) await pc.addIceCandidate(data.candidate);
  }

  $('connect').addEventListener('click', () => {
    const room = $('room').value.trim().replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (!room) return setStatus('Enter a room code');

    socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}`);
    socket.onopen = () => socket.send(JSON.stringify({ type: 'join', room }));
    socket.onmessage = async ({ data }) => {
      const message = JSON.parse(data);
      if (message.type === 'joined') {
        clientId = message.clientId;
        setStatus('Waiting for the sharer');
      }
      if (message.type === 'peer-joined') setStatus('Sharer connected');
      if (message.type === 'signal') await handleSignal(message.sender, message.data);
      if (message.type === 'peer-left') setStatus('Sharing ended');
      if (message.type === 'room-full') setStatus('This room already has two participants');
    };
    setStatus('Connecting…');
  });
})();
