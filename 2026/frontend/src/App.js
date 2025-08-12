import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  const [question, setQuestion] = useState("Loading...");
  const [answer, setAnswer] = useState("");
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const isSpeakingRef = useRef(false);

  // 🚀 Speak the given text using selected voice
  function speakText(text) {
    if (!text.trim()) return;

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;

    isSpeakingRef.current = true;

    utterance.onend = () => {
      console.log("✅ Speech ended");
      isSpeakingRef.current = false;
      startListening(); // start recognition AFTER speaking finishes
    };

    window.speechSynthesis.speak(utterance);
  }

  // 🎤 Start listening (after speaking ends)
  const startListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.abort(); // stop if already running
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    let finalTranscript = "";

    recognition.onresult = (event) => {
      let currentTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const result = event.results[i];
        const transcriptChunk = result[0].transcript;

        if(transcriptChunk.includes("over and out"))
        {
          submitAnswer() ;
        }
        if (result.isFinal) {
          finalTranscript += transcriptChunk + " ";
        } else {
          currentTranscript += transcriptChunk;
        }
      }

      setAnswer(finalTranscript + currentTranscript);
    };

    recognition.onend = () => {
      console.log("🛑 Recognition ended.");
      if (listening) {
        recognition.start(); // auto-restart if user didn't press stop
      }
    };

    recognition.onerror = (e) => {
      console.error("🎤 Error:", e.error);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
    console.log("🎤 Listening started");
  };

  // 🚫 Stop listening manually
  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setListening(false);
    console.log("⛔ Listening stopped");
  };

  // 🚀 First question fetch + voice load
  useEffect(() => {
    const loadVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      setVoices(allVoices);
      const indianVoice = allVoices.find((v) => v.lang === "en-IN");
      if (indianVoice) setSelectedVoice(indianVoice);
    };

    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();

    fetch("http://localhost:5000/api/next", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer: "" }),
    })
      .then((res) => res.json())
      .then((data) => {
        setQuestion(data.question);
        setAnswer("Please wait for the interviewer to finish the question...");
        // speak only after voices are loaded
        const speakAfterVoiceReady = () => {
          if (selectedVoice || voices.length) {
            speakText(data.question);
          } else {
            setTimeout(speakAfterVoiceReady, 100);
          }
        };
        speakAfterVoiceReady();
      });
  }, []);

  // 🟢 Submit answer and load next question
  const submitAnswer = async () => {
    stopListening();
    setAnswer("Please wait for the interviewer to finish the question...");

    const res = await fetch("http://localhost:5000/api/next", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    });

    const data = await res.json();
    setQuestion(data.question);
    speakText(data.question);
  };

  return (
    <div style={{ width: 600, margin: "100px auto", fontFamily: "Arial" }}>
      <h2>AI Interview</h2>
      <div style={{ marginBottom: 10 }}>{question}</div>
      <textarea
        rows={5}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        style={{ width: "100%", marginBottom: 10 }}
      />
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={submitAnswer}>Next</button>
        <button
          onClick={() => {
            listening ? stopListening() : startListening();
          }}
        >
          {listening ? "Stop Speaking" : "Start Speaking"}
        </button>
      </div>
    </div>
  );
}
