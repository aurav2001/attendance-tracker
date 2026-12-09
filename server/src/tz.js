// Pin the server clock to the organisation's timezone.
// Serverless hosts (Vercel/AWS) run in UTC, which made "today" roll over at
// 05:30 IST and compared the 09:30 shift start against 15:00 IST.
// Override with APP_TIMEZONE (IANA name, e.g. "Asia/Dubai") if needed.
process.env.TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata';
