import React, { useEffect, useState, useRef } from 'react';
import useStore from '../store/useStore';
import { Newspaper, Utensils, Gamepad2, Play, CloudSun, MapPin, Search, ChevronRight, Calculator, Type, HelpCircle } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { SnakeGame } from './SnakeGame';
import { CarRacing } from './CarRacing';
import { TicTacToe } from './TicTacToe';
import { MemoryGame } from './MemoryGame';

export function WidgetsGrid() {
  const { news, recipes, weather, setNews, setRecipes, setWeather, setTriggerMessage, mode, updateGameScore, gameScores, lastFetchDate, setLastFetchDate } = useStore();
  
  const [activeTab, setActiveTab] = useState(mode === 'kids' ? 'games' : 'news');
  
  // News State
  const [newsFilter, setNewsFilter] = useState('general'); // general, sports, technology
  const [newsLocation, setNewsLocation] = useState('in'); // in, local (based on geoloc)
  const [newsError, setNewsError] = useState(false);

  // Recipe State
  const [recipeFilter, setRecipeFilter] = useState('Veg');
  const [recipeStepIndex, setRecipeStepIndex] = useState(0);

  // Weather State
  const [locationName, setLocationName] = useState('New Delhi');

  // Games State
  const [activeGame, setActiveGame] = useState('menu'); // tictactoe, memory, snake, math, word, quiz

  const checkAndFetchData = async (forceOptions = {}) => {
      try {
          if ('geolocation' in navigator && !forceOptions.skipGeo) {
              navigator.geolocation.getCurrentPosition(async (pos) => {
                  const { latitude, longitude } = pos.coords;
                  fetchWeatherData(latitude, longitude);
                  fetchNewsData(latitude, longitude, forceOptions.newsCat || newsFilter);
              }, () => {
                  fetchWeatherData(28.6139, 77.2090); // default Delhi
                  fetchNewsData(null, null, forceOptions.newsCat || newsFilter);
              });
          } else {
              fetchWeatherData(28.6139, 77.2090);
              fetchNewsData(null, null, forceOptions.newsCat || newsFilter);
          }

          fetchRecipeData(forceOptions.recipeFilter || recipeFilter);

      } catch(e) { console.error(e); }
  };

  const fetchWeatherData = async (lat, lon) => {
      const res = await axios.get(`http://localhost:5000/api/weather?lat=${lat}&lon=${lon}`);
      setWeather(res.data);
      setLocationName(res.data.current.city);
  };

  const fetchNewsData = async (lat, lon, category) => {
      setNewsError(false);
      try {
          let query = `category=${category}&_=${Date.now()}`; // Ensure frontend cache burst
          if(lat && lon && newsLocation === 'local') query += `&lat=${lat}&lon=${lon}`;
          const res = await axios.get(`http://localhost:5000/api/news?${query}`);
          setNews(res.data.articles);
      } catch (e) {
          setNewsError(true);
      }
  };

  // 5 Minute Auto-Refresh News
  useEffect(() => {
     const cycle = setInterval(() => {
        fetchNewsData(null, null, newsFilter);
     }, 300000); // 5 mins
     return () => clearInterval(cycle);
  }, [newsFilter]);

  const fetchRecipeData = async (filter) => {
      const res = await axios.get(`http://localhost:5000/api/recipes?filter=${filter}`);
      setRecipes(res.data.recipe);
      setRecipeStepIndex(0);
  };

  useEffect(() => {
    const today = new Date().toDateString();
    if (lastFetchDate !== today) {
        checkAndFetchData({skipGeo: false});
        setLastFetchDate(today);
    } else if (!news.length || !weather) {
        checkAndFetchData({skipGeo: false});
    }
  }, []);

  useEffect(() => {
      if (mode === 'kids' && activeTab !== 'games' && activeTab !== 'weather') setActiveTab('games');
      else if (mode === 'adult' && activeTab === 'games' && news.length > 0) setActiveTab('news');
  }, [mode]);

  // -------- MATH GAME --------
  const [mathQ, setMathQ] = useState({ q: '5 + 5', a: 10 });
  const [mathIn, setMathIn] = useState('');
  const [mathStreak, setMathStreak] = useState(0);

  const newMathQ = () => {
      const a = Math.floor(Math.random() * 20) + 1;
      const b = Math.floor(Math.random() * 20) + 1;
      const isAdd = Math.random() > 0.5;
      setMathQ(isAdd ? {q: `${a} + ${b}`, a: a+b} : {q: `${a} - ${b}`, a: a-b});
  };

  const handleMath = () => {
      if (parseInt(mathIn) === mathQ.a) {
          setMathStreak(s => s+1);
          setTriggerMessage(`I got the math question right!`);
          updateGameScore('word', 10); // reusing points metric
          newMathQ();
      } else {
          setMathStreak(0);
          setTriggerMessage(`Oops, that wasn't the right answer.`);
      }
      setMathIn('');
  };

  // -------- QUIZ GAME --------
  const [quizIn, setQuizIn] = useState('');
  const askAIQuiz = () => {
      setTriggerMessage(`Hey Assistant, give me a fun trivia question to answer! [ANIM: Explaining] [EMO: Happy]`);
  };

  return (
    <div className="right-sidebar glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      
      {/* ---------------- TABS ---------------- */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--panel-border)', padding: '16px 16px 0 16px', gap: '24px' }}>
         <button onClick={() => setActiveTab('news')} style={{ background: 'transparent', border: 'none', color: activeTab === 'news' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: activeTab === 'news' ? '600' : '400', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', borderBottom: activeTab === 'news' ? '2px solid var(--primary)' : '2px solid transparent', paddingBottom: '12px' }}>
            <Newspaper size={18}/> News
         </button>
         <button onClick={() => setActiveTab('food')} style={{ background: 'transparent', border: 'none', color: activeTab === 'food' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: activeTab === 'food' ? '600' : '400', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', borderBottom: activeTab === 'food' ? '2px solid var(--primary)' : '2px solid transparent', paddingBottom: '12px' }}>
            <Utensils size={18}/> Recipes
         </button>
         <button onClick={() => setActiveTab('games')} style={{ background: 'transparent', border: 'none', color: activeTab === 'games' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: activeTab === 'games' ? '600' : '400', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', borderBottom: activeTab === 'games' ? '2px solid var(--primary)' : '2px solid transparent', paddingBottom: '12px' }}>
            <Gamepad2 size={18}/> Games
         </button>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* ---------------- NEWS PANEL ---------------- */}
        {activeTab === 'news' && (
        <div className="panel-section news-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
           <div className="panel-content" style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink: 0 }}>
                  <div style={{ display:'flex', gap:'8px', overflowX:'auto' }}>
                      {['general', 'technology', 'sports', 'health'].map(cat => (
                          <button key={cat} onClick={() => {setNewsFilter(cat); setNews([]); fetchNewsData(null, null, cat);}} style={{ background: newsFilter === cat ? 'var(--primary)' : 'rgba(128,128,128,0.2)', color: 'white', padding: '6px 14px', border: 'none', borderRadius: '16px', cursor:'pointer', textTransform:'capitalize', fontSize:'0.85rem', flexShrink: 0 }}>{cat}</button>
                      ))}
                  </div>
                  <button onClick={() => fetchNewsData(null, null, newsFilter)} style={{ background: 'transparent', border: '1px solid var(--primary)', color: 'var(--primary)', padding: '6px 14px', borderRadius: '16px', cursor:'pointer', fontSize:'0.85rem', flexShrink: 0 }}>
                      Refresh
                  </button>
              </div>

              {newsError && (
                  <div className="widget-card" style={{ textAlign: 'center', borderColor: '#ef4444' }}>
                     <p style={{ color: '#ef4444', marginBottom: '8px' }}>Unable to fetch latest news</p>
                     <button className="btn-primary" onClick={() => fetchNewsData(null, null, newsFilter)}>Retry</button>
                  </div>
              )}

              {!newsError && news.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px' }}>
                      <div className="typing-dot"></div><div className="typing-dot"></div><div className="typing-dot"></div>
                  </div>
              )}

              {!newsError && <AnimatePresence>
                {news.map((item, idx) => (
                <motion.div 
                  key={idx} 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05, duration: 0.4 }}
                  className="widget-card" 
                  style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '12px', cursor: 'pointer', borderLeft: '4px solid var(--primary)', padding: '20px', background: 'linear-gradient(135deg, rgba(209, 232, 226, 0.05), rgba(209, 232, 226, 0.01))' }}
                >
                  <h3 style={{ fontWeight: '700', margin: 0, fontSize: '1.15rem', lineHeight: '1.5', color: 'var(--text-main)' }}>{item.title}</h3>
                  <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '12px', marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--accent)', fontWeight: 600 }}>{item.source} • Live News</span>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <button className="btn-primary" onClick={(e) => { e.stopPropagation(); setTriggerMessage(`Summarize this news headline in 2 sentences in natural language: ${item.title}`); }} style={{ flexShrink: 0, flex: 1, minWidth: '120px', justifyContent: 'center', padding:'10px', fontSize:'0.9rem', background: 'rgba(17,100,102,0.1)', color: 'var(--primary)', border: '1px solid var(--primary)', boxShadow: 'none' }}>
                              Summarize
                          </button>
                          <button className="btn-primary" onClick={() => window.open(item.url, '_blank')} style={{ flexShrink: 0, flex: 1, minWidth: '120px', justifyContent: 'center', padding:'10px', fontSize:'0.9rem' }}>
                              Read
                          </button>
                      </div>
                  </div>
                </motion.div>
              ))}
              </AnimatePresence>}
           </div>
        </div>
        )}

        {/* ---------------- FOOD PANEL ---------------- */}
        {activeTab === 'food' && (
        <div className="panel-section food-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
           <div className="panel-content" style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
               <div style={{ display:'flex', gap:'8px', flexShrink: 0, overflowX: 'auto', paddingBottom: '4px' }}>
                  {['Veg', 'Non-Veg', 'Healthy', 'Quick'].map(f => (
                      <button key={f} onClick={() => {setRecipeFilter(f); fetchRecipeData(f);}} style={{ background: recipeFilter === f ? 'var(--primary)' : 'rgba(128,128,128,0.2)', color: 'white', padding: '6px 14px', border: 'none', borderRadius: '16px', cursor:'pointer', fontSize:'0.85rem', flexShrink: 0 }}>{f}</button>
                  ))}
               </div>

               {recipes && (
               <div className="widget-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: 0, overflow: 'hidden', marginTop: '8px', flexShrink: 0 }}>
                  {recipes.image && <img src={recipes.image} alt={recipes.title} style={{ width: '100%', minHeight: '220px', height: '220px', objectFit: 'cover', flexShrink: 0 }} />}
                  <div style={{ padding: '20px' }}>
                      <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>{recipes.title}</h3>
                      <div style={{ display: 'flex', gap: '16px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                          <span>⏱ {recipes.time}</span>
                          <span>• {recipes.difficulty}</span>
                      </div>

                      <div style={{ marginTop: '20px' }}>
                          <h4 style={{ fontSize: '1rem', marginBottom: '8px', color:'var(--accent)' }}>Ingredients:</h4>
                          <ul style={{ fontSize: '0.9rem', paddingLeft: '24px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                              {recipes.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
                          </ul>
                      </div>
                      
                      <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.05)', padding: '16px', borderRadius: '12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <h4 style={{ fontSize: '1rem', margin: 0 }}>Step {recipeStepIndex + 1} of {recipes.instructions.length}</h4>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                  <button className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.85rem' }} disabled={recipeStepIndex === 0} onClick={() => setRecipeStepIndex(i => i-1)}>Back</button>
                                  <button className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.85rem' }} disabled={recipeStepIndex === recipes.instructions.length - 1} onClick={() => setRecipeStepIndex(i => i+1)}>Next</button>
                              </div>
                          </div>
                          <p style={{ fontSize: '1rem', lineHeight: '1.6' }}>{recipes.instructions[recipeStepIndex]}</p>
                          
                          <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem', background: 'var(--accent)', marginTop: '16px', width: '100%', justifyContent: 'center' }} onClick={() => {
                              const step = recipes.instructions[recipeStepIndex];
                              setTriggerMessage(`Read me this cooking step out loud and encourage me: "${step}"`);
                          }}>Ask AI to Guide</button>
                      </div>
                  </div>
               </div>
               )}
           </div>
        </div>
        )}

        {/* ---------------- GAMES PANEL ---------------- */}
        {activeTab === 'games' && (
        <div className="panel-section games-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
           <div className="panel-header" style={{ padding: '16px', borderBottom: '1px solid var(--panel-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>{activeGame === 'menu' ? 'Select a Game' : 'Playing Game'}</span>
              {activeGame !== 'menu' && (
                  <button className="icon-button" onClick={() => setActiveGame('menu')} style={{ width:'auto', height: '32px', padding:'0 16px', borderRadius:'16px', fontSize: '0.85rem', background: 'rgba(255,255,255,0.1)' }}>Back to Menu</button>
              )}
           </div>
           <div className="panel-content" style={{ flex: 1, overflowY: 'auto', padding: activeGame === 'menu' ? '20px' : '0', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
               {activeGame === 'menu' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '20px', width: '100%' }}>
                      <motion.div initial={{opacity:0, scale:0.8}} animate={{opacity:1, scale:1}} transition={{delay: 0.1, type:"spring"}} className="game-card" onClick={() => setActiveGame('snake')} style={{ cursor:'pointer', padding:'24px', borderRadius:'16px', background:'linear-gradient(135deg, rgba(255,203,154,0.15) 0%, rgba(255,203,154,0.05) 100%)', border:'1px solid rgba(255,203,154,0.3)', display:'flex', flexDirection:'column', alignItems:'center', transition:'all 0.3s ease', boxShadow:'0 4px 15px rgba(0,0,0,0.1)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(255,203,154,0.2)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)'; }}>
                          <div style={{ background:'rgba(255,203,154,0.2)', padding:'16px', borderRadius:'50%', marginBottom:'16px' }}>
                              <Gamepad2 size={32} color="#FFCB9A" />
                          </div>
                          <h4 style={{fontSize:'1.1rem', fontWeight:'600', marginBottom:'6px', color:'var(--text-main)'}}>Snake</h4>
                          <p style={{fontSize:'0.8rem', color:'var(--text-muted)', textAlign:'center', margin:0}}>Classic retro fun</p>
                      </motion.div>

                      <motion.div initial={{opacity:0, scale:0.8}} animate={{opacity:1, scale:1}} transition={{delay: 0.2, type:"spring"}} className="game-card" onClick={() => setActiveGame('racing')} style={{ cursor:'pointer', padding:'24px', borderRadius:'16px', background:'linear-gradient(135deg, rgba(217,176,140,0.15) 0%, rgba(217,176,140,0.05) 100%)', border:'1px solid rgba(217,176,140,0.3)', display:'flex', flexDirection:'column', alignItems:'center', transition:'all 0.3s ease', boxShadow:'0 4px 15px rgba(0,0,0,0.1)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(217,176,140,0.2)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)'; }}>
                          <div style={{ background:'rgba(217,176,140,0.2)', padding:'16px', borderRadius:'50%', marginBottom:'16px' }}>
                              <Play size={32} color="#D9B08C" />
                          </div>
                          <h4 style={{fontSize:'1.1rem', fontWeight:'600', marginBottom:'6px', color:'var(--text-main)'}}>Racing</h4>
                          <p style={{fontSize:'0.8rem', color:'var(--text-muted)', textAlign:'center', margin:0}}>Push the pedal</p>
                      </motion.div>

                      <motion.div initial={{opacity:0, scale:0.8}} animate={{opacity:1, scale:1}} transition={{delay: 0.3, type:"spring"}} className="game-card" onClick={() => setActiveGame('tictactoe')} style={{ cursor:'pointer', padding:'24px', borderRadius:'16px', background:'linear-gradient(135deg, rgba(17,100,102,0.15) 0%, rgba(17,100,102,0.05) 100%)', border:'1px solid rgba(17,100,102,0.3)', display:'flex', flexDirection:'column', alignItems:'center', transition:'all 0.3s ease', boxShadow:'0 4px 15px rgba(0,0,0,0.1)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(17,100,102,0.2)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)'; }}>
                          <div style={{ background:'rgba(17,100,102,0.2)', padding:'16px', borderRadius:'50%', marginBottom:'16px' }}>
                              <Gamepad2 size={32} color="#116466" />
                          </div>
                          <h4 style={{fontSize:'1.1rem', fontWeight:'600', marginBottom:'6px', color:'var(--text-main)'}}>Tic Tac Toe</h4>
                          <p style={{fontSize:'0.8rem', color:'var(--text-muted)', textAlign:'center', margin:0}}>Beat the AI</p>
                      </motion.div>

                      <motion.div initial={{opacity:0, scale:0.8}} animate={{opacity:1, scale:1}} transition={{delay: 0.4, type:"spring"}} className="game-card" onClick={() => setActiveGame('memory')} style={{ cursor:'pointer', padding:'24px', borderRadius:'16px', background:'linear-gradient(135deg, rgba(209,232,226,0.15) 0%, rgba(209,232,226,0.05) 100%)', border:'1px solid rgba(209,232,226,0.3)', display:'flex', flexDirection:'column', alignItems:'center', transition:'all 0.3s ease', boxShadow:'0 4px 15px rgba(0,0,0,0.1)' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(209,232,226,0.2)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)'; }}>
                          <div style={{ background:'rgba(209,232,226,0.2)', padding:'16px', borderRadius:'50%', marginBottom:'16px' }}>
                              <Gamepad2 size={32} color="#D1E8E2" />
                          </div>
                          <h4 style={{fontSize:'1.1rem', fontWeight:'600', marginBottom:'6px', color:'var(--text-main)'}}>Memory</h4>
                          <p style={{fontSize:'0.8rem', color:'var(--text-muted)', textAlign:'center', margin:0}}>Train your brain</p>
                      </motion.div>
                  </div>
               )}

               {activeGame === 'snake' && <div style={{ transform: 'scale(1)', width: '100%', display: 'flex', justifyContent: 'center', paddingTop: '20px' }}><SnakeGame /></div>}
               {activeGame === 'racing' && <div style={{ transform: 'scale(1)', width: '100%', display: 'flex', justifyContent: 'center', paddingTop: '20px' }}><CarRacing /></div>}
               {activeGame === 'tictactoe' && <div style={{ transform: 'scale(1)', width: '100%', display: 'flex', justifyContent: 'center', paddingTop: '20px' }}><TicTacToe /></div>}
               {activeGame === 'memory' && <div style={{ transform: 'scale(1)', width: '100%', display: 'flex', justifyContent: 'center', paddingTop: '20px' }}><MemoryGame /></div>}
           </div>
        </div>
        )}

      </div>
    </div>
  );
}
