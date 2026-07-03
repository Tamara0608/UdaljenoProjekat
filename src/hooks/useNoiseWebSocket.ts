import { useState, useEffect, useRef } from "react";

export type NoisePoint = {
  time: string;
  value: number;
  level: number;
  raw: number;
  buzzer_should_fire?: boolean;
  buzzer_manual?: boolean;
};

export function useNoiseWebSocket(maxPoints = 60) {
  const [data, setData] = useState<NoisePoint[]>([]);
  const [connected, setConnected] = useState(false);
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    const connect = () => {
      ws.current = new WebSocket("ws://localhost:8000/ws/live");

      ws.current.onopen = () => setConnected(true);

      ws.current.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type !== "reading") return;
        setData((prev) => {
          const point: NoisePoint = {
            time: new Date(msg.time).toLocaleTimeString("sr-RS", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
            value: Math.round(msg.db_value),
            level: msg.level,
            raw: msg.raw,
            buzzer_should_fire: msg.buzzer_should_fire,
            buzzer_manual: msg.buzzer_manual,
          };
          const next = [...prev, point];
          return next.length > maxPoints ? next.slice(-maxPoints) : next;
        });
      };

      ws.current.onclose = () => {
        setConnected(false);
        setTimeout(connect, 3000);
      };

      ws.current.onerror = () => ws.current?.close();
    };

    connect();
    return () => ws.current?.close();
  }, [maxPoints]);

  return { data, connected };
}
