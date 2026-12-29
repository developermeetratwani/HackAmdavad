<p align="center">
  <img src="public/logo.png" alt="Amdavad Hacks 2027 Logo" width="220" />
</p>

<h1 align="center">Amdavad Hacks 2027</h1>

<p align="center">
  <b>Where Heritage Meets Innovation. From Amdavad to the World.</b>
  <br />
  <i>The premier student-led hybrid hackathon celebrating innovation, technology, and culture in Ahmedabad, Gujarat, India.</i>
</p>

<p align="center">
  <a href="https://github.com/developermeetratwani/HackAmdavad/stargazers"><img src="https://img.shields.io/github/stars/developermeetratwani/HackAmdavad?style=for-the-badge&color=f97316" alt="Stars"></a>
  <a href="https://github.com/developermeetratwani/HackAmdavad/network/members"><img src="https://img.shields.io/github/forks/developermeetratwani/HackAmdavad?style=for-the-badge&color=ea580c" alt="Forks"></a>
  <a href="https://github.com/developermeetratwani/HackAmdavad/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge" alt="License"></a>
  <img src="https://img.shields.io/badge/Next.js-16.0-black?style=for-the-badge&logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19.0-61dafb?style=for-the-badge&logo=react" alt="React">
  <img src="https://img.shields.io/badge/TailwindCSS-v4-38bdf8?style=for-the-badge&logo=tailwindcss" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47a248?style=for-the-badge&logo=mongodb" alt="MongoDB">
</p>

---

## 📌 Table of Contents

