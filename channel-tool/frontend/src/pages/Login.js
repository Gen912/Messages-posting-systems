import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Login = ({ setUser }) => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const nav = useNavigate();

    const login = async () => {
        try {
            const res = await axios.post("/auth/login", { username, password });
            setUser(res.data);
            nav("/channels");
        } catch {
            alert("Login failed");
        }
    };

    return (
        <div style={{ padding: "20px" }}>
            <h2>Login</h2>
            <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
            <br />
            <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <br />
            <button onClick={login}>Login</button>
            <br />
            <p>Don't have an account?</p>
            <button onClick={() => nav("/signup")}>Signup</button>
        </div>
    );
};

export default Login;
