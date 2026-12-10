# Prompt for Google AI Studio — ZPG (Zentrix Payment Gateway)

Build a mobile-first web app called **ZPG – Zentrix Payment Gateway** (React + Tailwind). Use a blue gradient theme, rounded cards, clean modern look (similar layout style to a UPI gateway dashboard).

## 1. Top bar
- **Top-left:** ZPG logo (placeholder, easy to replace) followed immediately by the full name text **"Zentrix Payment Gateway"**.
- **Top-right:** three-line (hamburger) button that opens a slide-in blue sidebar from the side, with a blurred overlay behind it.
- Sidebar menu (keep exactly this order, with expandable sub-menus where useful):
  Dashboard, API Wallet, Pay by Link (Create PayLink / Live Logs), Cashier Settings (**FamApp Connect**), Transaction History, Subscription, Profile.

## 2. Profile
- Each user can upload/set their own **profile logo** (shown as a small round avatar).
- Under the small profile avatar there is a small **"3" button**. Tapping it opens extra menus / other dashboards.
- **Hidden admin access:** tapping the profile icon **7 times** opens an Admin Login page. Nothing about "Admin" is visible anywhere until an admin logs in successfully; only then the "Admin" menu item appears.

## 3. Sign up / Login
- Page 1: Gmail + two password fields (password and confirm password).
- Page 2: **Full Name** and **Category** dropdown: App, Website, Telegram Bot.

## 4. FamApp Connect (Cashier Settings)
- Opens a popup with: UPI ID, FamApp-linked Gmail ID, Gmail App Password. Save button, masked password field.

## 5. Subscription page (monthly plans, ₹)
| Plan | Price | Apps/Projects | Transactions/month | Gateway charge |
|---|---|---|---|---|
| Free | ₹0 | 1 | 100 | 2% |
| Starter | ₹29 | 3 | 1,000 | 1% |
| Plus | ₹49 | 5 | 5,000 | 0.5% |
| Pro | ₹100 | 10 | 25,000 | 0.25% |
| Unlimited | ₹149 | Unlimited | Unlimited | **No charge** |

Show as cards with a "Current plan" badge and an Upgrade button.

## 6. Other
- Dashboard: success / pending / failed counts, amount breakdown chart.
- API Wallet: Live and Test API keys with copy buttons.
- Pay by Link: create PayLink (Order ID, Amount, Customer Mobile, Remark).
- No separate backend for now: keep data in a service layer so it can be swapped later for the Zentrix backend link.

## 7. Security rules (important)
- **Do not hardcode the admin username or password anywhere in the frontend code.** Use a proper auth provider (e.g. Firebase Auth with an admin custom claim) or an environment variable on the server side.
- Never store the Gmail App Password in plain text or in localStorage; store it encrypted server-side only.
- Hosting: Telegram bot (Python) runs 24/7 on bot-hosting.net; app built with Google AI Studio + GitHub.
