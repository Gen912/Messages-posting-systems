import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import ChannelPage from "./pages/ChannelPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import UserManagement from "./pages/Admin/UserManagement";
import SearchPage from "./pages/SearchPage";

function App() {
    const [user, setUser] = useState(null);

    return (
        <Router>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<Login setUser={setUser} />} />
                <Route path="/signup" element={<Signup setUser={setUser} />} />
                <Route
                    path="/channels"
                    element={user ? <ChannelPage user={user} setUser={setUser} /> : <Navigate to="/login" />}
                />
                <Route
                    path="/admin/users"
                    element={
                        user && user.role === "admin" ? (
                            <UserManagement user={user} />
                        ) : (
                            <Navigate to="/channels" />
                        )
                    }
                />
                <Route path="/search" element={<SearchPage />} />
            </Routes>
        </Router>
    );
}

export default App;
