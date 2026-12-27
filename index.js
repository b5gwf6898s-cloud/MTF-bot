
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  AttachmentBuilder
} = require('discord.js');

const http = require('node:http');

// CONFIG
const TOKEN = process.env.DISCORD_TOKEN;
const GENERAL_ROLE_ID = '1586612628514406525';
const LOG_CHANNEL_ID = '1586611099007066253';
const TICKET_CATEGORY_NAME = 'MTF TICKETS';

if (!TOKEN) {
  throw new Error('DISCORD_TOKEN is missing!');
}

// CLIENT
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// COMMANDS
const commands = [
  new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check bot status'),

  new SlashCommandBuilder()
    .setName('apply')
    .setDescription('Submit an application')
    .addStringOption(o =>
      o.setName('name').setDescription('Your name').setRequired(true))
    .addStringOption(o =>
      o.setName('age').setDescription('Your age').setRequired(true))
    .addStringOption(o =>
      o.setName('reason').setDescription('Application reason').setRequired(true)),

  new SlashCommandBuilder()
    .setName('accept')
    .setDescription('Accept an application')
    .addUserOption(o =>
      o.setName('member').setDescription('Member').setRequired(true)),

  new SlashCommandBuilder()
    .setName('reject')
    .setDescription('Reject an application')
    .addUserOption(o =>
      o.setName('member').setDescription('Member').setRequired(true)),

  new SlashCommandBuilder()
    .setName('promote')
    .setDescription('Promote a member')
    .addUserOption(o =>
      o.setName('member').setDescription('Member').setRequired(true))
    .addRoleOption(o =>
      o.setName('role').setDescription('New role').setRequired(true)),

  new SlashCommandBuilder()
    .setName('attendance')
    .setDescription('Register attendance'),

  new SlashCommandBuilder()
    .setName('absence')
    .setDescription('Register absence')
    .addStringOption(o =>
      o.setName('reason').setDescription('Reason').setRequired(true)),

  new SlashCommandBuilder()
    .setName('violation')
    .setDescription('Record a violation')
    .addUserOption(o =>
      o.setName('member').setDescription('Member').setRequired(true))
    .addStringOption(o =>
      o.setName('reason').setDescription('Reason').setRequired(true)),

  new SlashCommandBuilder()
    .setName('myrank')
    .setDescription('Display your ranks'),

  new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Publish announcement')
    .addStringOption(o =>
      o.setName('text').setDescription('Announcement').setRequired(true)),

  new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription('Send ticket panel')
];

// PERMISSIONS
function isLeader(interaction) {
  return (
    interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    ) ||
    interaction.member?.roles?.cache?.has(GENERAL_ROLE_ID)
  );
}

const leaderCommands = [
  'accept',
  'reject',
  'promote',
  'violation',
  'announce',
  'ticket-panel'
];

// READY
client.once('ready', async () => {
  console.log(`MTF Online: ${client.user.tag}`);

  try {
    const rest = new REST({ version: '10' }).setToken(TOKEN);

    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands.map(c => c.toJSON()) }
    );

    console.log('MTF commands registered!');
  } catch (error) {
    console.error('Command registration error:', error);
  }
});

