
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits
} = require('discord.js');

const http = require('node:http');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder().setName('فحص').setDescription('فحص حالة البوت'),

  new SlashCommandBuilder().setName('تقديم')
    .setDescription('تقديم طلب انضمام')
    .addStringOption(o => o.setName('الاسم').setDescription('اسمك').setRequired(true))
    .addStringOption(o => o.setName('العمر').setDescription('عمرك').setRequired(true))
    .addStringOption(o => o.setName('السبب').setDescription('سبب الانضمام').setRequired(true)),

  new SlashCommandBuilder().setName('قبول')
    .setDescription('قبول عضو')
    .addUserOption(o => o.setName('العضو').setDescription('العضو').setRequired(true)),

  new SlashCommandBuilder().setName('رفض')
    .setDescription('رفض طلب عضو')
    .addUserOption(o => o.setName('العضو').setDescription('العضو').setRequired(true)),

  new SlashCommandBuilder().setName('ترقية')
    .setDescription('ترقية عضو')
    .addUserOption(o => o.setName('العضو').setDescription('العضو').setRequired(true))
    .addRoleOption(o => o.setName('الرتبة').setDescription('الرتبة الجديدة').setRequired(true)),

  new SlashCommandBuilder().setName('حضور').setDescription('تسجيل حضورك'),

  new SlashCommandBuilder().setName('غياب')
    .setDescription('تسجيل غيابك')
    .addStringOption(o => o.setName('السبب').setDescription('سبب الغياب').setRequired(true)),

  new SlashCommandBuilder().setName('مخالفة')
    .setDescription('تسجيل مخالفة عضو')
    .addUserOption(o => o.setName('العضو').setDescription('العضو').setRequired(true))
    .addStringOption(o => o.setName('السبب').setDescription('سبب المخالفة').setRequired(true)),

  new SlashCommandBuilder().setName('رتبتي').setDescription('عرض رتبك'),

  new SlashCommandBuilder().setName('إعلان')
    .setDescription('نشر إعلان إداري')
    .addStringOption(o => o.setName('النص').setDescription('نص الإعلان').setRequired(true))
];

const adminCommands = ['قبول', 'رفض', 'ترقية', 'مخالفة', 'إعلان'];

client.once('ready', async () => {
  console.log(`MTF Online: ${client.user.tag}`);

  const rest = new REST({ version: '10' })
    .setToken(process.env.DISCORD_TOKEN);

  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands.map(c => c.toJSON()) }
    );
    console.log('MTF commands registered!');
  } catch (error) {
    console.error(error);
  }
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const name = interaction.commandName;

  if (adminCommands.includes(name) &&
      !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({
      content: 'ليس لديك صلاحية استخدام هذا الأمر.',
      ephemeral: true
    });
  }

  if (name === 'فحص') {
    return interaction.reply('🟢 بوت MTF يعمل بنجاح!');
  }

  if (name === 'تقديم') {
    return interaction.reply({
      content:
        `📋 طلب تقديم جديد\nالعضو: ${interaction.user}\n` +
        `الاسم: ${interaction.options.getString('الاسم')}\n` +
        `العمر: ${interaction.options.getString('العمر')}\n` +
        `السبب: ${interaction.options.getString('السبب')}`,
      ephemeral: false
    });
  }

  if (name === 'قبول' || name === 'رفض') {
    const user = interaction.options.getUser('العضو');
    const accepted = name === 'قبول';

    return interaction.reply(
      `${accepted ? '✅ تم قبول' : '❌ تم رفض'} طلب ${user}.`
    );
  }

  if (name === 'ترقية') {
    const member = interaction.options.getMember('العضو');
    const role = interaction.options.getRole('الرتبة');

    if (!member || !role || role.position >= interaction.guild.members.me.roles.highest.position) {
      return interaction.reply({
        content: 'تعذر تعيين الرتبة. تأكد من ترتيب رتب البوت.',
        ephemeral: true
      });
    }

    try {
      await member.roles.add(role);
      return interaction.reply(`🎖️ تمت ترقية ${member} إلى ${role}.`);
    } catch {
      return interaction.reply({
        content: 'لم أستطع تعيين الرتبة. تحقق من صلاحيات البوت.',
        ephemeral: true
      });
    }
  }

  if (name === 'حضور') {
    return interaction.reply(`🟢 تم تسجيل حضور ${interaction.user}.`);
  }

  if (name === 'غياب') {
    return interaction.reply(
      `📌 تم تسجيل غياب ${interaction.user}.\nالسبب: ${interaction.options.getString('السبب')}`
    );
  }

  if (name === 'مخالفة') {
    const user = interaction.options.getUser('العضو');
    const reason = interaction.options.getString('السبب');

    return interaction.reply(
      `⚠️ تسجيل مخالفة\nالعضو: ${user}\nالسبب: ${reason}`
    );
  }

  if (name === 'رتبتي') {
    const member = interaction.member;
    const roles = member.roles.cache
      .filter(role => role.id !== interaction.guild.id)
      .map(role => role.name);

    return interaction.reply(
      `🎖️ رتبك:\n${roles.join('، ') || 'لا توجد رتب'}`
    );
  }

  if (name === 'إعلان') {
    const text = interaction.options.getString('النص');

    return interaction.reply(`📢 **إعلان MTF**\n${text}`);
  }
});

client.login(process.env.DISCORD_TOKEN);

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('MTF BOT is running!');
});

server.listen(process.env.PORT || 3000);
