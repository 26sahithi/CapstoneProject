import React, { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows, OrbitControls, Sparkles } from '@react-three/drei';
import { Avatar } from './components/Avatar';
import { ChatInterface } from './components/ChatInterface';
import { WidgetsGrid } from './components/WidgetsGrid';
import { AuthModal } from './components/AuthModal';
import useStore from './store/useStore';
import { Settings, Sun, Moon, Baby, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut } from 'lucide-react';
import './App.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="red" />
        </mesh>
      );
    }
    return this.props.children;
  }
}

function App() {
  const { isSpeaking, animationState, mode, theme, setMode, setTheme, loggedInUser, logout } = useStore();

  useEffect(() => {
    document.body.className = '';
    if (mode === 'kids') document.body.classList.add('mode-kids');
    else document.body.classList.add(`theme-${theme}`);
  }, [mode, theme]);

  return (
    <div className="app-container">

      <AnimatePresence mode="wait">
        {!loggedInUser ? (
             <AuthModal key="auth" />
        ) : (
          <motion.div 
              key="app"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', gap: '20px' }}
          >
             {/* TOP BAR / ACCOUNT LAYER */}
             <div className="top-bar">
                 <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '1px' }}>
                     {mode === 'kids' ? 'Toy Box Dashboard 🎈' : '3D Assistant'}
                 </h2>
                 
                 <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                   {loggedInUser && (
                       <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '16px', background: 'rgba(0,0,0,0.05)', padding: '6px 16px', borderRadius: '20px' }}>
                           <User size={16} color="var(--primary)" />
                           <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{loggedInUser}</span>
                           <button onClick={logout} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: '8px', color: 'var(--text-muted)' }} title="Sign Out">
                               <LogOut size={16} />
                           </button>
                       </div>
                   )}
                   <span style={{ fontWeight: 600, marginRight: '16px' }}>Dashboard Mode</span>
                   <button 
                     className={`icon-button ${mode === 'adult' ? 'active' : ''}`}
                     onClick={() => setMode('adult')}
                     title="Adult Mode"
                   >
                     <User size={18} />
                   </button>
                   <button 
                     className={`icon-button ${mode === 'kids' ? 'active' : ''}`}
                     onClick={() => setMode('kids')}
                     title="Kids Mode"
                   >
                     <Baby size={18} />
                   </button>

                   <div style={{ width: '1px', background: 'var(--panel-border)', margin: '0 4px', height: '24px' }} />

                   <button 
                     className={`icon-button ${theme === 'dark' ? 'active' : ''}`}
                     onClick={() => setTheme('dark')}
                     title="Dark Theme"
                     disabled={mode === 'kids'}
                     style={{ opacity: mode === 'kids' ? 0.3 : 1 }}
                   >
                     <Moon size={18} />
                   </button>
                   <button 
                     className={`icon-button ${theme === 'light' ? 'active' : ''}`}
                     onClick={() => setTheme('light')}
                     title="Light Theme"
                     disabled={mode === 'kids'}
                     style={{ opacity: mode === 'kids' ? 0.3 : 1 }}
                   >
                     <Sun size={18} />
                   </button>
                 </div>
             </div>

             <div className="main-layout">
         
         {/* LEFT COLUMN: Anime 3D Character */}
         <motion.div 
            className="left-column"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
         >
             <div className="anime-box glass-panel">
                <Canvas shadows camera={{ position: [0, 1.2, 5], fov: 45 }}>
                  <color attach="background" args={mode === 'kids' ? ['#ffffff'] : (theme === 'light' ? ['#D1E8E2'] : ['#1e2421'])} />
                  
                  <ambientLight intensity={0.8} color="#ffffff" />
                  {/* Front-facing fill light to illuminate the character's face */}
                  <directionalLight position={[0, 2, 5]} intensity={1.5} color="#ffffff" />
                  <directionalLight 
                    position={[5, 10, 5]} 
                    intensity={1.5} 
                    castShadow 
                    shadow-mapSize={[2048, 2048]} 
                    shadow-camera-far={50}
                    shadow-camera-left={-10}
                    shadow-camera-right={10}
                    shadow-camera-top={10}
                    shadow-camera-bottom={-10}
                    shadow-bias={-0.0001}
                  />
                  <spotLight position={[-5, 5, -5]} intensity={2.5} angle={0.3} penumbra={1} color="#D1E8E2" target-position={[0, 1.5, 0]} />
                  <pointLight position={[-10, 5, 5]} intensity={0.5} color={mode === 'kids' ? '#FFCB9A' : '#116466'} />
                  
                  <ErrorBoundary>
                    <Suspense fallback={null}>
                      <Environment preset={mode === 'kids' ? "park" : "city"} background={false} blur={0.8} />
                      <Avatar isSpeaking={isSpeaking} animationState={animationState} />
                      <Sparkles count={mode === 'kids' ? 300 : 50} scale={10} size={mode === 'kids' ? 5 : 2} color={mode === 'kids' ? "#f472b6" : (theme === 'light' ? "#4f46e5" : "#D1E8E2")} opacity={0.6} speed={0.4} />
                      <ContactShadows position={[0, -1.5, 0]} opacity={0.6} scale={15} blur={3} far={10} />
                    </Suspense>
                  </ErrorBoundary>
                  
                  <OrbitControls 
                    enableZoom={true}
                    maxDistance={10}
                    minDistance={2}
                    enablePan={false}
                    target={[0, 1, 0]}
                    maxPolarAngle={Math.PI / 2 + 0.1}
                    minPolarAngle={Math.PI / 2 - 0.4}
                  />
                </Canvas>
                
                {/* Overlay Persona Dropdown on top of Canvas */}
                <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 10, background: 'var(--panel-bg)', padding: '8px', borderRadius: '12px', backdropFilter: 'blur(10px)', border: '1px solid var(--panel-border)' }}>
                    <div style={{ display:'flex', alignItems:'center', gap: '8px', marginBottom: '4px'}}>
                        <Settings size={14} color="var(--text-muted)" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Persona</span>
                    </div>
                    <select 
                      className="input-field"
                      style={{ padding: '6px 10px', background: 'rgba(0,0,0,0.1)', fontSize: '0.9rem', width: '140px' }}
                      value={useStore(state => state.character)}
                      onChange={(e) => useStore.getState().setCharacter(e.target.value)}
                    >
                      <option value="maira">Maira</option>
                      <option value="leo">Leo</option>
                      <option value="grumpy">Grumpy</option>
                      <option value="alex">Alex</option>
                    </select>
                </div>
             </div>
         </motion.div>

         {/* MIDDLE COLUMN: Chat */}
         <motion.div 
            className="middle-column"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, type: "spring", bounce: 0.4 }}
         >
             <div className="chat-box glass-panel">
                 <ChatInterface />
             </div>
         </motion.div>

         {/* RIGHT COLUMN: News, Food, Games Grid */}
         <motion.div 
            className="right-column"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4, type: "spring", bounce: 0.4 }}
         >
             <WidgetsGrid />
         </motion.div>

             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
