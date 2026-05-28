# 🎭 Mafia Game - Online Multiplayer Edition

A real-time multiplayer Mafia/Werewolf game built with **Next.js**, **TypeScript**, **Firebase**, and **Tailwind CSS**. Perfect for playing with friends online!

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#-features)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Setup](#setup)
- [How to Play](#how-to-play)
- [Game Mechanics](#game-mechanics)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## Overview

**Mafia Game** is an online multiplayer implementation of the classic Mafia party game. One player acts as the **Host** who controls the game flow, while other players join the room and take on roles as either **Mafia** members or **Citizens**. The game involves deception, discussion, and voting to eliminate suspects.

## ✨ Features

### 🎮 Core Gameplay
- **Real-time multiplayer** with Firebase Firestore integration
- **Dynamic role assignment** with scratch card reveal system
- **Multiple game phases**: Lobby → Role Reveal → Night → Voting → Resolution
- **Voting system** with tally display and elimination mechanics
- **Win conditions**: Citizens win when all Mafia eliminated, Mafia wins when they equal or outnumber citizens

### 👤 Host Controls
- **Create and manage game rooms** with unique room codes
- **Customizable Mafia count** (1-3 mafias based on player count)
- **Role visibility toggle** to hide/show player roles during gameplay
- **Player management** with real-time player list
- **Start new games** instantly with existing players
- **Game phase control** - manually advance through all phases

### 🚀 Player Features
- **Join rooms** via unique room codes
- **Scratch card** for private role revelation
- **Vote during day phase** for player elimination
- **Mafia selection** during night phase to target citizens
- **Real-time game updates** with countdown timers
- **Eliminated player status** tracking (👻)
- **Prevent mid-game joining** - new players can only join lobby or after game ends

### 🔐 Game Protection
- Players cannot join during active gameplay
- New players can join after game ends for next round
- Vote locking when time expires
- Role information only revealed to intended players

## Tech Stack

- **Frontend**: Next.js 16, React 18, TypeScript
- **Styling**: Tailwind CSS
- **Database**: Firebase Firestore (Real-time)
- **Authentication**: Firebase (localStorage-based for demo)
- **Runtime**: Node.js
- **Build Tool**: Turbopack

## Installation

### Prerequisites
- Node.js 18+ and npm/yarn installed
- Firebase project created at [Firebase Console](https://console.firebase.google.com)

### Clone Repository
```bash
git clone https://github.com/yourusername/mafia-game.git
cd mafia-game
```

### Install Dependencies
```bash
npm install
```

## Setup

### 1. Firebase Configuration

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 2. Firebase Firestore Setup

Create the following Firestore collection structure:

```
rooms/
├── [roomCode]/
│   ├── status: string (lobby, role_reveal, night, voting, citizens_win, mafia_wins)
│   ├── nightTarget: string (current night's target)
│   ├── votingDeadline: number (timestamp)
│   └── players/
│       └── [playerName]/
│           ├── name: string
│           ├── role: string (mafia, citizen, unassigned)
│           ├── isAlive: boolean
│           └── currentVote: string (voted player name)
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Play

### For the Host 👨‍⚖️

1. **Create Room**: Access the home page and start a game
2. **Share Code**: Give the room code to other players
3. **Wait for Players**: Minimum 3 players required
4. **Select Mafia Count**: Choose how many mafias (1-3) before starting
5. **Start Game**: Click "START GAME" when ready
6. **Control Phases**: 
   - Click "BEGIN NIGHT PHASE" after role reveal
   - Click "CONFIRM KILL & WAKE UP" during night
   - Select player to eliminate during voting phase
7. **Start New Game**: After game ends, start another round instantly

### For the Players 🎮

1. **Join Room**: Enter your name and the room code
2. **Wait for Game**: Host will start when ready
3. **Reveal Role**: Use scratch card to privately see your role
4. **Day Phase (Voting)**:
   - Discuss with other players
   - Vote to eliminate suspected Mafia
   - Vote closes after 3 minutes
5. **Night Phase**:
   - **Mafia**: Select a Citizen to eliminate
   - **Citizens**: Sleep/wait
6. **Win**: 
   - **Citizens**: Eliminate all Mafia
   - **Mafia**: Equal or outnumber Citizens

## Game Mechanics

### 🌙 Night Phase
- Mafia members select a target
- Citizens cannot act
- Host confirms the kill and advances to day
- Target is marked as eliminated

### ☀️ Day Phase (Voting)
- 3-minute countdown timer
- All alive players vote for elimination
- Host reviews vote tallies
- Host selects player to eliminate
- Can skip elimination if tied votes

### 🎭 Roles

**Mafia (Red)** 🔴
- Know each other's identities (in real game - here random)
- Choose who to eliminate each night
- Win by equaling or outnumbering Citizens
- Goals: Hide identity and eliminate Citizens

**Citizens (Blue)** 🔵
- Don't know each other's roles
- Can only vote during day phase
- Win by identifying and eliminating all Mafia
- Goals: Find and vote out the Mafia

### 📊 Win Conditions

| Condition | Winner |
|-----------|--------|
| All Mafia eliminated | Citizens 🟢 |
| Mafia ≥ Citizens (alive) | Mafia 🔴 |
| Multiple Mafia available | 1-3 based on player count |

## Project Structure

```
mafia-game/
├── app/
│   ├── component/
│   │   └── ScratchCard.tsx       # Role reveal scratch card
│   ├── host/
│   │   └── [roomCode]/
│   │       └── page.tsx          # Host dashboard
│   ├── room/
│   │   └── [roomCode]/
│   │       └── page.tsx          # Player game view
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Home page (entry point)
│   └── globals.css               # Global styles
├── lib/
│   └── firebase.ts               # Firebase configuration
├── public/                       # Static assets
├── .env.local                    # Environment variables
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind CSS config
├── tsconfig.json                 # TypeScript config
└── package.json                  # Dependencies
```

## Key Components

### ScratchCard Component 🎫
- Interactive scratch-off card for role revelation
- Canvas-based drawing/erasing
- Private role viewing for each player

### Host Dashboard 👨‍⚖️
- Real-time player list with status
- Game phase controls
- Vote tallies and elimination buttons
- Role visibility toggle
- Mafia count selector

### Player Room 🎮
- Role reveal via scratch card
- Night phase target selection (Mafia only)
- Voting interface for day phase
- Real-time game status updates
- Eliminated player indicator

## Game Flow Diagram

```
┌─────────────┐
│   LOBBY     │ ← Players join, Host selects mafia count
└──────┬──────┘
       │ Host clicks "START GAME"
       ↓
┌─────────────────┐
│  ROLE_REVEAL    │ ← Players see scratch cards
└──────┬──────────┘
       │ Host clicks "BEGIN NIGHT PHASE"
       ↓
┌─────────────────┐
│   NIGHT PHASE   │ ← Mafia selects target, Host confirms
└──────┬──────────┘
       │
       ├─→ All Mafia dead? ──→ CITIZENS WIN ✅
       │
       └─→ Otherwise ──→
            ↓
       ┌─────────────────┐
       │  VOTING PHASE   │ ← Players vote (3 min timer)
       └──────┬──────────┘
              │
              ├─→ All Mafia dead? ──→ CITIZENS WIN ✅
              │
              ├─→ Mafia ≥ Citizens? ──→ MAFIA WIN ✅
              │
              └─→ Otherwise ──→ Back to NIGHT PHASE
```

## Contributing

Contributions are welcome! To contribute:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Future Enhancements 🚀

- [ ] Player authentication system
- [ ] Game statistics and leaderboards
- [ ] Multiple room types (e.g., with Doctor, Detective roles)
- [ ] Custom room settings persistence
- [ ] Chat system for in-game discussion
- [ ] Game recording and replay
- [ ] Mobile app version
- [ ] Sound effects and animations
- [ ] Automatic mafia count based on player count

## Troubleshooting

### Players can't see roles
- Make sure host toggles "Show Roles" button during game

### New players can't join
- Game must be in Lobby or after game ends
- Can't join during active gameplay (by design)

### Firebase connection issues
- Verify `.env.local` configuration
- Check Firebase project is active
- Ensure Firestore database is created

### Scratch card not working
- Make sure you're using mouse/touch on supported browser
- Try refreshing the page
- Clear browser cache

## Recent Updates ✨

- ✅ Added role visibility toggle for host
- ✅ Customizable mafia count (1-3)
- ✅ Proper Fisher-Yates shuffle algorithm
- ✅ Prevent joining during active game
- ✅ New game feature after any win condition
- ✅ Fixed scratch card display issues

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions
- Read the How to Play section for common questions

---

**Made with ❤️ for party game enthusiasts** 🎉
