# PennyUp 💚
### Small spends. Bigger savings.

PennyUp is an AI-powered automatic micro-savings platform designed for India. It helps users build better financial habits by simulating automatic round-up savings whenever they make a purchase.

Instead of manually saving money, PennyUp calculates the difference between a transaction amount and the next selected rounding milestone.

**Example:**
- Purchase amount: ₹180
- Round-up amount: ₹200
- Simulated savings: ₹20

## ✨ Features

- **Smart Round-ups:** Round transactions to ₹10, ₹50, or ₹100.
- **Savings Dashboard:** Track total savings, monthly savings, and progress.
- **Transaction Management:** Add and manage simulated transactions.
- **Savings Goals:** Create and track personal financial goals.
- **AI Financial Assistant:** Get personalized spending insights using Gemini AI.
- **Interactive Analytics:** Visualize spending and savings trends.
- **CSV Export:** Download financial reports.
- **Firebase Authentication:** Google sign-in support.
- **Cloud Firestore:** Cloud-based data synchronization.
- **Demo Mode:** Explore the application without Firebase configuration.
- **Dark Mode:** Switch between light and dark themes.
- **Responsive UI:** Optimized for desktop and mobile devices.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Firebase Authentication | User authentication |
| Cloud Firestore | Database |
| Google Gemini API | AI financial assistant |
| Recharts | Financial analytics |
| Lucide Icons | UI icons |

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/PennyUp.git
cd PennyUp
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

Add the Firebase and Gemini configuration variables required by your implementation.

Never expose private API keys in frontend code. Gemini requests should be handled through a secure server-side endpoint.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🔥 Firebase Configuration

PennyUp supports Firebase Authentication and Cloud Firestore when configured.

To enable cloud functionality:

1. Create a Firebase project.
2. Register your web application.
3. Configure Firebase Authentication.
4. Enable Cloud Firestore.
5. Add the required Firebase configuration.
6. Deploy and verify restrictive Firestore security rules.

**Security notice:** Review Firestore rules before allowing public users to access the application. Ensure authenticated users can access only their own data.

## 🤖 AI Financial Assistant

PennyUp integrates Google Gemini to provide:

- Spending pattern analysis.
- Category-wise expense insights.
- Monthly financial summaries.
- Personalized saving suggestions.
- Realistic savings targets.

The assistant analyzes available application data and does not claim access to actual bank accounts.

## 💰 Smart Savings Logic

PennyUp calculates round-up savings using:

```javascript
const savings =
  amount % roundUpValue === 0
    ? 0
    : roundUpValue - (amount % roundUpValue);
```

Daily and monthly savings limits are applied according to the configured rules.

All savings in the current prototype are simulated.

## 🔐 Financial Safety

PennyUp is currently a simulated fintech prototype.

- No real money transfers.
- No real bank account connections.
- No UPI PIN collection.
- No OTP or banking credential collection.
- No claims of actual financial transactions.

Future integrations would require appropriate authorization, user consent, and compliance with applicable RBI and NPCI requirements.

## 📊 Analytics

PennyUp provides interactive financial visualizations covering:

- Monthly spending.
- Monthly savings.
- Category-wise expenses.
- Savings growth.
- Transaction history.
- Downloadable CSV reports.

## 🎯 Project Vision

The vision behind PennyUp is to make saving money effortless.

By combining micro-savings, financial analytics, and AI-powered insights, PennyUp aims to help users develop consistent saving habits, one transaction at a time.

## 👨‍💻 Developer

**Tejas Gurav**

GitHub: https://github.com/TejasGurav-45

## 📄 License

Choose an appropriate open-source license before distributing the project.

---

**PennyUp — Small spends. Bigger savings.** 💚
