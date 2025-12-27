import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Signup = ({ setUser }) => {
    const [username, setUsername] = useState("");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [level, setLevel] = useState("beginner"); // default level
    const nav = useNavigate();

    const signup = async () => {
        try {
            const res = await axios.post("/auth/signup", { name, username, password, level });
            setUser(res.data);
            nav("/channels");
        } catch {
            alert("Signup failed");
        }
    };

    return (
        <div style={{ padding: "20px" }}>
            <h2>Signup</h2>
            <input
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
            />
            <br />
            <input
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
            />
            <br />
            <input
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <br />
            <label>User Level: </label>
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="expert">Expert</option>
            </select>
            <br />
            <button onClick={signup}>Signup</button>
        </div>
    );
};

export default Signup;
