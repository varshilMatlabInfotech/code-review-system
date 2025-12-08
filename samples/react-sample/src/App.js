import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';

function App() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    document.title = `Count: ${count}`;
  }, [count]);

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home count={count} setCount={setCount} />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </div>
    </Router>
  );
}

function Home({ count, setCount }) {
  return (
    <div>
      <h1>Welcome</h1>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}

function About() {
  return <h1>About Page</h1>;
}

export default App;