- [About Amdavad Hacks](#-about-amdavad-hacks)
- [Hackathon Format](#-hackathon-format)
- [Innovation Tracks](#-innovation-tracks)
- [Prizes & Rewards](#-prizes--rewards)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Setup](#local-setup)
  - [Environment Variables](#environment-variables)
  - [Running the App](#running-the-app)
- [Project Structure](#-project-structure)
- [Organizing Team & Contact](#-organizing-team--contact)
- [Attribution & License](#-attribution--license)

---

## 🏛 About Amdavad Hacks

**Amdavad Hacks 2027** is an independent, student-driven hybrid hackathon born in the heart of Ahmedabad, India's first UNESCO World Heritage City. Designed to bridge timeless architectural heritage with futuristic technologies, Amdavad Hacks invites developers, designers, thinkers, and builders across India and beyond to build solutions that scale globally.

- **Location:** Ahmedabad, Gujarat, India (Hybrid)
- **Official Repository:** [Amdavad Hacks on GitHub](https://github.com/developermeetratwani/HackAmdavad)
- **Tagline:** _Where Heritage Meets Innovation. From Amdavad to the World._

---

## 🏆 Hackathon Format

Amdavad Hacks is organized as a structured **2-stage hybrid competition**:

1. **Round 1: Online Ideation & Prototype Qualifier**
   - Open to student teams and builders nationwide.
   - Project submission, code review, and virtual evaluations.
2. **Round 2: Onsite Grand Finale (Ahmedabad)**
   - Top shortlisted finalist teams gather in Ahmedabad for a fast-paced in-person hack sprint.
   - Mentorship sessions, keynote talks, sponsor networking, and live jury pitch presentation.

---

## 🚀 Innovation Tracks

Participants can build solutions across 8 cutting-edge problem domains:

1. **Artificial Intelligence & Machine Learning** — LLMs, agentic workflows, autonomous systems, computer vision.
2. **FinTech & Web3** — Financial inclusion, decentralized apps, payment infrastructure, fraud prevention.
3. **EdTech & Digital Literacy** — Accessible learning, gamified education, vernacular language AI tutors.
4. **Healthcare & MedTech** — Telemedicine, predictive diagnosis, patient management, smart health wearables.
5. **Sustainable Tech & Clean Energy** — Carbon footprint tracking, circular economy, renewable grid optimization.
6. **Smart Cities & Urban Mobility** — Traffic optimization, municipal governance, public safety, smart sensors.
7. **Cybersecurity & Privacy** — Zero trust, data privacy protection, digital forensics, threat mitigation.
8. **Open Innovation** — Bold, unconventional ideas solving genuine real-world friction.

---

## 🎁 Prizes & Rewards

- **Grand Prizes & Rewards:** Worth up to **₹15+ Lakhs** in value!
- Category awards, track bounties, cloud credits, premium developer subscriptions, and exclusive hack merchandise.
- Detailed prize distribution and sponsor track bounties will be announced leading up to registrations.

---

## ✨ Key Features of the Platform

- **Heritage-Infused Aesthetic:** Custom warm palette (Saffron `#F97316`, Heritage Gold `#D4A853`, Sandstone `#E8D5B5`, Warm Ivory `#FFF9F0`) and an artistic Ahmedabad architectural skyline motif.
- **Interactive User Experience:** Smooth scroll powered by Lenis, animated winding timeline journey on desktop with traveling logo marker, and a dedicated animated mobile timeline with real-time scroll tracking.
- **Early Bird Interest Flow (`/interest`):** Live interest form connecting prospective participants directly to MongoDB Atlas.
- **Sponsorship Portal (`/sponsor`):** Dedicated page featuring 8 flexible sponsorship tiers (Title, Platinum, Gold, Silver, Bronze, Technology, Refreshment, Community), downloadable brochure link, and direct sponsor inquiry pipeline.
- **Backend API Endpoints:**
  - `POST /api/interest` — captures participant early-bird entries.
  - `POST /api/sponsor` — processes corporate & community sponsorship inquiries.

---

## 🛠 Tech Stack

| Layer                  | Technologies                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Framework**          | [Next.js 16](https://nextjs.org/) (App Router, Turbopack)                                                   |
| **Frontend UI**        | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/)                                 |
| **Motion & UX**        | [Framer Motion](https://www.framer.com/motion/), [Lenis Smooth Scroll](https://lenis.darkroom.engineering/) |
| **Icons & Typography** | [Lucide React](https://lucide.dev/), Custom Google Fonts                                                    |
| **Database**           | [MongoDB Atlas](https://www.mongodb.com/atlas) (Official MongoDB Node SDK)                                  |
| **Deployment**         | Firebase / Vercel / Node.js Production Server                                                               |

---

## ⚡ Getting Started

Follow these steps to run the Amdavad Hacks platform on your local machine:

### Prerequisites

- [Node.js](https://nodejs.org/) (version `18.x` or higher recommended)
- `npm` (packaged with Node.js)
- [Git](https://git-scm.com/)
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or local MongoDB instance)

### Local Setup

```bash
# 1. Clone the repository
git clone git@github.com:developermeetratwani/HackAmdavad.git
cd HackAmdavad

# 2. Install dependencies
npm install
```

### Environment Variables

Create a `.env.local` file in the root directory:

```env
# MongoDB Atlas Connection URI
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/HacksAmdavad2027?retryWrites=true&w=majority
```

> **Note:** `.env.local` is strictly ignored by `.gitignore` and must never be committed to git.

### Running the App

```bash
# Start local development server
npm run dev

# Open in browser: http://localhost:3000
```

To create and run an optimized production build:

```bash
# Build the production bundle
npm run build

# Start the production server
npm run start
```

---

## 📁 Project Structure

```
project-yogurt/
├── public/                     # Static assets, logos, heritage skyline illustrations
│   ├── amdavad-logo.png        # Transparent Amdavad Hacks logo
│   ├── logo.png                # Brand logo asset
│   └── amdavad-skyline.png     # Ahmedabad heritage skyline band
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/
│   │   │   ├── interest/       # MongoDB early bird interest API
│   │   │   └── sponsor/        # MongoDB sponsorship enquiries API
│   │   ├── brochure/           # Brochure download & viewing page
│   │   ├── interest/           # Early bird registration page
│   │   ├── sponsor/            # Sponsorship portal page
│   │   ├── layout.tsx          # Root layout & SEO metadata
│   │   └── page.tsx            # Main landing page
│   ├── components/             # UI components
│   │   ├── about/              # About Amdavad Hacks section with text reveal
│   │   ├── faq/                # Smooth animated accordion FAQs
│   │   ├── format/             # Hybrid hackathon stages
│   │   ├── hero/               # Hero banner with Ahmedabad cityscape & animations
│   │   ├── marginals/          # Navbar, Footer with skyline band
│   │   ├── prizes/             # Prizes & reward tiers
│   │   ├── sponsors/           # Sponsor tiers & contact info
│   │   ├── team/               # Organizing team section
│   │   ├── timeline/           # Desktop winding SVG & Mobile animated timeline
│   │   └── tracks/             # 8 innovation track cards
│   └── lib/
│       └── mongodb.ts          # Cached MongoDB Atlas client singleton
├── .gitignore
├── package.json
└── README.md
```

---

## 👥 Organizing Team & Contact

Amdavad Hacks is organized by tech enthusiasts and community builders:

- **Meet Ratwani (Max)** — Lead Organizer & Tech  
  📞 Phone: `+91 87348 24104`  
  🐙 GitHub: [@developermeetratwani](https://github.com/developermeetratwani)

- **Kavyaan Peswani (Checo)** — Lead Organizer  
  📞 Phone: `+91 97270 43255`

- **Darshil Talreja** — Marketing Lead

- **Himanshu Chelani** — Social Media Lead

- **Jayesh Rajpalani (Jack)** — Creative Lead

For partnership enquiries, sponsorship decks, or questions:  
Visit our `/sponsor` page or reach out directly to the organizers.

---

## 📄 Attribution & License

- This project is distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for details.
- This platform was originally bootstrapped from the open-source [Project Yogurt](https://github.com/dscnitrourkela/project-yogurt) by **DSC NIT Rourkela** and has been extensively transformed, rebranded, and augmented for **Amdavad Hacks 2027**. We gratefully acknowledge and credit DSC NIT Rourkela and all original contributors for their open-source foundation.

---

<p align="center">
  <b>Built with ❤️ in Ahmedabad for the global developer community.</b>
</p>
