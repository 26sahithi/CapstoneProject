import React, { useState, useEffect, useCallback, useRef } from 'react';
import useStore from '../store/useStore';
import { Trophy, Compass } from 'lucide-react';

const GRID_WIDTH = 5;
const GRID_HEIGHT = 10;
const INITIAL_SPEED = 300;

export function CarRacing() {
    const { updateGameScore, gameScores, setTriggerMessage } = useStore();
    const [carPos, setCarPos] = useState(2); // Middle column (0 to 4)
    const [obstacles, setObstacles] = useState([]); // [{ x, y }]
    const [score, setScore] = useState(0);
    const [isGameOver, setIsGameOver] = useState(false);
    
    // Keydown handler
    const handleKeyDown = useCallback((e) => {
        if (isGameOver) return;
        if (e.key === 'ArrowLeft') setCarPos(p => Math.max(0, p - 1));
        else if (e.key === 'ArrowRight') setCarPos(p => Math.min(GRID_WIDTH - 1, p + 1));
    }, [isGameOver]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    useEffect(() => {
        if (isGameOver) return;
        
        const speed = Math.max(80, INITIAL_SPEED - score * 2);

        const spawnAndMove = setInterval(() => {
            setScore(s => s + 1);
            
            setObstacles(prev => {
                let next = prev.map(obs => ({ ...obs, y: obs.y + 1 }));
                // Remove out of bounds
                next = next.filter(obs => obs.y < GRID_HEIGHT);
                
                // Spawn new
                if (Math.random() > 0.6) {
                    const newX = Math.floor(Math.random() * GRID_WIDTH);
                    // Prevent unavoidable walls
                    if (!next.some(o => o.y === 0)) {
                        next.push({ x: newX, y: 0 });
                    }
                }
                return next;
            });
        }, speed);
        
        return () => clearInterval(spawnAndMove);
    }, [isGameOver, score]);

    useEffect(() => {
        if (!isGameOver && obstacles.some(obs => obs.y === GRID_HEIGHT - 1 && obs.x === carPos)) {
            setIsGameOver(true);
            handleGameOver(score);
        }
    }, [obstacles, carPos, isGameOver, score]);

    const handleGameOver = (finalScore) => {
        updateGameScore('racing', finalScore);
        if (finalScore > gameScores.racing.highscore) {
            setTriggerMessage(`I became a pro racer and got ${finalScore} score! [ANIM: Wave] [EMO: Happy]`);
        } else {
            setTriggerMessage(`I crashed my car... but I got ${finalScore}. [ANIM: Idle] [EMO: Sad]`);
        }
    };

    const resetGame = () => {
        setCarPos(2);
        setObstacles([]);
        setScore(0);
        setIsGameOver(false);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', paddingBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '200px', marginBottom: '16px' }}>
                <h3 style={{ margin:0, color: 'var(--text-muted)' }}>🏎️ Racing</h3>
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.9rem' }}>
                    <span>Score: <strong style={{ color: 'var(--primary)' }}>{score}</strong></span>
                </div>
            </div>

            <div style={{ 
                width: '150px', 
                height: '300px', 
                background: '#1e293b', 
                border: '4px solid #475569', 
                borderRadius: '8px',
                position: 'relative',
                overflow: 'hidden'
            }}>
                {/* Lane markers */}
                <div style={{ position:'absolute', left:'33%', top:0, bottom:0, borderLeft:'2px dashed #334155' }} />
                <div style={{ position:'absolute', left:'66%', top:0, bottom:0, borderLeft:'2px dashed #334155' }} />

                {!isGameOver ? (
                    <>
                        {/* Car */}
                        <div style={{
                            position: 'absolute',
                            width: `${100 / GRID_WIDTH}%`,
                            height: `${100 / GRID_HEIGHT}%`,
                            left: `${(carPos / GRID_WIDTH) * 100}%`,
                            bottom: '0%',
                            background: '#ef4444',
                            borderRadius: '4px',
                            transition: 'left 0.1s linear'
                        }} />
                        
                        {/* Obstacles */}
                        {obstacles.map((obs, index) => (
                            <div key={index} style={{
                                position: 'absolute',
                                width: `${100 / GRID_WIDTH}%`,
                                height: `${100 / GRID_HEIGHT}%`,
                                left: `${(obs.x / GRID_WIDTH) * 100}%`,
                                top: `${(obs.y / GRID_HEIGHT) * 100}%`,
                                background: '#f59e0b',
                                borderRadius: '2px',
                                border: '1px solid rgba(0,0,0,0.5)'
                            }} />
                        ))}
                    </>
                ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
                        <h3 style={{ color: '#ef4444', marginBottom: '8px' }}>CRASH!</h3>
                        <p style={{ marginBottom: '16px', fontSize:'0.8rem' }}>Score: {score}</p>
                        <button className="btn-primary" style={{padding:'4px 8px'}} onClick={resetGame}>
                            <Compass size={14} /> Retry
                        </button>
                    </div>
                )}
            </div>
            
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '12px' }}>Use Left/Right Arrows</p>
        </div>
    );
}
