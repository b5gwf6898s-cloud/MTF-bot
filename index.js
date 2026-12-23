
const { Client, GatewayIntentBits } = require('discord.js');
const http = require('node:http');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once('ready', () => {
  console.log(`MTF BOT is online: ${client.user.tag}`);
});

client.login(process.env.DISCORD_TOKEN);

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('MTF BOT is running!');
});

server.listen(process.env.PORT || 3000);

