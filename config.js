require("dotenv").config();

exports.config = {
  botToken: process.env.BOT_TOKEN,
  apiUrl: process.env.API_URL,
  apiKey: process.env.API_KEY
};