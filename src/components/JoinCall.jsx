import React, { useEffect, useRef, useState } from "react";
import DailyIframe from "@daily-co/daily-js";
import { useGenerateDailyTokenMutation } from "../redux/apiSlice";

/**
 * Props-driven Daily.co join UI (call-object mode).
 * Does not create rooms — only joins with roomName + meetLink + token.
 */
export default function JoinCall({
  roomName,
  meetLink,
  userName = "center",
  onExit,
  onInfo,
}) {
  const callRef = useRef(null);
  const localVideoRef = useRef(null);
  const [participants, setParticipants] = useState({});
  const [isJoined, setIsJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Preparing call...");
  const [generateDailyToken] = useGenerateDailyTokenMutation();

  const updateParticipants = () => {
    if (!callRef.current) return;
    setParticipants({ ...callRef.current.participants() });
  };

  const getToken = async () => {
    const data = await generateDailyToken({ roomName, userName }).unwrap();
    return data?.token ?? null;
  };

  const leaveCall = async () => {
    if (callRef.current) {
      try {
        await callRef.current.leave();
      } catch {
        /* ignore */
      }
      try {
        callRef.current.destroy();
      } catch {
        /* ignore */
      }
      callRef.current = null;
    }
    setIsJoined(false);
    onExit?.();
  };

  const toggleMute = async () => {
    if (!callRef.current) return;
    const next = !isMuted;
    await callRef.current.setLocalAudio(!next);
    setIsMuted(next);
  };

  useEffect(() => {
    if (!meetLink || !roomName) {
      setStatusMessage("Please wait. consultation has not started yet.");
      return undefined;
    }

    let cancelled = false;

    const joinCall = async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error("No token received");
        if (cancelled) return;

        if (callRef.current) {
          await callRef.current.leave();
          callRef.current.destroy();
          callRef.current = null;
        }

        const call = DailyIframe.createCallObject({
          subscribeToTracksAutomatically: true,
        });
        callRef.current = call;

        call.on("joined-meeting", () => {
          setIsJoined(true);
          setStatusMessage("You joined the call.");
          updateParticipants();
          const local = call.participants().local;
          if (local?.tracks?.video?.track && localVideoRef.current) {
            localVideoRef.current.srcObject = new MediaStream([
              local.tracks.video.track,
            ]);
          }
        });

        call.on("participant-joined", updateParticipants);
        call.on("participant-updated", updateParticipants);
        call.on("participant-left", updateParticipants);

        call.on("left-meeting", () => {
          setIsJoined(false);
          setParticipants({});
          onExit?.();
        });

        call.on("error", (e) => {
          const msg = (e?.errorMsg || "").toLowerCase();
          if (msg.includes("expired")) {
            onInfo?.("This consultation room has expired.");
          } else if (msg.includes("not found")) {
            onInfo?.("This consultation room does not exist anymore.");
          } else {
            onInfo?.(e?.errorMsg || "Unknown error");
          }
          setStatusMessage("Failed to join call.");
          onExit?.();
        });

        await call.join({ url: meetLink, token });
        await call.startCamera();
      } catch {
        if (!cancelled) setStatusMessage("Failed to join call.");
      }
    };

    joinCall();

    return () => {
      cancelled = true;
      if (callRef.current) {
        callRef.current.leave();
        callRef.current.destroy();
        callRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomName, meetLink]);

  if (!meetLink || !roomName) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <p className="text-slate-600 text-center">
          Please wait. consultation has not started yet.
        </p>
      </div>
    );
  }

  const remotes = Object.values(participants).filter((p) => !p.local);

  const videoTileClass =
    "relative h-[min(36vh,calc((100vw-4rem)*9/16),360px)] w-full overflow-hidden rounded-xl bg-slate-800 md:h-[min(calc(50dvh-7rem),calc((50vw-5rem)*9/16),420px)]";

  return (
    <div className="flex w-full flex-col gap-3 rounded-xl bg-slate-900 p-3 text-white sm:p-4">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 justify-items-center gap-3 sm:gap-4 md:grid-cols-2">
        <div className={videoTileClass}>
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-contain"
          />
          <div className="absolute bottom-2 left-2 rounded bg-black/50 px-2 py-1 text-xs">
            You {isMuted ? "(Muted)" : ""}
          </div>
        </div>

        {remotes.map((p) => {
          const videoTrack = p.tracks?.video?.track;
          const audioTrack = p.tracks?.audio?.track;
          return (
            <div key={p.session_id} className={videoTileClass}>
              <video
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full object-contain"
                ref={(el) => {
                  if (videoTrack && el) {
                    el.srcObject = new MediaStream([videoTrack]);
                  }
                }}
              />
              <audio
                autoPlay
                playsInline
                ref={(el) => {
                  if (audioTrack && el) {
                    el.srcObject = new MediaStream([audioTrack]);
                  }
                }}
              />
              {p.tracks?.audio?.state === "off" && (
                <span className="absolute bottom-2 left-2 text-xs bg-black/50 px-2 py-1 rounded">
                  Muted
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-3 py-2">
        {isJoined ? (
          <>
            <button
              type="button"
              onClick={toggleMute}
              className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600"
            >
              {isMuted ? "Unmute" : "Mute"}
            </button>
            <button
              type="button"
              onClick={leaveCall}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500"
            >
              End Call
            </button>
          </>
        ) : (
          <p className="text-slate-300">{statusMessage}</p>
        )}
      </div>
    </div>
  );
}
