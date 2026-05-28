"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { doc, onSnapshot, setDoc, collection, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ScratchCard from "@/app/component/ScratchCard";

export default function PlayerRoom() {
  const params = useParams();
  const router = useRouter();
  const roomCode = params.roomCode as string;

  const [room, setRoom] = useState<any>(null);
  const [playerData, setPlayerData] = useState<any>(null);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [canJoin, setCanJoin] = useState(true);

  useEffect(() => {
    const playerName = localStorage.getItem("mafia_playerName");
    if (!playerName) { router.push("/"); return; }

    const roomRef = doc(db, "rooms", roomCode);
    const playersRef = collection(db, "rooms", roomCode, "players");

    // First, check if room exists and if player can join
    const unsubRoom = onSnapshot(roomRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setRoom(data);
        if (data.status === "voting" && data.votingDeadline) {
          setTimeLeft(Math.max(0, Math.floor((data.votingDeadline - Date.now()) / 1000)));
        }
      }
    });

    const unsubAllPlayers = onSnapshot(playersRef, (snapshot) => {
      const playersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllPlayers(playersList);
      
      // Check if current player is already in the room
      const isPlayerInRoom = playersList.some(p => p.id === playerName);
      setCanJoin(isPlayerInRoom);
    });

    // Check room status to determine if new players can join
    const unsubCheck = onSnapshot(roomRef, (docSnap) => {
      if (docSnap.exists()) {
        const roomData = docSnap.data();
        // Only allow joining if: room is in lobby OR player is already in the room OR game has ended
        if (roomData.status === "lobby" || roomData.status.includes("win")) {
          setCanJoin(true);
        }
      }
    });

    // Only join if room is in lobby status
    const playerRef = doc(db, "rooms", roomCode, "players", playerName);
    const attemptJoin = async () => {
      const unsubRoomCheck = onSnapshot(roomRef, (docSnap) => {
        if (docSnap.exists()) {
          const roomData = docSnap.data();
          // Only allow joining if room is in lobby or if game has ended (they can join next round)
          if (roomData.status === "lobby" || roomData.status.includes("win")) {
            setDoc(playerRef, { name: playerName, isAlive: true, role: "unassigned", currentVote: null }, { merge: true });
            setCanJoin(true);
          } else {
            // Game is in progress, mark as can't join
            setCanJoin(false);
          }
        }
        unsubRoomCheck();
      });
    };
    attemptJoin();

    const unsubPlayer = onSnapshot(playerRef, (docSnap) => {
      if (docSnap.exists()) setPlayerData(docSnap.data());
    });

    return () => { unsubRoom(); unsubPlayer(); unsubAllPlayers(); unsubCheck(); };
  }, [roomCode, router]);

  useEffect(() => {
    if (room?.status !== "voting" || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [room?.status, timeLeft]);

  const handleMafiaSelect = async (targetId: string) => {
    if (playerData.role !== "mafia" || !playerData.isAlive) return;
    const roomRef = doc(db, "rooms", roomCode);
    await updateDoc(roomRef, { nightTarget: targetId });
  };

  // NEW: Player casts their vote
  const handleVote = async (targetId: string) => {
    if (!playerData.isAlive || timeLeft <= 0) return;
    const playerRef = doc(db, "rooms", roomCode, "players", playerData.name);
    await updateDoc(playerRef, { currentVote: targetId });
  };

  if (!room || !playerData) {
    if (!canJoin && room?.status && !room.status.includes("win") && room.status !== "lobby") {
      return (
        <div className="min-h-screen bg-gray-900 text-white flex justify-center items-center">
          <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg border border-red-700 text-center">
            <h1 className="text-4xl font-bold mb-4 text-red-400">🚫 Game In Progress</h1>
            <p className="text-gray-300 mb-4">The game is currently active and new players cannot join.</p>
            <p className="text-gray-400 text-sm">Please wait until the current game ends.</p>
          </div>
        </div>
      );
    }
    return <div className="min-h-screen bg-gray-900 text-white flex justify-center items-center">Entering...</div>;
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white p-4 flex flex-col items-center justify-center">
      <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg border border-gray-700 text-center">
        <h2 className="text-gray-400 mb-2 font-mono tracking-widest text-sm">ROOM: {roomCode}</h2>
        <h1 className="text-4xl font-bold mb-8 text-blue-400">{playerData.name} {(!playerData.isAlive) && '💀'}</h1>
        
        {!playerData.isAlive && room.status !== "citizens_win" && room.status !== "mafia_wins" ? (
          <div className="p-6 bg-red-900/20 border border-red-800 rounded-lg">
            <h2 className="text-3xl mb-4">👻</h2>
            <p className="text-red-400 font-bold text-xl">You have been eliminated.</p>
          </div>
        ) : room.status === "lobby" ? (
          <div>
            <div className="animate-pulse bg-gray-700 w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center text-3xl">⏳</div>
            <p className="text-gray-300 font-medium">Waiting for the host to start...</p>
          </div>
        ) : room.status === "role_reveal" ? (
          <div className="animate-fade-in w-full">
            <p className="text-2xl text-green-400 font-extrabold mb-2 uppercase tracking-wide">Game Started!</p>
            <ScratchCard role={playerData.role} />
          </div>
        ) : room.status === "night" ? (
          <div className="animate-fade-in w-full">
            <h3 className="text-2xl font-bold text-purple-500 mb-2">The City Sleeps</h3>
            {playerData.role === "mafia" ? (
              <div className="mt-6 text-left">
                <p className="text-red-400 font-bold mb-4 text-center">Choose someone to eliminate:</p>
                <div className="space-y-3">
                  {allPlayers.filter(p => p.isAlive && p.id !== playerData.name).map(p => (
                    <button key={p.id} onClick={() => handleMafiaSelect(p.id)} className={`w-full p-4 rounded font-bold text-left transition border ${room.nightTarget === p.id ? 'bg-red-600 border-red-500 text-white' : 'bg-gray-700 border-gray-600'}`}>
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-8 text-center p-6 bg-gray-900 rounded-lg border border-gray-700 text-6xl">😴</div>
            )}
          </div>
        ) : room.status === "voting" ? (
          <div className="animate-fade-in w-full">
            <h3 className="text-2xl font-bold text-yellow-500 mb-2">Daytime Discussion</h3>
            <p className="text-gray-400 mb-4">Discuss and vote for the Mafia.</p>
            
            <div className="text-3xl font-mono mb-6 text-white bg-gray-900 p-3 rounded">
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>

            {timeLeft === 0 ? (
              <p className="text-red-400 font-bold mb-4">Time is up! Voting is locked.</p>
            ) : (
              <div className="space-y-3 text-left">
                {allPlayers.filter(p => p.isAlive && p.id !== playerData.name).map(p => (
                  <button 
                    key={p.id} 
                    onClick={() => handleVote(p.id)} 
                    className={`w-full p-4 rounded font-bold text-left transition border flex justify-between ${playerData.currentVote === p.id ? 'bg-yellow-600 border-yellow-500 text-gray-900' : 'bg-gray-700 border-gray-600 hover:bg-gray-600'}`}
                  >
                    <span>{p.name}</span>
                    {playerData.currentVote === p.id && <span>✓ Voted</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : room.status.includes("win") ? (
          <div className={`p-8 rounded-xl text-center border-4 ${room.status === 'mafia_wins' ? 'bg-red-900 border-red-500' : 'bg-blue-900 border-blue-500'}`}>
            <h2 className="text-4xl font-black mb-4 uppercase">{room.status === 'mafia_wins' ? 'Mafia Wins!' : 'Citizens Win!'}</h2>
            <p className="text-gray-300 mb-4">🎉 Game Over!</p>
            <p className="text-gray-300 text-sm">
              {room.status === 'citizens_win' 
                ? "You'll be included in the next game. Waiting for the Host to start..."
                : "Wait for the Host to start the next game or join a new room."}
            </p>
          </div>
        ) : null}
      </div>
    </main>
  );
}