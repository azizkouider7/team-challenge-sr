import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { Trophy, Users, Plus } from "lucide-react";
import { BrowserRouter, Routes, Route ,useNavigate } from "react-router-dom";
import GamePage from "./GamePage.jsx";
import  Homm from "./Homm.jsx";
import GameControl from "./GameControl.jsx";
import RoundControl from "./RoundControl.jsx";
function GamePageRoute() {
  const navigate = useNavigate();

  return <GamePage onBack={() => navigate("/")} />;
};

function App() {
   const [currentPage, setCurrentPage] = useState("start");
   


  return (
     <div>
        <BrowserRouter>
      <Routes>
        <Route path="/" element={ <Homm />}/>
        <Route path="/game-control" element={<RoundControl />} />
        <Route path="/game-control-old" element={<GameControl onExit={() => setCurrentPage("setup")} />} />
 <Route
  path="/game"
  element={<GamePageRoute />}
/>
        
      </Routes>
    </BrowserRouter>
     
     
    </div>
  )
}

export default App
