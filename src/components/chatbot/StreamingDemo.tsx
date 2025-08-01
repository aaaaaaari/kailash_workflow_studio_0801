import React, { useState } from "react";
import { streamingApiClient } from "@/services/streamingApiClient";
import { authStore } from "@/store/authStore";
import toast from "react-hot-toast";

/**
 * Demo component to test streaming functionality
 * This can be used to verify SSE connection and message handling
 */
export function StreamingDemo() {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const sessionId = authStore.getState().session_id;

  const testConnection = () => {
    if (!sessionId) {
      toast.error("No session ID available. Please log in.");
      return;
    }

    setMessages([]);
    setIsConnected(true);

    streamingApiClient.connect(
      "/api/chat/stream/test", // Test endpoint
      sessionId,
      {
        onMessage: (data) => {
          setMessages(prev => [...prev, `Received: ${JSON.stringify(data)}`]);
        },
        onError: (error) => {
          setMessages(prev => [...prev, `Error: ${error.message}`]);
          setIsConnected(false);
        },
        onComplete: () => {
          setMessages(prev => [...prev, "Stream completed"]);
          setIsConnected(false);
        }
      }
    );
  };

  const disconnect = () => {
    streamingApiClient.disconnect();
    setIsConnected(false);
  };

  return (
    <div style={{ padding: "20px", border: "1px solid #ccc", margin: "20px" }}>
      <h3>Streaming Demo</h3>
      <div>
        <button onClick={testConnection} disabled={isConnected}>
          Test SSE Connection
        </button>
        <button onClick={disconnect} disabled={!isConnected}>
          Disconnect
        </button>
      </div>
      <div>
        <p>Status: {isConnected ? "Connected" : "Disconnected"}</p>
        <p>Session ID: {sessionId || "None"}</p>
      </div>
      <div style={{ marginTop: "10px", maxHeight: "200px", overflow: "auto" }}>
        <h4>Messages:</h4>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ fontSize: "12px", marginBottom: "5px" }}>
            {msg}
          </div>
        ))}
      </div>
    </div>
  );
}