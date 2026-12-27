// Runs the bot code against a stand-in for Discord, to check who gets heard and when.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import * as realVoice from '@discordjs/voice';
import { Events, GatewayIntentBits, PermissionFlagsBits, ActivityType } from 'discord.js';
import { VoiceEngine } from '../src/voice.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const file = fs.readFileSync(new URL('./speech.packets', import.meta.url)), packets = [];
for (let at = 0; at < file.length;) { const n = file.readUInt16LE(at); packets.push(file.subarray(at + 2, at + 2 + n)); at += 2 + n; }

const guild = { id: 'g', name: 'Friends', voiceAdapterCreator: () => {}, voiceStates: { cache: new Map() }, members: { fetch: async () => null } };
const room = { id: 'c', name: 'General', type: 2, joinable: true, rawPosition: 0, isVoiceBased: () => true };
guild.channels = { cache: new Map([['c', room]]) };
const seat = (id, more = {}) => ({ id, guild, channelId: 'c', member: { id, displayName: `Name ${id}`, user: { bot: false } }, ...more });
let client, connection;
class Client extends EventEmitter {
  constructor() { super(); client = this; this.guilds = { cache: new Map([['g', guild]]) }; this.user = { id: 'bot', username: 'Doods', tag: 'Doods#1', setPresence() {} }; }
  async login(t) { if (t === 'bad') throw Object.assign(new Error('An invalid token was provided.'), { code: 'TokenInvalid' }); setTimeout(() => this.emit('clientReady'), 5); }
  async destroy() {}
}
class Connection extends EventEmitter {
  state = { status: 'signalling' };
  receiver = { subs: new Map(), subscribe: (id) => { const s = new realVoice.AudioReceiveStream(realVoice.createDefaultAudioReceiveStreamOptions()); this.receiver.subs.set(id, s); s.once('close', () => this.receiver.subs.get(id) === s && this.receiver.subs.delete(id)); return s; } };
  go(status) { const old = this.state; this.state = { status }; this.emit('stateChange', old, this.state); }
  playOpusPacket() {} setSpeaking() {} destroy() { this.go('destroyed'); for (const s of this.receiver.subs.values()) s.destroy(); }
}
mock.module('discord.js', { namedExports: { Client, Events, GatewayIntentBits, PermissionFlagsBits, ActivityType } });
mock.module('@discordjs/voice', { namedExports: { VoiceConnectionStatus: realVoice.VoiceConnectionStatus, joinVoiceChannel: () => (connection = new Connection()) } });
const { DiscordSource } = await import('../src/discord.js');

test('Discord people, audio, leaving and failures', async () => {
  const engine = new VoiceEngine(), here = new Map();
  const d = new DiscordSource(engine, () => {});
  d.on('person', (p) => { here.set(p.id, p); engine.add(p.id); }); d.on('gone', (id) => { here.delete(id); engine.remove(id); });

  await assert.rejects(d.login('bad'), /did not accept that token/);
  await d.login('good');
  assert.match(d.inviteUrl, /client_id=bot&scope=bot&permissions=8$/);

  guild.voiceStates.cache.set('ann', seat('ann')).set('ben', seat('ben', { selfMute: true }))
    .set('dj', { ...seat('dj'), member: { id: 'dj', displayName: 'dj', user: { bot: true } } }).set('far', seat('far', { channelId: 'other' }));
  await d.join('g', 'c'); connection.go('ready'); await wait(50);
  assert.deepEqual([...here.keys()], ['ann', 'ben'], 'other bots and other channels are left out');
  assert.equal(here.get('ben').muted, true); assert.equal(d.connected, true);

  const say = (id, n = 20) => { for (const p of packets.slice(20, 20 + n)) connection.receiver.subs.get(id).push(new realVoice.AudioPacket(p, 0, 0, 1)); };
  say('ann'); await wait(20);
  assert.equal(engine.people.get('ann').stats.frames, 20); assert.equal(engine.people.get('ben').stats.frames, 0);

  connection.receiver.subs.get('ann').destroy(new Error('DecryptionFailed')); await wait(150);
  say('ann'); await wait(20);
  assert.equal(engine.people.get('ann').stats.frames, 40, 'listens again after a failed decryption');

  const cat = seat('cat'); guild.voiceStates.cache.set('cat', cat); client.emit('voiceStateUpdate', { channelId: null }, cat); await wait(50);
  say('cat'); await wait(20); assert.equal(engine.people.get('cat').stats.frames, 20);

  const left = seat('ann', { channelId: null }); guild.voiceStates.cache.set('ann', left); client.emit('voiceStateUpdate', { channelId: 'c' }, left); await wait(150);
  assert.ok(!here.has('ann') && !connection.receiver.subs.has('ann'));

  d.leave(); assert.equal(here.size, 0); await d.logout();
});
