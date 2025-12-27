import React, { useState } from "react";
import axios from "axios";

const SearchPage = () => {
    const [keyword, setKeyword] = useState("");
    const [username, setUsername] = useState("");
    const [results, setResults] = useState(null);
    const [stats, setStats] = useState(null);

    const searchByKeyword = async () => {
        const res = await axios.get(`/search/content?q=${encodeURIComponent(keyword)}`);
        setResults(res.data);
    };

    const searchByUser = async () => {
        const res = await axios.get(`/search/by-user?username=${encodeURIComponent(username)}`);
        setResults(res.data);
    };

    const fetchPostStats = async () => {
        const res = await axios.get("/search/user-post-stats");
        setStats(res.data);
    };

    const fetchTopVoted = async () => {
        const res = await axios.get("/search/top-voted");
        setStats(res.data);
    };

    return (
        <div style={{ padding: "20px" }}>
            <h2>Search Page</h2>

            <div style={{ marginBottom: "20px" }}>
                <h4>🔍 Search by keyword</h4>
                <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="e.g. arrow function" />
                <button onClick={searchByKeyword}>Search</button>
            </div>

            <div style={{ marginBottom: "20px" }}>
                <h4>👤 Search by username</h4>
                <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. Alice" />
                <button onClick={searchByUser}>Search</button>
            </div>

            <div style={{ marginBottom: "20px" }}>
                <h4>📊 Post Statistics</h4>
                <button onClick={fetchPostStats}>Most/Least Posts</button>
                <button onClick={fetchTopVoted}>Highest/Lowest Voted</button>
            </div>

            {results && (
                <div>
                    <h4>🔎 Search Results</h4>
                    <div>
                        <strong>Messages:</strong>
                        <ul>
                            {results.messages.map((msg) => (
                                <li key={msg._id}>{msg.text}</li>
                            ))}
                        </ul>
                        <strong>Replies:</strong>
                        <ul>
                            {results.replies.map((rep) => (
                                <li key={rep._id}>{rep.text}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {stats && (
                <div style={{ marginTop: "20px" }}>
                    <h4>📈 Stats</h4>
                    <pre>{JSON.stringify(stats, null, 2)}</pre>
                </div>
            )}
        </div>
    );
};

export default SearchPage;
