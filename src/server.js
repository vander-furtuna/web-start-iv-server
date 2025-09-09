// server.js
// Pequeno servidor WebSocket para o chat-local (use com chat-local.html)
// Como usar:
// 1) npm init -y
// 2) npm i ws
// 3) node server.js

const WebSocket = require('ws');
const port = process.env.PORT || 3000;
const wss = new WebSocket.Server({ port });

// Map para armazenar clientes e seus nomes: ws -> nome
const clients = new Map();

function broadcast(obj, exceptWs = null) {
  const payload = JSON.stringify(obj);
  for (const ws of clients.keys()) {
    if (ws !== exceptWs && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function sendJoinList() {
  const list = Array.from(clients.values()).filter(Boolean);
  broadcast({ type: 'joinList', list });
}

wss.on('connection', (ws, req) => {
  // inicialmente sem nome
  clients.set(ws, null);
  console.log('Conexão: ', req.socket.remoteAddress);

  ws.on('message', (raw) => {
    // espera receber JSON do cliente (ver chat-local.html)
    try {
      const data = JSON.parse(raw);
      if (data.type === 'join') {
        clients.set(ws, data.name || 'Anon');
        sendJoinList();
        console.log('join:', data.name);
      } else if (data.type === 'message') {
        // reencaminha a mensagem para TODOS exceto o emissor
        broadcast({ type: 'message', text: data.text, t: data.t || Date.now(), name: data.name || 'Anon' }, ws);
        console.log(`msg de ${data.name}: ${data.text}`);
      } else {
        // mensagem genérica: repassa para os demais
        broadcast(data, ws);
      }
    } catch (err) {
      // mensagem não-JSON: simplesmente repassa como texto
      const text = typeof raw === 'string' ? raw : raw.toString();
      broadcast({ type: 'message', text, t: Date.now(), name: 'raw' }, ws);
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    sendJoinList();
    console.log('Cliente desconectado.');
  });

  ws.on('error', (err) => console.error('WS error:', err));
});

console.log(`WebSocket server running on port ${port}`);

/*
Opcional: se preferir servir o arquivo HTML direto do servidor, descomente
(o trecho abaixo) e instale também o express:

  npm i express

const express = require('express');
const app = express();
app.use(express.static(__dirname));
app.listen(8080, () => console.log('Static server: http://localhost:8080'));

Isso permite abrir http://HOST:8080/chat-local.html em vez de abrir o arquivo localmente.
*/
