// Voice source: a Discord bot. Discord sends one encrypted audio stream per person,
// labelled with their account, so no guessing is needed about who is speaking.
// Audio is decoded in memory, measured and thrown away. Nothing is saved.
import { EventEmitter } from 'node:events';
import { Client, Events, GatewayIntentBits, PermissionFlagsBits, ActivityType } from 'discord.js';
import { joinVoiceChannel, VoiceConnectionStatus } from '@discordjs/voice';
import { createDecoder } from './decoder.js';

const SILENCE = Buffer.from([0xf8, 0xff, 0xfe]);
// Administrator lets the bot into private voice channels too. The app itself only looks at channels and listens.
const INVITE_PERMISSIONS = PermissionFlagsBits.Administrator;

export class DiscordSource extends EventEmitter {
  status = 'off';        // off | logging-in | ready
  error = null;
  joined = null;         // { guildId, channelId }
  #client; #connection; #streams = new Map();

  constructor(engine, log) { super(); this.engine = engine; this.log = log; }

  async login(token) {
    await this.logout();
    this.status = 'logging-in'; this.error = null; this.emit('change');
    const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });
    this.#client = client;
    client.on(Events.Error, (e) => this.log('discord error', e.message));
    client.on(Events.VoiceStateUpdate, (before, after) => this.#voiceState(before, after));
    client.on(Events.GuildCreate, () => this.emit('change'));
    client.on(Events.GuildDelete, () => this.emit('change'));
    try {
      const ready = new Promise((ok) => client.once(Events.ClientReady, ok));
      await client.login(token);
      await ready;
      client.user.setPresence({ activities: [{ name: 'voices to move avatars', type: ActivityType.Listening }] });
      this.status = 'ready';
      this.log('logged in as', client.user.tag, 'servers', client.guilds.cache.size);
    } catch (e) {
      await client.destroy();
      this.#client = null; this.status = 'off';
      this.error = e.code === 'TokenInvalid' || e.status === 401
        ? 'Discord did not accept that token. Copy it again from the Bot page and paste it here.'
        : `Could not connect to Discord: ${e.message}`;
      this.log('login failed', e.code ?? '', e.message);
      throw new Error(this.error);
    } finally { this.emit('change'); }
  }

  async logout() {
    this.leave();
    if (this.#client) await this.#client.destroy();
    this.#client = null; this.status = 'off';
  }

  get botName() { return this.#client?.user?.username ?? null; }
  get inviteUrl() {
    const id = this.#client?.user?.id;
    return id ? `https://discord.com/oauth2/authorize?client_id=${id}&scope=bot&permissions=${INVITE_PERMISSIONS}` : null;
  }

  /** Servers and voice channels the bot can see, with who is inside. */
  channels() {
    if (this.status !== 'ready') return [];
    return [...this.#client.guilds.cache.values()].map((g) => ({
      id: g.id, name: g.name,
      channels: [...g.channels.cache.values()].filter((c) => c.isVoiceBased() && c.type === 2)
        .sort((a, b) => a.rawPosition - b.rawPosition)
        .map((c) => ({
          id: c.id, name: c.name, canJoin: c.joinable,
          people: [...g.voiceStates.cache.values()].filter((v) => v.channelId === c.id && !v.member?.user.bot).length,
        })),
    }));
  }

  async join(guildId, channelId) {
    const guild = this.#client?.guilds.cache.get(guildId), channel = guild?.channels.cache.get(channelId);
    if (!channel) throw new Error('That voice channel is not available any more.');
    if (!channel.joinable) throw new Error(`The bot is not allowed into "${channel.name}". Give it View Channel and Connect there.`);
    this.leave();
    this.error = null;
    this.joined = { guildId, channelId };
    // Deafened bots get no audio, so join undeafened. The bot never plays any sound.
    const connection = joinVoiceChannel({ guildId, channelId, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false, selfMute: false, debug: true });
    this.#connection = connection;
    connection.on('debug', (m) => { if (/DAVE|close|error/i.test(m)) this.log('voice', m.replace(/"(token|secret_key)":("[^"]*"|\[[^\]]*\])/g, '"$1":"hidden"').slice(0, 300)); });
    connection.on('error', (e) => { this.log('voice error', e.message); });
    connection.on('stateChange', (from, to) => {
      if (from.status === to.status) return;
      this.log('voice', from.status, '->', to.status);
      if (to.status === VoiceConnectionStatus.Ready) { this.error = null; this.#hello(connection); }
      if (to.status === VoiceConnectionStatus.Disconnected) this.#recover(connection);
      this.emit('change');
    });
    setTimeout(() => {
      if (connection !== this.#connection || this.connected) return;
      this.error = 'Discord let the bot in but no voice connection opened. A firewall or VPN can cause this.';
      this.log('voice not ready after 20 s', connection.state.status);
      this.emit('change');
    }, 20_000).unref();
    for (const state of guild.voiceStates.cache.values()) if (state.channelId === channelId) await this.#arrive(state);
    this.emit('change');
  }

  get connected() { return this.#connection?.state.status === VoiceConnectionStatus.Ready; }

  leave() {
    for (const id of [...this.#streams.keys()]) this.#depart(id);
    const c = this.#connection;
    this.#connection = null; this.joined = null;
    if (c && c.state.status !== VoiceConnectionStatus.Destroyed) c.destroy();
    this.emit('change');
  }

  // Some reports say Discord only starts sending audio after the bot has sent a packet, so send a few silent ones.
  #hello(connection) {
    let n = 0;
    const t = setInterval(() => {
      if (n++ < 5 && connection.state.status === VoiceConnectionStatus.Ready) connection.playOpusPacket(SILENCE);
      else { clearInterval(t); if (connection.state.status === VoiceConnectionStatus.Ready) connection.setSpeaking(false); }
    }, 20);
  }

  // A drop can be a brief network blip or somebody kicking the bot. Give it 10 s to come back.
  #recover(connection) {
    setTimeout(() => {
      if (connection !== this.#connection || connection.state.status !== VoiceConnectionStatus.Disconnected) return;
      this.error = 'The bot was disconnected from the voice channel. Join again to continue.';
      this.leave();
    }, 10_000);
  }

  #voiceState(before, after) {
    if (!this.joined || after.guild.id !== this.joined.guildId) { this.emit('change'); return; }
    if (after.id === this.#client.user.id) {
      if (after.channelId && after.channelId !== this.joined.channelId) { // someone moved the bot
        for (const id of [...this.#streams.keys()]) this.#depart(id);
        this.joined.channelId = after.channelId;
        for (const s of after.guild.voiceStates.cache.values()) if (s.channelId === after.channelId) this.#arrive(s);
      }
    } else if (after.channelId === this.joined.channelId) this.#arrive(after);
    else if (before.channelId === this.joined.channelId) this.#depart(after.id);
    this.emit('change');
  }

  async #arrive(state) {
    const here = () => state.guild.voiceStates.cache.get(state.id)?.channelId === this.joined?.channelId;
    const member = state.member ?? await state.guild.members.fetch(state.id).catch(() => null);
    if (!member || member.user.bot || !this.joined || !here()) return;
    const muted = Boolean(state.selfMute || state.serverMute || state.selfDeaf || state.serverDeaf);
    this.emit('person', { id: member.id, name: member.displayName, username: member.user.username, muted });
    if (this.#streams.has(member.id)) return;
    const entry = { decoder: null, stream: null, retries: 0 };
    this.#streams.set(member.id, entry);
    entry.decoder = await createDecoder((samples) => this.engine.push(member.id, samples));
    if (this.#streams.get(member.id) === entry) this.#listen(member.id, entry);
    else entry.decoder.free();
  }

  #listen(id, entry) {
    if (this.#streams.get(id) !== entry || !this.#connection || this.#connection.state.status === VoiceConnectionStatus.Destroyed) return;
    const stream = this.#connection.receiver.subscribe(id);
    entry.stream = stream;
    let bad = 0;
    stream.on('data', (packet) => {
      const problem = entry.decoder.decode(packet.payload);
      if (problem && bad++ % 50 === 0) this.log('decode failed for', id, problem, 'count', bad);
    });
    stream.on('error', (e) => this.log('stream error for', id, e.message));
    // A failed decryption closes the stream. Open a new one instead of losing that person.
    stream.on('close', () => {
      if (this.#streams.get(id) !== entry) return;
      entry.retries++;
      if (entry.retries % 20 === 1) this.log('listening again to', id, 'attempt', entry.retries);
      setTimeout(() => this.#listen(id, entry), 100);
    });
  }

  #depart(id) {
    const entry = this.#streams.get(id);
    if (!entry) return;
    this.#streams.delete(id);
    if (entry.stream) { entry.stream.destroy(); entry.decoder.free(); } // otherwise #arrive frees it
    this.emit('gone', id);
  }
}
