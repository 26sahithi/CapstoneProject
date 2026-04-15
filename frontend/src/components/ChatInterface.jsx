import React, { useState, useEffect, useRef } from 'react';
import useStore from '../store/useStore';
import { Send, Mic, Volume2, VolumeX, Globe } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

export function ChatInterface() {
  const [input, setInput] = useState('');
  const [isSynthesizing, setIsSynthesizing] = useState(true);
  const { messages, addMessage, isRecording, setRecording, setSpeaking, setAnimationState, setEmotionState, character, language, setLanguage, triggerMessage, setTriggerMessage, userId, mode } = useStore();
  const messagesEndRef = useRef(null);
  const synth = window.speechSynthesis;
  const recognitionRef = useRef(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);

  useEffect(() => {
    if (triggerMessage) {
      handleSend(triggerMessage);
      setTriggerMessage(null);
    }
  }, [triggerMessage]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      
      recognitionRef.current.lang = language;

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSend(transcript, true);
        setRecording(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setRecording(false);
      };

      recognitionRef.current.onend = () => {
        setRecording(false);
      };
    }
  }, [language]);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setRecording(false);
    } else {
      if(recognitionRef.current) {
         try {
           recognitionRef.current.start();
           setRecording(true);
         } catch(e) {
             console.error(e);
         }
      } else {
          alert("Speech recognition not supported in this browser.");
      }
    }
  };

  const handleSend = async (messageText = input, isVoiceInput = false) => {
    if (!messageText.trim()) return;
    
    addMessage({ role: 'user', content: messageText });
    setInput('');
    setLoading(true);

    try {
      if (messageText.toLowerCase().includes('whatsapp')) {
          const toMatch = messageText.match(/\d{10,15}/);
          if (toMatch) {
              const res = await axios.post('http://localhost:5000/api/whatsapp', { to: toMatch[0], message: "Hello! Here is your daily update from your 3D Assistant." });
              addMessage({ role: 'ai', content: res.data.msg });
              if (isVoiceInput) setIsSynthesizing(true);
              speak(res.data.msg, isVoiceInput);
              setLoading(false);
              return;
          }
      }

      // Check language mapping for Gemini so it understands exactly what language to reply in
      const langNames = {
          'en-IN': 'Indian English',
          'hi-IN': 'Hindi',
          'te-IN': 'Telugu',
          'ta-IN': 'Tamil',
          'kn-IN': 'Kannada',
          'ml-IN': 'Malayalam',
          'bn-IN': 'Bengali',
          'mr-IN': 'Marathi',
          'ur-IN': 'Urdu'
      };

      const isMaleChar = ['grumpy', 'alex'].includes(character?.toLowerCase());
      let requestedLang = langNames[language];
      
      // If a male character is selected for a regional language, force transliterated English/Latin script
      // so the English Male voice engine can physically read it aloud instead of returning silence or falling back to a local female voice.
      if (isMaleChar && language !== 'en-IN') {
          requestedLang = `${langNames[language]}, but you MUST transliterate your entire response into English (Latin) alphabets. Never use regional scripts.`;
      }

      const response = await axios.post('http://localhost:5000/api/chat', { 
          message: messageText, 
          history: messages.slice(-10),
          character, 
          language: requestedLang, 
          userId 
      });
      
      const reply = response.data.reply;
      const animation = response.data.animation;
      const emotion = response.data.emotion;
      
      setAnimationState(animation);
      if(emotion) setEmotionState(emotion);
      addMessage({ role: 'ai', content: reply });
      
      if (isVoiceInput) setIsSynthesizing(true);
      speak(reply, isVoiceInput);
      
    } catch (error) {
      console.error("Message error:", error);
      addMessage({ role: 'ai', content: "Sorry, I am having trouble connecting to my central node." });
    } finally {
      setLoading(false);
    }
  };

  const speak = (text, forceSpeak = false) => {
    if (!isSynthesizing && !forceSpeak) return;
    if (synth.speaking) synth.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language; 
    
    // Apply specific voice effects per character
    if (character?.toLowerCase() === 'leo') {
        utterance.pitch = 1.7; // Higher pitch for a funny tone
        utterance.rate = 1.15; // Faster rate
    } else if (character?.toLowerCase() === 'alex') {
        utterance.pitch = 0.5;  // Deep, booming pitch completely suppressing female frequencies
        utterance.rate = 0.95; // Slightly slower for deeper resonance
    } else if (character?.toLowerCase() === 'grumpy') {
        utterance.pitch = 2.0; // Extremely high pitch to simulate a squeaky mouse/animal voice
        utterance.rate = 1.35; // Fast speaking rate to match the small creature vibe
    }
    
    utterance.onstart = () => {
        setSpeaking(true);
    };
    
    utterance.onend = () => {
        setSpeaking(false);
        setAnimationState("Idle");
        setEmotionState("Neutral");
    };
    
    const voices = synth.getVoices();
    let availableVoices = voices.filter(v => v.lang === language || v.lang.startsWith(language.split('-')[0]));
    let preferredVoice = availableVoices[0]; 
    
    const isMale = ['grumpy', 'alex'].includes(character?.toLowerCase());
    const isFemale = ['maira', 'leo'].includes(character?.toLowerCase());
    
    let matchedVoice = null;
    if (isMale) {
        // Force an English Male Voice universally to guarantee a male tone, relying on the new transliterated AI text
        const maleKeywords = ['male', 'boy', 'guy', 'david', 'mark', 'daniel', 'alex', 'fred', 'brian'];
        const englishVoices = voices.filter(v => v.lang.startsWith('en'));
        matchedVoice = englishVoices.find(v => maleKeywords.some(mk => v.name.toLowerCase().includes(mk)));
        
        // Final ultimate fallback: Just pick ANY voice containing a male keyword from the global list
        if (!matchedVoice) {
            matchedVoice = voices.find(v => maleKeywords.some(mk => v.name.toLowerCase().includes(mk)));
        }
    } else if (isFemale) {
        const femaleKeywords = ['female', 'girl', 'woman', 'zira', 'swara', 'neerja', 'kalpana', 'shruti', 'pallavi', 'samantha', 'victoria', 'karen', 'veena', 'raveena', 'aditi', 'lekha'];
        if (availableVoices.length > 0) {
            matchedVoice = availableVoices.find(v => femaleKeywords.some(fk => v.name.toLowerCase().includes(fk)));
            if (!matchedVoice && availableVoices.length > 1) {
                const maleKeywords = ['male', 'boy', 'guy', 'man', 'david', 'mark', 'ravi', 'hemant', 'madhur', 'mohan', 'valluvar', 'midhun', 'heera', 'daniel', 'alex', 'fred', 'brian'];
                const nonMaleVoices = availableVoices.filter(v => !maleKeywords.some(mk => v.name.toLowerCase().includes(mk)));
                if (nonMaleVoices.length > 0) {
                    matchedVoice = nonMaleVoices.find(v => v.name.toLowerCase().includes('google')) || nonMaleVoices[0]; 
                }
            }
        }
        if (!matchedVoice) matchedVoice = voices.find(v => femaleKeywords.some(fk => v.name.toLowerCase().includes(fk)));
    }
    
    if (matchedVoice) preferredVoice = matchedVoice;
    
    if(preferredVoice) {
        utterance.voice = preferredVoice;
        utterance.lang = preferredVoice.lang; // FORCE browser to respect cross-language voice override
    }
    
    synth.speak(utterance);
  };

  return (
    <div className="chat-interface-wrapper" style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', minHeight: 0 }}>
      <div className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid var(--panel-border)', flexWrap: 'wrap', gap: '12px' }}>
        <h2>
          <span>{mode === 'kids' ? 'Toy Box Chat' : 'AI Companion'}</span>
          <div className={`status-dot ${loading ? 'pulse-animation' : ''}`}></div>
        </h2>
        
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--panel-border)', borderRadius: '12px', padding: '4px 8px' }}>
                <Globe size={14} style={{ marginRight: '6px', color: 'var(--text-muted)' }} />
                <select 
                   style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', fontSize: '0.8rem', outline: 'none' }}
                   value={language}
                   onChange={(e) => setLanguage(e.target.value)}
                >
                   <option value="en-IN">English</option>
                   <option value="hi-IN">Hindi (हिंदी)</option>
                   <option value="te-IN">Telugu (తెలుగు)</option>
                   <option value="ta-IN">Tamil (தமிழ்)</option>
                   <option value="kn-IN">Kannada (ಕನ್ನಡ)</option>
                   <option value="ml-IN">Malayalam (മലയാളം)</option>
                   <option value="bn-IN">Bengali (বাংলা)</option>
                   <option value="mr-IN">Marathi (मराठी)</option>
                   <option value="ur-IN">Urdu (اردو)</option>
                </select>
            </div>

            <button 
            className={`icon-button ${isSynthesizing ? 'active' : ''}`} 
            onClick={() => setIsSynthesizing(!isSynthesizing)}
            title={isSynthesizing ? "Voice Output ON" : "Voice Output OFF"}
            style={{ width: '32px', height: '32px' }}
            >
            {isSynthesizing ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
        </div>
      </div>

      <div className="messages-container">
        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className={`chat-bubble ${msg.role === 'user' ? 'chat-user' : 'chat-ai'}`}
            >
              {msg.content}
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && (
          <div className="chat-bubble chat-ai typing-indicator">
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <button 
           className={`icon-button ${isRecording ? 'recording' : ''}`}
           onClick={toggleRecording}
           title="Tap to Speak"
        >
          <Mic size={20} />
        </button>
        <input 
          type="text" 
          className="input-field" 
          placeholder={mode === 'kids' ? "Ask me anything! 🎈" : "Type a message or use voice..."}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button className="btn-primary" onClick={() => handleSend()}>
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
