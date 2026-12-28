import { useState } from "react";
import { ThemeProvider } from "./components/ThemeProvider";
import GrainOverlay from "./components/GrainOverlay";
import GridGuide from "./components/GridGuide";
import Canvas3D from "./components/Canvas3D";
import Topbar from "./components/Topbar";
import Intro from "./components/Intro";
import Stack from "./components/Stack";
import Projects from "./components/Projects";
import Notes from "./components/Notes";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import GridToggle from "./components/GridToggle";
import BG3DToggle from "./components/BG3DToggle";
import CommandPalette from "./components/CommandPalette";
import HangingWireToggle from "./components/HangingWireToggle";
import MusicPlayer from "./components/MusicPlayer";

function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);

  return (
    <ThemeProvider>
      <div className="app">
        <GrainOverlay />
        <GridGuide />
        <Canvas3D />
        <Topbar onPaletteToggle={() => setPaletteOpen((prev) => !prev)} />
        <main>
          <Intro />
          <Stack />
          <Projects />
          <Notes />
        </main>
        <Contact />
        <Footer />
        <Toast />
        <GridToggle />
        <BG3DToggle />
        <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <HangingWireToggle />
        <MusicPlayer />
      </div>
    </ThemeProvider>
  );
}

export default App;
