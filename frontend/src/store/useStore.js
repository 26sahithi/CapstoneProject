import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useStore = create(
  persist(
    (set, get) => ({
      messages: [{ role: 'ai', content: 'Hello! I am your 3D digital assistant. How can I assist you today?' }],
      isSpeaking: false,
      isRecording: false,
      animationState: 'Idle',
      emotionState: 'Neutral',
      news: [],
      recipes: null,
      weather: null,
      
      authToken: null,
      loggedInUser: null,
      
      login: (token, username) => set({ authToken: token, loggedInUser: username }),
      logout: () => set({ authToken: null, loggedInUser: null, messages: [{ role: 'ai', content: 'Hello! I am your 3D digital assistant... ' }] }),
      
      // Upgrade Personality System to true behavioral traits
      character: 'alex', // 'Friendly', 'Funny', 'Soft', 'Grumpy', 'Teacher'
      
      // Update Indian languages
      language: 'en-IN',
      triggerMessage: null,
      mode: 'adult', // 'kids' or 'adult'
      theme: 'dark', // 'dark' or 'light'
      
      gameScores: {
        tictactoe: { wins: 0, losses: 0, draws: 0 },
        memory: { highscore: 0 },
        snake: { highscore: 0 },
        racing: { highscore: 0 },
        word: { points: 0 },
        quiz: { correct: 0 }
      },
      
      userId: 'user_' + Math.floor(Math.random() * 1000000), 
      
      // Caching data for daily updates
      lastFetchDate: null,

      addMessage: (message) => set((state) => ({ 
        messages: [...state.messages, message] 
      })),
      setSpeaking: (status) => set({ isSpeaking: status }),
      setRecording: (status) => set({ isRecording: status }),
      setAnimationState: (animation) => set({ animationState: animation }),
      setEmotionState: (emotion) => set({ emotionState: emotion }),
      setNews: (newsItems) => set({ news: newsItems }),
      setRecipes: (recipe) => set({ recipes: recipe }),
      setWeather: (w) => set({ weather: w }),
      setCharacter: (char) => set({ character: char }),
      setLanguage: (lang) => set({ language: lang }),
      setTriggerMessage: (msg) => set({ triggerMessage: msg }),
      setMode: (m) => set({ mode: m }),
      setTheme: (t) => set({ theme: t }),
      setLastFetchDate: (dateStr) => set({ lastFetchDate: dateStr }),
      
      updateGameScore: (game, result) => set((state) => {
        const scores = { ...state.gameScores };
        if (game === 'tictactoe') {
            if (result === 'win') scores.tictactoe.wins += 1;
            else if (result === 'loss') scores.tictactoe.losses += 1;
            else scores.tictactoe.draws += 1;
        } else if (game === 'memory' || game === 'snake' || game === 'racing') {
            if (result > scores[game].highscore) scores[game].highscore = result;
        } else if (game === 'word') {
            scores.word.points += result;
        } else if (game === 'quiz') {
            scores.quiz.correct += result;
        }
        return { gameScores: scores };
      })
    }),
    {
      name: '3d-assistant-storage-v3', // Force clear local storage cache
      partialize: (state) => ({ 
        character: state.character, 
        language: state.language, 
        mode: state.mode, 
        theme: state.theme,
        gameScores: state.gameScores,
        userId: state.userId,
        lastFetchDate: state.lastFetchDate,
        recipes: state.recipes,
        news: state.news,
        weather: state.weather,
        authToken: state.authToken,
        loggedInUser: state.loggedInUser
      }),
    }
  )
);

export default useStore;
