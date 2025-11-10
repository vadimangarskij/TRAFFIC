# EventConnect - Telegram Mini App

Full-featured Telegram Mini App for event booking, social networking, and promoter management.

## Features

- 🎫 **Event Booking**: Browse events, book tickets with Telegram Payments
- 👥 **Social Matching**: Tinder-like interface with geolocation
- 🎵 **Media Content**: Video and audio from events
- 💼 **Job Vacancies**: Apply for roles (user/promoter/manager/admin)
- 📊 **Promoter Dashboard**: Sell tickets with commission tracking
- 🛡️ **Admin Panel**: Statistics and revenue management
- 👤 **User Profiles**: Ticket history, verification, role badges

## Tech Stack

### Frontend (React)
- React 19.0.0-rc-3
- @telegram-apps/sdk 7.1.0
- Tailwind CSS 3.4.14
- Framer Motion 11.5.0
- TanStack Query 5.59.4
- React Hook Form 7.53.0 + Zod 3.23.8

### Backend (NestJS)
- NestJS 11.1.3 + TypeScript 5.6.3
- @supabase/supabase-js 2.45.4
- @nestjs/jwt 10.2.0
- Socket.io 4.8.0

### Database & Bot
- Supabase (PostgreSQL 16.4)
- Telegraf 4.16.3 + @nestjs/telegraf 5.1.0

## Project Structure

```
├── frontend/          # React Telegram Mini App
├── backend/           # NestJS API
├── bot/              # Telegraf Telegram Bot
├── supabase/         # Database schema & RPC
└── README.md
```

## Setup

1. Clone the repository
2. Install dependencies in each directory
3. Configure environment variables
4. Deploy to Vercel and Supabase

### Environment Variables

```bash
# Backend & Bot
TELEGRAM_TOKEN=your_bot_token
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_key
JWT_SECRET=your_jwt_secret
APP_URL=https://your-app.vercel.app

# Frontend
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Deployment

```bash
# Deploy frontend and backend
npm run deploy

# Setup Supabase
supabase db push
supabase functions deploy

# Set bot webhook
curl -X POST https://api.telegram.org/bot$TELEGRAM_TOKEN/setWebhook?url=https://your-bot.vercel.app/api/webhook
```

## Testing

```bash
# Run tests
npm run test

# Coverage
npm run test:coverage
```

## License

MIT