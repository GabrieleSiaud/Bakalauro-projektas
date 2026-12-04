import { Routes, Route } from "react-router-dom";

import Home from "./pages/home";
import Register from "./pages/register";
import Login from "./pages/login.tsx";
import TeacherMain from "./pages/teacherMain.tsx";
import StudentMain from "./pages/studentMain.tsx";
import Profile from "./pages/profile.tsx";
import TheoryCreate from "./pages/theoryCreate.tsx";
import TestCreate from "./pages/testCreate.tsx";
import TheoryRead from "./pages/theoryRead.tsx";
import TestRead from "./pages/testRead.tsx";
import Progress from "./pages/progress.tsx";
import Search from "./pages/search.tsx";
import TeacherProfile from "./pages/teacherProfile.tsx";
import Theory from "./pages/theory.tsx";
import Test from "./pages/test.tsx";
import ScanQR from "./pages/scanQR.tsx";

function App() {
    return (
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/student" element={<StudentMain />} />
                <Route path="/teacher" element={<TeacherMain />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/testCreate" element={<TestCreate />} />
                <Route path="/theoryCreate" element={<TheoryCreate />} />
                <Route path="/theoryRead" element={<TheoryRead  />} />
                <Route path="/testRead" element={<TestRead  />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/search" element={<Search />} />
                <Route path="/teacherProfile/:id" element={<TeacherProfile />} />
                <Route path="/theory/:id" element={<Theory />} />
                <Route path="/test/:id" element={<Test />} />
                <Route path="/teacher-profile/:id" element={<TeacherProfile />} />
                <Route path="/scan-qr" element={<ScanQR />} />
            </Routes>
    );
}

export default App;