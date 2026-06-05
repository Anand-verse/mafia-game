"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function Home() {
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const generateRoomCode = () => {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let result = "";
    for (let i = 0; i < 4; i++) {
      result += characters.charAt(
        Math.floor(Math.random() * characters.length),
      );
    }
    return result;
  };

  const handleCreateRoom = async () => {
    setLoading(true);
    setError("");

    try {
      const newCode = generateRoomCode();

      await setDoc(doc(db, "rooms", newCode), {
        status: "lobby",
        createdAt: serverTimestamp(),
        settings: { maxMafia: 1 },
      });

      router.push(`/host/${newCode}`);
    } catch (err) {
      console.error(err);
      setError("Failed to create room. Check your connection.");
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim()) {
      setError("Please enter your name and a room code.");
      return;
    }

    setLoading(true);
    setError("");
    const code = roomCode.toUpperCase();

    try {
      const roomRef = doc(db, "rooms", code);
      const roomSnap = await getDoc(roomRef);

      if (!roomSnap.exists()) {
        setError("Room not found. Check the code and try again.");
        setLoading(false);
        return;
      }

      localStorage.setItem("mafia_playerName", playerName);
      router.push(`/room/${code}`);
    } catch (err) {
      console.error(err);
      setError("Failed to join room.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div className="relative max-w-lg w-full overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/95 p-8 shadow-[0_30px_90px_-40px_rgba(15,23,42,0.9)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(circle_at_top,_rgba(248,113,113,0.2),transparent_36%)]" />
        <div className="relative">
          <div className="mb-8 text-center">
            <p className="text-sm uppercase tracking-[0.35em] text-slate-400">
              The social deduction party game
            </p>
            <h1 className="mt-4 text-5xl font-black tracking-[0.35em] text-red-500">
              MAFIA
            </h1>
            <p className="mt-4 text-sm text-slate-400">
              Create a room or join with friends using a 4-letter code.
            </p>
          </div>

          {error && (
            <p className="text-red-300 text-sm mb-5 text-center bg-red-900/25 p-3 rounded-xl border border-red-700">
              {error}
            </p>
          )}

          <div className="space-y-6">
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Your Name"
                className="w-full rounded-3xl border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={12}
              />
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="ROOM CODE"
                  className="w-2/3 rounded-3xl border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 uppercase"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  maxLength={4}
                />
                <button
                  onClick={handleJoinRoom}
                  disabled={loading}
                  className="w-1/3 rounded-3xl bg-red-600 px-4 py-3 text-sm font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Join
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-slate-500">
              <span className="h-px flex-1 bg-slate-700" />
              <span className="text-xs uppercase tracking-[0.35em]">or</span>
              <span className="h-px flex-1 bg-slate-700" />
            </div>

            <details className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-6 text-left">
              <summary className="cursor-pointer text-xl font-bold text-yellow-400">
                First time playing? Read this
              </summary>

              <ul className="space-y-2 text-sm text-gray-300 mt-4">
                <li>1. Enter your name and join using the room code.</li>
                <li>2. The host starts the game and assigns roles randomly.</li>
                <li>3. Reveal your role privately using the scratch card.</li>
                <li>4. Mafia choose targets at night. Citizens wait.</li>
                <li>5. Everyone discusses and votes during the day.</li>
                <li>
                  6. Mafia win by outnumbering citizens. Citizens win by finding
                  all Mafia.
                </li>
              </ul>
            </details>

            <button
              onClick={handleCreateRoom}
              disabled={loading}
              className="w-full rounded-3xl bg-slate-700 px-4 py-3 text-sm font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Create new room (host)
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
