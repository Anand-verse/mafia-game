"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { doc, onSnapshot, collection, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function HostDashboard() {
  const params = useParams();
  const roomCode = params.roomCode as string;

  const [room, setRoom] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showRoles, setShowRoles] = useState(false);
  const [mafiaCount, setMafiaCount] = useState(1);

  useEffect(() => {
    if (!roomCode) return;

    const roomRef = doc(db, "rooms", roomCode);
    const unsubRoom = onSnapshot(roomRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setRoom(data);
        // Calculate remaining time for the timer
        if (data.status === "voting" && data.votingDeadline) {
          setTimeLeft(Math.max(0, Math.floor((data.votingDeadline - Date.now()) / 1000)));
        }
      }
      setLoading(false);
    });

    const playersRef = collection(db, "rooms", roomCode, "players");
    const unsubPlayers = onSnapshot(playersRef, (snapshot) => {
      const playersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPlayers(playersList);
    });

    return () => { unsubRoom(); unsubPlayers(); };
  }, [roomCode]);

  // Real-time countdown timer tick
  useEffect(() => {
    if (room?.status !== "voting" || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [room?.status, timeLeft]);

  const startGame = async () => {
    if (players.length < 3) {
      alert("You need at least 3 players to start!");
      return;
    }
    const shuffledPlayers = [...players].sort(() => 0.5 - Math.random());
    const batch = writeBatch(db);

    shuffledPlayers.forEach((player, index) => {
      const playerRef = doc(db, "rooms", roomCode, "players", player.id);
      let role = index < mafiaCount ? "mafia" : "citizen";
      batch.update(playerRef, { role: role, currentVote: null });
    });

    const roomRef = doc(db, "rooms", roomCode);
    batch.update(roomRef, { status: "role_reveal", settings: { maxMafia: mafiaCount } });
    await batch.commit();
  };

  const startNightPhase = async () => {
    const roomRef = doc(db, "rooms", roomCode);
    const batch = writeBatch(db);
    // Clear all old votes when starting a new night
    players.forEach(p => {
      const pRef = doc(db, "rooms", roomCode, "players", p.id);
      batch.update(pRef, { currentVote: null, nightChoice: null });
    });
    batch.update(roomRef, { status: "night", nightTarget: null });
    await batch.commit();
  };

 const confirmKill = async () => {
  const batch = writeBatch(db);
  const roomRef = doc(db, "rooms", roomCode);

  const aliveMafia = players.filter(
    (p) => p.role === "mafia" && p.isAlive
  );

  const selectedTargets = aliveMafia
    .map((m) => m.nightChoice)
    .filter(Boolean);

  const uniqueTargets = Array.from(new Set(selectedTargets));

  uniqueTargets.forEach((targetId) => {
    const targetRef = doc(db, "rooms", roomCode, "players", targetId);
    batch.update(targetRef, { isAlive: false });
  });

  players.forEach((p) => {
    const playerRef = doc(db, "rooms", roomCode, "players", p.id);
    batch.update(playerRef, { nightChoice: null });
  });

  batch.update(roomRef, {
    status: "voting",
    nightTarget: null,
    votingDeadline: Date.now() + 180000,
  });

  await batch.commit();
};

  // NEW: Process the day's vote, eliminate the player, and check if anyone won
  const eliminatePlayer = async (targetId: string | null) => {
    const batch = writeBatch(db);
    const roomRef = doc(db, "rooms", roomCode);

    // Create a simulation of the next state to check win conditions
    let nextAlivePlayers = players.filter(p => p.isAlive);
    
    if (targetId) {
      const targetRef = doc(db, "rooms", roomCode, "players", targetId);
      batch.update(targetRef, { isAlive: false });
      nextAlivePlayers = nextAlivePlayers.filter(p => p.id !== targetId);
    }

    // Win condition math
    const aliveMafia = nextAlivePlayers.filter(p => p.role === "mafia").length;
    const aliveCitizens = nextAlivePlayers.length - aliveMafia;

    let nextStatus = "night";
    if (aliveMafia === 0) nextStatus = "citizens_win";
    else if (aliveMafia >= aliveCitizens) nextStatus = "mafia_wins";

    batch.update(roomRef, { status: nextStatus });
    await batch.commit();
  };

  if (loading) return <div className="min-h-screen bg-gray-900 text-white flex justify-center items-center">Loading Room...</div>;

  // Helper to count votes
  const getVoteCount = (playerId: string) => players.filter(p => p.currentVote === playerId).length;

  return (
    <main className="min-h-screen bg-gray-900 text-white p-4 flex flex-col items-center">
      <div className="max-w-2xl w-full bg-gray-800 p-8 rounded-xl shadow-lg border border-gray-700">
        <div className="text-center mb-8">
          <h2 className="text-xl text-gray-400 font-semibold mb-2">ROOM CODE</h2>
          <h1 className="text-6xl font-extrabold text-red-500 tracking-widest">{roomCode}</h1>
        </div>

        <div className="bg-gray-700 rounded-lg p-4 mb-8">
          <h3 className="text-lg font-bold mb-4 border-b border-gray-600 pb-2">Players</h3>
          <ul className="space-y-2">
            {players.map((p) => (
              <li key={p.id} className={`bg-gray-800 p-3 rounded flex justify-between items-center ${!p.isAlive ? 'opacity-50 line-through' : ''}`}>
                <span className="font-medium">{p.name} {(!p.isAlive) && '💀'}</span>
                <div className="flex gap-2">
                  {room?.status === "voting" && p.isAlive && p.currentVote && (
                    <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-900 text-yellow-300">
                      Voted: {p.currentVote}
                    </span>
                  )}
                  {room?.status !== "lobby" && (
                    <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${p.role === 'mafia' ? 'bg-red-900 text-red-300' : 'bg-blue-900 text-blue-300'}`}>
                      {p.role}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Phase-based UI rendering */}
        {room?.status === "lobby" ? (
          <div>
            <div className="bg-gray-900 p-6 rounded-xl border border-blue-900 mb-6">
              <h3 className="text-lg font-bold text-blue-400 mb-4">🎭 Select Number of Mafias</h3>
              <p className="text-gray-400 text-sm mb-4">Total Players: {players.length}</p>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[1, 2, 3].map((num) => (
                  <button
                    key={num}
                    onClick={() => setMafiaCount(num)}
                    disabled={num > players.length - 2}
                    className={`p-3 rounded font-bold text-lg transition ${
                      mafiaCount === num
                        ? 'bg-red-600 text-white border-2 border-red-400'
                        : 'bg-gray-700 text-gray-300 border-2 border-gray-600 hover:bg-gray-600'
                    } ${num > players.length - 2 ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                {mafiaCount === 1 && "1 Mafia, " + (players.length - 1) + " Citizens"}
                {mafiaCount === 2 && "2 Mafias, " + (players.length - 2) + " Citizens"}
                {mafiaCount === 3 && "3 Mafias, " + (players.length - 3) + " Citizens"}
              </p>
            </div>
            <button onClick={startGame} disabled={players.length < 3} className="w-full p-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 transition rounded font-bold text-lg">
              START GAME
            </button>
          </div>
        ) : room?.status === "role_reveal" ? (
          <button onClick={startNightPhase} className="w-full p-4 bg-purple-600 hover:bg-purple-700 transition rounded font-bold text-lg">
            BEGIN NIGHT PHASE
          </button>
        ) : room?.status === "night" ? (
          <div className="bg-gray-900 p-6 rounded-xl border border-purple-900 text-center">
            <h3 className="text-2xl font-bold text-purple-500 mb-4">🌙 Night Phase</h3>
            
            {/* Mafia Selections */}
            <div className="mb-6 p-4 bg-red-900/20 border border-red-800 rounded text-left">
              <p className="text-red-300 font-bold mb-3 text-center">Mafia Kill Orders:</p>
              <div className="space-y-2">
                {players.filter(p => p.role === 'mafia' && p.isAlive).length === 0 ? (
                  <p className="italic text-gray-500 text-center">No mafia alive.</p>
                ) : (
                  players.filter(p => p.role === 'mafia' && p.isAlive).map(m => {
                    const choice = players.find(pl => pl.id === m.nightChoice);
                    const isSelected = !!m.nightChoice;
                    return (
                      <div key={m.id} className={`flex justify-between items-center p-3 rounded border ${
                        isSelected 
                          ? 'bg-red-900/40 border-red-600' 
                          : 'bg-gray-800 border-gray-600'
                      }`}>
                        <span className="font-medium">{m.name} 🔴</span>
                        <span className={`text-sm font-bold ${
                          isSelected
                            ? 'text-green-300'
                            : 'text-gray-400'
                        }`}>
                          {m.nightChoice ? `→ ${choice?.name || m.nightChoice}` : '—'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Kill Summary */}
            <div className="mb-6 p-4 bg-gray-800 rounded border border-gray-600">
              <p className="text-gray-400 mb-2 font-bold text-left">Summary:</p>
              {(() => {
                const aliveMafia = players.filter(p => p.role === 'mafia' && p.isAlive);
                const selections = aliveMafia.map(m => m.nightChoice).filter(Boolean);
                const uniqueTargets = Array.from(new Set(selections));
                const selectedCount = selections.length;

                if (aliveMafia.length === 0) {
                  return <p className="text-gray-500 text-sm">No mafias alive</p>;
                }

                if (selectedCount < aliveMafia.length) {
                  return (
                    <p className="text-yellow-400 text-sm text-left">
                      ⏳ Waiting for all {aliveMafia.length} mafia to select... ({selectedCount}/{aliveMafia.length})
                    </p>
                  );
                }

                return (
                  <div className="text-left space-y-1">
                    <p className="text-green-300 text-sm font-bold">✓ All mafia selected unique targets</p>
                    <p className="text-gray-400 text-sm">{uniqueTargets.length} player(s) will be eliminated:</p>
                    {uniqueTargets.map(targetId => {
                      const targetPlayer = players.find(p => p.id === targetId);
                      return (
                        <p key={targetId} className="text-red-300 text-sm ml-2">• {targetPlayer?.name}</p>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <button 
              onClick={confirmKill} 
              disabled={players.filter(p => p.role === 'mafia' && p.isAlive).length > players.filter(p => p.role === 'mafia' && p.isAlive && p.nightChoice).length}
              className="w-full p-4 bg-yellow-600 hover:bg-yellow-700 transition rounded font-bold text-lg text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              CONFIRM KILLS & WAKE UP CITY
            </button>
          </div>
        ) : room?.status === "voting" ? (
          <div className="bg-gray-900 p-6 rounded-xl border border-blue-900 text-center">
            <h3 className="text-2xl font-bold text-blue-500 mb-2">Voting Phase</h3>
            <div className="text-4xl font-mono mb-6 text-white">
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>
            
            <div className="space-y-2 mb-6 text-left">
              <p className="text-gray-400 mb-2">Vote Tallies:</p>
              {players.filter(p => p.isAlive).map(p => {
                const count = getVoteCount(p.id);
                if (count === 0) return null;
                return (
                  <div key={p.id} className="flex justify-between bg-gray-800 p-2 rounded">
                    <span>{p.name}</span>
                    <span className="font-bold text-yellow-500">{count} votes</span>
                  </div>
                );
              })}
            </div>

            <div className="text-sm text-gray-400 mb-4">Review the votes above, then choose the player to eliminate:</div>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {players.filter(p => p.isAlive).map(p => (
                <button key={p.id} onClick={() => eliminatePlayer(p.id)} className="p-2 bg-red-900 hover:bg-red-800 rounded text-red-200 font-bold border border-red-700">
                  Eliminate {p.name}
                </button>
              ))}
            </div>
            <button onClick={() => eliminatePlayer(null)} className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-sm font-bold mt-2">
              SKIP ELIMINATION (TIE)
            </button>
          </div>
        ) : room?.status.includes("win") ? (
          <div className={`p-8 rounded-xl text-center border-4 ${room.status === 'mafia_wins' ? 'bg-red-900 border-red-500' : 'bg-blue-900 border-blue-500'}`}>
            <h2 className="text-5xl font-black mb-4 uppercase">{room.status === 'mafia_wins' ? 'Mafia Wins!' : 'Citizens Win!'}</h2>
            <button onClick={startNightPhase} className="px-6 py-3 bg-gray-800 hover:bg-gray-700 rounded font-bold border border-gray-600">Play Next Round</button>
          </div>
        ) : null}
      </div>
    </main>
  );
}