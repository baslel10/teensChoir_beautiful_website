# ?? Eklektos Teens Choir ? Website & Admin System

A complete full-stack choir platform with:
- **Hero Landing Page:** Midnight purple/gold/blue gradients, animated 3D-styled interactive **Microphone**, floating musical notes (`? ? ? ? ??`) with pointer-repulsion physics, endless rising musical bubbles, and Voice Part selector.
- **Audition Registration:** Applicants choose their voice section (Soprano, Alto, Tenor, Bass) and submit.
- **Telegram Bot Approval Workflow:** Real-time notifications sent to your Telegram admin group with `[ ? Approve ]` and `[ ? Reject ]` inline buttons.
- **Auto-Account Generation:** On approval, the bot creates a member account with temporary credentials and dispatches an email to the applicant.
- **Mandatory Password Change:** On first login, members are forced to choose their permanent password.
- **Member Portal:** View choir repertoire, search lyrics, see musical keys/tempos, and rehearsal updates.
- **Admin Management via Telegram:** Send songs, lyrics, and view members directly from your Telegram group!

---

## ?? Project Structure

```
eklektos-choir/
??? public/
?   ??? index.html       # Landing page with 3D mic & registration modal
?   ??? login.html       # Member login & password change modal
?   ??? member.html      # Protected member repertoire portal
??? api/
?   ??? register.js      # Audition submission & Telegram alert
?   ??? webhook.js       # Telegram bot webhook (Approve/Reject & commands)
?   ??? login.js         # JWT authentication
?   ??? change-password.js # Mandatory password update
?   ??? me.js            # Member profile data
?   ??? songs.js         # Choir repertoire API
??? lib/
?   ??? auth.js          # JWT & bcrypt password hashing
?   ??? email.js         # Approval & rejection email sender
?   ??? supabase.js      # Database client
?   ??? telegram.js      # Telegram Bot API helper
??? supabase-schema.sql  # Database schema (paste into Supabase SQL editor)
??? vercel.json          # Deployment & URL rewrite rules
??? package.json         # Dependencies
??? .env.example         # Environment variables template
```

---

## ?? Quick Setup Guide

### 1. Database (Supabase ? Free)
1. Go to [supabase.com](https://supabase.com) and create a free project.
2. Open the **SQL Editor** tab in your Supabase dashboard.
3. Paste the contents of `supabase-schema.sql` and click **Run**.
4. Go to **Project Settings ? API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role secret key** (`SUPABASE_SERVICE_KEY`)

---

### 2. Connect Telegram Admin Bot
Your bot is already configured with token:
`8726774725:AAH88qNjjyFIO78omDicqBFImOwKjyF19ks` (@eklektos_admin_bot)

1. Add `@eklektos_admin_bot` into your Telegram choir group: [Join Group Link](https://t.me/+mEGNZ3Gjd4JkNjQ0).
2. Type `/setup` in the group. The bot will reply confirming the group is connected!

#### Available Telegram Commands:
- `/pending` ? View all pending audition requests.
- `/members` ? View active choir members categorized by voice section.
- `/songs add [Title] | [Lyrics]` ? Add a new song to the member portal.
  *Example:* `/songs add Total Praise | Lord I will lift mine eyes unto the hills...`
- `/songs list` ? List all repertoire songs.

---

### 3. Deploy to Vercel (Free)

1. Push this folder to your GitHub or drag into [Vercel](https://vercel.com).
2. Set Environment Variables in Vercel:
   - `TELEGRAM_BOT_TOKEN`: `8726774725:AAH88qNjjyFIO78omDicqBFImOwKjyF19ks`
   - `SUPABASE_URL`: `https://your-project.supabase.co`
   - `SUPABASE_SERVICE_KEY`: `your-service-role-key`
   - `JWT_SECRET`: `any-random-long-string-secret`
   - `SITE_URL`: `https://your-choir-domain.vercel.app`
3. Set your Telegram Webhook once deployed:
   Visit in your browser:
   `https://api.telegram.org/bot8726774725:AAH88qNjjyFIO78omDicqBFImOwKjyF19ks/setWebhook?url=https://your-choir-domain.vercel.app/api/webhook`

---

## ?? Local Testing
You can double-click `public/index.html` in your file explorer to immediately view and test the 3D animated landing page in your browser!
