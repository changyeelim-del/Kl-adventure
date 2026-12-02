(() => {
  const $ = (id) => document.getElementById(id);
  let socket;
  let pc;
  let stream;
  let room;
  let clientId;

  function setStatus(text) { $('status').textContent = text; }
  function makeRoom() { return crypto.getRandomValues(new Uint32Array(2)).join('').slice(0, 8).toUpperCase(); }

  function connectSocket() {
    socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}`);
    socket.onopen = () => socket.send(JSON.stringify({ type: 'join', room }));
    socket.onmessage = async ({ data }) => {
      const message = JSON.parse(data);
      if (message.type === 'joined') clientId = message.clientId;
      if (message.type === 'peer-joined') await createOffer(message.peerId);
      if (message.type === 'signal') await handleSignal(message.sender, message.data);
      if (message.type === 'peer-left') setStatus('Viewer disconnected');
      if (message.type === 'room-full') setStatus('This room already has two participants');
    };
  }

  function createPeer(peerId) {
    pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) socket.send(JSON.stringify({ type: 'signal', target: peerId, data: { candidate } }));
    };
    pc.onconnectionstatechange = () => setStatus(`Connection: ${pc.connectionState}`);
    if (stream) stream.getTracks().forEach(track => pc.addTrack(track, stream));
    return pc;
  }

  async function createOffer(peerId) {
    createPeer(peerId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.send(JSON.stringify({ type: 'signal', target: peerId, data: { description: pc.localDescription } }));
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

  $('start').addEventListener('click', async () => {
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      $('preview').srcObject = stream;
      $('stop').disabled = false;
      $('start').disabled = true;
      room = makeRoom();
      $('room').value = room;
      setStatus('Screen capture active. Share this code with one viewer.');
      stream.getVideoTracks()[0].addEventListener('ended', stopSharing);
      connectSocket();
    } catch (error) {
      setStatus(`Could not start sharing: ${error.message}`);
    }
  });

  function stopSharing() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    if (pc) pc.close();
    if (socket) socket.close();
    $('preview').srcObject = null;
    $('stop').disabled = true;
    $('start').disabled = false;
    setStatus('Sharing stopped');
  }
  $('stop').addEventListener('click', stopSharing);
  $('copy').addEventListener('click', () => navigator.clipboard.writeText($('room').value));
})();
