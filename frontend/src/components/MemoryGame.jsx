import React, { useState, useEffect } from 'react';

export function MemoryGame() {
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [solved, setSolved] = useState([]);

  useEffect(() => {
    const emojis = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼'];
    const deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    setCards(deck);
  }, []);

  const handleClick = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || solved.includes(index)) return;
    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      if (cards[newFlipped[0]] === cards[newFlipped[1]]) {
        setSolved([...solved, newFlipped[0], newFlipped[1]]);
      }
      setTimeout(() => setFlipped([]), 1000);
    }
  };

  const isWin = solved.length === cards.length && cards.length > 0;

  return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <h3 style={{ marginBottom: '16px' }}>Memory Match</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 60px)', gap: '10px', justifyContent: 'center', marginBottom: '20px' }}>
        {cards.map((card, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            style={{ width: '60px', height: '60px', fontSize: '1.5rem', background: flipped.includes(i) || solved.includes(i) ? 'var(--primary)' : 'rgba(255,255,255,0.1)', border: '1px solid var(--panel-border)', borderRadius: '8px', cursor: 'pointer', color: 'white' }}
          >
            {(flipped.includes(i) || solved.includes(i)) ? card : '❓'}
          </button>
        ))}
      </div>
      {isWin && <h4 style={{ color: 'var(--accent)' }}>You Win! 🎉</h4>}
      <button className="btn-primary" onClick={() => { setCards([...cards].sort(() => Math.random() - 0.5)); setSolved([]); setFlipped([]); }} style={{ margin: '0 auto' }}>Restart</button>
    </div>
  );
}
