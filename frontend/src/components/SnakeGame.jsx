import React, { useState, useEffect, useCallback, useRef } from 'react';
import useStore from '../store/useStore';
import { Trophy, RefreshCcw } from 'lucide-react';

const GRID_SIZE = 15;
const INITIAL_SPEED = 150;

export function SnakeGame() {
    const { updateGameScore, gameScores, setTriggerMessage } = useStore();
    const [snake, setSnake] = useState([[7, 7]]);
    const [food, setFood] = useState([5, 5]);
    const [direction, setDirection] = useState([0, -1]); // Up
    const [isGameOver, setIsGameOver] = useState(false);
    const [score, setScore] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    
    // Use a ref to store the latest direction to prevent quick double-turns crashing
    const dirRef = useRef(direction);

    const generateFood = () => {
        let newFood;
        while (true) {
            newFood = [Math.floor(Math.random() * GRID_SIZE), Math.floor(Math.random() * GRID_SIZE)];
            if (!snake.some(segment => segment[0] === newFood[0] && segment[1] === newFood[1])) {
                break;
            }
        }
        return newFood;
    };

    const resetGame = () => {
        setSnake([[7, 7]]);
        setDirection([0, -1]);
        dirRef.current = [0, -1];
        setFood(generateFood());
        setScore(0);
        setIsGameOver(false);
        setIsPaused(false);
    };

    const handleKeyDown = useCallback((e) => {
        const key = e.key;
        const [dx, dy] = dirRef.current;

        if (key === 'ArrowUp' && dy !== 1) dirRef.current = [0, -1];
        else if (key === 'ArrowDown' && dy !== -1) dirRef.current = [0, 1];
        else if (key === 'ArrowLeft' && dx !== 1) dirRef.current = [-1, 0];
        else if (key === 'ArrowRight' && dx !== -1) dirRef.current = [1, 0];
    }, []);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    useEffect(() => {
        if (isGameOver || isPaused) return;

        const moveSnake = setInterval(() => {
            setSnake((prevSnake) => {
                const head = prevSnake[0];
                const newHead = [head[0] + dirRef.current[0], head[1] + dirRef.current[1]];

                // Wall collision
                if (newHead[0] < 0 || newHead[0] >= GRID_SIZE || newHead[1] < 0 || newHead[1] >= GRID_SIZE) {
                    handleGameOver(score);
                    return prevSnake;
                }

                // Self collision
                if (prevSnake.some(segment => segment[0] === newHead[0] && segment[1] === newHead[1])) {
                    handleGameOver(score);
                    return prevSnake;
                }

                const newSnake = [newHead, ...prevSnake];

                // Food collision
                if (newHead[0] === food[0] && newHead[1] === food[1]) {
                    setScore(s => s + 10);
                    setFood(generateFood());
                } else {
                    newSnake.pop();
                }

                setDirection(dirRef.current);
                return newSnake;
            });
        }, Math.max(50, INITIAL_SPEED - (score * 2))); // Speed increases with score

        return () => clearInterval(moveSnake);
    }, [snake, direction, isGameOver, isPaused, food, score]);

    const handleGameOver = (finalScore) => {
        setIsGameOver(true);
        updateGameScore('snake', finalScore);
        if (finalScore > gameScores.snake.highscore) {
            setTriggerMessage(`Wow! I just broke my high score in Snake and got ${finalScore} points! [ANIM: Explaining] [EMO: Happy]`);
        } else {
            setTriggerMessage(`I crashed my snake... I got ${finalScore} points. [ANIM: Speaking] [EMO: Sad]`);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', paddingBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '300px', marginBottom: '16px' }}>
                <h3 style={{ margin:0, color: 'var(--text-muted)' }}>🐍 Snake</h3>
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.9rem' }}>
                    <span>Score: <strong style={{ color: 'var(--primary)' }}>{score}</strong></span>
                    <span style={{ display:'flex', alignItems:'center', gap:'4px' }}><Trophy size={14} color="#f59e0b" /> {gameScores.snake.highscore}</span>
                </div>
            </div>

            <div style={{ 
                width: '300px', 
                height: '300px', 
                background: 'rgba(0,0,0,0.3)', 
                border: '2px solid var(--panel-border)', 
                borderRadius: '8px',
                position: 'relative',
                overflow: 'hidden'
            }}>
                {!isGameOver ? (
                    <>
                        {/* Render Food */}
                        <div style={{
                            position: 'absolute',
                            width: `${100 / GRID_SIZE}%`,
                            height: `${100 / GRID_SIZE}%`,
                            left: `${(food[0] / GRID_SIZE) * 100}%`,
                            top: `${(food[1] / GRID_SIZE) * 100}%`,
                            background: '#ef4444',
                            borderRadius: '50%'
                        }} />
                        
                        {/* Render Snake */}
                        {snake.map((segment, index) => (
                            <div key={index} style={{
                                position: 'absolute',
                                width: `${100 / GRID_SIZE}%`,
                                height: `${100 / GRID_SIZE}%`,
                                left: `${(segment[0] / GRID_SIZE) * 100}%`,
                                top: `${(segment[1] / GRID_SIZE) * 100}%`,
                                background: index === 0 ? 'var(--primary)' : 'var(--primary-hover)',
                                borderRadius: index === 0 ? '4px' : '2px',
                                border: '1px solid rgba(0,0,0,0.2)'
                            }} />
                        ))}
                    </>
                ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
                        <h2 style={{ color: '#ef4444', marginBottom: '8px' }}>Game Over</h2>
                        <p style={{ marginBottom: '16px' }}>Final Score: {score}</p>
                        <button className="btn-primary" onClick={resetGame}>
                            <RefreshCcw size={16} /> Play Again
                        </button>
                    </div>
                )}
            </div>
            
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '12px' }}>Use Arrow Keys to play</p>
        </div>
    );
}
