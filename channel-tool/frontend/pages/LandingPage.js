// src/pages/LandingPage.js
import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => (
    <div style={{ padding: '20px' }}>
        <h1>Welcome to the Programming Q&A Tool</h1>
        <p>A place to ask and answer programming questions by channel.</p>
        <Link to="/channels">Go to Channels</Link>
    </div>
);

export default LandingPage;
