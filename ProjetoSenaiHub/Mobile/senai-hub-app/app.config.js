require('dotenv').config({ quiet: true });

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    chatbotApiUrl: process.env.EXPO_PUBLIC_CHATBOT_API_URL,
  },
});
