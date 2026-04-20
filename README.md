# SkillGap Pro 🚀

> An AI-powered career readiness app that identifies the gap between your current skills and your dream job — and gives you a personalised roadmap to close it.

![SkillGap Pro](https://img.shields.io/badge/Built%20with-React-61DAFB?style=flat-square&logo=react)
![Firebase](https://img.shields.io/badge/Database-Firebase-FFCA28?style=flat-square&logo=firebase)
![TailwindCSS](https://img.shields.io/badge/Styled%20with-Tailwind-38BDF8?style=flat-square&logo=tailwindcss)
![Groq](https://img.shields.io/badge/AI-Groq%20LLaMA%203.3-F55036?style=flat-square)

---

## ✨ Features

### 🎯 My Skills Tab
- Add all your current skills
- Select a target role from 8 career paths
- Instantly see which skills match ✅ and which are missing ❌
- Visual **Skill Radar Chart** showing your coverage
- Real-time **readiness percentage**

### 🤖 AI Analysis Tab
- AI-powered **readiness score** (0–100%)
- Personalised **career verdict**
- Your top **strengths** highlighted
- Full list of **skill gaps** to close
- One actionable **career tip**

### 🗺️ Roadmap Tab
- Step-by-step **learning plan** for every missing skill
- Priority levels — **High / Medium / Low**
- **Time estimates** for each skill
- **Free learning resources** recommended per skill

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Auth & Database | Firebase (Auth + Firestore) |
| AI Engine | Groq API (LLaMA 3.3 70B) |
| Backend Proxy | Express.js |

---

## 📁 Project Structure

```
SKILLGAP/
├── src/
│   ├── components/
│   │   └── ProtectedRoute.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Login.jsx
│   │   └── Signup.jsx
│   ├── services/
│   │   └── firebase.js
│   ├── App.jsx
│   └── main.jsx
├── server/
│   ├── server.js
│   ├── package.json
│   └── .env
├── .env
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Firebase project
- A free Groq API key

---

### 1️⃣ Clone the repository

```bash
git clone https://github.com/yourusername/skillgap.git
cd skillgap
```

### 2️⃣ Install frontend dependencies

```bash
npm install
```

### 3️⃣ Install server dependencies

```bash
cd server
npm install
cd ..
```

### 4️⃣ Set up environment variables

Create a `.env` file in the **project root**:

```env
# No variables needed here for frontend (Firebase config is in firebase.js)
```

Create a `.env` file inside the **server/** folder:

```env
GROQ_API_KEY=your_groq_api_key_here
PORT=3001
```

> 🔑 Get your free Groq API key at [console.groq.com](https://console.groq.com)

### 5️⃣ Configure Firebase

Open `src/services/firebase.js` and replace with your Firebase project config:

```js
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-app.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-app.firebasestorage.app",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id",
};
```

> 🔥 Get your config from [Firebase Console](https://console.firebase.google.com)

---

### 6️⃣ Run the app

Open **two terminals** side by side:

**Terminal 1 — React frontend:**
```bash
npm run dev
```

**Terminal 2 — Express API server:**
```bash
cd server
node server.js
```

### 7️⃣ Open in browser

```
http://localhost:5173
```

---

## 🎭 Supported Career Roles

| Role | Icon |
|------|------|
| Frontend Developer | ⚡ |
| Backend Developer | 🔧 |
| Data Scientist | 📊 |
| DevOps Engineer | ☁️ |
| UI/UX Designer | 🎨 |
| Full Stack Developer | 🚀 |
| ML Engineer | 🤖 |
| Cybersecurity Analyst | 🔐 |

---

## 🔐 Authentication

SkillGap Pro uses **Firebase Authentication** with email/password. Each user's skills, role, and AI analysis are saved privately to their own Firestore document.

---

## 📦 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the React frontend |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `cd server && node server.js` | Start the API proxy server |

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you would like to change.

---

## 📄 License

MIT License — feel free to use this project for personal or commercial use.

---

## 👨‍💻 Author

**Akkash Vardhan S**

Built with ❤️ using React, Firebase, Tailwind CSS, and Groq AI.