// INTERACTIONS
client.on('interactionCreate', async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      const name = interaction.commandName;

      if (leaderCommands.includes(name) && !isLeader(interaction)) {
        return interaction.reply({
          content: 'You do not have permission.',
          ephemeral: true
        });
      }

      if (name === 'ping') {
        return interaction.reply('🟢 MTF is online!');
      }

      if (name === 'apply') {
        const embed = new EmbedBuilder()
          .setTitle('MTF | NEW APPLICATION')
          .setColor(0x8B0000)
          .addFields(
            { name: 'Member', value: `${interaction.user}` },
            { name: 'Name', value: interaction.options.getString('name') },
            { name: 'Age', value: interaction.options.getString('age') },
            { name: 'Reason', value: interaction.options.getString('reason') }
          )
          .setTimestamp();

        return interaction.reply({ embeds: [embed] });
      }

      if (name === 'accept' || name === 'reject') {
        const user = interaction.options.getUser('member');

        return interaction.reply(
          name === 'accept'
            ? `✅ Application accepted for ${user}.`
            : `❌ Application rejected for ${user}.`
        );
      }

      if (name === 'promote') {
        const member = await interaction.guild.members.fetch(
          interaction.options.getUser('member').id
        );

        const role = interaction.options.getRole('role');
        const botMember = await interaction.guild.members.fetchMe();

        if (
          role.position >= botMember.roles.highest.position ||
          member.roles.highest.position >= botMember.roles.highest.position
        ) {
          return interaction.reply({
            content: 'Cannot assign this role. Check role hierarchy.',
            ephemeral: true
          });
        }

        await member.roles.add(role);

        return interaction.reply(
          `🎖️ ${member} has been promoted to ${role}.`
        );
      }

      if (name === 'attendance') {
        return interaction.reply(
          `🟢 Attendance registered for ${interaction.user}.`
        );
      }

      if (name === 'absence') {
        return interaction.reply(
          `📌 Absence registered for ${interaction.user}.\nReason: ${interaction.options.getString('reason')}`
        );
      }

      if (name === 'violation') {
        const user = interaction.options.getUser('member');
        const reason = interaction.options.getString('reason');

        return interaction.reply(
          `⚠️ **MEMBER VIOLATION**\nMember: ${user}\nReason: ${reason}`
        );
      }

      if (name === 'myrank') {
        const member = await interaction.guild.members.fetch(
          interaction.user.id
        );

        const roles = member.roles.cache
          .filter(role => role.id !== interaction.guild.id)
          .map(role => role.name);

        return interaction.reply(
          `🎖️ **YOUR RANKS**\n${roles.join(', ') || 'No ranks assigned.'}`
        );
      }

      if (name === 'announce') {
        return interaction.reply(
          `📢 **MTF ANNOUNCEMENT**\n${interaction.options.getString('text')}`
        );
      }

      if (name === 'ticket-panel') {
        const embed = new EmbedBuilder()
          .setTitle('MTF | SUPPORT CENTER')
          .setDescription(
            'Select a department to open a private ticket.\n\n' +
            '📨 Applications\n🛠️ Support\n⚠️ Complaints\n❓ Inquiries'
          )
          .setColor(0x8B0000);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('ticket_application')
            .setLabel('Applications')
            .setStyle(ButtonStyle.Primary),

          new ButtonBuilder()
            .setCustomId('ticket_support')
            .setLabel('Support')
            .setStyle(ButtonStyle.Primary),

          new ButtonBuilder()
            .setCustomId('ticket_complaint')
            .setLabel('Complaints')
            .setStyle(ButtonStyle.Danger),

          new ButtonBuilder()
            .setCustomId('ticket_inquiry')
            .setLabel('Inquiries')
            .setStyle(ButtonStyle.Secondary)
        );

        return interaction.reply({
          embeds: [embed],
          components: [row]
        });
      }
    }

    // TICKET BUTTONS
    if (interaction.isButton()) {

      if (interaction.customId === 'ticket_close') {
        const ownerId = interaction.channel.topic?.split(':')[1];

        const isOwner = ownerId === interaction.user.id;
        const isGeneral = interaction.member.roles.cache.has(
          GENERAL_ROLE_ID
        );

        if (
          !isOwner &&
          !isGeneral &&
          !interaction.memberPermissions?.has(
            PermissionFlagsBits.Administrator
          )
        ) {
          return interaction.reply({
            content: 'You cannot close this ticket.',
            ephemeral: true
          });
        }

        await interaction.deferReply();

        const logChannel = await interaction.guild.channels.fetch(
          LOG_CHANNEL_ID
        );

        if (logChannel?.isTextBased()) {
          const messages = await interaction.channel.messages.fetch({
            limit: 100
          });

          const transcript = messages
            .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
            .map(message =>
              `[${new Date(message.createdTimestamp).toISOString()}] ${message.author.tag}: ${message.content}`
            )
            .join('\n');

          const file = new AttachmentBuilder(
            Buffer.from(transcript || 'No messages found.', 'utf8'),
            { name: `${interaction.channel.name}-transcript.txt` }
          );

          await logChannel.send({
            embeds: [
              new EmbedBuilder()
                .setTitle('MTF | TICKET CLOSED')
                .setDescription(
                  `Ticket: ${interaction.channel.name}\n` +
                  `Closed by: ${interaction.user.tag}\n` +
                  `Owner ID: ${ownerId || 'Unknown'}`
                )
                .setColor(0x8B0000)
                .setTimestamp()
            ],
            files: [file]
          });
        }

        await interaction.editReply('🔒 Ticket closed successfully.');

        return interaction.channel.delete();
      }

      if (!interaction.customId.startsWith('ticket_')) return;

      const type = interaction.customId.replace('ticket_', '');

      await interaction.deferReply({ ephemeral: true });

      const guild = interaction.guild;
      const existingChannels = await guild.channels.fetch();

      const existing = existingChannels.find(
        channel =>
          channel &&
          channel.type === ChannelType.GuildText &&
          channel.topic?.startsWith(`MTF:${interaction.user.id}:`)
      );

      if (existing) {
        return interaction.editReply(
          `You already have an open ticket: ${existing}`
        );
      }

      const category = guild.channels.cache.find(
        channel =>
          channel.name.toLowerCase() === TICKET_CATEGORY_NAME.toLowerCase() &&
          channel.type === ChannelType.GuildCategory
      );

      if (!category) {
        return interaction.editReply(
          'MTF TICKETS category was not found.'
        );
      }

      const channel = await guild.channels.create({
        name: `${type}-${interaction.user.username}`
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .slice(0, 90),

        type: ChannelType.GuildText,
        parent: category.id,
        topic: `MTF:${interaction.user.id}:${type}`,

        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel]
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          },
          {
            id: GENERAL_ROLE_ID,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          },
          {
            id: client.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles
            ]
          }
        ]
      });

      const closeRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel('Close Ticket')
          .setEmoji('🔒')
          .setStyle(ButtonStyle.Danger)
      );

      await channel.send({
        content: `${interaction.user} <@&${GENERAL_ROLE_ID}>`,
        embeds: [
          new EmbedBuilder()
            .setTitle(`MTF | ${type.toUpperCase()}`)
            .setDescription(
              'Your ticket has been created. A General will assist you.'
            )
            .setColor(0x8B0000)
        ],
        components: [closeRow]
      });

      return interaction.editReply(
        `Your ticket has been created: ${channel}`
      );
    }

  } catch (error) {
    console.error('Interaction error:', error);

    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: 'An error occurred. Please try again.',
        ephemeral: true
      }).catch(() => {});
    }
  }
});

// MESSAGE CLEAR COMMAND: -م10
client.on('messageCreate', async message => {
  if (message.author.bot || !message.guild) return;

  if (!message.member.permissions.has(
    PermissionFlagsBits.ManageMessages
  )) return;

  const match = message.content.match(/^-م(\d+)$/);
  if (!match) return;

  const amount = Number(match[1]);

  if (amount < 1 || amount > 100) {
    return message.reply('استخدم رقم من 1 إلى 100.');
  }

  try {
    await message.channel.bulkDelete(amount, true);

    const notice = await message.channel.send(
      `تم مسح ${amount} رسالة.`
    );

    setTimeout(() => notice.delete().catch(() => {}), 3000);

  } catch (error) {
    console.error(error);
    message.reply('ما قدرت أمسح الرسائل. تأكد من صلاحياتي.');
  }
});

// RENDER SERVER
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('MTF BOT is running!');
});

server.listen(process.env.PORT || 10000, '0.0.0.0', () => {
  console.log('MTF web server is running!');
});

// LOGIN
client.login(TOKEN);
