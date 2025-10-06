require('dotenv').config();
const { Telegraf } = require('telegraf');
const axios = require('axios');
const cheerio = require('cheerio');

const bot = new Telegraf(process.env.BOT_TOKEN);

// Команда /start
bot.start((ctx) => {
  ctx.reply('Привет! Я бот, который парсит скидки Steam 🎮\n\nИспользуй /sales чтобы получить список игр со скидками.');
});

// Команда /sales — парсим скидки
bot.command('sales', async (ctx) => {
  try {
    await ctx.reply('🔍 Ищу скидки на Steam...');

    const { data } = await axios.get('https://store.steampowered.com/search/?specials=1', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    const $ = cheerio.load(data);
    const games = [];

    // Парсим первые 5 игр со скидками
    $('#search_resultsRows a').slice(0, 15).each((i, el) => {


      const title = $(el).find('.title').text().trim();
      const discount = $(el).find('.discount_pct').text().trim();
      const price = $(el).find('.discount_final_price').text().replace(discount, '').trim();
      const url = $(el).attr('href');



      games.push({
        title,
        discount,
        price,
        url
      });

    });

    if (games.length === 0) {
      ctx.reply('Не удалось найти скидки. Попробуйте позже.');
      return;
    }

    let message = `🔥 *ТОП-${games.length} СКИДОК НА STEAM* 🔥\n\n`;
    games.forEach(game => {
      message += `🎮 *${game.title}*\n`;
      message += `📉 Скидка: ${game.discount}\n`;
      message += `💰 Цена: ${game.price}\n`;
      message += `🔗 [Ссылка](${game.url})\n\n`;
    });

    ctx.replyWithMarkdownV2(message.replace(/\./g, '\\.').replace(/-/g, '\\-').replace(/_/g, '\\_'));
  } catch (error) {
    console.error('Ошибка при парсинге:', error.message);
    ctx.reply('Произошла ошибка при получении скидок. Попробуйте позже.');
  }
});

// Команда /news — парсим новости (например, с главной страницы Steam)
bot.command('news', async (ctx) => {
  try {
    await ctx.reply('📰 Получаю последние новости Steam...');

    const { data } = await axios.get('https://store.steampowered.com', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    const $ = cheerio.load(data);
    const news = [];

    // Парсим первые 3 новости с главной страницы
    $('.home_marketing_message').slice(0, 3).each((i, el) => {
      const title = $(el).find('.msg_title').text().trim();
      const desc = $(el).find('.msg_desc').text().trim();
      const url = $(el).find('a').attr('href');

      if (title) {
        news.push({ title, desc, url });
      }
    });

    if (news.length === 0) {
      ctx.reply('Новости не найдены.');
      return;
    }

    let message = `📰 *ПОСЛЕДНИЕ НОВОСТИ STEAM* 📰\n\n`;
    news.forEach(item => {
      message += `📌 *${item.title}*\n`;
      if (item.desc) message += `${item.desc}\n`;
      if (item.url) message += `[Подробнее](${item.url})\n`;
      message += '\n';
    });

    ctx.replyWithMarkdownV2(message.replace(/\./g, '\\.').replace(/-/g, '\\-').replace(/_/g, '\\_'));
  } catch (error) {
    console.error('Ошибка при парсинге новостей:', error.message);
    ctx.reply('Произошла ошибка при получении новостей.');
  }
});

// Обработка неизвестных команд
bot.on('text', (ctx) => {
  ctx.reply('Я понимаю только команды:\n/sales — скидки\n/news — новости');
});

// Запуск бота


// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
bot.telegram.setMyCommands([
  {
    command: 'start',
    description: 'Запустить бота и увидеть приветствие'
  },
  {
    command: 'sales',
    description: 'Получить топ игр со скидками на Steam'
  },
  {
    command: 'news',
    description: 'Привет дашуль'
  }
]).then(() => {
  
}).catch(err => {
  console.error('❌ Ошибка при установке меню команд:', err.message);
});
bot.launch();
console.log('✅ Бот запущен. Напишите ему в Telegram.');