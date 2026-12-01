import { BrowserRouter, Routes, Route ,useNavigate } from "react-router-dom";

import  Start from "./Start.jsx";



function Homm() {
    const navigate = useNavigate ();
  return (
    <div>
    <Start onStart={() =>  navigate("/game")} />
    </div>
  );
}

export default Homm;