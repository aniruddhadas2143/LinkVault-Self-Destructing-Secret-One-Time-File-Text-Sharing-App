import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, useParams } from 'react-router-dom';
import Create from './Create.jsx';
import Reveal from './Reveal.jsx';
import './styles.css';

function RevealRoute() {
  const { id } = useParams();
  return <Reveal key={id} id={id} />;
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <main>
      <header><Link to="/">LinkVault</Link></header>
      <Routes>
        <Route path="/s/:id" element={<RevealRoute />} />
        <Route path="*" element={<Create />} />
      </Routes>
    </main>
  </BrowserRouter>
);
